/* 100% pure HTML + CSS coded animated illustrations for VotezNow's Startup Demo Day theme.
 * Zero <svg> elements. Zero <img> raster assets. GPU-composited motion only. */

export function StartupRadarStage() {
  return (
    <div className="startup-radar-stage" aria-hidden="true">
      <div className="startup-blueprint-grid" />
      <div className="startup-ambient-glow" />

      {/* Counter-rotating orbital rings + radar sweep */}
      <div className="startup-radar-assembly">
        <span className="startup-orbit startup-orbit-outer" />
        <span className="startup-orbit startup-orbit-mid" />
        <span className="startup-orbit startup-orbit-inner" />
        <span className="startup-radar-sweep" />
        <span className="startup-axis startup-axis-x" />
        <span className="startup-axis startup-axis-y" />
        <span className="startup-core-mark" />
        <span className="startup-blip startup-blip-a" />
        <span className="startup-blip startup-blip-b" />
        <span className="startup-blip startup-blip-c" />
      </div>

      {/* Horizontal coordinate laser scan */}
      <span className="startup-scanline" />

      {/* Viewfinder corner reticles */}
      <span className="startup-reticle startup-reticle-tl" />
      <span className="startup-reticle startup-reticle-tr" />
      <span className="startup-reticle startup-reticle-bl" />
      <span className="startup-reticle startup-reticle-br" />

      {/* Edge monospace ticks */}
      <div className="startup-coord-row">
        <span>00</span>
        <span>12</span>
        <span>24</span>
        <span>36</span>
      </div>
    </div>
  );
}

export function StartupPitchArt() {
  return (
    <div className="startup-pitch-art" aria-hidden="true">
      <div className="startup-deck-card-back" />
      <div className="startup-deck-card-front">
        <div className="startup-deck-art-top">
          <span>DECK // 01</span>
          <i />
        </div>
        <div className="startup-deck-bars">
          <span className="sdb-1" />
          <span className="sdb-2" />
          <span className="sdb-3" />
          <span className="sdb-4" />
        </div>
        <div className="startup-deck-art-lines">
          <span />
          <span />
        </div>
      </div>
      <div className="startup-batch-stamp">BATCH 26</div>
    </div>
  );
}

export function StartupTractionArt() {
  return (
    <div className="startup-traction-art" aria-hidden="true">
      <div className="startup-traction-cols">
        <span className="stc-1" />
        <span className="stc-2" />
        <span className="stc-3" />
        <span className="stc-4" />
        <span className="stc-5" />
      </div>
      <span className="startup-traction-sweep" />
      <span className="startup-traction-base" />
    </div>
  );
}

export function StartupVoteFlowArt() {
  return (
    <div className="startup-voteflow-art" aria-hidden="true">
      <div className="svf-node">
        <span className="svf-num">01</span>
        <span className="svf-box" />
      </div>

      <div className="svf-rail">
        <span className="svf-beam" />
      </div>

      <div className="svf-node svf-node-mid">
        <span className="svf-num">02</span>
        <span className="svf-bars">
          <i />
          <i />
        </span>
      </div>

      <div className="svf-rail">
        <span className="svf-beam svf-beam-delay" />
      </div>

      <div className="svf-node svf-node-end">
        <span className="svf-num">03</span>
        <span className="svf-check" />
      </div>
    </div>
  );
}
