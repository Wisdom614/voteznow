'use client';

import {
  Check,
  CheckCircle2,
  CircleAlert,
  Copy,
  ExternalLink,
  Globe,
  MessageCircle,
  UserCheck,
  X,
} from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useEffect, useMemo, useState } from 'react';
import { copyTextReliable } from '@/components/public/candidate-share-kit';
import { DEFAULT_PUBLIC_APP_ORIGIN } from '@/lib/app-origin';
import { optimizeCloudinaryUrl } from '@/lib/cloudinary/url';
import { formatDateTime } from '@/lib/i18n/locale';
import {
  formatExternalUrlDisplay,
  getSafeExternalHref,
} from '@/lib/security/external-url';
import {
  buildApprovalWhatsappMessage,
  buildInviteToApplyMessage,
  buildWhatsappUrl,
} from '@/lib/utils/whatsapp';
import type {
  ApplicationStatus,
  ContestantApplicationDocument,
  ContestantDocument,
  EventDocument,
} from '@/types/domain';
import styles from '@/app/(organizer)/organizer/organizer-page.module.css';

function initialsOf(name: string): string {
  return (
    name
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? '')
      .join('') || 'AP'
  );
}

function suggestNextNumber(existingContestants: ContestantDocument[]): string {
  let maxNum = 0;
  for (const c of existingContestants) {
    const parsed = parseInt(String(c.number).replace(/\D+/g, ''), 10);
    if (Number.isFinite(parsed) && parsed > maxNum) maxNum = parsed;
  }
  return String(maxNum + 1).padStart(2, '0');
}

