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
import { formatShortDate, type AppLocale } from '@/lib/i18n/locale';
import {
  buildEventBroadcastCaptions,
  type EventBroadcastKey,
} from '@/lib/promo/captions';
import { safeEventPosterFilename } from '@/lib/promo/poster-themes';
import styles from './event-promo-sheet.module.css';

type PromoMode = 'story' | 'square' | 'venue-a4';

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
}) {
  const locale = (useLocale() === 'fr' ? 'fr' : 'en') as AppLocale;
  const t = useTranslations('organizer');
  const tCand = useTranslations('candidate');
  const tCommon = useTranslations('common');

  const [origin, setOrigin] = useState('');
  const [mode, setMode] = useState<PromoMode>('story');
  const [captionKey, setCaptionKey] = useState<EventBroadcastKey>('launch');
  const [imgLoading, setImgLoading] = useState(true);
  const [downloading, setDownloading] = useState(false);
  const [savedFlag, setSavedFlag] = useState(false);
  const [sharingImg, setSharingImg] = useState(false);
  const [copiedCaption, setCopiedCaption] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  useEffect(() => {
    setOrigin(window.location.origin);
  }, []);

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
    if (open) setImgLoading(true);
  }, [open, mode, locale, eventId]);

  if (!open) return null;

  const isA4 = mode === 'venue-a4';
  const variant = isA4 ? 'venue-a4' : 'launch';
  const format = mode === 'square' ? 'square' : 'story';
  const query = new URLSearchParams({ variant, lang: locale });
  if (!isA4) query.set('format', format);

  const previewUrl = `/api/promo/event/${encodeURIComponent(eventId)}?${query.toString()}`;
  const downloadUrl = `${previewUrl}&download=1`;
  const filename = safeEventPosterFilename(eventSlug, variant, format);
  const eventPageUrl = `${origin || 'https://voteznow.vercel.app'}/events/${encodeURIComponent(eventSlug)}`;
  const closesAtLabel = closesAt ? formatShortDate(closesAt, locale) : null;

  const captions = buildEventBroadcastCaptions({
    locale,
    eventTitle,
    organizerName,
    pricePerVoteFcfa,
    contestantCount,
    closesAtLabel,
    url: eventPageUrl,
  });
  const activeCaption = captions[captionKey];
  const whatsappHref = `https://wa.me/?text=${encodeURIComponent(activeCaption)}`;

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
    const win = window.open('', '_blank', 'noopener,noreferrer');
    if (!win) {
      window.open(previewUrl, '_blank', 'noopener,noreferrer');
      return;
    }
    const safeTitle = eventTitle.replace(/[<>&"]/g, '');
    win.document.write(
      `<!doctype html><html><head><title>${safeTitle} - A4 QR</title><style>@page{size:A4 portrait;margin:0}html,body{margin:0;padding:0;background:#fff;display:flex;justify-content:center;align-items:center}img{width:210mm;height:297mm;object-fit:contain;display:block}</style></head><body><img src="${previewUrl}" alt="${safeTitle}" onload="window.print()" /></body></html>`,
    );
    win.document.close();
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
            <X size={18} />
          </button>
        </header>

        <div className={styles.body}>
          <div className={styles.modeTabs} role="tablist">
            {(
              [
                ['story', t('eventPromoTabStory')],
                ['square', t('eventPromoTabSquare')],
                ['venue-a4', t('eventPromoTabA4')],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={mode === key}
                className={mode === key ? styles.modeActive : ''}
                onClick={() => setMode(key)}
              >
                {label}
              </button>
            ))}
          </div>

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
              alt={`${eventTitle} ${mode}`}
              className={
                mode === 'square'
                  ? styles.previewSquare
                  : mode === 'venue-a4'
                    ? styles.previewA4
                    : styles.previewStory
              }
              onLoad={() => setImgLoading(false)}
              onError={() => setImgLoading(false)}
            />
          </div>

          <p className={styles.tip}>
            {isA4 ? t('eventPromoA4Tip') : t('eventPromoSocialTip')}
          </p>

          <div className={styles.primaryActions}>
            <button
              type="button"
              className={styles.downloadBtn}
              disabled={downloading}
              onClick={() => void handleDownload()}
            >
              {downloading ? (
                <Loader2 size={16} className={styles.spin} />
              ) : savedFlag ? (
                <Check size={16} />
              ) : (
                <Download size={16} />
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
                <Printer size={16} />
                {t('eventPromoPrintA4')}
              </button>
            ) : (
              <button
                type="button"
                className={styles.secondaryActionBtn}
                disabled={sharingImg}
                onClick={() => void handleSharePoster()}
              >
                {sharingImg ? <Loader2 size={16} className={styles.spin} /> : <Share2 size={15} />}
                {tCand('sharePosterImage')}
              </button>
            )}
          </div>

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
                <MessageCircle size={14} /> WhatsApp
              </a>
              <button type="button" className={styles.utilBtn} onClick={() => void handleCopyCaption()}>
                {copiedCaption ? <Check size={14} /> : <Copy size={14} />}
                {copiedCaption ? tCommon('copied') : tCand('copyMessage')}
              </button>
              <button type="button" className={styles.utilBtn} onClick={() => void handleCopyLink()}>
                {copiedLink ? <Check size={14} /> : <Link2 size={14} />}
                {copiedLink ? tCommon('copied') : tCand('copyLink')}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
