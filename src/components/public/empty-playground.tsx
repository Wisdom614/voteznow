'use client';

import { ArrowRight, Eye, EyeOff, Minus, Plus, Trophy } from 'lucide-react';
import { useState } from 'react';
import type { EventTemplateKey } from '@/types/domain';
import {
  carrierLabel,
  detectCameroonCarrierFromPrefix,
  normalizeCameroonLocalPhone,
} from '@/lib/constants/cameroon-carriers';
import { EVENT_TEMPLATE_LIST, getEventTemplate } from '@/features/event-templates/registry';
import { TemplateScope } from '@/features/event-templates/template-shell';
import { ThemeHeroArt } from '@/features/event-templates/theme-art';
import styles from './empty-state.module.css';

const SAMPLE_RATE = 100;
const SIM_PRESETS = [5, 15, 50, 100];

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
  const [active, setActive] = useState<EventTemplateKey>('royal');
  const spec = getEventTemplate(active);

  return (
    <div className={styles.showcaseWrap}>
      <div className={styles.browserShell}>
        <div className={styles.browserBar}>
          <div className={styles.browserDots} aria-hidden="true">
            <span />
            <span />
            <span />
          </div>
          <span className={styles.browserUrl}>voteznow.cm</span>
          <span className={styles.browserStyleTag}>{spec.styleTag}</span>
        </div>

        <TemplateScope template={active} className={styles.showcaseScope}>
          <div className="tpl-hero" style={{ minHeight: 0 }}>
            <ThemeHeroArt template={active} compact />
            <div className={styles.miniHeroInner}>
              <div className={styles.miniHeroCopy}>
                <p className="tpl-kicker" style={{ marginBottom: 8 }}>
                  {spec.defaultKicker}
                </p>
                <h3 className={styles.miniHeroTitle}>
                  Miss &amp; Master Douala
                </h3>
                <p className={styles.miniHeroSub}>
                  {spec.contestantTerm} voting · {SAMPLE_RATE} FCFA per vote
                </p>
                <span className={`btn btn-primary ${styles.miniHeroBtn}`}>
                  {spec.defaultCta} <ArrowRight size={13} />
                </span>
              </div>

              <div className={`contestant-card ${styles.miniNomineeCard}`}>
                <div
                  className="contestant-photo"
                  style={{
                    height: 112,
                    background: 'linear-gradient(145deg, #2d3e50, #7a4b47)',
                  }}
                >
                  <span>#04</span>
                  <div style={{ fontSize: 30, letterSpacing: -2 }}>AN</div>
                  <small>
                    <Trophy size={10} /> #1
                  </small>
                </div>
                <div className="contestant-info" style={{ padding: 11 }}>
                  <p style={{ marginBottom: 2 }}>
                    {spec.contestantTerm.toUpperCase()} 04
                  </p>
                  <h3 style={{ fontSize: 15 }}>Amara Ngono</h3>
                  <span style={{ margin: '3px 0 8px', fontSize: 11 }}>
                    1,420 votes
                  </span>
                  <div className={styles.miniVotePill}>
                    Vote <ArrowRight size={11} />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </TemplateScope>
      </div>

      <div className={styles.themeTabs} role="tablist" aria-label="Preview event themes">
        {EVENT_TEMPLATE_LIST.map((tpl) => {
          const isSelected = tpl.id === active;
          return (
            <button
              key={tpl.id}
              type="button"
              role="tab"
              aria-selected={isSelected}
              className={`${styles.themeTab} ${isSelected ? styles.themeTabActive : ''}`}
              onClick={() => setActive(tpl.id)}
            >
              <span
                className={styles.themeTabDot}
                style={{ background: tpl.swatch }}
                aria-hidden="true"
              />
              {tpl.name}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function BentoVoteSimulator() {
  const [votes, setVotes] = useState(15);
  const [phone, setPhone] = useState('677120450');

  const carrier = detectCameroonCarrierFromPrefix(phone);
  const total = votes * SAMPLE_RATE;

  return (
    <div className={styles.simBox}>
      <div className={styles.simRow}>
        <div className={styles.simControl}>
          <div className={styles.simLabelRow}>
            <span>Vote count</span>
            <span>{SAMPLE_RATE} FCFA each</span>
          </div>
          <div className={styles.simStepper}>
            <button
              type="button"
              aria-label="Decrease sample votes"
              onClick={() => setVotes((v) => Math.max(1, v - 1))}
            >
              <Minus size={15} />
            </button>
            <strong>{votes}</strong>
            <button
              type="button"
              aria-label="Increase sample votes"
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
            <span>Cameroon number</span>
            <span className={styles.simQuickCarriers}>
              <button
                type="button"
                onClick={() => setPhone('677120450')}
                className={carrier === 'mtn' ? styles.simQuickMtn : ''}
              >
                Try MTN
              </button>
              <button
                type="button"
                onClick={() => setPhone('699440810')}
                className={carrier === 'orange' ? styles.simQuickOrange : ''}
              >
                Try OM
              </button>
            </span>
          </div>
          <div className={styles.simPhoneGroup}>
            <span className={styles.simPrefix}>237</span>
            <input
              type="tel"
              inputMode="numeric"
              value={formatLocal(phone)}
              onChange={(e) => setPhone(normalizeCameroonLocalPhone(e.target.value))}
              placeholder="677 120 450"
              aria-label="Sample Cameroon phone number"
            />
          </div>
          <div className={styles.simCarrierRow}>
            {carrier === 'mtn' ? (
              <span className="carrier-pill carrier-mtn">
                <i /> {carrierLabel('mtn')} detected
              </span>
            ) : carrier === 'orange' ? (
              <span className="carrier-pill carrier-orange">
                <i /> {carrierLabel('orange')} detected
              </span>
            ) : (
              <span className={styles.simCarrierHint}>
                Type a 67X/650–654/680–683 (MTN) or 69X/655–659/686–689 (Orange) prefix.
              </span>
            )}
          </div>
        </div>
      </div>

      <div className={styles.simTotalBar} aria-live="polite">
        <span>
          {votes.toLocaleString()} {votes === 1 ? 'vote' : 'votes'} × {SAMPLE_RATE} FCFA
        </span>
        <strong>{total.toLocaleString()} FCFA</strong>
      </div>
    </div>
  );
}

export function BentoVisibilityToggle() {
  const [live, setLive] = useState(true);

  return (
    <div className={styles.visBox}>
      <div className={styles.visToggle} role="tablist" aria-label="Toggle result visibility">
        <button
          type="button"
          role="tab"
          aria-selected={live}
          className={live ? styles.visActive : ''}
          onClick={() => setLive(true)}
        >
          <Eye size={14} /> Live standings
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={!live}
          className={!live ? styles.visActive : ''}
          onClick={() => setLive(false)}
        >
          <EyeOff size={14} /> Hidden until finale
        </button>
      </div>

      <div className={styles.visRows}>
        {SAMPLE_STANDINGS.map((row) => (
          <div key={row.number} className={styles.visRow}>
            <span className={styles.visRank}>{live ? `#${row.rank}` : '—'}</span>
            <div className={styles.visMeta}>
              <div className={styles.visNameLine}>
                <b>{row.name}</b>
                <small>{live ? `${row.votes.toLocaleString()} votes` : 'Hidden'}</small>
              </div>
              <div className={styles.visTrack}>
                <i
                  style={{
                    width: live ? `${row.pct}%` : '100%',
                    opacity: live ? 1 : 0.22,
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
