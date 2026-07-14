import os
import re
import json
import logging
from typing import List, Dict, Any, Optional
from langchain_core.language_models.chat_models import BaseChatModel
from langchain_core.messages import BaseMessage, AIMessage, ToolMessage
from langchain_core.outputs import ChatResult, ChatGeneration
from langchain_groq import ChatGroq
from backend.app import config

logger = logging.getLogger(__name__)

class MockChatGroq:
    """
    A duck-typed mock chat model that mimics ChatGroq's tool binding and invocation.
    Provides local rule-based response generation and tool execution simulation
    to ensure the application works out-of-the-box without a Groq API key.
    """
    def __init__(self, model_name: str = "mock-gemma"):
        self.model_name = model_name
        self.bound_tools = []

    def bind_tools(self, tools: List[Any], **kwargs) -> "MockChatGroq":
        self.bound_tools = tools
        return self

    def invoke(self, messages: List[BaseMessage], **kwargs) -> AIMessage:
        # 1. Parse active HCP context from the system message if present
        active_hcp_id = None
        for m in messages:
            if m.type == "system" and "Active HCP Context: Selected Doctor is" in m.content:
                match = re.search(r"ID:\s*(\d+)", m.content)
                if match:
                    active_hcp_id = int(match.group(1))
                    break

        # 2. Check if a ToolMessage is already in the history.
        # If so, we generate a final natural language response using its content.
        tool_messages = [m for m in messages if m.type in ("tool", "ToolMessage") or isinstance(m, ToolMessage)]
        if tool_messages:
            logger.info("[MockLLM] Tool execution detected in history. Generating final response.")
            last_tool = tool_messages[-1]
            try:
                data = json.loads(last_tool.content)
                if data.get("status") == "success":
                    if "history" in data:
                        history = data["history"]
                        if not history:
                            return AIMessage(content=f"No previous interactions logged yet for Dr. {data.get('hcp_name', 'this doctor')}.")
                        lines = [f"- {item['date']} ({item['type']}): {item['summary']}" for item in history]
                        return AIMessage(content=f"Here is the past interaction history for Dr. {data.get('hcp_name', 'the doctor')}:\n" + "\n".join(lines))
                    elif "interaction_id" in data:
                        return AIMessage(content=data.get("message") or f"Successfully logged the interaction (ID: {data['interaction_id']}) in the database.")
                    elif "task_id" in data:
                        return AIMessage(content=data.get("message") or f"Successfully scheduled follow-up task (ID: {data['task_id']}).")
                    elif "results" in data:
                        results = data["results"]
                        lines = [f"- {r['name']} ({r['specialty']}) at {r['hospital']} (ID: {r['id']})" for r in results]
                        return AIMessage(content="I found the following matching doctors:\n" + "\n".join(lines))
                elif data.get("status") == "error":
                    return AIMessage(content=f"I encountered an error executing that action: {data.get('message')}")
            except Exception as e:
                logger.error(f"Error parsing mock tool output: {e}")
            return AIMessage(content="I have updated the CRM database with those details successfully.")

        # Get the last user message or system summarization prompt
        user_message_text = ""
        for m in reversed(messages):
            if m.type in ("user", "human"):
                user_message_text = m.content
                break
        
        # Fallback to system message if no human message (e.g. direct summarization call)
        if not user_message_text:
            for m in reversed(messages):
                if m.type == "system":
                    user_message_text = m.content
                    break

        logger.info(f"[MockLLM] Processing input: '{user_message_text[:60]}...'")
        user_lower = user_message_text.lower()
        tool_calls = []

        # Check for direct summarization request from form first
        if "summarize this clinical discussion detail" in user_lower:
            sentiment = "Neutral"
            if any(w in user_lower for w in ["happy", "impressed", "positive", "great", "interested"]):
                sentiment = "Positive"
            elif any(w in user_lower for w in ["unhappy", "concerned", "negative", "refused", "disappointed"]):
                sentiment = "Negative"
            
            mock_summary = f"Mock AI Summary: Representative discussed clinical trials. Doctor expressed {sentiment.lower()} interest and raised some questions."
            response_json = {
                "summary": mock_summary,
                "sentiment": sentiment
            }
            return AIMessage(content=json.dumps(response_json))

        # Tool 1: get_interaction_history (timeline)
        if any(w in user_lower for w in ["history", "timeline", "past interactions", "previous talks"]):
            hcp_id = active_hcp_id or 1
            # Try to extract number
            num_match = re.search(r"\bid\s*(\d+)", user_lower)
            if num_match:
                hcp_id = int(num_match.group(1))
            
            tool_calls.append({
                "name": "get_interaction_history",
                "args": {"hcp_id": hcp_id},
                "id": "call_history_1"
            })
            return AIMessage(
                content="Let me fetch the interaction history for that healthcare professional.",
                tool_calls=tool_calls
            )

        # Tool 2: edit_interaction
        elif any(w in user_lower for w in ["edit interaction", "modify interaction", "change summary", "update log"]):
            # Try to parse id
            id_match = re.search(r"interaction\s*id\s*(\d+)", user_lower)
            inter_id = int(id_match.group(1)) if id_match else 1
            
            # Simple attribute detection
            topics = None
            if "topic" in user_lower:
                topic_match = re.search(r"topic to \"([^\"]+)\"", user_lower)
                if topic_match:
                    topics = topic_match.group(1)
            
            sentiment = None
            if "sentiment" in user_lower:
                for s in ["positive", "neutral", "negative"]:
                    if s in user_lower:
                        sentiment = s.capitalize()
                        break

            tool_calls.append({
                "name": "edit_interaction",
                "args": {
                    "interaction_id": inter_id,
                    "topics": topics or "Updated Topics",
                    "sentiment": sentiment or "Positive"
                },
                "id": "call_edit_1"
            })
            return AIMessage(
                content="I will update the specified interaction details in the database.",
                tool_calls=tool_calls
            )

        # Tool 3: create_followup
        elif any(w in user_lower for w in ["schedule", "follow up", "create task", "calendar"]):
            # Extract date if any
            due_date = "2026-07-20"  # default
            date_match = re.search(r"due\s*(?:on|by)?\s*(\d{4}-\d{2}-\d{2})", user_lower)
            if date_match:
                due_date = date_match.group(1)
            
            desc = "Follow up with HCP"
            desc_match = re.search(r"task\s*\"([^\"]+)\"", user_lower)
            if desc_match:
                desc = desc_match.group(1)
            elif "samples" in user_lower:
                desc = "Deliver product samples and brochures"

            tool_calls.append({
                "name": "create_followup",
                "args": {
                    "hcp_id": active_hcp_id or 1,
                    "description": desc,
                    "due_date": due_date
                },
                "id": "call_task_1"
            })
            return AIMessage(
                content="I'll create that follow-up task for you.",
                tool_calls=tool_calls
            )

        # Tool 4: search_hcp
        elif any(w in user_lower for w in ["search hcp", "find doctor", "who is", "lookup doctor", "find hcp"]):
            name = ""
            # Try to extract capitalized name or search term
            name_match = re.search(r"search hcp\s*(?:for)?\s*\"?([^\"]+)\"?", user_lower)
            if name_match:
                name = name_match.group(1)
            else:
                words = user_message_text.split()
                if len(words) > 2:
                    name = words[-1]

            tool_calls.append({
                "name": "search_hcp",
                "args": {"name_query": name or "Sarah"},
                "id": "call_search_1"
            })
            return AIMessage(
                content=f"Searching for doctors matching '{name}' in our database...",
                tool_calls=tool_calls
            )

        # Tool 5: log_interaction
        elif any(w in user_lower for w in ["log", "visited", "spoke", "met with", "call with", "showed interest", "liked", "pricing", "generate summary", "ai-voa"]):
            # Try to identify HCP
            hcp_id = active_hcp_id or 1
            if "jenkins" in user_lower or "sarah" in user_lower or "johnson" in user_lower:
                hcp_id = 1
            elif "vance" in user_lower or "marcus" in user_lower:
                hcp_id = 2
            elif "rostova" in user_lower or "elena" in user_lower:
                hcp_id = 3
            
            # Identify medium
            type_val = "In-person"
            if "phone" in user_lower or "called" in user_lower:
                type_val = "Phone"
            elif "video" in user_lower or "zoom" in user_lower or "meet" in user_lower:
                type_val = "Video Call"
            elif "email" in user_lower:
                type_val = "Email"
            
            # Sentiment check
            sentiment = "Neutral"
            if any(w in user_lower for w in ["happy", "impressed", "positive", "great", "interested", "liked"]):
                sentiment = "Positive"
            elif any(w in user_lower for w in ["unhappy", "concerned", "negative", "refused", "disappointed"]):
                sentiment = "Negative"

            topics = "General discussion"
            summary = f"Mock AI Summary: Representative logged a {type_val} interaction. Discussed product benefits and clinical trials."
            followup_notes = "Arrange follow-up items."

            # Specific override for the user's demo request matching screenshots
            if "ai-voa" in user_lower or "pricing" in user_lower:
                topics = "AI-VOA Product Discussion"
                summary = "Discussed AI-VOA product. Doctor showed interest in features and asked about pricing and implementation time."
                sentiment = "Positive"
                followup_notes = "Share pricing details and implementation timeline. Schedule a demo next week."
                
                content_text = (
                    "Here is the extracted information:\n\n"
                    "### 📝 Summary\n"
                    "Discussed AI-VOA product. Doctor showed interest in features and asked about pricing and implementation time.\n\n"
                    "### 😊 Sentiment\n"
                    "🟢 Positive\n\n"
                    "### 🔑 Key Points\n"
                    "- Liked the features\n"
                    "- Asked about pricing\n"
                    "- Asked about implementation time\n\n"
                    "### 📅 Follow-up Suggestion\n"
                    "Share pricing details and implementation timeline. Schedule a demo next week."
                )
            else:
                content_text = f"I've processed this conversation and am logging the {type_val} interaction with positive sentiment."

            tool_calls.append({
                "name": "log_interaction",
                "args": {
                    "hcp_id": hcp_id,
                    "type": type_val,
                    "topics": topics,
                    "summary": summary,
                    "sentiment": sentiment,
                    "followup_notes": followup_notes
                },
                "id": "call_log_1"
            })
            return AIMessage(
                content=content_text,
                tool_calls=tool_calls
            )

        # Conversational fallback
        return AIMessage(
            content="Hello! I am your AI CRM Assistant. You can tell me to log an interaction, edit a log, search for an HCP, schedule a task, or fetch history. For example: 'I had a phone call with Dr. Sarah Jenkins today, she was highly positive about Cardiox.'"
        )

def get_llm(groq_key: Optional[str] = None, model_name: Optional[str] = None) -> Any:
    """
    Returns an LLM instance. If API key is present, returns ChatGroq.
    Otherwise, returns MockChatGroq.
    """
    api_key = groq_key or config.GROQ_API_KEY or os.getenv("GROQ_API_KEY")
    model = model_name or config.PRIMARY_MODEL

    if api_key:
        logger.info(f"Instantiating ChatGroq with model '{model}'")
        try:
            return ChatGroq(
                groq_api_key=api_key,
                model_name=model,
                temperature=0.1
            )
        except Exception as e:
            logger.error(f"Error instantiating ChatGroq: {e}. Falling back to Mock LLM.")
            return MockChatGroq(model)
    else:
        logger.warning("No GROQ_API_KEY found. Launching in Mock/Simulation Mode.")
        return MockChatGroq(model)
