import type { EventTemplateKey } from '@/types/domain';
import styles from './empty-state.module.css';

/* Pure, server-safe coded SVG illustrations for VotezNow's empty/no-event experience.
 * Zero raster images, zero generic corporate vectors, zero React fragments inside <svg>.
 * Uses crisp architectural drafting geometry, warm duotone inks, and subtle GPU-only motion. */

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
          <rect x="148" y="242" width="84" height="54" rx="4" fill="#efeae0" />
          <line x1="148" y1="252" x2="232" y2="252" stroke="#101827" strokeOpacity="0.18" />

          <rect x="328" y="256" width="84" height="40" rx="4" fill="#e6dfd1" />
          <line x1="328" y1="266" x2="412" y2="266" stroke="#101827" strokeOpacity="0.18" />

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

const PORTRAIT_PALETTES: Record<
  EventTemplateKey,
  { bg: string; surface: string; accent: string; line: string; skin: string; garment: string }
> = {
  royal: {
    bg: '#2c0c20',
    surface: '#4d1534',
    accent: '#e0b366',
    line: '#f5dfb2',
    skin: '#9d6b53',
    garment: '#6e1e48',
  },
  spotlight: {
    bg: '#0c081a',
    surface: '#2a1550',
    accent: '#f472b6',
    line: '#c4b5fd',
    skin: '#8b5e47',
    garment: '#1f113d',
  },
  champion: {
    bg: '#071f14',
    surface: '#11452d',
    accent: '#facc15',
    line: '#86efac',
    skin: '#7c4e38',
    garment: '#0c3522',
  },
  campus: {
    bg: '#173896',
    surface: '#2552d4',
    accent: '#fbbf24',
    line: '#dbeafe',
    skin: '#99654a',
    garment: '#0f2568',
  },
  prestige: {
    bg: '#0e1116',
    surface: '#1c1914',
    accent: '#d4af5f',
    line: '#e8dec5',
    skin: '#8d5d44',
    garment: '#161411',
  },
  traditional: {
    bg: '#1b0b06',
    surface: '#5b140d',
    accent: '#f4b942',
    line: '#fce7b2',
    skin: '#8a5942',
    garment: '#7b1910',
  },
  church: {
    bg: '#262018',
    surface: '#464d40',
    accent: '#d6b66f',
    line: '#f3ead7',
    skin: '#94644b',
    garment: '#363b31',
  },
};

/* Stylized editorial portrait vignette tailored to each of the 7 event themes.
 * Replaces raw 2-letter initials inside the Hero Theme Showcase card. */
