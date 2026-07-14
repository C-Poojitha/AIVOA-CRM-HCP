import json
import logging
from typing import Literal
from langgraph.graph import StateGraph, END
from langchain_core.messages import ToolMessage, AIMessage, BaseMessage
from backend.app.agent.state import AgentState
from backend.app.agent.tools import ALL_TOOLS, TOOLS_MAP
from backend.app.services.llm_service import get_llm

logger = logging.getLogger(__name__)

def call_model(state: AgentState):
    """
    Agent Node: Retreives the state message list, binds tools to the LLM, 
    and invokes the model to decide the next step (response or tool execution).
    """
    messages = state.get("messages", [])
    
    # Inject active HCP context so LLM knows the selected doctor's ID and hospital
    current_hcp = state.get("current_hcp")
    if current_hcp and current_hcp.get("id"):
        from langchain_core.messages import SystemMessage
        hcp_info = f"Active HCP Context: Selected Doctor is Dr. {current_hcp['name']} (ID: {current_hcp['id']}, Specialty: {current_hcp['specialty']}, Hospital: {current_hcp['hospital']})."
        messages = [SystemMessage(content=hcp_info)] + messages

    # Instantiates LLM using the current global key configuration
    llm = get_llm()
    llm_with_tools = llm.bind_tools(ALL_TOOLS)
    
    logger.info("Invoking LLM agent node...")
    response = llm_with_tools.invoke(messages)
    
    return {"messages": [response]}

def execute_tools(state: AgentState):
    """
    Tools Node: Intercepts tool calls in the LLM's response,
    executes the matching tool function with the provided arguments,
    and returns a ToolMessage to feed back to the LLM.
    """
    messages = state.get("messages", [])
    last_message = messages[-1]
    
    tool_outputs = []
    
    if hasattr(last_message, "tool_calls") and last_message.tool_calls:
        for tool_call in last_message.tool_calls:
            name = tool_call["name"]
            args = tool_call["args"]
            call_id = tool_call["id"]
            
            logger.info(f"LangGraph Agent executing tool: '{name}' with arguments: {args}")
            tool_func = TOOLS_MAP.get(name)
            if tool_func:
                try:
                    result = tool_func.invoke(args)
                except Exception as e:
                    logger.error(f"Error executing tool {name}: {e}")
                    result = json.dumps({"status": "error", "message": str(e)})
            else:
                result = json.dumps({"status": "error", "message": f"Tool '{name}' not found."})
                
            # Create a ToolMessage matching the ID
            tool_message = ToolMessage(
                content=str(result), 
                name=name, 
                tool_call_id=call_id
            )
            tool_outputs.append(tool_message)
            
    return {"messages": tool_outputs}

def should_continue(state: AgentState) -> Literal["tools", "__end__"]:
    """
    Router condition: If the last message from the agent contains
    tool calls, route to the 'tools' node. Otherwise, terminate.
    """
    messages = state.get("messages", [])
    last_message = messages[-1]
    
    if hasattr(last_message, "tool_calls") and last_message.tool_calls:
        logger.info(f"Agent requested tools: {[tc['name'] for tc in last_message.tool_calls]}. Routing to tools node.")
        return "tools"
    
    logger.info("Agent provided natural response. Finalizing execution.")
    return END

# Construct the Graph
workflow = StateGraph(AgentState)

# Add Nodes
workflow.add_node("agent", call_model)
workflow.add_node("tools", execute_tools)

# Define transitions
workflow.set_entry_point("agent")
workflow.add_conditional_edges(
    "agent",
    should_continue,
    {
        "tools": "tools",
        END: END
    }
)
workflow.add_edge("tools", "agent")

# Compile Graph
compiled_graph = workflow.compile()
