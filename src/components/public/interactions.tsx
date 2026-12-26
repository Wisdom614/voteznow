'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  Check,
  ChevronDown,
  Copy,
  ExternalLink,
  Loader2,
  MessageCircle,
  Minus,
  Plus,
  Share2,
  ShieldCheck,
} from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useCallback, useEffect, useState } from 'react';
import { copyTextReliable } from '@/components/public/candidate-share-kit';
import voteStyles from '@/components/public/vote-checkout.module.css';
import { optimizeCloudinaryUrl } from '@/lib/cloudinary/url';
import { formatFcfa, formatNumber } from '@/lib/i18n/locale';
import { formatContestantNumber } from '@/lib/utils/ranking';
import {
  carrierLabel,
  detectCameroonCarrier,
  detectCameroonCarrierFromPrefix,
  normalizeCameroonLocalPhone,
  type CameroonCarrier,
} from '@/lib/constants/cameroon-carriers';
import {
  MAX_VOTES_PER_ORDER,
  MIN_VOTES_PER_ORDER,
} from '@/lib/constants/voting-packages';

const FAQ_KEYS = ['1', '2', '3', '4', '5', '6'] as const;
const CLEAN_VOTE_PRESETS = [5, 10, 25, 50] as const;

export function FAQ() {
  const tFaq = useTranslations('publicPages.faq');
  const [open, setOpen] = useState(0);
  return (
    <div className="faq-list">
      {FAQ_KEYS.map((num, i) => (
        <div className="faq-item" key={num}>
          <button onClick={() => setOpen(open === i ? -1 : i)} type="button">
            {tFaq(`q${num}`)}
            <ChevronDown className={open === i ? 'rotate' : ''} />
          </button>
          {open === i && <p>{tFaq(`a${num}`)}</p>}
        </div>
      ))}
    </div>
  );
}

export function ShareButton() {
  const tCand = useTranslations('candidate');
  const tCommon = useTranslations('common');
  const [done, setDone] = useState(false);
  return (
    <button
      className="btn btn-secondary"
      type="button"
      onClick={async () => {
        const url = window.location.href;
        if (typeof navigator.share === 'function') {
          try {
            await navigator.share({ title: document.title || 'VotezNow', url });
            return;
          } catch (err) {
            if (err instanceof DOMException && err.name === 'AbortError') return;
          }
        }
        const ok = await copyTextReliable(url);
        if (ok) {
          setDone(true);
          window.setTimeout(() => setDone(false), 2500);
        }
      }}
    >
      {done ? <Check size={17} /> : <Share2 size={17} />}{' '}
      {done ? tCommon('linkCopied') : tCand('shareProfile')}
    </button>
  );
}

function makeKey(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `vz-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function formatLocalDisplay(digits: string): string {
  const parts: string[] = [];
  if (digits.length > 0) parts.push(digits.slice(0, 3));
  if (digits.length > 3) parts.push(digits.slice(3, 6));
  if (digits.length > 6) parts.push(digits.slice(6, 9));
  return parts.join(' ');
}

function truncateRef(id: string): string {
  if (id.length <= 14) return `#${id}`;
  return `#${id.slice(0, 6)}…${id.slice(-4)}`;
}

