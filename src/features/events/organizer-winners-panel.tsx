'use client';

import Link from 'next/link';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  CircleAlert,
  Copy,
  Crown,
  Download,
  Lock,
  MessageCircle,
  RefreshCw,
  RotateCcw,
  Save,
  Trophy,
} from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useCallback, useEffect, useRef, useState } from 'react';
import { copyTextReliable } from '@/components/public/candidate-share-kit';
import { optimizeCloudinaryUrl } from '@/lib/cloudinary/url';
import { formatNumber, formatShortDate, type AppLocale } from '@/lib/i18n/locale';
import {
  getEventVotingPhase,
  isStopDatePassed,
  resolveOfficialWinners,
} from '@/lib/utils/event-lifecycle';
import { formatContestantNumber, formatOrdinalRank } from '@/lib/utils/ranking';
import { buildWinnerAnnouncementWhatsappMessage } from '@/lib/utils/whatsapp';
import type { ContestantDocument, EventDocument, WinnerDisplayMode } from '@/types/domain';
import styles from '@/app/(organizer)/organizer/organizer-page.module.css';

function initialsOf(name: string): string {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('');
}

export function OrganizerWinnersPanel({
  event,
  contestants,
  onEventUpdated,
}: {
  event: EventDocument;
  contestants: ContestantDocument[];
  onEventUpdated: (updated: EventDocument) => void;
}) {
  const locale = (useLocale() === 'fr' ? 'fr' : 'en') as AppLocale;
  const t = useTranslations('organizer');
  const tCommon = useTranslations('common');

  const [origin, setOrigin] = useState('');
  const [pendingCount, setPendingCount] = useState<number | null>(null);
  const [loadingStatus, setLoadingStatus] = useState(false);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  const [note, setNote] = useState(event.winnerAnnouncementNote ?? '');
  const [displayMode, setDisplayMode] = useState<WinnerDisplayMode>(
    event.winnerDisplayMode === 'champion' ? 'champion' : 'podium',
  );
  const [confirmClose, setConfirmClose] = useState(false);
  const [confirmPublish, setConfirmPublish] = useState(false);
  const [confirmUnpublish, setConfirmUnpublish] = useState(false);
  const [copiedMsg, setCopiedMsg] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const onEventUpdatedRef = useRef(onEventUpdated);
  onEventUpdatedRef.current = onEventUpdated;
  const inFlightRef = useRef(false);

  useEffect(() => {
    setOrigin(window.location.origin);
  }, []);

  useEffect(() => {
    setNote(event.winnerAnnouncementNote ?? '');
    setDisplayMode(event.winnerDisplayMode === 'champion' ? 'champion' : 'podium');
    setConfirmClose(false);
    setConfirmPublish(false);
    setConfirmUnpublish(false);
  }, [event.id, event.winnerAnnouncementNote, event.winnerDisplayMode]);

  const loadStatus = useCallback(
    async (syncEvent = false) => {
      if (inFlightRef.current) return;
      inFlightRef.current = true;
      setLoadingStatus(true);
      try {
        const response = await fetch(`/api/events/${event.id}/winners`, { cache: 'no-store' });
        const payload = (await response.json().catch(() => ({}))) as {
          pendingTransactionCount?: number;
          event?: EventDocument;
        };
        if (response.ok) {
          setPendingCount(Number(payload.pendingTransactionCount ?? 0));
          if (syncEvent && payload.event) {
            onEventUpdatedRef.current(payload.event);
          }
        }
      } finally {
        inFlightRef.current = false;
        setLoadingStatus(false);
      }
    },
    [event.id],
  );

  useEffect(() => {
    let cancelled = false;
    setLoadingStatus(true);
    fetch(`/api/events/${event.id}/winners`, { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((payload: { pendingTransactionCount?: number } | null) => {
        if (!cancelled && payload) {
          setPendingCount(Number(payload.pendingTransactionCount ?? 0));
        }
      })
      .catch(() => {
        // Keep last known value if request fails transiently.
      })
      .finally(() => {
        if (!cancelled) {
          setLoadingStatus(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [event.id]);

  const phase = getEventVotingPhase(event);
  const stopPassed = isStopDatePassed(event.closesAt);
  const { champions, runnersUp, podium, hasTieForFirst } = resolveOfficialWinners(
    contestants,
    phase === 'announced' ? event.announcedWinnerIds : undefined,
  );
  const totalVotes = Math.max(
    event.totalVotes || 0,
    contestants.reduce((sum, c) => sum + (c.votes ?? 0), 0),
  );

  const liveWinnersPath =
    event.status === 'active' ? '/#winners' : `/events/${event.slug}#winners`;
  const liveWinnersUrl = origin ? `${origin}${liveWinnersPath}` : liveWinnersPath;
  const shareMessage = buildWinnerAnnouncementWhatsappMessage({
    locale,
    eventTitle: event.title,
    winnerNames: champions.map((c) => c.name),
    note,
    eventUrl: liveWinnersUrl,
  });
  const whatsappHref = `https://wa.me/?text=${encodeURIComponent(shareMessage)}`;

  const runAction = async (body: Record<string, unknown>, okMessage: string) => {
    setFeedback(null);
    setBusyAction(String(body.action));
    try {
      const response = await fetch(`/api/events/${event.id}/winners`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const payload = (await response.json().catch(() => ({}))) as {
        event?: EventDocument;
        error?: string;
      };
      if (!response.ok || !payload.event) {
        setFeedback({ kind: 'err', text: payload.error ?? 'Could not update closing state.' });
        return;
      }
      onEventUpdated(payload.event);
      setConfirmClose(false);
      setConfirmPublish(false);
      setConfirmUnpublish(false);
      setFeedback({ kind: 'ok', text: okMessage });
    } catch {
      setFeedback({ kind: 'err', text: 'Network error. Please try again.' });
    } finally {
      setBusyAction(null);
    }
  };

  const handleCopyAnnouncement = async () => {
    const ok = await copyTextReliable(shareMessage);
    if (ok) {
      setCopiedMsg(true);
      window.setTimeout(() => setCopiedMsg(false), 2200);
    }
  };

  const handleCopyLink = async () => {
    const ok = await copyTextReliable(liveWinnersUrl);
    if (ok) {
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2200);
    }
  };

  return (
    <div style={{ display: 'grid', gap: 16 }}>
      {feedback && (
        <div
          role={feedback.kind === 'err' ? 'alert' : 'status'}
          className={feedback.kind === 'ok' ? styles.savedNote : styles.errorNote}
          style={{ marginTop: 0 }}
        >
          {feedback.kind === 'ok' ? <CheckCircle2 size={16} /> : <CircleAlert size={16} />}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Section 1: Voting Status & Closing Controls */}
      <section className={styles.card} style={{ marginTop: 0 }}>
        <div className={styles.cardHeader}>
          <div>
            <p className="overline" style={{ marginBottom: 6 }}>
              {t('winnersOverline')}
            </p>
            <h2>
              {t('winnersHeadingLead')} <em>{t('winnersHeadingEm')}</em>
            </h2>
          </div>
          <span
            className={`${styles.badge} ${
              phase === 'announced'
                ? ''
                : phase === 'closed'
                  ? styles.badgePending
                  : styles.badgeMuted
            }`}
          >
            {phase === 'announced'
              ? t('phaseAnnouncedLabel')
              : phase === 'closed'
                ? t('phaseClosedLabel')
                : t('phaseOpenLabel')}
          </span>
        </div>

        <div className={styles.winnerStatusGrid}>
          <div>
            <span>{t('closingDateLabel')}</span>
            <b>{event.closesAt ? formatShortDate(event.closesAt, locale) : t('noStopDate')}</b>
          </div>
          <div>
            <span>{t('confirmedVotesLabel')}</span>
            <b>{formatNumber(totalVotes, locale)}</b>
          </div>
          <div>
            <span>{t('pendingPaymentsLabel')}</span>
            <b>{pendingCount === null ? '—' : formatNumber(pendingCount, locale)}</b>
          </div>
        </div>

        {pendingCount !== null && pendingCount > 0 && (
          <div className={styles.kycBanner}>
            <span>
              <AlertTriangle size={15} style={{ verticalAlign: 'middle', marginRight: 6 }} />
              {t('pendingPaymentsWarning', { count: pendingCount })}
            </span>
            <button
              type="button"
              className={styles.secondaryBtn}
              disabled={loadingStatus}
              onClick={() => void loadStatus(true)}
            >
              <RefreshCw size={13} /> {t('refreshStatus')}
            </button>
          </div>
        )}

        <div className={styles.winnerControlRow}>
          {phase === 'open' && event.status === 'active' && !confirmClose && (
            <button
              type="button"
              className={styles.secondaryBtn}
              disabled={Boolean(busyAction)}
              onClick={() => setConfirmClose(true)}
            >
              <Lock size={14} /> {t('closeVotingNow')}
            </button>
          )}

          {confirmClose && (
            <div className={styles.winnerConfirmBox}>
              <p>{t('confirmCloseVotingBody')}</p>
              <div className={styles.rowActionGroup}>
                <button
                  type="button"
                  className={styles.secondaryBtn}
                  onClick={() => setConfirmClose(false)}
                >
                  {tCommon('cancel')}
                </button>
                <button
                  type="button"
                  className={styles.dangerBtn}
                  disabled={busyAction === 'close_voting'}
                  onClick={() =>
                    void runAction({ action: 'close_voting' }, t('phaseClosedLabel'))
                  }
                >
                  <Lock size={13} /> {t('closeVotingNow')}
                </button>
              </div>
            </div>
          )}

          {phase === 'closed' && event.status === 'active' && (
            stopPassed ? (
              <small style={{ color: '#647182', fontSize: 12.5 }}>
                {t('reopenBlockedStopDate')}
              </small>
            ) : (
              <button
                type="button"
                className={styles.secondaryBtn}
                disabled={Boolean(busyAction)}
                onClick={() =>
                  void runAction({ action: 'reopen_voting' }, t('phaseOpenLabel'))
                }
              >
                <RotateCcw size={14} /> {t('reopenVoting')}
              </button>
            )
          )}

          <button
            type="button"
            className={styles.secondaryBtn}
            disabled={loadingStatus}
            onClick={() => void loadStatus(true)}
          >
            <RefreshCw size={13} /> {t('refreshStatus')}
          </button>
        </div>
      </section>

      {/* Section 2: Winner Preview & Announcement Form */}
      <section className={styles.card} style={{ marginTop: 0 }}>
        <div className={styles.cardHeader}>
          <h2>{t('winnerPreviewTitle')}</h2>
          {hasTieForFirst && (
            <span className={`${styles.badge} ${styles.badgePending}`}>
              {t('tieForFirstNotice')}
            </span>
          )}
        </div>

        {contestants.length === 0 ? (
          <p style={{ fontSize: 13.5, color: '#647182', margin: 0 }}>
            {t('noContestantsToAnnounce')}
          </p>
        ) : (
          <>
            <div className={styles.winnerPreviewList}>
              {podium.map((person, idx) => {
                const isChamp = champions.some((c) => c.id === person.id);
                const rank = isChamp ? 1 : idx + 1;
                const displayRank =
                  !isChamp && runnersUp.length > 0
                    ? Math.max(2, idx + 1 - (champions.length - 1))
                    : rank;
                return (
                  <div
                    key={person.id}
                    className={`${styles.winnerPreviewRow} ${
                      isChamp ? styles.winnerPreviewChamp : ''
                    }`}
                  >
                    <span className={styles.winnerPreviewAvatar} style={{ background: person.color }}>
                      {person.photoUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={optimizeCloudinaryUrl(person.photoUrl, 'avatar')}
                          alt={person.name}
                          loading="lazy"
                          decoding="async"
                        />
                      ) : (
                        initialsOf(person.name)
                      )}
                    </span>
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <b>
                        {isChamp && (
                          <Crown
                            size={13}
                            style={{ verticalAlign: '-2px', marginRight: 5, color: '#b45309' }}
                          />
                        )}
                        {person.name}
                      </b>
                      <small>
                        {formatContestantNumber(person.number, locale)} ·{' '}
                        {formatNumber(person.votes ?? 0, locale)} {tCommon('votes')}
                      </small>
                    </div>
                    <span className={styles.badge}>
                      {isChamp
                        ? formatOrdinalRank(1, locale)
                        : formatOrdinalRank(displayRank, locale)}
                    </span>
                  </div>
                );
              })}
            </div>

            <div className={styles.field} style={{ marginTop: 18 }}>
              <span>{t('displayModeLabel')}</span>
              <div className={styles.modeGrid}>
                <button
                  type="button"
                  className={`${styles.modeCard} ${
                    displayMode === 'podium' ? styles.modeCardActive : ''
                  }`}
                  onClick={() => setDisplayMode('podium')}
                >
                  <b>
                    <Trophy size={14} style={{ verticalAlign: '-2px', marginRight: 5 }} />
                    {t('modePodium')}
                  </b>
                  <span>{t('modePodiumDesc')}</span>
                </button>
                <button
                  type="button"
                  className={`${styles.modeCard} ${
                    displayMode === 'champion' ? styles.modeCardActive : ''
                  }`}
                  onClick={() => setDisplayMode('champion')}
                >
                  <b>
                    <Crown size={14} style={{ verticalAlign: '-2px', marginRight: 5 }} />
                    {t('modeChampion')}
                  </b>
                  <span>{t('modeChampionDesc')}</span>
                </button>
              </div>
            </div>

            <label className={styles.field} style={{ marginTop: 14 }}>
              {t('announcementNoteLabel')}
              <textarea
                rows={3}
                maxLength={400}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder={t('announcementNotePlaceholder')}
              />
              <small>{note.length}/400</small>
            </label>

            {phase !== 'announced' && event.resultVisibility === 'hidden' && (
              <div className={styles.kycBanner}>
                <span>
                  <CircleAlert size={15} style={{ verticalAlign: 'middle', marginRight: 6 }} />
                  {t('hiddenRevealNotice')}
                </span>
              </div>
            )}

            {phase !== 'announced' ? (
              <div style={{ marginTop: 16 }}>
                {!confirmPublish ? (
                  <button
                    type="button"
                    className={styles.primaryBtn}
                    disabled={Boolean(busyAction)}
                    onClick={() => setConfirmPublish(true)}
                  >
                    <Crown size={15} /> {t('publishWinnersCta')}
                  </button>
                ) : (
                  <div className={styles.winnerConfirmBox}>
                    <div>
                      <b style={{ display: 'block', marginBottom: 4, color: '#101827' }}>
                        {t('confirmPublishTitle')}
                      </b>
                      <p>
                        {t('confirmPublishBody', {
                          winners: champions.map((c) => c.name).join(', '),
                          votes: formatNumber(totalVotes, locale),
                        })}
                      </p>
                    </div>
                    <div className={styles.rowActionGroup}>
                      <button
                        type="button"
                        className={styles.secondaryBtn}
                        onClick={() => setConfirmPublish(false)}
                      >
                        {tCommon('cancel')}
                      </button>
                      <button
                        type="button"
                        className={styles.primaryBtn}
                        disabled={busyAction === 'announce_winners'}
                        onClick={() =>
                          void runAction(
                            {
                              action: 'announce_winners',
                              note: note.trim() || null,
                              displayMode,
                            },
                            t('winnersLiveBanner'),
                          )
                        }
                      >
                        <Crown size={14} />{' '}
                        {busyAction === 'announce_winners'
                          ? tCommon('saving')
                          : t('confirmPublishBtn')}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className={styles.rowActionGroup} style={{ marginTop: 16 }}>
                <button
                  type="button"
                  className={styles.primaryBtn}
                  disabled={Boolean(busyAction)}
                  onClick={() =>
                    void runAction(
                      {
                        action: 'update_announcement',
                        note: note.trim() || null,
                        displayMode,
                      },
                      tCommon('saved'),
                    )
                  }
                >
                  <Save size={14} /> {t('updateAnnouncementBtn')}
                </button>
                {!confirmUnpublish ? (
                  <button
                    type="button"
                    className={styles.dangerBtn}
                    disabled={Boolean(busyAction)}
                    onClick={() => setConfirmUnpublish(true)}
                  >
                    {t('unpublishAnnouncementBtn')}
                  </button>
                ) : (
                  <div className={styles.winnerConfirmBox} style={{ width: '100%' }}>
                    <p>{t('confirmUnpublishBody')}</p>
                    <div className={styles.rowActionGroup}>
                      <button
                        type="button"
                        className={styles.secondaryBtn}
                        onClick={() => setConfirmUnpublish(false)}
                      >
                        {tCommon('cancel')}
                      </button>
                      <button
                        type="button"
                        className={styles.dangerBtn}
                        disabled={busyAction === 'retract_announcement'}
                        onClick={() =>
                          void runAction(
                            { action: 'retract_announcement' },
                            t('phaseClosedLabel'),
                          )
                        }
                      >
                        {t('unpublishAnnouncementBtn')}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </section>

      {/* Section 3: Share Official Announcement */}
      {phase === 'announced' && champions.length > 0 && (
        <section className={styles.card} style={{ marginTop: 0 }}>
          <div className={styles.kycBannerOk} style={{ marginTop: 0, marginBottom: 14 }}>
            <span>
              <CheckCircle2 size={15} style={{ verticalAlign: 'middle', marginRight: 6 }} />
              <b>{t('winnersLiveBanner')}</b>
            </span>
            <Link href={liveWinnersPath} style={{ fontWeight: 800, color: '#0f5d4d' }}>
              {t('viewLiveWinners')} <ArrowRight size={13} style={{ verticalAlign: '-2px' }} />
            </Link>
          </div>

          <h3 style={{ margin: '0 0 10px', fontSize: 15, color: '#101827' }}>
            {t('shareAnnouncementTitle')}
          </h3>
          <div
            style={{
              padding: '12px 14px',
              borderRadius: 10,
              background: '#faf8f4',
              border: '1px solid #e2ddd2',
              fontSize: 13,
              lineHeight: 1.55,
              whiteSpace: 'pre-wrap',
              color: '#334155',
              marginBottom: 12,
            }}
          >
            {shareMessage}
          </div>

          <div className={styles.applyShareActions}>
            <a
              href={whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className={styles.whatsappMiniBtn}
            >
              <MessageCircle size={15} /> {t('shareOnWhatsapp')}
            </a>
            <button
              type="button"
              className={styles.secondaryBtn}
              onClick={handleCopyAnnouncement}
            >
              {copiedMsg ? <Check size={14} /> : <Copy size={14} />}
              {copiedMsg ? t('announcementCopied') : t('copyAnnouncement')}
            </button>
            <button type="button" className={styles.secondaryBtn} onClick={handleCopyLink}>
              {copiedLink ? <Check size={14} /> : <Copy size={14} />}
              {copiedLink ? tCommon('linkCopied') : t('copyLink')}
            </button>
            <a
              href={`/api/promo/event/${encodeURIComponent(event.id)}?variant=winner&format=story&lang=${locale}&download=1`}
              className={styles.secondaryBtn}
              download
            >
              <Download size={14} /> {t('downloadWinnerStory')}
            </a>
            <a
              href={`/api/promo/event/${encodeURIComponent(event.id)}?variant=winner&format=square&lang=${locale}&download=1`}
              className={styles.secondaryBtn}
              download
            >
              <Download size={14} /> {t('downloadWinnerSquare')}
            </a>
          </div>
        </section>
      )}
    </div>
  );
}
