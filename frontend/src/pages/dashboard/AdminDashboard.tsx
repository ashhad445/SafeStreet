import { useEffect, useState } from 'react';
import DashboardShell from '../../components/DashboardShell';
import { analyticsApi, type SlaCompliance, type VolumeData, type CategoryData } from '../../api/analytics.api';
import { usersApi, type User } from '../../api/users.api';
import { incidentsApi } from '../../api/incidents.api';

type Tab = 'analytics' | 'users' | 'incidents';

export default function AdminDashboard() {
  const [tab, setTab] = useState<Tab>('analytics');
  
  // Analytics State
  const [slaData, setSlaData] = useState<SlaCompliance[]>([]);
  const [volumeData, setVolumeData] = useState<VolumeData[]>([]);
  const [categoryData, setCategoryData] = useState<CategoryData[]>([]);
  const [loadingAnalytics, setLoadingAnalytics] = useState(true);

  // Users State
  const [users, setUsers] = useState<User[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(true);
  const [actionMsg, setActionMsg] = useState('');

  const fetchAnalytics = async () => {
    setLoadingAnalytics(true);
    try {
      const [sla, vol, cat] = await Promise.all([
        analyticsApi.getSlaCompliance(),
        analyticsApi.getVolumeOverTime(),
        analyticsApi.getCategoryBreakdown(),
      ]);
      setSlaData(sla);
      setVolumeData(vol);
      setCategoryData(cat);
    } catch { /* ignore */ }
    setLoadingAnalytics(false);
  };

  const fetchUsers = async () => {
    setLoadingUsers(true);
    try {
      const data = await usersApi.getWorkers(); // Reusing the list all users endpoint
      setUsers(data as any); 
    } catch { /* ignore */ }
    setLoadingUsers(false);
  };

  // Incidents State (for Admin deletion)
  const [incidents, setIncidents] = useState<any[]>([]);
  const [loadingIncidents, setLoadingIncidents] = useState(false);

  const fetchIncidents = async () => {
    setLoadingIncidents(true);
    try {
      // Just fetch recent 50 for quick admin management
      const res = await incidentsApi.getAll({ limit: 50 });
      setIncidents(res.data);
    } catch { /* ignore */ }
    setLoadingIncidents(false);
  };

  const handleDeleteIncident = async (id: string) => {
    if (window.confirm('Are you sure you want to permanently delete this incident?')) {
      try {
        await incidentsApi.deleteIncident(id);
        setActionMsg('Incident deleted successfully');
        setTimeout(() => setActionMsg(''), 3000);
        fetchIncidents();
      } catch {
        setActionMsg('Failed to delete incident');
      }
    }
  };

  useEffect(() => {
    if (tab === 'analytics') fetchAnalytics();
    if (tab === 'users') fetchUsers();
    if (tab === 'incidents') fetchIncidents();
  }, [tab]);

  const handleRoleChange = async (id: string, newRole: string) => {
    try {
      await usersApi.update(id, { role: newRole as any });
      setActionMsg('Role updated successfully');
      setTimeout(() => setActionMsg(''), 3000);
      fetchUsers();
    } catch {
      setActionMsg('Failed to update role');
    }
  };

  return (
    <DashboardShell
      role="ADMIN"
      title="System Administration"
      subtitle="Platform analytics and access control"
      accentColor="#8b5cf6"
      icon="⚙️"
    >
      {actionMsg && (
        <div style={{
          position: 'fixed', top: 20, right: 20, zIndex: 9999,
          background: 'var(--accent)', color: '#000', padding: '12px 20px',
          borderRadius: 'var(--radius-md)', fontWeight: 700,
        }} className="animate-fade-in">
          {actionMsg}
        </div>
      )}

      {/* Tab switcher */}
      <div style={{ display: 'flex', gap: 0, borderBottom: '1px solid var(--border-subtle)', marginBottom: 20 }}>
        {(['analytics', 'users', 'incidents'] as Tab[]).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            style={{
              padding: '10px 24px', background: 'none', border: 'none',
              borderBottom: `2px solid ${tab === t ? 'var(--accent)' : 'transparent'}`,
              color: tab === t ? 'var(--accent)' : 'var(--text-muted)',
              fontWeight: tab === t ? 700 : 400, fontSize: '0.9rem',
              cursor: 'pointer', transition: 'var(--transition)',
            }}
          >
            {t === 'analytics' ? '📊 Performance Analytics' : t === 'users' ? '👥 User Management' : '🗑️ Manage Incidents'}
          </button>
        ))}
      </div>

      {tab === 'analytics' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 24, paddingBottom: 40 }}>
          {/* Top row */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24 }}>
            {/* SLA Compliance */}
            <div className="glass-card" style={{ padding: 24 }}>
              <div className="form-label" style={{ marginBottom: 16 }}>SLA Compliance by Department</div>
              {loadingAnalytics ? <div style={{ height: 200, opacity: 0.5 }} className="animate-pulse" /> : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  {slaData.map((d) => (
                    <div key={d.department}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', marginBottom: 6 }}>
                        <span style={{ fontWeight: 600 }}>{d.department}</span>
                        <span>{d.complianceRate}% ({d.totalIncidents - d.breachedIncidents}/{d.totalIncidents})</span>
                      </div>
                      <div style={{ height: 8, background: 'rgba(255,255,255,0.1)', borderRadius: 999, overflow: 'hidden' }}>
                        <div style={{
                          height: '100%',
                          width: `${d.complianceRate}%`,
                          background: d.complianceRate > 90 ? '#10b981' : d.complianceRate > 75 ? '#f59e0b' : '#ef4444',
                          transition: 'width 1s ease-out',
                        }} />
                      </div>
                    </div>
                  ))}
                  {slaData.length === 0 && <div className="text-muted">No data available</div>}
                </div>
              )}
            </div>

            {/* Category Breakdown */}
            <div className="glass-card" style={{ padding: 24 }}>
              <div className="form-label" style={{ marginBottom: 16 }}>Incidents by Category</div>
              {loadingAnalytics ? <div style={{ height: 200, opacity: 0.5 }} className="animate-pulse" /> : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  {categoryData.sort((a,b) => b.count - a.count).map((d) => {
                    const max = Math.max(...categoryData.map(c => c.count));
                    const pct = (d.count / max) * 100;
                    return (
                      <div key={d.category}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', marginBottom: 6 }}>
                          <span style={{ fontWeight: 600 }}>{d.category.replace('_', ' ')}</span>
                          <span>{d.count}</span>
                        </div>
                        <div style={{ height: 8, background: 'rgba(255,255,255,0.1)', borderRadius: 999, overflow: 'hidden' }}>
                          <div style={{ height: '100%', width: `${pct}%`, background: '#8b5cf6', transition: 'width 1s ease-out' }} />
                        </div>
                      </div>
                    );
                  })}
                  {categoryData.length === 0 && <div className="text-muted">No data available</div>}
                </div>
              )}
            </div>
          </div>

          {/* Bottom row: Volume */}
          <div className="glass-card" style={{ padding: 24 }}>
            <div className="form-label" style={{ marginBottom: 16 }}>Incident Volume Over Time</div>
            {loadingAnalytics ? <div style={{ height: 150, opacity: 0.5 }} className="animate-pulse" /> : (
              <div style={{ display: 'flex', alignItems: 'flex-end', gap: 4, height: 150, paddingBottom: 20, borderBottom: '1px solid var(--border-subtle)' }}>
                {volumeData.map((d) => {
                  const max = Math.max(...volumeData.map(v => v.count));
                  const h = Math.max((d.count / max) * 100, 5); // min 5% height
                  return (
                    <div key={d.date} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
                      <div style={{
                        width: '100%', height: `${h}%`,
                        background: 'linear-gradient(to top, rgba(139, 92, 246, 0.2), #8b5cf6)',
                        borderRadius: '4px 4px 0 0',
                      }} title={`${d.date}: ${d.count}`} />
                    </div>
                  );
                })}
              </div>
            )}
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.7rem', color: 'var(--text-muted)', marginTop: 8 }}>
              <span>{volumeData[0]?.date}</span>
              <span>{volumeData[volumeData.length - 1]?.date}</span>
            </div>
          </div>
        </div>
      )}

      {tab === 'users' && (
        <div className="glass-card" style={{ overflow: 'hidden' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.9rem' }}>
            <thead>
              <tr style={{ background: 'rgba(255,255,255,0.05)', textAlign: 'left', borderBottom: '1px solid var(--border)' }}>
                <th style={{ padding: '14px 20px', fontWeight: 600 }}>Name</th>
                <th style={{ padding: '14px 20px', fontWeight: 600 }}>Email</th>
                <th style={{ padding: '14px 20px', fontWeight: 600 }}>Role</th>
                <th style={{ padding: '14px 20px', fontWeight: 600 }}>Department</th>
              </tr>
            </thead>
            <tbody>
              {loadingUsers ? (
                <tr><td colSpan={4} style={{ padding: 40, textAlign: 'center', color: 'var(--text-muted)' }}>Loading users...</td></tr>
              ) : users.map((u) => (
                <tr key={u.id} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                  <td style={{ padding: '14px 20px', fontWeight: 600 }}>{u.name}</td>
                  <td style={{ padding: '14px 20px', color: 'var(--text-secondary)' }}>{u.email}</td>
                  <td style={{ padding: '14px 20px' }}>
                    <select
                      className="form-select"
                      style={{ padding: '6px 28px 6px 12px', fontSize: '0.8rem', width: 'auto' }}
                      value={u.role}
                      onChange={(e) => handleRoleChange(u.id, e.target.value)}
                    >
                      <option value="CITIZEN">Citizen</option>
                      <option value="FIELD_WORKER">Field Worker</option>
                      <option value="SUPERVISOR">Supervisor</option>
                      <option value="ADMIN">Admin</option>
                    </select>
                  </td>
                  <td style={{ padding: '14px 20px', color: 'var(--text-muted)' }}>
                    {u.department || '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'incidents' && (
        <div className="glass-card" style={{ overflow: 'hidden' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.9rem' }}>
            <thead>
              <tr style={{ background: 'rgba(255,255,255,0.05)', textAlign: 'left', borderBottom: '1px solid var(--border)' }}>
                <th style={{ padding: '14px 20px', fontWeight: 600 }}>Reference</th>
                <th style={{ padding: '14px 20px', fontWeight: 600 }}>Title</th>
                <th style={{ padding: '14px 20px', fontWeight: 600 }}>Status</th>
                <th style={{ padding: '14px 20px', fontWeight: 600, textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loadingIncidents ? (
                <tr><td colSpan={4} style={{ padding: 40, textAlign: 'center', color: 'var(--text-muted)' }}>Loading incidents...</td></tr>
              ) : incidents.map((inc) => (
                <tr key={inc.id} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                  <td style={{ padding: '14px 20px' }}><code style={{ background: 'rgba(255,255,255,0.1)', padding: '2px 6px', borderRadius: 4 }}>{inc.referenceNumber}</code></td>
                  <td style={{ padding: '14px 20px', fontWeight: 600 }}>{inc.title}</td>
                  <td style={{ padding: '14px 20px' }}>{inc.status}</td>
                  <td style={{ padding: '14px 20px', textAlign: 'right' }}>
                    <button 
                      className="btn btn-outline" 
                      style={{ borderColor: 'var(--error)', color: 'var(--error)', padding: '4px 12px', fontSize: '0.8rem' }}
                      onClick={() => handleDeleteIncident(inc.id)}
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
              {!loadingIncidents && incidents.length === 0 && (
                <tr><td colSpan={4} style={{ padding: 40, textAlign: 'center', color: 'var(--text-muted)' }}>No incidents found.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </DashboardShell>
  );
}
