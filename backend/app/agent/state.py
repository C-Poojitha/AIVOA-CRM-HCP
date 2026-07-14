from typing import TypedDict, Annotated, List, Dict, Any
from langgraph.graph.message import add_messages

class AgentState(TypedDict):
    """
    State definition for the CRM HCP Agent.
    - messages: Accumulated chat messages (using append/accumulate reducer)
    - current_hcp: Context of the currently selected HCP
    - interaction_data: Staging dictionary for extracted fields before db commit
    - tool_result: Log of the most recently executed tool's response
    - next_action: Control routing string for conditional transitions
    """
    messages: Annotated[list, add_messages]
    current_hcp: Dict[str, Any]
    interaction_data: Dict[str, Any]
    tool_result: Dict[str, Any]
    next_action: str
