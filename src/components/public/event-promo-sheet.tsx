'use client';

import {
  Check,
  Copy,
  Download,
  Link2,
  Loader2,
  MessageCircle,
  Printer,
  Share2,
  X,
} from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { copyTextReliable } from '@/components/public/candidate-share-kit';
import { DEFAULT_PUBLIC_APP_ORIGIN } from '@/lib/app-origin';
import { optimizeCloudinaryUrl } from '@/lib/cloudinary/url';
import { formatShortDate, type AppLocale } from '@/lib/i18n/locale';
import {
  buildEventBroadcastCaptions,
  buildOrganizerSendKitWhatsappMessage,
  type EventBroadcastKey,
} from '@/lib/promo/captions';
import { safeEventPosterFilename } from '@/lib/promo/poster-themes';
import { formatContestantNumber } from '@/lib/utils/ranking';
import styles from './event-promo-sheet.module.css';

type HubTab = 'posters' | 'send-kits';
type AssetKey = 'launch' | 'countdown' | 'standings' | 'venue-a4';
type SocialFormat = 'story' | 'square';

export interface EventPromoSheetContestant {
  id: string;
  name: string;
  number: string;
  photoUrl?: string | null;
}

function initialsOf(name: string): string {
  return (
    name
      .split(/\s+/)
      .filter((part) => /[a-zA-Z0-9\u00C0-\u024F]/.test(part))
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? '')
      .join('') || 'VZ'
  );
}

