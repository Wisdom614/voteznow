import styles from './empty-state.module.css';

/* Pure, server-safe coded SVG illustrations for VotezNow's empty/no-event experience.
 * Zero raster images; subtle GPU-composited motion via empty-state.module.css. */

export function EmptyStageArt({ compact = false }: { compact?: boolean }) {
  return (
    <div
      className={compact ? styles.stageArtCompact : styles.stageArtWrap}
      aria-hidden="true"
    >
      <svg viewBox="0 0 560 360" className={styles.stageArtSvg} fill="none">
        <defs>
          <linearGradient id="emptyBeam" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#f0b65c" stopOpacity="0.32" />
            <stop offset="70%" stopColor="#f0b65c" stopOpacity="0.08" />
            <stop offset="100%" stopColor="#faf8f4" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="emptyFloor" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#e8e1d4" stopOpacity="0" />
            <stop offset="50%" stopColor="#d8cfbe" stopOpacity="0.7" />
            <stop offset="100%" stopColor="#e8e1d4" stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* Fine architectural drafting lines */}
        <g stroke="#101827" strokeOpacity="0.06" strokeWidth="1">
          <line x1="60" y1="36" x2="500" y2="36" />
          <line x1="60" y1="296" x2="500" y2="296" />
          <line x1="90" y1="20" x2="90" y2="320" />
          <line x1="470" y1="20" x2="470" y2="320" />
          <line x1="280" y1="20" x2="280" y2="320" strokeDasharray="4 6" />
        </g>

        {/* Corner registration reticles */}
        <g stroke="#b89143" strokeOpacity="0.55" strokeWidth="1.2">
          <path d="M 84 36 L 96 36 M 90 30 L 90 42" />
          <path d="M 464 36 L 476 36 M 470 30 L 470 42" />
          <path d="M 84 296 L 96 296 M 90 290 L 90 302" />
          <path d="M 464 296 L 476 296 M 470 290 L 470 302" />
        </g>

        {/* Gently swaying hanging studio spotlight cone */}
        <g className={styles.stageBeamSway}>
          <polygon points="264,52 296,52 418,296 142,296" fill="url(#emptyBeam)" />
        </g>

        {/* Minimal hanging studio lamp */}
        <line x1="280" y1="0" x2="280" y2="38" stroke="#101827" strokeWidth="2" />
        <path d="M 254 54 C 254 39, 306 39, 306 54 Z" fill="#101827" />
        <ellipse cx="280" cy="54" rx="26" ry="5" fill="#f5c976" />

        {/* Floor shadow ellipse */}
        <ellipse cx="280" cy="296" rx="190" ry="12" fill="url(#emptyFloor)" />

        {/* Three-tier architectural awards podium */}
        <g stroke="#101827" strokeWidth="1.6" strokeLinejoin="round">
          {/* Left tier (#2) */}
          <rect x="148" y="242" width="84" height="54" rx="4" fill="#efeae0" />
          <line x1="148" y1="252" x2="232" y2="252" stroke="#101827" strokeOpacity="0.18" />

          {/* Right tier (#3) */}
          <rect x="328" y="256" width="84" height="40" rx="4" fill="#e6dfd1" />
          <line x1="328" y1="266" x2="412" y2="266" stroke="#101827" strokeOpacity="0.18" />

          {/* Center tier (#1) */}
          <rect x="232" y="214" width="96" height="82" rx="4" fill="#101827" />
          <rect x="242" y="224" width="76" height="62" rx="2" fill="none" stroke="#e8b85c" strokeOpacity="0.45" strokeWidth="1" />
          <circle cx="280" cy="255" r="14" fill="none" stroke="#e8b85c" strokeWidth="1.4" />
          <polygon points="280,246 283,253 290,253 284,257 286,264 280,260 274,264 276,257 270,253 277,253" fill="#e8b85c" stroke="none" />
        </g>

        {/* Minimal microphone stand resting on left tier */}
        <g stroke="#101827" strokeWidth="1.8" strokeLinecap="round">
          <line x1="190" y1="242" x2="190" y2="194" />
          <rect x="183" y="176" width="14" height="20" rx="7" fill="#faf8f4" />
          <line x1="183" y1="184" x2="197" y2="184" strokeOpacity="0.4" />
          <line x1="183" y1="189" x2="197" y2="189" strokeOpacity="0.4" />
        </g>

        {/* Floating verified ballot card */}
        <g className={styles.stageFloat}>
          <rect x="246" y="122" width="68" height="72" rx="10" fill="#ffffff" stroke="#101827" strokeWidth="1.6" />
          <circle cx="280" cy="148" r="13" fill="#e3f8f3" stroke="#0e8a73" strokeWidth="1.5" />
          <path d="M 274 148 L 278.5 152.5 L 287 143.5" stroke="#0e8a73" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          <line x1="260" y1="171" x2="300" y2="171" stroke="#101827" strokeOpacity="0.24" strokeWidth="2.5" strokeLinecap="round" />
          <line x1="266" y1="180" x2="294" y2="180" stroke="#101827" strokeOpacity="0.14" strokeWidth="2.5" strokeLinecap="round" />
        </g>

        {/* Small sealed ballot envelope on right tier */}
        <g transform="translate(350, 232) rotate(-5)">
          <rect x="0" y="0" width="42" height="26" rx="4" fill="#ffffff" stroke="#101827" strokeWidth="1.5" />
          <path d="M 2 3 L 21 15 L 40 3" stroke="#101827" strokeWidth="1.2" strokeLinejoin="round" />
          <circle cx="21" cy="14" r="4.5" fill="#20c9a6" stroke="#101827" strokeWidth="1.1" />
        </g>
      </svg>
    </div>
  );
}

