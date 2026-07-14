import React, { useState } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { X, Save, Eye, EyeOff, Trash2 } from 'lucide-react';
import { setSettings, clearSettings } from '../redux/settingsSlice';
import { setSettingsModalOpen } from '../redux/uiSlice';

export default function SettingsModal() {
  const dispatch = useDispatch();
  const isOpen = useSelector((state) => state.ui.settingsModalOpen);
  const settings = useSelector((state) => state.settings);

  const [formData, setFormData] = useState({
    groqKey: settings.groqKey,
    modelName: settings.modelName,
    apiBaseUrl: settings.apiBaseUrl
  });

  const [showKey, setShowKey] = useState(false);

  if (!isOpen) return null;

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSave = (e) => {
    e.preventDefault();
    dispatch(setSettings(formData));
    dispatch(setSettingsModalOpen(false));
    alert("Settings updated successfully!");
  };

  const handleClear = () => {
    if (window.confirm("Are you sure you want to clear your credentials? This will return the application to Mock Mode.")) {
      dispatch(clearSettings());
      setFormData({
        groqKey: '',
        modelName: 'gemma2-9b-it',
        apiBaseUrl: 'http://127.0.0.1:8000/api'
      });
      dispatch(setSettingsModalOpen(false));
    }
  };

  return (
    <div className="modal-overlay">
      <div className="modal-content glass-panel" style={{ background: 'var(--bg-main)', border: '1px solid var(--panel-hover-border)' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid var(--panel-border)', paddingBottom: '12px', marginBottom: '16px' }}>
          <h3 style={{ fontSize: '15px', fontWeight: 600 }}>API Configuration Settings</h3>
          <button 
            onClick={() => dispatch(setSettingsModalOpen(false))} 
            className="secondary-btn" 
            style={{ padding: '4px', borderRadius: '50%', width: '28px', height: '28px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
          >
            <X size={14} />
          </button>
        </div>

        <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div className="form-group" style={{ position: 'relative' }}>
            <label className="form-label">Groq API Key</label>
            <input 
              type={showKey ? 'text' : 'password'} 
              name="groqKey" 
              placeholder="gsk_..." 
              value={formData.groqKey} 
              onChange={handleChange} 
              className="form-input" 
              style={{ paddingRight: '40px' }}
            />
            <button
              type="button"
              onClick={() => setShowKey(!showKey)}
              style={{ position: 'absolute', right: '12px', bottom: '10px', background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}
            >
              {showKey ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
            <span style={{ fontSize: '10px', color: 'var(--text-muted)', marginTop: '4px' }}>
              Leave blank to run in <b>Simulation Mode (No Key Needed)</b> using rule-based mock logic.
            </span>
          </div>

          <div className="form-group">
            <label className="form-label">Primary Agent Model</label>
            <select name="modelName" value={formData.modelName} onChange={handleChange} className="form-select">
              <option value="gemma2-9b-it">gemma2-9b-it (Recommended Fast)</option>
              <option value="llama-3.3-70b-versatile">llama-3.3-70b-versatile (Context rich)</option>
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">FastAPI Base URL</label>
            <input 
              type="text" 
              name="apiBaseUrl" 
              value={formData.apiBaseUrl} 
              onChange={handleChange} 
              className="form-input" 
              required 
            />
          </div>

          <div style={{ display: 'flex', gap: '10px', marginTop: '10px' }}>
            <button 
              type="button" 
              onClick={handleClear} 
              className="secondary-btn" 
              style={{ color: 'var(--sentiment-negative)', display: 'flex', alignItems: 'center', gap: '6px' }}
            >
              <Trash2 size={14} /> Reset
            </button>
            
            <button type="submit" className="primary-btn" style={{ flex: 1 }}>
              <Save size={16} /> Save settings
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
