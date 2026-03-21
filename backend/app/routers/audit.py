from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from typing import List
from .. import schemas, models
from ..database import get_db
from ..auth import get_current_admin

router = APIRouter(prefix="/audit", tags=["audit"], dependencies=[Depends(get_current_admin)])

@router.get("/", response_model=List[schemas.AuditLog])
def get_audit_logs(db: Session = Depends(get_db)):
    logs = db.query(models.AuditLog).order_by(models.AuditLog.timestamp.desc()).all()
    return logs
