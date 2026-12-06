interface RouteMapPreviewProps {
  originLat?: number | null;
  originLon?: number | null;
  destLat?: number | null;
  destLon?: number | null;
  status?: string;
}

export function RouteMapPreview({
  originLat = 3.4516,
  originLon = -76.532,
  destLat,
  destLon,
  status,
}: RouteMapPreviewProps) {
  const hasDest = destLat != null && destLon != null;
  const oLat = originLat ?? 3.4516;
  const oLon = originLon ?? -76.532;

  const dx = hasDest ? (destLon! - oLon) * 320 : 120;
  const dy = hasDest ? -(destLat! - oLat) * 320 : -36;
  const clamp = (val: number, min: number, max: number) => Math.max(min, Math.min(max, val));

  const x1 = 78;
  const y1 = 112;
  const x2 = hasDest ? clamp(x1 + dx, 180, 315) : 260;
  const y2 = hasDest ? clamp(y1 + dy, 38, 134) : 64;
  const midX = (x1 + x2) / 2;
  const midY = (y1 + y2) / 2 - 18;

  const isInterrupted = (status ?? '').toUpperCase() === 'INTERRUMPIDA';
  const strokeColor = isInterrupted ? '#B91C1C' : '#15803D';

  return (
    <div className="overflow-hidden rounded-md border border-slate-200 bg-slate-50">
      <svg
        viewBox="0 0 380 164"
        className="h-40 w-full block"
        role="img"
        aria-label="Esquema geoespacial del recorrido"
      >
        <defs>
          <pattern id="fleetGrid" width="24" height="24" patternUnits="userSpaceOnUse">
            <path d="M 24 0 L 0 0 0 24" fill="none" stroke="#E2E8F0" strokeWidth="0.7" />
          </pattern>
        </defs>
        <rect width="380" height="164" fill="#F8FAFC" />
        <rect width="380" height="164" fill="url(#fleetGrid)" />

        {/* Corredores viales de referencia */}
        <path
          d="M 18 140 Q 130 105 220 90 T 365 36"
          fill="none"
          stroke="#CBD5E1"
          strokeWidth="1.2"
        />
        <path
          d="M 40 24 Q 150 66 235 122 T 355 148"
          fill="none"
          stroke="#E2E8F0"
          strokeWidth="1.2"
        />

        {/* Trayectoria Haversine */}
        <path
          d={`M ${x1} ${y1} Q ${midX} ${midY} ${x2} ${y2}`}
          fill="none"
          stroke={strokeColor}
          strokeWidth="2.2"
          strokeDasharray={hasDest ? undefined : '5 4'}
          strokeLinecap="round"
        />

        {/* Origen */}
        <rect x={x1 - 5} y={y1 - 5} width="10" height="10" rx="2" fill="#0F172A" />
        <text x={x1 + 10} y={y1 + 4} fontSize="10" fontWeight="600" fill="#0F172A">
          Origen
        </text>

        {/* Destino o posición proyectada */}
        <rect
          x={x2 - 5}
          y={y2 - 5}
          width="10"
          height="10"
          rx="2"
          fill={hasDest ? strokeColor : '#FFFFFF'}
          stroke={strokeColor}
          strokeWidth="2"
        />
        <text x={x2 - 42} y={y2 - 10} fontSize="10" fontWeight="600" fill={strokeColor}>
          {hasDest ? (isInterrupted ? 'Interrupción' : 'Destino') : 'En trayecto'}
        </text>
      </svg>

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
