import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import 'leaflet.heat';
import { incidentsApi, type Incident, type IncidentCategory } from '../../api/incidents.api';

// ── Category colours ──────────────────────────────────────────────────────────
const CAT_COLOR: Record<IncidentCategory, string> = {
  POTHOLE:         '#f97316',
  DAMAGED_ROAD:    '#ef4444',
  BROKEN_LIGHT:    '#eab308',
  ILLEGAL_DUMPING: '#22c55e',
  FLOODING:        '#3b82f6',
  PARK_DAMAGE:     '#a855f7',
  OTHER:           '#94a3b8',
};

const CAT_ICON: Record<IncidentCategory, string> = {
  POTHOLE:         '🕳️',
  DAMAGED_ROAD:    '🛣️',
  BROKEN_LIGHT:    '💡',
  ILLEGAL_DUMPING: '🗑️',
  FLOODING:        '🌊',
  PARK_DAMAGE:     '🌳',
  OTHER:           '📍',
};

const PRIORITY_RING: Record<string, string> = {
  CRITICAL: '#ef4444',
  HIGH:     '#f59e0b',
  STANDARD: 'transparent',
};

// Custom SVG div icon
function makeIcon(category: IncidentCategory, priority: string) {
  const bg = CAT_COLOR[category];
  const ring = PRIORITY_RING[priority] ?? 'transparent';
  const emoji = CAT_ICON[category];
  const size = priority === 'CRITICAL' ? 44 : 36;
  const html = `
    <div style="
      width:${size}px;height:${size}px;border-radius:50%;
      background:${bg};
      border:3px solid ${ring || bg};
      display:flex;align-items:center;justify-content:center;
      font-size:${size === 44 ? 18 : 15}px;
      box-shadow:0 2px 8px rgba(0,0,0,0.4);
      cursor:pointer;
    ">${emoji}</div>`;
  return L.divIcon({ html, className: '', iconSize: [size, size], iconAnchor: [size / 2, size / 2] });
}

export interface MapFilters {
  category?: IncidentCategory | '';
  priority?: string;
  heatmap: boolean;
}

interface Props {
  filters: MapFilters;
  onSelect: (incident: Incident | null) => void;
  selectedId?: string | null;
}

export default function IncidentMap({ filters, onSelect, selectedId }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markersRef = useRef<Map<string, L.Marker>>(new Map());
  const heatLayerRef = useRef<any>(null);
  const [incidents, setIncidents] = useState<Incident[]>([]);

  // Init map
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;
    const map = L.map(containerRef.current, {
      center: [24.7136, 46.6753],
      zoom: 13,
      zoomControl: false,
    });
    L.control.zoom({ position: 'bottomright' }).addTo(map);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '© OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);
    mapRef.current = map;
    return () => { map.remove(); mapRef.current = null; };
  }, []);

  // Fetch + render incident pins
  useEffect(() => {
    if (!mapRef.current) return;
    const map = mapRef.current;

    incidentsApi.getMap({
      ...(filters.category ? { category: filters.category } : {}),
      ...(filters.priority  ? { priority:  filters.priority  } : {}),
    }).then((data) => {
      setIncidents(data as any);

      // Clear existing markers
      markersRef.current.forEach((m) => m.remove());
      markersRef.current.clear();

      data.forEach((inc: any) => {
        const icon = makeIcon(inc.category as IncidentCategory, inc.priority);
        const marker = L.marker([inc.latitude, inc.longitude], { icon })
          .addTo(map)
          .on('click', () => {
            // Fetch full detail then pass up
            incidentsApi.getOne(inc.id).then((full) => onSelect(full as any));
          });
        markersRef.current.set(inc.id, marker);
      });
    }).catch(() => {});
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filters.category, filters.priority]);

  // Highlight selected pin
  useEffect(() => {
    markersRef.current.forEach((marker, id) => {
      const el = marker.getElement();
      if (!el) return;
      el.style.filter = id === selectedId ? 'brightness(1.4) drop-shadow(0 0 8px white)' : '';
    });
  }, [selectedId]);

  // Heatmap toggle
  useEffect(() => {
    if (!mapRef.current) return;
    const map = mapRef.current;

    if (!filters.heatmap) {
      if (heatLayerRef.current) { heatLayerRef.current.remove(); heatLayerRef.current = null; }
      return;
    }

    incidentsApi.getHeatmap().then((pts) => {
      if (heatLayerRef.current) heatLayerRef.current.remove();
      const points = pts.map((p) => [p.lat, p.lng, p.intensity] as [number, number, number]);
      // @ts-expect-error leaflet.heat extends L
      heatLayerRef.current = L.heatLayer(points, {
        radius: 30, blur: 20, maxZoom: 17,
        gradient: { 0.2: '#3b82f6', 0.5: '#f59e0b', 0.8: '#ef4444' },
      }).addTo(map);
    }).catch(() => {});
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filters.heatmap]);

  return (
    <div ref={containerRef} style={{ width: '100%', height: '100%', minHeight: 500 }} />
  );
}

export { CAT_COLOR, CAT_ICON };
