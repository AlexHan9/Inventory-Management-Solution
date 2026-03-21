import pandas as pd
from sqlalchemy.orm import Session
from app.database import engine, Base, SessionLocal
from app.models import User, RoleEnum, Item, Inventory
from app.auth import get_password_hash
import io

def init_db():
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    
    # Check if admin user exists
    admin_user = db.query(User).filter(User.username == "admin").first()
    if not admin_user:
        admin_user = User(
            username="admin",
            hashed_password=get_password_hash("admin123"),
            role=RoleEnum.admin
        )
        db.add(admin_user)
        
    orderer_user = db.query(User).filter(User.username == "staff").first()
    if not orderer_user:
        orderer_user = User(
            username="staff",
            hashed_password=get_password_hash("staff123"),
            role=RoleEnum.orderer
        )
        db.add(orderer_user)
    
    db.commit()

    # Seed initial item data from provided headers
    # Lotteria Code, Lotteria2, Lotte int'l, Item name Eng/Kor, On hand(case), $Case/Price
    
    # We will just seed a few dummy rows for demonstration if the items table is empty
    if db.query(Item).count() == 0:
        sample_data = [
            {"Lotteria": "100010", "Lotteria2": "100010", "Lotte int'l": "15000018", "Item name(Eng)": "Ketchup 9g x 1000ea", "Item name(Kor)": "케찹 9g x 1000ea", "$Case/Price": 45.0, "On hand(case)": 50},
            {"Lotteria": "L001", "Lotteria2": "L2001", "Lotte int'l": "INT001", "Item name(Eng)": "Burger Patty", "Item name(Kor)": "버거 패티", "$Case/Price": 50.0, "On hand(case)": 10},
            {"Lotteria": "L002", "Lotteria2": "L2002", "Lotte int'l": "INT002", "Item name(Eng)": "French Fries", "Item name(Kor)": "감자튀김", "$Case/Price": 30.0, "On hand(case)": 20},
        ]
        
        for data in sample_data:
            item = Item(
                lotteria_code=data["Lotteria"],
                lotteria2_code=data["Lotteria2"],
                lotte_intl_code=data["Lotte int'l"],
                name_en=data["Item name(Eng)"],
                name_kr=data["Item name(Kor)"],
                price_per_case=data["$Case/Price"]
            )
            db.add(item)
            db.commit()
            db.refresh(item)
            
            inv = Inventory(
                item_id=item.id,
                current_on_hand=data["On hand(case)"]
            )
            db.add(inv)
        db.commit()

if __name__ == "__main__":
    init_db()
    print("Database initialization complete.")
