from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List, Dict, Any
import json
import logging
from langchain_core.messages import HumanMessage, AIMessage, SystemMessage, ToolMessage
from backend.app.db.database import get_db, SessionLocal
from backend.app.models.entities import HCP
from backend.app.schemas import ChatRequest, ChatResponse, ChatMessage
from backend.app.agent.graph import compiled_graph
from backend.app import config

router = APIRouter(prefix="/chat", tags=["chat"])
logger = logging.getLogger(__name__)

SYSTEM_PROMPT = (
    "You are an AI-first CRM Sales Assistant for Healthcare Professionals (HCPs).\n"
    "Your objective is to help field representatives log interactions, schedule tasks, and view history.\n"
    "When a representative describes an interaction, you must parse and extract:\n"
    "1. The HCP ID (use search_hcp if you need to look it up).\n"
    "2. The interaction type (In-person, Video Call, Phone, Email).\n"
    "3. The topics discussed (e.g. product clinical trial, prescription habits).\n"
    "4. A professional 2-sentence meeting summary (this is the summary field).\n"
    "5. The customer's sentiment (Positive, Neutral, Negative).\n"
    "6. Any follow-up notes/actions.\n\n"
    "Always call the log_interaction tool once you have enough details. Do not ask the user for confirmation "
    "before logging unless crucial details are missing. If they tell you about a follow-up action, also call "
    "the create_followup tool to schedule it.\n\n"
    "Be professional, concise, and confirm when logs are created successfully."
)

@router.post("/", response_model=ChatResponse)
def chat_with_agent(payload: ChatRequest, db: Session = Depends(get_db)):
    # 1. Update Groq settings dynamically if provided
    if payload.groq_api_key:
        logger.info("Dynamic Groq API Key provided in request headers/body.")
        config.GROQ_API_KEY = payload.groq_api_key
    if payload.model_name:
        config.PRIMARY_MODEL = payload.model_name

    # Detect if this is an AI Summarization request from the Form (to avoid side-effects/duplicate logs)
    if "Summarize this clinical discussion detail" in payload.message:
        logger.info("Direct AI Summarize request detected. Bypassing LangGraph to prevent side-effects.")
        from backend.app.services.llm_service import get_llm
        llm = get_llm(payload.groq_api_key, payload.model_name)
        
        # Simple prompt to the LLM to get a JSON response with summary and sentiment
        summary_prompt = (
            "You are an assistant that summarizes clinical interactions.\n"
            "Respond in raw JSON format with two keys:\n"
            "- 'summary': a professional 2-sentence summary of the discussion\n"
            "- 'sentiment': one of: Positive, Neutral, Negative\n\n"
            f"Here is the instruction query to analyze:\n{payload.message}"
        )
        try:
            response = llm.invoke([SystemMessage(content=summary_prompt)])
            content = response.content.strip()
            
            # Simple parser for JSON
            summary_text = ""
            sentiment_val = "Neutral"
            
            try:
                # Remove markdown code block wraps if any
                clean_json = content
                if "```json" in clean_json:
                    clean_json = clean_json.split("```json")[1].split("```")[0].strip()
                elif "```" in clean_json:
                    clean_json = clean_json.split("```")[1].split("```")[0].strip()
                
                data = json.loads(clean_json)
                summary_text = data.get("summary", content)
                sentiment_val = data.get("sentiment", "Neutral")
            except Exception:
                summary_text = content
                if "Positive" in content or "🟢" in content:
                    sentiment_val = "Positive"
                elif "Negative" in content or "🔴" in content:
                    sentiment_val = "Negative"
            
            return ChatResponse(
                response=summary_text,
                history=[],
                sentiment_detected=sentiment_val,
                suggested_task=None
            )
        except Exception as e:
            logger.error(f"Error in direct summarization: {e}")
            raise HTTPException(status_code=500, detail=str(e))

    # 2. Build input messages from history
    messages = [SystemMessage(content=SYSTEM_PROMPT)]
    
    for msg in payload.history:
        if msg.role == "user":
            messages.append(HumanMessage(content=msg.content))
        elif msg.role == "assistant":
            messages.append(AIMessage(content=msg.content))

    # Add the current user query
    messages.append(HumanMessage(content=payload.message))

    # 3. Establish active HCP context
    hcp_context = {}
    if payload.hcp_id:
        hcp = db.query(HCP).filter(HCP.id == payload.hcp_id).first()
        if hcp:
            hcp_context = {
                "id": hcp.id,
                "name": hcp.name,
                "specialty": hcp.specialty,
                "hospital": hcp.hospital
            }

    # 4. Invoke LangGraph
    initial_state = {
        "messages": messages,
        "current_hcp": hcp_context,
        "interaction_data": {},
        "tool_result": {},
        "next_action": ""
    }

    try:
        logger.info(f"Invoking LangGraph for message: '{payload.message[:50]}...'")
        final_state = compiled_graph.invoke(initial_state)
    except Exception as e:
        logger.error(f"Error executing LangGraph: {e}")
        raise HTTPException(status_code=500, detail=f"AI Agent error: {str(e)}")

    # 5. Extract output and rebuild simplified chat history
    final_messages = final_state.get("messages", [])
    if not final_messages:
        raise HTTPException(status_code=500, detail="AI Agent failed to return messages.")

    # Last message should be the AI response
    agent_response = final_messages[-1].content if final_messages else "I encountered an error."

    # Parse through history to return clean user/assistant messages
    history_out = []
    sentiment_detected = "Neutral"
    suggested_task = None
    logged_interaction = None
    
    # We will look for tool call results to feed metadata to the frontend
    for m in final_messages:
        # Ignore system message
        if isinstance(m, SystemMessage):
            continue
        
        # Check tool execution results for custom triggers
        if isinstance(m, ToolMessage):
            try:
                data = json.loads(m.content)
                if data.get("status") == "success":
                    if m.name == "log_interaction":
                        sentiment_detected = data.get("sentiment_detected", "Neutral")
                        logged_interaction = data.get("interaction")
                    elif m.name == "create_followup":
                        suggested_task = {
                            "description": data.get("message"),
                            "id": data.get("task_id")
                        }
            except Exception:
                pass
            continue
            
        role = "user" if isinstance(m, HumanMessage) else "assistant"
        # Only return AIMessage text content (excluding tools)
        if isinstance(m, AIMessage) and not m.content:
            continue
        history_out.append(ChatMessage(role=role, content=m.content))

    return ChatResponse(
        response=agent_response,
        history=history_out,
        sentiment_detected=sentiment_detected,
        suggested_task=suggested_task,
        logged_interaction=logged_interaction
    )
