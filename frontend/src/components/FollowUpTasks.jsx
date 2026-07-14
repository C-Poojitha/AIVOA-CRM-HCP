import React from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { Calendar, CheckSquare, Square, Clock } from 'lucide-react';
import { updateTask, setLoading } from '../redux/interactionSlice';

export default function FollowUpTasks() {
  const dispatch = useDispatch();
  const selectedHcp = useSelector((state) => state.hcp.selectedHcp);
  const tasks = useSelector((state) => state.interaction.tasks);
  const settings = useSelector((state) => state.settings);

  // Filter tasks based on selected HCP
  // If no HCP selected, show all. If HCP selected, show only their tasks.
  const displayTasks = selectedHcp 
    ? tasks.filter((t) => t.hcp_id === selectedHcp.id)
    : tasks;

  const handleToggleStatus = async (task) => {
    const nextStatus = task.status === 'Completed' ? 'Pending' : 'Completed';
    
    try {
      const res = await fetch(`${settings.apiBaseUrl}/tasks/${task.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: nextStatus })
      });
      
      if (res.ok) {
        const data = await res.json();
        dispatch(updateTask(data));
      }
    } catch (e) {
      console.error("Error updating task status:", e);
    }
  };

  const isOverdue = (dateStr) => {
    const due = new Date(dateStr);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return due < today;
  };

  return (
    <div className="glass-panel" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', borderBottom: '1px solid var(--panel-border)', paddingBottom: '12px' }}>
        <Calendar size={16} style={{ color: 'var(--accent-secondary)' }} />
        <h3 style={{ fontSize: '15px', fontWeight: 600 }}>Action Items & Calendar</h3>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', maxHeight: '320px', overflowY: 'auto', paddingRight: '2px' }}>
        {displayTasks.map((t) => {
          const completed = t.status === 'Completed';
          const overdue = !completed && isOverdue(t.due_date);
          
          return (
            <div
              key={t.id}
              onClick={() => handleToggleStatus(t)}
              className="glass-panel-hover"
              style={{
                padding: '10px 12px',
                borderRadius: 'var(--radius-sm)',
                background: completed ? 'rgba(255,255,255,0.01)' : 'rgba(255, 255, 255, 0.02)',
                border: '1px solid var(--panel-border)',
                cursor: 'pointer',
                display: 'flex',
                gap: '10px',
                alignItems: 'flex-start',
                opacity: completed ? 0.6 : 1
              }}
            >
              <div style={{ color: completed ? 'var(--sentiment-positive)' : 'var(--text-muted)', flexShrink: 0, marginTop: '2px' }}>
                {completed ? <CheckSquare size={16} /> : <Square size={16} />}
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '3px', minWidth: 0, flex: 1 }}>
                <span style={{ 
                  fontSize: '12px', 
                  color: completed ? 'var(--text-muted)' : 'var(--text-primary)',
                  textDecoration: completed ? 'line-through' : 'none',
                  wordBreak: 'break-word',
                  fontWeight: 500
                }}>
                  {t.description}
                </span>

                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                  <span style={{ fontSize: '10px', color: 'var(--accent-primary)', fontWeight: 600 }}>
                    Dr. {t.hcp_name || 'HCP'}
                  </span>
                  
                  <div style={{ 
                    display: 'flex', 
                    alignItems: 'center', 
                    gap: '3px', 
                    fontSize: '10px', 
                    color: overdue ? 'var(--sentiment-negative)' : 'var(--text-muted)',
                    fontWeight: overdue ? 600 : 400
                  }}>
                    <Clock size={10} />
                    <span>Due: {t.due_date}</span>
                    {overdue && <span>(Overdue)</span>}
                  </div>
                </div>
              </div>
            </div>
          );
        })}

        {displayTasks.length === 0 && (
          <div style={{ textAlign: 'center', color: 'var(--text-muted)', fontSize: '12px', padding: '24px 0' }}>
            No pending tasks.
          </div>
        )}
      </div>
    </div>
  );
}
