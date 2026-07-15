import { useEffect, useState } from 'react';
import DashboardShell from '../../components/DashboardShell';
import IncidentMap, { type MapFilters } from '../../components/map/IncidentMap';
import MapFilterBar from '../../components/map/MapFilterBar';
import IncidentDetailPanel from '../../components/map/IncidentDetailPanel';
import { incidentsApi, type Incident, type PaginatedIncidents } from '../../api/incidents.api';
import { socketApi } from '../../api/socket';

type Tab = 'map' | 'list';

const STATUS_COLOR: Record<string, { bg: string; color: string }> = {
  OPEN:        { bg: 'rgba(99,102,241,.15)',  color: '#818cf8' },
  ASSIGNED:    { bg: 'rgba(34,211,238,.12)',  color: '#22d3ee' },
  IN_PROGRESS: { bg: 'rgba(245,158,11,.12)', color: '#f59e0b' },
  RESOLVED:    { bg: 'rgba(16,185,129,.12)', color: '#10b981' },
  CLOSED:      { bg: 'rgba(100,116,139,.12)', color: '#94a3b8' },
  DUPLICATE:   { bg: 'rgba(239,68,68,.12)',  color: '#f87171' },
};

const PRIORITY_COLOR: Record<string, string> = {
  CRITICAL: '#ef4444', HIGH: '#f59e0b', STANDARD: '#94a3b8',
};

function timeAgo(d: string) {
  const diff = Date.now() - new Date(d).getTime();
  const h = Math.floor(diff / 3600000);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}

