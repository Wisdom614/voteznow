'use client';

import Link from 'next/link';
import { ArrowRight, CheckCircle2, Save } from 'lucide-react';
import { useState } from 'react';
import type { ContestantDocument, EventDocument, UserRole } from '@/types/domain';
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
  const [name, setName] = useState(contestant?.name ?? 'Amara Ngono');
  const [city, setCity] = useState(contestant?.city ?? 'Yaoundé');
  const [tagline, setTagline] = useState(
    contestant?.tagline ?? 'Every voice builds a brighter tomorrow.',
  );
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
      setSavedMessage('Preview updated locally (link this account to a contestant to save to Firestore).');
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
      setSavedMessage('Profile saved to Firestore.');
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
          <p className="overline">CAMPAIGN PROFILE</p>
          <h1>
            Tell your <em>story.</em>
          </h1>
          <p>
            Upload your photo via Cloudinary and update how voters see your campaign card.
          </p>
        </div>
        <button className={styles.primaryBtn} type="button" onClick={handleSave} disabled={saving}>
          <Save size={15} /> {saving ? 'Saving…' : contestant ? 'Save profile' : 'Save preview'}
        </button>
      </header>

      {savedMessage && (
        <div className={styles.savedNote}>
          <CheckCircle2 size={16} />
          {savedMessage}
        </div>
      )}
      {errorMessage && (
        <div
          className={styles.previewHint}
          style={{ marginTop: 18, background: '#fee7e3', borderColor: '#f7c9c1', color: '#9b3e2e' }}
        >
          {errorMessage}
        </div>
      )}

      <section className={`${styles.grid} ${styles.profileGrid}`}>
        <article className={styles.previewCard}>
          <div
            className={styles.previewPhoto}
            style={{ background: contestant?.color ?? '#e7b27c' }}
          >
            {photoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={photoUrl}
                alt={name}
                style={{
                  position: 'absolute',
                  inset: 0,
                  width: '100%',
                  height: '100%',
                  objectFit: 'cover',
                  objectPosition: 'center 20%',
                  display: 'block',
                }}
              />
            ) : (
              <b>{initials}</b>
            )}
            <span>#{contestant?.number ?? '01'}</span>
          </div>
          <div className={styles.previewBody}>
            <p className="overline" style={{ marginBottom: 7 }}>
              {(contestant?.category ?? 'Finalist').toUpperCase()} · {city || 'CAMEROON'}
            </p>
            <h3>{name}</h3>
            {tagline && <p className={styles.previewTagline}>“{tagline}”</p>}
            <p>{bio}</p>
            <div className={styles.previewMeta}>
              <span>{(contestant?.votes ?? 0).toLocaleString()} votes</span>
              {event && contestant && (
                <Link href={`/events/${event.slug}/contestants/${contestant.slug}`}>
                  View live page <ArrowRight size={13} />
                </Link>
              )}
            </div>
          </div>
        </article>

        <article className={styles.card}>
          <div className={styles.cardHeader}>
            <h2>Edit campaign details</h2>
            <span className={styles.badge}>
              {contestant ? 'Connected to Firestore' : 'Preview mode'}
            </span>
          </div>
          <div className={styles.formStack}>
            <ImageUploadField
              label="Profile photo (Cloudinary)"
              folder="profiles"
              currentUrl={photoUrl}
              onUploaded={(result) => {
                setPhotoUrl(result.secureUrl);
                setPhotoPublicId(result.publicId);
                setSavedMessage(null);
              }}
            />
            <label className={styles.field}>
              Display name
              <input
                type="text"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  setSavedMessage(null);
                }}
              />
            </label>
            <label className={styles.field}>
              City / region
              <input
                type="text"
                value={city}
                onChange={(e) => {
                  setCity(e.target.value);
                  setSavedMessage(null);
                }}
              />
            </label>
            <label className={styles.field}>
              Campaign tagline
              <input
                type="text"
                value={tagline}
                onChange={(e) => {
                  setTagline(e.target.value);
                  setSavedMessage(null);
                }}
              />
            </label>
            <label className={styles.field}>
              Short bio
              <textarea
                rows={4}
                value={bio}
                onChange={(e) => {
                  setBio(e.target.value);
                  setSavedMessage(null);
                }}
              />
            </label>
            {!contestant && (
              <p className={styles.previewHint}>
                No active contestant document is linked to your account yet. An organiser or admin
                can link your UID when adding you to the active competition.
              </p>
            )}
          </div>
        </article>
      </section>
    </main>
  );
}
