'use client';

import Link from 'next/link';
import { ArrowRight, Check, Copy, Crown, Download, MessageCircle, Trophy } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { copyTextReliable } from '@/components/public/candidate-share-kit';
import { optimizeCloudinaryUrl } from '@/lib/cloudinary/url';
import { formatNumber, formatShortDate, type AppLocale } from '@/lib/i18n/locale';
import type { PublicContestant, PublicEvent } from '@/lib/services/public-data';
import { resolveOfficialWinners } from '@/lib/utils/event-lifecycle';
import { formatContestantNumber, formatOrdinalRank } from '@/lib/utils/ranking';
import { buildWinnerAnnouncementWhatsappMessage } from '@/lib/utils/whatsapp';
import styles from './official-winners-showcase.module.css';

function initialsOf(name: string): string {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

export function OfficialWinnersShowcase({
  event,
  contestants,
  compact = false,
}: {
  event: PublicEvent;
  contestants: PublicContestant[];
  compact?: boolean;
}) {
  const locale = (useLocale() === 'fr' ? 'fr' : 'en') as AppLocale;
  const tPub = useTranslations('publicPages');
  const tCommon = useTranslations('common');
  const [origin, setOrigin] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setOrigin(window.location.origin);
  }, []);

  const { champions, runnersUp, hasTieForFirst } = resolveOfficialWinners(
    contestants,
    event.announcedWinnerIds,
  );

  if (champions.length === 0) return null;

  const totalVotes = Math.max(
    event.totalVotes || 0,
    contestants.reduce((sum, item) => sum + (item.votes ?? 0), 0),
  );
  const eventPath = `/events/${event.slug}#winners`;
  const shareUrl = origin ? `${origin}${eventPath}` : eventPath;
  const shareMessage = buildWinnerAnnouncementWhatsappMessage({
    locale,
    eventTitle: event.title,
    winnerNames: champions.map((c) => c.name),
    note: event.winnerAnnouncementNote,
    eventUrl: shareUrl,
  });
  const whatsappHref = `https://wa.me/?text=${encodeURIComponent(shareMessage)}`;

  const handleCopyLink = async () => {
    const ok = await copyTextReliable(shareUrl);
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    }
  };

  return (
    <section
      id="winners"
      className={`${compact ? styles.sectionCompact : styles.section} site-wrap`}
      aria-label={tPub('officialWinnersOverline')}
    >
      <div className={styles.card}>
        <div className={styles.glow} aria-hidden="true" />

        <div className={styles.head}>
          <span className={styles.kicker}>
            <Crown size={13} />
            {tPub('officialWinnersOverline')}
          </span>
          <h2 className={styles.title}>{event.title}</h2>
          {event.winnersAnnouncedAt && (
            <p className={styles.dateLine}>
              {tPub('announcedOn', { date: formatShortDate(event.winnersAnnouncedAt, locale) })}
            </p>
          )}
          {event.winnerAnnouncementNote && (
            <blockquote className={styles.note}>“{event.winnerAnnouncementNote}”</blockquote>
          )}
        </div>

        <div
          className={`${styles.championsGrid} ${hasTieForFirst ? styles.championsGridTie : ''}`}
        >
          {champions.map((winner) => {
            const votes = winner.votes ?? 0;
            const sharePct = totalVotes > 0 ? Math.round((votes / totalVotes) * 100) : 0;
            const profileHref = `/events/${event.slug}/contestants/${winner.slug}`;
            return (
              <article key={winner.id} className={styles.championCard}>
                <div className={styles.portraitWrap} style={{ background: winner.color }}>
                  {winner.photoUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={optimizeCloudinaryUrl(winner.photoUrl, 'thumb')}
                      alt={winner.name}
                      className={styles.portraitImg}
                      loading="lazy"
                      decoding="async"
                    />
                  ) : (
                    initialsOf(winner.name)
                  )}
                </div>

                <div className={styles.championCopy}>
                  <span className={styles.winnerPill}>
                    <Trophy size={12} />
                    {hasTieForFirst ? tPub('coWinnersBadge') : tPub('officialWinnerBadge')}
                  </span>
                  <h3 className={styles.championName}>{winner.name}</h3>
                  <p className={styles.championMeta}>
                    {formatContestantNumber(winner.number, locale)}
                    {winner.category ? ` · ${winner.category}` : ''}
                  </p>
                  <div className={styles.championStats}>
                    <strong>
                      {formatNumber(votes, locale)}{' '}
                      {votes === 1 ? tCommon('voteSingular') : tCommon('votes')}
                    </strong>
                    {totalVotes > 0 && <span>{tPub('shareOfVotes', { pct: sharePct })}</span>}
                  </div>
                  <Link href={profileHref} className={styles.profileLink}>
                    {tPub('viewProfile')} <ArrowRight size={14} />
                  </Link>
                </div>
              </article>
            );
          })}
        </div>

        {event.winnerDisplayMode !== 'champion' && runnersUp.length > 0 && (
          <div className={styles.runnersWrap}>
            <h3 className={styles.runnersHeading}>{tPub('runnersUpHeading')}</h3>
            <div className={styles.runnersGrid}>
              {runnersUp.map((runner, idx) => {
                const votes = runner.votes ?? 0;
                const displayRank = runner.rank ?? idx + champions.length + 1;
                return (
                  <Link
                    key={runner.id}
                    href={`/events/${event.slug}/contestants/${runner.slug}`}
                    className={styles.runnerCard}
                  >
                    <span className={styles.runnerAvatar} style={{ background: runner.color }}>
                      {runner.photoUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={optimizeCloudinaryUrl(runner.photoUrl, 'avatar')}
                          alt={runner.name}
                          className={styles.portraitImg}
                          loading="lazy"
                          decoding="async"
                        />
                      ) : (
                        initialsOf(runner.name)
                      )}
                    </span>
                    <div className={styles.runnerCopy}>
                      <b>{runner.name}</b>
                      <small>
                        {formatContestantNumber(runner.number, locale)} ·{' '}
                        {formatNumber(votes, locale)} {tCommon('votes')}
                      </small>
                    </div>
                    <span className={styles.runnerRank}>
                      {formatOrdinalRank(displayRank, locale)}
                    </span>
                  </Link>
                );
              })}
            </div>
          </div>
        )}

        <div className={styles.shareBar}>
          <a
            href={whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            className={styles.whatsappBtn}
          >
            <MessageCircle size={16} />
            {tPub('shareWinnersCta')}
          </a>
          <button type="button" className={styles.copyBtn} onClick={handleCopyLink}>
            {copied ? <Check size={15} /> : <Copy size={15} />}
            {copied ? tCommon('linkCopied') : tPub('copyWinnersLink')}
          </button>
          <a
            href={`/api/promo/event/${encodeURIComponent(event.id)}?variant=winner&format=story&lang=${locale}&download=1`}
            className={styles.copyBtn}
            download
          >
            <Download size={15} />
            {tPub('downloadWinnerPoster')}
          </a>
        </div>
      </div>
    </section>
  );
}
