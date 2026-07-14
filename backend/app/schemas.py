from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any
import datetime

# HCP Schemas
class HCPBase(BaseModel):
    name: str
    specialty: str
    hospital: Optional[str] = None
    contact: Optional[str] = None
    notes: Optional[str] = None
    prescription_patterns: Optional[str] = None

class HCPCreate(HCPBase):
    pass

class HCPSchema(HCPBase):
    id: int

    class Config:
        from_attributes = True

# Interaction Schemas
class InteractionBase(BaseModel):
    hcp_id: int
    type: str
    date: Optional[datetime.date] = None
    topics: Optional[str] = None
    summary: Optional[str] = None
    sentiment: Optional[str] = "Neutral"
    followup_notes: Optional[str] = None

class InteractionCreate(InteractionBase):
    pass

class InteractionEdit(BaseModel):
    type: Optional[str] = None
    date: Optional[datetime.date] = None
    topics: Optional[str] = None
    summary: Optional[str] = None
    sentiment: Optional[str] = None
    followup_notes: Optional[str] = None

class InteractionSchema(InteractionBase):
    id: int
    date: datetime.date
    hcp_name: Optional[str] = None

    class Config:
        from_attributes = True

# Task Schemas
class FollowUpTaskBase(BaseModel):
    hcp_id: int
    interaction_id: Optional[int] = None
    description: str
    due_date: datetime.date
    status: str = "Pending"

class FollowUpTaskCreate(FollowUpTaskBase):
    pass

class FollowUpTaskUpdate(BaseModel):
    status: str

class FollowUpTaskSchema(FollowUpTaskBase):
    id: int
    hcp_name: Optional[str] = None

    class Config:
        from_attributes = True

# Chat Schemas
class ChatMessage(BaseModel):
    role: str  # "user" or "assistant"
    content: str

class ChatRequest(BaseModel):
    message: str
    history: List[ChatMessage] = []
    groq_api_key: Optional[str] = None
    model_name: Optional[str] = None
    hcp_id: Optional[int] = None

class ChatResponse(BaseModel):
    response: str
    history: List[ChatMessage]
    sentiment_detected: Optional[str] = "Neutral"
    suggested_task: Optional[Dict[str, Any]] = None
    logged_interaction: Optional[Dict[str, Any]] = None
