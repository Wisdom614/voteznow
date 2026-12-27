'use client';

import Link from 'next/link';
import { ArrowRight, CheckCircle2, ExternalLink, Globe, Save } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useState } from 'react';
import type { ContestantDocument, EventDocument, UserRole } from '@/types/domain';
import { optimizeCloudinaryUrl } from '@/lib/cloudinary/url';
import { formatNumber } from '@/lib/i18n/locale';
import {
  formatExternalUrlDisplay,
  getSafeExternalHref,
} from '@/lib/security/external-url';
import { formatContestantNumber } from '@/lib/utils/ranking';
import { ImageUploadField } from '@/components/shared/image-upload-field';
import styles from '@/app/(contestant)/contestant/contestant-page.module.css';

export function ContestantProfileEditor({
  event,
  contestant,
  userRole,
}: {
  event: EventDocument | null;
  contestant: ContestantDocument | null;
  userRole: UserRole;
}) {
  const locale = useLocale();
  const t = useTranslations('contestant');
  const tCommon = useTranslations('common');
  const tOrg = useTranslations('organizer');
  const [name, setName] = useState(contestant?.name ?? 'Amara Ngono');
  const [city, setCity] = useState(contestant?.city ?? 'Yaoundé');
  const [tagline, setTagline] = useState(
    contestant?.tagline ?? 'Every voice builds a brighter tomorrow.',
  );
  const [websiteUrl, setWebsiteUrl] = useState(contestant?.websiteUrl ?? '');
  const [bio, setBio] = useState(
    contestant?.bio ?? 'A law student and community literacy advocate from Yaoundé.',
  );
  const [photoUrl, setPhotoUrl] = useState<string | null>(contestant?.photoUrl ?? null);
  const [photoPublicId, setPhotoPublicId] = useState<string | null>(
    contestant?.photoPublicId ?? null,
  );
  const [saving, setSaving] = useState(false);
  const [savedMessage, setSavedMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const initials =
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? '')
      .join('') || 'CN';

  const handleSave = async () => {
    setErrorMessage(null);
    setSavedMessage(null);

    if (!event || !contestant) {
      setSavedMessage(t('savedPreview'));
      return;
    }

    setSaving(true);
    try {
      const endpoint =
        userRole === 'super_admin'
          ? `/api/events/${event.id}/contestants/${contestant.id}`
          : '/api/contestant/me';

      const response = await fetch(endpoint, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          city: city || null,
          tagline: tagline || null,
          websiteUrl: websiteUrl.trim() || null,
          bio,
          photoUrl,
          photoPublicId,
        }),
      });

      const payload = (await response.json().catch(() => ({}))) as { error?: string };
      if (!response.ok) {
        setErrorMessage(payload.error ?? 'Could not save profile changes.');
        return;
      }
      setSavedMessage(t('savedFirestore'));
    } catch {
      setErrorMessage('Network error while saving profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <main className={styles.page}>
      <header className={styles.heading}>
        <div>
          <p className="overline">{t('profileOverline')}</p>
          <h1>
            {t('profileLead')} <em>{t('profileEm')}</em>
          </h1>
          <p>{t('profileDesc')}</p>
        </div>
        <button className={styles.primaryBtn} type="button" onClick={handleSave} disabled={saving}>
          <Save size={15} />{' '}
          {saving ? tCommon('saving') : contestant ? t('saveProfile') : t('savePreview')}
        </button>
      </header>

      {savedMessage && (
        <div className={styles.savedNote}>
          <CheckCircle2 size={16} />
          {savedMessage}
        </div>
      )}
      {errorMessage && (
        <div className={styles.errorNote} role="alert">
          {errorMessage}
        </div>
      )}

      <section className={`${styles.grid} ${styles.profileGrid}`}>
        <article className={`${styles.previewCard} ${styles.previewSticky}`}>
          <div
            className={styles.previewPhoto}
            style={{ background: contestant?.color ?? '#e7b27c' }}
          >
            {photoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={optimizeCloudinaryUrl(photoUrl, 'card')}
                alt={name}
                loading="lazy"
                decoding="async"
              />
            ) : (
              <b>{initials}</b>
            )}
            <span>{formatContestantNumber(contestant?.number ?? '01', locale)}</span>
          </div>
          <div className={styles.previewBody}>
            <p className="overline" style={{ marginBottom: 7 }}>
              {(contestant?.category ?? 'Finalist').toUpperCase()} · {city || 'CAMEROON'}
            </p>
            <h3>{name}</h3>
            {tagline && <p className={styles.previewTagline}>“{tagline}”</p>}
            {(() => {
              const safeHref = getSafeExternalHref(websiteUrl);
              const host = formatExternalUrlDisplay(safeHref);
              if (!safeHref || !host) return null;
              return (
                <a
                  href={safeHref}
                  target="_blank"
                  rel="noopener noreferrer nofollow ugc"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 5,
                    fontSize: 12,
                    fontWeight: 700,
                    fontFamily: 'var(--font-jetbrains-mono), monospace',
                    color: '#0e8a73',
                    marginBottom: 6,
                  }}
                >
                  <Globe size={13} aria-hidden="true" />
                  <span>{host}</span>
                  <ExternalLink size={11} aria-hidden="true" />
                </a>
              );
            })()}
            <p>{bio}</p>
            <div className={styles.previewMeta}>
              <span>
                {formatNumber(contestant?.votes ?? 0, locale)} {tCommon('votes')}
              </span>
              {event && contestant && (
                <Link href={`/events/${event.slug}/contestants/${contestant.slug}`}>
                  {t('viewLivePage')} <ArrowRight size={13} />
                </Link>
              )}
            </div>
          </div>
        </article>

        <article className={styles.card}>
          <div className={styles.cardHeader}>
            <h2>{t('editCampaignDetails')}</h2>
            <span className={styles.badge}>
              {contestant ? tOrg('connectedFirestore') : t('previewMode')}
            </span>
          </div>
          <div className={styles.formStack}>
            <ImageUploadField
              label={t('profilePhoto')}
              folder="profiles"
              currentUrl={photoUrl}
              onUploaded={(result) => {
                setPhotoUrl(result.secureUrl);
                setPhotoPublicId(result.publicId);
                setSavedMessage(null);
              }}
            />
            <label className={styles.field}>
              {t('displayName')}
              <input
                type="text"
                maxLength={100}
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  setSavedMessage(null);
                }}
              />
            </label>
            <label className={styles.field}>
              {t('cityRegion')}
              <input
                type="text"
                maxLength={80}
                value={city}
                onChange={(e) => {
                  setCity(e.target.value);
                  setSavedMessage(null);
                }}
              />
            </label>
            <label className={styles.field}>
              {t('campaignTagline')}
              <input
                type="text"
                maxLength={160}
                value={tagline}
                onChange={(e) => {
                  setTagline(e.target.value);
                  setSavedMessage(null);
                }}
              />
            </label>
            <label className={styles.field}>
              {t('websiteUrl')}
              <input
                type="url"
                inputMode="url"
                placeholder={t('websiteUrlPlaceholder')}
                value={websiteUrl}
                onChange={(e) => {
                  setWebsiteUrl(e.target.value);
                  setSavedMessage(null);
                }}
              />
            </label>
            <label className={styles.field}>
              {t('shortBio')}
              <textarea
                rows={5}
                maxLength={1000}
                value={bio}
                onChange={(e) => {
                  setBio(e.target.value);
                  setSavedMessage(null);
                }}
              />
              <span className={styles.fieldMeta}>
                <span>{t('bioChars', { count: bio.length })}</span>
              </span>
            </label>
            {!contestant && <p className={styles.previewHint}>{t('unlinkedHint')}</p>}
            <button
              className={styles.primaryBtn}
              type="button"
              onClick={handleSave}
              disabled={saving}
              style={{ width: '100%' }}
            >
              <Save size={15} />{' '}
              {saving ? tCommon('saving') : contestant ? t('saveProfile') : t('savePreview')}
            </button>
          </div>
        </article>
      </section>
    </main>
  );
}
