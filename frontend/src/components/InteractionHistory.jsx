import React from 'react';
import { useSelector } from 'react-redux';
import { Calendar, MessageSquare, Phone, Mail, Video, FileText, Printer, AlertCircle } from 'lucide-react';

export default function InteractionHistory({ onEditClick }) {
  const selectedHcp = useSelector((state) => state.hcp.selectedHcp);
  const history = useSelector((state) => state.interaction.history);
  const loading = useSelector((state) => state.interaction.loading);

  const getIcon = (type) => {
    switch (type?.toLowerCase()) {
      case 'phone': return <Phone size={14} />;
      case 'email': return <Mail size={14} />;
      case 'video call': return <Video size={14} />;
      default: return <MessageSquare size={14} />;
    }
  };

  const handlePrint = () => {
    window.print();
  };

  if (!selectedHcp) {
    return (
      <div className="glass-panel" style={{ padding: '36px', textAlign: 'center', color: 'var(--text-muted)', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '12px' }}>
        <AlertCircle size={32} style={{ color: 'var(--text-muted)', opacity: 0.5 }} />
        <h4 style={{ color: 'var(--text-secondary)', fontSize: '15px' }}>No Doctor Selected</h4>
        <p style={{ fontSize: '12px', maxWidth: '300px' }}>Select a healthcare professional from the sidebar to view their full discussion history timeline.</p>
      </div>
    );
  }

  return (
    <div className="glass-panel" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid var(--panel-border)', paddingBottom: '12px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <FileText size={16} style={{ color: 'var(--accent-primary)' }} />
          <h3 style={{ fontSize: '15px', fontWeight: 600 }}>Discussion Timeline</h3>
        </div>
        
        {history.length > 0 && (
          <button onClick={handlePrint} className="secondary-btn" style={{ padding: '6px 12px', fontSize: '11px', display: 'flex', alignItems: 'center', gap: '6px', borderRadius: '20px' }}>
            <Printer size={12} />
            Export PDF
          </button>
        )}
      </div>

      {loading ? (
        <div style={{ textAlign: 'center', padding: '24px', color: 'var(--text-muted)' }}>Loading history...</div>
      ) : history.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '24px 12px', color: 'var(--text-muted)', display: 'flex', flexDirection: 'column', gap: '8px', alignItems: 'center' }}>
          <span style={{ fontSize: '24px' }}>📝</span>
          <span style={{ fontSize: '13px', color: 'var(--text-secondary)', fontWeight: 500 }}>No interactions logged yet</span>
          <span style={{ fontSize: '11px', maxWidth: '240px' }}>Log a discussion with Dr. {selectedHcp.name} using the structured form or conversation assistant.</span>
        </div>
      ) : (
        <div className="timeline">
          {history.map((inter) => {
            const sentimentClass = inter.sentiment ? `badge-${inter.sentiment.toLowerCase()}` : 'badge-neutral';
            return (
              <div key={inter.id} className="timeline-item">
                <div className={`timeline-dot ${inter.sentiment?.toLowerCase() || 'neutral'}`}></div>
                
                <div className="timeline-card glass-panel" style={{ borderRadius: 'var(--radius-sm)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyItems: 'center', justifyContent: 'space-between', marginBottom: '8px', flexWrap: 'wrap', gap: '8px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '11px', color: 'var(--text-secondary)', fontWeight: 500 }}>
                      <Calendar size={12} />
                      {inter.date}
                      <span style={{ display: 'flex', alignItems: 'center', gap: '4px', background: 'rgba(255,255,255,0.04)', padding: '2px 8px', borderRadius: '10px' }}>
                        {getIcon(inter.type)}
                        {inter.type}
                      </span>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <span className={`badge ${sentimentClass}`}>
                        {inter.sentiment || 'Neutral'}
                      </span>
                      <button 
                        onClick={() => onEditClick(inter)}
                        style={{ border: 'none', background: 'transparent', color: 'var(--accent-primary)', fontSize: '11px', cursor: 'pointer', fontWeight: 600 }}
                      >
                        Edit
                      </button>
                    </div>
                  </div>

                  {inter.topics && (
                    <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '6px' }}>
                      Discussed: {inter.topics}
                    </div>
                  )}

                  <p style={{ fontSize: '12px', color: 'var(--text-secondary)', lineHeight: 1.5, background: 'rgba(0,0,0,0.1)', padding: '8px', borderRadius: '4px', borderLeft: '2px solid var(--panel-border)', marginBottom: '8px' }}>
                    {inter.summary}
                  </p>

                  {inter.followup_notes && (
                    <div style={{ fontSize: '11px', color: 'var(--text-muted)', display: 'flex', gap: '4px', alignItems: 'flex-start' }}>
                      <span style={{ fontWeight: 600, color: 'var(--accent-secondary)' }}>Follow-up:</span>
                      <span>{inter.followup_notes}</span>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
