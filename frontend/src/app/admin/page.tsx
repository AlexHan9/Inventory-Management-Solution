'use client';

import { useEffect, useState } from 'react';
import { api, clearToken } from '@/lib/api';
import { useRouter } from 'next/navigation';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { toast } from 'sonner';

interface AuditLog {
  id: number;
  user_id: number;
  target_table: string;
  target_id: number;
  old_value: string;
  new_value: string;
  action_type: string;
  timestamp: string;
  reason_note?: string;
  user: {
    username: string;
  };
}

interface Item {
  id: number;
  lotteria_code: string;
  name_en: string;
  name_kr: string;
  current_on_hand: number;
}

interface Order {
  id: number;
  item_id: number;
  order_qty: number;
  timestamp: string;
  item: Item;
}

export default function AdminDashboard() {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [items, setItems] = useState<Item[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  
  const [reconcileData, setReconcileData] = useState<Record<number, { qty: string, reason: string }>>({});

  const router = useRouter();

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [logsRes, itemsRes, ordersRes] = await Promise.all([
        api.get('/audit/'),
        api.get('/items/'),
        api.get('/orders/')
      ]);
      setLogs(logsRes.data);
      setItems(itemsRes.data);
      setOrders(ordersRes.data);
    } catch (err) {
      if ((err as any).response?.status === 401 || (err as any).response?.status === 403) {
        clearToken();
        router.push('/');
      }
    }
  };

  const handleReconcile = async (itemId: number) => {
    const data = reconcileData[itemId];
    if (!data || !data.qty || !data.reason) {
      toast.error('Both quantity and reason are required');
      return;
    }
    const qty = parseFloat(data.qty);
    if (isNaN(qty) || qty < 0) {
      toast.error('Invalid quantity');
      return;
    }

    try {
      await api.put(`/items/${itemId}/inventory`, {
        current_on_hand: qty,
        reason_note: data.reason
      });
      toast.success('Inventory reconciled successfully');
      setReconcileData(prev => ({...prev, [itemId]: { qty: '', reason: '' }}));
      fetchData();
    } catch (err) {
      toast.error('Failed to update inventory');
    }
  };

  // Calculate monthly total order volume
  const currentMonth = new Date().getMonth();
  const currentYear = new Date().getFullYear();
  
  const monthlyVolumes = orders.reduce((acc, order) => {
    const d = new Date(order.timestamp);
    if (d.getMonth() === currentMonth && d.getFullYear() === currentYear) {
      acc[order.item_id] = (acc[order.item_id] || 0) + order.order_qty;
    }
    return acc;
  }, {} as Record<number, number>);

  return (
    <div className="p-8 space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold">Admin Dashboard</h1>
        <Button variant="outline" onClick={() => { clearToken(); router.push('/'); }}>Logout</Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Monthly Order Volume (Current Month)</CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Item</TableHead>
                  <TableHead>Total Ordered</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {items.map(item => (
                  <TableRow key={item.id}>
                    <TableCell>{item.name_en} / {item.name_kr}</TableCell>
                    <TableCell className="font-bold">{monthlyVolumes[item.id] || 0}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Stock Reconciliation</CardTitle>
          </CardHeader>
          <CardContent className="max-h-[400px] overflow-y-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Item</TableHead>
                  <TableHead>Current</TableHead>
                  <TableHead>New Qty</TableHead>
                  <TableHead>Reason Note</TableHead>
                  <TableHead>Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {items.map(item => (
                  <TableRow key={item.id}>
                    <TableCell className="text-sm">{item.name_en}</TableCell>
                    <TableCell>{item.current_on_hand}</TableCell>
                    <TableCell>
                      <Input 
                        type="number"
                        min="0"
                        className="w-20"
                        value={reconcileData[item.id]?.qty || ''}
                        onChange={(e) => setReconcileData(prev => ({
                          ...prev, 
                          [item.id]: { ...prev[item.id], qty: e.target.value }
                        }))}
                      />
                    </TableCell>
                    <TableCell>
                      <Input 
                        type="text"
                        placeholder="e.g. Count mismatch"
                        value={reconcileData[item.id]?.reason || ''}
                        onChange={(e) => setReconcileData(prev => ({
                          ...prev, 
                          [item.id]: { ...prev[item.id], reason: e.target.value }
                        }))}
                      />
                    </TableCell>
                    <TableCell>
                      <Button size="sm" onClick={() => handleReconcile(item.id)}>Update</Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Audit Trail (Timeline)</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Time</TableHead>
                <TableHead>User</TableHead>
                <TableHead>Action</TableHead>
                <TableHead>Table</TableHead>
                <TableHead>Target ID</TableHead>
                <TableHead>Old Value</TableHead>
                <TableHead>New Value</TableHead>
                <TableHead>Reason Note</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {logs.map(log => {
                const isUpdate = log.action_type === 'UPDATE';
                return (
                  <TableRow key={log.id} className={isUpdate ? 'bg-amber-50/50' : ''}>
                    <TableCell>{new Date(log.timestamp).toLocaleString()}</TableCell>
                    <TableCell className="font-medium">{log.user.username}</TableCell>
                    <TableCell>
                      <span className={`px-2 py-1 rounded text-xs font-bold ${isUpdate ? 'bg-amber-100 text-amber-800' : 'bg-blue-100 text-blue-800'}`}>
                        {log.action_type}
                      </span>
                    </TableCell>
                    <TableCell>{log.target_table}</TableCell>
                    <TableCell>{log.target_id}</TableCell>
                    <TableCell className="max-w-[150px] truncate text-xs">{log.old_value || '-'}</TableCell>
                    <TableCell className="max-w-[150px] truncate text-xs">{log.new_value || '-'}</TableCell>
                    <TableCell className="italic text-gray-600 text-sm">{log.reason_note || '-'}</TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
