import type { EventTemplateKey } from '@/types/domain';

/* Pure, server-safe coded animated SVG artwork, kinetic tickers & dividers
 * for VotezNow's 5 event templates (zero raster images). */

const ROYAL_RAYS = Array.from({ length: 24 }, (_, i) => i * 15);
const EQ_BARS = [
  { x: 0, h: 42, dur: '0.95s', delay: '-0.1s' },
  { x: 20, h: 78, dur: '1.15s', delay: '-0.6s' },
  { x: 40, h: 54, dur: '0.82s', delay: '-0.3s' },
  { x: 60, h: 96, dur: '1.28s', delay: '-0.9s' },
  { x: 80, h: 64, dur: '0.9s', delay: '-0.45s' },
  { x: 100, h: 112, dur: '1.08s', delay: '-0.2s' },
  { x: 120, h: 70, dur: '0.76s', delay: '-0.75s' },
  { x: 140, h: 88, dur: '1.22s', delay: '-0.5s' },
  { x: 160, h: 52, dur: '0.88s', delay: '-0.15s' },
  { x: 180, h: 102, dur: '1.12s', delay: '-0.8s' },
  { x: 200, h: 66, dur: '0.98s', delay: '-0.35s' },
  { x: 220, h: 84, dur: '1.05s', delay: '-0.65s' },
  { x: 240, h: 48, dur: '0.84s', delay: '-0.25s' },
  { x: 260, h: 92, dur: '1.18s', delay: '-0.55s' },
  { x: 280, h: 58, dur: '0.92s', delay: '-0.4s' },
  { x: 300, h: 38, dur: '1.1s', delay: '-0.7s' },
];
const PRESTIGE_TICKS = Array.from({ length: 60 }, (_, i) => i * 6);
const VINYL_GROOVES = [54, 70, 86, 102, 118, 134, 150, 166];
const TRAD_RAYS = Array.from({ length: 16 }, (_, i) => i * 22.5);
const TRAD_BORDER_DIAMONDS = Array.from({ length: 20 }, (_, i) => i * 60 + 30);
const TRAD_EMBERS = [
  { x: 140, y: 580, r: 2.6, d: '0s', dur: '7s' },
  { x: 310, y: 600, r: 2.1, d: '-2.2s', dur: '8.2s' },
  { x: 490, y: 560, r: 2.8, d: '-4.1s', dur: '6.8s' },
  { x: 670, y: 590, r: 2.0, d: '-1.5s', dur: '9s' },
  { x: 840, y: 575, r: 2.5, d: '-3.3s', dur: '7.4s' },
  { x: 1030, y: 605, r: 2.2, d: '-5.0s', dur: '8.6s' },
];
const CHURCH_PETALS = Array.from({ length: 12 }, (_, i) => i * 30);
const CHURCH_GLASS_COLORS = ['#3b82f6', '#e0b44c', '#e11d48', '#10b981'];
const CHURCH_MOTES = [
  { x: 220, y: 520, r: 2.8, d: '0s', dur: '8.5s' },
  { x: 410, y: 470, r: 2.2, d: '-2.8s', dur: '9.6s' },
  { x: 560, y: 550, r: 3.0, d: '-1.2s', dur: '7.8s' },
  { x: 740, y: 490, r: 2.0, d: '-4.4s', dur: '10.2s' },
  { x: 910, y: 540, r: 2.5, d: '-3.1s', dur: '8.9s' },
  { x: 1080, y: 480, r: 2.2, d: '-5.6s', dur: '9.4s' },
];

