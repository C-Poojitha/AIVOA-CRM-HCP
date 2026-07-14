from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
import datetime
from backend.app.db.database import get_db
from backend.app.models.entities import Interaction, HCP
from backend.app.schemas import InteractionSchema, InteractionCreate, InteractionEdit

router = APIRouter(prefix="/interactions", tags=["interactions"])

@router.get("/", response_model=List[InteractionSchema])
def read_interactions(db: Session = Depends(get_db)):
    return db.query(Interaction).order_by(Interaction.date.desc()).all()

@router.get("/hcp/{hcp_id}", response_model=List[InteractionSchema])
def read_hcp_interactions(hcp_id: int, db: Session = Depends(get_db)):
    hcp = db.query(HCP).filter(HCP.id == hcp_id).first()
    if not hcp:
        raise HTTPException(status_code=404, detail="HCP not found.")
    return db.query(Interaction).filter(Interaction.hcp_id == hcp_id).order_by(Interaction.date.desc()).all()

@router.post("/", response_model=InteractionSchema)
def log_new_interaction(payload: InteractionCreate, db: Session = Depends(get_db)):
    hcp = db.query(HCP).filter(HCP.id == payload.hcp_id).first()
    if not hcp:
        raise HTTPException(status_code=404, detail="HCP not found.")
        
    date_val = payload.date or datetime.date.today()
    
    # Create the interaction record
    db_interaction = Interaction(
        hcp_id=payload.hcp_id,
        type=payload.type,
        date=date_val,
        topics=payload.topics,
        summary=payload.summary or "Interaction logged via structured form.",
        sentiment=payload.sentiment or "Neutral",
        followup_notes=payload.followup_notes
    )
    
    db.add(db_interaction)
    db.commit()
    db.refresh(db_interaction)
    return db_interaction

@router.put("/{interaction_id}", response_model=InteractionSchema)
def edit_logged_interaction(interaction_id: int, payload: InteractionEdit, db: Session = Depends(get_db)):
    db_interaction = db.query(Interaction).filter(Interaction.id == interaction_id).first()
    if not db_interaction:
        raise HTTPException(status_code=404, detail="Interaction not found.")
        
    # Update fields dynamically
    update_data = payload.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(db_interaction, key, value)
        
    db.commit()
    db.refresh(db_interaction)
    return db_interaction

@router.delete("/{interaction_id}")
def delete_logged_interaction(interaction_id: int, db: Session = Depends(get_db)):
    db_interaction = db.query(Interaction).filter(Interaction.id == interaction_id).first()
    if not db_interaction:
        raise HTTPException(status_code=404, detail="Interaction not found.")
    db.delete(db_interaction)
    db.commit()
    return {"status": "success", "message": f"Deleted interaction ID {interaction_id}."}