export function EventPromoSheet({
  open,
  onClose,
  eventId,
  eventSlug,
  eventTitle,
  organizerName,
  pricePerVoteFcfa,
  contestantCount,
  closesAt,
  contestants = [],
  resultsVisible = true,
}: {
  open: boolean;
  onClose: () => void;
  eventId: string;
  eventSlug: string;
  eventTitle: string;
  organizerName?: string | null;
  pricePerVoteFcfa: number;
  contestantCount: number;
  closesAt?: string | null;
  contestants?: EventPromoSheetContestant[];
  resultsVisible?: boolean;
}) {
  const locale = (useLocale() === 'fr' ? 'fr' : 'en') as AppLocale;
  const t = useTranslations('organizer');
  const tCand = useTranslations('candidate');
  const tCommon = useTranslations('common');

  const [origin, setOrigin] = useState('');
  const [hubTab, setHubTab] = useState<HubTab>('posters');
  const [asset, setAsset] = useState<AssetKey>('launch');
  const [socialFormat, setSocialFormat] = useState<SocialFormat>('story');
  const [captionKey, setCaptionKey] = useState<EventBroadcastKey>('launch');
  const [imgLoading, setImgLoading] = useState(true);
  const [downloading, setDownloading] = useState(false);
  const [savedFlag, setSavedFlag] = useState(false);
  const [sharingImg, setSharingImg] = useState(false);
  const [copiedCaption, setCopiedCaption] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [sentIds, setSentIds] = useState<Record<string, boolean>>({});

  const storageKey = `voteznow:sent-kits:${eventId}`;

  useEffect(() => {
    setOrigin(window.location.origin);
  }, []);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(storageKey);
      if (raw) {
        const parsed = JSON.parse(raw) as unknown;
        if (parsed && typeof parsed === 'object') {
          setSentIds(parsed as Record<string, boolean>);
        }
      } else {
        setSentIds({});
      }
    } catch {
      setSentIds({});
    }
  }, [storageKey]);

  const persistSentIds = (next: Record<string, boolean>) => {
    setSentIds(next);
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(next));
    } catch {
      // Ignore storage quota / private mode failures.
    }
  };

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose]);

  useEffect(() => {
    if (open && hubTab === 'posters') setImgLoading(true);
  }, [open, hubTab, asset, socialFormat, locale, eventId]);

  if (!open) return null;

  const isA4 = asset === 'venue-a4';
  const query = new URLSearchParams({ variant: asset, lang: locale });
  if (!isA4) query.set('format', socialFormat);

  const previewUrl = `/api/promo/event/${encodeURIComponent(eventId)}?${query.toString()}`;
  const downloadUrl = `${previewUrl}&download=1`;
  const filename = safeEventPosterFilename(eventSlug, asset, socialFormat);
  const resolvedOrigin = origin || DEFAULT_PUBLIC_APP_ORIGIN;
  const eventPageUrl = `${resolvedOrigin}/events/${encodeURIComponent(eventSlug)}`;
  const closesAtLabel = closesAt ? formatShortDate(closesAt, locale) : null;

  const captions = buildEventBroadcastCaptions({
    locale,
    eventTitle,
    organizerName,
    pricePerVoteFcfa,
    contestantCount: Math.max(contestantCount, contestants.length),
    closesAtLabel,
    url: eventPageUrl,
  });
  const activeCaption = captions[captionKey];
  const whatsappHref = `https://wa.me/?text=${encodeURIComponent(activeCaption)}`;

  const totalKits = contestants.length;
  const sentCount = contestants.reduce((acc, c) => acc + (sentIds[c.id] ? 1 : 0), 0);
  const sentPct = totalKits > 0 ? Math.round((sentCount / totalKits) * 100) : 0;

  const tipText =
    asset === 'venue-a4'
      ? t('eventPromoA4Tip')
      : asset === 'countdown'
        ? t('eventPromoCountdownTip')
        : asset === 'standings'
          ? t('eventPromoStandingsTip')
          : t('eventPromoSocialTip');

  const handleDownload = async () => {
    setDownloading(true);
    try {
      const res = await fetch(downloadUrl);
      if (!res.ok) throw new Error('DOWNLOAD_FAILED');
      const blob = await res.blob();
      const objectUrl = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = objectUrl;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1500);
      setSavedFlag(true);
      window.setTimeout(() => setSavedFlag(false), 2400);
    } catch {
      window.open(downloadUrl, '_blank', 'noopener,noreferrer');
    } finally {
      setDownloading(false);
    }
  };

  const handlePrintA4 = () => {
    const iframe = document.createElement('iframe');
    iframe.setAttribute('aria-hidden', 'true');
    iframe.style.position = 'fixed';
    iframe.style.right = '0';
    iframe.style.bottom = '0';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    document.body.appendChild(iframe);

    const cleanup = () => {
      window.setTimeout(() => {
        iframe.remove();
      }, 1500);
    };

    const doc = iframe.contentDocument;
    const win = iframe.contentWindow;
    if (!doc || !win) {
      iframe.remove();
      window.open(previewUrl, '_blank', 'noopener,noreferrer');
      return;
    }

    const style = doc.createElement('style');
    style.textContent =
      '@page{size:A4 portrait;margin:0}html,body{margin:0;padding:0;background:#fff;display:flex;justify-content:center;align-items:center}img{width:210mm;height:297mm;object-fit:contain;display:block}';
    doc.head.appendChild(style);
    doc.title = `${eventTitle} - A4 QR`;

    const img = doc.createElement('img');
    img.alt = eventTitle;
    img.addEventListener('load', () => {
      win.focus();
      win.print();
      cleanup();
    });
    img.addEventListener('error', () => {
      iframe.remove();
      window.open(previewUrl, '_blank', 'noopener,noreferrer');
    });
    img.src = previewUrl;
    doc.body.appendChild(img);
  };

  const handleSharePoster = async () => {
    if (typeof navigator === 'undefined' || typeof navigator.share !== 'function') {
      window.open(whatsappHref, '_blank', 'noopener,noreferrer');
      return;
    }
    setSharingImg(true);
    try {
      const res = await fetch(previewUrl);
      if (res.ok) {
        const blob = await res.blob();
        const file = new File([blob], filename, { type: 'image/png' });
        if (typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] })) {
          await navigator.share({
            files: [file],
            title: eventTitle,
            text: activeCaption,
          });
          return;
        }
      }
      await navigator.share({
        title: eventTitle,
        text: activeCaption,
        url: eventPageUrl,
      });
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return;
    } finally {
      setSharingImg(false);
    }
  };

  const handleCopyCaption = async () => {
    const ok = await copyTextReliable(activeCaption);
    if (ok) {
      setCopiedCaption(true);
      window.setTimeout(() => setCopiedCaption(false), 2200);
    }
  };

  const handleCopyLink = async () => {
    const ok = await copyTextReliable(eventPageUrl);
    if (ok) {
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2200);
    }
  };

  const toggleSent = (id: string) => {
    const next = { ...sentIds, [id]: !sentIds[id] };
    persistSentIds(next);
  };

  const markSent = (id: string) => {
    if (sentIds[id]) return;
    persistSentIds({ ...sentIds, [id]: true });
  };

  return (
    <div
      className={styles.backdrop}
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={styles.panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby="event-promo-sheet-title"
      >
        <div className={styles.handle} aria-hidden="true" />
        <header className={styles.header}>
          <div className={styles.titleWrap}>
            <h2 id="event-promo-sheet-title">{t('eventPromoTitle')}</h2>
            <p>{eventTitle}</p>
          </div>
          <button
            type="button"
            className={styles.closeBtn}
            onClick={onClose}
            aria-label={tCommon('close')}
          >
            <X size={20} />
          </button>
        </header>

        {/* Top-level 2-Tab Hub */}
        <div className={styles.hubTabsWrap}>
          <div className={styles.hubTabs} role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={hubTab === 'posters'}
              className={hubTab === 'posters' ? styles.hubTabActive : ''}
              onClick={() => setHubTab('posters')}
            >
              {t('eventPromoHubPosters')}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={hubTab === 'send-kits'}
              className={hubTab === 'send-kits' ? styles.hubTabActive : ''}
              onClick={() => setHubTab('send-kits')}
            >
              {t('eventPromoHubSendKits', { count: totalKits })}
            </button>
          </div>
        </div>

        <div className={styles.body}>
          {hubTab === 'posters' ? (
            <>
              {/* Horizontal scrollable asset chip rail — mobile friendly on 360px */}
              <div className={styles.assetRail} role="tablist" aria-label={t('eventPromoTitle')}>
                {(
                  [
                    ['launch', t('eventPromoTabLaunch')],
                    ['countdown', t('eventPromoTabCountdown')],
                    ['standings', t('eventPromoTabStandings')],
                    ['venue-a4', t('eventPromoTabA4')],
                  ] as const
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    role="tab"
                    aria-selected={asset === key}
                    className={`${styles.assetChip} ${
                      asset === key ? styles.assetChipActive : ''
                    }`}
                    onClick={() => {
                      setAsset(key);
                      if (key === 'countdown' || key === 'standings') {
                        setCaptionKey('final');
                      } else if (key === 'launch') {
                        setCaptionKey('launch');
                      }
                    }}
                  >
                    {label}
                  </button>
                ))}
              </div>

              {!isA4 && (
                <div className={styles.formatRow} role="tablist" aria-label={t('eventPromoTabStory')}>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={socialFormat === 'story'}
                    className={socialFormat === 'story' ? styles.formatActive : ''}
                    onClick={() => setSocialFormat('story')}
                  >
                    {t('eventPromoTabStory')}
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={socialFormat === 'square'}
                    className={socialFormat === 'square' ? styles.formatActive : ''}
                    onClick={() => setSocialFormat('square')}
                  >
                    {t('eventPromoTabSquare')}
                  </button>
                </div>
              )}

              <div className={styles.previewStage}>
                {imgLoading && (
                  <div className={styles.previewLoading}>
                    <Loader2 size={20} className={styles.spin} />
                    <span>{tCand('posterGenerating')}</span>
                  </div>
                )}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  key={previewUrl}
                  src={previewUrl}
                  alt={`${eventTitle} ${asset}`}
                  className={
                    isA4
                      ? styles.previewA4
                      : socialFormat === 'square'
                        ? styles.previewSquare
                        : styles.previewStory
                  }
                  onLoad={() => setImgLoading(false)}
                  onError={() => setImgLoading(false)}
                />
              </div>

              <p className={styles.tip}>{tipText}</p>

              {asset === 'standings' && !resultsVisible && (
                <p className={styles.privacyNote}>{t('eventPromoStandingsHiddenNote')}</p>
              )}

              <div className={styles.captionsCard}>
                <div className={styles.captionChips} role="tablist">
                  {(
                    [
                      ['launch', t('eventPromoBroadcastLaunch')],
                      ['midway', t('eventPromoBroadcastMidway')],
                      ['final', t('eventPromoBroadcastFinal')],
                    ] as const
                  ).map(([key, label]) => (
                    <button
                      key={key}
                      type="button"
                      role="tab"
                      aria-selected={captionKey === key}
                      className={`${styles.captionChip} ${
                        captionKey === key ? styles.captionChipActive : ''
                      }`}
                      onClick={() => {
                        setCaptionKey(key);
                        setCopiedCaption(false);
                      }}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                <p className={styles.captionPreview}>{activeCaption}</p>

                <div className={styles.utilRow}>
                  <a
                    href={whatsappHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={styles.whatsappBtn}
                  >
                    <MessageCircle size={15} /> WhatsApp
                  </a>
                  <button
                    type="button"
                    className={styles.utilBtn}
                    onClick={() => void handleCopyCaption()}
                  >
                    {copiedCaption ? <Check size={15} /> : <Copy size={15} />}
                    {copiedCaption ? tCommon('copied') : tCand('copyMessage')}
                  </button>
                  <button
                    type="button"
                    className={styles.utilBtn}
                    onClick={() => void handleCopyLink()}
                  >
                    {copiedLink ? <Check size={15} /> : <Link2 size={15} />}
                    {copiedLink ? tCommon('copied') : tCand('copyLink')}
                  </button>
                </div>
              </div>
            </>
          ) : (
            <div className={styles.kitsSection}>
              <p className={styles.kitsIntro}>{t('eventPromoSendKitsIntro')}</p>

              {totalKits === 0 ? (
                <p className={styles.kitsEmpty}>{t('eventPromoSendKitsEmpty')}</p>
              ) : (
                <>
                  <div className={styles.progressWrap}>
                    <div className={styles.progressHead}>
                      <span>
                        {t('eventPromoSendKitsProgress', {
                          sent: sentCount,
                          total: totalKits,
                        })}
                      </span>
                      <strong>{sentPct}%</strong>
                    </div>
                    <div className={styles.progressTrack} aria-hidden="true">
                      <div
                        className={styles.progressFill}
                        style={{ width: `${sentPct}%` }}
                      />
                    </div>
                  </div>

                  <ul className={styles.kitList}>
                    {contestants.map((c) => {
                      const isSent = Boolean(sentIds[c.id]);
                      const numLabel = formatContestantNumber(c.number, locale);
                      const voteUrl = `${resolvedOrigin}/vote/${encodeURIComponent(c.id)}`;
                      const posterUrl = `${resolvedOrigin}/api/promo/contestant/${encodeURIComponent(c.id)}?format=story&lang=${locale}`;
                      const waMsg = buildOrganizerSendKitWhatsappMessage({
                        locale,
                        contestantName: c.name,
                        contestantNumber: c.number,
                        eventTitle,
                        voteUrl,
                        posterUrl,
                      });
                      const waHref = `https://wa.me/?text=${encodeURIComponent(waMsg)}`;

                      return (
                        <li
                          key={c.id}
                          className={`${styles.kitRow} ${isSent ? styles.kitRowSent : ''}`}
                        >
                          <div className={styles.kitAvatar}>
                            {c.photoUrl ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={optimizeCloudinaryUrl(c.photoUrl, 'thumb')}
                                alt={c.name}
                                loading="lazy"
                              />
                            ) : (
                              initialsOf(c.name)
                            )}
                          </div>

                          <div className={styles.kitMeta}>
                            <div className={styles.kitName}>{c.name}</div>
                            <div className={styles.kitSub}>
                              <span>{numLabel}</span>
                              {isSent && (
                                <span className={styles.sentPill}>
                                  <Check size={11} /> {t('eventPromoSentBadge')}
                                </span>
                              )}
                            </div>
                          </div>

                          <div className={styles.kitActions}>
                            <button
                              type="button"
                              className={`${styles.checkBtn} ${
                                isSent ? styles.checkBtnDone : ''
                              }`}
                              onClick={() => toggleSent(c.id)}
                              aria-label={
                                isSent
                                  ? t('eventPromoMarkUnsent')
                                  : t('eventPromoMarkSent')
                              }
                            >
                              <Check size={17} />
                            </button>
                            <a
                              href={waHref}
                              target="_blank"
                              rel="noopener noreferrer"
                              className={styles.sendWaBtn}
                              onClick={() => markSent(c.id)}
                            >
                              <MessageCircle size={15} />
                              <span>{t('eventPromoSendWhatsapp')}</span>
                            </a>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                </>
              )}
            </div>
          )}
        </div>

        {/* Sticky Thumb-Zone Footer for Posters & QR */}
        {hubTab === 'posters' && (
          <footer className={styles.stickyFooter}>
            <button
              type="button"
              className={styles.downloadBtn}
              disabled={downloading}
              onClick={() => void handleDownload()}
            >
              {downloading ? (
                <Loader2 size={17} className={styles.spin} />
              ) : savedFlag ? (
                <Check size={17} />
              ) : (
                <Download size={17} />
              )}
              {downloading
                ? tCand('downloadingPoster')
                : savedFlag
                  ? tCand('posterSaved')
                  : tCand('downloadPoster')}
            </button>

            {isA4 ? (
              <button
                type="button"
                className={styles.secondaryActionBtn}
                onClick={handlePrintA4}
              >
                <Printer size={17} />
                {t('eventPromoPrintA4')}
              </button>
            ) : (
              <button
                type="button"
                className={styles.secondaryActionBtn}
                disabled={sharingImg}
                onClick={() => void handleSharePoster()}
              >
                {sharingImg ? (
                  <Loader2 size={17} className={styles.spin} />
                ) : (
                  <Share2 size={16} />
                )}
                {tCand('sharePosterImage')}
              </button>
            )}
          </footer>
        )}
      </div>
    </div>
  );
}
