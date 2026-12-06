import { useEffect, useRef } from 'react';
import L from 'leaflet';

interface RouteMapPreviewProps {
  originLat?: number | null;
  originLon?: number | null;
  destLat?: number | null;
  destLon?: number | null;
  status?: string;
}

function createAnchorIcon(color: string) {
  return L.divIcon({
    className: 'fleet-route-anchor',
    html: `<svg width="20" height="26" viewBox="0 0 24 32" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M12 0C5.37 0 0 5.37 0 12C0 20.25 12 32 12 32C12 32 24 20.25 24 12C24 5.37 18.63 0 12 0Z" fill="${color}"/>
      <rect x="8.5" y="8.5" width="7" height="7" rx="1.5" fill="#FFFFFF"/>
    </svg>`,
    iconSize: [20, 26],
    iconAnchor: [10, 26],
  });
}

export function RouteMapPreview({
  originLat = 3.4516,
  originLon = -76.532,
  destLat,
  destLon,
  status,
}: RouteMapPreviewProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const hasDest = destLat != null && destLon != null;
  const oLat = originLat ?? 3.4516;
  const oLon = originLon ?? -76.532;
  const isInterrupted = (status ?? '').toUpperCase() === 'INTERRUMPIDA';
  const strokeColor = isInterrupted ? '#B91C1C' : '#15803D';

  useEffect(() => {
    if (!containerRef.current) return;

    const map = L.map(containerRef.current, {
      center: [oLat, oLon],
      zoom: 12,
      zoomControl: true,
      attributionControl: true,
    });

    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap',
    }).addTo(map);

    L.marker([oLat, oLon], { icon: createAnchorIcon('#0F172A') })
      .addTo(map)
      .bindTooltip('Origen', { direction: 'top', offset: [0, -24] });

    if (hasDest) {
      L.marker([destLat!, destLon!], { icon: createAnchorIcon(strokeColor) })
        .addTo(map)
        .bindTooltip(isInterrupted ? 'Interrupción' : 'Destino', {
          direction: 'top',
          offset: [0, -24],
        });

      const line = L.polyline(
        [
          [oLat, oLon],
          [destLat!, destLon!],
        ],
        { color: strokeColor, weight: 3 },
      ).addTo(map);

      map.fitBounds(line.getBounds(), { padding: [28, 28], maxZoom: 14 });
    }

    const timer = window.setTimeout(() => map.invalidateSize(), 200);
    return () => {
      window.clearTimeout(timer);
      map.remove();
    };
  }, [oLat, oLon, destLat, destLon, hasDest, strokeColor, isInterrupted]);

  return (
    <div className="relative z-0 overflow-hidden rounded-md border border-slate-200 bg-slate-50">
      <div
        ref={containerRef}
        className="fleet-map-minimal h-48 w-full"
        role="img"
        aria-label="Mapa geoespacial del recorrido"
      />
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-white px-3 py-2 text-xs text-slate-600 tabular-nums">
        <span>
          Origen: {oLat.toFixed(4)}, {oLon.toFixed(4)}
        </span>
        <span>
          Destino: {hasDest ? `${destLat!.toFixed(4)}, ${destLon!.toFixed(4)}` : 'Pendiente de cierre'}
        </span>
      </div>
    </div>
  );
}
