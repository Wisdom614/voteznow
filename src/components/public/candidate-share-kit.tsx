'use client';

import {
  Check,
  Copy,
  Download,
  Image as ImageIcon,
  Link2,
  Loader2,
  MessageCircle,
  Send,
  Share2,
} from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { PromoKitSheet } from '@/components/public/promo-kit-sheet';
import type { AppLocale } from '@/lib/i18n/locale';
import {
  buildContestantCaptions,
  type PromoCaptionKey,
} from '@/lib/promo/captions';
import { safeDownloadFilename, type PosterFormat } from '@/lib/promo/poster-themes';
import styles from './candidate-profile.module.css';

export async function copyTextReliable(text: string): Promise<boolean> {
  if (typeof window === 'undefined') return false;

  if (navigator.clipboard && window.isSecureContext) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fall through to execCommand fallback.
    }
  }

  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.top = '-9999px';
    textarea.style.left = '-9999px';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    textarea.setSelectionRange(0, text.length);
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export function QuickShareTrigger({
  contestantId,
  contestantName,
  contestantNumber,
  eventSlug,
  eventTitle,
  pricePerVoteFcfa,
  contestantTerm,
  votePath,
  profilePath,
  variant = 'button',
  label,
}: {
  contestantId?: string;
  contestantName: string;
  contestantNumber: string;
  eventSlug?: string;
  eventTitle: string;
  pricePerVoteFcfa?: number | null;
  contestantTerm?: string | null;
  votePath: string;
  profilePath: string;
  variant?: 'button' | 'icon';
  label?: string;
}) {
  const tCand = useTranslations('candidate');
  const tCommon = useTranslations('common');
  const [copied, setCopied] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [origin, setOrigin] = useState('');

  useEffect(() => {
    setOrigin(window.location.origin);
  }, []);

  const canOpenSheet = Boolean(contestantId && eventSlug);
  const targetPath = profilePath || votePath;
  const targetUrl = origin ? `${origin}${targetPath}` : targetPath;
  const shareText = tCand('rallyText', {
    name: contestantName,
    number: contestantNumber,
    event: eventTitle,
  });
  const whatsappHref = `https://wa.me/?text=${encodeURIComponent(`${shareText} ${targetUrl}`)}`;

  const handleQuickShare = async () => {
    if (canOpenSheet) {
      setSheetOpen(true);
      return;
    }

    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: `${tCand('voteFor', { name: contestantName })} — ${eventTitle}`,
          text: shareText,
          url: targetUrl,
        });
        return;
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') {
          return;
        }
      }
    }

    if (variant === 'icon') {
      await handleCopy();
      return;
    }

    setMenuOpen((prev) => !prev);
  };

  const handleCopy = async () => {
    const ok = await copyTextReliable(targetUrl);
    if (ok) {
      setCopied(true);
      window.setTimeout(() => {
        setCopied(false);
        setMenuOpen(false);
      }, 1800);
    }
  };

  if (variant === 'icon') {
    return (
      <>
        <button
          type="button"
          className={styles.mobileShareBtn}
          onClick={handleQuickShare}
          aria-label={tCand('shareAria', { name: contestantName })}
          title={tCand('shareAria', { name: contestantName })}
        >
          {copied ? <Check size={18} /> : <Share2 size={18} />}
        </button>
        {canOpenSheet && (
          <PromoKitSheet
            open={sheetOpen}
            onClose={() => setSheetOpen(false)}
            contestantId={contestantId!}
            contestantName={contestantName}
            contestantNumber={contestantNumber}
            eventSlug={eventSlug!}
            eventTitle={eventTitle}
            pricePerVoteFcfa={pricePerVoteFcfa}
            contestantTerm={contestantTerm}
            votePath={votePath}
            profilePath={profilePath}
          />
        )}
      </>
    );
  }

  return (
    <div className={styles.quickShareWrap}>
      <button
        type="button"
        className="btn btn-secondary"
        aria-expanded={canOpenSheet ? sheetOpen : menuOpen}
        onClick={handleQuickShare}
      >
        {copied ? <Check size={17} /> : <Share2 size={17} />}
        <span>{copied ? tCommon('linkCopied') : label ?? tCand('shareToGetVotes')}</span>
      </button>
      {canOpenSheet ? (
        <PromoKitSheet
          open={sheetOpen}
          onClose={() => setSheetOpen(false)}
          contestantId={contestantId!}
          contestantName={contestantName}
          contestantNumber={contestantNumber}
          eventSlug={eventSlug!}
          eventTitle={eventTitle}
          pricePerVoteFcfa={pricePerVoteFcfa}
          contestantTerm={contestantTerm}
          votePath={votePath}
          profilePath={profilePath}
        />
      ) : (
        menuOpen && (
          <div className={styles.quickShareMenu} role="menu">
            <a
              href={whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className={`${styles.channelBtn} ${styles.channelWhatsapp}`}
              role="menuitem"
              onClick={() => setMenuOpen(false)}
            >
              <MessageCircle size={15} /> WhatsApp
            </a>
            <button
              type="button"
              className={styles.channelBtn}
              role="menuitem"
              onClick={handleCopy}
            >
              {copied ? <Check size={15} /> : <Copy size={15} />}
              {copied ? tCommon('copied') : tCand('copyLink')}
            </button>
          </div>
        )
      )}
    </div>
  );
}

