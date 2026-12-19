/**
 * Brand-motif poster (blueprint §6A/§6B): Persian-architecture skyline +
 * mountain horizon behind a glowing orbital network globe connecting diverse
 * professionals. Razor-sharp vector, zero image payload — the instant LCP-safe
 * fallback and the landscape backdrop under the interactive R3F scene.
 * `hideNetwork` fades out the core/orbit/nodes once the 3D scene takes over.
 */
export function EcosystemSvg({ label, hideNetwork = false }: { label: string; hideNetwork?: boolean }) {
  const nodes = [
    { x: 280, y: 75, glow: '#14b8a6' }, // industry
    { x: 470, y: 154, glow: '#89e14d' }, // assessment
    { x: 398, y: 283, glow: '#8b5cf6' }, // academy
    { x: 162, y: 283, glow: '#f59e0b' }, // consulting
    { x: 90, y: 154, glow: '#06b6d4' }, // legal & org development
  ];
  const figures = [
    { x: 120, glow: '#14b8a6' },
    { x: 200, glow: '#89e14d' },
    { x: 280, glow: '#8b5cf6' },
    { x: 360, glow: '#f59e0b' },
    { x: 440, glow: '#06b6d4' },
  ];
  const stars = [
    [40, 40, 1.2], [95, 26, 0.9], [150, 52, 1.1], [210, 30, 0.8], [268, 44, 1.3],
    [330, 24, 0.9], [388, 48, 1.1], [452, 30, 0.8], [510, 52, 1.2], [530, 100, 0.9],
    [36, 110, 0.8], [70, 78, 1.0], [498, 78, 1.0], [300, 18, 0.8],
  ] as const;

  return (
    <svg
      viewBox="0 0 560 420"
      role="img"
      aria-label={label}
      className="h-auto w-full max-w-lg"
      fill="none"
    >
      <defs>
        <radialGradient id="j1838-core" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#89e14d" stopOpacity="0.9" />
          <stop offset="55%" stopColor="#89e14d" stopOpacity="0.25" />
          <stop offset="100%" stopColor="#89e14d" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="j1838-ambient" cx="50%" cy="45%" r="60%">
          <stop offset="0%" stopColor="#89e14d" stopOpacity="0.1" />
          <stop offset="100%" stopColor="#89e14d" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="j1838-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#00171f" />
          <stop offset="100%" stopColor="#012a30" />
        </linearGradient>
        <linearGradient id="j1838-skyline" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#012228" />
          <stop offset="100%" stopColor="#00171f" />
        </linearGradient>
      </defs>

      {/* Night sky + ambient brand glow + stars */}
      <rect width="560" height="420" fill="url(#j1838-sky)" />
      <rect width="560" height="420" fill="url(#j1838-ambient)" />
      {stars.map(([x, y, r]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r={r} fill="#e6edf3" opacity="0.35" />
      ))}

      {/* Mountain horizon with a prominent snow-capped peak */}
      <path
        d="M0 330 L70 285 L130 315 L210 262 L280 308 L360 258 L430 300 L500 272 L560 296 V420 H0 Z"
        fill="#012228"
      />
      <path d="M195 274 L210 262 L226 275 L218 271 L210 277 L202 271 Z" fill="#e6edf3" opacity="0.2" />
      <path
        d="M0 352 L90 312 L170 340 L260 300 L340 338 L430 306 L560 340 V420 H0 Z"
        fill="url(#j1838-skyline)"
      />

      {/* Stylized Persian-architecture skyline: pointed-arch towers + lattice tower */}
      <g stroke="#0f3d3e" strokeWidth="2.5">
        <path d="M56 420 V368 h26 v-14 h16 v14 h22 V420" />
        <path d="M69 380 q7 -12 14 0 M93 380 q7 -12 14 0" strokeWidth="1.8" />
        <path d="M330 420 V352 h22 v-16 h14 v16 h24 V420" />
        <path d="M341 366 q6 -11 12 0 M365 366 q6 -11 12 0" strokeWidth="1.8" />
        <path d="M470 420 V340 l14 -18 l14 18 V420" />
        <path d="M474 356 l20 20 M494 356 l-20 20 M474 386 l20 20 M494 386 l-20 20" strokeWidth="1.4" />
        <path d="M180 420 V378 h30 V420 M240 420 V362 h24 V420" strokeWidth="2" />
      </g>

      {/* Diverse professionals along the horizon, linked into the network */}
      <g>
        {figures.map((f) => (
          <g key={f.x}>
            <line x1={f.x} y1={384} x2="280" y2="190" stroke={f.glow} strokeOpacity="0.12" />
            <circle cx={f.x} cy={381} r="3" fill={f.glow} opacity="0.9" />
            <path d={`M${f.x - 5} 392 q5 -8 10 0`} stroke={f.glow} strokeWidth="2" opacity="0.9" />
          </g>
        ))}
      </g>

      {/* Interactive network layer — hidden once the 3D scene mounts over it */}
      <g className="transition-opacity duration-700" opacity={hideNetwork ? 0 : 1}>
        <ellipse cx="280" cy="190" rx="200" ry="115" stroke="#e6edf3" strokeOpacity="0.12" />
        {nodes.map((n) => (
          <line
            key={`${n.x}-${n.y}`}
            x1="280"
            y1="190"
            x2={n.x}
            y2={n.y}
            stroke={n.glow}
            strokeOpacity="0.45"
            strokeWidth="1.5"
            strokeDasharray="3 7"
          />
        ))}
        <circle cx="280" cy="190" r="86" fill="url(#j1838-core)" />
        <circle cx="280" cy="190" r="52" fill="#012a30" stroke="#89e14d" strokeWidth="2" />
        {/* Wireframe globe meridians */}
        <ellipse cx="280" cy="190" rx="52" ry="20" stroke="#89e14d" strokeOpacity="0.35" />
        <ellipse cx="280" cy="190" rx="20" ry="52" stroke="#89e14d" strokeOpacity="0.35" />
        <text x="280" y="186" textAnchor="middle" fill="#e6edf3" fontSize="17" fontWeight="700" fontFamily="inherit">
          JOB
        </text>
        <text x="280" y="207" textAnchor="middle" fill="#89e14d" fontSize="19" fontWeight="800" fontFamily="inherit">
          1838
        </text>
        {nodes.map((n) => (
          <g key={`node-${n.x}-${n.y}`}>
            <circle cx={n.x} cy={n.y} r="26" fill={n.glow} fillOpacity="0.14" />
            <circle cx={n.x} cy={n.y} r="15" fill="#012a30" stroke={n.glow} strokeWidth="2" />
            <circle cx={n.x} cy={n.y} r="5" fill={n.glow} />
          </g>
        ))}
      </g>
    </svg>
  );
}