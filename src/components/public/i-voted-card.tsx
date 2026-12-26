'use client';

import Link from 'next/link';
import {
  Check,
  ChevronDown,
  Copy,
  Download,
  Loader2,
  MessageCircle,
  Pencil,
  Plus,
  Share2,
} from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useState, type CSSProperties } from 'react';
import { copyTextReliable } from '@/components/public/candidate-share-kit';
import {
  carrierLabel,
  type CameroonCarrier,
} from '@/lib/constants/cameroon-carriers';
import { optimizeCloudinaryUrl } from '@/lib/cloudinary/url';
import { formatFcfa, formatNumber, type AppLocale } from '@/lib/i18n/locale';
import {
  buildIVotedShareMessage,
  sanitizeVoterDisplayName,
} from '@/lib/promo/captions';
import {
  POSTER_THEMES,
  safeIVotedFilename,
} from '@/lib/promo/poster-themes';
import { formatContestantNumber } from '@/lib/utils/ranking';
import type { EventTemplateKey } from '@/types/domain';
import styles from './i-voted-card.module.css';

function initialsOf(name: string): string {
  return (
    name
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? '')
      .join('') || 'VZ'
  );
}

function truncateRef(id: string): string {
  if (id.length <= 14) return `#${id}`;
  return `#${id.slice(0, 6)}…${id.slice(-4)}`;
}

function formatLocalDisplay(digits: string): string {
  const parts: string[] = [];
  if (digits.length > 0) parts.push(digits.slice(0, 3));
  if (digits.length > 3) parts.push(digits.slice(3, 6));
  if (digits.length > 6) parts.push(digits.slice(6, 9));
  return parts.join(' ');
}

