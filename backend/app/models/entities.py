from sqlalchemy import Column, Integer, String, Text, DateTime, ForeignKey, Date
from sqlalchemy.orm import relationship
import datetime
from backend.app.db.database import Base

class HCP(Base):
    __tablename__ = "hcps"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), nullable=False)
    specialty = Column(String(100), nullable=False)
    hospital = Column(String(200), nullable=True)
    contact = Column(String(100), nullable=True)
    notes = Column(Text, nullable=True)
    prescription_patterns = Column(Text, nullable=True)

    # Relationships
    interactions = relationship("Interaction", back_populates="hcp", cascade="all, delete-orphan")
    tasks = relationship("FollowUpTask", back_populates="hcp", cascade="all, delete-orphan")

class Interaction(Base):
    __tablename__ = "interactions"

    id = Column(Integer, primary_key=True, index=True)
    hcp_id = Column(Integer, ForeignKey("hcps.id", ondelete="CASCADE"), nullable=False)
    type = Column(String(50), nullable=False)  # In-person, Video Call, Phone, Email
    date = Column(Date, default=datetime.date.today, nullable=False)
    topics = Column(String(500), nullable=True)
    summary = Column(Text, nullable=True)       # AI-Generated Summary
    sentiment = Column(String(50), nullable=True) # Positive, Neutral, Negative
    followup_notes = Column(Text, nullable=True)

    # Relationships
    hcp = relationship("HCP", back_populates="interactions")
    tasks = relationship("FollowUpTask", back_populates="interaction")

    @property
    def hcp_name(self):
        return self.hcp.name if self.hcp else None

class FollowUpTask(Base):
    __tablename__ = "followup_tasks"

    id = Column(Integer, primary_key=True, index=True)
    hcp_id = Column(Integer, ForeignKey("hcps.id", ondelete="CASCADE"), nullable=False)
    interaction_id = Column(Integer, ForeignKey("interactions.id", ondelete="SET NULL"), nullable=True)
    description = Column(Text, nullable=False)
    due_date = Column(Date, nullable=False)
    status = Column(String(50), default="Pending", nullable=False)  # Pending, Completed

    # Relationships
    hcp = relationship("HCP", back_populates="tasks")
    interaction = relationship("Interaction")