export function ThemeHeroArt({
  template,
  compact = false,
}: {
  template: EventTemplateKey;
  compact?: boolean;
}) {
  const cls = `tpl-art-layer tpl-art-${template}${compact ? ' tpl-art-compact' : ''}`;

  if (template === 'royal') {
    return (
      <div className={cls} aria-hidden="true">
        <svg viewBox="0 0 1200 640" preserveAspectRatio="xMidYMid slice" className="tpl-art-svg">
          <defs>
            <radialGradient id="royalHalo" cx="72%" cy="48%" r="48%">
              <stop offset="0%" stopColor="#f7d996" stopOpacity="0.28" />
              <stop offset="55%" stopColor="#d49b4a" stopOpacity="0.08" />
              <stop offset="100%" stopColor="#2c0c20" stopOpacity="0" />
            </radialGradient>
            <linearGradient id="royalGold" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#fce7b2" stopOpacity="0.85" />
              <stop offset="50%" stopColor="#cfa052" stopOpacity="0.55" />
              <stop offset="100%" stopColor="#f4d48c" stopOpacity="0.85" />
            </linearGradient>
          </defs>

          <rect width="1200" height="640" fill="url(#royalHalo)" />

          {/* Rotating 24-ray celestial sunburst */}
          <g transform="translate(880, 310)">
            <g className="art-royal-spin">
              {ROYAL_RAYS.map((deg) => (
                <line
                  key={deg}
                  x1="0"
                  y1="-140"
                  x2="0"
                  y2={deg % 30 === 0 ? '-360' : '-285'}
                  stroke="url(#royalGold)"
                  strokeWidth={deg % 30 === 0 ? '1.3' : '0.7'}
                  strokeOpacity={deg % 30 === 0 ? '0.42' : '0.22'}
                  transform={`rotate(${deg})`}
                />
              ))}
              <circle cx="0" cy="0" r="165" fill="none" stroke="url(#royalGold)" strokeWidth="0.9" strokeOpacity="0.35" strokeDasharray="4 6" />
              <circle cx="0" cy="0" r="225" fill="none" stroke="url(#royalGold)" strokeWidth="0.7" strokeOpacity="0.22" />
            </g>
          </g>

          {/* Double-hairline arched cathedral frame */}
          <path
            d="M 650 640 L 650 250 A 230 230 0 0 1 1110 250 L 1110 640"
            fill="none"
            stroke="url(#royalGold)"
            strokeWidth="1.2"
            strokeOpacity="0.34"
          />
          <path
            d="M 672 640 L 672 256 A 208 208 0 0 1 1088 256 L 1088 640"
            fill="none"
            stroke="url(#royalGold)"
            strokeWidth="0.7"
            strokeOpacity="0.22"
          />

          {/* Symmetrical editorial laurel arcs */}
          <g className="art-royal-draw" fill="none" stroke="#f7d996" strokeOpacity="0.36" strokeWidth="1.1">
            <path d="M 880 560 C 780 530, 720 430, 740 310" />
            <path d="M 880 560 C 980 530, 1040 430, 1020 310" />
            <path d="M 744 450 C 722 444, 718 424, 734 416 C 742 430, 746 438, 744 450 Z" fill="#f7d996" fillOpacity="0.14" />
            <path d="M 736 392 C 714 384, 712 364, 728 358 C 736 372, 739 381, 736 392 Z" fill="#f7d996" fillOpacity="0.14" />
            <path d="M 1016 450 C 1038 444, 1042 424, 1026 416 C 1018 430, 1014 438, 1016 450 Z" fill="#f7d996" fillOpacity="0.14" />
            <path d="M 1024 392 C 1046 384, 1048 364, 1032 358 C 1024 372, 1021 381, 1024 392 Z" fill="#f7d996" fillOpacity="0.14" />
          </g>

          {/* Architectural corner ornament left */}
          <path d="M 38 118 L 38 38 L 118 38" fill="none" stroke="url(#royalGold)" strokeWidth="1" strokeOpacity="0.35" />
          <path d="M 48 92 L 48 48 L 92 48" fill="none" stroke="url(#royalGold)" strokeWidth="0.6" strokeOpacity="0.22" />

          {/* Drifting diamond starlight glints */}
          {[
            { x: 180, y: 120, s: 10, d: '0s' },
            { x: 540, y: 95, s: 7, d: '-1.2s' },
            { x: 640, y: 500, s: 9, d: '-2.4s' },
            { x: 1090, y: 125, s: 11, d: '-0.8s' },
            { x: 760, y: 170, s: 6, d: '-1.8s' },
            { x: 390, y: 540, s: 8, d: '-3s' },
          ].map((g, idx) => (
            <path
              key={idx}
              className="art-royal-glint"
              style={{ animationDelay: g.d, transformOrigin: `${g.x}px ${g.y}px` }}
              d={`M ${g.x} ${g.y - g.s} L ${g.x + g.s * 0.3} ${g.y - g.s * 0.3} L ${g.x + g.s} ${g.y} L ${g.x + g.s * 0.3} ${g.y + g.s * 0.3} L ${g.x} ${g.y + g.s} L ${g.x - g.s * 0.3} ${g.y + g.s * 0.3} L ${g.x - g.s} ${g.y} L ${g.x - g.s * 0.3} ${g.y - g.s * 0.3} Z`}
              fill="#fce7b2"
              fillOpacity="0.7"
            />
          ))}
        </svg>
      </div>
    );
  }

  if (template === 'spotlight') {
    return (
      <div className={cls} aria-hidden="true">
        <svg viewBox="0 0 1200 640" preserveAspectRatio="xMidYMid slice" className="tpl-art-svg">
          <defs>
            <linearGradient id="spotBeamViolet" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#a78bfa" stopOpacity="0.46" />
              <stop offset="100%" stopColor="#4c1d95" stopOpacity="0" />
            </linearGradient>
            <linearGradient id="spotBeamPink" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#f472b6" stopOpacity="0.4" />
              <stop offset="100%" stopColor="#be185d" stopOpacity="0" />
            </linearGradient>
            <linearGradient id="spotBeamCyan" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.28" />
              <stop offset="100%" stopColor="#090614" stopOpacity="0" />
            </linearGradient>
            <linearGradient id="eqGrad" x1="0%" y1="100%" x2="0%" y2="0%">
              <stop offset="0%" stopColor="#7c3aed" stopOpacity="0.15" />
              <stop offset="55%" stopColor="#a855f7" stopOpacity="0.6" />
              <stop offset="100%" stopColor="#f472b6" stopOpacity="0.88" />
            </linearGradient>
          </defs>

          {/* Subtle stage floor perspective grid */}
          <g stroke="#a78bfa" strokeOpacity="0.11" strokeWidth="1">
            {[500, 535, 575, 620].map((y) => (
              <line key={y} x1="0" y1={y} x2="1200" y2={y} />
            ))}
            {[-200, 0, 200, 400, 600, 800, 1000, 1200, 1400].map((x) => (
              <line key={x} x1={600 + (x - 600) * 0.45} y1="490" x2={x} y2="640" />
            ))}
          </g>

          {/* Sweeping concert truss light cones */}
          <g className="art-spot-beam-a">
            <polygon points="210,-10 245,-10 580,650 110,650" fill="url(#spotBeamViolet)" />
          </g>
          <g className="art-spot-beam-b">
            <polygon points="940,-10 975,-10 1140,650 610,650" fill="url(#spotBeamPink)" />
          </g>
          <g className="art-spot-beam-c">
            <polygon points="590,-10 618,-10 810,650 410,650" fill="url(#spotBeamCyan)" />
          </g>

          {/* Rotating holographic vinyl record behind poster */}
          <g transform="translate(925, 305)">
            <g className="art-spot-vinyl">
              <circle cx="0" cy="0" r="185" fill="#140c2c" fillOpacity="0.55" stroke="#c084fc" strokeOpacity="0.32" strokeWidth="1.2" />
              {VINYL_GROOVES.map((r) => (
                <circle
                  key={r}
                  cx="0"
                  cy="0"
                  r={r}
                  fill="none"
                  stroke={r % 32 === 6 ? '#f472b6' : '#a78bfa'}
                  strokeOpacity="0.22"
                  strokeWidth="1"
                  strokeDasharray={r === 150 ? '18 10' : undefined}
                />
              ))}
              <circle cx="0" cy="0" r="32" fill="none" stroke="#f472b6" strokeWidth="2" strokeOpacity="0.55" />
              <line x1="-175" y1="0" x2="-45" y2="0" stroke="#38bdf8" strokeOpacity="0.22" strokeWidth="1.4" />
              <line x1="45" y1="0" x2="175" y2="0" stroke="#f472b6" strokeOpacity="0.25" strokeWidth="1.4" />
            </g>
          </g>

          {/* 16-bar animated audio frequency equalizer */}
          <g transform="translate(46, 595)">
            {EQ_BARS.map((bar, i) => (
              <rect
                key={i}
                className="art-spot-eq"
                x={bar.x}
                y={-bar.h}
                width="12"
                height={bar.h}
                rx="3"
                fill="url(#eqGrad)"
                style={{
                  animationDuration: bar.dur,
                  animationDelay: bar.delay,
                  transformOrigin: `${bar.x + 6}px 0px`,
                }}
              />
            ))}
          </g>

          {/* Sound truss mount dots */}
          <circle cx="228" cy="14" r="5" fill="#e9d5ff" fillOpacity="0.65" />
          <circle cx="604" cy="14" r="5" fill="#bae6fd" fillOpacity="0.65" />
          <circle cx="958" cy="14" r="5" fill="#fbcfe8" fillOpacity="0.65" />
        </svg>
      </div>
    );
  }

  if (template === 'champion') {
    return (
      <div className={cls} aria-hidden="true">
        <svg viewBox="0 0 1200 640" preserveAspectRatio="xMidYMid slice" className="tpl-art-svg">
          <defs>
            <radialGradient id="champFlood" cx="76%" cy="22%" r="52%">
              <stop offset="0%" stopColor="#facc15" stopOpacity="0.24" />
              <stop offset="48%" stopColor="#10b981" stopOpacity="0.14" />
              <stop offset="100%" stopColor="#061c12" stopOpacity="0" />
            </radialGradient>
          </defs>

          <rect width="1200" height="640" fill="url(#champFlood)" />

          {/* Perspective stadium track/pitch geometry */}
          <g stroke="#34d399" strokeOpacity="0.14" strokeWidth="1.2" fill="none">
            <line x1="0" y1="450" x2="1200" y2="450" />
            <line x1="0" y1="505" x2="1200" y2="505" />
            <line x1="0" y1="570" x2="1200" y2="570" />
            <ellipse cx="600" cy="560" rx="220" ry="70" stroke="#facc15" strokeOpacity="0.18" />
            <line x1="600" y1="450" x2="600" y2="640" />
            {[-120, 120, 360, 840, 1080, 1320].map((x) => (
              <line key={x} x1={600 + (x - 600) * 0.42} y1="450" x2={x} y2="640" />
            ))}
          </g>

          {/* Animated sliding diagonal velocity chevron strips */}
          <g className="art-champ-chevrons" fill="#facc15" fillOpacity="0.09">
            {Array.from({ length: 12 }, (_, i) => (
              <polygon
                key={i}
                points={`${i * 130 - 120},0 ${i * 130 - 65},0 ${i * 130 + 185},640 ${i * 130 + 130},640`}
              />
            ))}
          </g>

          {/* Rotating championship shield telemetry radar */}
          <g transform="translate(915, 295)">
            <g className="art-champ-radar">
              <circle cx="0" cy="0" r="205" fill="none" stroke="#facc15" strokeWidth="1.4" strokeOpacity="0.28" strokeDasharray="34 18 8 18" />
              <circle cx="0" cy="0" r="170" fill="none" stroke="#34d399" strokeWidth="1" strokeOpacity="0.28" strokeDasharray="6 10" />
            </g>
            {/* Static shield crest */}
            <path
              d="M 0 -132 L 106 -90 L 94 28 C 84 94 42 134 0 154 C -42 134 -84 94 -94 28 L -106 -90 Z"
              fill="#0b3b26"
              fillOpacity="0.45"
              stroke="#facc15"
              strokeOpacity="0.4"
              strokeWidth="2"
            />
            <polygon
              points="0,-52 14,-16 52,-14 22,10 32,46 0,25 -32,46 -22,10 -52,-14 -14,-16"
              fill="none"
              stroke="#facc15"
              strokeOpacity="0.42"
              strokeWidth="1.8"
            />
          </g>

          {/* Broadcast crosshair markers */}
          <g stroke="#facc15" strokeOpacity="0.38" strokeWidth="1.5">
            <path d="M 38 48 L 62 48 M 50 36 L 50 60" />
            <path d="M 1138 48 L 1162 48 M 1150 36 L 1150 60" />
            <path d="M 38 592 L 62 592 M 50 580 L 50 604" />
          </g>
        </svg>
      </div>
    );
  }

  if (template === 'campus') {
    return (
      <div className={cls} aria-hidden="true">
        <svg viewBox="0 0 1200 640" preserveAspectRatio="xMidYMid slice" className="tpl-art-svg">
          <defs>
            <pattern id="campusHalftone" width="22" height="22" patternUnits="userSpaceOnUse">
              <circle cx="4" cy="4" r="2.2" fill="#93c5fd" fillOpacity="0.28" />
              <circle cx="15" cy="15" r="1.4" fill="#fbbf24" fillOpacity="0.22" />
            </pattern>
          </defs>

          <rect width="1200" height="640" fill="url(#campusHalftone)" />

          {/* Bold animated risograph squiggle ribbons */}
          <path
            className="art-campus-squiggle"
            d="M -20 510 Q 120 420, 260 500 T 540 490 T 820 515 T 1120 475"
            fill="none"
            stroke="#fbbf24"
            strokeWidth="7"
            strokeLinecap="round"
            strokeDasharray="24 18"
          />
          <path
            className="art-campus-squiggle-rev"
            d="M 520 70 Q 670 150, 810 65 T 1100 95 T 1260 60"
            fill="none"
            stroke="#fb7185"
            strokeWidth="5"
            strokeLinecap="round"
            strokeDasharray="18 14"
          />

          {/* Spinning 8-point starburst stamp top right */}
          <g transform="translate(1075, 145)">
            <g className="art-campus-star-a">
              <polygon
                points="0,-78 18,-26 72,-46 34,-2 78,24 24,26 32,78 -4,36 -44,72 -28,20 -80,8 -32,-16 -56,-64 -10,-32"
                fill="#fbbf24"
                stroke="#111111"
                strokeWidth="3"
              />
            </g>
          </g>

          {/* Secondary spinning starburst bottom left */}
          <g transform="translate(88, 555)">
            <g className="art-campus-star-b">
              <polygon
                points="0,-54 14,-20 50,-32 24,-2 54,18 18,20 22,54 -4,26 -30,50 -20,14 -56,6 -22,-12 -40,-44 -8,-22"
                fill="#fb7185"
                stroke="#111111"
                strokeWidth="3"
              />
            </g>
          </g>

          {/* Floating geometric collage shapes with bold ink outlines */}
          <g className="art-campus-bob">
            <polygon points="620,115 685,152 622,190" fill="#34d399" stroke="#111111" strokeWidth="3" />
          </g>
          <g className="art-campus-bob-alt">
            <circle cx="715" cy="520" r="28" fill="#fef08a" stroke="#111111" strokeWidth="3" />
            <circle cx="715" cy="520" r="9" fill="#111111" />
          </g>
          <g className="art-campus-bob" transform="translate(1108, 498) rotate(18)">
            <rect x="-32" y="-14" width="64" height="28" rx="14" fill="#fff9ec" stroke="#111111" strokeWidth="3" />
          </g>
        </svg>
      </div>
    );
  }

  if (template === 'traditional') {
    return (
      <div className={cls} aria-hidden="true">
        <svg viewBox="0 0 1200 640" preserveAspectRatio="xMidYMid slice" className="tpl-art-svg">
          <defs>
            {/* Sacred Ndop indigo resist-dye diamond & spider-grid motif */}
            <pattern id="ndopGrid" width="76" height="76" patternUnits="userSpaceOnUse">
              <rect width="76" height="76" fill="none" />
              <path
                d="M 38 4 L 72 38 L 38 72 L 4 38 Z"
                fill="none"
                stroke="#f4b942"
                strokeOpacity="0.11"
                strokeWidth="1"
              />
              <path
                d="M 38 18 L 58 38 L 38 58 L 18 38 Z"
                fill="none"
                stroke="#fbf3e4"
                strokeOpacity="0.06"
                strokeWidth="0.9"
              />
              <circle cx="38" cy="38" r="2.2" fill="#f4b942" fillOpacity="0.16" />
              <circle cx="0" cy="0" r="2.2" fill="#d13b27" fillOpacity="0.22" />
              <circle cx="76" cy="0" r="2.2" fill="#d13b27" fillOpacity="0.22" />
              <circle cx="0" cy="76" r="2.2" fill="#d13b27" fillOpacity="0.22" />
              <circle cx="76" cy="76" r="2.2" fill="#d13b27" fillOpacity="0.22" />
            </pattern>
            <radialGradient id="tradWarmGlow" cx="76%" cy="50%" r="48%">
              <stop offset="0%" stopColor="#f4b942" stopOpacity="0.28" />
              <stop offset="48%" stopColor="#b92c1c" stopOpacity="0.14" />
              <stop offset="100%" stopColor="#160b06" stopOpacity="0" />
            </radialGradient>
            <linearGradient id="tradGoldStroke" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#fce09b" stopOpacity="0.92" />
              <stop offset="50%" stopColor="#f4b942" stopOpacity="0.65" />
              <stop offset="100%" stopColor="#d13b27" stopOpacity="0.88" />
            </linearGradient>
          </defs>

          <rect width="1200" height="640" fill="url(#ndopGrid)" />
          <rect width="1200" height="640" fill="url(#tradWarmGlow)" />

          {/* Woven Toghu royal embroidered borders (top & bottom) */}
          <g>
            <rect x="0" y="0" width="1200" height="14" fill="#120704" />
            <line x1="0" y1="15" x2="1200" y2="15" stroke="#f4b942" strokeOpacity="0.65" strokeWidth="1.5" />
            <line x1="0" y1="31" x2="1200" y2="31" stroke="#d13b27" strokeOpacity="0.52" strokeWidth="1.2" />
            <rect x="0" y="626" width="1200" height="14" fill="#120704" />
            <line x1="0" y1="625" x2="1200" y2="625" stroke="#f4b942" strokeOpacity="0.65" strokeWidth="1.5" />
            <line x1="0" y1="609" x2="1200" y2="609" stroke="#d13b27" strokeOpacity="0.52" strokeWidth="1.2" />
            {TRAD_BORDER_DIAMONDS.map((cx) => (
              <g key={`top-${cx}`}>
                <polygon
                  points={`${cx},17 ${cx + 12},23 ${cx},29 ${cx - 12},23`}
                  fill="none"
                  stroke="#f4b942"
                  strokeOpacity="0.58"
                  strokeWidth="1.1"
                />
                <polygon
                  points={`${cx},20 ${cx + 5},23 ${cx},26 ${cx - 5},23`}
                  fill={cx % 120 === 30 ? '#d13b27' : '#fbf3e4'}
                  fillOpacity="0.55"
                />
                <polygon
                  points={`${cx},611 ${cx + 12},617 ${cx},623 ${cx - 12},617`}
                  fill="none"
                  stroke="#f4b942"
                  strokeOpacity="0.58"
                  strokeWidth="1.1"
                />
                <polygon
                  points={`${cx},614 ${cx + 5},617 ${cx},620 ${cx - 5},617`}
                  fill={cx % 120 === 30 ? '#fbf3e4' : '#d13b27'}
                  fillOpacity="0.55"
                />
              </g>
            ))}
          </g>

          {/* Subtle stylized talking-drum (Ngom) heritage silhouette left edge */}
          <g transform="translate(88, 430)" stroke="#f4b942" strokeOpacity="0.16" strokeWidth="1.3" fill="none">
            <path d="M -34 -68 C -18 -20, -18 20, -34 68 L 34 68 C 18 20, 18 -20, 34 -68 Z" />
            <ellipse cx="0" cy="-68" rx="34" ry="8" />
            <ellipse cx="0" cy="68" rx="34" ry="8" />
            <path d="M -32 -64 L -14 0 L 14 -64 L 30 0 L 12 64 L -14 0 L -30 64" stroke="#d13b27" strokeOpacity="0.22" />
          </g>

          {/* Rotating Ancestral Sun & Royal Cowrie Toghu Medallion */}
          <g transform="translate(910, 320)">
            <g className="art-trad-spin">
              {/* Outer stepped embroidery ring */}
              <circle cx="0" cy="0" r="244" fill="none" stroke="url(#tradGoldStroke)" strokeWidth="1.6" strokeOpacity="0.45" strokeDasharray="10 6" />
              <circle cx="0" cy="0" r="224" fill="none" stroke="#d13b27" strokeWidth="1.2" strokeOpacity="0.38" />
              <circle cx="0" cy="0" r="192" fill="none" stroke="#f4b942" strokeWidth="1.1" strokeOpacity="0.34" strokeDasharray="4 8" />

              {/* 16 alternating ceremonial sun rays & cowrie petals */}
              {TRAD_RAYS.map((deg, idx) => (
                <g key={deg} transform={`rotate(${deg})`}>
                  <polygon
                    points={
                      idx % 2 === 0
                        ? '0,-220 11,-172 0,-150 -11,-172'
                        : '0,-206 7,-168 0,-154 -7,-168'
                    }
                    fill={idx % 2 === 0 ? '#f4b942' : '#d13b27'}
                    fillOpacity={idx % 2 === 0 ? '0.26' : '0.32'}
                    stroke="#f4b942"
                    strokeOpacity="0.45"
                    strokeWidth="0.9"
                  />
                  {/* Tiny cowrie-shell diamond bead */}
                  <ellipse cx="0" cy="-136" rx="4.5" ry="7.5" fill="#fbf3e4" fillOpacity="0.22" />
                </g>
              ))}

              {/* Inner interlocking Toghu diamond star */}
              <rect
                x="-82"
                y="-82"
                width="164"
                height="164"
                fill="none"
                stroke="#f4b942"
                strokeWidth="1.4"
                strokeOpacity="0.42"
              />
              <rect
                x="-82"
                y="-82"
                width="164"
                height="164"
                fill="none"
                stroke="#d13b27"
                strokeWidth="1.4"
                strokeOpacity="0.42"
                transform="rotate(45)"
              />
            </g>

            {/* Static royal center crest */}
            <circle cx="0" cy="0" r="46" fill="#230b06" fillOpacity="0.55" stroke="#f4b942" strokeWidth="1.5" strokeOpacity="0.5" />
            <polygon points="0,-24 24,0 0,24 -24,0" fill="none" stroke="#f4b942" strokeWidth="1.5" strokeOpacity="0.65" />
            <circle cx="0" cy="0" r="5" fill="#f4b942" fillOpacity="0.72" />
          </g>

          {/* Warm rising golden hearth-ember motes */}
          {TRAD_EMBERS.map((m, idx) => (
            <circle
              key={idx}
              className="art-trad-ember"
              cx={m.x}
              cy={m.y}
              r={m.r}
              fill={idx % 2 === 0 ? '#f4b942' : '#fb923c'}
              style={{ animationDelay: m.d, animationDuration: m.dur }}
            />
          ))}
        </svg>
      </div>
    );
  }

  if (template === 'church') {
    return (
      <div className={cls} aria-hidden="true">
        <svg viewBox="0 0 1200 640" preserveAspectRatio="xMidYMid slice" className="tpl-art-svg">
          <defs>
            <radialGradient id="churchHalo" cx="76%" cy="44%" r="52%">
              <stop offset="0%" stopColor="#fde68a" stopOpacity="0.28" />
              <stop offset="42%" stopColor="#60a5fa" stopOpacity="0.14" />
              <stop offset="100%" stopColor="#08142c" stopOpacity="0" />
            </radialGradient>
            <linearGradient id="churchRay" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#fef3c7" stopOpacity="0.34" />
              <stop offset="65%" stopColor="#e0b44c" stopOpacity="0.08" />
              <stop offset="100%" stopColor="#08142c" stopOpacity="0" />
            </linearGradient>
            <linearGradient id="churchGold" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#fef0c3" stopOpacity="0.82" />
              <stop offset="50%" stopColor="#e0b44c" stopOpacity="0.58" />
              <stop offset="100%" stopColor="#f5d57f" stopOpacity="0.82" />
            </linearGradient>
          </defs>

          <rect width="1200" height="640" fill="url(#churchHalo)" />

          {/* Descending golden cathedral sunlight beams (God rays) */}
          <g className="art-church-ray-a">
            <polygon points="840,-20 960,-20 580,660 360,660" fill="url(#churchRay)" />
          </g>
          <g className="art-church-ray-b">
            <polygon points="620,-20 710,-20 340,660 190,660" fill="url(#churchRay)" />
            <polygon points="980,-20 1075,-20 1160,660 880,660" fill="url(#churchRay)" opacity="0.65" />
          </g>

          {/* Graceful pointed Gothic cathedral lancet arches */}
          <g fill="none" stroke="url(#churchGold)" strokeOpacity="0.28">
            <path d="M 620 640 L 620 270 Q 620 82 905 26 Q 1190 82 1190 270 L 1190 640" strokeWidth="1.4" />
            <path d="M 648 640 L 648 276 Q 648 112 905 58 Q 1162 112 1162 276 L 1162 640" strokeWidth="0.85" />
            {/* Secondary side lancet frame */}
            <path d="M 38 640 L 38 210 Q 38 122 108 86 Q 178 122 178 210 L 178 640" strokeWidth="0.7" strokeOpacity="0.16" />
          </g>

          {/* Monumental 12-petal Stained-Glass Rose Window */}
          <g transform="translate(905, 305)">
            <g className="art-church-rose">
              {/* Outer lead-came rings */}
              <circle cx="0" cy="0" r="228" fill="none" stroke="url(#churchGold)" strokeWidth="2" strokeOpacity="0.58" />
              <circle cx="0" cy="0" r="208" fill="none" stroke="#e0b44c" strokeWidth="1" strokeOpacity="0.34" />
              <circle cx="0" cy="0" r="142" fill="none" stroke="url(#churchGold)" strokeWidth="1.2" strokeOpacity="0.46" />
              <circle cx="0" cy="0" r="74" fill="none" stroke="#e0b44c" strokeWidth="1" strokeOpacity="0.42" />

              {/* 12 stained-glass lancet petals with jewel refraction */}
              {CHURCH_PETALS.map((deg, idx) => {
                const glassColor = CHURCH_GLASS_COLORS[idx % CHURCH_GLASS_COLORS.length];
                return (
                  <g key={deg} transform={`rotate(${deg})`}>
                    <path
                      className="art-church-shimmer"
                      style={{ animationDelay: `${-(idx * 0.45)}s` }}
                      d="M -22 -144 C -26 -178, -14 -202, 0 -208 C 14 -202, 26 -178, 22 -144 Z"
                      fill={glassColor}
                      fillOpacity="0.22"
                      stroke="url(#churchGold)"
                      strokeWidth="1.1"
                    />
                    <path
                      className="art-church-shimmer"
                      style={{ animationDelay: `${-(idx * 0.45 + 1.2)}s` }}
                      d="M -14 -76 C -18 -106, -10 -128, 0 -138 C 10 -128, 18 -106, 14 -76 Z"
                      fill={CHURCH_GLASS_COLORS[(idx + 1) % CHURCH_GLASS_COLORS.length]}
                      fillOpacity="0.18"
                      stroke="#f3dc9f"
                      strokeOpacity="0.42"
                      strokeWidth="0.9"
                    />
                    <line x1="0" y1="-228" x2="0" y2="-40" stroke="#e0b44c" strokeOpacity="0.34" strokeWidth="0.9" />
                    <circle cx="0" cy="-196" r="5" fill="#fef0c3" fillOpacity="0.32" />
                  </g>
                );
              })}
            </g>

            {/* Serene stationary center medallion & radiant cross-star */}
            <circle cx="0" cy="0" r="42" fill="#0c1d40" fillOpacity="0.72" stroke="url(#churchGold)" strokeWidth="1.8" />
            <g stroke="#fef0c3" strokeLinecap="round" strokeOpacity="0.9">
              <line x1="0" y1="-24" x2="0" y2="24" strokeWidth="2.2" />
              <line x1="-15" y1="-5" x2="15" y2="-5" strokeWidth="2.2" />
              <line x1="-9" y1="-13" x2="9" y2="5" strokeWidth="0.9" strokeOpacity="0.4" />
              <line x1="9" y1="-13" x2="-9" y2="5" strokeWidth="0.9" strokeOpacity="0.4" />
            </g>
          </g>

          {/* Subtle rising golden sanctuary light motes */}
          {CHURCH_MOTES.map((m, idx) => (
            <circle
              key={idx}
              className="art-church-mote"
              cx={m.x}
              cy={m.y}
              r={m.r}
              fill={idx % 2 === 0 ? '#fef0c3' : '#93c5fd'}
              style={{ animationDelay: m.d, animationDuration: m.dur }}
            />
          ))}
        </svg>
      </div>
    );
  }

  /* PRESTIGE — Architectural brushed-gold astrolabe & registration marks */
  return (
    <div className={cls} aria-hidden="true">
      <svg viewBox="0 0 1200 640" preserveAspectRatio="xMidYMid slice" className="tpl-art-svg">
        <defs>
          <linearGradient id="prestigeBrass" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#ecd090" stopOpacity="0.65" />
            <stop offset="50%" stopColor="#9f7730" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#f3dc9f" stopOpacity="0.65" />
          </linearGradient>
          <linearGradient id="prestigeSheen" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#d4af5f" stopOpacity="0" />
            <stop offset="50%" stopColor="#d4af5f" stopOpacity="0.09" />
            <stop offset="100%" stopColor="#d4af5f" stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* Fine architectural grid lines */}
        <g stroke="#cfa24f" strokeOpacity="0.11" strokeWidth="0.9">
          <line x1="80" y1="0" x2="80" y2="640" />
          <line x1="600" y1="0" x2="600" y2="640" />
          <line x1="1120" y1="0" x2="1120" y2="640" />
          <line x1="0" y1="110" x2="1200" y2="110" />
          <line x1="0" y1="530" x2="1200" y2="530" />
        </g>

        {/* Slow diagonal brass light sheen */}
        <rect className="art-prestige-sheen" x="-400" y="0" width="420" height="640" fill="url(#prestigeSheen)" transform="skewX(-22)" />

        {/* Three counter-rotating precision astrolabe rings */}
        <g transform="translate(895, 320)">
          <g className="art-prestige-ring-a">
            <circle cx="0" cy="0" r="248" fill="none" stroke="url(#prestigeBrass)" strokeWidth="1" strokeOpacity="0.55" />
            {PRESTIGE_TICKS.map((deg) => (
              <line
                key={deg}
                x1="0"
                y1="-248"
                x2="0"
                y2={deg % 30 === 0 ? '-230' : '-240'}
                stroke="#ecd090"
                strokeWidth={deg % 30 === 0 ? '1.3' : '0.65'}
                strokeOpacity={deg % 30 === 0 ? '0.52' : '0.26'}
                transform={`rotate(${deg})`}
              />
            ))}
          </g>
          <g className="art-prestige-ring-b">
            <circle cx="0" cy="0" r="196" fill="none" stroke="url(#prestigeBrass)" strokeWidth="0.9" strokeOpacity="0.4" strokeDasharray="3 9" />
            <ellipse cx="0" cy="0" rx="196" ry="74" fill="none" stroke="#cfa24f" strokeWidth="0.8" strokeOpacity="0.32" transform="rotate(-24)" />
          </g>
          <circle cx="0" cy="0" r="132" fill="none" stroke="#ecd090" strokeWidth="0.7" strokeOpacity="0.28" />
          <line x1="-275" y1="0" x2="275" y2="0" stroke="#cfa24f" strokeWidth="0.6" strokeOpacity="0.2" />
          <line x1="0" y1="-275" x2="0" y2="275" stroke="#cfa24f" strokeWidth="0.6" strokeOpacity="0.2" />
        </g>

        {/* Corner registration reticles */}
        <g stroke="#ecd090" strokeOpacity="0.48" strokeWidth="1">
          <path d="M 70 110 L 90 110 M 80 100 L 80 120" />
          <path d="M 590 110 L 610 110 M 600 100 L 600 120" />
          <path d="M 1110 110 L 1130 110 M 1120 100 L 1120 120" />
          <path d="M 70 530 L 90 530 M 80 520 L 80 540" />
          <path d="M 1110 530 L 1130 530 M 1120 520 L 1120 540" />
        </g>
      </svg>
    </div>
  );
}

