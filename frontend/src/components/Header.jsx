import React from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { Settings, Sun, Moon } from 'lucide-react';
import { toggleTheme, setSettingsModalOpen } from '../redux/uiSlice';

export default function Header() {
  const dispatch = useDispatch();
  const theme = useSelector((state) => state.ui.theme);
  const currentView = useSelector((state) => state.ui.currentView);

  // Format view title
  const getViewTitle = () => {
    switch (currentView) {
      case 'log-interaction':
        return 'Log HCP Interaction';
      case 'interactions':
        return 'Interactions';
      case 'hcp-management':
        return 'HCP Management';
      case 'tasks':
        return 'Follow-Up Tasks';
      case 'analytics':
        return 'Analytics & Clinical Insights';
      case 'dashboard':
        return 'Dashboard Overview';
      default:
        return 'CRM Workspace';
    }
  };

  return (
    <header className="app-header glass-panel" style={{ padding: '0 24px' }}>
      {/* Dynamic View Title */}
      <h2 style={{ fontSize: '18px', fontWeight: 700, color: 'var(--text-primary)' }}>
        {getViewTitle()}
      </h2>

      {/* Action buttons */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginLeft: 'auto' }}>
        <button
          onClick={() => dispatch(toggleTheme())}
          className="secondary-btn"
          style={{ width: '36px', height: '36px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyItems: 'center', justifyContent: 'center', padding: 0 }}
          title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
        >
          {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
        </button>

        <button
          onClick={() => dispatch(setSettingsModalOpen(true))}
          className="secondary-btn"
          style={{ width: '76px', height: '32px', borderRadius: '6px', display: 'flex', alignItems: 'center', justifyItems: 'center', justifyContent: 'center', gap: '6px', fontSize: '12px', fontWeight: 600, border: '1px solid var(--panel-border)', background: 'var(--input-bg)' }}
          title="API Configuration"
        >
          <Settings size={13} />
          Settings
        </button>
      </div>
    </header>
  );
}
