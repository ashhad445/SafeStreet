import { useEffect, useState } from 'react';
import { workflowApi, type IncidentStatus } from '../../api/workflow.api';
import { usersApi, type Worker } from '../../api/users.api';
import type { Incident } from '../../api/incidents.api';

const DEPARTMENTS = ['ROADS', 'LIGHTING', 'SANITATION', 'PARKS', 'DRAINAGE', 'GENERAL'];
const PRIORITIES  = ['CRITICAL', 'HIGH', 'STANDARD'];

const STATUS_FLOW: { from: IncidentStatus; to: IncidentStatus; label: string; color: string }[] = [
  { from: 'ASSIGNED', to: 'EN_ROUTE',  label: '🚗 En Route', color: '#22d3ee' },
  { from: 'EN_ROUTE', to: 'ON_SITE',   label: '📍 On Site',  color: '#f59e0b' },
  { from: 'ON_SITE',  to: 'RESOLVED',  label: '✅ Resolve',  color: '#10b981' },
  { from: 'RESOLVED', to: 'CLOSED',    label: '🔒 Close',    color: '#94a3b8' },
];

interface Props {
  incident: Incident;
  role: 'SUPERVISOR' | 'ADMIN' | 'FIELD_WORKER';
  onUpdated: (updated: Incident) => void;
}