export default function SupervisorDashboard() {
  const [tab, setTab] = useState<Tab>('map');
  const [mapFilters, setMapFilters] = useState<MapFilters>({ category: '', heatmap: false });
  const [mapSelected, setMapSelected] = useState<Incident | null>(null);
  const [listData, setListData] = useState<PaginatedIncidents | null>(null);
  const [listPage, setListPage] = useState(1);
  const [listStatus, setListStatus] = useState('');
  const [listDept, setListDept] = useState('');
  const [listSelected, setListSelected] = useState<Incident | null>(null);
  const [loadingList, setLoadingList] = useState(false);
  const [toastMsg, setToastMsg] = useState<{ text: string; type: 'info' | 'warn' | 'err' } | null>(null);

  const showToast = (text: string, type: 'info' | 'warn' | 'err' = 'info') => {
    setToastMsg({ text, type });
    setTimeout(() => setToastMsg(null), 6000);
  };

  const fetchList = async () => {
    setLoadingList(true);
    try {
      const params: Record<string, any> = { page: listPage, limit: 25 };
      if (listStatus) params.status = listStatus;
      if (listDept) params.department = listDept;
      const data = await incidentsApi.getAll(params);
      setListData(data);
    } catch { /* ignore */ } finally { setLoadingList(false); }
  };

  useEffect(() => { if (tab === 'list') fetchList(); }, [tab, listPage, listStatus, listDept]);

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (token) {
      const socket = socketApi.connect(token);
      
      socket.on('incident.status_changed', (payload: any) => {
        showToast(`Status update: Incident ${payload.incidentId} is now ${payload.status}`);
        if (tab === 'list') fetchList();
      });

      socket.on('sla.alert', (payload: any) => {
        const type = payload.flag === 'RED' ? 'err' : 'warn';
        showToast(`SLA Alert: Incident ${payload.referenceNumber} is ${payload.flag}`, type);
        if (tab === 'list') fetchList();
      });
    }

    return () => {
      socketApi.disconnect();
    };
  }, [tab]); // re-bind fetchList dependency if tab changes

  // Stats
  const openCount = listData?.data.filter((i) => i.status === 'OPEN').length ?? '—';
  const critCount = listData?.data.filter((i) => i.priority === 'CRITICAL').length ?? '—';
  const slaCount  = listData?.data.filter((i) => i.slaFlag === 'RED' || i.slaFlag === 'AMBER').length ?? '—';

  return (
    <DashboardShell
      role="SUPERVISOR"
      title="Operations Centre"
      subtitle="Manage incidents, assign workers, and monitor SLA compliance"
      accentColor="#f59e0b"
      icon="📋"
    >
      {/* Global Toast */}
      {toastMsg && (
        <div style={{
          position: 'fixed', top: 20, right: 20, zIndex: 9999,
          background: toastMsg.type === 'err' ? 'var(--error)' : toastMsg.type === 'warn' ? 'var(--warning)' : 'var(--accent)', 
          color: '#000', padding: '12px 20px',
          borderRadius: 'var(--radius-md)', fontWeight: 700,
          boxShadow: '0 4px 12px rgba(0,0,0,0.5)',
        }} className="animate-fade-in">
          {toastMsg.type === 'err' ? '🚨' : toastMsg.type === 'warn' ? '⚠️' : '🔔'} {toastMsg.text}
        </div>
      )}

      {/* Tab switcher */}
      <div style={{ display: 'flex', gap: 0, borderBottom: '1px solid var(--border-subtle)', marginBottom: 20 }}>
        {(['map', 'list'] as Tab[]).map((t) => (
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
            {t === 'map' ? '🗺️ Live Map' : '📋 Incident List'}
          </button>
        ))}
      </div>

      {/* Map view */}
      {tab === 'map' && (
        <div style={{
          borderRadius: 'var(--radius-lg)', overflow: 'hidden',
          border: '1px solid var(--border)', position: 'relative',
          height: 'calc(100vh - 290px)', minHeight: 500,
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
              role="SUPERVISOR"
              onUpdated={() => setMapSelected(null)}
            />
          </div>
        </div>
      )}

      {/* List view */}
      {tab === 'list' && (
        <div style={{ display: 'flex', gap: 20, height: 'calc(100vh - 290px)', minHeight: 500 }}>
          {/* Left: filter + table */}
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
            {/* Filter row */}
            <div style={{ display: 'flex', gap: 10, marginBottom: 16, flexWrap: 'wrap' }}>
              <select value={listStatus} onChange={(e) => { setListStatus(e.target.value); setListPage(1); }}
                className="form-select" style={{ width: 'auto', padding: '8px 32px 8px 12px', fontSize: '0.82rem' }}>
                <option value="">All Statuses</option>
                {['OPEN','ASSIGNED','IN_PROGRESS','RESOLVED','CLOSED'].map((s) => (
                  <option key={s} value={s}>{s.replace('_', ' ')}</option>
                ))}
              </select>
              <select value={listDept} onChange={(e) => { setListDept(e.target.value); setListPage(1); }}
                className="form-select" style={{ width: 'auto', padding: '8px 32px 8px 12px', fontSize: '0.82rem' }}>
                <option value="">All Depts</option>
                {['ROADS','LIGHTING','SANITATION','PARKS','DRAINAGE','GENERAL'].map((d) => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </select>
              {/* Inline stats */}
              <div style={{ marginLeft: 'auto', display: 'flex', gap: 12, alignItems: 'center', fontSize: '0.8rem' }}>
                <span style={{ color: '#818cf8' }}>📂 Open: {openCount}</span>
                <span style={{ color: '#ef4444' }}>🔴 Critical: {critCount}</span>
                <span style={{ color: '#f59e0b' }}>⚠️ SLA: {slaCount}</span>
              </div>
            </div>

            {/* Incident rows */}
            <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 8 }}>
              {loadingList && [1,2,3].map((i) => (
                <div key={i} className="glass-card" style={{ height: 72, opacity: 0.4, animation: 'pulse-glow 1.5s infinite' }} />
              ))}
              {!loadingList && listData?.data.map((inc) => {
                const s = STATUS_COLOR[inc.status] ?? STATUS_COLOR.OPEN;
                const isSelected = listSelected?.id === inc.id;
                return (
                  <div
                    key={inc.id}
                    onClick={() => {
                      incidentsApi.getOne(inc.id).then((full) => setListSelected(full as any)).catch(() => {});
                    }}
                    style={{
                      padding: '12px 16px', borderRadius: 'var(--radius-md)',
                      background: isSelected ? 'var(--accent-soft)' : 'rgba(255,255,255,0.03)',
                      border: `1px solid ${isSelected ? 'var(--accent)' : 'var(--border-subtle)'}`,
                      cursor: 'pointer', transition: 'var(--transition)',
                      display: 'flex', alignItems: 'center', gap: 12,
                    }}
                  >
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontWeight: 600, fontSize: '0.9rem', marginBottom: 4,
                        overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {inc.title}
                      </div>
                      <div style={{ display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap' }}>
                        <code style={{ fontSize: '0.68rem', color: 'var(--text-muted)', background: 'rgba(255,255,255,0.05)', padding: '1px 5px', borderRadius: 3 }}>
                          {inc.referenceNumber}
                        </code>
                        <span style={{ ...s, padding: '2px 8px', borderRadius: 999, fontSize: '0.68rem', fontWeight: 700 }}>
                          {inc.status.replace('_', ' ')}
                        </span>
                        <span style={{ fontSize: '0.68rem', color: PRIORITY_COLOR[inc.priority] ?? '#94a3b8', fontWeight: 600 }}>
                          {inc.priority}
                        </span>
                        <span style={{ fontSize: '0.68rem', color: 'var(--text-muted)' }}>{inc.department}</span>
                        {inc.slaFlag === 'RED' && <span style={{ fontSize: '0.68rem', color: '#ef4444', fontWeight: 700 }}>⚠️ SLA</span>}
                        {inc.slaFlag === 'AMBER' && <span style={{ fontSize: '0.68rem', color: '#f59e0b', fontWeight: 700 }}>⚠️ SLA</span>}
                      </div>
                    </div>
                    <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', flexShrink: 0 }}>
                      {timeAgo(inc.createdAt)}
                    </span>
                  </div>
                );
              })}
              {!loadingList && listData?.data.length === 0 && (
                <div className="glass-card" style={{ padding: 40, textAlign: 'center' }}>
                  <div style={{ fontSize: 40, marginBottom: 8 }}>✅</div>
                  <p className="text-muted">No incidents match the current filters.</p>
                </div>
              )}
            </div>

            {/* Pagination */}
            {listData && listData.pages > 1 && (
              <div style={{ display: 'flex', justifyContent: 'center', gap: 8, marginTop: 12 }}>
                <button className="btn btn-outline" disabled={listPage === 1} onClick={() => setListPage((p) => p - 1)} style={{ padding: '6px 14px', fontSize: '0.82rem' }}>← Prev</button>
                <span style={{ alignSelf: 'center', fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                  Page {listPage} / {listData.pages}
                </span>
                <button className="btn btn-outline" disabled={listPage === listData.pages} onClick={() => setListPage((p) => p + 1)} style={{ padding: '6px 14px', fontSize: '0.82rem' }}>Next →</button>
              </div>
            )}
          </div>

          {/* Right: detail panel */}
          {listSelected && (
            <div style={{
              width: 380, flexShrink: 0,
              background: 'rgba(13,19,33,0.97)',
              border: '1px solid var(--border)',
              borderRadius: 'var(--radius-lg)',
              overflowY: 'auto', position: 'relative',
            }}>
              <IncidentDetailPanel
                incident={listSelected}
                onClose={() => setListSelected(null)}
                role="SUPERVISOR"
                onUpdated={(updated) => {
                  setListSelected(updated as any);
                  fetchList();
                }}
              />
            </div>
          )}
        </div>
      )}
    </DashboardShell>
  );
}