export function OrganizerApplicationsQueue({
  event,
  applications,
  contestants,
  onReviewed,
  onSwitchToBranding,
}: {
  event: EventDocument;
  applications: ContestantApplicationDocument[];
  contestants: ContestantDocument[];
  onReviewed: (
    updatedApp: ContestantApplicationDocument,
    createdContestant: ContestantDocument | null,
  ) => void;
  onSwitchToBranding: () => void;
}) {
  const locale = useLocale() === 'fr' ? 'fr' : 'en';
  const t = useTranslations('organizer');
  const tCommon = useTranslations('common');

  const [filter, setFilter] = useState<'pending' | 'approved' | 'rejected' | 'all'>('pending');
  const [numberById, setNumberById] = useState<Record<string, string>>({});
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [copiedApply, setCopiedApply] = useState(false);
  const [zoomPhoto, setZoomPhoto] = useState<{ url: string; name: string } | null>(null);

  useEffect(() => {
    if (!zoomPhoto) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setZoomPhoto(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [zoomPhoto]);
  const [banner, setBanner] = useState<{
    kind: 'ok' | 'err';
    text: string;
    whatsappUrl?: string | null;
  } | null>(null);

  const origin = typeof window !== 'undefined' ? window.location.origin : DEFAULT_PUBLIC_APP_ORIGIN;
  const applyUrl = `${origin}/events/${event.slug}/apply`;
  const inviteWhatsappUrl = buildWhatsappUrl(
    null,
    buildInviteToApplyMessage({ locale, eventTitle: event.title, applyUrl }),
  );
  const genericShareHref = `https://wa.me/?text=${encodeURIComponent(
    buildInviteToApplyMessage({ locale, eventTitle: event.title, applyUrl }),
  )}`;

  const counts = useMemo(() => {
    const c = { pending: 0, approved: 0, rejected: 0, all: applications.length };
    for (const app of applications) c[app.status] += 1;
    return c;
  }, [applications]);

  const visibleApps = useMemo(
    () => applications.filter((a) => filter === 'all' || a.status === filter),
    [applications, filter],
  );

  const defaultNextNum = useMemo(() => suggestNextNumber(contestants), [contestants]);
  const rejectChips = [
    t('rejectChipIncomplete'),
    t('rejectChipPhoto'),
    t('rejectChipCategory'),
    t('rejectChipDuplicate'),
  ];

  const handleCopyApplyLink = async () => {
    const ok = await copyTextReliable(applyUrl);
    if (ok) {
      setCopiedApply(true);
      window.setTimeout(() => setCopiedApply(false), 2200);
    }
  };

  const handleApprove = async (app: ContestantApplicationDocument) => {
    setBanner(null);
    setBusyId(app.id);
    const chosenNumber = (numberById[app.id] ?? defaultNextNum).trim() || defaultNextNum;
    try {
      const response = await fetch(`/api/events/${event.id}/applications/${app.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'approve',
          assignedNumber: chosenNumber,
        }),
      });
      const payload = (await response.json().catch(() => ({}))) as {
        error?: string;
        application?: ContestantApplicationDocument;
        contestant?: ContestantDocument | null;
      };
      if (!response.ok || !payload.application) {
        setBanner({ kind: 'err', text: payload.error ?? t('appReviewFailed') });
        return;
      }

      onReviewed(payload.application, payload.contestant ?? null);

      const finalNum = payload.contestant?.number ?? payload.application.assignedNumber ?? chosenNumber;
      const voteUrl = payload.contestant
        ? `${origin}/vote/${payload.contestant.id}`
        : `${origin}/events/${event.slug}`;
      const notifyUrl = buildWhatsappUrl(
        app.applicantPhone,
        buildApprovalWhatsappMessage({
          locale,
          eventTitle: event.title,
          applicantName: app.name,
          assignedNumber: finalNum,
          voteUrl,
        }),
      );

      setBanner({
        kind: 'ok',
        text: t('appApprovedBanner', { name: app.name, number: finalNum }),
        whatsappUrl: notifyUrl,
      });
    } catch {
      setBanner({ kind: 'err', text: t('appReviewFailed') });
    } finally {
      setBusyId(null);
    }
  };

  const handleConfirmReject = async (app: ContestantApplicationDocument) => {
    setBanner(null);
    setBusyId(app.id);
    try {
      const response = await fetch(`/api/events/${event.id}/applications/${app.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'reject',
          rejectionReason: rejectReason.trim() || null,
        }),
      });
      const payload = (await response.json().catch(() => ({}))) as {
        error?: string;
        application?: ContestantApplicationDocument;
      };
      if (!response.ok || !payload.application) {
        setBanner({ kind: 'err', text: payload.error ?? t('appReviewFailed') });
        return;
      }
      onReviewed(payload.application, null);
      setRejectingId(null);
      setRejectReason('');
      setBanner({
        kind: 'ok',
        text: t('appRejectedBanner', { name: app.name }),
      });
    } catch {
      setBanner({ kind: 'err', text: t('appReviewFailed') });
    } finally {
      setBusyId(null);
    }
  };

  const statusLabel = (s: ApplicationStatus) => {
    if (s === 'approved') return t('appStatusApproved');
    if (s === 'rejected') return t('appStatusRejected');
    return t('appStatusPending');
  };

  return (
    <section className={styles.card}>
      <div className={styles.cardHeader}>
        <div>
          <p className="overline" style={{ marginBottom: 6 }}>
            {t('appsOverline')}
          </p>
          <h2>
            {t('appsHeadingLead')} <em>{t('appsHeadingEm')}</em>
          </h2>
        </div>
        {event.contestantRegistrationMode !== 'self_apply' ? (
          <button type="button" className={styles.secondaryBtn} onClick={onSwitchToBranding}>
            {t('enableSelfApplyBtn')}
          </button>
        ) : (
          <span className={styles.badge}>{t('selfApplyActiveBadge')}</span>
        )}
      </div>

      {event.contestantRegistrationMode === 'self_apply' ? (
        <div className={styles.applyShareBar}>
          <div className={styles.applyShareText}>
            <b>{t('applyLinkLabel')}</b>
            <span>{applyUrl}</span>
          </div>
          <div className={styles.applyShareActions}>
            <button type="button" className={styles.secondaryBtn} onClick={handleCopyApplyLink}>
              {copiedApply ? <Check size={14} /> : <Copy size={14} />}
              {copiedApply ? tCommon('copied') : t('copyApplyLink')}
            </button>
            <a
              href={inviteWhatsappUrl ?? genericShareHref}
              target="_blank"
              rel="noopener noreferrer"
              className={styles.whatsappMiniBtn}
            >
              <MessageCircle size={14} /> {t('shareApplyWhatsapp')}
            </a>
            <a
              href={`/events/${event.slug}/apply`}
              target="_blank"
              rel="noopener noreferrer"
              className={styles.secondaryBtn}
              aria-label={t('openApplyPage')}
            >
              <ExternalLink size={14} />
            </a>
          </div>
        </div>
      ) : (
        <div className={styles.previewNote} style={{ marginTop: 0, marginBottom: 16 }}>
          <CircleAlert size={16} />
          <span>{t('manualModeNote')}</span>
        </div>
      )}

      {banner && (
        <div
          role={banner.kind === 'err' ? 'alert' : 'status'}
          className={banner.kind === 'ok' ? styles.savedNote : styles.errorNote}
          style={{ marginTop: 0, marginBottom: 16, flexWrap: 'wrap', justifyContent: 'space-between' }}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
            {banner.kind === 'ok' ? <CheckCircle2 size={16} /> : <CircleAlert size={16} />}
            <span>{banner.text}</span>
          </span>
          {banner.whatsappUrl && (
            <a
              href={banner.whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={styles.whatsappMiniBtn}
            >
              <MessageCircle size={14} /> {t('notifyWhatsappBtn')}
            </a>
          )}
        </div>
      )}

      <div className={styles.filterGroup} style={{ marginBottom: 16 }}>
        {(['pending', 'approved', 'rejected', 'all'] as const).map((key) => (
          <button
            key={key}
            type="button"
            className={`${styles.filterBtn} ${filter === key ? styles.filterBtnActive : ''}`}
            onClick={() => setFilter(key)}
          >
            {key === 'pending'
              ? `${t('appStatusPending')} (${counts.pending})`
              : key === 'approved'
                ? `${t('appStatusApproved')} (${counts.approved})`
                : key === 'rejected'
                  ? `${t('appStatusRejected')} (${counts.rejected})`
                  : `${tCommon('all')} (${counts.all})`}
          </button>
        ))}
      </div>

      {visibleApps.length === 0 ? (
        <div className={styles.appEmptyState}>
          <UserCheck size={28} />
          <b>{filter === 'pending' ? t('appsCaughtUpTitle') : t('appsNoneTitle')}</b>
          <p>{filter === 'pending' ? t('appsCaughtUpDesc') : t('appsNoneDesc')}</p>
        </div>
      ) : (
        <div className={styles.appQueueGrid}>
          {visibleApps.map((app) => {
            const chatUrl = buildWhatsappUrl(
              app.applicantPhone,
              locale === 'fr'
                ? `Bonjour ${app.name}, concernant votre candidature ${app.refCode} pour ${event.title}...`
                : `Hi ${app.name}, regarding your application ${app.refCode} for ${event.title}...`,
            );
            const isRejecting = rejectingId === app.id;
            const isBusy = busyId === app.id;
            const assignedVal = numberById[app.id] ?? app.assignedNumber ?? defaultNextNum;

            return (
              <article key={app.id} className={styles.appCard}>
                <div className={styles.appCardHead}>
                  <button
                    type="button"
                    className={styles.appAvatarBtn}
                    style={{ background: app.color }}
                    onClick={() =>
                      app.photoUrl && setZoomPhoto({ url: app.photoUrl, name: app.name })
                    }
                    aria-label={app.name}
                  >
                    {app.photoUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={optimizeCloudinaryUrl(app.photoUrl, 'thumb')}
                        alt={app.name}
                        loading="lazy"
                        decoding="async"
                      />
                    ) : (
                      initialsOf(app.name)
                    )}
                  </button>

                  <div className={styles.appCardIdentity}>
                    <div className={styles.appCardTitleRow}>
                      <b>{app.name}</b>
                      <span
                        className={`${styles.badge} ${
                          app.status === 'pending'
                            ? styles.badgePending
                            : app.status === 'rejected'
                              ? styles.badgeDanger
                              : ''
                        }`}
                      >
                        {statusLabel(app.status)}
                      </span>
                    </div>
                    <small>
                      #{app.refCode} · {app.category}
                      {app.city ? ` · ${app.city}` : ''}
                    </small>
                    {app.createdAt && (
                      <small style={{ color: '#94a3b8' }}>
                        {formatDateTime(app.createdAt, locale)}
                      </small>
                    )}
                  </div>
                </div>

                {app.tagline && <p className={styles.appTagline}>“{app.tagline}”</p>}
                {(() => {
                  const safeUrl = getSafeExternalHref(app.websiteUrl);
                  const displayHost = formatExternalUrlDisplay(safeUrl);
                  if (!safeUrl || !displayHost) return null;
                  return (
                    <a
                      href={safeUrl}
                      target="_blank"
                      rel="noopener noreferrer nofollow ugc"
                      className={styles.appWhatsappLink}
                      style={{
                        width: 'fit-content',
                        maxWidth: '100%',
                        fontFamily: 'var(--font-jetbrains-mono), monospace',
                        fontSize: 12,
                        marginBottom: 8,
                        background: '#f1f5f9',
                        color: '#0f172a',
                        borderColor: '#cbd5e1',
                      }}
                      title={t('inspectWebsite')}
                    >
                      <Globe size={13} aria-hidden="true" />
                      <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {displayHost}
                      </span>
                      <ExternalLink size={12} aria-hidden="true" />
                    </a>
                  );
                })()}
                <p className={styles.appBio}>{app.bio}</p>

                <div className={styles.appContactRow}>
                  {chatUrl ? (
                    <a
                      href={chatUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={styles.appWhatsappLink}
                    >
                      <MessageCircle size={14} /> {app.applicantPhone}
                    </a>
                  ) : (
                    <span>{app.applicantPhone}</span>
                  )}
                  {app.applicantEmail && <span className={styles.appEmail}>{app.applicantEmail}</span>}
                </div>

                {app.status === 'pending' && (
                  <>
                    <div className={styles.appNumberRow}>
                      <label htmlFor={`num-${app.id}`}>{t('assignNumberLabel')}</label>
                      <input
                        id={`num-${app.id}`}
                        type="text"
                        maxLength={10}
                        value={assignedVal}
                        onChange={(e) =>
                          setNumberById((prev) => ({ ...prev, [app.id]: e.target.value }))
                        }
                      />
                    </div>

                    {isRejecting ? (
                      <div className={styles.appRejectBox}>
                        <div className={styles.appChipRow}>
                          {rejectChips.map((chip) => (
                            <button
                              key={chip}
                              type="button"
                              className={`${styles.appChip} ${rejectReason === chip ? styles.appChipActive : ''}`}
                              onClick={() => setRejectReason(chip)}
                            >
                              {chip}
                            </button>
                          ))}
                        </div>
                        <input
                          type="text"
                          value={rejectReason}
                          onChange={(e) => setRejectReason(e.target.value)}
                          placeholder={t('rejectReasonPlaceholder')}
                        />
                        <div className={styles.appCardActions}>
                          <button
                            type="button"
                            className={styles.secondaryBtn}
                            disabled={isBusy}
                            onClick={() => {
                              setRejectingId(null);
                              setRejectReason('');
                            }}
                          >
                            {tCommon('cancel')}
                          </button>
                          <button
                            type="button"
                            className={styles.dangerBtn}
                            disabled={isBusy}
                            onClick={() => handleConfirmReject(app)}
                          >
                            {isBusy ? tCommon('saving') : t('confirmRejectBtn')}
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className={styles.appCardActions}>
                        <button
                          type="button"
                          className={styles.secondaryBtn}
                          disabled={isBusy}
                          onClick={() => {
                            setRejectingId(app.id);
                            setRejectReason('');
                          }}
                        >
                          {t('rejectBtn')}
                        </button>
                        <button
                          type="button"
                          className={styles.primaryBtn}
                          disabled={isBusy}
                          onClick={() => handleApprove(app)}
                        >
                          {isBusy ? tCommon('saving') : t('approvePublishBtn')}
                        </button>
                      </div>
                    )}
                  </>
                )}

                {app.status === 'approved' && (
                  <div className={styles.appFootNote}>
                    <span>
                      {t('approvedAsNumber', { number: app.assignedNumber ?? '—' })}
                    </span>
                    {(() => {
                      const voteUrl = app.approvedContestantId
                        ? `${origin}/vote/${app.approvedContestantId}`
                        : `${origin}/events/${event.slug}`;
                      const notifyUrl = buildWhatsappUrl(
                        app.applicantPhone,
                        buildApprovalWhatsappMessage({
                          locale,
                          eventTitle: event.title,
                          applicantName: app.name,
                          assignedNumber: app.assignedNumber ?? '01',
                          voteUrl,
                        }),
                      );
                      return notifyUrl ? (
                        <a
                          href={notifyUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={styles.appWhatsappLink}
                        >
                          <MessageCircle size={13} /> {t('notifyWhatsappBtn')}
                        </a>
                      ) : null;
                    })()}
                  </div>
                )}

                {app.status === 'rejected' && app.rejectionReason && (
                  <p className={styles.appRejectReason}>
                    {t('rejectionReasonLabel')}: {app.rejectionReason}
                  </p>
                )}
              </article>
            );
          })}
        </div>
      )}

      {zoomPhoto && (
        <div
          className={styles.photoModalBackdrop}
          role="dialog"
          aria-modal="true"
          aria-label={zoomPhoto.name}
          onClick={() => setZoomPhoto(null)}
        >
          <div className={styles.photoModal} onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              className={styles.photoModalClose}
              aria-label={tCommon('close')}
              onClick={() => setZoomPhoto(null)}
            >
              <X size={18} />
            </button>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={optimizeCloudinaryUrl(zoomPhoto.url, 'profile')} alt={zoomPhoto.name} />
            <p>{zoomPhoto.name}</p>
          </div>
        </div>
      )}
    </section>
  );
}
