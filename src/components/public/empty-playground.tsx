'use client';

import { ArrowLeft, ArrowRight, Check, Eye, EyeOff, Minus, Plus, Trophy } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import type { PointerEvent } from 'react';
import { useEffect, useRef, useState } from 'react';
import type { EventTemplateKey } from '@/types/domain';
import {
  carrierLabel,
  detectCameroonCarrierFromPrefix,
  normalizeCameroonLocalPhone,
} from '@/lib/constants/cameroon-carriers';
import { formatFcfa, formatNumber } from '@/lib/i18n/locale';
import { formatContestantNumber, formatOrdinalRank } from '@/lib/utils/ranking';
import { EVENT_TEMPLATE_LIST } from '@/features/event-templates/registry';
import { TemplateScope } from '@/features/event-templates/template-shell';
import { EditorialPortraitArt, ThemeStageBackdrop } from './empty-art';
import styles from './empty-state.module.css';

const SAMPLE_RATE = 100;
const SIM_PRESETS = [5, 15, 50, 100];

const SAMPLE_EVENTS: Record<
  EventTemplateKey,
  {
    slug: string;
    title: string;
    crest: string;
    nominee: string;
    number: string;
    votes: number;
  }
> = {
  royal: {
    slug: 'miss-douala',
    title: 'Miss & Master Douala',
    crest: 'MD',
    nominee: 'Amara Ngono',
    number: '04',
    votes: 1420,
  },
  spotlight: {
    slug: 'camer-beats',
    title: 'Camer Beats Awards',
    crest: 'CB',
    nominee: 'Kemi Sound',
    number: '09',
    votes: 2180,
  },
  champion: {
    slug: 'elite-cup',
    title: 'Elite Cup MVP',
    crest: 'EC',
    nominee: 'Brice Tchoupo',
    number: '07',
    votes: 1865,
  },
  campus: {
    slug: 'campus-face',
    title: 'Campus Face 2026',
    crest: 'CF',
    nominee: 'Nadia Eyenga',
    number: '02',
    votes: 940,
  },
  prestige: {
    slug: 'gala-excellence',
    title: 'Gala Excellence',
    crest: 'GE',
    nominee: 'Alain Mbarga',
    number: '05',
    votes: 1630,
  },
  traditional: {
    slug: 'fonakeukeu-heritage',
    title: 'Fonakeukeu Heritage',
    crest: 'FH',
    nominee: 'Chief Ndi Paul',
    number: '03',
    votes: 1790,
  },
  church: {
    slug: 'grace-choir-awards',
    title: 'Grace Choir Awards',
    crest: 'GC',
    nominee: 'Zion Voices',
    number: '06',
    votes: 2040,
  },
  startup: {
    slug: 'cot-startups',
    title: 'COT Startup Awards',
    crest: 'CT',
    nominee: 'BueaPay',
    number: '01',
    votes: 2340,
  },
};

const SAMPLE_STANDINGS = [
  { rank: 1, name: 'Amara Ngono', number: '04', votes: 1420, pct: 100 },
  { rank: 2, name: 'Brice Tchoupo', number: '07', votes: 1185, pct: 83 },
  { rank: 3, name: 'Chantal Mbia', number: '02', votes: 940, pct: 66 },
];

function formatLocal(digits: string): string {
  const parts: string[] = [];
  if (digits.length > 0) parts.push(digits.slice(0, 3));
  if (digits.length > 3) parts.push(digits.slice(3, 6));
  if (digits.length > 6) parts.push(digits.slice(6, 9));
  return parts.join(' ');
}

