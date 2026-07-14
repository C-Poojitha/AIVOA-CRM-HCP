import React from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { 
  LayoutDashboard, 
  Users, 
  PlusSquare, 
  History, 
  CheckSquare, 
  BarChart2, 
  Settings, 
  Activity 
} from 'lucide-react';
import { setCurrentView, setSettingsModalOpen } from '../redux/uiSlice';

export default function Sidebar() {
  const dispatch = useDispatch();
  const currentView = useSelector((state) => state.ui.currentView);

  const menuItems = [
    { id: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard size={16} /> },
    { id: 'hcp-management', label: 'HCP Management', icon: <Users size={16} /> },
    { id: 'log-interaction', label: 'Log Interaction', icon: <PlusSquare size={16} /> },
    { id: 'interactions', label: 'Interactions', icon: <History size={16} /> },
    { id: 'tasks', label: 'Tasks', icon: <CheckSquare size={16} /> },
    { id: 'analytics', label: 'Analytics', icon: <BarChart2 size={16} /> },
  ];

  return (
    <aside className="app-sidebar glass-panel" style={{ width: 'var(--sidebar-width)', padding: '24px 16px', display: 'flex', flexDirection: 'column', gap: '24px', zIndex: 90 }}>
      {/* Brand Header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '0 8px', borderBottom: '1px solid var(--panel-border)', paddingBottom: '16px' }}>
        <div style={{ background: 'var(--accent-gradient)', width: '32px', height: '32px', borderRadius: 'var(--radius-sm)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white' }}>
          <Activity size={18} />
        </div>
        <span style={{ fontSize: '18px', fontWeight: 800, background: 'var(--accent-gradient)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', letterSpacing: '-0.5px' }}>
          AI-VOA CRM
        </span>
      </div>

      {/* Navigation List */}
      <nav style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '6px' }}>
        {menuItems.map((item) => {
          const isActive = currentView === item.id;
          return (
            <button
              key={item.id}
              onClick={() => dispatch(setCurrentView(item.id))}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                width: '100%',
                padding: '12px 16px',
                border: 'none',
                borderRadius: '8px',
                background: isActive ? 'var(--accent-primary)' : 'transparent',
                color: isActive ? '#ffffff' : 'var(--text-secondary)',
                fontSize: '13px',
                fontWeight: isActive ? 600 : 500,
                cursor: 'pointer',
                textAlign: 'left',
                transition: 'all 0.2s ease',
                position: 'relative'
              }}
              className={isActive ? '' : 'sidebar-btn-hover'}
            >
              {isActive && (
                <div style={{ position: 'absolute', left: 0, top: '25%', bottom: '25%', width: '4px', background: '#ffffff', borderRadius: '0 4px 4px 0' }} />
              )}
              {item.icon}
              {item.label}
            </button>
          );
        })}

        {/* Settings button at the bottom of navigation */}
        <button
          onClick={() => dispatch(setSettingsModalOpen(true))}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            width: '100%',
            padding: '12px 16px',
            border: 'none',
            borderRadius: '8px',
            background: 'transparent',
            color: 'var(--text-secondary)',
            fontSize: '13px',
            fontWeight: 500,
            cursor: 'pointer',
            textAlign: 'left',
            transition: 'all 0.2s ease',
            marginTop: 'auto'
          }}
          className="sidebar-btn-hover"
        >
          <Settings size={16} />
          Settings
        </button>
      </nav>

      {/* User Session Mock */}
      <div style={{ borderTop: '1px solid var(--panel-border)', paddingTop: '16px', display: 'flex', alignItems: 'center', gap: '10px', paddingLeft: '8px' }}>
        <div style={{ width: '32px', height: '32px', borderRadius: '50%', background: 'rgba(255,255,255,0.06)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '12px', fontWeight: 'bold', border: '1px solid var(--panel-border)' }}>
          SR
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}>
          <span style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            Sales Rep Mode
          </span>
          <span style={{ fontSize: '10px', color: 'var(--text-muted)' }}>
            Active Session
          </span>
        </div>
      </div>
    </aside>
  );
}
