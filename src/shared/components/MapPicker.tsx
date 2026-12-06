import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import L from 'leaflet';
import { FiMapPin, FiMaximize2, FiMinimize2, FiX } from 'react-icons/fi';

const CALI_CENTER: [number, number] = [3.4516, -76.532];
const POSITRON_TILES = 'https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png';

function createMinimalPin(color: string) {
  return L.divIcon({
    className: 'fleet-map-pin',
    html: `<svg width="22" height="28" viewBox="0 0 24 32" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M12 0C5.37 0 0 5.37 0 12C0 20.25 12 32 12 32C12 32 24 20.25 24 12C24 5.37 18.63 0 12 0Z" fill="${color}"/>
      <rect x="8.5" y="8.5" width="7" height="7" rx="1.5" fill="#FFFFFF"/>
    </svg>`,
    iconSize: [22, 28],
    iconAnchor: [11, 28],
  });
}

interface MapCanvasProps {
  lat?: number | null;
  lon?: number | null;
  originLat?: number | null;
  originLon?: number | null;
  onSelect: (coords: { lat: number; lon: number }) => void;
  className?: string;
}

function InteractiveMapCanvas({
  lat,
  lon,
  originLat,
  originLon,
  onSelect,
  className = 'h-52',
}: MapCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);
  const originMarkerRef = useRef<L.Marker | null>(null);
  const lineRef = useRef<L.Polyline | null>(null);
  const onSelectRef = useRef(onSelect);
  onSelectRef.current = onSelect;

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
      zoom: 13,
      zoomControl: true,
      attributionControl: false,
    });

    L.tileLayer(POSITRON_TILES, {
      subdomains: 'abcd',
      maxZoom: 19,
    }).addTo(map);

    map.on('click', (event: L.LeafletMouseEvent) => {
      onSelectRef.current({
        lat: Number(event.latlng.lat.toFixed(6)),
        lon: Number(event.latlng.lng.toFixed(6)),
      });
    });

    mapRef.current = map;

    const resizeTimer = window.setTimeout(() => map.invalidateSize(), 180);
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
        icon: createMinimalPin('#0F172A'),
      })
        .addTo(map)
        .bindTooltip('Origen', { direction: 'top', offset: [0, -24] });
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
        icon: createMinimalPin('#15803D'),
      })
        .addTo(map)
        .bindTooltip('Destino seleccionado', { direction: 'top', offset: [0, -24] });

      if (originLat != null && originLon != null) {
        lineRef.current = L.polyline(
          [
            [originLat, originLon],
            [lat!, lon!],
          ],
          { color: '#15803D', weight: 2.2, dashArray: '5 5' },
        ).addTo(map);
      }
    }
  }, [lat, lon, originLat, originLon, hasValue]);

  return <div ref={containerRef} className={`fleet-map-picker w-full ${className}`} />;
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
  hint = 'Haz clic en cualquier punto del mapa para marcar el destino.',
  lat,
  lon,
  originLat,
  originLon,
  onChange,
  heightClass = 'h-52',
}: MapPickerProps) {
  const [expanded, setExpanded] = useState(false);
  const hasValue = lat != null && lon != null && !Number.isNaN(lat) && !Number.isNaN(lon);

  useEffect(() => {
    if (!expanded) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setExpanded(false);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [expanded]);

  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-slate-700">{label}</span>
        <div className="flex items-center gap-3">
          {hasValue ? (
            <button
              type="button"
              onClick={() => onChange(null)}
              className="inline-flex items-center gap-1 text-xs text-slate-500 transition-colors hover:text-slate-900 cursor-pointer"
            >
              <FiX className="h-3 w-3" aria-hidden="true" />
              <span>Limpiar</span>
            </button>
          ) : null}
          <button
            type="button"
            onClick={() => setExpanded(true)}
            className="inline-flex items-center gap-1 text-xs font-medium text-[#15803D] transition-colors hover:text-[#166534] cursor-pointer"
          >
            <FiMaximize2 className="h-3 w-3" aria-hidden="true" />
            <span>Ampliar mapa</span>
          </button>
        </div>
      </div>

      <div className="relative z-0 overflow-hidden rounded-md border border-slate-200 bg-slate-50">
        {!expanded ? (
          <InteractiveMapCanvas
            lat={lat}
            lon={lon}
            originLat={originLat}
            originLon={originLon}
            onSelect={(coords) => onChange(coords)}
            className={heightClass}
          />
        ) : (
          <div className={`flex items-center justify-center bg-slate-50 text-xs text-slate-400 ${heightClass}`}>
            Mapa ampliado en pantalla completa…
          </div>
        )}

        <div className="flex items-center justify-between gap-2 border-t border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-600 tabular-nums">
          <span className="inline-flex items-center gap-1.5 truncate">
            <FiMapPin className="h-3.5 w-3.5 shrink-0 text-[#15803D]" aria-hidden="true" />
            {hasValue ? `${lat!.toFixed(5)}, ${lon!.toFixed(5)}` : 'Haz clic en el mapa para seleccionar'}
          </span>
        </div>
      </div>

      {hint ? <p className="text-xs text-slate-500">{hint}</p> : null}

      {expanded
        ? createPortal(
            <div
              className="fixed inset-0 z-50 flex items-center justify-center bg-white/30 p-3 backdrop-blur-[3px] sm:p-6"
              role="dialog"
              aria-modal="true"
              aria-label="Selector de ubicación ampliado"
              onMouseDown={(e) => {
                if (e.target === e.currentTarget) setExpanded(false);
              }}
            >
              <div className="fleet-fade-in flex h-[85vh] w-full max-w-5xl flex-col overflow-hidden rounded-lg border border-slate-200 bg-white shadow-xl">
                <div className="flex items-center justify-between gap-3 border-b border-slate-200 px-5 py-3.5">
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900">{label}</h3>
                    <p className="text-xs text-slate-500">
                      Haz clic en cualquier punto del mapa para fijar las coordenadas de destino.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setExpanded(false)}
                    aria-label="Contraer mapa"
                    className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 cursor-pointer"
                  >
                    <FiMinimize2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Listo</span>
                  </button>
                </div>

                <div className="min-h-0 flex-1">
                  <InteractiveMapCanvas
                    lat={lat}
                    lon={lon}
                    originLat={originLat}
                    originLon={originLon}
                    onSelect={(coords) => onChange(coords)}
                    className="h-full"
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-slate-50 px-5 py-2.5 text-xs text-slate-600 tabular-nums">
                  <span>
                    {hasValue
                      ? `Punto seleccionado: ${lat!.toFixed(6)}, ${lon!.toFixed(6)}`
                      : 'Ningún punto seleccionado todavía'}
                  </span>
                  {hasValue ? (
                    <button
                      type="button"
                      onClick={() => onChange(null)}
                      className="text-slate-600 underline hover:text-slate-900 cursor-pointer"
                    >
                      Limpiar selección
                    </button>
                  ) : null}
                </div>
              </div>
            </div>,
            document.body,
          )
        : null}
    </div>
  );
}
