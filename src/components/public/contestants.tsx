'use client';

import Link from 'next/link';
import { Search, Trophy, ArrowRight } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useMemo, useState } from 'react';
import { formatNumber } from '@/lib/i18n/locale';
import type { PublicContestant } from '@/lib/services/public-data';

export function ContestantCard({
  contestant,
  eventSlug = 'miss-cameroon-2026',
  resultsVisible = true,
}: {
  contestant: PublicContestant;
  eventSlug?: string;
  resultsVisible?: boolean;
}) {
  const locale = useLocale();
  const tCommon = useTranslations('common');
  const tPub = useTranslations('publicPages');

  return (
    <article className="contestant-card">
      <div className="contestant-photo" style={{ background: contestant.color }}>
        <span>#{contestant.number}</span>
        {contestant.photoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={contestant.photoUrl} alt={contestant.name} className="contestant-photo-img" />
        ) : (
          <div>
            {contestant.name
              .split(' ')
              .map((x) => x[0])
              .join('')}
          </div>
        )}
        {resultsVisible && contestant.rank !== null && contestant.rank <= 3 && (
          <small>
            <Trophy size={12} /> #{contestant.rank}
          </small>
        )}
      </div>
      <div className="contestant-info">
        <p>{tPub('contestantCardLabel', { number: contestant.number })}</p>
        <h3>{contestant.name}</h3>
        <span>
          {resultsVisible && contestant.votes !== null
            ? `${formatNumber(contestant.votes, locale)} ${
                contestant.votes === 1 ? tCommon('voteSingular') : tCommon('votes')
              }`
            : tCommon('resultsHidden')}
        </span>
        <div>
          <Link href={`/events/${eventSlug}/contestants/${contestant.slug}`}>
            {tCommon('profile')}
          </Link>
          <Link className="card-vote" href={`/vote/${contestant.id}`}>
            {tCommon('vote')} <ArrowRight size={14} />
          </Link>
        </div>
      </div>
    </article>
  );
}

export function ContestantDirectory({
  contestants,
  eventSlug,
  resultsVisible = true,
}: {
  contestants: PublicContestant[];
  eventSlug: string;
  resultsVisible?: boolean;
}) {
  const tPub = useTranslations('publicPages');
  const allKey = '__ALL__';
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState(allKey);
  const categories = [allKey, ...Array.from(new Set(contestants.map((x) => x.category)))];
  const filtered = useMemo(
    () =>
      contestants.filter(
        (x) =>
          (category === allKey || x.category === category) &&
          x.name.toLowerCase().includes(search.toLowerCase()),
      ),
    [search, category, contestants],
  );

  return (
    <>
      <div className="directory-tools">
        <label>
          <Search size={18} />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={tPub('searchContestant')}
          />
        </label>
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
      </div>
      {filtered.length ? (
        <div className="contestant-grid">
          {filtered.map((x) => (
            <ContestantCard
              key={x.id}
              contestant={x}
              eventSlug={eventSlug}
              resultsVisible={resultsVisible}
            />
          ))}
        </div>
      ) : (
        <div className="empty-state">{tPub('noMatchingContestants')}</div>
      )}
    </>
  );
}
