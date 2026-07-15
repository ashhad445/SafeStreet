import { useState } from 'react';
import { incidentsApi, type CreateIncidentPayload, type IncidentCategory } from '../../api/incidents.api';
import LocationPicker from '../map/LocationPicker';

const CATEGORIES: { value: IncidentCategory; label: string; icon: string }[] = [
  { value: 'POTHOLE',         label: 'Pothole',         icon: '🕳️' },
  { value: 'DAMAGED_ROAD',    label: 'Damaged Road',    icon: '🛣️' },
  { value: 'BROKEN_LIGHT',    label: 'Broken Light',    icon: '💡' },
  { value: 'ILLEGAL_DUMPING', label: 'Illegal Dumping', icon: '🗑️' },
  { value: 'FLOODING',        label: 'Flooding',        icon: '🌊' },
  { value: 'PARK_DAMAGE',     label: 'Park Damage',     icon: '🌳' },
  { value: 'OTHER',           label: 'Other',           icon: '📍' },
];

interface Props {
  onSuccess: (refNumber: string) => void;
  onClose: () => void;
}

export default function SubmitIncidentForm({ onSuccess, onClose }: Props) {
  const [step, setStep] = useState<'info' | 'location' | 'duplicate'>('info');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<IncidentCategory>('POTHOLE');
  const [addressText, setAddressText] = useState('');
  const [lat, setLat] = useState<number | null>(null);
  const [lng, setLng] = useState<number | null>(null);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [duplicateWarning, setDuplicateWarning] = useState<{ reasoning: string, matchedIncidentId: string | null } | null>(null);

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhotoFile(file);
    setPhotoPreview(URL.createObjectURL(file));
  };

  const handleGeolocate = () => {
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLat(pos.coords.latitude);
        setLng(pos.coords.longitude);
      },
      () => setError('Could not get location — please tap the map manually.'),
    );
  };

  const handleSubmit = async () => {
    if (!lat || !lng) { setError('Please select a location on the map.'); return; }
    if (!title.trim()) { setError('Please enter a title.'); return; }
    if (!description.trim()) { setError('Please add a description.'); return; }

    setIsSubmitting(true);
    setError(null);
    try {
      const payload: CreateIncidentPayload = {
        title: title.trim(), description: description.trim(),
        category, latitude: lat, longitude: lng,
        ...(addressText.trim() && { addressText: addressText.trim() }),
      };

      const result = await incidentsApi.create(payload);

      if ('__duplicate' in result && result.__duplicate) {
        setDuplicateWarning({ reasoning: result.reasoning, matchedIncidentId: result.matchedIncidentId });
        setStep('duplicate');
        return;
      }

      const incident = result as any; // Safe since we checked for duplicate

      // Upload photo if selected
      if (photoFile) {
        await incidentsApi.uploadPhoto(incident.id, photoFile).catch(() => {});
      }

      onSuccess(incident.referenceNumber);
    } catch (err: any) {
      const msg = err?.response?.data?.message ?? 'Submission failed. Please try again.';
      setError(Array.isArray(msg) ? msg[0] : msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* Step tabs */}
      <div style={{ display: 'flex', gap: 0, borderBottom: '1px solid var(--border-subtle)' }}>
        {(['info', 'location'] as const).map((s) => (
          <button
            key={s}
            onClick={() => setStep(s)}
            style={{
              flex: 1, padding: '10px 0', background: 'none', border: 'none',
              borderBottom: `2px solid ${step === s ? 'var(--accent)' : 'transparent'}`,
              color: step === s ? 'var(--accent)' : 'var(--text-muted)',
              fontWeight: step === s ? 700 : 400,
              fontSize: '0.9rem', cursor: 'pointer', transition: 'var(--transition)',
            }}
          >
            {s === 'info' ? '1. Details' : '2. Location & Photo'}
          </button>
        ))}
      </div>

      {error && (
        <div className="alert alert-error animate-fade-in">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/>
            <line x1="12" y1="16" x2="12.01" y2="16"/>
          </svg>
          {error}
        </div>
      )}

      {step === 'info' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {/* Category grid */}
          <div className="form-group">
            <label className="form-label">Category</label>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8 }}>
              {CATEGORIES.map((c) => (
                <button
                  key={c.value}
                  type="button"
                  onClick={() => setCategory(c.value)}
                  style={{
                    padding: '10px 6px',
                    borderRadius: 'var(--radius-sm)',
                    border: `1px solid ${category === c.value ? 'var(--accent)' : 'var(--border-subtle)'}`,
                    background: category === c.value ? 'var(--accent-soft)' : 'rgba(255,255,255,0.02)',
                    color: category === c.value ? 'var(--accent)' : 'var(--text-secondary)',
                    cursor: 'pointer', transition: 'var(--transition)',
                    fontSize: '0.72rem', fontWeight: 600,
                    display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4,
                  }}
                >
                  <span style={{ fontSize: '1.2rem' }}>{c.icon}</span>
                  {c.label}
                </button>
              ))}
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Title</label>
            <input
              id="incident-title"
              className="form-input"
              placeholder="e.g. Deep pothole on King Street"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={120}
            />
          </div>

          <div className="form-group">
            <label className="form-label">Description</label>
            <textarea
              id="incident-description"
              className="form-input"
              placeholder="Describe the issue in detail — size, hazard level, nearby landmarks..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={4}
              style={{ resize: 'vertical', minHeight: 100 }}
            />
          </div>

          <button
            onClick={() => setStep('location')}
            className="btn btn-primary"
            disabled={!title.trim() || !description.trim()}
          >
            Next: Add Location →
          </button>
        </div>
      )}

      {step === 'location' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={{ display: 'flex', gap: 8, alignItems: 'flex-end' }}>
            <div className="form-group" style={{ flex: 1 }}>
              <label className="form-label">Address (optional)</label>
              <input
                className="form-input"
                placeholder="Street name or landmark"
                value={addressText}
                onChange={(e) => setAddressText(e.target.value)}
              />
            </div>
            <button
              className="btn btn-outline"
              style={{ padding: '10px 14px', whiteSpace: 'nowrap', marginBottom: 1 }}
              onClick={handleGeolocate}
              title="Use my location"
            >
              📍 My Location
            </button>
          </div>

          <div className="form-group">
            <label className="form-label">
              Pin on Map {lat ? `✅ (${lat.toFixed(5)}, ${lng?.toFixed(5)})` : '— required'}
            </label>
            <LocationPicker lat={lat} lng={lng} onChange={(la, lo) => { setLat(la); setLng(lo); }} />
          </div>

          {/* Photo upload */}
          <div className="form-group">
            <label className="form-label">Photo Evidence (optional)</label>
            <label htmlFor="photo-upload" style={{
              display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer',
              padding: '10px 14px',
              border: '1px dashed var(--border)',
              borderRadius: 'var(--radius-sm)',
              background: 'rgba(255,255,255,0.02)',
              transition: 'var(--transition)',
            }}>
              <span style={{ fontSize: '1.3rem' }}>📷</span>
              <span className="text-sm text-muted">
                {photoFile ? photoFile.name : 'Click to upload a photo'}
              </span>
            </label>
            <input
              id="photo-upload"
              type="file"
              accept="image/*"
              style={{ display: 'none' }}
              onChange={handlePhotoChange}
            />
            {photoPreview && (
              <img
                src={photoPreview}
                alt="Preview"
                style={{ width: '100%', height: 140, objectFit: 'cover', borderRadius: 8, marginTop: 8 }}
              />
            )}
          </div>

          <div style={{ display: 'flex', gap: 10 }}>
            <button className="btn btn-outline" style={{ flex: 1 }} onClick={() => setStep('info')}>
              ← Back
            </button>
            <button
              id="submit-incident"
              className="btn btn-primary"
              style={{ flex: 2 }}
              onClick={handleSubmit}
              disabled={isSubmitting || !lat || !lng}
            >
              {isSubmitting ? <><div className="spinner" /> Submitting...</> : 'Submit Report'}
            </button>
          </div>
        </div>
      )}

      {step === 'duplicate' && duplicateWarning && (
        <div style={{ textAlign: 'center', padding: '20px 0' }}>
          <div style={{ fontSize: 64, marginBottom: 16 }}>⚠️</div>
          <h2 style={{ fontSize: '1.25rem', fontWeight: 800, marginBottom: 8 }}>
            Duplicate Detected
          </h2>
          <p className="text-muted" style={{ marginBottom: 20 }}>
            Our AI system detected that this issue may have already been reported nearby.
          </p>
          <div style={{
            background: 'var(--accent-soft)', border: '1px solid var(--border)',
            borderRadius: 'var(--radius-md)', padding: '14px 24px', marginBottom: 24,
            textAlign: 'left'
          }}>
            <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
              <strong>AI Reasoning:</strong> {duplicateWarning.reasoning}
            </div>
          </div>
          <p className="text-sm text-muted" style={{ marginBottom: 24 }}>
            Please check the City Map to find the existing report. You can track its progress instead of submitting a duplicate.
          </p>
          <button
            className="btn btn-primary btn-full"
            onClick={onClose}
          >
            Go to Map / Close
          </button>
        </div>
      )}
    </div>
  );
}
