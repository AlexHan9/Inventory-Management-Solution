from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
from .. import schemas, models
from ..database import get_db
from ..auth import get_current_user, get_current_admin
import json

router = APIRouter(prefix="/items", tags=["items"])

@router.get("/", response_model=List[schemas.ItemWithInventory])
def get_items(db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    items = db.query(models.Item).all()
    result = []
    for item in items:
        inv = db.query(models.Inventory).filter(models.Inventory.item_id == item.id).first()
        result.append(schemas.ItemWithInventory(
            **item.__dict__,
            current_on_hand=inv.current_on_hand if inv else 0.0
        ))
    return result

@router.post("/", response_model=schemas.Item, dependencies=[Depends(get_current_admin)])
def create_item(item: schemas.ItemCreate, db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    db_item = models.Item(**item.model_dump())
    db.add(db_item)
    db.commit()
    db.refresh(db_item)
    # create empty inventory
    inv = models.Inventory(item_id=db_item.id, current_on_hand=0.0)
    db.add(inv)
    db.commit()
    
    # Audit Log
    audit = models.AuditLog(
        user_id=current_user.id,
        target_table="items",
        target_id=db_item.id,
        old_value=None,
        new_value=json.dumps(item.model_dump()),
        action_type=models.ActionEnum.CREATE
    )
    db.add(audit)
    db.commit()
    
    return db_item

@router.put("/{item_id}/inventory", response_model=schemas.ItemWithInventory, dependencies=[Depends(get_current_admin)])
def update_inventory(item_id: int, inv_update: schemas.InventoryUpdate, db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    inv = db.query(models.Inventory).filter(models.Inventory.item_id == item_id).first()
    if not inv:
        raise HTTPException(status_code=404, detail="Inventory not found")
        
    old_value = inv.current_on_hand
    inv.current_on_hand = inv_update.current_on_hand
    db.commit()
    
    audit = models.AuditLog(
        user_id=current_user.id,
        target_table="inventory",
        target_id=item_id,
        old_value=str(old_value),
        new_value=str(inv_update.current_on_hand),
        action_type=models.ActionEnum.UPDATE,
        reason_note=inv_update.reason_note
    )
    db.add(audit)
    db.commit()
    
    item = db.query(models.Item).filter(models.Item.id == item_id).first()
    return schemas.ItemWithInventory(**item.__dict__, current_on_hand=inv.current_on_hand)
