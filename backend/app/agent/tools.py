import datetime
import json
import logging
from typing import Optional
from langchain_core.tools import tool
from backend.app.db.database import SessionLocal
from backend.app.models.entities import HCP, Interaction, FollowUpTask

logger = logging.getLogger(__name__)

@tool
def search_hcp(name_query: str) -> str:
    """
    Search for healthcare professionals (HCPs) by name, specialty, or hospital.
    Use this tool to find an HCP's ID, current preferences, and specialty.
    """
    db = SessionLocal()
    try:
        query = db.query(HCP).filter(
            (HCP.name.like(f"%{name_query}%")) |
            (HCP.specialty.like(f"%{name_query}%")) |
            (HCP.hospital.like(f"%{name_query}%"))
        )
        hcps = query.all()
        if not hcps:
            return json.dumps({"status": "no_results", "message": f"No HCPs found matching '{name_query}'"})
        
        results = []
        for h in hcps:
            results.append({
                "id": h.id,
                "name": h.name,
                "specialty": h.specialty,
                "hospital": h.hospital,
                "contact": h.contact,
                "notes": h.notes,
                "prescription_patterns": h.prescription_patterns
            })
        return json.dumps({"status": "success", "results": results})
    except Exception as e:
        logger.error(f"Error in search_hcp tool: {e}")
        return json.dumps({"status": "error", "message": str(e)})
    finally:
        db.close()

@tool
def log_interaction(
    hcp_id: int,
    type: str,
    topics: Optional[str] = None,
    summary: Optional[str] = None,
    sentiment: Optional[str] = None,
    followup_notes: Optional[str] = None,
    date_str: Optional[str] = None
) -> str:
    """
    Log a new interaction with an HCP.
    Parameters:
    - hcp_id: The unique database ID of the HCP.
    - type: Medium used (In-person, Video Call, Phone, Email).
    - topics: Key topics discussed (e.g., drug trials, pricing).
    - summary: Professional 2-sentence summary of the meeting.
    - sentiment: Customer sentiment (Positive, Neutral, Negative).
    - followup_notes: Deliverables or action items.
    - date_str: YYYY-MM-DD format (defaults to today).
    """
    db = SessionLocal()
    try:
        # Verify HCP exists
        hcp = db.query(HCP).filter(HCP.id == hcp_id).first()
        if not hcp:
            return json.dumps({"status": "error", "message": f"HCP with ID {hcp_id} does not exist."})
        
        # Parse date
        date_obj = datetime.date.today()
        if date_str:
            try:
                date_obj = datetime.datetime.strptime(date_str, "%Y-%m-%d").date()
            except ValueError:
                pass

        # Create new interaction
        interaction = Interaction(
            hcp_id=hcp_id,
            type=type,
            date=date_obj,
            topics=topics,
            summary=summary or "Completed discussions.",
            sentiment=sentiment or "Neutral",
            followup_notes=followup_notes
        )
        db.add(interaction)
        db.commit()
        db.refresh(interaction)
        
        # Trigger automatic follow-up extraction suggestion
        autosuggest = ""
        if followup_notes and any(w in followup_notes.lower() for w in ["schedule", "send", "deliver", "follow up", "call"]):
            autosuggest = f" Note: Follow-up notes contain actions. Suggest scheduling a task."
            
        return json.dumps({
            "status": "success",
            "message": f"Successfully logged {type} interaction with Dr. {hcp.name} on {date_obj}.",
            "interaction_id": interaction.id,
            "sentiment_detected": sentiment or "Neutral",
            "autosuggest": autosuggest,
            "interaction": {
                "id": interaction.id,
                "hcp_id": hcp_id,
                "hcp_name": hcp.name,
                "type": type,
                "date": date_obj.strftime("%Y-%m-%d"),
                "topics": topics,
                "summary": summary or "Completed discussions.",
                "sentiment": sentiment or "Neutral",
                "followup_notes": followup_notes
            }
        })
    except Exception as e:
        db.rollback()
        logger.error(f"Error in log_interaction tool: {e}")
        return json.dumps({"status": "error", "message": str(e)})
    finally:
        db.close()

