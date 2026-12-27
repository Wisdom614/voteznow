'use client';

import Link from 'next/link';
import { ArrowRight, Check, Crown, ExternalLink, Globe, Search, Share2, Trophy, X } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useMemo, useState } from 'react';
import { copyTextReliable } from '@/components/public/candidate-share-kit';
import { optimizeCloudinaryUrl } from '@/lib/cloudinary/url';
import { formatNumber } from '@/lib/i18n/locale';
import {
  formatExternalUrlDisplay,
  getSafeExternalHref,
} from '@/lib/security/external-url';
import {
  formatContestantNumber,
  formatOrdinalRank,
  normalizeContestantSearchQuery,
} from '@/lib/utils/ranking';
import type { PublicContestant } from '@/lib/services/public-data';

function initialsOf(name: string): string {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

export function ContestantCard({
  contestant,
  eventSlug = 'miss-cameroon-2026',
  resultsVisible = true,
  votingOpen = true,
  winnerIds,
}: {
  contestant: PublicContestant;
  eventSlug?: string;
  resultsVisible?: boolean;
  votingOpen?: boolean;
  winnerIds?: readonly string[];
}) {
  const locale = useLocale();
  const tCommon = useTranslations('common');
  const tPub = useTranslations('publicPages');
  const [copied, setCopied] = useState(false);

  const profileHref = `/events/${eventSlug}/contestants/${contestant.slug}`;
  const voteHref = `/vote/${contestant.id}`;
  const safeWebsiteHref = getSafeExternalHref(contestant.websiteUrl);
  const websiteHost = formatExternalUrlDisplay(safeWebsiteHref, 28);
  const isWinner = Boolean(winnerIds?.includes(contestant.id));
  const metaParts = [
    contestant.category?.trim() || tPub('contestantCardLabel', { number: contestant.number }),
    contestant.city?.trim() || null,
  ].filter(Boolean);

  async function handleQuickShare() {
    if (typeof window === 'undefined') return;
    const absoluteUrl = `${window.location.origin}${profileHref}`;
    const shareText = tPub('shareText', {
      name: contestant.name,
      number: contestant.number,
    });

    if (typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: contestant.name,
          text: shareText,
          url: absoluteUrl,
        });
        return;
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return;
      }
    }

    const ok = await copyTextReliable(absoluteUrl);
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    }
  }

  return (
    <article className="contestant-card">
      <div className="contestant-photo" style={{ background: contestant.color }}>
        <span className="contestant-num">{formatContestantNumber(contestant.number, locale)}</span>

        <button
          type="button"
          className={`contestant-share-btn${copied ? ' copied' : ''}`}
          aria-label={tPub('shareContestant', { name: contestant.name })}
          title={copied ? tCommon('linkCopied') : tPub('shareContestant', { name: contestant.name })}
          onClick={handleQuickShare}
        >
          {copied ? <Check size={15} /> : <Share2 size={15} />}
        </button>

        <Link
          href={profileHref}
          className="contestant-photo-link"
          aria-label={contestant.name}
        >
          {contestant.photoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={optimizeCloudinaryUrl(contestant.photoUrl, 'card')}
              alt={contestant.name}
              className="contestant-photo-img"
              loading="lazy"
              decoding="async"
            />
          ) : (
            <div className="contestant-monogram" aria-hidden="true">
              {initialsOf(contestant.name)}
            </div>
          )}
        </Link>

        {isWinner ? (
          <small style={{ background: '#f59e0b', color: '#1b1102' }}>
            <Crown size={12} /> {tPub('officialWinnerBadge')}
          </small>
        ) : (
          resultsVisible &&
          contestant.rank !== null &&
          contestant.rank <= 3 && (
            <small>
              <Trophy size={12} /> {formatOrdinalRank(contestant.rank, locale)}
            </small>
          )
        )}
      </div>

      <div className="contestant-info">
        <p>{metaParts.join(' · ')}</p>
        <h3>
          <Link href={profileHref}>{contestant.name}</Link>
        </h3>
        {contestant.tagline?.trim() && (
          <p className="contestant-tagline">{contestant.tagline.trim()}</p>
        )}
        {safeWebsiteHref && websiteHost && (
          <a
            href={safeWebsiteHref}
            target="_blank"
            rel="noopener noreferrer nofollow ugc"
            className="contestant-site-link"
          >
            <Globe size={12} aria-hidden="true" />
            <span>{websiteHost}</span>
            <ExternalLink size={10} aria-hidden="true" />
          </a>
        )}
        <span>
          {resultsVisible && contestant.votes !== null
            ? `${formatNumber(contestant.votes, locale)} ${
                contestant.votes === 1 ? tCommon('voteSingular') : tCommon('votes')
              }`
            : tCommon('resultsHidden')}
        </span>
        <div className="contestant-actions">
          {votingOpen ? (
            <>
              <Link href={profileHref}>{tCommon('profile')}</Link>
              <Link className="card-vote" href={voteHref}>
                {tCommon('vote')} <ArrowRight size={14} />
              </Link>
            </>
          ) : (
            <Link className="card-vote" href={profileHref} style={{ gridColumn: '1 / -1' }}>
              {tPub('viewProfile')} <ArrowRight size={14} />
            </Link>
          )}
        </div>
      </div>
    </article>
  );
}

export function ContestantDirectory({
  contestants,
  eventSlug,
  resultsVisible = true,
  votingOpen = true,
  winnerIds,
}: {
  contestants: PublicContestant[];
  eventSlug: string;
  resultsVisible?: boolean;
  votingOpen?: boolean;
  winnerIds?: readonly string[];
}) {
  const tPub = useTranslations('publicPages');
  const allKey = '__ALL__';
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState(allKey);
  const categories = useMemo(
    () => [allKey, ...Array.from(new Set(contestants.map((x) => x.category).filter(Boolean)))],
    [contestants],
  );
  const filtered = useMemo(() => {
    const q = normalizeContestantSearchQuery(search);
    return contestants.filter((item) => {
      if (category !== allKey && item.category !== category) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.number.toLowerCase().includes(q) ||
        (item.city ?? '').toLowerCase().includes(q) ||
        (item.tagline ?? '').toLowerCase().includes(q) ||
        (item.category ?? '').toLowerCase().includes(q)
      );
    });
  }, [search, category, contestants]);

  return (
    <>
      <div className="directory-tools">
        <label>
          <Search size={18} />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={tPub('searchContestant')}
          />
          {search && (
            <button
              type="button"
              className="directory-clear-btn"
              aria-label={tPub('clearSearch')}
              onClick={() => setSearch('')}
            >
              <X size={15} />
            </button>
          )}
        </label>
        {categories.length > 2 && (
          <div className="filter-row">
            {categories.map((x) => (
              <button
                className={category === x ? 'active' : ''}
                onClick={() => setCategory(x)}
                key={x}
                type="button"
              >
                {x === allKey ? tPub('allCategories') : x}
              </button>
            ))}
          </div>
        )}
      </div>
      {filtered.length ? (
        <div className="contestant-grid">
          {filtered.map((x) => (
            <ContestantCard
              key={x.id}
              contestant={x}
              eventSlug={eventSlug}
              resultsVisible={resultsVisible}
              votingOpen={votingOpen}
              winnerIds={winnerIds}
            />
          ))}
        </div>
      ) : (
        <div className="empty-state">{tPub('noMatchingContestants')}</div>
      )}
    </>
  );
}
