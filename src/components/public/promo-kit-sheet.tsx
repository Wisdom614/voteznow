'use client';

import {
  Check,
  Copy,
  Download,
  Link2,
  Loader2,
  MessageCircle,
  Send,
  Share2,
  X,
} from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { copyTextReliable } from '@/components/public/candidate-share-kit';
import type { AppLocale } from '@/lib/i18n/locale';
import {
  buildContestantCaptions,
  buildOrganizerSendKitWhatsappMessage,
  type PromoCaptionKey,
} from '@/lib/promo/captions';
import { safeDownloadFilename, type PosterFormat } from '@/lib/promo/poster-themes';
import { formatContestantNumber } from '@/lib/utils/ranking';
import styles from './promo-kit-sheet.module.css';

export function PromoKitSheet({
  open,
  onClose,
  contestantId,
  contestantName,
  contestantNumber,
  eventSlug,
  eventTitle,
  pricePerVoteFcfa,
  contestantTerm,
  votePath,
  profilePath,
  organizerMode = false,
}: {
  open: boolean;
  onClose: () => void;
  contestantId: string;
  contestantName: string;
  contestantNumber: string;
  eventSlug: string;
  eventTitle: string;
  pricePerVoteFcfa?: number | null;
  contestantTerm?: string | null;
  votePath: string;
  profilePath: string;
  organizerMode?: boolean;
}) {
  const locale = (useLocale() === 'fr' ? 'fr' : 'en') as AppLocale;
  const tCand = useTranslations('candidate');
  const tCommon = useTranslations('common');

  const [origin, setOrigin] = useState('');
  const [format, setFormat] = useState<PosterFormat>('story');
  const [captionKey, setCaptionKey] = useState<PromoCaptionKey>('rally');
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
  }, [open, format, locale, contestantId]);

  if (!open) return null;

  const posterQuery = `format=${format}&lang=${locale}&eventSlug=${encodeURIComponent(eventSlug)}`;
  const posterPreviewUrl = `/api/promo/contestant/${encodeURIComponent(contestantId)}?${posterQuery}`;
  const posterDownloadUrl = `${posterPreviewUrl}&download=1`;
  const absolutePosterStoryUrl = `${origin || 'https://voteznow.vercel.app'}/api/promo/contestant/${encodeURIComponent(
    contestantId,
  )}?format=story&lang=${locale}&eventSlug=${encodeURIComponent(eventSlug)}`;
  const targetUrl = origin ? `${origin}${votePath || profilePath}` : votePath || profilePath;

  const captions = buildContestantCaptions({
    locale,
    name: contestantName,
    number: contestantNumber,
    eventTitle,
    pricePerVoteFcfa,
    url: targetUrl,
    term: contestantTerm,
  });
  const activeCaption = captions[captionKey];
  const whatsappHref = `https://wa.me/?text=${encodeURIComponent(activeCaption)}`;
  const organizerKitHref = `https://wa.me/?text=${encodeURIComponent(
    buildOrganizerSendKitWhatsappMessage({
      locale,
      contestantName,
      contestantNumber,
      eventTitle,
      voteUrl: targetUrl,
      posterUrl: absolutePosterStoryUrl,
    }),
  )}`;

  const handleDownload = async () => {
    setDownloading(true);
    try {
      const response = await fetch(posterDownloadUrl);
      if (!response.ok) throw new Error('DOWNLOAD_FAILED');
      const blob = await response.blob();
      const objectUrl = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = objectUrl;
      link.download = safeDownloadFilename(contestantNumber, contestantName, format, locale);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1500);
      setSavedFlag(true);
      window.setTimeout(() => setSavedFlag(false), 2400);
    } catch {
      window.open(posterDownloadUrl, '_blank', 'noopener,noreferrer');
    } finally {
      setDownloading(false);
    }
  };

  const handleSharePosterImage = async () => {
    if (typeof navigator === 'undefined' || typeof navigator.share !== 'function') {
      window.open(whatsappHref, '_blank', 'noopener,noreferrer');
      return;
    }

    setSharingImg(true);
    try {
      const response = await fetch(posterPreviewUrl);
      if (response.ok) {
        const blob = await response.blob();
        const file = new File(
          [blob],
          safeDownloadFilename(contestantNumber, contestantName, format, locale),
          { type: 'image/png' },
        );
        if (typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] })) {
          await navigator.share({
            files: [file],
            title: contestantName,
            text: activeCaption,
          });
          return;
        }
      }
      await navigator.share({
        title: contestantName,
        text: activeCaption,
        url: targetUrl,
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
    const ok = await copyTextReliable(targetUrl);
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
        aria-labelledby="promo-kit-sheet-title"
      >
        <div className={styles.handle} aria-hidden="true" />
        <header className={styles.header}>
          <div className={styles.titleWrap}>
            <h2 id="promo-kit-sheet-title">{tCand('promoKitTitle')}</h2>
            <div className={styles.titleMeta}>
              <span className={styles.numPill}>
                {formatContestantNumber(contestantNumber, locale)}
              </span>
              <span>{contestantName}</span>
            </div>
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
          <div className={styles.formatToggle} role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={format === 'story'}
              className={format === 'story' ? styles.formatActive : ''}
              onClick={() => setFormat('story')}
            >
              {tCand('formatStory')}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={format === 'square'}
              className={format === 'square' ? styles.formatActive : ''}
              onClick={() => setFormat('square')}
            >
              {tCand('formatSquare')}
            </button>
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
              key={posterPreviewUrl}
              src={posterPreviewUrl}
              alt={`${contestantName} ${format}`}
              className={format === 'story' ? styles.previewImgStory : styles.previewImgSquare}
              onLoad={() => setImgLoading(false)}
              onError={() => setImgLoading(false)}
            />
          </div>
          <p className={styles.saveTip}>{tCand('posterSaveTip')}</p>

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
            <button
              type="button"
              className={styles.shareImgBtn}
              disabled={sharingImg}
              onClick={() => void handleSharePosterImage()}
            >
              {sharingImg ? <Loader2 size={16} className={styles.spin} /> : <Share2 size={15} />}
              {tCand('sharePosterImage')}
            </button>
          </div>

          <div className={styles.captionsCard}>
            <div className={styles.captionChips} role="tablist">
              {(
                [
                  ['launch', tCand('captionLaunch')],
                  ['rally', tCand('captionRally')],
                  ['final', tCand('captionFinal')],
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
                style={{ minHeight: 40, fontSize: 12, padding: '0 8px' }}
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

          {organizerMode && (
            <div className={styles.orgKitRow}>
              <a
                href={organizerKitHref}
                target="_blank"
                rel="noopener noreferrer"
                className={styles.whatsappBtn}
                style={{ width: '100%' }}
              >
                <Send size={15} /> {tCand('sendKitToContestant')}
              </a>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
