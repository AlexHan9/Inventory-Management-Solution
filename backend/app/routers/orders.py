from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
from .. import schemas, models
from ..database import get_db
from ..auth import get_current_user
import json

router = APIRouter(prefix="/orders", tags=["orders"])

@router.post("/", response_model=schemas.Order)
def create_order(order: schemas.OrderCreate, db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    db_order = models.Order(
        user_id=current_user.id,
        item_id=order.item_id,
        order_qty=order.order_qty,
        status="pending"
    )
    db.add(db_order)
    db.commit()
    db.refresh(db_order)
    
    audit = models.AuditLog(
        user_id=current_user.id,
        target_table="orders",
        target_id=db_order.id,
        old_value=None,
        new_value=json.dumps({"order_qty": order.order_qty, "status": "pending"}),
        action_type=models.ActionEnum.CREATE
    )
    db.add(audit)
    db.commit()
    
    return db_order

@router.get("/me", response_model=List[schemas.Order])
def get_my_orders(db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    orders = db.query(models.Order).filter(models.Order.user_id == current_user.id).order_by(models.Order.timestamp.desc()).all()
    return orders

@router.get("/", response_model=List[schemas.Order])
def get_all_orders(db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    orders = db.query(models.Order).order_by(models.Order.timestamp.desc()).all()
    return orders