export function ThemeTicker({
  template,
  items,
}: {
  template: EventTemplateKey;
  items: string[];
}) {
  if (
    template !== 'spotlight' &&
    template !== 'champion' &&
    template !== 'campus' &&
    template !== 'traditional'
  ) {
    return null;
  }

  const separator =
    template === 'champion'
      ? '///'
      : template === 'campus'
        ? '✦'
        : template === 'traditional'
          ? '◆'
          : '●';
  const cleaned = items.map((s) => s.trim()).filter(Boolean);
  const track = [...cleaned, ...cleaned];

  return (
    <div className={`tpl-ticker tpl-ticker-${template}`} aria-hidden="true">
      <div className="tpl-ticker-track">
        {track.map((item, index) => (
          <span className="tpl-ticker-item" key={`${item}-${index}`}>
            <b>{item}</b>
            <i>{separator}</i>
          </span>
        ))}
      </div>
    </div>
  );
}

export function ThemeDivider({ template }: { template: EventTemplateKey }) {
  if (template === 'royal') {
    return (
      <div className="tpl-divider tpl-divider-royal" aria-hidden="true">
        <svg viewBox="0 0 400 28" className="tpl-divider-svg">
          <line x1="0" y1="14" x2="165" y2="14" stroke="currentColor" strokeOpacity="0.35" strokeWidth="1" />
          <polygon points="200,4 210,14 200,24 190,14" fill="none" stroke="currentColor" strokeWidth="1.2" />
          <circle cx="178" cy="14" r="2.2" fill="currentColor" />
          <circle cx="222" cy="14" r="2.2" fill="currentColor" />
          <line x1="235" y1="14" x2="400" y2="14" stroke="currentColor" strokeOpacity="0.35" strokeWidth="1" />
        </svg>
      </div>
    );
  }

  if (template === 'prestige') {
    return (
      <div className="tpl-divider tpl-divider-prestige" aria-hidden="true">
        <svg viewBox="0 0 400 24" className="tpl-divider-svg">
          <line x1="0" y1="12" x2="180" y2="12" stroke="currentColor" strokeOpacity="0.35" strokeWidth="1" />
          <line x1="186" y1="6" x2="186" y2="18" stroke="currentColor" strokeOpacity="0.55" strokeWidth="1" />
          <rect x="195" y="7" width="10" height="10" fill="none" stroke="currentColor" strokeWidth="1" transform="rotate(45 200 12)" />
          <line x1="214" y1="6" x2="214" y2="18" stroke="currentColor" strokeOpacity="0.55" strokeWidth="1" />
          <line x1="220" y1="12" x2="400" y2="12" stroke="currentColor" strokeOpacity="0.35" strokeWidth="1" />
        </svg>
      </div>
    );
  }

  if (template === 'champion') {
    return (
      <div className="tpl-divider tpl-divider-champion" aria-hidden="true">
        <span className="tpl-champ-slash" />
        <span className="tpl-champ-slash" />
        <span className="tpl-champ-slash" />
        <span className="tpl-champ-line" />
      </div>
    );
  }

  if (template === 'spotlight') {
    return (
      <div className="tpl-divider tpl-divider-spotlight" aria-hidden="true">
        <svg viewBox="0 0 600 24" preserveAspectRatio="none" className="tpl-divider-svg-wide">
          <defs>
            <linearGradient id="spotWave" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#7c3aed" stopOpacity="0" />
              <stop offset="35%" stopColor="#a855f7" stopOpacity="0.7" />
              <stop offset="50%" stopColor="#f472b6" stopOpacity="0.9" />
              <stop offset="65%" stopColor="#38bdf8" stopOpacity="0.7" />
              <stop offset="100%" stopColor="#38bdf8" stopOpacity="0" />
            </linearGradient>
          </defs>
          <path
            d="M 0 12 L 220 12 L 235 4 L 250 20 L 265 2 L 280 22 L 295 6 L 310 18 L 325 4 L 340 20 L 355 8 L 370 12 L 600 12"
            fill="none"
            stroke="url(#spotWave)"
            strokeWidth="1.8"
          />
        </svg>
      </div>
    );
  }

  if (template === 'traditional') {
    return (
      <div className="tpl-divider tpl-divider-traditional" aria-hidden="true">
        <svg viewBox="0 0 600 22" preserveAspectRatio="xMidYMid slice" className="tpl-divider-svg-wide">
          <line x1="0" y1="2" x2="600" y2="2" stroke="#f4b942" strokeWidth="1.4" strokeOpacity="0.85" />
          <line x1="0" y1="20" x2="600" y2="20" stroke="#f4b942" strokeWidth="1.4" strokeOpacity="0.85" />
          {Array.from({ length: 15 }, (_, i) => i * 40 + 20).map((cx) => (
            <g key={cx}>
              <polygon
                points={`${cx},5 ${cx + 12},11 ${cx},17 ${cx - 12},11`}
                fill={((cx - 20) / 40) % 2 === 0 ? '#d13b27' : '#f4b942'}
                stroke="#1b0c06"
                strokeWidth="0.9"
              />
              <circle cx={cx} cy="11" r="2" fill="#fbf5eb" />
            </g>
          ))}
        </svg>
      </div>
    );
  }

  if (template === 'church') {
    return (
      <div className="tpl-divider tpl-divider-church" aria-hidden="true">
        <svg viewBox="0 0 420 34" className="tpl-divider-svg">
          <line x1="0" y1="17" x2="178" y2="17" stroke="currentColor" strokeOpacity="0.4" strokeWidth="1" />
          <path d="M 192 26 Q 210 2 228 26" fill="none" stroke="currentColor" strokeOpacity="0.55" strokeWidth="1.1" />
          <line x1="210" y1="6" x2="210" y2="28" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          <line x1="202" y1="14" x2="218" y2="14" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          <circle cx="186" cy="17" r="2" fill="currentColor" fillOpacity="0.65" />
          <circle cx="234" cy="17" r="2" fill="currentColor" fillOpacity="0.65" />
          <line x1="242" y1="17" x2="420" y2="17" stroke="currentColor" strokeOpacity="0.4" strokeWidth="1" />
        </svg>
      </div>
    );
  }

  return (
    <div className="tpl-divider tpl-divider-campus" aria-hidden="true">
      <svg viewBox="0 0 600 18" preserveAspectRatio="none" className="tpl-divider-svg-wide">
        <path
          d="M 0 14 L 15 4 L 30 14 L 45 4 L 60 14 L 75 4 L 90 14 L 105 4 L 120 14 L 135 4 L 150 14 L 165 4 L 180 14 L 195 4 L 210 14 L 225 4 L 240 14 L 255 4 L 270 14 L 285 4 L 300 14 L 315 4 L 330 14 L 345 4 L 360 14 L 375 4 L 390 14 L 405 4 L 420 14 L 435 4 L 450 14 L 465 4 L 480 14 L 495 4 L 510 14 L 525 4 L 540 14 L 555 4 L 570 14 L 585 4 L 600 14"
          fill="none"
          stroke="#111111"
          strokeWidth="2.4"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
}
