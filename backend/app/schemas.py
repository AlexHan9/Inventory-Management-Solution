from pydantic import BaseModel, ConfigDict
from datetime import datetime
from typing import Optional, List
from .models import RoleEnum, ActionEnum

class UserBase(BaseModel):
    username: str

class UserCreate(UserBase):
    password: str
    role: RoleEnum = RoleEnum.orderer

class User(UserBase):
    id: int
    role: RoleEnum
    model_config = ConfigDict(from_attributes=True)

class Token(BaseModel):
    access_token: str
    token_type: str
    role: RoleEnum
    username: str

class TokenData(BaseModel):
    username: Optional[str] = None
    role: Optional[RoleEnum] = None

class ItemBase(BaseModel):
    lotteria_code: str
    lotteria2_code: Optional[str] = None
    lotte_intl_code: Optional[str] = None
    name_en: str
    name_kr: str
    price_per_case: float

class ItemCreate(ItemBase):
    pass

class Item(ItemBase):
    id: int
    model_config = ConfigDict(from_attributes=True)

class ItemWithInventory(Item):
    current_on_hand: float

class InventoryUpdate(BaseModel):
    current_on_hand: float
    reason_note: str

class OrderCreate(BaseModel):
    item_id: int
    order_qty: float

class OrderUpdate(BaseModel):
    order_qty: float

class Order(BaseModel):
    id: int
    user_id: int
    item_id: int
    order_qty: float
    timestamp: datetime
    status: str
    item: Item
    user: User
    model_config = ConfigDict(from_attributes=True)

class AuditLog(BaseModel):
    id: int
    user_id: int
    target_table: str
    target_id: int
    old_value: Optional[str] = None
    new_value: Optional[str] = None
    action_type: ActionEnum
    timestamp: datetime
    reason_note: Optional[str] = None
    user: User
    model_config = ConfigDict(from_attributes=True)