export function HeroThemeShowcase() {
  const locale = useLocale();
  const tEmpty = useTranslations('emptyHome');
  const tCommon = useTranslations('common');
  const tTplAll = useTranslations('templates');
  const [active, setActive] = useState<EventTemplateKey>('royal');
  const [paused, setPaused] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const stageFrameRef = useRef<HTMLDivElement>(null);
  const term = tTplAll(`${active}.contestantTerm`);
  const sample = SAMPLE_EVENTS[active];

  const handleStageTilt = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== 'mouse' || reducedMotion) return;
    const el = stageFrameRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = (e.clientX - rect.left) / Math.max(1, rect.width) - 0.5;
    const py = (e.clientY - rect.top) / Math.max(1, rect.height) - 0.5;
    el.style.setProperty('--rx', `${(-py * 7).toFixed(2)}deg`);
    el.style.setProperty('--ry', `${(px * 9).toFixed(2)}deg`);
  };

  const resetStageTilt = () => {
    const el = stageFrameRef.current;
    if (!el) return;
    el.style.setProperty('--rx', '0deg');
    el.style.setProperty('--ry', '0deg');
  };

  useEffect(() => {
    if (
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      setReducedMotion(true);
    }
  }, []);

  useEffect(() => {
    if (paused || reducedMotion) return;
    const id = window.setInterval(() => {
      setActive((current) => {
        const idx = EVENT_TEMPLATE_LIST.findIndex((t) => t.id === current);
        const nextIdx = (idx + 1) % EVENT_TEMPLATE_LIST.length;
        return EVENT_TEMPLATE_LIST[nextIdx].id;
      });
    }, 5500);
    return () => window.clearInterval(id);
  }, [paused, reducedMotion]);

  return (
    <div
      className={styles.showcaseWrap}
      onPointerEnter={() => setPaused(true)}
      onFocus={() => setPaused(true)}
      onTouchStart={() => setPaused(true)}
    >
      <div className={styles.themeTabsRail}>
        <div className={styles.themeTabs} role="tablist" aria-label={tEmpty('previewThemesAria')}>
          {EVENT_TEMPLATE_LIST.map((tpl) => {
            const isSelected = tpl.id === active;
            return (
              <button
                key={tpl.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                className={`${styles.themeTab} ${isSelected ? styles.themeTabActive : ''}`}
                onClick={() => {
                  setPaused(true);
                  setActive(tpl.id);
                }}
              >
                <span
                  className={styles.themeTabSwatch}
                  style={{ background: tpl.swatch }}
                  aria-hidden="true"
                />
                <span>{tTplAll(`${tpl.id}.name`)}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div
        ref={stageFrameRef}
        className={styles.stageFrame}
        onPointerMove={handleStageTilt}
        onPointerLeave={resetStageTilt}
      >
        <div className={styles.stageFrameBar}>
          <span className={styles.stageRoute}>vote.krenux.com/{sample.slug}</span>
          <span className={styles.stageStyleTag}>{tTplAll(`${active}.styleTag`)}</span>
          {!paused && !reducedMotion && (
            <span key={active} className={styles.stageTourBar} aria-hidden="true" />
          )}
        </div>

        <TemplateScope template={active} className={styles.showcaseScope}>
          <div className={styles.miniNavBar} aria-hidden="true">
            <div className={styles.miniNavBrand}>
              <span className={styles.miniNavCrest}>{sample.crest}</span>
              <span className={styles.miniNavTitle}>{sample.title}</span>
            </div>
            <span className={styles.miniNavCta}>{tCommon('vote')}</span>
          </div>

          <div className="tpl-hero" style={{ minHeight: 0 }}>
            <ThemeStageBackdrop template={active} />
            <div key={active} className={`${styles.miniHeroInner} ${styles.stageSwap}`}>
              <div className={styles.miniHeroCopy}>
                <p className="tpl-kicker" style={{ marginBottom: 8 }}>
                  {tTplAll(`${active}.defaultKicker`)}
                </p>
                <h3 className={styles.miniHeroTitle}>{sample.title}</h3>
                <p className={styles.miniHeroSub}>
                  {tEmpty('sampleSubtitle', { term, price: formatNumber(SAMPLE_RATE, locale) })}
                </p>
                <span className={`btn btn-primary ${styles.miniHeroBtn}`}>
                  {tTplAll(`${active}.defaultCta`)} <ArrowRight size={13} />
                </span>
              </div>

              <div className={`contestant-card ${styles.miniNomineeCard}`}>
                <div className={`contestant-photo ${styles.miniNomineePhoto}`}>
                  <EditorialPortraitArt template={active} />
                  <span className={styles.miniPhotoNumber}>
                    {formatContestantNumber(sample.number, locale)}
                  </span>
                  <small className={styles.miniPhotoRank}>
                    <Trophy size={10} /> {formatOrdinalRank(1, locale)}
                  </small>
                </div>
                <div className="contestant-info" style={{ padding: 11 }}>
                  <p style={{ marginBottom: 2 }}>
                    {term.toUpperCase()} {formatContestantNumber(sample.number, locale).toUpperCase()}
                  </p>
                  <h3 style={{ fontSize: 15 }}>{sample.nominee}</h3>
                  <span style={{ margin: '3px 0 8px', fontSize: 11 }}>
                    {tCommon('votesCount', { count: sample.votes })}
                  </span>
                  <div className={styles.miniVoteBtn}>
                    {tCommon('vote')} <ArrowRight size={11} />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </TemplateScope>
      </div>
    </div>
  );
}

export function BentoVoteSimulator() {
  const locale = useLocale();
  const tEmpty = useTranslations('emptyHome');
  const tCommon = useTranslations('common');
  const [votes, setVotes] = useState(15);
  const [phone, setPhone] = useState('677120450');
  const [showReceipt, setShowReceipt] = useState(false);

  const carrier = detectCameroonCarrierFromPrefix(phone);
  const total = votes * SAMPLE_RATE;

  if (showReceipt) {
    return (
      <div className={styles.simBox}>
        <div className={`${styles.simReceiptCard} ${styles.receiptPop}`} aria-live="polite">
          <div className={styles.simReceiptRaysCss} aria-hidden="true" />

          <div className={styles.simReceiptTop}>
            <span className={styles.simReceiptLabel}>
              <Check size={14} aria-hidden="true" />
              {tEmpty('sampleReceiptBadge')}
            </span>
            <span className={styles.simReceiptRef}>
              {formatContestantNumber('04', locale)}
            </span>
          </div>

          <div className={styles.simReceiptMain}>
            <strong>+{formatNumber(votes, locale)}</strong>
            <div>
              <b>Amara Ngono</b>
              <p>{tEmpty('sampleReceiptSub')}</p>
            </div>
          </div>

          <div className={styles.simReceiptMeta}>
            <span>{formatFcfa(total, locale)}</span>
            <span>{carrier ? carrierLabel(carrier) : 'MTN MoMo / OM'}</span>
          </div>
        </div>

        <button
          type="button"
          className={styles.simBackBtn}
          onClick={() => setShowReceipt(false)}
        >
          <ArrowLeft size={14} aria-hidden="true" />
          <span>{tEmpty('backToCalculator')}</span>
        </button>
      </div>
    );
  }

  return (
    <div className={styles.simBox}>
      <div className={styles.simRow}>
        <div className={styles.simControl}>
          <div className={styles.simLabelRow}>
            <span>{tEmpty('voteCount')}</span>
            <span>{tCommon('eachFcfa', { price: formatNumber(SAMPLE_RATE, locale) })}</span>
          </div>
          <div className={styles.simStepper}>
            <button
              type="button"
              aria-label={tEmpty('decreaseSampleVotes')}
              onClick={() => setVotes((v) => Math.max(1, v - 1))}
            >
              <Minus size={15} />
            </button>
            <strong>{votes}</strong>
            <button
              type="button"
              aria-label={tEmpty('increaseSampleVotes')}
              onClick={() => setVotes((v) => Math.min(5000, v + 1))}
            >
              <Plus size={15} />
            </button>
          </div>
          <div className={styles.simChips}>
            {SIM_PRESETS.map((n) => (
              <button
                key={n}
                type="button"
                className={votes === n ? styles.simChipActive : ''}
                onClick={() => setVotes(n)}
              >
                {n}
              </button>
            ))}
          </div>
        </div>

        <div className={styles.simControl}>
          <div className={styles.simLabelRow}>
            <span>{tEmpty('cameroonNumber')}</span>
            <span className={styles.simQuickCarriers}>
              <button
                type="button"
                onClick={() => setPhone('677120450')}
                className={carrier === 'mtn' ? styles.simQuickMtn : ''}
              >
                {tEmpty('tryMtn')}
              </button>
              <button
                type="button"
                onClick={() => setPhone('699440810')}
                className={carrier === 'orange' ? styles.simQuickOrange : ''}
              >
                {tEmpty('tryOm')}
              </button>
            </span>
          </div>
          <div className={styles.simPhoneGroup}>
            <span className={styles.simPrefix}>+237</span>
            <input
              type="tel"
              size={1}
              inputMode="numeric"
              value={formatLocal(phone)}
              onChange={(e) => setPhone(normalizeCameroonLocalPhone(e.target.value))}
              placeholder="677 120 450"
              aria-label={tEmpty('samplePhoneAria')}
            />
          </div>
          <div className={styles.simCarrierRow}>
            {carrier === 'mtn' ? (
              <span
                key="mtn"
                className={`${styles.simCarrierTag} ${styles.simCarrierMtn} ${styles.simCarrierPop}`}
              >
                {tEmpty('carrierDetected', { carrier: carrierLabel('mtn') })}
              </span>
            ) : carrier === 'orange' ? (
              <span
                key="orange"
                className={`${styles.simCarrierTag} ${styles.simCarrierOrange} ${styles.simCarrierPop}`}
              >
                {tEmpty('carrierDetected', { carrier: carrierLabel('orange') })}
              </span>
            ) : (
              <span className={styles.simCarrierHint}>{tEmpty('carrierHint')}</span>
            )}
          </div>
        </div>
      </div>

      <div className={styles.simTotalBar} aria-live="polite">
        <div className={styles.simTotalMeta}>
          <span>
            {tCommon('votesCount', { count: votes })} × {formatFcfa(SAMPLE_RATE, locale)}
          </span>
          <strong key={total} className={styles.simTotalTick}>
            {formatFcfa(total, locale)}
          </strong>
        </div>
        <button
          type="button"
          className={styles.simPreviewBtn}
          onClick={() => setShowReceipt(true)}
        >
          <span>{tEmpty('previewVoterCard')}</span>
          <ArrowRight size={14} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}

export function BentoVisibilityToggle() {
  const locale = useLocale();
  const tEmpty = useTranslations('emptyHome');
  const tCommon = useTranslations('common');
  const [live, setLive] = useState(true);

  return (
    <div className={styles.visBox}>
      <div className={styles.visToggle} role="tablist" aria-label={tEmpty('toggleVisibilityAria')}>
        <button
          type="button"
          role="tab"
          aria-selected={live}
          className={live ? styles.visActive : ''}
          onClick={() => setLive(true)}
        >
          <Eye size={14} aria-hidden="true" />
          <span>{tEmpty('liveStandingsShort')}</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={!live}
          className={!live ? styles.visActive : ''}
          onClick={() => setLive(false)}
        >
          <EyeOff size={14} aria-hidden="true" />
          <span>{tEmpty('hiddenUntilFinaleShort')}</span>
        </button>
      </div>

      <div className={styles.visRows}>
        {SAMPLE_STANDINGS.map((row, idx) => (
          <div key={row.number} className={styles.visRow}>
            <span className={styles.visRank}>{live ? formatOrdinalRank(row.rank, locale) : '—'}</span>
            <div className={styles.visMeta}>
              <div className={styles.visNameLine}>
                <b>{row.name}</b>
                <small>
                  {live
                    ? `${formatNumber(row.votes, locale)} ${tCommon('votes')}`
                    : tCommon('hidden')}
                </small>
              </div>
              <div className={styles.visTrack}>
                <i
                  style={{
                    transform: `scaleX(${live ? row.pct / 100 : 1})`,
                    opacity: live ? 1 : 0.22,
                    transitionDelay: `${idx * 65}ms`,
                  }}
                />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
