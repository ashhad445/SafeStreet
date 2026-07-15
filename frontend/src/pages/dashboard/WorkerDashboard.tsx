import { useEffect, useState } from 'react';
import DashboardShell from '../../components/DashboardShell';
import AssignmentPanel from '../../components/incidents/AssignmentPanel';
import { incidentsApi, type Incident } from '../../api/incidents.api';

const STATUS_COLOR: Record<string, { bg: string; color: string }> = {
  OPEN:        { bg: 'rgba(99,102,241,.15)',  color: '#818cf8' },
  ASSIGNED:    { bg: 'rgba(34,211,238,.12)',  color: '#22d3ee' },
  IN_PROGRESS: { bg: 'rgba(245,158,11,.12)', color: '#f59e0b' },
  RESOLVED:    { bg: 'rgba(16,185,129,.12)', color: '#10b981' },
  CLOSED:      { bg: 'rgba(100,116,139,.12)', color: '#94a3b8' },
};

const CATEGORY_ICON: Record<string, string> = {
  POTHOLE: '🕳️', DAMAGED_ROAD: '🛣️', BROKEN_LIGHT: '💡',
  ILLEGAL_DUMPING: '🗑️', FLOODING: '🌊', PARK_DAMAGE: '🌳', OTHER: '📍',
};

function timeAgo(d: string) {
  const diff = Date.now() - new Date(d).getTime();
  const h = Math.floor(diff / 3600000);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}

function slaDue(deadline: string | null): { label: string; color: string } | null {
  if (!deadline) return null;
  const remaining = new Date(deadline).getTime() - Date.now();
  const hours = remaining / 3600000;
  if (hours < 0) return { label: 'OVERDUE', color: '#ef4444' };
  if (hours < 4) return { label: `${Math.round(hours)}h left`, color: '#f59e0b' };
  if (hours < 24) return { label: `${Math.round(hours)}h left`, color: '#eab308' };
  return null;
}

