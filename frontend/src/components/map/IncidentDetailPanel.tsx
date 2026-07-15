import type { Incident, IncidentCategory } from '../../api/incidents.api';
import { incidentsApi } from '../../api/incidents.api';
import { CAT_COLOR, CAT_ICON } from './IncidentMap';
import AssignmentPanel from '../incidents/AssignmentPanel';

const STATUS_META: Record<string, { label: string; bg: string; color: string }> = {
  OPEN:        { label: 'Open',        bg: 'rgba(99,102,241,.15)',   color: '#818cf8' },
  ASSIGNED:    { label: 'Assigned',    bg: 'rgba(34,211,238,.12)',   color: '#22d3ee' },
  IN_PROGRESS: { label: 'In Progress', bg: 'rgba(245,158,11,.12)',   color: '#f59e0b' },
  RESOLVED:    { label: 'Resolved',    bg: 'rgba(16,185,129,.12)',   color: '#10b981' },
  CLOSED:      { label: 'Closed',      bg: 'rgba(100,116,139,.12)',  color: '#94a3b8' },
  DUPLICATE:   { label: 'Duplicate',   bg: 'rgba(239,68,68,.12)',    color: '#f87171' },
};

const PRIORITY_META: Record<string, { label: string; color: string }> = {
  CRITICAL: { label: '🔴 Critical', color: '#ef4444' },
  HIGH:     { label: '🟠 High',     color: '#f59e0b' },
  STANDARD: { label: '⚪ Standard', color: '#94a3b8' },
};

function timeAgo(d: string) {
  const diff = Date.now() - new Date(d).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}

interface Props {
  incident: Incident | null;
  onClose: () => void;
  onUpdated?: (updated: Incident) => void;
  role?: 'SUPERVISOR' | 'ADMIN' | 'FIELD_WORKER';
}