export function IVotedCard({
  transactionId,
  eventTemplate = 'royal',
  eventTitle,
  contestantId,
  contestantName,
  contestantNumber,
  contestantCategory,
  contestantCity,
  contestantPhotoUrl,
  contestantColor,
  votes,
  amountFcfa,
  paymentMethod,
  localPhone,
  initialVoterName,
  profilePath,
  onReset,
}: {
  transactionId: string;
  eventTemplate?: EventTemplateKey;
  eventTitle: string;
  contestantId: string;
  contestantName: string;
  contestantNumber: string;
  contestantCategory?: string | null;
  contestantCity?: string | null;
  contestantPhotoUrl?: string | null;
  contestantColor?: string;
  votes: number;
  amountFcfa: number;
  paymentMethod: CameroonCarrier;
  localPhone?: string;
  initialVoterName?: string | null;
  profilePath: string;
  onReset: () => void;
}) {
  const locale = (useLocale() === 'fr' ? 'fr' : 'en') as AppLocale;
  const t = useTranslations('checkout');
  const tCommon = useTranslations('common');

  const [voterName, setVoterName] = useState<string>(() =>
    sanitizeVoterDisplayName(initialVoterName),
  );
  const [draftName, setDraftName] = useState<string>(() =>
    sanitizeVoterDisplayName(initialVoterName),
  );
  const [editingName, setEditingName] = useState(false);
  const [showVotes, setShowVotes] = useState(true);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [copiedRef, setCopiedRef] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savedFlag, setSavedFlag] = useState(false);

  const theme = POSTER_THEMES[eventTemplate] ?? POSTER_THEMES.royal;
  const numberLabel = formatContestantNumber(contestantNumber, locale);
  const subtitle = [contestantCategory?.trim(), contestantCity?.trim()]
    .filter(Boolean)
    .join(' · ');
  const displayVoterName = voterName || t('iVotedDefaultName');

  const baseVoteUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/vote/${encodeURIComponent(contestantId)}`
      : `https://voteznow.vercel.app${profilePath}`;

  const query = new URLSearchParams({
    lang: locale,
    showVotes: showVotes ? '1' : '0',
  });
  if (voterName) query.set('name', voterName);
  const cardApiUrl = `/api/promo/i-voted/${encodeURIComponent(transactionId)}?${query.toString()}`;
  const cardDownloadUrl = `${cardApiUrl}&download=1`;
  const filename = safeIVotedFilename(contestantNumber, contestantName, locale);

  const shareText = buildIVotedShareMessage({
    locale,
    voterName: voterName || null,
    contestantName,
    contestantNumber,
    eventTitle,
    votes,
    showVotes,
    url: baseVoteUrl,
  });
  const whatsappHref = `https://wa.me/?text=${encodeURIComponent(shareText)}`;

  const cardVars = {
    '--iv-bg': theme.bg,
    '--iv-glow': theme.glow,
    '--iv-ink': theme.ink,
    '--iv-muted': theme.muted,
    '--iv-accent': theme.accent,
    '--iv-accent-ink': theme.accentInk,
    '--iv-frame-bg': theme.frameBg,
    '--iv-frame-border': theme.frameBorder,
    '--iv-frame-outer': theme.frameOuterBorder,
    '--iv-frame-radius':
      theme.motif === 'arch' || theme.motif === 'sanctuary'
        ? '48px 48px 14px 14px'
        : '14px',
  } as CSSProperties;

  const commitName = () => {
    const next = sanitizeVoterDisplayName(draftName);
    setVoterName(next);
    setDraftName(next);
    setEditingName(false);
  };

  const triggerDownload = async () => {
    setSaving(true);
    try {
      const response = await fetch(cardDownloadUrl);
      if (!response.ok) throw new Error('DOWNLOAD_FAILED');
      const blob = await response.blob();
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
      window.open(cardDownloadUrl, '_blank', 'noopener,noreferrer');
    } finally {
      setSaving(false);
    }
  };

  const handleShareCard = async () => {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(15);
    }

    if (typeof navigator === 'undefined' || typeof navigator.share !== 'function') {
      await triggerDownload();
      return;
    }

    setSharing(true);
    try {
      const response = await fetch(cardApiUrl);
      if (response.ok) {
        const blob = await response.blob();
        const file = new File([blob], filename, { type: 'image/png' });
        if (typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] })) {
          await navigator.share({
            files: [file],
            title: eventTitle,
            text: shareText,
          });
          return;
        }
      }
      await navigator.share({
        title: eventTitle,
        text: shareText,
        url: baseVoteUrl,
      });
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return;
    } finally {
      setSharing(false);
    }
  };

  return (
    <div className={styles.wrap}>
      {/* Compact Verified Confirmation Strip */}
      <div className={styles.confirmStrip}>
        <span className={styles.checkCircle} aria-hidden="true">
          <Check size={22} strokeWidth={2.8} />
        </span>
        <div className={styles.confirmText}>
          <strong className={styles.confirmTitle}>
            {t('iVotedVotesConfirmed', {
              count: votes,
            })}
          </strong>
          <span className={styles.paidLine}>
            <i aria-hidden="true" />
            {formatFcfa(amountFcfa, locale)} · {t('paidBadge')}
          </span>
        </div>
      </div>

      {/* Live Theme-Matched "I Voted" Pass Card */}
      <section
        className={`${styles.passCard} ${theme.isLight ? styles.passCardLight : ''}`}
        style={cardVars}
        aria-label={t('iVotedBadge')}
      >
        <div className={styles.passGlow} aria-hidden="true" />
        <div className={styles.passSheen} aria-hidden="true" />

        <div className={styles.passTop}>
          <span className={styles.verifiedSeal}>
            <Check size={13} strokeWidth={3} />
            <span>
              {t('iVotedBadge')}
              {showVotes && votes > 0 ? ` · +${formatNumber(votes, locale)}` : ''}
            </span>
          </span>
          <span className={styles.eventLabel}>{eventTitle}</span>
        </div>

        {/* Prominent Mobile-First Voter Name Row */}
        <div className={styles.voterBlock}>
          {editingName ? (
            <form
              className={styles.inlineNameForm}
              onSubmit={(e) => {
                e.preventDefault();
                commitName();
              }}
            >
              <input
                type="text"
                maxLength={36}
                autoFocus
                value={draftName}
                onChange={(e) => setDraftName(e.target.value)}
                placeholder={t('iVotedNamePlaceholder')}
                aria-label={t('voterNameLabel')}
                className={styles.inlineNameInput}
              />
              <button type="submit" className={styles.inlineNameSave}>
                {t('iVotedSaveName')}
              </button>
            </form>
          ) : (
            <div className={styles.voterNameRow}>
              <h2 className={styles.voterName}>{displayVoterName}</h2>
              <button
                type="button"
                className={styles.editNameBtn}
                onClick={() => {
                  setDraftName(voterName);
                  setEditingName(true);
                }}
              >
                {voterName ? <Pencil size={12} /> : <Plus size={12} />}
                <span>{voterName ? t('iVotedEditName') : t('iVotedAddName')}</span>
              </button>
            </div>
          )}

          <div className={styles.bridgeRow}>
            <span className={styles.bridgeLine} aria-hidden="true" />
            <span className={styles.bridgeText}>{t('iVotedJustVotedFor')}</span>
            <span className={styles.bridgeLine} aria-hidden="true" />
          </div>
        </div>

        {/* Properly Fitted Contestant Portrait Spotlight */}
        <div className={styles.contestantRow}>
          <div
            className={styles.portraitFrame}
            style={!contestantPhotoUrl ? { background: contestantColor || theme.frameBg } : undefined}
          >
            {contestantPhotoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={optimizeCloudinaryUrl(contestantPhotoUrl, 'card')}
                alt={contestantName}
                decoding="async"
              />
            ) : (
              <span className={styles.portraitInitials}>
                {initialsOf(contestantName)}
              </span>
            )}
          </div>

          <div className={styles.contestantMeta}>
            <span className={styles.numPill}>{numberLabel}</span>
            <b className={styles.contestantName}>{contestantName}</b>
            {subtitle && <span className={styles.contestantSub}>{subtitle}</span>}
            <span className={styles.brandStamp}>VotezNow</span>
          </div>
        </div>
      </section>

      {/* Privacy Toggle Chip */}
      <button
        type="button"
        className={styles.privacyToggle}
        role="switch"
        aria-checked={showVotes}
        onClick={() => setShowVotes((prev) => !prev)}
      >
        <span className={styles.switchTrack} aria-hidden="true">
          <span className={styles.switchThumb} />
        </span>
        <span>
          {t('iVotedShowVotes', { count: formatNumber(votes, locale) })}
        </span>
      </button>

      {/* Viral Share Encouragement + One-Tap Actions */}
      <div className={styles.shareSection}>
        <p className={styles.sharePrompt}>{t('iVotedSharePrompt')}</p>

        <button
          type="button"
          className={`btn btn-primary ${styles.sharePrimaryBtn}`}
          disabled={sharing}
          onClick={() => void handleShareCard()}
        >
          {sharing ? (
            <Loader2 size={17} className={styles.spin} />
          ) : (
            <Share2 size={17} />
          )}
          <span>{sharing ? t('iVotedPreparingCard') : t('iVotedShareCard')}</span>
        </button>

        <div className={styles.secondaryRow}>
          <button
            type="button"
            className={styles.saveBtn}
            disabled={saving}
            onClick={() => void triggerDownload()}
          >
            {saving ? (
              <Loader2 size={15} className={styles.spin} />
            ) : savedFlag ? (
              <Check size={15} />
            ) : (
              <Download size={15} />
            )}
            <span>{savedFlag ? t('iVotedSavedPng') : t('iVotedSavePng')}</span>
          </button>

          <a
            className={styles.whatsappBtn}
            href={whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
          >
            <MessageCircle size={15} />
            <span>WhatsApp</span>
          </a>
        </div>
      </div>

      {/* Collapsible Private Receipt Details */}
      <div className={styles.detailsWrap}>
        <button
          type="button"
          className={styles.detailsToggle}
          aria-expanded={detailsOpen}
          onClick={() => setDetailsOpen((prev) => !prev)}
        >
          <span>
            {t('iVotedReceiptDetails')} · {truncateRef(transactionId)}
          </span>
          <ChevronDown
            size={15}
            className={detailsOpen ? styles.chevronOpen : undefined}
          />
        </button>

        {detailsOpen && (
          <div className={styles.summaryBox}>
            <div className={styles.summaryRow}>
              <span>{t('receiptCarrierLabel')}</span>
              <b>
                {carrierLabel(paymentMethod)}
                {localPhone ? ` · ${formatLocalDisplay(localPhone)}` : ''}
              </b>
            </div>
            <div className={styles.summaryRow}>
              <span>{t('receiptEventLabel')}</span>
              <b>{eventTitle}</b>
            </div>
            <div className={styles.summaryRow}>
              <span>{t('receiptAmountLabel')}</span>
              <b>{formatFcfa(amountFcfa, locale)}</b>
            </div>
            <div className={styles.summaryRow}>
              <span>Ref</span>
              <button
                type="button"
                className={styles.refCopyBtn}
                aria-label={tCommon('copy')}
                onClick={async () => {
                  const ok = await copyTextReliable(transactionId);
                  if (ok) {
                    setCopiedRef(true);
                    window.setTimeout(() => setCopiedRef(false), 2000);
                  }
                }}
              >
                <span>{truncateRef(transactionId)}</span>
                {copiedRef ? <Check size={14} /> : <Copy size={14} />}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Quiet Navigation Footer */}
      <div className={styles.receiptLinks}>
        <Link href="/leaderboard">{t('viewLeaderboard')}</Link>
        <span aria-hidden="true">·</span>
        <button type="button" onClick={onReset}>
          {t('voteAgain')}
        </button>
      </div>
    </div>
  );
}
