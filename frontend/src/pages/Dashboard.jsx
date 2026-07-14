import React, { useEffect, useState } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { 
  Users, 
  Award, 
  TrendingUp, 
  Activity, 
  Calendar,
  Smile,
  Meh,
  Frown
} from 'lucide-react';

import Header from '../components/Header';
import Sidebar from '../components/Sidebar';
import LogInteractionForm from '../components/LogInteractionForm';
import ChatInterface from '../components/ChatInterface';
import InteractionsTable from '../components/InteractionsTable';
import HcpDirectory from '../components/HcpDirectory';
import InteractionHistory from '../components/InteractionHistory';
import FollowUpTasks from '../components/FollowUpTasks';
import SettingsModal from '../components/SettingsModal';

import { setHcps, setLoading as setHcpLoading, setError as setHcpError } from '../redux/hcpSlice';
import { setHistory, setTasks, setAllInteractions, setLoading as setInterLoading } from '../redux/interactionSlice';
import { setCurrentView } from '../redux/uiSlice';

export default function Dashboard() {
  const dispatch = useDispatch();
  const selectedHcp = useSelector((state) => state.hcp.selectedHcp);
  const currentView = useSelector((state) => state.ui.currentView);
  const settings = useSelector((state) => state.settings);
  const theme = useSelector((state) => state.ui.theme);
  const hcps = useSelector((state) => state.hcp.list);
  const allInteractions = useSelector((state) => state.interaction.allInteractions);
  const tasks = useSelector((state) => state.interaction.tasks);

  const [editTarget, setEditTarget] = useState(null);

  // Apply theme dynamically to document root
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  // Fetch HCPs and Tasks on mount
  useEffect(() => {
    fetchHcps();
    fetchTasks();
    fetchAllInteractions();
  }, [settings.apiBaseUrl]);

  // Fetch history when active HCP changes
  useEffect(() => {
    if (selectedHcp) {
      fetchHcpHistory(selectedHcp.id);
    } else {
      dispatch(setHistory([]));
    }
  }, [selectedHcp, settings.apiBaseUrl]);

  const fetchHcps = async () => {
    dispatch(setHcpLoading(true));
    try {
      const res = await fetch(`${settings.apiBaseUrl}/hcps/`);
      if (res.ok) {
        const data = await res.json();
        dispatch(setHcps(data));
      } else {
        dispatch(setHcpError("Failed to fetch HCP list."));
      }
    } catch (e) {
      dispatch(setHcpError(e.message));
    } finally {
      dispatch(setHcpLoading(false));
    }
  };

  const fetchTasks = async () => {
    try {
      const res = await fetch(`${settings.apiBaseUrl}/tasks/`);
      if (res.ok) {
        const data = await res.json();
        dispatch(setTasks(data));
      }
    } catch (e) {
      console.error("Error fetching tasks:", e);
    }
  };

  const fetchAllInteractions = async () => {
    try {
      const res = await fetch(`${settings.apiBaseUrl}/interactions/`);
      if (res.ok) {
        const data = await res.json();
        dispatch(setAllInteractions(data));
      }
    } catch (e) {
      console.error("Error fetching all interactions:", e);
    }
  };

  const fetchHcpHistory = async (hcpId) => {
    dispatch(setInterLoading(true));
    try {
      const res = await fetch(`${settings.apiBaseUrl}/interactions/hcp/${hcpId}`);
      if (res.ok) {
        const data = await res.json();
        dispatch(setHistory(data));
      }
    } catch (e) {
      console.error("Error fetching interaction history:", e);
    } finally {
      dispatch(setInterLoading(false));
    }
  };

  const handleLoggedSuccess = () => {
    // Refresh history, all interactions list, and tasks instantly
    if (selectedHcp) {
      fetchHcpHistory(selectedHcp.id);
    }
    fetchAllInteractions();
    fetchTasks();
  };

  const handleEditTrigger = (interaction) => {
    setEditTarget(interaction);
    dispatch(setCurrentView('log-interaction')); // Navigate to side-by-side view for editing
  };

  // Helper for computing dashboard statistics
  const totalHcps = hcps.length;
  const totalInters = allInteractions.length;
  const pendingTasks = tasks.filter(t => t.status === 'Pending').length;
  const positiveInters = allInteractions.filter(i => i.sentiment?.toLowerCase() === 'positive').length;
  const positivePercentage = totalInters > 0 ? Math.round((positiveInters / totalInters) * 100) : 0;

  // Render view panels dynamically
  const renderContent = () => {
    switch (currentView) {
      case 'dashboard':
        return (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
            {/* Stats Grid */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '20px' }}>
              <div className="glass-panel" style={{ padding: '20px', display: 'flex', alignItems: 'center', gap: '16px' }}>
                <div style={{ width: '48px', height: '48px', borderRadius: '12px', background: 'var(--accent-glow)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--accent-primary)' }}>
                  <Users size={22} />
                </div>
                <div>
                  <span style={{ fontSize: '11px', color: 'var(--text-secondary)', fontWeight: 500 }}>Total Doctor Profiles</span>
                  <h3 style={{ fontSize: '24px', fontWeight: 700, marginTop: '4px' }}>{totalHcps}</h3>
                </div>
              </div>

              <div className="glass-panel" style={{ padding: '20px', display: 'flex', alignItems: 'center', gap: '16px' }}>
                <div style={{ width: '48px', height: '48px', borderRadius: '12px', background: 'rgba(168,85,247,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--accent-secondary)' }}>
                  <Activity size={22} />
                </div>
                <div>
                  <span style={{ fontSize: '11px', color: 'var(--text-secondary)', fontWeight: 500 }}>Interactions Logged</span>
                  <h3 style={{ fontSize: '24px', fontWeight: 700, marginTop: '4px' }}>{totalInters}</h3>
                </div>
              </div>

              <div className="glass-panel" style={{ padding: '20px', display: 'flex', alignItems: 'center', gap: '16px' }}>
                <div style={{ width: '48px', height: '48px', borderRadius: '12px', background: 'rgba(245,158,11,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--sentiment-neutral)' }}>
                  <Calendar size={22} />
                </div>
                <div>
                  <span style={{ fontSize: '11px', color: 'var(--text-secondary)', fontWeight: 500 }}>Pending Tasks</span>
                  <h3 style={{ fontSize: '24px', fontWeight: 700, marginTop: '4px' }}>{pendingTasks}</h3>
                </div>
              </div>

              <div className="glass-panel" style={{ padding: '20px', display: 'flex', alignItems: 'center', gap: '16px' }}>
                <div style={{ width: '48px', height: '48px', borderRadius: '12px', background: 'var(--sentiment-positive-bg)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--sentiment-positive)' }}>
                  <Smile size={22} />
                </div>
                <div>
                  <span style={{ fontSize: '11px', color: 'var(--text-secondary)', fontWeight: 500 }}>Positive Sentiment Rate</span>
                  <h3 style={{ fontSize: '24px', fontWeight: 700, marginTop: '4px' }}>{positivePercentage}%</h3>
                </div>
              </div>
            </div>

            {/* Dashboard Workspace */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 400px', gap: '24px' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                <div className="glass-panel" style={{ padding: '20px' }}>
                  <h3 style={{ fontSize: '14px', fontWeight: 600, borderBottom: '1px solid var(--panel-border)', paddingBottom: '12px', marginBottom: '16px' }}>
                    Recent Interactions Activity
                  </h3>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    {allInteractions.slice(0, 5).map(inter => (
                      <div key={inter.id} style={{ padding: '12px', border: '1px solid var(--panel-border)', borderRadius: '8px', background: 'rgba(255,255,255,0.01)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div>
                          <b style={{ fontSize: '13px', color: 'var(--text-primary)' }}>{inter.hcp_name}</b>
                          <p style={{ fontSize: '11px', color: 'var(--text-secondary)', marginTop: '2px' }}>{inter.topics || 'Clinical discussion'}</p>
                          <span style={{ fontSize: '10px', color: 'var(--text-muted)', marginTop: '4px', display: 'inline-block' }}>{inter.date} ({inter.type})</span>
                        </div>
                        <span className={`badge badge-${inter.sentiment?.toLowerCase() || 'neutral'}`}>
                          {inter.sentiment}
                        </span>
                      </div>
                    ))}
                    {allInteractions.length === 0 && (
                      <div style={{ textAlign: 'center', padding: '24px', color: 'var(--text-muted)', fontSize: '12px' }}>No interactions recorded yet.</div>
                    )}
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                <FollowUpTasks />
              </div>
            </div>
          </div>
        );

      case 'hcp-management':
        return (
          <div style={{ display: 'grid', gridTemplateColumns: '320px 1fr', gap: '24px', alignItems: 'start' }}>
            <HcpDirectory />

            <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
              {selectedHcp ? (
                <>
                  {/* Bio Card */}
                  <div className="glass-panel" style={{ padding: '20px', display: 'flex', gap: '20px', alignItems: 'center' }}>
                    <div style={{ background: 'var(--accent-glow)', border: '1px solid var(--panel-hover-border)', width: '48px', height: '48px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--accent-primary)', fontSize: '20px', fontWeight: 'bold' }}>
                      {selectedHcp.name.split(' ').map(n => n[0]).join('')}
                    </div>
                    <div>
                      <h2 style={{ fontSize: '18px', fontWeight: 700 }}>{selectedHcp.name}</h2>
                      <span style={{ fontSize: '12px', color: 'var(--accent-secondary)', fontWeight: 600 }}>{selectedHcp.specialty} Specialist</span>
                      <p style={{ fontSize: '11px', color: 'var(--text-secondary)', marginTop: '4px', maxWidth: '600px' }}>
                        <b>Clinical Prefs:</b> {selectedHcp.notes || 'None logged.'}
                      </p>
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 350px', gap: '24px', alignItems: 'start' }}>
                    {/* Specific doctor interaction timeline */}
                    <InteractionHistory onEditClick={handleEditTrigger} />

                    {/* Stats Widget */}
                    <div className="glass-panel" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', borderBottom: '1px solid var(--panel-border)', paddingBottom: '10px' }}>
                        <Award size={15} style={{ color: 'var(--sentiment-positive)' }} />
                        <h3 style={{ fontSize: '13px', fontWeight: 600 }}>Prescription Insights</h3>
                      </div>
                      <p style={{ fontSize: '12px', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                        {selectedHcp.prescription_patterns || 'No prescription patterns recorded for this doctor.'}
                      </p>
                    </div>
                  </div>
                </>
              ) : (
                <div className="glass-panel" style={{ padding: '64px', textAlign: 'center', color: 'var(--text-muted)', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '16px' }}>
                  <div style={{ fontSize: '48px' }}>👤</div>
                  <h2 style={{ color: 'var(--text-primary)', fontSize: '18px', fontWeight: 700 }}>HCP Details Workspace</h2>
                  <p style={{ fontSize: '12px', maxWidth: '380px', lineHeight: 1.5 }}>
                    Select a healthcare professional from the directory on the left to review their clinical profile, prescription insights, and full interaction timeline.
                  </p>
                </div>
              )}
            </div>
          </div>
        );

      case 'log-interaction':
        return (
          <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: '24px', alignItems: 'stretch', minHeight: '600px' }}>
            <LogInteractionForm 
              editTarget={editTarget} 
              onCancelEdit={() => setEditTarget(null)} 
              onLoggedSuccess={handleLoggedSuccess} 
            />
            <ChatInterface onLoggedSuccess={handleLoggedSuccess} />
          </div>
        );

      case 'interactions':
        return (
          <InteractionsTable onEditClick={handleEditTrigger} />
        );

      case 'tasks':
        return (
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 380px', gap: '24px', alignItems: 'start' }}>
            <div className="glass-panel" style={{ padding: '24px' }}>
              <h2 style={{ fontSize: '16px', fontWeight: 700, borderBottom: '1px solid var(--panel-border)', paddingBottom: '12px', marginBottom: '16px' }}>
                Follow-up Calendar Tasks
              </h2>
              <FollowUpTasks isFullWidth />
            </div>
            <div className="glass-panel" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', borderBottom: '1px solid var(--panel-border)', paddingBottom: '10px' }}>
                <TrendingUp size={15} style={{ color: 'var(--accent-primary)' }} />
                <h3 style={{ fontSize: '13px', fontWeight: 600 }}>Task Execution Guide</h3>
              </div>
              <p style={{ fontSize: '12px', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                Tasks represent clinic deliverables such as sample kits refills, onboarding patients to the app, or scheduling regional clinical seminars. Always check tasks off when completed to keep CRM metrics accurate.
              </p>
            </div>
          </div>
        );

      case 'analytics':
        // Compute counts
        const typeCounts = allInteractions.reduce((acc, curr) => {
          acc[curr.type] = (acc[curr.type] || 0) + 1;
          return acc;
        }, {});

        const sentimentCounts = allInteractions.reduce((acc, curr) => {
          acc[curr.sentiment] = (acc[curr.sentiment] || 0) + 1;
          return acc;
        }, { Positive: 0, Neutral: 0, Negative: 0 });

        return (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
            <div className="glass-panel" style={{ padding: '24px' }}>
              <h2 style={{ fontSize: '16px', fontWeight: 700, borderBottom: '1px solid var(--panel-border)', paddingBottom: '12px', marginBottom: '20px' }}>
                Clinical Interactions Analysis
              </h2>
              
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '32px' }}>
                {/* Sentiment Distribution */}
                <div>
                  <h3 style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '16px' }}>
                    Sentiment Distribution
                  </h3>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                    <div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', marginBottom: '4px' }}>
                        <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}><Smile size={14} style={{ color: 'var(--sentiment-positive)' }} /> Positive</span>
                        <b>{sentimentCounts.Positive} logs</b>
                      </div>
                      <div style={{ height: '8px', background: 'rgba(255,255,255,0.04)', borderRadius: '4px', overflow: 'hidden' }}>
                        <div style={{ height: '100%', background: 'var(--sentiment-positive)', width: `${totalInters > 0 ? (sentimentCounts.Positive / totalInters) * 100 : 0}%` }} />
                      </div>
                    </div>

                    <div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', marginBottom: '4px' }}>
                        <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}><Meh size={14} style={{ color: 'var(--sentiment-neutral)' }} /> Neutral</span>
                        <b>{sentimentCounts.Neutral} logs</b>
                      </div>
                      <div style={{ height: '8px', background: 'rgba(255,255,255,0.04)', borderRadius: '4px', overflow: 'hidden' }}>
                        <div style={{ height: '100%', background: 'var(--sentiment-neutral)', width: `${totalInters > 0 ? (sentimentCounts.Neutral / totalInters) * 100 : 0}%` }} />
                      </div>
                    </div>

                    <div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', marginBottom: '4px' }}>
                        <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}><Frown size={14} style={{ color: 'var(--sentiment-negative)' }} /> Negative</span>
                        <b>{sentimentCounts.Negative} logs</b>
                      </div>
                      <div style={{ height: '8px', background: 'rgba(255,255,255,0.04)', borderRadius: '4px', overflow: 'hidden' }}>
                        <div style={{ height: '100%', background: 'var(--sentiment-negative)', width: `${totalInters > 0 ? (sentimentCounts.Negative / totalInters) * 100 : 0}%` }} />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Medium Distribution */}
                <div>
                  <h3 style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '16px' }}>
                    Interaction Channels
                  </h3>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    {['In-person', 'Video Call', 'Phone', 'Email'].map(channel => {
                      const count = typeCounts[channel] || 0;
                      const pct = totalInters > 0 ? Math.round((count / totalInters) * 100) : 0;
                      return (
                        <div key={channel}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', marginBottom: '4px' }}>
                            <span>{channel}</span>
                            <span>{count} logs ({pct}%)</span>
                          </div>
                          <div style={{ height: '8px', background: 'rgba(255,255,255,0.04)', borderRadius: '4px', overflow: 'hidden' }}>
                            <div style={{ height: '100%', background: 'var(--accent-primary)', width: `${pct}%` }} />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg-main)' }}>
      <Header />
      
      <div className="app-container">
        <Sidebar />
        
        <main className="app-main-content" style={{ gridTemplateColumns: '1fr', width: 'calc(100% - var(--sidebar-width))' }}>
          <div className="dashboard-center">
            {/* View Render */}
            <div>
              {renderContent()}
            </div>
          </div>
        </main>
      </div>

      <SettingsModal />
    </div>
  );
}
