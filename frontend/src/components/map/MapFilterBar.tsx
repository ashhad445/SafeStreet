import type { IncidentCategory, MapFilters } from './IncidentMap';
import { CAT_COLOR, CAT_ICON } from './IncidentMap';

const CATEGORIES: IncidentCategory[] = [
  'POTHOLE', 'DAMAGED_ROAD', 'BROKEN_LIGHT',
  'ILLEGAL_DUMPING', 'FLOODING', 'PARK_DAMAGE', 'OTHER',
];

interface Props {
  filters: MapFilters;
  onChange: (f: MapFilters) => void;
}

export default function MapFilterBar({ filters, onChange }: Props) {
  const set = (patch: Partial<MapFilters>) => onChange({ ...filters, ...patch });

  return (
    <div style={{
      display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap',
      padding: '10px 16px',
      background: 'rgba(13,19,33,0.95)',
      backdropFilter: 'blur(16px)',
      borderBottom: '1px solid var(--border-subtle)',
      zIndex: 400, position: 'relative',
    }}>
      {/* Category chips */}
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
        <button
          onClick={() => set({ category: '' })}
          style={{
            padding: '4px 12px', borderRadius: 999, fontSize: '0.75rem', fontWeight: 600,
            border: `1px solid ${!filters.category ? 'var(--accent)' : 'var(--border-subtle)'}`,
            background: !filters.category ? 'var(--accent-soft)' : 'transparent',
            color: !filters.category ? 'var(--accent)' : 'var(--text-muted)',
            cursor: 'pointer', transition: 'var(--transition)',
          }}
        >All</button>
        {CATEGORIES.map((c) => (
          <button
            key={c}
            onClick={() => set({ category: filters.category === c ? '' : c })}
            style={{
              padding: '4px 10px', borderRadius: 999, fontSize: '0.73rem', fontWeight: 600,
              border: `1px solid ${filters.category === c ? CAT_COLOR[c] : 'var(--border-subtle)'}`,
              background: filters.category === c ? CAT_COLOR[c] + '25' : 'transparent',
              color: filters.category === c ? CAT_COLOR[c] : 'var(--text-muted)',
              cursor: 'pointer', transition: 'var(--transition)',
              display: 'flex', alignItems: 'center', gap: 4,
            }}
          >
            {CAT_ICON[c]} {c.replace('_', ' ')}
          </button>
        ))}
      </div>

      {/* Divider */}
      <div style={{ width: 1, height: 20, background: 'var(--border-subtle)' }} />

      {/* Priority filter */}
      <select
        value={filters.priority ?? ''}
        onChange={(e) => set({ priority: e.target.value || undefined })}
        className="form-select"
        style={{ width: 'auto', padding: '4px 32px 4px 10px', fontSize: '0.78rem' }}
      >
        <option value="">All Priorities</option>
        <option value="CRITICAL">🔴 Critical</option>
        <option value="HIGH">🟠 High</option>
        <option value="STANDARD">⚪ Standard</option>
      </select>

      {/* Divider */}
      <div style={{ width: 1, height: 20, background: 'var(--border-subtle)' }} />

      {/* Heatmap toggle */}
      <button
        onClick={() => set({ heatmap: !filters.heatmap })}
        style={{
          padding: '4px 14px', borderRadius: 999, fontSize: '0.75rem', fontWeight: 600,
          border: `1px solid ${filters.heatmap ? '#ef4444' : 'var(--border-subtle)'}`,
          background: filters.heatmap ? 'rgba(239,68,68,0.15)' : 'transparent',
          color: filters.heatmap ? '#ef4444' : 'var(--text-muted)',
          cursor: 'pointer', transition: 'var(--transition)',
          display: 'flex', alignItems: 'center', gap: 5,
        }}
      >
        🌡️ {filters.heatmap ? 'Heatmap ON' : 'Heatmap'}
      </button>

      {/* Legend */}
      <div style={{ marginLeft: 'auto', display: 'flex', gap: 8, alignItems: 'center' }}>
        {[
          { color: '#ef4444', label: 'Critical SLA' },
          { color: '#6366f1', label: 'Active' },
        ].map(({ color, label }) => (
          <div key={label} style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
            <div style={{ width: 8, height: 8, borderRadius: '50%', background: color }} />
            <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>{label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
