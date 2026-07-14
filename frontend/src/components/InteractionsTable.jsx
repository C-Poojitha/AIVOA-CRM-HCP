import React, { useState, useEffect } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { Eye, Pencil, Trash2, Plus, Search, Calendar, AlertCircle } from 'lucide-react';
import { setAllInteractions, deleteInteraction, setFormDraft } from '../redux/interactionSlice';
import { setSelectedHcp } from '../redux/hcpSlice';
import { setCurrentView } from '../redux/uiSlice';

export default function InteractionsTable({ onEditClick }) {
  const dispatch = useDispatch();
  const settings = useSelector((state) => state.settings);
  const hcps = useSelector((state) => state.hcp.list);
  const allInteractions = useSelector((state) => state.interaction.allInteractions);

  const [loading, setLoading] = useState(false);
  const [filterHcp, setFilterHcp] = useState('All');
  const [filterType, setFilterType] = useState('All');
  const [searchTerm, setSearchTerm] = useState('');
  
  // Selected detail modal state
  const [selectedLog, setSelectedLog] = useState(null);

  useEffect(() => {
    fetchAllInteractions();
  }, [settings.apiBaseUrl]);

  const fetchAllInteractions = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${settings.apiBaseUrl}/interactions/`);
      if (res.ok) {
        const data = await res.json();
        dispatch(setAllInteractions(data));
      }
    } catch (e) {
      console.error("Error fetching all interactions:", e);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this interaction log?")) return;

    try {
      const res = await fetch(`${settings.apiBaseUrl}/interactions/${id}`, {
        method: 'DELETE'
      });
      if (res.ok) {
        dispatch(deleteInteraction(id));
        alert("Interaction log deleted successfully.");
      } else {
        alert("Failed to delete log.");
      }
    } catch (e) {
      console.error("Error deleting interaction:", e);
    }
  };

  const handleEdit = (inter) => {
    // 1. Find and set selected HCP context
    const hcp = hcps.find(h => h.id === inter.hcp_id);
    if (hcp) {
      dispatch(setSelectedHcp(hcp));
    }
    
    // 2. Trigger edit callback to populate the Form draft
    onEditClick(inter);
  };

  // Filter logic
  const filteredInteractions = allInteractions.filter((item) => {
    const matchesHcp = filterHcp === 'All' || String(item.hcp_id) === filterHcp;
    const matchesType = filterType === 'All' || item.type === filterType;
    
    const hcpName = item.hcp_name || '';
    const topics = item.topics || '';
    const summary = item.summary || '';
    
    const matchesSearch = 
      hcpName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      topics.toLowerCase().includes(searchTerm.toLowerCase()) ||
      summary.toLowerCase().includes(searchTerm.toLowerCase());
      
    return matchesHcp && matchesType && matchesSearch;
  });

  return (
    <div className="glass-panel" style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Header Area */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid var(--panel-border)', paddingBottom: '16px' }}>
        <div>
          <h2 style={{ fontSize: '18px', fontWeight: 700 }}>Interactions</h2>
          <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
            Timeline log of all logged clinical visits and calls
          </span>
        </div>
        <button 
          onClick={() => {
            dispatch(setCurrentView('log-interaction'));
          }}
          className="primary-btn"
          style={{ padding: '8px 16px', fontSize: '13px' }}
        >
          <Plus size={14} />
          New Interaction
        </button>
      </div>

      {/* Filters Row */}
      <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', alignItems: 'center' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', minWidth: '150px' }}>
          <label style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: 500 }}>Filter by HCP</label>
          <select 
            value={filterHcp} 
            onChange={(e) => setFilterHcp(e.target.value)} 
            className="form-select"
            style={{ height: '36px', padding: '6px 12px', fontSize: '13px' }}
          >
            <option value="All">All HCPs</option>
            {hcps.map(h => (
              <option key={h.id} value={h.id}>{h.name}</option>
            ))}
          </select>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', minWidth: '150px' }}>
          <label style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: 500 }}>Filter by Type</label>
          <select 
            value={filterType} 
            onChange={(e) => setFilterType(e.target.value)} 
            className="form-select"
            style={{ height: '36px', padding: '6px 12px', fontSize: '13px' }}
          >
            <option value="All">All Types</option>
            <option value="In-person">In-person</option>
            <option value="Video Call">Video Call</option>
            <option value="Phone">Phone</option>
            <option value="Email">Email</option>
          </select>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', flex: 1, minWidth: '200px' }}>
          <label style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: 500 }}>Search Notes</label>
          <div style={{ position: 'relative' }}>
            <Search size={14} style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
            <input 
              type="text" 
              placeholder="Search topics, summaries..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="form-input"
              style={{ paddingLeft: '32px', height: '36px', fontSize: '13px' }}
            />
          </div>
        </div>
      </div>

      {/* Table Container */}
      <div style={{ overflowX: 'auto', border: '1px solid var(--panel-border)', borderRadius: 'var(--radius-sm)' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '13px' }}>
          <thead>
            <tr style={{ background: 'rgba(255,255,255,0.02)', borderBottom: '1px solid var(--panel-border)' }}>
              <th style={{ padding: '12px 16px', fontWeight: 600, color: 'var(--text-secondary)' }}>Date</th>
              <th style={{ padding: '12px 16px', fontWeight: 600, color: 'var(--text-secondary)' }}>HCP / Doctor</th>
              <th style={{ padding: '12px 16px', fontWeight: 600, color: 'var(--text-secondary)' }}>Type</th>
              <th style={{ padding: '12px 16px', fontWeight: 600, color: 'var(--text-secondary)' }}>Topic</th>
              <th style={{ padding: '12px 16px', fontWeight: 600, color: 'var(--text-secondary)' }}>Sentiment</th>
              <th style={{ padding: '12px 16px', fontWeight: 600, color: 'var(--text-secondary)' }}>Next Follow-up</th>
              <th style={{ padding: '12px 16px', fontWeight: 600, color: 'var(--text-secondary)', textAlign: 'center' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan="7" style={{ textAlign: 'center', padding: '32px', color: 'var(--text-muted)' }}>
                  Loading interactions list...
                </td>
              </tr>
            ) : filteredInteractions.length === 0 ? (
              <tr>
                <td colSpan="7" style={{ textAlign: 'center', padding: '32px', color: 'var(--text-muted)' }}>
                  No interaction records found.
                </td>
              </tr>
            ) : (
              filteredInteractions.map((item) => {
                const sentimentClass = item.sentiment ? `badge-${item.sentiment.toLowerCase()}` : 'badge-neutral';
                return (
                  <tr key={item.id} className="table-row-hover" style={{ borderBottom: '1px solid var(--panel-border)' }}>
                    <td style={{ padding: '14px 16px', whiteSpace: 'nowrap', fontWeight: 500 }}>{item.date}</td>
                    <td style={{ padding: '14px 16px', fontWeight: 600, color: 'var(--accent-secondary)' }}>
                      {item.hcp_name || `HCP ID #${item.hcp_id}`}
                    </td>
                    <td style={{ padding: '14px 16px' }}>
                      <span style={{ background: 'rgba(255,255,255,0.04)', padding: '2px 8px', borderRadius: '10px', fontSize: '11px' }}>
                        {item.type}
                      </span>
                    </td>
                    <td style={{ padding: '14px 16px', maxWidth: '180px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={item.topics}>
                      {item.topics || 'None'}
                    </td>
                    <td style={{ padding: '14px 16px' }}>
                      <span className={`badge ${sentimentClass}`}>
                        {item.sentiment}
                      </span>
                    </td>
                    <td style={{ padding: '14px 16px', maxWidth: '200px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={item.followup_notes}>
                      {item.followup_notes || <span style={{ color: 'var(--text-muted)' }}>None</span>}
                    </td>
                    <td style={{ padding: '14px 16px', textAlign: 'center' }}>
                      <div style={{ display: 'flex', gap: '8px', justifyContent: 'center' }}>
                        <button 
                          onClick={() => setSelectedLog(item)}
                          style={{ border: 'none', background: 'transparent', color: 'var(--text-secondary)', cursor: 'pointer', padding: '4px' }}
                          title="View Details"
                        >
                          <Eye size={14} />
                        </button>
                        <button 
                          onClick={() => handleEdit(item)}
                          style={{ border: 'none', background: 'transparent', color: 'var(--accent-primary)', cursor: 'pointer', padding: '4px' }}
                          title="Edit Interaction"
                        >
                          <Pencil size={14} />
                        </button>
                        <button 
                          onClick={() => handleDelete(item.id)}
                          style={{ border: 'none', background: 'transparent', color: 'var(--sentiment-negative)', cursor: 'pointer', padding: '4px' }}
                          title="Delete Log"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination Footer Mock */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '12px', color: 'var(--text-secondary)' }}>
        <div>
          Showing 1 to {filteredInteractions.length} of {filteredInteractions.length} entries
        </div>
        <div style={{ display: 'flex', gap: '4px' }}>
          <button className="secondary-btn" style={{ padding: '4px 10px', fontSize: '11px', borderRadius: '4px' }} disabled>Previous</button>
          <button className="primary-btn" style={{ padding: '4px 10px', fontSize: '11px', borderRadius: '4px' }}>1</button>
          <button className="secondary-btn" style={{ padding: '4px 10px', fontSize: '11px', borderRadius: '4px' }} disabled>Next</button>
        </div>
      </div>

      {/* Log Detail Modal */}
      {selectedLog && (
        <div className="modal-overlay" onClick={() => setSelectedLog(null)}>
          <div className="modal-content glass-panel" style={{ width: '90%', maxWidth: '600px', display: 'flex', flexDirection: 'column', gap: '16px' }} onClick={e => e.stopPropagation()}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid var(--panel-border)', paddingBottom: '12px' }}>
              <h3 style={{ fontSize: '16px', fontWeight: 700 }}>Interaction Details #{selectedLog.id}</h3>
              <button 
                onClick={() => setSelectedLog(null)}
                style={{ border: 'none', background: 'transparent', color: 'var(--text-secondary)', cursor: 'pointer', fontSize: '16px', fontWeight: 'bold' }}
              >
                &times;
              </button>
            </div>
            
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', fontSize: '13px' }}>
              <div>
                <b style={{ color: 'var(--text-muted)' }}>HCP / Doctor:</b>
                <p style={{ fontWeight: 600, color: 'var(--accent-secondary)', marginTop: '4px' }}>{selectedLog.hcp_name}</p>
              </div>
              <div>
                <b style={{ color: 'var(--text-muted)' }}>Date & Type:</b>
                <p style={{ marginTop: '4px' }}>{selectedLog.date} ({selectedLog.type})</p>
              </div>
              <div style={{ gridColumn: 'span 2' }}>
                <b style={{ color: 'var(--text-muted)' }}>Discussion Topics:</b>
                <p style={{ marginTop: '4px', fontWeight: 500 }}>{selectedLog.topics || 'None'}</p>
              </div>
              <div style={{ gridColumn: 'span 2' }}>
                <b style={{ color: 'var(--text-muted)' }}>Clinical Summary:</b>
                <p style={{ marginTop: '4px', background: 'rgba(0,0,0,0.15)', padding: '10px', borderRadius: '6px', borderLeft: '3px solid var(--accent-primary)', lineHeight: 1.5 }}>
                  {selectedLog.summary}
                </p>
              </div>
              <div style={{ gridColumn: 'span 2' }}>
                <b style={{ color: 'var(--text-muted)' }}>Sentiment Detected:</b>
                <div style={{ marginTop: '4px' }}>
                  <span className={`badge badge-${selectedLog.sentiment?.toLowerCase() || 'neutral'}`}>
                    {selectedLog.sentiment}
                  </span>
                </div>
              </div>
              <div style={{ gridColumn: 'span 2' }}>
                <b style={{ color: 'var(--text-muted)' }}>Follow-up Action Items:</b>
                <p style={{ marginTop: '4px', color: 'var(--accent-secondary)', fontWeight: 550 }}>{selectedLog.followup_notes || 'None Scheduled'}</p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
