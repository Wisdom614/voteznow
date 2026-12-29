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
import { DEFAULT_PUBLIC_APP_ORIGIN } from '@/lib/app-origin';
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
import { IVOTED_SIGNATURE_THEME } from '@/lib/promo/i-voted-themes';
import { safeIVotedFilename } from '@/lib/promo/poster-themes';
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

function buildSealPath(cx: number, cy: number, outerR: number, innerR: number, lobes = 18): string {
  const pts: string[] = [];
  const total = lobes * 2;
  for (let i = 0; i < total; i += 1) {
    const a = (Math.PI * 2 * i) / total - Math.PI / 2;
    const r = i % 2 === 0 ? outerR : innerR;
    pts.push(`${i === 0 ? 'M' : 'L'}${(cx + Math.cos(a) * r).toFixed(1)} ${(cy + Math.sin(a) * r).toFixed(1)}`);
  }
  return `${pts.join(' ')} Z`;
}

const MINI_CORNER_SEAL_PATH = buildSealPath(20, 20, 18, 15.2, 18);

export function IVotedCard({
  transactionId,
  eventTitle,
  contestantId,
  contestantName,
  contestantNumber,
  contestantCategory,
  contestantCity,
  contestantPhotoUrl,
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
  const [saveError, setSaveError] = useState<string | null>(null);

  const theme = IVOTED_SIGNATURE_THEME;
  const numberLabel = formatContestantNumber(contestantNumber, locale);
  const subtitle = [contestantCategory?.trim(), contestantCity?.trim()]
    .filter(Boolean)
    .join(' · ');
  const displayVoterName = voterName || t('iVotedDefaultName');

  const baseVoteUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/vote/${encodeURIComponent(contestantId)}`
      : `${DEFAULT_PUBLIC_APP_ORIGIN}${profilePath}`;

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

  const stageVars = {
    '--iv-backdrop': theme.backdrop,
    '--iv-notch': theme.notchColor,
    '--iv-ticket-bg': theme.ticketBg,
    '--iv-ticket-border': theme.ticketBorder,
    '--iv-divider': theme.ticketDivider,
    '--iv-ink': theme.ink,
    '--iv-muted': theme.muted,
    '--iv-gold': theme.gold,
    '--iv-gold-bright': theme.goldBright,
    '--iv-coral': theme.coral,
    '--iv-frame-bg': theme.portraitFrameBg,
    '--iv-frame-border': theme.portraitBorder,
  } as CSSProperties;

  const commitName = () => {
    const next = sanitizeVoterDisplayName(draftName);
    setVoterName(next);
    setDraftName(next);
    setEditingName(false);
  };

  const triggerDownload = async () => {
    setSaving(true);
    setSaveError(null);
    try {
      const response = await fetch(cardDownloadUrl);
      const contentType = response.headers.get('content-type') || '';
      if (!response.ok || !contentType.includes('image/')) {
        throw new Error('DOWNLOAD_FAILED');
      }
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
      setSaveError(
        locale === 'fr'
          ? 'Impossible de générer la carte PNG pour le moment. Réessayez.'
          : 'Unable to save the PNG card right now. Please try again.',
      );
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
          <Check size={20} strokeWidth={2.8} />
        </span>
        <div className={styles.confirmText}>
          <strong className={styles.confirmTitle}>
            {t('iVotedVotesConfirmed', { count: votes })}
          </strong>
          <span className={styles.paidLine}>
            <i aria-hidden="true" />
            {formatFcfa(amountFcfa, locale)} · {t('paidBadge')}
          </span>
        </div>
      </div>

      {/* Single Signature Celebration Stage — Bokeh, Brush Strokes, Starbursts & Confetti */}
      <section
        className={styles.stage}
        style={stageVars}
        aria-label={t('iVotedBadge')}
      >
        <svg
          className={styles.stageArt}
          viewBox="0 0 420 520"
          preserveAspectRatio="xMidYMid slice"
          aria-hidden="true"
        >
          {/* Watercolor brush sweeps */}
          <path d="M -20 82 C 36 32, 98 12, 162 4 C 120 38, 60 72, -8 124 Z" fill="var(--iv-gold-bright)" opacity="0.24" />
          <path d="M 438 430 C 384 472, 322 504, 260 522 C 304 486, 366 446, 428 392 Z" fill="var(--iv-gold-bright)" opacity="0.22" />
          <path d="M 436 472 C 388 504, 344 518, 298 526 C 340 502, 386 474, 434 438 Z" fill="var(--iv-coral)" opacity="0.14" />

          {/* Soft glowing bokeh circles & rings */}
          <circle cx="48" cy="52" r="24" fill="#fffdf8" opacity="0.3" />
          <circle cx="378" cy="68" r="19" fill="#fffdf8" opacity="0.24" />
          <circle cx="368" cy="36" r="10" fill="none" stroke="var(--iv-gold)" strokeWidth="1.5" opacity="0.4" />
          <circle cx="44" cy="468" r="22" fill="#fffdf8" opacity="0.26" />
          <circle cx="384" cy="458" r="17" fill="#fffdf8" opacity="0.26" />

          {/* Celebratory starbursts */}
          <g stroke="var(--iv-gold)" strokeWidth="2" strokeLinecap="round" opacity="0.65">
            <line x1="56" y1="30" x2="56" y2="20" />
            <line x1="56" y1="56" x2="56" y2="66" />
            <line x1="43" y1="43" x2="33" y2="43" />
            <line x1="69" y1="43" x2="79" y2="43" />
            <line x1="47" y1="34" x2="40" y2="27" />
            <line x1="65" y1="52" x2="72" y2="59" />
            <line x1="65" y1="34" x2="72" y2="27" />
            <line x1="47" y1="52" x2="40" y2="59" />
          </g>
          <g stroke="var(--iv-coral)" strokeWidth="2" strokeLinecap="round" opacity="0.58">
            <line x1="370" y1="468" x2="370" y2="459" />
            <line x1="370" y1="490" x2="370" y2="499" />
            <line x1="359" y1="479" x2="350" y2="479" />
            <line x1="381" y1="479" x2="390" y2="479" />
          </g>

          {/* Confetti streamers & foil specks */}
          <path d="M 124 18 C 134 28, 148 24, 158 34" fill="none" stroke="var(--iv-coral)" strokeWidth="2.6" strokeLinecap="round" opacity="0.6" />
          <path d="M 296 28 C 304 18, 318 22, 328 12" fill="none" stroke="var(--iv-ink)" strokeWidth="2.4" strokeLinecap="round" opacity="0.38" />
          <path d="M 126 498 C 138 488, 152 496, 166 484" fill="none" stroke="var(--iv-gold)" strokeWidth="2.6" strokeLinecap="round" opacity="0.65" />
          <rect x="206" y="16" width="10" height="4" rx="1.5" transform="rotate(-22 206 16)" fill="var(--iv-gold)" opacity="0.7" />
          <rect x="262" y="494" width="10" height="4" rx="1.5" transform="rotate(24 262 494)" fill="var(--iv-coral)" opacity="0.6" />
          <path d="M 18 260 L 20 266 L 26 268 L 20 270 L 18 276 L 16 270 L 10 268 L 16 266 Z" fill="var(--iv-gold)" opacity="0.7" />
          <path d="M 402 220 L 404 226 L 410 228 L 404 230 L 402 236 L 400 230 L 394 228 L 400 226 Z" fill="var(--iv-coral)" opacity="0.6" />
        </svg>

        <div className={styles.ticket}>
          <div className={styles.ticketBody}>
            {/* Editorial Celebration Masthead — Zero AI-like Pills */}
            <div className={styles.masthead}>
              <span className={styles.eventLabel}>{eventTitle}</span>
              <div className={styles.heroWrap}>
                <h2 className={styles.heroTitle}>{t('iVotedBadge')}</h2>
                <svg className={styles.brushUnderline} viewBox="0 0 220 18" aria-hidden="true">
                  <path
                    d="M 8 12 C 52 4, 128 3, 212 9 C 166 10, 92 12, 18 15 Z"
                    fill={theme.goldBright}
                    opacity="0.82"
                  />
                  <path
                    d="M 32 15 C 84 10, 146 9, 200 12 C 146 13, 92 15, 44 17 Z"
                    fill={theme.gold}
                    opacity="0.65"
                  />
                </svg>
              </div>
              <span className={styles.verifiedStamp}>
                <i className={styles.diamond} aria-hidden="true" />
                <span>
                  {showVotes && votes > 0
                    ? t('iVotedVerifiedCountStamp', { count: votes })
                    : t('iVotedVerifiedStamp')}
                </span>
                <i className={styles.diamond} aria-hidden="true" />
              </span>
            </div>

            {/* Voter Name Block */}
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
                  <p className={styles.voterName}>{displayVoterName}</p>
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

            {/* Gallery-Matted Portrait Frame + Overlapping Gold Starburst Stamp */}
            <div className={styles.contestantMat}>
              <svg
                className={styles.cornerSeal}
                width="40"
                height="40"
                viewBox="0 0 40 40"
                aria-hidden="true"
              >
                <path d={MINI_CORNER_SEAL_PATH} fill={theme.gold} />
                <circle
                  cx="20"
                  cy="20"
                  r="13"
                  fill="none"
                  stroke="rgba(255,253,248,0.72)"
                  strokeWidth="1.2"
                  strokeDasharray="2.5 2.5"
                />
                <path
                  d="M 14.5 20.5 L 18.2 24.2 L 26 16"
                  fill="none"
                  stroke="#fffdf8"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>

              <div className={styles.portraitFrame}>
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
                <span className={styles.numTag}>{numberLabel}</span>
                <b className={styles.contestantName}>{contestantName}</b>
                {subtitle && <span className={styles.contestantSub}>{subtitle}</span>}
              </div>
            </div>
          </div>

          {/* Perforated Tear Line with Punch-Out Side Notches */}
          <div className={styles.perforation} aria-hidden="true">
            <span className={styles.notchLeft} />
            <span className={styles.tearLine} />
            <span className={styles.notchRight} />
          </div>

          {/* Encouraging Mini Ticket Stub */}
          <div className={styles.ticketStub}>
            <span className={styles.stubEncourage}>{t('iVotedEncourageStub')}</span>
            <span className={styles.stubBrand}>VotezNow</span>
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

        {saveError && (
          <p
            role="alert"
            style={{
              margin: '6px 0 0',
              fontSize: 12.5,
              color: '#b91c1c',
              textAlign: 'center',
              fontWeight: 600,
            }}
          >
            {saveError}
          </p>
        )}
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
