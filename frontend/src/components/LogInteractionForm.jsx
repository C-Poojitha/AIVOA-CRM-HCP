import React, { useState, useEffect } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { Save, Sparkles, X } from 'lucide-react';
import { addInteraction, updateInteraction, setFormDraft, clearFormDraft, setLoading, setError } from '../redux/interactionSlice';
import { setSelectedHcp } from '../redux/hcpSlice';

export default function LogInteractionForm({ editTarget, onCancelEdit, onLoggedSuccess }) {
  const dispatch = useDispatch();
  const hcps = useSelector((state) => state.hcp.list);
  const selectedHcp = useSelector((state) => state.hcp.selectedHcp);
  const settings = useSelector((state) => state.settings);
  const formData = useSelector((state) => state.interaction.formDraft);
  
  const [aiLoading, setAiLoading] = useState(false);

  // Sync selectedHcp with formDraft hcp_id
  useEffect(() => {
    if (editTarget) {
      dispatch(setFormDraft({
        hcp_id: String(editTarget.hcp_id),
        type: editTarget.type,
        date: editTarget.date,
        topics: editTarget.topics || '',
        detail: '', // No raw detail for loaded logs
        summary: editTarget.summary || '',
        sentiment: editTarget.sentiment || 'Neutral',
        followup_notes: editTarget.followup_notes || ''
      }));
    } else {
      dispatch(setFormDraft({
        hcp_id: selectedHcp ? String(selectedHcp.id) : ''
      }));
    }
  }, [editTarget, selectedHcp]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    dispatch(setFormDraft({ [name]: value }));
  };

  const handleHcpChange = (e) => {
    const hcpIdStr = e.target.value;
    dispatch(setFormDraft({ hcp_id: hcpIdStr }));
    if (!hcpIdStr) {
      dispatch(setSelectedHcp(null));
    } else {
      const hcp = hcps.find(h => String(h.id) === hcpIdStr);
      if (hcp) {
        dispatch(setSelectedHcp(hcp));
      }
    }
  };

  // AI Summary Generator
  const handleAiSummarize = async () => {
    if (!formData.detail.trim()) {
      alert("Please enter some Notes / Discussion Summary first.");
      return;
    }

    setAiLoading(true);
    try {
      const payload = {
        message: `Summarize this clinical discussion detail into a professional 2-sentence CRM meeting summary and determine the doctor's sentiment (Positive, Neutral, or Negative) and any follow-up actions: "${formData.detail}"`,
        history: [],
        groq_api_key: settings.groqKey,
        model_name: settings.modelName,
        hcp_id: selectedHcp ? selectedHcp.id : (formData.hcp_id ? parseInt(formData.hcp_id) : undefined)
      };

      const res = await fetch(`${settings.apiBaseUrl}/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      
      const data = await res.json();
      
      if (res.ok) {
        dispatch(setFormDraft({
          summary: data.response || '',
          sentiment: data.sentiment_detected || 'Neutral'
        }));
      } else {
        alert("AI summarization failed. Please verify your Groq Key.");
      }
    } catch (e) {
      console.error(e);
      alert("Error contacting AI agent.");
    } finally {
      setAiLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.hcp_id) {
      alert("Please select a Healthcare Professional first.");
      return;
    }

    dispatch(setLoading(true));
    try {
      const isEdit = !!editTarget;
      const url = isEdit 
        ? `${settings.apiBaseUrl}/interactions/${editTarget.id}`
        : `${settings.apiBaseUrl}/interactions/`;
        
      const method = isEdit ? 'PUT' : 'POST';
      
      const payload = {
        hcp_id: parseInt(formData.hcp_id),
        type: formData.type,
        date: formData.date,
        topics: formData.topics,
        summary: formData.summary || formData.detail || "Interaction logged.",
        sentiment: formData.sentiment,
        followup_notes: formData.followup_notes
      };

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      
      const data = await res.json();
      
      if (res.ok) {
        if (isEdit) {
          dispatch(updateInteraction(data));
          onCancelEdit();
        } else {
          dispatch(addInteraction(data));
          dispatch(clearFormDraft());
        }
        if (onLoggedSuccess) onLoggedSuccess();
      } else {
        dispatch(setError("Failed to save interaction."));
      }
    } catch (e) {
      dispatch(setError(e.message));
    } finally {
      dispatch(setLoading(false));
    }
  };

  return (
    <form onSubmit={handleSubmit} className="glass-panel" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '16px', height: '100%' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid var(--panel-border)', paddingBottom: '12px' }}>
        <h3 style={{ fontSize: '15px', fontWeight: 600 }}>
          {editTarget ? `Edit Interaction Log #${editTarget.id}` : 'Structured Form'}
        </h3>
        {editTarget && (
          <button 
            type="button" 
            onClick={onCancelEdit} 
            className="secondary-btn" 
            style={{ padding: '4px 8px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', width: '28px', height: '28px' }}
          >
            <X size={14} />
          </button>
        )}
      </div>

      {/* HCP Select Dropdown */}
      <div className="form-group">
        <label className="form-label">HCP / Doctor Name</label>
        <select 
          name="hcp_id" 
          value={formData.hcp_id} 
          onChange={handleHcpChange} 
          className="form-select"
          required
        >
          <option value="">Select doctor</option>
          {hcps.map(h => (
            <option key={h.id} value={h.id}>{h.name} ({h.specialty})</option>
          ))}
        </select>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
        <div className="form-group">
          <label className="form-label">Interaction Type</label>
          <select name="type" value={formData.type} onChange={handleChange} className="form-select">
            <option value="In-person">In-person</option>
            <option value="Video Call">Video Call</option>
            <option value="Phone">Phone</option>
            <option value="Email">Email</option>
          </select>
        </div>

        <div className="form-group">
          <label className="form-label">Date</label>
          <input type="date" name="date" value={formData.date} onChange={handleChange} className="form-input" required />
        </div>
      </div>

      <div className="form-group">
        <label className="form-label">Discussion Topic</label>
        <input 
          type="text" 
          name="topics" 
          placeholder="E.g. Product discussion" 
          value={formData.topics} 
          onChange={handleChange} 
          className="form-input" 
          required 
        />
      </div>

      {!editTarget && (
        <div className="form-group" style={{ position: 'relative' }}>
          <label className="form-label">Notes / Discussion Summary</label>
          <textarea 
            name="detail" 
            rows="3" 
            placeholder="Type meeting notes here. Then click AI Summarize." 
            value={formData.detail} 
            onChange={handleChange} 
            className="form-textarea" 
            style={{ paddingBottom: '36px' }}
          />
          <button
            type="button"
            onClick={handleAiSummarize}
            disabled={aiLoading}
            className="primary-btn"
            style={{ position: 'absolute', right: '8px', bottom: '8px', padding: '6px 12px', fontSize: '11px', borderRadius: '20px' }}
          >
            <Sparkles size={12} />
            {aiLoading ? 'Analyzing...' : 'AI Summarize'}
          </button>
        </div>
      )}

      <div className="form-group">
        <label className="form-label">Summary (Auto-filled)</label>
        <textarea 
          name="summary" 
          rows="3" 
          placeholder="AI-generated summary will appear here..." 
          value={formData.summary} 
          onChange={handleChange} 
          className="form-textarea" 
          required 
        />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
        <div className="form-group">
          <label className="form-label">Sentiment (Auto-filled)</label>
          <select name="sentiment" value={formData.sentiment} onChange={handleChange} className="form-select">
            <option value="Positive">Positive</option>
            <option value="Neutral">Neutral</option>
            <option value="Negative">Negative</option>
          </select>
        </div>

        <div className="form-group">
          <label className="form-label">Follow-up (Auto-filled)</label>
          <input 
            type="text" 
            name="followup_notes" 
            placeholder="Follow-up tasks..." 
            value={formData.followup_notes} 
            onChange={handleChange} 
            className="form-input" 
          />
        </div>
      </div>

      <button type="submit" className="primary-btn" style={{ width: '100%', padding: '12px', marginTop: 'auto' }}>
        <Save size={16} />
        {editTarget ? 'Update Log' : 'Submit'}
      </button>
    </form>
  );
}
