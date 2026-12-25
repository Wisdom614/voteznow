'use client';

import Link from 'next/link';
import { ArrowRight, ChevronLeft, ChevronRight, Trophy } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useState } from 'react';
import { formatFcfa, formatNumber } from '@/lib/i18n/locale';
import type { PublicContestant, PublicEvent } from '@/lib/services/public-data';

function initialsOf(name: string): string {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

export function HeroSpotlightDeck({
  event,
  contestants,
  term,
  monogram,
  closesLabel = null,
}: {
  event: PublicEvent;
  contestants: PublicContestant[];
  term: string;
  monogram: string;
  closesLabel?: string | null;
}) {
  const locale = useLocale();
  const tPub = useTranslations('publicPages');
  const tCommon = useTranslations('common');
  const [activeIndex, setActiveIndex] = useState(0);

  const slides = contestants.slice(0, 5);

  if (slides.length === 0) {
    return (
      <div className="ev-deck-wrap">
        <div className="ev-crest-card">
          {event.coverImageUrl && (
            <div className="ev-crest-backdrop" aria-hidden="true">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={event.coverImageUrl} alt="" />
            </div>
          )}
          <div className="ev-crest-inner">
            <div className="ev-crest-emblem">
              {event.logoMode === 'image' && event.logoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={event.logoUrl} alt={event.title} />
              ) : (
                <b>{monogram}</b>
              )}
            </div>
            <span className="ev-crest-kicker">{tPub('officialStage')}</span>
            <h2 className="ev-crest-title">{event.title}</h2>
            <p className="ev-crest-org">{event.organizer}</p>
            <div className="ev-crest-pill">
              <b>{formatFcfa(event.pricePerVoteFcfa, locale)}</b>
              <span aria-hidden="true">·</span>
              <span>
                {closesLabel
                  ? tPub('endsDate', { date: closesLabel })
                  : tCommon('openNow')}
              </span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const safeIndex = activeIndex % slides.length;
  const active = slides[safeIndex];
  const nextOne = slides.length > 1 ? slides[(safeIndex + 1) % slides.length] : null;
  const nextTwo = slides.length > 2 ? slides[(safeIndex + 2) % slides.length] : null;
  const profileHref = `/events/${event.slug}/contestants/${active.slug}`;
  const votes = active.votes ?? 0;

  function goPrev() {
    setActiveIndex((prev) => (prev - 1 + slides.length) % slides.length);
  }

  function goNext() {
    setActiveIndex((prev) => (prev + 1) % slides.length);
  }

  return (
    <div className="ev-deck-wrap">
      <div
        className="ev-deck-stage"
        role="region"
        aria-label={tPub('spotlightDeckAria')}
      >
        {nextTwo && (
          <div
            className="ev-deck-peek ev-deck-peek-2"
            style={{ background: nextTwo.color }}
            aria-hidden="true"
          >
            {nextTwo.photoUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={nextTwo.photoUrl} alt="" />
            )}
          </div>
        )}

        {nextOne && (
          <div
            className="ev-deck-peek ev-deck-peek-1"
            style={{ background: nextOne.color }}
            aria-hidden="true"
          >
            {nextOne.photoUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={nextOne.photoUrl} alt="" />
            )}
          </div>
        )}

        <article
          key={active.id}
          className="ev-spotlight-card"
          style={{ background: active.color }}
        >
          {active.photoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={active.photoUrl}
              alt={active.name}
              className="ev-spotlight-img"
            />
          ) : (
            <div className="ev-spotlight-monogram" aria-hidden="true">
              {initialsOf(active.name)}
            </div>
          )}

          <div className="ev-spotlight-scrim" aria-hidden="true" />

          <div className="ev-spotlight-top">
            <span className="ev-spotlight-num">#{active.number}</span>
            {event.resultsVisible && active.rank !== null ? (
              <span className="ev-spotlight-rank">
                <Trophy size={12} /> #{active.rank}
              </span>
            ) : (
              <span className="ev-poster-emblem">
                {event.logoMode === 'image' && event.logoUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={event.logoUrl}
                    alt=""
                    style={{
                      width: '100%',
                      height: '100%',
                      objectFit: 'cover',
                      borderRadius: '50%',
                    }}
                  />
                ) : (
                  monogram
                )}
              </span>
            )}
          </div>

          <div className="ev-spotlight-hud">
            <div className="ev-spotlight-info">
              <Link href={profileHref} className="ev-spotlight-name">
                {active.name}
              </Link>
              <small className="ev-spotlight-sub">
                {event.resultsVisible
                  ? `${term} · ${formatNumber(votes, locale)} ${
                      votes === 1 ? tCommon('voteSingular') : tCommon('votes')
                    }`
                  : active.category
                    ? `${term} · ${active.category}`
                    : term}
              </small>
            </div>
            <Link href={`/vote/${active.id}`} className="ev-spotlight-vote">
              {tCommon('vote')} <ArrowRight size={13} />
            </Link>
          </div>
        </article>
      </div>

      {slides.length > 1 && (
        <div className="ev-deck-controls">
          <button
            type="button"
            className="ev-deck-btn"
            aria-label={tPub('spotlightPrev')}
            onClick={goPrev}
          >
            <ChevronLeft size={16} />
          </button>

          <div className="ev-deck-dots" role="tablist" aria-label={tPub('spotlightDeckAria')}>
            {slides.map((slide, idx) => (
              <button
                key={slide.id}
                type="button"
                role="tab"
                aria-selected={idx === safeIndex}
                aria-label={`${slide.name} (#${slide.number})`}
                className={`ev-deck-dot${idx === safeIndex ? ' active' : ''}`}
                onClick={() => setActiveIndex(idx)}
              />
            ))}
          </div>

          <span className="ev-deck-counter">
            {safeIndex + 1} / {slides.length}
          </span>

          <button
            type="button"
            className="ev-deck-btn"
            aria-label={tPub('spotlightNext')}
            onClick={goNext}
          >
            <ChevronRight size={16} />
          </button>
        </div>
      )}
    </div>
  );
}
