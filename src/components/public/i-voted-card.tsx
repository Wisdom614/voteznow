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
  IVOTED_STYLE_KEYS,
  IVOTED_THEMES,
  defaultIVotedStyleForTemplate,
  type IVotedStyleKey,
} from '@/lib/promo/i-voted-themes';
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

function buildMiniScallopPath(
  cx: number,
  cy: number,
  outerR: number,
  innerR: number,
  lobes = 16,
): string {
  const pts: string[] = [];
  const total = lobes * 2;
  for (let i = 0; i < total; i += 1) {
    const a = (Math.PI * 2 * i) / total - Math.PI / 2;
    const r = i % 2 === 0 ? outerR : innerR;
    pts.push(`${i === 0 ? 'M' : 'L'}${(cx + Math.cos(a) * r).toFixed(1)} ${(cy + Math.sin(a) * r).toFixed(1)}`);
  }
  return `${pts.join(' ')} Z`;
}

const MINI_SCALLOP_PATH = buildMiniScallopPath(28, 24, 21, 17.5, 16);

const STYLE_LABEL_KEY: Record<IVotedStyleKey, string> = {
  blossom: 'iVotedStyleBlossom',
  sunlit: 'iVotedStyleSunlit',
  emerald: 'iVotedStyleEmerald',
  velvet: 'iVotedStyleVelvet',
};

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

  const [styleKey, setStyleKey] = useState<IVotedStyleKey>(() =>
    defaultIVotedStyleForTemplate(eventTemplate),
  );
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

  const skin = IVOTED_THEMES[styleKey];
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
    style: styleKey,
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
    '--iv-backdrop': skin.backdrop,
    '--iv-notch': skin.notchColor,
    '--iv-bot-1': skin.botanicalPrimary,
    '--iv-bot-2': skin.botanicalSecondary,
    '--iv-sparkle': skin.sparkleColor,
    '--iv-ticket-bg': skin.ticketBg,
    '--iv-ticket-border': skin.ticketBorder,
    '--iv-divider': skin.ticketDivider,
    '--iv-ink': skin.ink,
    '--iv-muted': skin.muted,
    '--iv-accent': skin.accent,
    '--iv-accent-soft': skin.accentSoft,
    '--iv-accent-ink': skin.accentInk,
    '--iv-frame-bg': skin.portraitFrameBg,
    '--iv-frame-border': skin.portraitBorder,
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

      {/* Soft-Illustrated Keepsake Stage + Floating Perforated Ticket */}
      <section
        className={styles.stage}
        style={stageVars}
        aria-label={t('iVotedBadge')}
      >
        {/* Lightweight inline botanical & sparkle background */}
        <svg
          className={styles.stageArt}
          viewBox="0 0 420 500"
          preserveAspectRatio="xMidYMid slice"
          aria-hidden="true"
        >
          <path
            d="M -10 110 C 20 75, 58 36, 98 -8"
            fill="none"
            stroke="var(--iv-bot-1)"
            strokeWidth="2"
          />
          <ellipse cx="24" cy="64" rx="22" ry="9" transform="rotate(-52 24 64)" fill="var(--iv-bot-1)" />
          <ellipse cx="52" cy="54" rx="18" ry="8" transform="rotate(14 52 54)" fill="var(--iv-bot-2)" />
          <ellipse cx="64" cy="22" rx="18" ry="8" transform="rotate(-56 64 22)" fill="var(--iv-bot-2)" />
          <path
            d="M 430 390 C 396 425, 362 462, 326 508"
            fill="none"
            stroke="var(--iv-bot-2)"
            strokeWidth="2"
          />
          <ellipse cx="398" cy="426" rx="22" ry="9" transform="rotate(128 398 426)" fill="var(--iv-bot-2)" />
          <ellipse cx="368" cy="444" rx="19" ry="8" transform="rotate(-168 368 444)" fill="var(--iv-bot-1)" />
          <path d="M 380 42 L 383 50 L 391 53 L 383 56 L 380 64 L 377 56 L 369 53 L 377 50 Z" fill="var(--iv-sparkle)" opacity="0.72" />
          <path d="M 42 442 L 45 450 L 53 453 L 45 456 L 42 464 L 39 456 L 31 453 L 39 450 Z" fill="var(--iv-sparkle)" opacity="0.72" />
        </svg>

        <div className={styles.ticket}>
          <div className={styles.ticketBody}>
            {/* Scalloped Rosette Seal + Celebratory Pill */}
            <div className={styles.sealRow}>
              <svg
                className={styles.rosette}
                width="52"
                height="58"
                viewBox="0 0 56 63"
                aria-hidden="true"
              >
                <path d="M 19 37 L 11 60 L 21 55 L 26 61 L 28 40 Z" fill={skin.sealFill} opacity="0.82" />
                <path d="M 37 37 L 45 60 L 35 55 L 30 61 L 28 40 Z" fill={skin.sealFill} opacity="0.92" />
                <path d={MINI_SCALLOP_PATH} fill={skin.sealFill} />
                <circle cx="28" cy="24" r="13.5" fill="none" stroke={skin.sealInner} strokeWidth="1.2" strokeDasharray="2.5 2.5" />
                <path d="M 21.5 24.5 L 26 29 L 35 19.5" fill="none" stroke={skin.sealInk} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
              </svg>

              <span className={styles.sealPill}>
                {t('iVotedBadge')}
                {showVotes && votes > 0 ? ` · +${formatNumber(votes, locale)}` : ''}
              </span>

              <span className={styles.eventLabel}>{eventTitle}</span>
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

            {/* Polaroid / Editorial Portrait Mat Showcase */}
            <div className={styles.contestantMat}>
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
                <span className={styles.numPill}>{numberLabel}</span>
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

          {/* Clean Mini Ticket Stub */}
          <div className={styles.ticketStub}>
            <span className={styles.stubBrand}>VotezNow</span>
            <span className={styles.stubNote}>MTN MoMo · Orange Money</span>
          </div>
        </div>
      </section>

      {/* 4-Style Soft Skin Swatch Selector */}
      <div className={styles.stylePicker} role="group" aria-label={t('iVotedStyleLabel')}>
        <span className={styles.stylePickerLabel}>{t('iVotedStyleLabel')}</span>
        <div className={styles.swatches}>
          {IVOTED_STYLE_KEYS.map((key) => {
            const option = IVOTED_THEMES[key];
            const active = key === styleKey;
            return (
              <button
                key={key}
                type="button"
                aria-pressed={active}
                className={`${styles.swatchBtn} ${active ? styles.swatchActive : ''}`}
                onClick={() => setStyleKey(key)}
              >
                <span
                  className={styles.swatchDot}
                  style={{ background: option.swatch }}
                  aria-hidden="true"
                />
                <span>{t(STYLE_LABEL_KEY[key])}</span>
              </button>
            );
          })}
        </div>
      </div>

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
