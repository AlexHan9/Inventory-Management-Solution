from sqlalchemy import Column, Integer, String, Float, DateTime, ForeignKey, Text, Enum
from sqlalchemy.orm import relationship
import enum
import datetime
from .database import Base

class RoleEnum(str, enum.Enum):
    admin = "admin"
    orderer = "orderer"

class ActionEnum(str, enum.Enum):
    CREATE = "CREATE"
    UPDATE = "UPDATE"
    DELETE = "DELETE"

class User(Base):
    __tablename__ = "users"
    id = Column(Integer, primary_key=True, index=True)
    username = Column(String, unique=True, index=True, nullable=False)
    hashed_password = Column(String, nullable=False)
    role = Column(Enum(RoleEnum), default=RoleEnum.orderer, nullable=False)

class Item(Base):
    __tablename__ = "items"
    id = Column(Integer, primary_key=True, index=True)
    lotteria_code = Column(String, unique=True, index=True, nullable=False)
    lotteria2_code = Column(String, nullable=True)
    lotte_intl_code = Column(String, nullable=True)
    name_en = Column(String, nullable=False)
    name_kr = Column(String, nullable=False)
    price_per_case = Column(Float, nullable=False)
    
    inventory = relationship("Inventory", back_populates="item", uselist=False)

class Inventory(Base):
    __tablename__ = "inventory"
    item_id = Column(Integer, ForeignKey("items.id"), primary_key=True)
    current_on_hand = Column(Float, nullable=False, default=0.0)
    
    item = relationship("Item", back_populates="inventory")

class Order(Base):
    __tablename__ = "orders"
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    item_id = Column(Integer, ForeignKey("items.id"), nullable=False)
    order_qty = Column(Float, nullable=False)
    timestamp = Column(DateTime, default=datetime.datetime.utcnow)
    status = Column(String, default="pending")
    
    user = relationship("User")
    item = relationship("Item")

class AuditLog(Base):
    __tablename__ = "audit_logs"
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    target_table = Column(String, nullable=False)
    target_id = Column(Integer, nullable=False)
    old_value = Column(Text, nullable=True)
    new_value = Column(Text, nullable=True)
    action_type = Column(Enum(ActionEnum), nullable=False)
    timestamp = Column(DateTime, default=datetime.datetime.utcnow)
    reason_note = Column(Text, nullable=True)
    
    user = relationship("User")
