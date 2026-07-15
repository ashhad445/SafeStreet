import { useEffect, useState } from 'react';
import DashboardShell from '../../components/DashboardShell';
import SubmitIncidentForm from '../../components/incidents/SubmitIncidentForm';
import MyReportsList from '../../components/incidents/MyReportsList';
import IncidentMap, { type MapFilters } from '../../components/map/IncidentMap';
import IncidentDetailPanel from '../../components/map/IncidentDetailPanel';
import MapFilterBar from '../../components/map/MapFilterBar';
import { incidentsApi, type Incident } from '../../api/incidents.api';
import { socketApi } from '../../api/socket';

type Tab = 'reports' | 'map';
type ModalState = 'closed' | 'form' | 'success';

export default function CitizenDashboard() {
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState<ModalState>('closed');
  const [successRef, setSuccessRef] = useState('');
  const [tab, setTab] = useState<Tab>('reports');
  const [mapFilters, setMapFilters] = useState<MapFilters>({ category: '', heatmap: false });
  const [mapSelected, setMapSelected] = useState<Incident | null>(null);
  const [toastMsg, setToastMsg] = useState('');

  const fetchMy = async () => {
    try {
      const data = await incidentsApi.getMy();
      setIncidents(data);
    } catch {
      // silently fail — user will see empty state
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { 
    fetchMy(); 
    
    // Connect WebSockets
    const token = localStorage.getItem('token');
    if (token) {
      const socket = socketApi.connect(token);
      socket.on('incident.status_changed', (payload: any) => {
        setToastMsg(`Status update: Incident ${payload.incidentId} is now ${payload.status}`);
        setTimeout(() => setToastMsg(''), 5000);
        fetchMy(); // auto-refresh list
      });
    }

    return () => {
      socketApi.disconnect();
    };
  }, []);

  const handleSuccess = (ref: string) => {
    setSuccessRef(ref);
    setModal('success');
    fetchMy();
  };

  const total    = incidents.length;
  const open     = incidents.filter((i) => ['OPEN', 'ASSIGNED', 'IN_PROGRESS'].includes(i.status)).length;
  const resolved = incidents.filter((i) => ['RESOLVED', 'CLOSED'].includes(i.status)).length;

  return (
    <DashboardShell
      role="CITIZEN"
      title="My Reports"
      subtitle="Submit and track your infrastructure reports in real time"
      accentColor="#22d3ee"
      icon="🏙️"
    >
      {/* Global Toast */}
      {toastMsg && (
        <div style={{
          position: 'fixed', top: 20, right: 20, zIndex: 9999,
          background: 'var(--accent)', color: '#000', padding: '12px 20px',
          borderRadius: 'var(--radius-md)', fontWeight: 700,
          boxShadow: '0 4px 12px rgba(0,0,0,0.5)',
        }} className="animate-fade-in">
          🔔 {toastMsg}
        </div>
      )}

      {/* Stats bar */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16, marginBottom: 24 }}>
        {[
          { label: 'Total Reports', value: total,    color: '#6366f1' },
          { label: 'In Progress',   value: open,     color: '#f59e0b' },
          { label: 'Resolved',      value: resolved, color: '#10b981' },
        ].map(({ label, value, color }) => (
          <div key={label} className="glass-card" style={{ padding: '20px 24px' }}>
            <div style={{ fontSize: '2rem', fontWeight: 800, color }}>{value}</div>
            <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginTop: 4 }}>{label}</div>
          </div>
        ))}
      </div>

      {/* Tab bar + Report button */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 0 }}>
        <div style={{ display: 'flex', gap: 0, borderBottom: '1px solid var(--border-subtle)' }}>
          {(['reports', 'map'] as Tab[]).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              style={{
                padding: '10px 20px', background: 'none', border: 'none',
                borderBottom: `2px solid ${tab === t ? 'var(--accent)' : 'transparent'}`,
                color: tab === t ? 'var(--accent)' : 'var(--text-muted)',
                fontWeight: tab === t ? 700 : 400,
                fontSize: '0.9rem', cursor: 'pointer', transition: 'var(--transition)',
              }}
            >
              {t === 'reports' ? '📋 My Reports' : '🗺️ City Map'}
            </button>
          ))}
        </div>
        <button
          id="open-submit-modal"
          className="btn btn-primary"
          style={{ padding: '9px 18px', marginBottom: 1 }}
          onClick={() => setModal('form')}
        >
          + Report Incident
        </button>
      </div>

      {/* Tab: My Reports */}
      {tab === 'reports' && (
        <div style={{ marginTop: 20 }}>
          <MyReportsList incidents={incidents} loading={loading} />
        </div>
      )}

      {/* Tab: City Map */}
      {tab === 'map' && (
        <div style={{
          marginTop: 16, borderRadius: 'var(--radius-lg)',
          overflow: 'hidden', border: '1px solid var(--border)',
          position: 'relative', height: 520,
          display: 'flex', flexDirection: 'column',
        }}>
          <MapFilterBar filters={mapFilters} onChange={setMapFilters} />
          <div style={{ flex: 1, position: 'relative' }}>
            <IncidentMap
              filters={mapFilters}
              onSelect={setMapSelected}
              selectedId={mapSelected?.id}
            />
            <IncidentDetailPanel
              incident={mapSelected}
              onClose={() => setMapSelected(null)}
            />
          </div>
        </div>
      )}

      {/* Modal */}
      {modal !== 'closed' && (
        <div
          style={{
            position: 'fixed', inset: 0, zIndex: 1000,
            background: 'rgba(0,0,0,0.75)', backdropFilter: 'blur(6px)',
            display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20,
          }}
          onClick={(e) => { if (e.target === e.currentTarget) setModal('closed'); }}
        >
          <div className="glass-card animate-scale-in"
            style={{ width: '100%', maxWidth: 560, maxHeight: '90vh', overflowY: 'auto', padding: 28 }}
          >
            {modal === 'form' && (
              <>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
                  <h2 style={{ fontSize: '1.25rem', fontWeight: 700 }}>Report an Incident</h2>
                  <button onClick={() => setModal('closed')}
                    style={{ background: 'none', border: 'none', color: 'var(--text-muted)', fontSize: '1.4rem', cursor: 'pointer', lineHeight: 1 }}
                    aria-label="Close">×</button>
                </div>
                <SubmitIncidentForm onSuccess={handleSuccess} onClose={() => setModal('closed')} />
              </>
            )}
            {modal === 'success' && (
              <div style={{ textAlign: 'center', padding: '20px 0' }}>
                <div style={{ fontSize: 64, marginBottom: 16 }}>✅</div>
                <h2 style={{ fontSize: '1.5rem', fontWeight: 800, marginBottom: 8 }}>Report Submitted!</h2>
                <p className="text-muted" style={{ marginBottom: 20 }}>
                  Your incident has been received and is being reviewed.
                </p>
                <div style={{
                  background: 'var(--accent-soft)', border: '1px solid var(--border)',
                  borderRadius: 'var(--radius-md)', padding: '14px 24px', marginBottom: 24,
                }}>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: 4 }}>Reference Number</div>
                  <div style={{ fontSize: '1.5rem', fontWeight: 800, letterSpacing: '0.08em', color: 'var(--accent)' }}>
                    {successRef}
                  </div>
                </div>
                <p className="text-sm text-muted" style={{ marginBottom: 24 }}>Save this number to track your report's progress.</p>
                <button className="btn btn-primary btn-full" onClick={() => setModal('closed')}>
                  Back to My Reports
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </DashboardShell>
  );
}
