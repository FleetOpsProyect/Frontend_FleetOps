interface FleetOpsLogoProps {
  className?: string;
}

/**
 * Emblema corporativo de FleetOps: monograma geométrico "F" integrado con vector de ruta y avance de flota.
 */
export function FleetOpsLogo({ className = 'h-8 w-8' }: FleetOpsLogoProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 32 32"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <rect
        x="0.5"
        y="0.5"
        width="31"
        height="31"
        rx="6.5"
        fill="#132033"
        stroke="#273852"
      />
      <path
        d="M7 22.5L12.5 9.5H25L23.2 13.5H15.3L13.7 17.2H21.2L19.5 21H12.1L11.4 22.5H7Z"
        fill="#FFFFFF"
      />
      <path
        d="M15.8 22.5L21.5 17.5L25 22.5H21.2L19.8 20.4L17.9 22.5H15.8Z"
        fill="#22C55E"
      />
    </svg>
  );
}
