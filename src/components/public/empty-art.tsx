import type { EventTemplateKey } from '@/types/domain';
import styles from './empty-state.module.css';

/* 100% pure HTML + CSS coded illustrations and kinetic stage scenes.
 * Zero <svg> elements. Zero <img> raster assets. GPU-composited motion only. */

const QR_MATRIX: ReadonlyArray<number> = [
  1, 1, 1, 0, 1,
  1, 0, 1, 1, 0,
  1, 1, 1, 0, 1,
  0, 1, 0, 1, 1,
  1, 0, 1, 1, 1,
];

const EQ_BARS: ReadonlyArray<number> = [0, 1, 2, 3, 4];

export function EmptyStageArt({ compact = false }: { compact?: boolean }) {
  return (
    <div
      className={compact ? styles.stageArtCompact : styles.stageArtWrap}
      aria-hidden="true"
    >
      <div className={styles.cssStageScene}>
        <span className={styles.cssStageGridLines} />
        <span className={styles.cssLampCord} />
        <span className={styles.cssLampShade} />
        <span className={styles.cssLampBeam} />

        {/* Floating verified ballot card */}
        <div className={styles.cssBallotCard}>
          <span className={styles.cssBallotBadge}>
            <span className={styles.cssCheckMark} />
          </span>
          <span className={styles.cssBallotLine} />
          <span className={styles.cssBallotLineShort} />
        </div>

        {/* Architectural 3-tier awards podium */}
        <div className={styles.cssStagePodium}>
          <div className={styles.cssTierTwo}>
            <span className={styles.cssTierIndex}>2</span>
          </div>
          <div className={styles.cssTierOne}>
            <span className={styles.cssTierCrest}>
              <span className={styles.cssTierDiamond} />
            </span>
          </div>
          <div className={styles.cssTierThree}>
            <span className={styles.cssTierIndex}>3</span>
          </div>
        </div>
        <span className={styles.cssStageFloor} />
      </div>
    </div>
  );
}

const BACKDROP_CLASS_MAP: Record<EventTemplateKey, string> = {
  royal: styles.backdropRoyal,
  spotlight: styles.backdropSpotlight,
  champion: styles.backdropChampion,
  campus: styles.backdropCampus,
  prestige: styles.backdropPrestige,
  traditional: styles.backdropTraditional,
  church: styles.backdropChurch,
  startup: styles.backdropStartup,
};

export function ThemeStageBackdrop({ template }: { template: EventTemplateKey }) {
  return (
    <div
      className={`${styles.cssBackdrop} ${BACKDROP_CLASS_MAP[template]}`}
      aria-hidden="true"
    >
      {template === 'royal' && (
        <>
          <span className={styles.royalArchFrame} />
          <span className={styles.royalSheen} />
        </>
      )}
      {template === 'spotlight' && (
        <>
          <span className={styles.spotBeamLeft} />
          <span className={styles.spotBeamRight} />
          <div className={styles.spotEq}>
            {EQ_BARS.map((idx) => (
              <span key={idx} className={styles.spotEqBar} />
            ))}
          </div>
        </>
      )}
      {template === 'champion' && (
        <>
          <span className={styles.champPitchBand} />
          <span className={styles.champVoltStripe} />
        </>
      )}
      {template === 'campus' && (
        <>
          <span className={styles.campusHalftone} />
          <span className={styles.campusZineBar} />
        </>
      )}
      {template === 'prestige' && (
        <>
          <span className={styles.prestigeFrame} />
          <span className={styles.prestigeDiamond} />
        </>
      )}
      {template === 'traditional' && (
        <>
          <span className={styles.tradWovenTop} />
          <span className={styles.tradWovenBottom} />
          <span className={styles.tradAncestralDiamond} />
        </>
      )}
      {template === 'church' && (
        <>
          <span className={styles.churchLancet} />
          <span className={styles.churchRayOne} />
          <span className={styles.churchRayTwo} />
        </>
      )}
      {template === 'startup' && (
        <>
          <span className={styles.startupGridBg} />
          <span className={styles.startupSignalLine} />
        </>
      )}
    </div>
  );
}

const PORTRAIT_CLASS_MAP: Record<EventTemplateKey, string> = {
  royal: styles.portraitRoyal,
  spotlight: styles.portraitSpotlight,
  champion: styles.portraitChampion,
  campus: styles.portraitCampus,
  prestige: styles.portraitPrestige,
  traditional: styles.portraitTraditional,
  church: styles.portraitChurch,
  startup: styles.portraitStartup,
};