function initialsOf(name: string): string {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

export function VoteCheckout({
  eventId,
  eventSlug,
  eventTitle,
  contestantId,
  contestantSlug,
  contestantName,
  contestantNumber,
  contestantPhotoUrl = null,
  contestantColor = '#1f2937',
  contestantTerm = '',
  pricePerVoteFcfa,
  sandboxMode = false,
}: {
  eventId: string;
  eventSlug?: string;
  eventTitle: string;
  contestantId: string;
  contestantSlug?: string;
  contestantName: string;
  contestantNumber: string;
  contestantPhotoUrl?: string | null;
  contestantColor?: string;
  contestantTerm?: string;
  pricePerVoteFcfa: number;
  sandboxMode?: boolean;
}) {
  const locale = useLocale();
  const t = useTranslations('checkout');
  const tCommon = useTranslations('common');
  const router = useRouter();

  const [voteInput, setVoteInput] = useState('10');
  const [localPhone, setLocalPhone] = useState('');
  const [voterName, setVoterName] = useState('');
  const [showNameField, setShowNameField] = useState(false);
  const [copiedRef, setCopiedRef] = useState(false);
  const [idempotencyKey, setIdempotencyKey] = useState<string>(() => makeKey());
  const [state, setState] = useState<'form' | 'review' | 'done' | 'failed'>('form');
  const [busy, setBusy] = useState(false);
  const [checkingStatus, setCheckingStatus] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [initialized, setInitialized] = useState<{
    transactionId: string;
    mode: 'fapshi' | 'sandbox';
    paymentFlow: 'direct_pay' | 'hosted_checkout' | 'sandbox';
    checkoutUrl?: string | null;
    amountFcfa: number;
    votes: number;
    paymentMethod: CameroonCarrier;
    providerMessage?: string | null;
  } | null>(null);

  const parsedVotes = Number.parseInt(voteInput, 10);
  const validVotes = Number.isFinite(parsedVotes)
    ? Math.min(MAX_VOTES_PER_ORDER, Math.max(MIN_VOTES_PER_ORDER, parsedVotes))
    : 0;
  const totalFcfa = validVotes * pricePerVoteFcfa;
  const belowMinOrder = !sandboxMode && totalFcfa < 100;
  const previewCarrier = detectCameroonCarrierFromPrefix(localPhone);
  const fullCarrier = detectCameroonCarrier(localPhone);

  const checkTransactionStatus = useCallback(
    async (txId: string, force = false) => {
      if (force) setCheckingStatus(true);
      try {
        const res = await fetch(
          `/api/payments/fapshi/status/${encodeURIComponent(txId)}${force ? '?force=1' : ''}`,
          { cache: 'no-store' },
        );
        if (!res.ok) return;
        const data = (await res.json()) as {
          transactionId: string;
          status: 'pending' | 'fulfilled' | 'failed';
          mode: 'fapshi' | 'sandbox';
          paymentFlow: 'direct_pay' | 'hosted_checkout' | 'sandbox';
          checkoutUrl: string | null;
          votes: number;
          amountFcfa: number;
          paymentMethod: CameroonCarrier;
          failureReason: string | null;
        };

        setInitialized((prev) => ({
          transactionId: data.transactionId,
          mode: data.mode,
          paymentFlow: data.paymentFlow,
          checkoutUrl: data.checkoutUrl ?? prev?.checkoutUrl ?? null,
          amountFcfa: data.amountFcfa,
          votes: data.votes,
          paymentMethod: data.paymentMethod,
          providerMessage: prev?.providerMessage ?? null,
        }));

        if (data.status === 'fulfilled') {
          setError(null);
          setState('done');
          router.refresh();
        } else if (data.status === 'failed') {
          setError(data.failureReason || t('paymentFailedBody'));
          setState('failed');
        } else if (force) {
          setState('review');
        }
      } catch {
        // Silently retry on next poll interval.
      } finally {
        if (force) setCheckingStatus(false);
      }
    },
    [router, t],
  );

  // Recover transaction status when voter returns from Fapshi Hosted Checkout (?tx=...).
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const tx = new URLSearchParams(window.location.search).get('tx');
    if (tx) {
      void checkTransactionStatus(tx, true);
    }
  }, [checkTransactionStatus]);

  // Poll live Fapshi transaction status safely (11s interval < 6 req/min limit).
  useEffect(() => {
    if (state !== 'review' || !initialized || initialized.mode !== 'fapshi') return;
    const id = window.setInterval(() => {
      void checkTransactionStatus(initialized.transactionId, false);
    }, 11_000);
    return () => window.clearInterval(id);
  }, [state, initialized, checkTransactionStatus]);

  const updateVoteCount = (next: number) => {
    const clamped = Math.min(MAX_VOTES_PER_ORDER, Math.max(MIN_VOTES_PER_ORDER, Math.round(next)));
    setVoteInput(String(clamped));
    setError(null);
  };

  const handlePhoneChange = (raw: string) => {
    setLocalPhone(normalizeCameroonLocalPhone(raw));
    setError(null);
  };

  const handleInitialize = async () => {
    setError(null);
    if (!validVotes || validVotes < MIN_VOTES_PER_ORDER) {
      setError(t('errMinVotes'));
      return;
    }
    if (belowMinOrder) {
      setError(t('minOrderHint'));
      return;
    }
    if (!/^6[0-9]{8}$/.test(localPhone)) {
      setError(t('errPhoneFormat'));
      return;
    }
    if (!fullCarrier) {
      setError(t('errCarrier'));
      return;
    }

    setBusy(true);
    try {
      const response = await fetch('/api/payments/fapshi/initialize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          eventId,
          contestantId,
          voteCount: validVotes,
          phoneNumber: localPhone,
          voterName: voterName.trim() || null,
          idempotencyKey,
        }),
      });
      const payload = (await response.json().catch(() => ({}))) as {
        error?: string;
        transactionId?: string;
        mode?: 'fapshi' | 'sandbox';
        paymentFlow?: 'direct_pay' | 'hosted_checkout' | 'sandbox';
        checkoutUrl?: string | null;
        amountFcfa?: number;
        votes?: number;
        paymentMethod?: CameroonCarrier;
        providerMessage?: string | null;
      };

      if (!response.ok || !payload.transactionId) {
        setError(payload.error ?? t('errInit'));
        return;
      }

      const mode = payload.mode ?? 'sandbox';
      setInitialized({
        transactionId: payload.transactionId,
        mode,
        paymentFlow: payload.paymentFlow ?? (mode === 'sandbox' ? 'sandbox' : 'direct_pay'),
        checkoutUrl: payload.checkoutUrl ?? null,
        amountFcfa: payload.amountFcfa ?? totalFcfa,
        votes: payload.votes ?? validVotes,
        paymentMethod: payload.paymentMethod ?? fullCarrier,
        providerMessage: payload.providerMessage ?? null,
      });
      setState('review');
    } catch {
      setError(t('errInitNetwork'));
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmSandbox = async () => {
    if (!initialized) return;
    setError(null);
    setBusy(true);
    try {
      const response = await fetch('/api/votes/confirm-sandbox', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ transactionId: initialized.transactionId }),
      });
      const payload = (await response.json().catch(() => ({}))) as { error?: string };
      if (!response.ok) {
        setError(payload.error ?? t('errConfirm'));
        return;
      }
      setState('done');
      router.refresh();
    } catch {
      setError(t('errConfirmNetwork'));
    } finally {
      setBusy(false);
    }
  };

  const handleReset = () => {
    setIdempotencyKey(makeKey());
    setInitialized(null);
    setCopiedRef(false);
    setError(null);
    setState('form');
  };

  const profilePath =
    eventSlug && contestantSlug
      ? `/events/${eventSlug}/contestants/${contestantSlug}`
      : `/vote/${contestantId}`;

  const recipientRow = (
    <div className={voteStyles.recipient}>
      <div className={voteStyles.recipientAvatar} style={{ background: contestantColor }}>
        {contestantPhotoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={optimizeCloudinaryUrl(contestantPhotoUrl, 'avatar')}
            alt={contestantName}
            decoding="async"
          />
        ) : (
          initialsOf(contestantName)
        )}
      </div>
      <div className={voteStyles.recipientInfo}>
        <b>{contestantName}</b>
        <small>
          {contestantTerm ? `${contestantTerm} ` : ''}
          {formatContestantNumber(contestantNumber, locale)} · {eventTitle}
        </small>
      </div>
      <span className={voteStyles.unitBadge}>
        {formatNumber(pricePerVoteFcfa, locale)} FCFA
      </span>
    </div>
  );

  // ---------- Zone: Minimal Apple Pay / Stripe Digital Vote Receipt ----------
  if (state === 'done' && initialized) {
    const shareUrl =
      typeof window !== 'undefined'
        ? `${window.location.origin}${profilePath}`
        : `https://voteznow.vercel.app${profilePath}`;
    const whatsappHref = `https://wa.me/?text=${encodeURIComponent(
      t('receiptWhatsappMsg', {
        votes: formatNumber(initialized.votes, locale),
        name: contestantName,
        number: contestantNumber,
        event: eventTitle,
        url: shareUrl,
      }),
    )}`;

    return (
      <div className={voteStyles.receipt}>
        <div className={voteStyles.receiptHero}>
          <span className={voteStyles.receiptCheck}>
            <Check size={28} />
          </span>
          <h1 className={voteStyles.receiptHeroAmount}>
            +{tCommon('votesCount', { count: initialized.votes })}
          </h1>
          <span className={voteStyles.paidPill}>
            <i aria-hidden="true" />
            {formatFcfa(initialized.amountFcfa, locale)} · {t('paidBadge')}
          </span>
          <p className={voteStyles.receiptSubtitle}>
            {t('recordedFor', { name: contestantName, number: contestantNumber })}
          </p>
        </div>

        <div className={voteStyles.summaryBox}>
          <div className={voteStyles.summaryRow}>
            <span>{t('receiptCarrierLabel')}</span>
            <b>
              {carrierLabel(initialized.paymentMethod)}
              {localPhone ? ` · ${formatLocalDisplay(localPhone)}` : ''}
            </b>
          </div>
          <div className={voteStyles.summaryRow}>
            <span>{t('receiptEventLabel')}</span>
            <b>{eventTitle}</b>
          </div>
          <div className={voteStyles.summaryRow}>
            <span>Ref</span>
            <button
              type="button"
              className={voteStyles.refCopyBtn}
              aria-label={tCommon('copy')}
              onClick={async () => {
                const ok = await copyTextReliable(initialized.transactionId);
                if (ok) {
                  setCopiedRef(true);
                  window.setTimeout(() => setCopiedRef(false), 2000);
                }
              }}
            >
              <span>{truncateRef(initialized.transactionId)}</span>
              {copiedRef ? <Check size={14} /> : <Copy size={14} />}
            </button>
          </div>
        </div>

        <div className={voteStyles.receiptFooter}>
          <a
            className={voteStyles.whatsappBtn}
            href={whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
          >
            <MessageCircle size={18} />
            <span>{t('shareReceiptWhatsapp')}</span>
          </a>

          <div className={voteStyles.receiptLinks}>
            <Link href="/leaderboard">{t('viewLeaderboard')}</Link>
            <span aria-hidden="true">·</span>
            <button type="button" onClick={handleReset}>
              {t('voteAgain')}
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ---------- Failed / Cancelled State ----------
  if (state === 'failed') {
    return (
      <div className={voteStyles.card}>
        {recipientRow}
        <div className={voteStyles.statePanel}>
          <span className={voteStyles.errorIcon}>
            <AlertCircle size={24} />
          </span>
          <h2>{t('paymentFailedTitle')}</h2>
          <p className={voteStyles.stateDesc}>{error || t('paymentFailedBody')}</p>
          <div className={voteStyles.stateActions}>
            <button className={`btn btn-primary ${voteStyles.payBtn}`} onClick={handleReset} type="button">
              {tCommon('tryAgain')}
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ---------- Review / Direct Pay Polling / Hosted Fallback State ----------
  if (state === 'review' && initialized) {
    const isHostedFallback =
      initialized.paymentFlow === 'hosted_checkout' && Boolean(initialized.checkoutUrl);

    return (
      <div className={voteStyles.card}>
        {recipientRow}
        <div className={voteStyles.statePanel}>
          <span className={voteStyles.stateIcon}>
            <ShieldCheck size={24} />
          </span>
          <h2>
            {isHostedFallback
              ? t('fallbackTitle')
              : t('confirmTitle', { count: initialized.votes })}
          </h2>
          <span
            className={`${voteStyles.carrierPill} ${
              initialized.paymentMethod === 'mtn'
                ? voteStyles.carrierMtn
                : voteStyles.carrierOrange
            }`}
            style={{ margin: '0 auto' }}
          >
            <i /> {carrierLabel(initialized.paymentMethod)}
            {localPhone ? ` · +237 ${formatLocalDisplay(localPhone)}` : ''}
          </span>

          {initialized.mode === 'fapshi' && !isHostedFallback && (
            <span className={voteStyles.waitingPill}>
              <Loader2 size={14} className={voteStyles.spin} />
              {t('waitingConfirmation')}
            </span>
          )}

          <p className={voteStyles.stateDesc}>
            {isHostedFallback
              ? t('fallbackDesc', {
                  amount: formatNumber(initialized.amountFcfa, locale),
                })
              : initialized.mode === 'sandbox'
                ? t('sandboxReview', {
                    votes: formatNumber(initialized.votes, locale),
                    amount: formatNumber(initialized.amountFcfa, locale),
                    name: contestantName,
                  })
                : initialized.providerMessage ||
                  t('providerPrompt', {
                    amount: formatNumber(initialized.amountFcfa, locale),
                    phone: formatLocalDisplay(localPhone),
                  })}
          </p>

          {error && (
            <div className={voteStyles.errorBox} role="alert">
              {error}
            </div>
          )}

          <div className={voteStyles.stateActions}>
            {isHostedFallback && initialized.checkoutUrl && (
              <a
                className={`btn btn-primary ${voteStyles.payBtn}`}
                href={initialized.checkoutUrl}
                rel="noopener noreferrer"
              >
                {t('continueToCheckout')} <ExternalLink size={15} />
              </a>
            )}
            {initialized.mode === 'fapshi' && (
              <button
                className={`btn ${isHostedFallback ? 'btn-secondary' : 'btn-primary'} ${voteStyles.payBtn}`}
                onClick={() => void checkTransactionStatus(initialized.transactionId, true)}
                disabled={checkingStatus}
                type="button"
              >
                {checkingStatus ? t('checkingStatus') : t('checkStatusNow')}
              </button>
            )}
            {initialized.mode === 'sandbox' && (
              <button
                className={`btn btn-primary ${voteStyles.payBtn}`}
                onClick={handleConfirmSandbox}
                disabled={busy}
                type="button"
              >
                {busy
                  ? t('recordingVotes')
                  : t('confirmAmount', { amount: formatNumber(initialized.amountFcfa, locale) })}
              </button>
            )}
            <button
              className={voteStyles.quietBtn}
              onClick={() => {
                setError(null);
                setState('form');
              }}
              disabled={busy || checkingStatus}
              type="button"
            >
              {tCommon('back')}
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ---------- Clean Minimal Single-Column Checkout Form ----------
  return (
    <div className={voteStyles.card}>
      {recipientRow}

      <div className={voteStyles.fieldBlock}>
        <label className={voteStyles.fieldLabel} htmlFor="vote-count-input">
          {t('howManyVotes')}
        </label>
        <div className={voteStyles.stepper}>
          <button
            type="button"
            aria-label={t('decreaseVotes')}
            onClick={() => updateVoteCount((validVotes || 1) - 1)}
            disabled={validVotes <= MIN_VOTES_PER_ORDER}
          >
            <Minus size={18} />
          </button>
          <input
            id="vote-count-input"
            type="text"
            size={1}
            inputMode="numeric"
            pattern="[0-9]*"
            value={voteInput}
            onChange={(e) => {
              const digits = e.target.value.replace(/\D/g, '').slice(0, 5);
              setVoteInput(digits);
              setError(null);
            }}
            aria-label={t('numberOfVotesAria')}
            placeholder="10"
          />
          <button
            type="button"
            aria-label={t('increaseVotes')}
            onClick={() => updateVoteCount((validVotes || 0) + 1)}
            disabled={validVotes >= MAX_VOTES_PER_ORDER}
          >
            <Plus size={18} />
          </button>
        </div>

        <div className={voteStyles.presets} role="group" aria-label={t('quickAmountsAria')}>
          {CLEAN_VOTE_PRESETS.map((preset) => (
            <button
              key={preset}
              type="button"
              className={validVotes === preset ? voteStyles.presetActive : ''}
              onClick={() => updateVoteCount(preset)}
            >
              {preset}
            </button>
          ))}
        </div>
      </div>

      <div className={voteStyles.fieldBlock}>
        <div className={voteStyles.phoneHeader}>
          <label className={voteStyles.fieldLabel} htmlFor="voter-phone-input">
            {t('phoneLabel')}
          </label>
          {previewCarrier === 'mtn' && (
            <span className={`${voteStyles.carrierPill} ${voteStyles.carrierMtn}`}>
              <i /> {carrierLabel('mtn')}
            </span>
          )}
          {previewCarrier === 'orange' && (
            <span className={`${voteStyles.carrierPill} ${voteStyles.carrierOrange}`}>
              <i /> {carrierLabel('orange')}
            </span>
          )}
        </div>

        <div className={voteStyles.phoneGroup}>
          <span className={voteStyles.phonePrefix} aria-hidden="true">
            +237
          </span>
          <input
            id="voter-phone-input"
            type="tel"
            size={1}
            inputMode="numeric"
            autoComplete="tel-national"
            placeholder="670 123 456"
            value={formatLocalDisplay(localPhone)}
            onChange={(e) => handlePhoneChange(e.target.value)}
            aria-label={t('phoneAria')}
          />
        </div>

        {!previewCarrier && localPhone.length >= 3 && (
          <p className={`${voteStyles.inlineHint} ${voteStyles.inlineHintWarn}`}>
            {t('prefixUnrecognised')}
          </p>
        )}
      </div>

      {showNameField ? (
        <div className={voteStyles.fieldBlock}>
          <label className={voteStyles.fieldLabel} htmlFor="voter-name-input">
            {t('voterNameLabel')}
          </label>
          <input
            id="voter-name-input"
            className={voteStyles.textInput}
            type="text"
            size={1}
            placeholder={t('voterNamePlaceholder')}
            value={voterName}
            onChange={(e) => setVoterName(e.target.value)}
          />
        </div>
      ) : (
        <button
          type="button"
          className={voteStyles.nameToggle}
          onClick={() => setShowNameField(true)}
        >
          <Plus size={14} />
          <span>{t('addNameOptional')}</span>
        </button>
      )}

      {belowMinOrder && (
        <div className={voteStyles.errorBox} role="note">
          {t('minOrderHint')}
        </div>
      )}

      {error && (
        <div className={voteStyles.errorBox} role="alert">
          {error}
        </div>
      )}

      <button
        className={`btn btn-primary ${voteStyles.payBtn}`}
        onClick={handleInitialize}
        disabled={busy || validVotes < 1 || belowMinOrder}
        type="button"
      >
        {busy ? t('preparingVote') : t('payAmount', { amount: formatNumber(totalFcfa, locale) })}
      </button>

      <p className={voteStyles.trustFoot}>
        <ShieldCheck size={13} />
        <span>{sandboxMode ? t('sandboxTrust') : t('secureTrust')}</span>
      </p>
    </div>
  );
}