export function EditorialPortraitArt({ template }: { template: EventTemplateKey }) {
  const p = PORTRAIT_PALETTES[template];

  return (
    <svg
      viewBox="0 0 180 190"
      preserveAspectRatio="xMidYMid slice"
      className={styles.portraitSvg}
      aria-hidden="true"
    >
      <rect width="180" height="190" fill={p.bg} />

      {/* Subtle architectural drafting frame */}
      <rect
        x="12"
        y="12"
        width="156"
        height="166"
        fill="none"
        stroke={p.line}
        strokeOpacity="0.16"
        strokeWidth="1"
      />
      <line x1="90" y1="12" x2="90" y2="178" stroke={p.line} strokeOpacity="0.08" strokeDasharray="3 5" />

      {/* Theme-specific backdrop geometry */}
      {template === 'royal' && (
        <g>
          <path
            d="M 38 178 L 38 78 A 52 52 0 0 1 142 78 L 142 178 Z"
            fill={p.surface}
            stroke={p.accent}
            strokeOpacity="0.5"
            strokeWidth="1.2"
          />
          <path
            d="M 74 44 L 80 33 L 90 40 L 100 33 L 106 44 Z"
            fill="none"
            stroke={p.accent}
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          <circle cx="90" cy="40" r="2" fill={p.accent} />
        </g>
      )}

      {template === 'spotlight' && (
        <g>
          <polygon points="62,0 118,0 162,190 18,190" fill={p.surface} fillOpacity="0.72" />
          <line x1="142" y1="190" x2="142" y2="96" stroke={p.accent} strokeOpacity="0.7" strokeWidth="1.6" />
          <rect x="136" y="80" width="12" height="18" rx="6" fill={p.accent} fillOpacity="0.85" />
          <circle cx="90" cy="84" r="52" fill="none" stroke={p.line} strokeOpacity="0.22" strokeWidth="1" strokeDasharray="4 4" />
        </g>
      )}

      {template === 'champion' && (
        <g>
          <polygon points="0,148 180,68 180,190 0,190" fill={p.surface} />
          <line x1="14" y1="138" x2="166" y2="70" stroke={p.accent} strokeWidth="2.4" strokeOpacity="0.85" />
          <path d="M 32 48 L 46 60 L 32 72" stroke={p.accent} strokeOpacity="0.65" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M 148 48 L 134 60 L 148 72" stroke={p.accent} strokeOpacity="0.65" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      )}

      {template === 'campus' && (
        <g>
          <rect x="24" y="28" width="132" height="134" fill={p.surface} stroke={p.accent} strokeWidth="1.5" />
          <g fill={p.accent} fillOpacity="0.55">
            <circle cx="38" cy="42" r="2.2" />
            <circle cx="50" cy="42" r="2.2" />
            <circle cx="62" cy="42" r="2.2" />
            <circle cx="38" cy="54" r="2.2" />
            <circle cx="50" cy="54" r="2.2" />
            <circle cx="142" cy="146" r="2.2" />
            <circle cx="130" cy="146" r="2.2" />
            <circle cx="142" cy="134" r="2.2" />
          </g>
          <path d="M 136 30 L 154 48 L 136 48 Z" fill={p.accent} />
        </g>
      )}

      {template === 'prestige' && (
        <g>
          <circle cx="90" cy="96" r="56" fill={p.surface} stroke={p.accent} strokeOpacity="0.55" strokeWidth="1.2" />
          <circle cx="90" cy="96" r="64" fill="none" stroke={p.line} strokeOpacity="0.2" strokeWidth="1" strokeDasharray="2 6" />
          <path d="M 90 22 L 90 36 M 90 156 L 90 170 M 18 96 L 32 96 M 148 96 L 162 96" stroke={p.accent} strokeWidth="1.2" strokeOpacity="0.7" />
        </g>
      )}

      {template === 'traditional' && (
        <g>
          <rect x="26" y="26" width="128" height="138" fill={p.surface} stroke={p.accent} strokeOpacity="0.65" strokeWidth="1.4" />
          <polygon points="90,34 146,95 90,156 34,95" fill="none" stroke={p.accent} strokeOpacity="0.6" strokeWidth="1.5" />
          <polygon points="90,46 134,95 90,144 46,95" fill="none" stroke={p.line} strokeOpacity="0.25" strokeWidth="1" />
          <path d="M 26 26 L 44 26 L 26 44 Z" fill={p.accent} fillOpacity="0.85" />
          <path d="M 154 26 L 136 26 L 154 44 Z" fill={p.accent} fillOpacity="0.85" />
        </g>
      )}

      {template === 'church' && (
        <g>
          <path
            d="M 42 178 L 42 96 Q 42 48 90 26 Q 138 48 138 96 L 138 178 Z"
            fill={p.surface}
            stroke={p.accent}
            strokeOpacity="0.62"
            strokeWidth="1.3"
          />
          <line x1="90" y1="36" x2="90" y2="58" stroke={p.accent} strokeWidth="1.6" />
          <line x1="81" y1="45" x2="99" y2="45" stroke={p.accent} strokeWidth="1.6" />
          <line x1="90" y1="26" x2="46" y2="122" stroke={p.line} strokeOpacity="0.12" strokeWidth="1" />
          <line x1="90" y1="26" x2="134" y2="122" stroke={p.line} strokeOpacity="0.12" strokeWidth="1" />
        </g>
      )}

      {/* Editorial stylized bust silhouette */}
      <g>
        <path
          d="M 42 190 C 44 150, 62 132, 90 132 C 118 132, 136 150, 138 190 Z"
          fill={p.garment}
          stroke={p.accent}
          strokeOpacity="0.55"
          strokeWidth="1.4"
        />
        {/* Collar / neckline editorial accent */}
        <path
          d="M 74 134 L 90 156 L 106 134"
          fill="none"
          stroke={p.accent}
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        {/* Neck */}
        <rect x="81" y="114" width="18" height="24" rx="8" fill={p.skin} />
        {/* Hair / crown halo silhouette */}
        <ellipse cx="90" cy="86" rx="25" ry="28" fill="#181214" />
        {/* Head */}
        <ellipse cx="90" cy="94" rx="20" ry="24" fill={p.skin} />
        {/* Subtle rim light stroke */}
        <path
          d="M 106 78 C 111 87, 111 101, 104 111"
          fill="none"
          stroke={p.accent}
          strokeOpacity="0.6"
          strokeWidth="1.4"
          strokeLinecap="round"
        />
      </g>

      {/* Corner registration ticks */}
      <g stroke={p.accent} strokeOpacity="0.7" strokeWidth="1.2">
        <path d="M 8 20 L 8 8 L 20 8" />
        <path d="M 160 8 L 172 8 L 172 20" />
      </g>
    </svg>
  );
}

/* Campaign Poster + WhatsApp Share Preview editorial illustration (replaces TicketShareArt). */
export function PromoKitShowcaseArt() {
  return (
    <div className={styles.artStage} aria-hidden="true">
      <svg viewBox="0 0 460 220" className={styles.artSvg} fill="none">
        {/* Drafting crosshairs */}
        <g stroke="#101827" strokeOpacity="0.08" strokeWidth="1">
          <line x1="16" y1="24" x2="444" y2="24" />
          <line x1="16" y1="196" x2="444" y2="196" />
          <line x1="230" y1="12" x2="230" y2="208" strokeDasharray="3 5" />
        </g>

        {/* Left — Campaign Poster print card */}
        <g transform="translate(36, 18) rotate(-3)">
          <rect x="6" y="8" width="154" height="182" rx="8" fill="#101827" fillOpacity="0.1" />
          <rect x="0" y="0" width="154" height="182" rx="8" fill="#101827" stroke="#101827" strokeWidth="1.5" />
          <rect x="10" y="10" width="134" height="162" rx="3" fill="none" stroke="#e5b963" strokeOpacity="0.35" strokeWidth="1" />

          {/* Header */}
          <text x="18" y="34" fill="#faf8f4" fontSize="22" fontWeight="800" fontFamily="sans-serif" letterSpacing="-0.5">
            VOTE
          </text>
          <rect x="104" y="20" width="32" height="16" rx="2" fill="#e5b963" />
          <text x="120" y="31.5" textAnchor="middle" fill="#101827" fontSize="8.5" fontWeight="800" fontFamily="monospace">
            No. 04
          </text>

          {/* Stylized portrait inset */}
          <rect x="18" y="46" width="118" height="82" rx="4" fill="#3b162d" stroke="#e5b963" strokeOpacity="0.55" strokeWidth="1" />
          <path d="M 46 128 C 48 104, 60 96, 77 96 C 94 96, 106 104, 108 128 Z" fill="#6e1e48" />
          <circle cx="77" cy="76" r="14" fill="#9d6b53" />
          <ellipse cx="77" cy="70" rx="15" ry="12" fill="#1b1116" />
          <ellipse cx="77" cy="76" rx="12" ry="13" fill="#9d6b53" />

          {/* Name & QR footer */}
          <rect x="18" y="138" width="74" height="7" rx="2" fill="#faf8f4" fillOpacity="0.92" />
          <rect x="18" y="150" width="52" height="5" rx="2" fill="#e5b963" fillOpacity="0.8" />
          <g transform="translate(108, 136)">
            <rect width="28" height="28" rx="3" fill="#faf8f4" />
            <rect x="4" y="4" width="8" height="8" fill="#101827" />
            <rect x="16" y="4" width="8" height="8" fill="#101827" />
            <rect x="4" y="16" width="8" height="8" fill="#101827" />
            <rect x="17" y="17" width="4" height="4" fill="#0e8a73" />
          </g>
        </g>

        {/* Connector hairline between poster and WhatsApp card */}
        <path d="M 196 106 L 228 106" stroke="#0e8a73" strokeWidth="1.5" strokeDasharray="3 3" />
        <polygon points="228,102 236,106 228,110" fill="#0e8a73" />

        {/* Right — WhatsApp Rich Share Card */}
        <g transform="translate(238, 42) rotate(1.5)">
          <rect x="4" y="6" width="188" height="136" rx="10" fill="#101827" fillOpacity="0.08" />
          <rect x="0" y="0" width="188" height="136" rx="10" fill="#ffffff" stroke="#101827" strokeWidth="1.5" />

          {/* Link preview band */}
          <rect x="0" y="0" width="188" height="54" rx="9" fill="#0e8a73" />
          <rect x="0" y="40" width="188" height="14" fill="#0e8a73" />
          <text x="14" y="25" fill="#ffffff" fontSize="11" fontWeight="700" fontFamily="monospace">
            voteznow.cm/no-04
          </text>
          <text x="14" y="42" fill="#d1fae5" fontSize="10" fontWeight="600" fontFamily="sans-serif">
            Amara Ngono · Miss Douala
          </text>

          {/* Verified badge bar */}
          <rect x="14" y="66" width="108" height="8" rx="2" fill="#101827" fillOpacity="0.88" />
          <rect x="14" y="80" width="76" height="6" rx="2" fill="#101827" fillOpacity="0.28" />

          {/* One-tap vote action bar */}
          <rect x="14" y="98" width="160" height="24" rx="5" fill="#101827" />
          <text x="94" y="114" textAnchor="middle" fill="#6ee7d2" fontSize="10" fontWeight="700" fontFamily="monospace" letterSpacing="0.8">
            1-TAP VOTE · FCFA
          </text>

          {/* Corner verification seal overlapping top-right */}
          <g transform="translate(154, -12)">
            <rect width="38" height="38" rx="6" fill="#ffffff" stroke="#101827" strokeWidth="1.5" />
            <rect x="4" y="4" width="30" height="30" rx="3" fill="#e3f8f3" />
            <path d="M 12 19 L 17 24 L 27 14" stroke="#0e8a73" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
          </g>
        </g>

        {/* Registration crop marks */}
        <g stroke="#b89143" strokeOpacity="0.7" strokeWidth="1.2">
          <path d="M 16 32 L 16 16 L 32 16" />
          <path d="M 428 204 L 444 204 L 444 188" />
        </g>
      </svg>
    </div>
  );
}

/* Organiser Studio 3-node editorial schematic: Self-Apply -> Approve -> Direct Payout. */
export function StudioWorkflowArt() {
  return (
    <div className={styles.artStageWarm} aria-hidden="true">
      <svg viewBox="0 0 460 220" className={styles.artSvg} fill="none">
        {/* Horizontal axis schematic lines */}
        <g stroke="#101827" strokeOpacity="0.1" strokeWidth="1">
          <line x1="20" y1="110" x2="440" y2="110" strokeDasharray="4 4" />
          <line x1="20" y1="30" x2="440" y2="30" />
          <line x1="20" y1="190" x2="440" y2="190" />
        </g>

        {/* Node 01: Self-Application */}
        <g transform="translate(24, 52)">
          <rect x="0" y="0" width="118" height="116" rx="8" fill="#ffffff" stroke="#101827" strokeWidth="1.5" />
          <rect x="0" y="0" width="118" height="24" rx="7" fill="#f3efe6" />
          <rect x="0" y="16" width="118" height="8" fill="#f3efe6" />
          <text x="10" y="16" fill="#0e8a73" fontSize="9.5" fontWeight="700" fontFamily="monospace">
            01 · APPLY
          </text>
          <circle cx="28" cy="48" r="13" fill="#101827" />
          <circle cx="28" cy="44" r="5" fill="#e5b963" />
          <path d="M 19 56 C 21 50, 35 50, 37 56" fill="#34d399" />
          <rect x="48" y="41" width="54" height="6" rx="2" fill="#101827" fillOpacity="0.86" />
          <rect x="48" y="52" width="38" height="5" rx="2" fill="#101827" fillOpacity="0.28" />
          <line x1="12" y1="74" x2="106" y2="74" stroke="#e6dfd2" strokeWidth="1" />
          <rect x="12" y="84" width="94" height="20" rx="4" fill="#faf8f4" stroke="#d9d1c2" strokeWidth="1" />
          <text x="59" y="97.5" textAnchor="middle" fill="#101827" fontSize="8.5" fontWeight="700" fontFamily="monospace">
            NO. 04 · BIO
          </text>
        </g>

        {/* Connector 1 -> 2 */}
        <line x1="142" y1="110" x2="164" y2="110" stroke="#0e8a73" strokeWidth="1.8" />
        <polygon points="164,106 171,110 164,114" fill="#0e8a73" />

        {/* Node 02: WhatsApp Review & Approve */}
        <g transform="translate(172, 42)">
          <rect x="0" y="0" width="116" height="136" rx="8" fill="#101827" stroke="#101827" strokeWidth="1.5" />
          <text x="12" y="22" fill="#6ee7d2" fontSize="9.5" fontWeight="700" fontFamily="monospace">
            02 · REVIEW
          </text>
          <rect x="12" y="34" width="92" height="34" rx="5" fill="#1a263d" stroke="#2c3d5e" strokeWidth="1" />
          <rect x="20" y="44" width="58" height="5" rx="2" fill="#cbd5e1" fillOpacity="0.85" />
          <rect x="20" y="54" width="42" height="4" rx="2" fill="#64748b" />
          {/* Approve action */}
          <rect x="12" y="80" width="92" height="24" rx="4" fill="#0e8a73" />
          <text x="58" y="95.5" textAnchor="middle" fill="#ffffff" fontSize="9" fontWeight="700" fontFamily="monospace">
            APPROVED
          </text>
          <text x="58" y="121" textAnchor="middle" fill="#e5b963" fontSize="8.5" fontWeight="700" fontFamily="monospace">
            LINK READY
          </text>
        </g>

        {/* Connector 2 -> 3 */}
        <line x1="288" y1="110" x2="310" y2="110" stroke="#0e8a73" strokeWidth="1.8" />
        <polygon points="310,106 317,110 310,114" fill="#0e8a73" />

        {/* Node 03: FCFA Ledger & Payout */}
        <g transform="translate(318, 52)">
          <rect x="0" y="0" width="118" height="116" rx="8" fill="#ffffff" stroke="#101827" strokeWidth="1.5" />
          <rect x="0" y="0" width="118" height="24" rx="7" fill="#f3efe6" />
          <rect x="0" y="16" width="118" height="8" fill="#f3efe6" />
          <text x="10" y="16" fill="#0e8a73" fontSize="9.5" fontWeight="700" fontFamily="monospace">
            03 · PAYOUT
          </text>
          <text x="12" y="48" fill="#101827" fontSize="14" fontWeight="800" fontFamily="monospace">
            FCFA
          </text>
          {/* Mini carrier split bars */}
          <rect x="12" y="60" width="94" height="7" rx="2" fill="#f3efe6" />
          <rect x="12" y="60" width="60" height="7" rx="2" fill="#eab308" />
          <rect x="12" y="73" width="94" height="7" rx="2" fill="#f3efe6" />
          <rect x="12" y="73" width="38" height="7" rx="2" fill="#f97316" />
          {/* Verified strip */}
          <rect x="12" y="88" width="94" height="18" rx="4" fill="#e3f8f3" />
          <path d="M 20 97 L 23.5 100.5 L 29 94" stroke="#0e8a73" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          <text x="35" y="100" fill="#0e8a73" fontSize="8" fontWeight="800" fontFamily="monospace">
            MTN / OM
          </text>
        </g>
      </svg>
    </div>
  );
}

/* Subtle wide architectural line illustration for the dark centerpiece band header. */
export function LaunchArcArt() {
  return (
    <div className={styles.launchArcWrap} aria-hidden="true">
      <svg viewBox="0 0 360 120" className={styles.launchArcSvg} fill="none">
        {/* Baseline & drafting arc */}
        <line x1="12" y1="100" x2="348" y2="100" stroke="#e5b963" strokeOpacity="0.32" strokeWidth="1" />
        <path d="M 28 100 Q 180 -6 332 100" stroke="#34d399" strokeOpacity="0.45" strokeWidth="1.2" strokeDasharray="4 4" />
        <path d="M 64 100 Q 180 28 296 100" stroke="#e5b963" strokeOpacity="0.3" strokeWidth="1" />

        {/* Stage milestone markers along the arc */}
        <g>
          <rect x="52" y="82" width="16" height="18" fill="none" stroke="#e5b963" strokeOpacity="0.7" strokeWidth="1.2" />
          <circle cx="60" cy="70" r="4" fill="#e5b963" />

          <rect x="170" y="64" width="20" height="36" fill="none" stroke="#34d399" strokeOpacity="0.85" strokeWidth="1.3" />
          <circle cx="180" cy="46" r="5" fill="#34d399" />
          <line x1="180" y1="12" x2="180" y2="38" stroke="#34d399" strokeOpacity="0.38" strokeDasharray="2 3" />

          <rect x="292" y="76" width="16" height="24" fill="none" stroke="#e5b963" strokeOpacity="0.7" strokeWidth="1.2" />
          <polygon points="300,56 302.5,62 309,62 303.5,66 305.5,72 300,68.5 294.5,72 296.5,66 291,62 297.5,62" fill="#e5b963" />
        </g>

        {/* Registration reticles */}
        <g stroke="#e5b963" strokeOpacity="0.45" strokeWidth="1">
          <path d="M 12 94 L 12 106 M 6 100 L 18 100" />
          <path d="M 348 94 L 348 106 M 342 100 L 354 100" />
        </g>
      </svg>
    </div>
  );
}