@tool
def edit_interaction(
    interaction_id: int,
    type: Optional[str] = None,
    topics: Optional[str] = None,
    summary: Optional[str] = None,
    sentiment: Optional[str] = None,
    followup_notes: Optional[str] = None,
    date_str: Optional[str] = None
) -> str:
    """
    Edit an existing logged interaction.
    Provide the interaction_id and any fields to update.
    """
    db = SessionLocal()
    try:
        interaction = db.query(Interaction).filter(Interaction.id == interaction_id).first()
        if not interaction:
            return json.dumps({"status": "error", "message": f"Interaction with ID {interaction_id} not found."})
        
        # Update fields
        if type:
            interaction.type = type
        if topics:
            interaction.topics = topics
        if summary:
            interaction.summary = summary
        if sentiment:
            interaction.sentiment = sentiment
        if followup_notes:
            interaction.followup_notes = followup_notes
        if date_str:
            try:
                interaction.date = datetime.datetime.strptime(date_str, "%Y-%m-%d").date()
            except ValueError:
                pass
                
        db.commit()
        db.refresh(interaction)
        
        # Get HCP name for context
        hcp = db.query(HCP).filter(HCP.id == interaction.hcp_id).first()
        hcp_name = hcp.name if hcp else "Unknown"
        
        return json.dumps({
            "status": "success",
            "message": f"Successfully updated interaction ID {interaction_id} for Dr. {hcp_name}.",
            "interaction_id": interaction.id
        })
    except Exception as e:
        db.rollback()
        logger.error(f"Error in edit_interaction tool: {e}")
        return json.dumps({"status": "error", "message": str(e)})
    finally:
        db.close()

@tool
def get_interaction_history(hcp_id: int) -> str:
    """
    Retrieve the timeline history of all previous discussions and meetings with a specific HCP.
    Parameters:
    - hcp_id: Unique database ID of the HCP.
    """
    db = SessionLocal()
    try:
        # Check HCP exists
        hcp = db.query(HCP).filter(HCP.id == hcp_id).first()
        if not hcp:
            return json.dumps({"status": "error", "message": f"HCP with ID {hcp_id} not found."})
            
        interactions = db.query(Interaction).filter(Interaction.hcp_id == hcp_id).order_by(Interaction.date.desc()).all()
        if not interactions:
            return json.dumps({
                "status": "success",
                "hcp_name": hcp.name,
                "message": f"No interactions logged yet for Dr. {hcp.name}.",
                "history": []
            })
            
        history = []
        for i in interactions:
            history.append({
                "id": i.id,
                "type": i.type,
                "date": i.date.strftime("%Y-%m-%d"),
                "topics": i.topics,
                "summary": i.summary,
                "sentiment": i.sentiment,
                "followup_notes": i.followup_notes
            })
            
        return json.dumps({
            "status": "success",
            "hcp_name": hcp.name,
            "history": history
        })
    except Exception as e:
        logger.error(f"Error in get_interaction_history tool: {e}")
        return json.dumps({"status": "error", "message": str(e)})
    finally:
        db.close()

@tool
def create_followup(hcp_id: int, description: str, due_date: str) -> str:
    """
    Create a follow-up task or action item for a specific HCP.
    Parameters:
    - hcp_id: The database ID of the HCP.
    - description: Details of the task (e.g. 'Deliver brochures', 'Arrange round-table call').
    - due_date: Date formatted as YYYY-MM-DD.
    """
    db = SessionLocal()
    try:
        hcp = db.query(HCP).filter(HCP.id == hcp_id).first()
        if not hcp:
            return json.dumps({"status": "error", "message": f"HCP with ID {hcp_id} not found."})
            
        try:
            date_obj = datetime.datetime.strptime(due_date, "%Y-%m-%d").date()
        except ValueError:
            return json.dumps({"status": "error", "message": "Invalid date format. Use YYYY-MM-DD."})
            
        task = FollowUpTask(
            hcp_id=hcp_id,
            description=description,
            due_date=date_obj,
            status="Pending"
        )
        db.add(task)
        db.commit()
        db.refresh(task)
        
        return json.dumps({
            "status": "success",
            "message": f"Follow-up task created for Dr. {hcp.name} due on {due_date}: '{description}'",
            "task_id": task.id
        })
    except Exception as e:
        db.rollback()
        logger.error(f"Error in create_followup tool: {e}")
        return json.dumps({"status": "error", "message": str(e)})
    finally:
        db.close()

# List of tools to pass to LLM
ALL_TOOLS = [
    search_hcp,
    log_interaction,
    edit_interaction,
    get_interaction_history,
    create_followup
]

# Map names to functions for easy manual calling in LangGraph routing
TOOLS_MAP = {t.name: t for t in ALL_TOOLS}
