from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
from backend.app.db.database import get_db
from backend.app.models.entities import FollowUpTask, HCP
from backend.app.schemas import FollowUpTaskSchema, FollowUpTaskCreate, FollowUpTaskUpdate

router = APIRouter(prefix="/tasks", tags=["tasks"])

@router.get("/", response_model=List[FollowUpTaskSchema])
def read_tasks(db: Session = Depends(get_db)):
    tasks = db.query(FollowUpTask).order_by(FollowUpTask.due_date.asc()).all()
    # Join to get HCP name for display
    results = []
    for t in tasks:
        hcp_name = t.hcp.name if t.hcp else "Unknown HCP"
        results.append(
            FollowUpTaskSchema(
                id=t.id,
                hcp_id=t.hcp_id,
                interaction_id=t.interaction_id,
                description=t.description,
                due_date=t.due_date,
                status=t.status,
                hcp_name=hcp_name
            )
        )
    return results

@router.post("/", response_model=FollowUpTaskSchema)
def create_task(payload: FollowUpTaskCreate, db: Session = Depends(get_db)):
    hcp = db.query(HCP).filter(HCP.id == payload.hcp_id).first()
    if not hcp:
        raise HTTPException(status_code=404, detail="HCP not found.")
        
    db_task = FollowUpTask(**payload.model_dump())
    db.add(db_task)
    db.commit()
    db.refresh(db_task)
    
    return FollowUpTaskSchema(
        id=db_task.id,
        hcp_id=db_task.hcp_id,
        interaction_id=db_task.interaction_id,
        description=db_task.description,
        due_date=db_task.due_date,
        status=db_task.status,
        hcp_name=hcp.name
    )

@router.put("/{task_id}", response_model=FollowUpTaskSchema)
def update_task_status(task_id: int, payload: FollowUpTaskUpdate, db: Session = Depends(get_db)):
    db_task = db.query(FollowUpTask).filter(FollowUpTask.id == task_id).first()
    if not db_task:
        raise HTTPException(status_code=404, detail="Task not found.")
        
    db_task.status = payload.status
    db.commit()
    db.refresh(db_task)
    
    hcp_name = db_task.hcp.name if db_task.hcp else "Unknown HCP"
    return FollowUpTaskSchema(
        id=db_task.id,
        hcp_id=db_task.hcp_id,
        interaction_id=db_task.interaction_id,
        description=db_task.description,
        due_date=db_task.due_date,
        status=db_task.status,
        hcp_name=hcp_name
    )
