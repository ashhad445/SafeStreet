import type { Incident } from '../../api/incidents.api';

const STATUS_COLORS: Record<string, { bg: string; color: string }> = {
  OPEN:        { bg: 'rgba(99,102,241,.15)',  color: '#818cf8' },
  ASSIGNED:    { bg: 'rgba(34,211,238,.12)',  color: '#22d3ee' },
  IN_PROGRESS: { bg: 'rgba(245,158,11,.12)', color: '#f59e0b' },
  RESOLVED:    { bg: 'rgba(16,185,129,.12)', color: '#10b981' },
  CLOSED:      { bg: 'rgba(100,116,139,.12)', color: '#94a3b8' },
  DUPLICATE:   { bg: 'rgba(239,68,68,.12)',  color: '#f87171' },
};

const CATEGORY_ICONS: Record<string, string> = {
  POTHOLE:         '🕳️',
  DAMAGED_ROAD:    '🛣️',
  BROKEN_LIGHT:    '💡',
  ILLEGAL_DUMPING: '🗑️',
  FLOODING:        '🌊',
  PARK_DAMAGE:     '🌳',
  OTHER:           '📍',
};

const PRIORITY_LABELS: Record<string, { label: string; color: string }> = {
  CRITICAL: { label: 'Critical', color: '#ef4444' },
  HIGH:     { label: 'High',     color: '#f59e0b' },
  STANDARD: { label: 'Standard', color: '#94a3b8' },
};

function timeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime();
  const minutes = Math.floor(diff / 60000);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}

interface Props {
  incidents: Incident[];
  loading?: boolean;
}

export default function MyReportsList({ incidents, loading }: Props) {
  if (loading) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {[1, 2, 3].map((i) => (
          <div key={i} className="glass-card" style={{
            padding: 20, height: 100,
            animation: 'pulse-glow 1.5s ease-in-out infinite',
            opacity: 0.5,
          }} />
        ))}
      </div>
    );
  }

  if (incidents.length === 0) {
    return (
      <div className="glass-card" style={{ padding: 48, textAlign: 'center' }}>
        <div style={{ fontSize: 48, marginBottom: 12 }}>📭</div>
        <h3 style={{ fontWeight: 700, marginBottom: 6 }}>No reports yet</h3>
        <p className="text-muted text-sm">Submit your first incident using the button above.</p>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      {incidents.map((inc) => {
        const statusStyle = STATUS_COLORS[inc.status] ?? STATUS_COLORS.OPEN;
        const priority = PRIORITY_LABELS[inc.priority] ?? PRIORITY_LABELS.STANDARD;
        return (
          <div
            key={inc.id}
            className="glass-card animate-fade-in"
            style={{ padding: '16px 20px', cursor: 'pointer', transition: 'var(--transition)' }}
            onMouseEnter={(e) => (e.currentTarget.style.borderColor = 'var(--accent)')}
            onMouseLeave={(e) => (e.currentTarget.style.borderColor = 'var(--border)')}
          >
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: 14 }}>
              {/* Category icon */}
              <div style={{
                width: 44, height: 44, borderRadius: 12,
                background: 'var(--accent-soft)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: '1.4rem', flexShrink: 0,
              }}>
                {CATEGORY_ICONS[inc.category] ?? '📍'}
              </div>

              {/* Content */}
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                  <span style={{
                    fontWeight: 700, fontSize: '0.95rem',
                    overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                  }}>
                    {inc.title}
                  </span>
                  {inc.slaFlag === 'RED' && (
                    <span title="SLA breach" style={{ fontSize: '0.7rem', color: '#ef4444', fontWeight: 700 }}>
                      ⚠️ SLA
                    </span>
                  )}
                  {inc.slaFlag === 'AMBER' && (
                    <span title="SLA warning" style={{ fontSize: '0.7rem', color: '#f59e0b', fontWeight: 700 }}>
                      ⚠️ SLA
                    </span>
                  )}
                </div>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
                  {/* Ref number */}
                  <code style={{ fontSize: '0.72rem', color: 'var(--text-muted)', background: 'rgba(255,255,255,0.04)', padding: '2px 6px', borderRadius: 4 }}>
                    {inc.referenceNumber}
                  </code>

                  {/* Status badge */}
                  <span style={{
                    ...statusStyle,
                    padding: '2px 8px', borderRadius: 999,
                    fontSize: '0.7rem', fontWeight: 700, letterSpacing: '0.04em',
                  }}>
                    {inc.status.replace('_', ' ')}
                  </span>

                  {/* Priority */}
                  <span style={{ fontSize: '0.72rem', color: priority.color, fontWeight: 600 }}>
                    {priority.label}
                  </span>

                  {/* Category */}
                  <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                    {inc.category.replace('_', ' ')}
                  </span>
                </div>
              </div>

              {/* Time */}
              <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', flexShrink: 0 }}>
                {timeAgo(inc.createdAt)}
              </span>
            </div>

            {/* Photo strip */}
            {inc.photos?.length > 0 && (
              <div style={{ marginTop: 12, display: 'flex', gap: 8 }}>
                {inc.photos.slice(0, 4).map((p) => (
                  <img
                    key={p.id}
                    src={`http://localhost:3000${p.url}`}
                    alt="evidence"
                    style={{ width: 52, height: 52, objectFit: 'cover', borderRadius: 8 }}
                  />
                ))}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
