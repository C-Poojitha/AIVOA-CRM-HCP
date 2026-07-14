from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from typing import List, Optional
from backend.app.db.database import get_db
from backend.app.models.entities import HCP
from backend.app.schemas import HCPSchema, HCPCreate

router = APIRouter(prefix="/hcps", tags=["hcps"])

@router.get("/", response_model=List[HCPSchema])
def read_hcps(
    search: Optional[str] = Query(None, description="Search by name, hospital, or specialty"),
    specialty: Optional[str] = Query(None, description="Filter by specialty"),
    db: Session = Depends(get_db)
):
    query = db.query(HCP)
    
    if specialty:
        query = query.filter(HCP.specialty == specialty)
        
    if search:
        query = query.filter(
            (HCP.name.like(f"%{search}%")) |
            (HCP.hospital.like(f"%{search}%")) |
            (HCP.specialty.like(f"%{search}%"))
        )
        
    return query.all()

@router.get("/{hcp_id}", response_model=HCPSchema)
def read_hcp(hcp_id: int, db: Session = Depends(get_db)):
    hcp = db.query(HCP).filter(HCP.id == hcp_id).first()
    if not hcp:
        raise HTTPException(status_code=404, detail=f"HCP with ID {hcp_id} not found.")
    return hcp

@router.post("/", response_model=HCPSchema)
def create_hcp(hcp: HCPCreate, db: Session = Depends(get_db)):
    db_hcp = HCP(**hcp.model_dump())
    db.add(db_hcp)
    db.commit()
    db.refresh(db_hcp)
    return db_hcp
