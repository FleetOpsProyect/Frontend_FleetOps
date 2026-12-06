import { useEffect, useRef } from 'react';
import L from 'leaflet';
import { FiMapPin, FiX } from 'react-icons/fi';

const CALI_CENTER: [number, number] = [3.4516, -76.532];

function createPinIcon(color: string) {
  return L.divIcon({
    className: 'fleet-map-pin',
    html: `<svg width="24" height="32" viewBox="0 0 24 32" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M12 0C5.37 0 0 5.37 0 12C0 20.25 12 32 12 32C12 32 24 20.25 24 12C24 5.37 18.63 0 12 0Z" fill="${color}"/>
      <rect x="8.5" y="8.5" width="7" height="7" rx="1.5" fill="#FFFFFF"/>
    </svg>`,
    iconSize: [24, 32],
    iconAnchor: [12, 32],
  });
}

interface MapPickerProps {
  label: string;
  hint?: string;
  lat?: number | null;
  lon?: number | null;
  originLat?: number | null;
  originLon?: number | null;
  onChange: (coords: { lat: number; lon: number } | null) => void;
  heightClass?: string;
}

export function MapPicker({
  label,
  hint = 'Haz clic en el mapa para seleccionar la ubicación.',
  lat,
  lon,
  originLat,
  originLon,
  onChange,
  heightClass = 'h-52',
}: MapPickerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);
  const originMarkerRef = useRef<L.Marker | null>(null);
  const lineRef = useRef<L.Polyline | null>(null);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  const hasValue = lat != null && lon != null && !Number.isNaN(lat) && !Number.isNaN(lon);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const initialCenter: [number, number] =
      lat != null && lon != null
        ? [lat, lon]
        : originLat != null && originLon != null
          ? [originLat, originLon]
          : CALI_CENTER;

    const map = L.map(containerRef.current, {
      center: initialCenter,
      zoom: 12,
      zoomControl: true,
      attributionControl: true,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap',
      maxZoom: 19,
    }).addTo(map);

    map.on('click', (event: L.LeafletMouseEvent) => {
      const nextLat = Number(event.latlng.lat.toFixed(6));
      const nextLon = Number(event.latlng.lng.toFixed(6));
      onChangeRef.current({ lat: nextLat, lon: nextLon });
    });

    mapRef.current = map;

    const resizeTimer = window.setTimeout(() => {
      map.invalidateSize();
    }, 220);

    return () => {
      window.clearTimeout(resizeTimer);
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
      originMarkerRef.current = null;
      lineRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (originMarkerRef.current) {
      originMarkerRef.current.remove();
      originMarkerRef.current = null;
    }
    if (originLat != null && originLon != null) {
      originMarkerRef.current = L.marker([originLat, originLon], {
        icon: createPinIcon('#0F172A'),
      })
        .addTo(map)
        .bindTooltip('Origen', { direction: 'top', offset: [0, -28] });
    }

    if (markerRef.current) {
      markerRef.current.remove();
      markerRef.current = null;
    }
    if (lineRef.current) {
      lineRef.current.remove();
      lineRef.current = null;
    }

    if (hasValue) {
      markerRef.current = L.marker([lat!, lon!], {
        icon: createPinIcon('#15803D'),
      })
        .addTo(map)
        .bindTooltip('Ubicación seleccionada', { direction: 'top', offset: [0, -28] });

      if (originLat != null && originLon != null) {
        lineRef.current = L.polyline(
          [
            [originLat, originLon],
            [lat!, lon!],
          ],
          { color: '#15803D', weight: 2.5, dashArray: '6 5' },
        ).addTo(map);
      }
    }
  }, [lat, lon, originLat, originLon, hasValue]);

  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-slate-700">{label}</span>
        {hasValue ? (
          <button
            type="button"
            onClick={() => onChange(null)}
            className="inline-flex items-center gap-1 text-xs text-slate-500 transition-colors hover:text-slate-800 cursor-pointer"
          >
            <FiX className="h-3 w-3" aria-hidden="true" />
            <span>Limpiar punto</span>
          </button>
        ) : null}
      </div>

      <div className="relative z-0 overflow-hidden rounded-md border border-slate-300 bg-slate-100">
        <div ref={containerRef} className={`w-full ${heightClass}`} />
        <div className="flex items-center justify-between gap-2 border-t border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-600 tabular-nums">
          <span className="inline-flex items-center gap-1.5 truncate">
            <FiMapPin className="h-3.5 w-3.5 shrink-0 text-[#15803D]" aria-hidden="true" />
            {hasValue ? `${lat!.toFixed(5)}, ${lon!.toFixed(5)}` : 'Sin ubicación seleccionada'}
          </span>
          <span className="shrink-0 text-[11px] text-slate-400">OpenStreetMap</span>
        </div>
      </div>

      {hint ? <p className="text-xs text-slate-500">{hint}</p> : null}
    </div>
  );
}