export default function IncidentDetailPanel({ incident, onClose, onUpdated, role }: Props) {
  if (!incident) return null;

  const status = STATUS_META[incident.status] ?? STATUS_META.OPEN;
  const priority = PRIORITY_META[incident.priority] ?? PRIORITY_META.STANDARD;
  const catColor = CAT_COLOR[incident.category as IncidentCategory] ?? '#94a3b8';
  const catIcon = CAT_ICON[incident.category as IncidentCategory] ?? '📍';

  return (
    <div className="animate-scale-in" style={{
      position: 'absolute', top: 0, right: 0, bottom: 0,
      width: 360, zIndex: 500,
      background: 'rgba(13,19,33,0.97)',
      backdropFilter: 'blur(20px)',
      borderLeft: '1px solid var(--border)',
      display: 'flex', flexDirection: 'column',
      overflowY: 'auto',
    }}>
      {/* Header */}
      <div style={{
        padding: '18px 20px 14px',
        borderBottom: '1px solid var(--border-subtle)',
        background: `linear-gradient(135deg, ${catColor}20, transparent)`,
        display: 'flex', alignItems: 'flex-start', gap: 12,
      }}>
        <div style={{
          width: 48, height: 48, borderRadius: 12, flexShrink: 0,
          background: catColor + '25',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: '1.5rem',
        }}>{catIcon}</div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontWeight: 700, fontSize: '0.95rem', marginBottom: 4, lineHeight: 1.3 }}>
            {incident.title}
          </div>
          <code style={{
            fontSize: '0.72rem', color: 'var(--text-muted)',
            background: 'rgba(255,255,255,0.06)', padding: '2px 6px', borderRadius: 4,
          }}>
            {incident.referenceNumber}
          </code>
        </div>
        <button onClick={onClose} style={{
          background: 'none', border: 'none', color: 'var(--text-muted)',
          fontSize: '1.3rem', cursor: 'pointer', lineHeight: 1, flexShrink: 0,
        }}>×</button>
      </div>

      {/* Body */}
      <div style={{ padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: 16, flex: 1 }}>
        {/* Status + Priority */}
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <span style={{ ...status, padding: '4px 10px', borderRadius: 999, fontSize: '0.73rem', fontWeight: 700 }}>
            {status.label}
          </span>
          <span style={{ fontSize: '0.73rem', fontWeight: 600, color: priority.color, alignSelf: 'center' }}>
            {priority.label}
          </span>
          {incident.slaFlag === 'RED' && (
            <span style={{ fontSize: '0.73rem', fontWeight: 700, color: '#ef4444' }}>⚠️ SLA Breach</span>
          )}
          {incident.slaFlag === 'AMBER' && (
            <span style={{ fontSize: '0.73rem', fontWeight: 700, color: '#f59e0b' }}>⚠️ SLA Warning</span>
          )}
        </div>

        {/* Description */}
        <div>
          <div className="form-label" style={{ marginBottom: 6 }}>Description</div>
          <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
            {incident.description}
          </p>
        </div>

        {/* AI Rationale (Supervisor/Admin only) */}
        {(role === 'SUPERVISOR' || role === 'ADMIN') && incident.aiRationale && (
          <div style={{
            padding: '12px 14px', borderRadius: 8,
            background: 'rgba(99, 102, 241, 0.08)',
            border: '1px solid rgba(99, 102, 241, 0.2)',
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
              <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#818cf8', display: 'flex', alignItems: 'center', gap: 6 }}>
                <span>✨</span> AI Classification
              </div>
              <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                Confidence: {Math.round((incident.aiConfidence ?? 0) * 100)}%
              </div>
            </div>
            <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
              {incident.aiRationale}
            </div>
            {incident.aiOverridden && (
              <div style={{ marginTop: 6, fontSize: '0.75rem', color: '#f59e0b', fontWeight: 600 }}>
                ⚠️ Overridden by Supervisor
              </div>
            )}
          </div>
        )}

        {/* Details grid */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          {[
            { label: 'Category',   value: incident.category.replace('_', ' ') },
            { label: 'Department', value: incident.department ?? '—' },
            { label: 'Submitted',  value: timeAgo(incident.createdAt) },
            { label: 'SLA',        value: incident.slaDeadline ? new Date(incident.slaDeadline).toLocaleDateString() : '—' },
          ].map(({ label, value }) => (
            <div key={label} style={{
              padding: '10px 12px', borderRadius: 8,
              background: 'rgba(255,255,255,0.03)', border: '1px solid var(--border-subtle)',
            }}>
              <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)', marginBottom: 2, textTransform: 'uppercase', letterSpacing: '0.05em' }}>{label}</div>
              <div style={{ fontSize: '0.82rem', fontWeight: 600 }}>{value}</div>
            </div>
          ))}
        </div>

        {/* Location */}
        {incident.addressText && (
          <div>
            <div className="form-label" style={{ marginBottom: 6 }}>Location</div>
            <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', display: 'flex', gap: 6, alignItems: 'center' }}>
              <span>📍</span> {incident.addressText}
            </div>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: 4 }}>
              {incident.latitude.toFixed(5)}, {incident.longitude.toFixed(5)}
            </div>
          </div>
        )}

        {/* Photos */}
        {incident.photos?.length > 0 && (
          <div>
            <div className="form-label" style={{ marginBottom: 8 }}>Photos ({incident.photos.length})</div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {incident.photos.map((p) => (
                <img
                  key={p.id}
                  src={`http://localhost:3000${p.url}`}
                  alt="evidence"
                  style={{ width: 80, height: 80, objectFit: 'cover', borderRadius: 8, border: '1px solid var(--border-subtle)' }}
                />
              ))}
            </div>
          </div>
        )}

        {/* Status history / Timeline */}
        {(incident as any).statusUpdates?.length > 0 && (
          <div>
            <div className="form-label" style={{ marginBottom: 8 }}>{role ? 'Status History' : 'Live Timeline'}</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 0, position: 'relative', paddingLeft: 10 }}>
              <div style={{ position: 'absolute', top: 10, bottom: 10, left: 14, width: 2, background: 'var(--border)' }} />
              {(incident as any).statusUpdates.slice(0, 4).map((u: any, idx: number) => (
                <div key={u.id} style={{
                  position: 'relative', padding: '12px 14px', borderRadius: 8,
                  background: 'rgba(255,255,255,0.03)', border: '1px solid var(--border-subtle)',
                  fontSize: '0.8rem', marginLeft: 16, marginBottom: 12,
                }}>
                  <div style={{
                    position: 'absolute', left: -22, top: 16, width: 10, height: 10,
                    borderRadius: '50%', background: STATUS_META[u.status]?.color ?? 'var(--text-primary)',
                    border: '2px solid rgba(13,19,33,0.97)'
                  }} />
                  <div style={{ fontWeight: 600, color: STATUS_META[u.status]?.color ?? 'var(--text-primary)', display: 'flex', justifyContent: 'space-between' }}>
                    {u.status.replace('_', ' ')}
                    <span style={{ color: 'var(--text-muted)', fontSize: '0.72rem' }}>{timeAgo(u.createdAt)}</span>
                  </div>
                  {/* Internal notes only for staff */}
                  {role && u.notes && <div style={{ color: 'var(--text-muted)', marginTop: 4 }}>{u.notes}</div>}
                  {/* Citizen facing message */}
                  {!role && u.citizenMessage && <div style={{ color: 'var(--text-muted)', marginTop: 4 }}>{u.citizenMessage}</div>}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Assignment / Status controls */}
        {role && (
          <AssignmentPanel
            incident={incident}
            role={role}
            onUpdated={(updated) => {
              onUpdated?.(updated);
              onClose();
            }}
          />
        )}

        {/* Delete Incident (Admin Only) */}
        {role === 'ADMIN' && (
          <div style={{ marginTop: 24, paddingTop: 16, borderTop: '1px solid var(--border)' }}>
            <button
              className="btn btn-outline"
              style={{ width: '100%', borderColor: 'var(--error)', color: 'var(--error)' }}
              onClick={async () => {
                if (window.confirm('Are you sure you want to permanently delete this incident?')) {
                  try {
                    await incidentsApi.deleteIncident(incident.id);
                    window.location.reload();
                  } catch (err) {
                    alert('Failed to delete incident.');
                  }
                }
              }}
            >
              🗑️ Delete Incident Permanently
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