export function CandidateShareKit({
  contestantId,
  contestantName,
  contestantNumber,
  eventSlug,
  eventTitle,
  pricePerVoteFcfa,
  contestantTerm,
  votePath,
  profilePath,
  compact = false,
}: {
  contestantId?: string;
  contestantName: string;
  contestantNumber: string;
  eventSlug?: string;
  eventTitle: string;
  pricePerVoteFcfa?: number | null;
  contestantTerm?: string | null;
  votePath: string;
  profilePath: string;
  compact?: boolean;
}) {
  const locale = (useLocale() === 'fr' ? 'fr' : 'en') as AppLocale;
  const tCand = useTranslations('candidate');
  const tCommon = useTranslations('common');
  const [origin, setOrigin] = useState('');
  const [canNativeShare, setCanNativeShare] = useState(false);
  const [tab, setTab] = useState<'poster' | 'captions'>(
    contestantId && eventSlug ? 'poster' : 'captions',
  );
  const [format, setFormat] = useState<PosterFormat>('story');
  const [captionKey, setCaptionKey] = useState<PromoCaptionKey>('rally');
  const [mode, setMode] = useState<'vote' | 'profile'>('vote');
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedMsg, setCopiedMsg] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [savedPoster, setSavedPoster] = useState(false);

  useEffect(() => {
    setOrigin(window.location.origin);
    setCanNativeShare(typeof navigator !== 'undefined' && typeof navigator.share === 'function');
  }, []);

  const hasPoster = Boolean(contestantId && eventSlug);
  const firstName = contestantName.split(' ')[0] || contestantName;
  const activePath = mode === 'vote' ? votePath : profilePath;
  const activeUrl = origin ? `${origin}${activePath}` : activePath;
  const captions = buildContestantCaptions({
    locale,
    name: contestantName,
    number: contestantNumber,
    eventTitle,
    pricePerVoteFcfa,
    url: activeUrl,
    term: contestantTerm,
  });
  const rallyText = captions[captionKey];
  const fullMessage = rallyText;

  const posterPreviewUrl = hasPoster
    ? `/api/promo/contestant/${encodeURIComponent(contestantId!)}?format=${format}&lang=${locale}&eventSlug=${encodeURIComponent(eventSlug!)}`
    : '';
  const posterDownloadUrl = hasPoster ? `${posterPreviewUrl}&download=1` : '';

  const whatsappHref = `https://wa.me/?text=${encodeURIComponent(fullMessage)}`;
  const facebookHref = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(activeUrl)}`;
  const xHref = `https://twitter.com/intent/tweet?text=${encodeURIComponent(fullMessage.split('\n')[0] || fullMessage)}&url=${encodeURIComponent(activeUrl)}`;

  const handleCopyLink = async () => {
    const ok = await copyTextReliable(activeUrl);
    if (ok) {
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2500);
    }
  };

  const handleCopyMessage = async () => {
    const ok = await copyTextReliable(fullMessage);
    if (ok) {
      setCopiedMsg(true);
      window.setTimeout(() => setCopiedMsg(false), 2500);
    }
  };

  const handleDownloadPoster = async () => {
    if (!posterDownloadUrl) return;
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
      setSavedPoster(true);
      window.setTimeout(() => setSavedPoster(false), 2400);
    } catch {
      window.open(posterDownloadUrl, '_blank', 'noopener,noreferrer');
    } finally {
      setDownloading(false);
    }
  };

  const handleNativeShare = async () => {
    if (typeof navigator === 'undefined' || typeof navigator.share !== 'function') return;
    try {
      await navigator.share({
        title: `${tCand('voteFor', { name: contestantName })} — ${eventTitle}`,
        text: rallyText,
        url: activeUrl,
      });
    } catch {
      // User dismissed share sheet.
    }
  };

  if (compact) {
    return (
      <div className={styles.shareCompact}>
        <p className={styles.shareCompactTitle}>{tCand('helpGetVotes', { name: firstName })}</p>
        <div className={styles.shareCompactRow}>
          <a
            href={whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            className={`${styles.channelBtn} ${styles.channelWhatsapp}`}
          >
            <MessageCircle size={16} /> WhatsApp
          </a>
          <button type="button" className={styles.channelBtn} onClick={handleCopyLink}>
            {copiedLink ? <Check size={16} /> : <Link2 size={16} />}
            {copiedLink ? tCommon('copied') : tCand('copyLink')}
          </button>
          {canNativeShare && (
            <button type="button" className={styles.channelBtn} onClick={handleNativeShare}>
              <Share2 size={16} /> {tCand('moreApps')}
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <section
      id="share-candidate"
      className={`${styles.shareCard} profile-surface-card`}
      aria-label={tCand('shareAria', { name: contestantName })}
    >
      <div className={styles.shareHead}>
        <div>
          <h2>{tCand('shareHeading', { name: firstName })}</h2>
          <p>{tCand('shareSubtitle')}</p>
        </div>
        {hasPoster && (
          <div className={styles.modeToggle} role="tablist" aria-label={tCand('promoKitTitle')}>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'poster'}
              className={tab === 'poster' ? styles.modeActive : ''}
              onClick={() => setTab('poster')}
            >
              <ImageIcon size={13} style={{ verticalAlign: '-2px', marginRight: 5 }} />
              {tCand('promoTabPoster')}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'captions'}
              className={tab === 'captions' ? styles.modeActive : ''}
              onClick={() => setTab('captions')}
            >
              {tCand('promoTabCaptions')}
            </button>
          </div>
        )}
      </div>

      {hasPoster && tab === 'poster' ? (
        <div style={{ display: 'grid', gap: 12 }}>
          <div className={styles.modeToggle} role="tablist" style={{ maxWidth: 'none' }}>
            <button
              type="button"
              role="tab"
              aria-selected={format === 'story'}
              className={format === 'story' ? styles.modeActive : ''}
              onClick={() => setFormat('story')}
            >
              {tCand('formatStory')}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={format === 'square'}
              className={format === 'square' ? styles.modeActive : ''}
              onClick={() => setFormat('square')}
            >
              {tCand('formatSquare')}
            </button>
          </div>

          <div
            style={{
              background: '#f4f1ea',
              border: '1px solid #e8e3d9',
              borderRadius: 12,
              padding: 14,
              display: 'grid',
              placeItems: 'center',
            }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              key={posterPreviewUrl}
              src={posterPreviewUrl}
              alt={`${contestantName} ${format}`}
              style={{
                width: format === 'story' ? 'auto' : 'min(260px, 100%)',
                height: format === 'story' ? 300 : 'auto',
                aspectRatio: format === 'story' ? '9 / 16' : '1 / 1',
                objectFit: 'cover',
                borderRadius: 9,
                boxShadow: '0 10px 26px rgba(15,23,42,0.18)',
                display: 'block',
              }}
            />
          </div>

          <button
            type="button"
            className="btn btn-primary"
            style={{ width: '100%' }}
            disabled={downloading}
            onClick={() => void handleDownloadPoster()}
          >
            {downloading ? (
              <Loader2 size={16} />
            ) : savedPoster ? (
              <Check size={16} />
            ) : (
              <Download size={16} />
            )}
            {downloading
              ? tCand('downloadingPoster')
              : savedPoster
                ? tCand('posterSaved')
                : tCand('downloadPoster')}
          </button>
        </div>
      ) : (
        <>
          <div className={styles.modeToggle} role="tablist" aria-label={tCand('chooseDestAria')} style={{ marginBottom: 12 }}>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'vote'}
              className={mode === 'vote' ? styles.modeActive : ''}
              onClick={() => {
                setMode('vote');
                setCopiedLink(false);
                setCopiedMsg(false);
              }}
            >
              {tCand('directVoteLink')}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'profile'}
              className={mode === 'profile' ? styles.modeActive : ''}
              onClick={() => {
                setMode('profile');
                setCopiedLink(false);
                setCopiedMsg(false);
              }}
            >
              {tCand('profileLink')}
            </button>
          </div>

          <div className={styles.urlBox}>
            <input
              type="text"
              readOnly
              value={activeUrl}
              aria-label={tCand('shareUrlAria')}
              onFocus={(e) => e.currentTarget.select()}
            />
            <button type="button" className={styles.copyBtn} onClick={handleCopyLink}>
              {copiedLink ? <Check size={15} /> : <Copy size={15} />}
              {copiedLink ? tCommon('copiedBang') : tCand('copyLink')}
            </button>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 12 }} role="tablist">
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
                className={styles.channelBtn}
                style={{
                  minHeight: 32,
                  padding: '0 12px',
                  fontSize: 11.5,
                  borderRadius: 999,
                  background: captionKey === key ? '#101827' : undefined,
                  color: captionKey === key ? '#fff' : undefined,
                  borderColor: captionKey === key ? '#101827' : undefined,
                }}
                onClick={() => {
                  setCaptionKey(key);
                  setCopiedMsg(false);
                }}
              >
                {label}
              </button>
            ))}
          </div>

          <div className={styles.channelGrid}>
            <a
              href={whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className={`${styles.channelBtn} ${styles.channelWhatsapp}`}
            >
              <MessageCircle size={16} /> WhatsApp
            </a>
            <a
              href={facebookHref}
              target="_blank"
              rel="noopener noreferrer"
              className={`${styles.channelBtn} ${styles.channelFacebook}`}
            >
              <Send size={15} /> Facebook
            </a>
            <a
              href={xHref}
              target="_blank"
              rel="noopener noreferrer"
              className={styles.channelBtn}
            >
              <span className={styles.xMark} aria-hidden="true">𝕏</span> {tCand('postOnX')}
            </a>
            <button type="button" className={styles.channelBtn} onClick={handleCopyMessage}>
              {copiedMsg ? <Check size={15} /> : <Copy size={15} />}
              {copiedMsg ? tCand('messageCopied') : tCand('copyMessage')}
            </button>
            {canNativeShare && (
              <button type="button" className={styles.channelBtn} onClick={handleNativeShare}>
                <Share2 size={15} /> {tCand('moreApps')}
              </button>
            )}
          </div>

          <div className={styles.rallyPreview}>
            <span>{tCand('readyCaption')}</span>
            <p style={{ whiteSpace: 'pre-line' }}>{fullMessage}</p>
          </div>
        </>
      )}
    </section>
  );
}
