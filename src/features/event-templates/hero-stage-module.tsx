'use client';

import { ArrowRight, Clock3, Crown, Lock, PauseCircle, Smartphone, Trophy, Users } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import { useEffect, useRef, useState } from 'react';
import { optimizeCloudinaryUrl } from '@/lib/cloudinary/url';
import { formatDateTime, formatFcfa, formatNumber } from '@/lib/i18n/locale';
import type { PublicContestant, PublicEvent } from '@/lib/services/public-data';
import { getEventVotingPhase, type EventVotingPhase } from '@/lib/utils/event-lifecycle';

interface CountdownParts {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  expired: boolean;
}

function computeCountdown(closesAt: string): CountdownParts {
  const target = Date.parse(closesAt);
  if (Number.isNaN(target)) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, expired: true };
  }
  const diff = Math.max(0, target - Date.now());
  const days = Math.floor(diff / 86_400_000);
  const hours = Math.floor((diff % 86_400_000) / 3_600_000);
  const minutes = Math.floor((diff % 3_600_000) / 60_000);
  const seconds = Math.floor((diff % 60_000) / 1000);
  return { days, hours, minutes, seconds, expired: diff === 0 };
}

function useCountdown(closesAt?: string | null): CountdownParts | null {
  const [parts, setParts] = useState<CountdownParts | null>(null);

  useEffect(() => {
    if (!closesAt) {
      setParts(null);
      return;
    }
    const tick = () => setParts(computeCountdown(closesAt));
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [closesAt]);

  return parts;
}

function pad2(value: number): string {
  return String(value).padStart(2, '0');
}

function initialsOf(name: string): string {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

export function HeroLiveCountdown({
  closesAt,
  startsAt = null,
  variant = 'card',
  initialDays = 0,
  votingPhase,
  onExpired,
  onStarted,
}: {
  closesAt: string | null;
  startsAt?: string | null;
  variant?: 'card' | 'inline';
  initialDays?: number;
  votingPhase?: EventVotingPhase;
  onExpired?: () => void;
  onStarted?: () => void;
}) {
  const router = useRouter();
  const tPub = useTranslations('publicPages');
  const startedRefreshRef = useRef(false);
  const isUpcoming = votingPhase === 'upcoming' && Boolean(startsAt);
  const targetIso = isUpcoming
    ? startsAt
    : votingPhase === 'open' || !votingPhase
      ? closesAt
      : null;
  const parts = useCountdown(targetIso);

  useEffect(() => {
    if (!parts?.expired) return;
    if (isUpcoming) {
      if (!startedRefreshRef.current) {
        startedRefreshRef.current = true;
        onStarted?.();
        router.refresh();
      }
      return;
    }
    onExpired?.();
  }, [parts?.expired, isUpcoming, onExpired, onStarted, router]);

  if (votingPhase === 'paused') {
    return (
      <div className="ev-cd-inline" aria-live="polite">
        <span className="ev-cd-inline-label">
          <PauseCircle size={13} />
          {tPub('votingPausedBadge')}
        </span>
      </div>
    );
  }

  const effectiveClosed =
    votingPhase === 'closed' ||
    votingPhase === 'announced' ||
    (!isUpcoming && Boolean(parts?.expired));

  if (effectiveClosed) {
    const label =
      votingPhase === 'announced' ? tPub('winnersAnnouncedBadge') : tPub('votingClosedBadge');
    return (
      <div className="ev-cd-inline" aria-live="polite">
        <span className="ev-cd-inline-label">
          {votingPhase === 'announced' ? <Crown size={13} /> : <Lock size={13} />}
          {label}
        </span>
      </div>
    );
  }

  if (!targetIso) return null;

  const days = parts ? pad2(parts.days) : pad2(Math.max(0, initialDays));
  const hours = parts ? pad2(parts.hours) : '--';
  const minutes = parts ? pad2(parts.minutes) : '--';
  const seconds = parts ? pad2(parts.seconds) : '--';

  if (variant === 'inline') {
    return (
      <div className="ev-cd-inline" aria-live="off">
        <span className="ev-cd-inline-label">
          <i aria-hidden="true" />
          {isUpcoming ? tPub('votingOpensIn') : tPub('votingClosesIn')}
        </span>
        <span className="ev-cd-inline-time">
          <b>{days}</b>
          <small>{tPub('cdDays').toLowerCase()}</small>
          <span className="ev-cd-sep" aria-hidden="true">:</span>
          <b>{hours}</b>
          <small>{tPub('cdHours').toLowerCase()}</small>
          <span className="ev-cd-sep" aria-hidden="true">:</span>
          <b>{minutes}</b>
          <small>{tPub('cdMins').toLowerCase()}</small>
          <span className="ev-cd-sep" aria-hidden="true">:</span>
          <b>{seconds}</b>
          <small>{tPub('cdSecs').toLowerCase()}</small>
        </span>
      </div>
    );
  }

  return (
    <div className="ev-cd-grid" aria-live="off">
      <div className="ev-cd-unit">
        <b>{days}</b>
        <span>{tPub('cdDays')}</span>
      </div>
      <div className="ev-cd-unit">
        <b>{hours}</b>
        <span>{tPub('cdHours')}</span>
      </div>
      <div className="ev-cd-unit">
        <b>{minutes}</b>
        <span>{tPub('cdMins')}</span>
      </div>
      <div className="ev-cd-unit">
        <b>{seconds}</b>
        <span>{tPub('cdSecs')}</span>
      </div>
    </div>
  );
}

export function HeroStageCard({
  event,
  contestants,
  termPlural,
  monogram,
  closesLabel = null,
  initialDays = 0,
}: {
  event: PublicEvent;
  contestants: PublicContestant[];
  termPlural: string;
  monogram: string;
  closesLabel?: string | null;
  initialDays?: number;
}) {
  const locale = useLocale();
  const tPub = useTranslations('publicPages');
  const tCommon = useTranslations('common');
  const [liveExpired, setLiveExpired] = useState(false);

  const serverPhase = getEventVotingPhase(event);
  const phase: EventVotingPhase =
    serverPhase === 'announced' ? 'announced' : liveExpired ? 'closed' : serverPhase;
  const isOpen = phase === 'open';
  const isUpcoming = phase === 'upcoming' && Boolean(event.votingStartsAt);

  const previewAvatars = contestants.slice(0, 5);
  const extraCount = Math.max(0, event.contestants - previewAvatars.length);

  return (
    <div className="ev-stage-card">
      <div className="ev-stage-top">
        <span className="ev-stage-live">
          {phase === 'open' ? (
            <>
              <i aria-hidden="true" />
              {tPub('votingOpenBadge')}
            </>
          ) : phase === 'upcoming' ? (
            <>
              <Clock3 size={12} aria-hidden="true" />
              {tPub('votingOpensSoonBadge')}
            </>
          ) : phase === 'paused' ? (
            <>
              <PauseCircle size={12} aria-hidden="true" />
              {tPub('votingPausedBadge')}
            </>
          ) : phase === 'announced' ? (
            <>
              <Crown size={12} aria-hidden="true" />
              {tPub('winnersAnnouncedBadge')}
            </>
          ) : (
            <>
              <Lock size={12} aria-hidden="true" />
              {tPub('votingClosedBadge')}
            </>
          )}
        </span>

        <span className="ev-stage-crest" aria-hidden="true">
          {event.logoMode === 'image' && event.logoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={optimizeCloudinaryUrl(event.logoUrl, 'logo')}
              alt=""
              decoding="async"
            />
          ) : (
            <b>{monogram}</b>
          )}
        </span>
      </div>

      <div className="ev-stage-center">
        {isUpcoming && event.votingStartsAt ? (
          <>
            <p className="ev-stage-overline">{tPub('votingOpensIn')}</p>
            <HeroLiveCountdown
              closesAt={event.closesAt}
              startsAt={event.votingStartsAt}
              variant="card"
              initialDays={initialDays}
              votingPhase={phase}
            />
            <p className="ev-stage-date">
              {tPub('opensDate', { date: formatDateTime(event.votingStartsAt, locale) })}
            </p>
          </>
        ) : phase === 'paused' ? (
          <div className="ev-stage-open-stat">
            <span className="ev-stage-open-icon">
              <PauseCircle size={22} />
            </span>
            <b>{formatNumber(event.contestants, locale)}</b>
            <span>{tPub('votingPausedBadge')}</span>
          </div>
        ) : isOpen && event.closesAt ? (
          <>
            <p className="ev-stage-overline">{tPub('votingClosesIn')}</p>
            <HeroLiveCountdown
              closesAt={event.closesAt}
              startsAt={event.votingStartsAt}
              variant="card"
              initialDays={initialDays}
              votingPhase={phase}
              onExpired={() => setLiveExpired(true)}
            />
            {closesLabel && (
              <p className="ev-stage-date">
                {tPub('endsDate', { date: closesLabel })}
              </p>
            )}
          </>
        ) : (
          <div className="ev-stage-open-stat">
            <span className="ev-stage-open-icon">
              {phase === 'announced' ? (
                <Crown size={22} />
              ) : event.resultsVisible ? (
                <Trophy size={22} />
              ) : (
                <Users size={22} />
              )}
            </span>
            <b>
              {event.resultsVisible
                ? formatNumber(event.totalVotes, locale)
                : formatNumber(event.contestants, locale)}
            </b>
            <span>{event.resultsVisible ? tPub('votesCast') : termPlural}</span>
          </div>
        )}
      </div>

      <a href="#finalists" className="ev-lineup-strip">
        {previewAvatars.length > 0 && (
          <div className="ev-lineup-avatars" aria-hidden="true">
            {previewAvatars.map((item, idx) => (
              <span
                key={item.id}
                className="ev-lineup-avatar"
                style={{ background: item.color }}
              >
                {item.photoUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={optimizeCloudinaryUrl(item.photoUrl, 'avatar')}
                    alt=""
                    fetchPriority={idx === 0 ? 'high' : undefined}
                    loading={idx === 0 ? undefined : 'lazy'}
                    decoding="async"
                  />
                ) : (
                  initialsOf(item.name)
                )}
              </span>
            ))}
            {extraCount > 0 && (
              <span className="ev-lineup-avatar ev-lineup-more">+{extraCount}</span>
            )}
          </div>
        )}
        <div className="ev-lineup-copy">
          <b>
            {tPub('competingCount', {
              count: event.contestants,
              termPlural: termPlural.toLowerCase(),
            })}
          </b>
          <small>{tPub('viewLineup')}</small>
        </div>
        <ArrowRight size={16} className="ev-lineup-arrow" />
      </a>

      <div className="ev-stage-foot">
        <span className="ev-stage-rate">
          <Smartphone size={14} />
          <b>{formatFcfa(event.pricePerVoteFcfa, locale)}</b>
          <small>/ {tCommon('voteSingular')}</small>
        </span>
        <span className="ev-stage-rails">MTN MoMo · Orange Money</span>
      </div>
    </div>
  );
}