export function EditorialPortraitArt({ template }: { template: EventTemplateKey }) {
  return (
    <div
      className={`${styles.cssPortrait} ${PORTRAIT_CLASS_MAP[template]}`}
      aria-hidden="true"
    >
      <span className={styles.portraitFrame} />
      <span className={styles.portraitMotif} />
      <div className={styles.portraitFigure}>
        <span className={styles.portraitHair} />
        <span className={styles.portraitHead} />
        <span className={styles.portraitNeck} />
        <span className={styles.portraitShoulders} />
        <span className={styles.portraitLapel} />
      </div>
    </div>
  );
}

/* Choreographed pure-CSS Campaign Poster + overlapping WhatsApp Share Card */
export function PromoKitShowcaseArt() {
  return (
    <div className={styles.cssPromoStage} aria-hidden="true">
      <span className={styles.promoCornerTL} />
      <span className={styles.promoCornerBR} />

      <div className={styles.promoScene}>
        {/* Tilted Campaign Poster */}
        <div className={styles.promoPoster}>
          <div className={styles.promoPosterHead}>
            <span className={styles.promoVoteWord}>VOTE</span>
            <span className={styles.promoNumTag}>04</span>
          </div>
          <div className={styles.promoPosterPortrait}>
            <span className={styles.miniSilhouetteHead} />
            <span className={styles.miniSilhouetteBody} />
          </div>
          <div className={styles.promoPosterFoot}>
            <div className={styles.promoPosterLines}>
              <span />
              <span />
            </div>
            <div className={styles.cssQrGrid}>
              {QR_MATRIX.map((cell, idx) => (
                <span
                  key={idx}
                  className={cell ? styles.cssQrOn : styles.cssQrOff}
                />
              ))}
            </div>
          </div>
        </div>

        {/* Overlapping WhatsApp Share Card (slides out on ScrollReveal) */}
        <div className={styles.promoShareCard}>
          <div className={styles.promoShareBand}>
            <span className={styles.promoShareUrl}>vote.krenux.com/04</span>
            <span className={styles.promoShareName}>Amara Ngono</span>
          </div>
          <div className={styles.promoShareBody}>
            <span className={styles.promoSkeletonLg} />
            <span className={styles.promoSkeletonSm} />
            <span className={styles.promoTapBar}>1-TAP VOTE</span>
          </div>
          <span className={styles.promoSealStamp}>
            <span className={styles.cssCheckMark} />
          </span>
        </div>
      </div>
    </div>
  );
}

/* Choreographed pure-CSS 3-node Studio flow: Apply -> Approve -> FCFA Payout */
export function StudioWorkflowArt() {
  return (
    <div className={styles.cssStudioStage} aria-hidden="true">
      <div className={styles.studioFlowRow}>
        {/* 01 Apply */}
        <div className={styles.studioNode}>
          <div className={styles.studioNodeTop}>01 · APPLY</div>
          <div className={styles.studioNodeBody}>
            <div className={styles.studioAvatar}>
              <span className={styles.studioAvatarHead} />
              <span className={styles.studioAvatarShoulder} />
            </div>
            <div className={styles.studioMetaBar}>
              <span />
              <span />
            </div>
            <div className={styles.studioTagBox}>NO. 04</div>
          </div>
        </div>

        <span className={styles.studioConnector} />

        {/* 02 Approve */}
        <div className={`${styles.studioNode} ${styles.studioNodeDark}`}>
          <div className={styles.studioNodeTopDark}>02 · APPROVE</div>
          <div className={styles.studioNodeBody}>
            <div className={styles.studioMsgPreview}>
              <span />
              <span />
            </div>
            <div className={styles.studioApproveBar}>
              <span className={styles.cssCheckMarkLight} />
              <span>OK</span>
            </div>
          </div>
        </div>

        <span className={styles.studioConnector} />

        {/* 03 Payout */}
        <div className={styles.studioNode}>
          <div className={styles.studioNodeTop}>03 · PAYOUT</div>
          <div className={styles.studioNodeBody}>
            <span className={styles.studioCurrency}>FCFA</span>
            <div className={styles.studioBarTrack}>
              <span className={styles.studioBarMtn} />
            </div>
            <div className={styles.studioBarTrack}>
              <span className={styles.studioBarOrange} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* Pure-CSS dark-mode minimalist rising 3-tier podium under a light cone */
export function LaunchArcArt() {
  return (
    <div className={styles.cssPodiumStage} aria-hidden="true">
      <span className={styles.darkPodiumBeam} />
      <div className={styles.darkPodiumSteps}>
        <div className={`${styles.darkStep} ${styles.darkStepTwo}`}>
          <span>02</span>
        </div>
        <div className={`${styles.darkStep} ${styles.darkStepOne}`}>
          <span className={styles.darkStepStar} />
          <span>01</span>
        </div>
        <div className={`${styles.darkStep} ${styles.darkStepThree}`}>
          <span>03</span>
        </div>
      </div>
      <span className={styles.darkPodiumRule} />
    </div>
  );
}
