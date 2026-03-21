'use client';

import { useEffect, useState } from 'react';
import { api, clearToken } from '@/lib/api';
import { useRouter } from 'next/navigation';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { toast } from 'sonner';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

interface Item {
  id: number;
  lotteria_code: string;
  name_en: string;
  name_kr: string;
  current_on_hand: number;
}

interface OrderHistory {
  id: number;
  item: Item;
  order_qty: number;
  timestamp: string;
}

export default function Dashboard() {
  const [items, setItems] = useState<Item[]>([]);
  const [history, setHistory] = useState<OrderHistory[]>([]);
  const [search, setSearch] = useState('');
  const [orderQty, setOrderQty] = useState<Record<number, string>>({});
  const router = useRouter();

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [itemsRes, ordersRes] = await Promise.all([
        api.get('/items/'),
        api.get('/orders/me')
      ]);
      setItems(itemsRes.data);
      
      // Filter orders to only show today's orders
      const today = new Date().toISOString().split('T')[0];
      const todaysOrders = ordersRes.data.filter((o: any) => o.timestamp.startsWith(today));
      setHistory(todaysOrders);
    } catch (err: any) {
      if (err.response?.status === 401) {
        clearToken();
        router.push('/');
      }
    }
  };

  const handleOrder = async (itemId: number) => {
    const qty = parseFloat(orderQty[itemId]);
    if (isNaN(qty) || qty <= 0) {
      toast.error('Invalid quantity');
      return;
    }
    
    try {
      await api.post('/orders/', { item_id: itemId, order_qty: qty });
      toast.success('Order placed successfully');
      setOrderQty(prev => ({...prev, [itemId]: ''}));
      fetchData(); // Refresh history
    } catch (err) {
      toast.error('Failed to place order');
    }
  };

  const filteredItems = items.filter(item => 
    item.name_en.toLowerCase().includes(search.toLowerCase()) || 
    item.name_kr.includes(search)
  );

  return (
    <div className="p-8 space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold">Order Entry</h1>
        <Button variant="outline" onClick={() => { clearToken(); router.push('/'); }}>Logout</Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Place Orders</CardTitle>
          <Input 
            placeholder="Search by Korean or English name..." 
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="max-w-sm"
          />
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Code</TableHead>
                <TableHead>Name (En)</TableHead>
                <TableHead>Name (Kr)</TableHead>
                <TableHead>On-hand</TableHead>
                <TableHead>Order Qty</TableHead>
                <TableHead>Available After Order</TableHead>
                <TableHead>Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredItems.map(item => {
                const qtyInput = parseFloat(orderQty[item.id]) || 0;
                const available = item.current_on_hand - qtyInput;
                const isNegative = available < 0;
                return (
                  <TableRow key={item.id}>
                    <TableCell>{item.lotteria_code}</TableCell>
                    <TableCell>{item.name_en}</TableCell>
                    <TableCell>{item.name_kr}</TableCell>
                    <TableCell>{item.current_on_hand}</TableCell>
                    <TableCell>
                      <Input 
                        type="number" 
                        min="0"
                        className="w-24" 
                        value={orderQty[item.id] || ''}
                        onChange={(e) => setOrderQty(prev => ({...prev, [item.id]: e.target.value}))}
                        placeholder="0"
                      />
                    </TableCell>
                    <TableCell>
                      <span className={`px-2 py-1 rounded font-bold ${isNegative ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'}`}>
                        {available}
                      </span>
                    </TableCell>
                    <TableCell>
                      <Button onClick={() => handleOrder(item.id)} disabled={!orderQty[item.id] || parseFloat(orderQty[item.id]) <= 0}>Submit</Button>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Your Submission History (Today)</CardTitle>
        </CardHeader>
        <CardContent>
          {history.length === 0 ? (
            <p className="text-gray-500">No orders placed today.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Time</TableHead>
                  <TableHead>Item</TableHead>
                  <TableHead>Order Qty</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {history.map(order => (
                  <TableRow key={order.id}>
                    <TableCell>{new Date(order.timestamp).toLocaleTimeString()}</TableCell>
                    <TableCell>{order.item.name_en} / {order.item.name_kr}</TableCell>
                    <TableCell className="font-bold">{order.order_qty}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