export function SingleStageArt() {
  return (
    <div className={styles.miniArtBox} aria-hidden="true">
      <svg viewBox="0 0 420 190" className={styles.miniArtSvg} fill="none">
        {/* Outer browser shell */}
        <rect x="14" y="14" width="392" height="162" rx="14" fill="#ffffff" stroke="#d9d1c2" strokeWidth="1.5" />
        <rect x="14" y="14" width="392" height="28" rx="14" fill="#f4efe6" />
        <rect x="14" y="30" width="392" height="12" fill="#f4efe6" />
        <line x1="14" y1="42" x2="406" y2="42" stroke="#e4ddd0" strokeWidth="1" />
        <circle cx="32" cy="28" r="3.5" fill="#d3cab9" />
        <circle cx="44" cy="28" r="3.5" fill="#d3cab9" />
        <circle cx="56" cy="28" r="3.5" fill="#d3cab9" />
        <rect x="128" y="21" width="164" height="14" rx="7" fill="#ffffff" stroke="#e2dbce" strokeWidth="1" />

        {/* Branded event hero banner inside browser */}
        <rect x="28" y="54" width="364" height="58" rx="9" fill="#101827" />
        <circle cx="58" cy="83" r="14" fill="#20c9a6" />
        <rect x="84" y="72" width="120" height="8" rx="4" fill="#ffffff" fillOpacity="0.92" />
        <rect x="84" y="86" width="84" height="6" rx="3" fill="#ffffff" fillOpacity="0.4" />
        <rect x="308" y="72" width="66" height="22" rx="6" fill="#f0b65c" />

        {/* Three branded nominee cards */}
        {[
          { x: 28, c: '#20c9a6', b: '#e3f8f3' },
          { x: 154, c: '#f0b65c', b: '#fdf4e2' },
          { x: 280, c: '#d97a54', b: '#fcebe4' },
        ].map((card, i) => (
          <g key={i}>
            <rect x={card.x} y="122" width="112" height="42" rx="8" fill={card.b} stroke="#e6dfd2" strokeWidth="1" />
            <circle cx={card.x + 22} cy="143" r="11" fill={card.c} />
            <rect x={card.x + 40} y="135" width="54" height="6" rx="3" fill="#101827" fillOpacity="0.82" />
            <rect x={card.x + 40} y="146" width="36" height="5" rx="2.5" fill="#101827" fillOpacity="0.28" />
          </g>
        ))}
      </svg>
    </div>
  );
}

export function TicketShareArt() {
  return (
    <div className={styles.ticketTiltWrap} aria-hidden="true">
      <svg viewBox="0 0 360 175" className={styles.ticketSvg} fill="none">
        {/* Soft elevation shadow */}
        <rect x="26" y="28" width="312" height="122" rx="16" fill="#101827" fillOpacity="0.09" />

        {/* Perforated ticket stub silhouette */}
        <path
          d="M 22 36 A 14 14 0 0 1 36 22 L 244 22 A 10 10 0 0 0 264 22 L 324 22 A 14 14 0 0 1 338 36 L 338 130 A 14 14 0 0 1 324 144 L 264 144 A 10 10 0 0 0 244 144 L 36 144 A 14 14 0 0 1 22 130 Z"
          fill="#ffffff"
          stroke="#101827"
          strokeWidth="1.6"
        />

        {/* Dashed tear line */}
        <line x1="254" y1="36" x2="254" y2="130" stroke="#101827" strokeOpacity="0.28" strokeWidth="1.6" strokeDasharray="5 5" />

        {/* Left side — nominee card preview */}
        <circle cx="72" cy="83" r="28" fill="#101827" />
        <circle cx="72" cy="76" r="9" fill="#f0b65c" />
        <path d="M 55 101 C 57 90, 87 90, 89 101" fill="#20c9a6" />

        <rect x="114" y="58" width="110" height="10" rx="5" fill="#101827" />
        <rect x="114" y="76" width="76" height="7" rx="3.5" fill="#101827" fillOpacity="0.28" />
        <rect x="114" y="96" width="96" height="24" rx="7" fill="#20c9a6" />
        <rect x="132" y="105" width="60" height="6" rx="3" fill="#101827" fillOpacity="0.72" />

        {/* Right stub — QR-like minimal code + verified seal */}
        <g transform="translate(274, 48)">
          <rect x="0" y="0" width="44" height="44" rx="6" fill="#f6f2ea" stroke="#101827" strokeOpacity="0.16" />
          <rect x="7" y="7" width="11" height="11" rx="2" fill="#101827" />
          <rect x="26" y="7" width="11" height="11" rx="2" fill="#101827" />
          <rect x="7" y="26" width="11" height="11" rx="2" fill="#101827" />
          <rect x="26" y="26" width="5" height="5" fill="#101827" />
          <rect x="33" y="33" width="4" height="4" fill="#0e8a73" />
          <circle cx="22" cy="64" r="11" fill="#e3f8f3" stroke="#0e8a73" strokeWidth="1.5" />
          <path d="M 17 64 L 20.5 67.5 L 27.5 60.5" stroke="#0e8a73" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      </svg>
    </div>
  );
}
