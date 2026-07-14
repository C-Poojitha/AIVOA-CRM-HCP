import React, { useState, useRef, useEffect } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { Send, Mic, MicOff, Trash2, Bot, HelpCircle, Check, Calendar } from 'lucide-react';
import { addMessage, setLoading, setSentiment, setSuggestedTask, clearChat } from '../redux/chatSlice';
import { addTask, setFormDraft } from '../redux/interactionSlice';
import VoiceButton from './VoiceButton';

export default function ChatInterface({ onLoggedSuccess }) {
  const dispatch = useDispatch();
  const selectedHcp = useSelector((state) => state.hcp.selectedHcp);
  const settings = useSelector((state) => state.settings);
  const { messages, loading, sentimentDetected, suggestedTask } = useSelector((state) => state.chat);

  const [input, setInput] = useState('');
  const chatEndRef = useRef(null);

  // Auto scroll to bottom
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const handleSend = async (textToSend) => {
    const text = textToSend || input;
    if (!text.trim()) return;

    if (!selectedHcp) {
      alert("Please select a Healthcare Professional first.");
      return;
    }

    // Add user message to Redux
    dispatch(addMessage({ role: 'user', content: text }));
    if (!textToSend) setInput('');
    dispatch(setLoading(true));

    try {
      // Build history for API
      // Only send last 10 messages to keep context window clean
      const apiHistory = messages.slice(-10).map(m => ({
        role: m.role,
        content: m.content
      }));

      const payload = {
        message: text,
        history: apiHistory,
        groq_api_key: settings.groqKey,
        model_name: settings.modelName,
        hcp_id: selectedHcp.id
      };

      const res = await fetch(`${settings.apiBaseUrl}/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      const data = await res.json();

      if (res.ok) {
        dispatch(addMessage({ role: 'assistant', content: data.response }));
        if (data.sentiment_detected) {
          dispatch(setSentiment(data.sentiment_detected));
        }
        if (data.suggested_task) {
          dispatch(setSuggestedTask(data.suggested_task));
        }
        if (data.logged_interaction) {
          dispatch(setFormDraft({
            hcp_id: String(data.logged_interaction.hcp_id),
            type: data.logged_interaction.type,
            date: data.logged_interaction.date,
            topics: data.logged_interaction.topics || '',
            detail: '', // clear raw notes
            summary: data.logged_interaction.summary || '',
            sentiment: data.logged_interaction.sentiment || 'Neutral',
            followup_notes: data.logged_interaction.followup_notes || ''
          }));
        }
        // Trigger parent callback to refresh timeline and tasks!
        if (onLoggedSuccess) onLoggedSuccess();
      } else {
        dispatch(addMessage({ 
          role: 'assistant', 
          content: `Failed to get response: ${data.detail || 'Verify your backend configuration.'}` 
        }));
      }
    } catch (e) {
      dispatch(addMessage({ 
        role: 'assistant', 
        content: 'Error: Could not connect to the backend server. Please verify FastAPI is running.' 
      }));
    } finally {
      dispatch(setLoading(false));
    }
  };

  const handleVoiceInput = (transcript) => {
    setInput(transcript);
  };

  const handleAcceptTask = async () => {
    if (!suggestedTask || !selectedHcp) return;

    try {
      // Add one week out for due date
      const futureDate = new Date();
      futureDate.setDate(futureDate.getDate() + 7);
      const dueStr = futureDate.toISOString().split('T')[0];

      const payload = {
        hcp_id: selectedHcp.id,
        description: suggestedTask.description || "Follow up task from chat",
        due_date: dueStr,
        status: "Pending"
      };

      const res = await fetch(`${settings.apiBaseUrl}/tasks`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (res.ok) {
        const data = await res.json();
        dispatch(addTask(data));
        dispatch(setSuggestedTask(null));
        alert("Task scheduled successfully!");
      }
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div className="glass-panel chat-container" style={{ height: '100%' }}>
      {/* Chat Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyItems: 'center', justifyContent: 'space-between', padding: '12px 16px', borderBottom: '1px solid var(--panel-border)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Bot size={18} style={{ color: 'var(--accent-primary)' }} />
          <div>
            <h3 style={{ fontSize: '13px', fontWeight: 600 }}>AI Assistant</h3>
            <span style={{ fontSize: '10px', color: 'var(--text-muted)' }}>
              Powered by LangGraph ({settings.groqKey ? settings.modelName : 'Mock Mode'})
            </span>
          </div>
        </div>

        <button 
          onClick={() => dispatch(clearChat())}
          className="secondary-btn" 
          style={{ padding: '6px', borderRadius: '50%', width: '30px', height: '30px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
          title="Clear Chat Logs"
        >
          <Trash2 size={12} />
        </button>
      </div>

      {/* Message List */}
      <div className="chat-messages">
        {messages.map((m, index) => (
          <div key={index} className={`chat-bubble ${m.role}`}>
            {m.content}
          </div>
        ))}
        {loading && (
          <div className="chat-bubble assistant" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>Agent is executing tools</span>
            <div className="typing-indicator">
              <span className="typing-dot"></span>
              <span className="typing-dot"></span>
              <span className="typing-dot"></span>
            </div>
          </div>
        )}
        <div ref={chatEndRef} />
      </div>

      {/* Dynamic AI Sentiment/Task Card */}
      {(sentimentDetected !== 'Neutral' || suggestedTask) && (
        <div style={{ padding: '10px 16px', borderTop: '1px solid var(--panel-border)', background: 'rgba(255,255,255,0.01)', display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <div style={{ display: 'flex', gap: '16px', fontSize: '11px' }}>
            {sentimentDetected !== 'Neutral' && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Detected Sentiment:</span>
                <span className={`badge badge-${sentimentDetected.toLowerCase()}`}>
                  {sentimentDetected}
                </span>
              </div>
            )}
            
            {suggestedTask && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginLeft: 'auto' }}>
                <Calendar size={12} style={{ color: 'var(--accent-secondary)' }} />
                <span style={{ color: 'var(--text-secondary)', fontWeight: 500 }}>Follow-up Suggested</span>
                <button 
                  onClick={handleAcceptTask}
                  style={{ border: 'none', background: 'var(--accent-gradient)', color: 'white', padding: '2px 8px', borderRadius: '10px', cursor: 'pointer', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '2px' }}
                >
                  <Check size={10} /> Add Task
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Input area */}
      <div className="chat-input-area">
        <VoiceButton onTranscript={handleVoiceInput} />

        <input
          type="text"
          placeholder={selectedHcp ? `Message Dr. ${selectedHcp.name.split(' ').pop()}'s agent...` : "Select an HCP to begin chatting..."}
          disabled={!selectedHcp || loading}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleSend()}
          className="form-input"
          style={{ flex: 1, borderRadius: '24px', height: '40px', background: 'var(--input-bg)' }}
        />

        <button 
          onClick={() => handleSend()}
          disabled={!selectedHcp || loading || !input.trim()}
          className="primary-btn"
          style={{ width: '40px', height: '40px', borderRadius: '50%', padding: 0, flexShrink: 0 }}
        >
          <Send size={16} />
        </button>
      </div>
    </div>
  );
}
