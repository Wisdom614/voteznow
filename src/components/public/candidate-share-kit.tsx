'use client';

import {
  Check,
  Copy,
  Link2,
  MessageCircle,
  Send,
  Share2,
} from 'lucide-react';
import { useEffect, useState } from 'react';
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

function buildRallyText(contestantName: string, contestantNumber: string, eventTitle: string) {
  return `Vote for ${contestantName} (#${contestantNumber}) in ${eventTitle}. Support with MTN MoMo or Orange Money here:`;
}

export function QuickShareTrigger({
  contestantName,
  contestantNumber,
  eventTitle,
  votePath,
  profilePath,
  variant = 'button',
  label = 'Share',
}: {
  contestantName: string;
  contestantNumber: string;
  eventTitle: string;
  votePath: string;
  profilePath: string;
  variant?: 'button' | 'icon';
  label?: string;
}) {
  const [copied, setCopied] = useState(false);

  const handleQuickShare = async () => {
    const origin = typeof window !== 'undefined' ? window.location.origin : '';
    const targetUrl = `${origin}${votePath || profilePath}`;
    const text = buildRallyText(contestantName, contestantNumber, eventTitle);

    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: `Vote for ${contestantName} — ${eventTitle}`,
          text,
          url: targetUrl,
        });
        return;
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') {
          return;
        }
        // Fall through to copy + scroll.
      }
    }

    const ok = await copyTextReliable(targetUrl);
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    }
    const shareEl = document.getElementById('share-candidate');
    if (shareEl) {
      shareEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };

  if (variant === 'icon') {
    return (
      <button
        type="button"
        className={styles.mobileShareBtn}
        onClick={handleQuickShare}
        aria-label={`Share ${contestantName}`}
        title={`Share ${contestantName}`}
      >
        {copied ? <Check size={18} /> : <Share2 size={18} />}
      </button>
    );
  }

  return (
    <button
      type="button"
      className="btn btn-secondary"
      onClick={handleQuickShare}
    >
      {copied ? <Check size={17} /> : <Share2 size={17} />}
      {copied ? 'Link copied' : label}
    </button>
  );
}

export function CandidateShareKit({
  contestantName,
  contestantNumber,
  eventTitle,
  votePath,
  profilePath,
  compact = false,
}: {
  contestantName: string;
  contestantNumber: string;
  eventTitle: string;
  votePath: string;
  profilePath: string;
  compact?: boolean;
}) {
  const [origin, setOrigin] = useState('');
  const [canNativeShare, setCanNativeShare] = useState(false);
  const [mode, setMode] = useState<'vote' | 'profile'>('vote');
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedMsg, setCopiedMsg] = useState(false);

  useEffect(() => {
    setOrigin(window.location.origin);
    setCanNativeShare(typeof navigator !== 'undefined' && typeof navigator.share === 'function');
  }, []);

  const activePath = mode === 'vote' ? votePath : profilePath;
  const activeUrl = origin ? `${origin}${activePath}` : activePath;
  const rallyText = buildRallyText(contestantName, contestantNumber, eventTitle);
  const fullMessage = `${rallyText} ${activeUrl}`;

  const whatsappHref = `https://wa.me/?text=${encodeURIComponent(fullMessage)}`;
  const facebookHref = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(activeUrl)}`;
  const xHref = `https://twitter.com/intent/tweet?text=${encodeURIComponent(rallyText)}&url=${encodeURIComponent(activeUrl)}`;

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

  const handleNativeShare = async () => {
    if (typeof navigator === 'undefined' || typeof navigator.share !== 'function') return;
    try {
      await navigator.share({
        title: `Vote for ${contestantName} — ${eventTitle}`,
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
        <p className={styles.shareCompactTitle}>
          Help {contestantName.split(' ')[0]} get more votes
        </p>
        <div className={styles.shareCompactRow}>
          <a
            href={whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            className={`${styles.channelBtn} ${styles.channelWhatsapp}`}
          >
            <MessageCircle size={16} /> WhatsApp
          </a>
          <button
            type="button"
            className={styles.channelBtn}
            onClick={handleCopyLink}
          >
            {copiedLink ? <Check size={16} /> : <Link2 size={16} />}
            {copiedLink ? 'Copied' : 'Copy link'}
          </button>
          {canNativeShare && (
            <button
              type="button"
              className={styles.channelBtn}
              onClick={handleNativeShare}
            >
              <Share2 size={16} /> Share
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
      aria-label={`Share ${contestantName}`}
    >
      <div className={styles.shareHead}>
        <div>
          <h2>Share {contestantName.split(' ')[0]}</h2>
          <p>Send a direct link so friends and groups can vote in seconds.</p>
        </div>
        <div className={styles.modeToggle} role="tablist" aria-label="Choose link destination">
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
            Direct vote link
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
            Profile link
          </button>
        </div>
      </div>

      <div className={styles.urlBox}>
        <input
          type="text"
          readOnly
          value={activeUrl}
          aria-label="Shareable link"
          onFocus={(e) => e.currentTarget.select()}
        />
        <button type="button" className={styles.copyBtn} onClick={handleCopyLink}>
          {copiedLink ? <Check size={15} /> : <Copy size={15} />}
          {copiedLink ? 'Copied!' : 'Copy link'}
        </button>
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
          <span className={styles.xMark} aria-hidden="true">𝕏</span> Post on X
        </a>
        <button
          type="button"
          className={styles.channelBtn}
          onClick={handleCopyMessage}
        >
          {copiedMsg ? <Check size={15} /> : <Copy size={15} />}
          {copiedMsg ? 'Message copied' : 'Copy message'}
        </button>
        {canNativeShare && (
          <button
            type="button"
            className={styles.channelBtn}
            onClick={handleNativeShare}
          >
            <Share2 size={15} /> More apps
          </button>
        )}
      </div>

      <div className={styles.rallyPreview}>
        <span>Ready-to-post caption</span>
        <p>{fullMessage}</p>
      </div>
    </section>
  );
}