export default function AssignmentPanel({ incident, role, onUpdated }: Props) {
  const [workers, setWorkers] = useState<Worker[]>([]);
  const [selectedWorker, setSelectedWorker] = useState(incident.workerId ?? '');
  const [notes, setNotes] = useState('');
  const [overrideDept, setOverrideDept] = useState(incident.department ?? '');
  const [overridePriority, setOverridePriority] = useState(incident.priority ?? '');
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // AI Response Drafter state
  const [draftingResolution, setDraftingResolution] = useState(false);
  const [draftMessage, setDraftMessage] = useState('');
  const [isDrafting, setIsDrafting] = useState(false);

  useEffect(() => {
    if (role !== 'FIELD_WORKER') {
      usersApi.getWorkers().then(setWorkers).catch(() => {});
    }
  }, [role]);

  const flash = (type: 'ok' | 'err', text: string) => {
    setMsg({ type, text });
    setTimeout(() => setMsg(null), 3000);
  };

  const handleAssign = async () => {
    if (!selectedWorker) return;
    setLoading(true);
    try {
      const updated = await workflowApi.assign(incident.id, selectedWorker);
      onUpdated(updated);
      flash('ok', 'Worker assigned successfully');
    } catch {
      flash('err', 'Assignment failed');
    } finally { setLoading(false); }
  };

  const handleStatusUpdate = async (to: IncidentStatus) => {
    // If attempting to resolve, open the drafting UI instead
    if (to === 'RESOLVED' && !draftingResolution) {
      if (!notes.trim()) {
        flash('err', 'Please enter resolution notes before resolving.');
        return;
      }
      setDraftingResolution(true);
      return;
    }

    setLoading(true);
    try {
      const updated = await workflowApi.updateStatus(incident.id, to, notes || undefined, draftMessage || undefined);
      onUpdated(updated);
      setNotes('');
      setDraftMessage('');
      setDraftingResolution(false);
      flash('ok', `Status updated to ${to.replace('_', ' ')}`);
    } catch {
      flash('err', 'Status update failed');
    } finally { setLoading(false); }
  };

  const handleGenerateDraft = async () => {
    setIsDrafting(true);
    try {
      const daysOpen = Math.floor((Date.now() - new Date(incident.createdAt).getTime()) / (1000 * 60 * 60 * 24));
      // In incidents.api.ts we added draftResponse to incidentsApi, wait, we need to import it
      // I will import it at the top or use dynamic import if needed. We need to import incidentsApi.
      const { incidentsApi } = await import('../../api/incidents.api');
      
      const draft = await incidentsApi.draftResponse({
        incidentType: incident.category,
        resolutionNotes: notes,
        daysOpen,
        citizenName: incident.citizen?.name,
      });
      setDraftMessage(draft.message);
    } catch {
      flash('err', 'Failed to generate draft. You can type it manually.');
    } finally {
      setIsDrafting(false);
    }
  };

  const handleOverride = async () => {
    setLoading(true);
    try {
      const updated = await workflowApi.override(incident.id, {
        department: overrideDept || undefined,
        priority:   overridePriority || undefined,
      });
      onUpdated(updated);
      flash('ok', 'Classification overridden');
    } catch {
      flash('err', 'Override failed');
    } finally { setLoading(false); }
  };

  // Which status transitions are available for this incident?
  const availableTransitions = STATUS_FLOW.filter((t) => {
    if (t.from !== incident.status) return false;
    if (role === 'FIELD_WORKER') return t.to !== 'CLOSED'; // workers can't close
    return true;
  });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      {msg && (
        <div className={`alert ${msg.type === 'ok' ? 'alert-success' : 'alert-error'} animate-fade-in`}>
          {msg.type === 'ok' ? '✅' : '❌'} {msg.text}
        </div>
      )}

      {/* Status transition buttons */}
      {availableTransitions.length > 0 && (
        <div>
          <div className="form-label" style={{ marginBottom: 8 }}>Update Status</div>
          <div className="form-group" style={{ marginBottom: 8 }}>
            <textarea
              className="form-input"
              placeholder="Optional notes (reason, observations…)"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={2}
              style={{ resize: 'none' }}
            />
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            {availableTransitions.map((t) => (
              <button
                key={t.to}
                disabled={loading}
                onClick={() => handleStatusUpdate(t.to)}
                style={{
                  flex: 1, padding: '9px 0', borderRadius: 'var(--radius-sm)',
                  border: `1px solid ${t.color}40`,
                  background: t.color + '20', color: t.color,
                  fontWeight: 700, fontSize: '0.82rem', cursor: 'pointer',
                  transition: 'var(--transition)',
                }}
              >
                {loading ? '…' : t.label}
              </button>
            ))}
          </div>
          
          {/* AI Drafting UI when resolving */}
          {draftingResolution && (
            <div style={{
              marginTop: 12, padding: 14, borderRadius: 10,
              border: '1px solid var(--border-subtle)', background: 'rgba(255,255,255,0.02)'
            }} className="animate-fade-in">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                <span className="form-label" style={{ marginBottom: 0 }}>Message to Citizen</span>
                <button 
                  onClick={handleGenerateDraft} 
                  disabled={isDrafting}
                  className="btn btn-outline" 
                  style={{ padding: '4px 10px', fontSize: '0.72rem' }}
                >
                  {isDrafting ? '✨ Drafting...' : '✨ Auto-Draft with AI'}
                </button>
              </div>
              <textarea
                className="form-input"
                placeholder="Message that will be sent to the citizen..."
                value={draftMessage}
                onChange={(e) => setDraftMessage(e.target.value)}
                rows={3}
                style={{ marginBottom: 12 }}
              />
              <div style={{ display: 'flex', gap: 8 }}>
                <button 
                  className="btn btn-outline" 
                  onClick={() => setDraftingResolution(false)} 
                  style={{ flex: 1, padding: '8px' }}
                >
                  Cancel
                </button>
                <button 
                  className="btn btn-primary" 
                  onClick={() => handleStatusUpdate('RESOLVED')} 
                  disabled={loading || !draftMessage.trim()} 
                  style={{ flex: 2, padding: '8px', background: 'var(--success)' }}
                >
                  {loading ? '…' : 'Confirm Resolution'}
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Assignment (Supervisor only) */}
      {role !== 'FIELD_WORKER' && incident.status === 'OPEN' && (
        <div>
          <div className="form-label" style={{ marginBottom: 8 }}>Assign Field Worker</div>
          <div style={{ display: 'flex', gap: 8 }}>
            <select
              value={selectedWorker}
              onChange={(e) => setSelectedWorker(e.target.value)}
              className="form-select"
              style={{ flex: 1 }}
            >
              <option value="">— Select worker —</option>
              {workers.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name} {w.department ? `(${w.department})` : ''}
                </option>
              ))}
            </select>
            <button
              className="btn btn-primary"
              disabled={!selectedWorker || loading}
              onClick={handleAssign}
              style={{ padding: '9px 16px' }}
            >
              {loading ? '…' : 'Assign'}
            </button>
          </div>
        </div>
      )}

      {/* Override classification (Supervisor / Admin) */}
      {role !== 'FIELD_WORKER' && (
        <div style={{
          padding: 14, borderRadius: 10,
          border: '1px solid var(--border-subtle)',
          background: 'rgba(255,255,255,0.02)',
        }}>
          <div className="form-label" style={{ marginBottom: 10 }}>Override AI Classification</div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 10 }}>
            <div>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginBottom: 4 }}>Department</div>
              <select value={overrideDept} onChange={(e) => setOverrideDept(e.target.value)} className="form-select" style={{ fontSize: '0.82rem', padding: '8px 32px 8px 10px' }}>
                {DEPARTMENTS.map((d) => <option key={d} value={d}>{d}</option>)}
              </select>
            </div>
            <div>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginBottom: 4 }}>Priority</div>
              <select value={overridePriority} onChange={(e) => setOverridePriority(e.target.value)} className="form-select" style={{ fontSize: '0.82rem', padding: '8px 32px 8px 10px' }}>
                {PRIORITIES.map((p) => <option key={p} value={p}>{p}</option>)}
              </select>
            </div>
          </div>
          <button
            className="btn btn-outline"
            style={{ width: '100%', fontSize: '0.82rem', padding: '8px' }}
            onClick={handleOverride}
            disabled={loading}
          >
            ⚙️ Apply Override
          </button>
        </div>
      )}
    </div>
  );
}
