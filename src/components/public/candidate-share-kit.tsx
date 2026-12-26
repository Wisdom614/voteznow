'use client';

import {
  Check,
  Copy,
  Link2,
  MessageCircle,
  Send,
  Share2,
} from 'lucide-react';
import { useTranslations } from 'next-intl';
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

export function QuickShareTrigger({
  contestantName,
  contestantNumber,
  eventTitle,
  votePath,
  profilePath,
  variant = 'button',
  label,
}: {
  contestantName: string;
  contestantNumber: string;
  eventTitle: string;
  votePath: string;
  profilePath: string;
  variant?: 'button' | 'icon';
  label?: string;
}) {
  const tCand = useTranslations('candidate');
  const tCommon = useTranslations('common');
  const [copied, setCopied] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [origin, setOrigin] = useState('');

  useEffect(() => {
    setOrigin(window.location.origin);
  }, []);

  const targetPath = profilePath || votePath;
  const targetUrl = origin ? `${origin}${targetPath}` : targetPath;
  const shareText = tCand('rallyText', {
    name: contestantName,
    number: contestantNumber,
    event: eventTitle,
  });
  const whatsappHref = `https://wa.me/?text=${encodeURIComponent(`${shareText} ${targetUrl}`)}`;

  const handleQuickShare = async () => {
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
      <button
        type="button"
        className={styles.mobileShareBtn}
        onClick={handleQuickShare}
        aria-label={tCand('shareAria', { name: contestantName })}
        title={tCand('shareAria', { name: contestantName })}
      >
        {copied ? <Check size={18} /> : <Share2 size={18} />}
      </button>
    );
  }

  return (
    <div className={styles.quickShareWrap}>
      <button
        type="button"
        className="btn btn-secondary"
        aria-expanded={menuOpen}
        onClick={handleQuickShare}
      >
        {copied ? <Check size={17} /> : <Share2 size={17} />}
        <span>{copied ? tCommon('linkCopied') : label ?? tCand('shareToGetVotes')}</span>
      </button>
      {menuOpen && (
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
      )}
    </div>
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
  const tCand = useTranslations('candidate');
  const tCommon = useTranslations('common');
  const [origin, setOrigin] = useState('');
  const [canNativeShare, setCanNativeShare] = useState(false);
  const [mode, setMode] = useState<'vote' | 'profile'>('vote');
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedMsg, setCopiedMsg] = useState(false);

  useEffect(() => {
    setOrigin(window.location.origin);
    setCanNativeShare(typeof navigator !== 'undefined' && typeof navigator.share === 'function');
  }, []);

  const firstName = contestantName.split(' ')[0] || contestantName;
  const activePath = mode === 'vote' ? votePath : profilePath;
  const activeUrl = origin ? `${origin}${activePath}` : activePath;
  const rallyText = tCand('rallyText', {
    name: contestantName,
    number: contestantNumber,
    event: eventTitle,
  });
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
        <div className={styles.modeToggle} role="tablist" aria-label={tCand('chooseDestAria')}>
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
        <p>{fullMessage}</p>
      </div>
    </section>
  );
}
