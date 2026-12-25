'use client';

import Link from 'next/link';
import { Search, Trophy, ArrowRight } from 'lucide-react';
import { useMemo, useState } from 'react';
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
        <p>CONTESTANT {contestant.number}</p>
        <h3>{contestant.name}</h3>
        <span>
          {resultsVisible && contestant.votes !== null
            ? `${contestant.votes.toLocaleString()} votes`
            : 'Results hidden'}
        </span>
        <div>
          <Link href={`/events/${eventSlug}/contestants/${contestant.slug}`}>Profile</Link>
          <Link className="card-vote" href={`/vote/${contestant.id}`}>
            Vote <ArrowRight size={14} />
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
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const categories = ['All', ...Array.from(new Set(contestants.map((x) => x.category)))];
  const filtered = useMemo(
    () =>
      contestants.filter(
        (x) =>
          (category === 'All' || x.category === category) &&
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
            placeholder="Search a contestant"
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
              {x}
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
        <div className="empty-state">No contestants match that search.</div>
      )}
    </>
  );
}