export default function WorkerDashboard() {
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<Incident | null>(null);
  const [filter, setFilter] = useState<'active' | 'resolved'>('active');

  const fetch = async () => {
    setLoading(true);
    try {
      const data = await incidentsApi.getAssigned();
      setIncidents(data);
    } catch { /* ignore */ } finally { setLoading(false); }
  };


  useEffect(() => { fetch(); }, []);

  const filtered = incidents.filter((i) =>
    filter === 'active'
      ? ['ASSIGNED', 'EN_ROUTE', 'ON_SITE', 'IN_PROGRESS'].includes(i.status)
      : ['RESOLVED', 'CLOSED'].includes(i.status),
  );

  const activeCount   = incidents.filter((i) => ['ASSIGNED', 'EN_ROUTE', 'ON_SITE', 'IN_PROGRESS'].includes(i.status)).length;
  const resolvedCount = incidents.filter((i) => ['RESOLVED', 'CLOSED'].includes(i.status)).length;

  const openDetail = async (id: string) => {
    try {
      const full = await incidentsApi.getOne(id);
      setSelected(full as any);
    } catch { /* ignore */ }
  };

  return (
    <DashboardShell
      role="FIELD_WORKER"
      title="My Assignments"
      subtitle="View and update your assigned incidents"
      accentColor="#10b981"
      icon="🔧"
    >
      {/* Stats */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 24 }}>
        {[
          { label: 'Active',   value: activeCount,   color: '#f59e0b' },
          { label: 'Resolved', value: resolvedCount, color: '#10b981' },
        ].map(({ label, value, color }) => (
          <div key={label} className="glass-card" style={{ padding: '20px 24px' }}>
            <div style={{ fontSize: '2.2rem', fontWeight: 800, color }}>{value}</div>
            <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginTop: 4 }}>{label}</div>
          </div>
        ))}
      </div>

      <div style={{ display: 'flex', gap: 20 }}>
        {/* Left: assignment list */}
        <div style={{ flex: 1, minWidth: 0 }}>
          {/* Filter tabs */}
          <div style={{ display: 'flex', gap: 0, marginBottom: 16, borderBottom: '1px solid var(--border-subtle)' }}>
            {(['active', 'resolved'] as const).map((f) => (
              <button key={f} onClick={() => setFilter(f)} style={{
                padding: '9px 20px', background: 'none', border: 'none',
                borderBottom: `2px solid ${filter === f ? '#10b981' : 'transparent'}`,
                color: filter === f ? '#10b981' : 'var(--text-muted)',
                fontWeight: filter === f ? 700 : 400, fontSize: '0.88rem',
                cursor: 'pointer', transition: 'var(--transition)',
                textTransform: 'capitalize',
              }}>
                {f === 'active' ? `🔧 Active (${activeCount})` : `✅ Resolved (${resolvedCount})`}
              </button>
            ))}
          </div>

          {loading && [1, 2, 3].map((i) => (
            <div key={i} className="glass-card" style={{ height: 84, marginBottom: 10, opacity: 0.4, animation: 'pulse-glow 1.5s infinite' }} />
          ))}

          {!loading && filtered.length === 0 && (
            <div className="glass-card" style={{ padding: 48, textAlign: 'center' }}>
              <div style={{ fontSize: 48, marginBottom: 10 }}>{filter === 'active' ? '✅' : '📭'}</div>
              <p className="text-muted">
                {filter === 'active' ? 'No active assignments right now.' : 'No resolved incidents yet.'}
              </p>
            </div>
          )}

          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {filtered.map((inc) => {
              const s = STATUS_COLOR[inc.status] ?? STATUS_COLOR.OPEN;
              const sla = slaDue(inc.slaDeadline);
              const isSelected = selected?.id === inc.id;
              return (
                <div
                  key={inc.id}
                  onClick={() => openDetail(inc.id)}
                  className="glass-card animate-fade-in"
                  style={{
                    padding: '14px 16px', cursor: 'pointer',
                    border: `1px solid ${isSelected ? '#10b981' : 'var(--border-subtle)'}`,
                    background: isSelected ? 'rgba(16,185,129,0.06)' : undefined,
                    transition: 'var(--transition)',
                  }}
                >
                  <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
                    <div style={{
                      width: 44, height: 44, borderRadius: 12, flexShrink: 0,
                      background: 'rgba(16,185,129,0.12)',
                      display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.3rem',
                    }}>
                      {CATEGORY_ICON[inc.category] ?? '📍'}
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontWeight: 700, fontSize: '0.92rem', marginBottom: 4,
                        overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {inc.title}
                      </div>
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
                        <span style={{ ...s, padding: '2px 8px', borderRadius: 999, fontSize: '0.69rem', fontWeight: 700 }}>
                          {inc.status.replace('_', ' ')}
                        </span>
                        <code style={{ fontSize: '0.68rem', color: 'var(--text-muted)', background: 'rgba(255,255,255,0.05)', padding: '1px 5px', borderRadius: 3 }}>
                          {inc.referenceNumber}
                        </code>
                        {sla && (
                          <span style={{ fontSize: '0.68rem', fontWeight: 700, color: sla.color }}>
                            ⏰ {sla.label}
                          </span>
                        )}
                        {inc.addressText && (
                          <span style={{ fontSize: '0.68rem', color: 'var(--text-muted)' }}>
                            📍 {inc.addressText}
                          </span>
                        )}
                      </div>
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 4, flexShrink: 0 }}>
                      <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>{timeAgo(inc.createdAt)}</span>
                      {inc.latitude && (
                        <a
                          href={`https://www.google.com/maps/search/?api=1&query=${inc.latitude},${inc.longitude}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          style={{ fontSize: '0.7rem', color: '#10b981', textDecoration: 'none', fontWeight: 600 }}
                        >
                          Navigate →
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right: detail + controls panel */}
        {selected && (
          <div style={{
            width: 360, flexShrink: 0,
            background: 'rgba(13,19,33,0.97)',
            border: '1px solid var(--border)',
            borderRadius: 'var(--radius-lg)',
            overflowY: 'auto',
          }}>
            {/* Header */}
            <div style={{
              padding: '16px 20px', borderBottom: '1px solid var(--border-subtle)',
              display: 'flex', justifyContent: 'space-between', alignItems: 'center',
            }}>
              <div>
                <div style={{ fontWeight: 700, fontSize: '0.95rem' }}>{selected.title}</div>
                <code style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>{selected.referenceNumber}</code>
              </div>
              <button onClick={() => setSelected(null)}
                style={{ background: 'none', border: 'none', color: 'var(--text-muted)', fontSize: '1.3rem', cursor: 'pointer' }}>×</button>
            </div>

            <div style={{ padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: 14 }}>
              {/* Description */}
              <div>
                <div className="form-label" style={{ marginBottom: 6 }}>Description</div>
                <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', lineHeight: 1.6 }}>{selected.description}</p>
              </div>

              {/* Location + Navigate */}
              {selected.latitude && (
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                    📍 {selected.addressText ?? `${selected.latitude.toFixed(4)}, ${selected.longitude.toFixed(4)}`}
                  </span>
                  <a
                    href={`https://www.google.com/maps/search/?api=1&query=${selected.latitude},${selected.longitude}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn-outline"
                    style={{ padding: '6px 12px', fontSize: '0.78rem' }}
                  >
                    🗺️ Navigate
                  </a>
                </div>
              )}

              {/* Photos */}
              {selected.photos?.length > 0 && (
                <div>
                  <div className="form-label" style={{ marginBottom: 8 }}>Photos</div>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    {selected.photos.map((p) => (
                      <img key={p.id} src={`http://localhost:3000${p.url}`}
                        alt="evidence" style={{ width: 72, height: 72, objectFit: 'cover', borderRadius: 8 }} />
                    ))}
                  </div>
                </div>
              )}

              <div style={{ height: 1, background: 'var(--border-subtle)' }} />

              {/* Status controls */}
              <AssignmentPanel
                incident={selected}
                role="FIELD_WORKER"
                onUpdated={(updated) => {
                  setSelected(updated as any);
                  fetch();
                }}
              />
            </div>
          </div>
        )}
      </div>
    </DashboardShell>
  );
}
