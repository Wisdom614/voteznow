'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Check, ChevronDown, Minus, Plus, Share2, ShieldCheck } from 'lucide-react';
import { useState } from 'react';
import { CandidateShareKit, copyTextReliable } from '@/components/public/candidate-share-kit';
import { VOTEZNOW_FAQS } from '@/lib/constants/faqs';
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
  QUICK_VOTE_PRESETS,
} from '@/lib/constants/voting-packages';

export function FAQ() {
  const [open, setOpen] = useState(0);
  return (
    <div className="faq-list">
      {VOTEZNOW_FAQS.map((item, i) => (
        <div className="faq-item" key={item.q}>
          <button onClick={() => setOpen(open === i ? -1 : i)} type="button">
            {item.q}
            <ChevronDown className={open === i ? 'rotate' : ''} />
          </button>
          {open === i && <p>{item.a}</p>}
        </div>
      ))}
    </div>
  );
}

export function ShareButton() {
  const [done, setDone] = useState(false);
  return (
    <button
      className="btn btn-secondary"
      type="button"
      onClick={async () => {
        const url = window.location.href;
        if (typeof navigator.share === 'function') {
          try {
            await navigator.share({ title: document.title || 'VotezNow contestant', url });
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
      {done ? <Check size={17} /> : <Share2 size={17} />} {done ? 'Link copied' : 'Share profile'}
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

export function VoteCheckout({
  eventId,
  eventSlug,
  eventTitle,
  contestantId,
  contestantSlug,
  contestantName,
  contestantNumber,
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
  pricePerVoteFcfa: number;
  sandboxMode?: boolean;
}) {
  const router = useRouter();
  const [voteInput, setVoteInput] = useState('10');
  const [localPhone, setLocalPhone] = useState('');
  const [voterName, setVoterName] = useState('');
  const [idempotencyKey, setIdempotencyKey] = useState<string>(() => makeKey());
  const [state, setState] = useState<'form' | 'review' | 'done'>('form');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [initialized, setInitialized] = useState<{
    transactionId: string;
    mode: 'fapshi' | 'sandbox';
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
  const previewCarrier = detectCameroonCarrierFromPrefix(localPhone);
  const fullCarrier = detectCameroonCarrier(localPhone);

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
      setError('Enter how many votes you want to cast (at least 1).');
      return;
    }
    if (!/^6[0-9]{8}$/.test(localPhone)) {
      setError('Enter your 9-digit Cameroon number starting with 6 (without 237).');
      return;
    }
    if (!fullCarrier) {
      setError(
        'Enter a supported MTN MoMo (67X, 650–654, 680–683) or Orange Money (69X, 655–659, 686–689) number.',
      );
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
        amountFcfa?: number;
        votes?: number;
        paymentMethod?: CameroonCarrier;
        providerMessage?: string | null;
      };

      if (!response.ok || !payload.transactionId) {
        setError(payload.error ?? 'Unable to initialize your vote right now.');
        return;
      }

      setInitialized({
        transactionId: payload.transactionId,
        mode: payload.mode ?? 'sandbox',
        amountFcfa: payload.amountFcfa ?? totalFcfa,
        votes: payload.votes ?? validVotes,
        paymentMethod: payload.paymentMethod ?? fullCarrier,
        providerMessage: payload.providerMessage ?? null,
      });
      setState('review');
    } catch {
      setError('Network error while starting your vote. Please try again.');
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
        setError(payload.error ?? 'Could not record your vote.');
        return;
      }
      setState('done');
      router.refresh();
    } catch {
      setError('Network error while confirming your vote.');
    } finally {
      setBusy(false);
    }
  };

  const handleReset = () => {
    setIdempotencyKey(makeKey());
    setInitialized(null);
    setError(null);
    setState('form');
  };

  if (state === 'done' && initialized) {
    return (
      <div className="checkout-card payment-success">
        <Check size={34} />
        <h2>
          +{initialized.votes.toLocaleString()} {initialized.votes === 1 ? 'vote' : 'votes'}{' '}
          recorded for {contestantName}
        </h2>
        <p>
          Thank you for backing contestant #{contestantNumber} in {eventTitle}.{' '}
          {initialized.amountFcfa.toLocaleString()} FCFA confirmed via{' '}
          {carrierLabel(initialized.paymentMethod)} (+237 {formatLocalDisplay(localPhone)}).
        </p>
        <p className="checkout-ref">Reference: {initialized.transactionId}</p>
        <div className="checkout-actions">
          <Link className="btn btn-dark" href="/leaderboard">
            View leaderboard
          </Link>
          <button className="btn btn-primary" onClick={handleReset} type="button">
            Vote again
          </button>
        </div>
        <CandidateShareKit
          compact
          contestantName={contestantName}
          contestantNumber={contestantNumber}
          eventTitle={eventTitle}
          votePath={`/vote/${contestantId}`}
          profilePath={
            eventSlug && contestantSlug
              ? `/events/${eventSlug}/contestants/${contestantSlug}`
              : `/vote/${contestantId}`
          }
        />
      </div>
    );
  }

  return (
    <div className="checkout-card">
      <div className="vote-field-head">
        <label htmlFor="vote-count-input">How many votes?</label>
        <span>{pricePerVoteFcfa.toLocaleString()} FCFA each</span>
      </div>

      <div className="vote-stepper">
        <button
          type="button"
          aria-label="Decrease votes"
          onClick={() => updateVoteCount((validVotes || 1) - 1)}
          disabled={validVotes <= MIN_VOTES_PER_ORDER}
        >
          <Minus size={18} />
        </button>
        <input
          id="vote-count-input"
          type="text"
          inputMode="numeric"
          pattern="[0-9]*"
          value={voteInput}
          onChange={(e) => {
            const digits = e.target.value.replace(/\D/g, '').slice(0, 5);
            setVoteInput(digits);
            setError(null);
          }}
          aria-label="Number of votes"
          placeholder="10"
        />
        <button
          type="button"
          aria-label="Increase votes"
          onClick={() => updateVoteCount((validVotes || 0) + 1)}
          disabled={validVotes >= MAX_VOTES_PER_ORDER}
        >
          <Plus size={18} />
        </button>
      </div>

      <div className="vote-chips" role="group" aria-label="Quick vote amounts">
        {QUICK_VOTE_PRESETS.map((preset) => (
          <button
            key={preset}
            type="button"
            className={validVotes === preset ? 'active' : ''}
            onClick={() => updateVoteCount(preset)}
          >
            {preset}
          </button>
        ))}
      </div>

      <div className="vote-total-bar" aria-live="polite">
        <span>
          {validVotes.toLocaleString()} {validVotes === 1 ? 'vote' : 'votes'} ×{' '}
          {pricePerVoteFcfa.toLocaleString()} FCFA
        </span>
        <strong>{totalFcfa.toLocaleString()} FCFA</strong>
      </div>

      <label className="field-label" htmlFor="voter-phone-input">
        Mobile Money number
        <div className="phone-group">
          <span className="phone-prefix" aria-hidden="true">
            237
          </span>
          <input
            id="voter-phone-input"
            type="tel"
            inputMode="numeric"
            autoComplete="tel-national"
            placeholder="670 123 456"
            value={formatLocalDisplay(localPhone)}
            onChange={(e) => handlePhoneChange(e.target.value)}
            aria-label="9-digit Cameroon Mobile Money number without 237"
          />
        </div>
      </label>

      <div className="carrier-status" aria-live="polite">
        {previewCarrier === 'mtn' && (
          <span className="carrier-pill carrier-mtn">
            <i /> MTN Mobile Money detected
          </span>
        )}
        {previewCarrier === 'orange' && (
          <span className="carrier-pill carrier-orange">
            <i /> Orange Money detected
          </span>
        )}
        {!previewCarrier && localPhone.length >= 3 && (
          <span className="carrier-hint carrier-hint-warn">
            Prefix not recognised. Use MTN (67X, 650–654, 680–683) or Orange (69X, 655–659, 686–689).
          </span>
        )}
        {!previewCarrier && localPhone.length < 3 && (
          <span className="carrier-hint">
            We auto-detect MTN MoMo or Orange Money from your number.
          </span>
        )}
      </div>

      <label className="field-label">
        Your name (optional)
        <input
          type="text"
          placeholder="How you appear on the support log"
          value={voterName}
          onChange={(e) => setVoterName(e.target.value)}
        />
      </label>

      {error && (
        <div className="checkout-error" role="alert">
          {error}
        </div>
      )}

      <button
        className="btn btn-primary checkout-button"
        onClick={handleInitialize}
        disabled={busy || validVotes < 1}
        type="button"
      >
        {busy
          ? 'Preparing vote…'
          : `Pay ${totalFcfa.toLocaleString()} FCFA`}
      </button>

      <p className="vote-trust-note">
        <ShieldCheck size={14} />{' '}
        {sandboxMode
          ? 'Sandbox mode · Votes save to Firestore without charging money.'
          : 'Secure Mobile Money checkout in FCFA.'}
      </p>

      {state === 'review' && initialized && (
        <div className="review">
          <b>
            Confirm {initialized.votes.toLocaleString()}{' '}
            {initialized.votes === 1 ? 'vote' : 'votes'}
          </b>
          <span
            className={`carrier-pill ${
              initialized.paymentMethod === 'mtn' ? 'carrier-mtn' : 'carrier-orange'
            }`}
            style={{ margin: '0 auto' }}
          >
            <i /> {carrierLabel(initialized.paymentMethod)} · +237 {formatLocalDisplay(localPhone)}
          </span>
          <p>
            {initialized.mode === 'sandbox'
              ? `Sandbox checkout: confirming will record ${initialized.votes.toLocaleString()} votes (${initialized.amountFcfa.toLocaleString()} FCFA) for ${contestantName} in Firestore.`
              : initialized.providerMessage ||
                `Approve the ${initialized.amountFcfa.toLocaleString()} FCFA prompt sent to +237 ${formatLocalDisplay(localPhone)}.`}
          </p>
          <p className="checkout-ref">Ref: {initialized.transactionId}</p>
          {error && (
            <div className="checkout-error" role="alert">
              {error}
            </div>
          )}
          <div className="review-actions">
            {initialized.mode === 'sandbox' && (
              <button
                className="btn btn-primary"
                onClick={handleConfirmSandbox}
                disabled={busy}
                type="button"
              >
                {busy ? 'Recording votes…' : `Confirm ${initialized.amountFcfa.toLocaleString()} FCFA`}
              </button>
            )}
            <button
              className="btn btn-secondary"
              onClick={() => {
                setError(null);
                setState('form');
              }}
              disabled={busy}
              type="button"
            >
              Back
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
