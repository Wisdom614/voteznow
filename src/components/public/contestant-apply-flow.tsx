'use client';

import Link from 'next/link';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  Loader2,
  MessageCircle,
  Sparkles,
} from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useEffect, useMemo, useState } from 'react';
import { copyTextReliable } from '@/components/public/candidate-share-kit';
import { ImageUploadField } from '@/components/shared/image-upload-field';
import { optimizeCloudinaryUrl } from '@/lib/cloudinary/url';
import type { PublicEvent } from '@/lib/services/public-data';
import { buildApplicationWhatsappMessage, buildWhatsappUrl } from '@/lib/utils/whatsapp';
import type { ContestantApplicationDocument } from '@/types/domain';
import styles from './contestant-apply.module.css';

const SWATCH_COLORS = ['#b76e59', '#1f4e5f', '#7a2650', '#1d4ed8', '#0f5c38', '#8f671e'];
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type DraftState = {
  name: string;
  category: string;
  city: string;
  applicantPhone: string;
  applicantEmail: string;
  tagline: string;
  bio: string;
  color: string;
  photoUrl: string | null;
  photoPublicId: string | null;
};

type SubmittedResult = {
  application: ContestantApplicationDocument;
  organizerWhatsappPhone: string | null;
};

function initialsOf(name: string): string {
  return (
    name
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? '')
      .join('') || 'CV'
  );
}

export function ContestantApplyFlow({
  event,
  suggestedCategories,
  initialOrganizerWhatsapp,
}: {
  event: PublicEvent;
  suggestedCategories: string[];
  initialOrganizerWhatsapp: string | null;
}) {
  const locale = useLocale() === 'fr' ? 'fr' : 'en';
  const t = useTranslations('apply');
  const storageKey = `voteznow:apply:${event.id}`;

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [name, setName] = useState('');
  const [category, setCategory] = useState(suggestedCategories[0] ?? '');
  const [city, setCity] = useState('');
  const [applicantPhone, setApplicantPhone] = useState('');
  const [applicantEmail, setApplicantEmail] = useState('');
  const [tagline, setTagline] = useState('');
  const [bio, setBio] = useState('');
  const [color, setColor] = useState(SWATCH_COLORS[0]);
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [photoPublicId, setPhotoPublicId] = useState<string | null>(null);
  const [hydrated, setHydrated] = useState(false);

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState<SubmittedResult | null>(null);
  const [copiedMsg, setCopiedMsg] = useState(false);
  const [whatsappClicked, setWhatsappClicked] = useState(false);
  const [origin, setOrigin] = useState('');

  useEffect(() => {
    setOrigin(window.location.origin);
    try {
      const raw = window.localStorage.getItem(storageKey);
      if (raw) {
        const saved = JSON.parse(raw) as Partial<DraftState>;
        if (saved.name) setName(saved.name);
        if (saved.category) setCategory(saved.category);
        if (saved.city) setCity(saved.city);
        if (saved.applicantPhone) setApplicantPhone(saved.applicantPhone);
        if (saved.applicantEmail) setApplicantEmail(saved.applicantEmail);
        if (saved.tagline) setTagline(saved.tagline);
        if (saved.bio) setBio(saved.bio);
        if (saved.color) setColor(saved.color);
        if (saved.photoUrl) setPhotoUrl(saved.photoUrl);
        if (saved.photoPublicId) setPhotoPublicId(saved.photoPublicId);
      }
    } catch {
      // Ignore corrupt or blocked localStorage.
    } finally {
      setHydrated(true);
    }
  }, [storageKey]);

  useEffect(() => {
    if (!hydrated || submitted) return;
    try {
      const draft: DraftState = {
        name,
        category,
        city,
        applicantPhone,
        applicantEmail,
        tagline,
        bio,
        color,
        photoUrl,
        photoPublicId,
      };
      window.localStorage.setItem(storageKey, JSON.stringify(draft));
    } catch {
      // Ignore quota errors.
    }
  }, [
    hydrated,
    submitted,
    storageKey,
    name,
    category,
    city,
    applicantPhone,
    applicantEmail,
    tagline,
    bio,
    color,
    photoUrl,
    photoPublicId,
  ]);

  const clearError = (field: string) => {
    setErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  const validateStep1 = (): Record<string, string> => {
    const errs: Record<string, string> = {};
    if (name.trim().length < 2) errs.name = t('errName');
    if (category.trim().length < 2) errs.category = t('errCategory');
    const digits = applicantPhone.replace(/\D+/g, '');
    if (digits.length < 8) errs.applicantPhone = t('errPhone');
    if (applicantEmail.trim() && !EMAIL_RE.test(applicantEmail.trim())) {
      errs.applicantEmail = t('errEmail');
    }
    return errs;
  };

  const validateStep2 = (): Record<string, string> => {
    const errs: Record<string, string> = {};
    if (bio.trim().length < 10) errs.bio = t('errBio');
    return errs;
  };

  const handleNext = () => {
    setSubmitError(null);
    const stepErrors = step === 1 ? validateStep1() : validateStep2();
    if (Object.keys(stepErrors).length > 0) {
      setErrors(stepErrors);
      return;
    }
    setErrors({});
    setStep((prev) => (prev === 1 ? 2 : 3));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSubmit = async () => {
    setSubmitError(null);
    const allErrors = { ...validateStep1(), ...validateStep2() };
    if (Object.keys(allErrors).length > 0) {
      setErrors(allErrors);
      if (allErrors.name || allErrors.category || allErrors.applicantPhone || allErrors.applicantEmail) {
        setStep(1);
      } else {
        setStep(2);
      }
      return;
    }

    setSubmitting(true);
    try {
      const normalizedPhone = applicantPhone.trim().startsWith('+')
        ? applicantPhone.trim()
        : `+237 ${applicantPhone.trim().replace(/^\+?237\s*/, '')}`;

      const response = await fetch(`/api/events/${encodeURIComponent(event.slug)}/applications`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          category: category.trim(),
          city: city.trim() || null,
          applicantPhone: normalizedPhone,
          applicantEmail: applicantEmail.trim() || null,
          tagline: tagline.trim() || null,
          bio: bio.trim(),
          color,
          photoUrl,
          photoPublicId,
        }),
      });

      const payload = (await response.json().catch(() => ({}))) as {
        error?: string;
        fieldErrors?: Record<string, string>;
        application?: ContestantApplicationDocument;
        organizerWhatsappPhone?: string | null;
      };

      if (!response.ok || !payload.application) {
        if (payload.fieldErrors && Object.keys(payload.fieldErrors).length > 0) {
          setErrors(payload.fieldErrors);
          const firstKey = Object.keys(payload.fieldErrors)[0];
          if (['name', 'category', 'applicantPhone', 'applicantEmail'].includes(firstKey)) {
            setStep(1);
          } else {
            setStep(2);
          }
        }
        setSubmitError(payload.error ?? t('submitFailed'));
        return;
      }

      try {
        window.localStorage.removeItem(storageKey);
      } catch {
        // Ignore storage errors.
      }

      setSubmitted({
        application: payload.application,
        organizerWhatsappPhone: payload.organizerWhatsappPhone ?? initialOrganizerWhatsapp,
      });
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch {
      setSubmitError(t('networkError'));
    } finally {
      setSubmitting(false);
    }
  };

  const whatsappMessage = useMemo(() => {
    if (!submitted) return '';
    const appOrigin = origin || 'https://voteznow.vercel.app';
    const reviewUrl = `${appOrigin}/organizer/events?tab=applications&event=${event.id}`;
    return buildApplicationWhatsappMessage({
      locale,
      eventTitle: event.title,
      applicantName: submitted.application.name,
      category: submitted.application.category,
      city: submitted.application.city,
      refCode: submitted.application.refCode,
      reviewUrl,
    });
  }, [submitted, origin, event.id, event.title, locale]);

  const whatsappUrl = useMemo(() => {
    if (!submitted) return null;
    return buildWhatsappUrl(
      submitted.organizerWhatsappPhone ?? initialOrganizerWhatsapp,
      whatsappMessage,
    );
  }, [submitted, initialOrganizerWhatsapp, whatsappMessage]);

  const handleCopyMessage = async () => {
    const ok = await copyTextReliable(whatsappMessage);
    if (ok) {
      setCopiedMsg(true);
      window.setTimeout(() => setCopiedMsg(false), 2400);
    }
  };

  if (submitted) {
    return (
      <main className={`site-wrap ${styles.page}`}>
        <div className={`${styles.card} ${styles.successCard}`}>
          <div className={styles.successIcon}>
            <CheckCircle2 size={30} />
          </div>
          <h2>{t('successTitle')}</h2>
          <span className={styles.refPill}>#{submitted.application.refCode}</span>
          <p className={styles.handoffText}>
            {whatsappUrl ? t('handoffDesc') : t('handoffNoPhone')}
          </p>

          {whatsappUrl && (
            <>
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={styles.whatsappBtn}
                onClick={() => setWhatsappClicked(true)}
              >
                <MessageCircle size={20} /> {t('sendWhatsappCta')}
              </a>
              <p className={styles.whatsappHint}>
                {whatsappClicked ? t('whatsappOpenedHint') : t('whatsappMicrocopy')}
              </p>
            </>
          )}

          <div className={styles.messageBox}>{whatsappMessage}</div>

          <div className={styles.safetyActions}>
            <button
              type="button"
              className={styles.btnSecondaryFull}
              onClick={handleCopyMessage}
            >
              {copiedMsg ? <Check size={16} /> : <Copy size={16} />}
              {copiedMsg ? t('messageCopied') : t('copyMessage')}
            </button>
            <Link href={`/events/${event.slug}`} className={styles.btnSecondaryFull}>
              <ArrowLeft size={16} /> {t('backToEvent')}
            </Link>
          </div>
        </div>
      </main>
    );
  }

  const progressPct = step === 1 ? 33 : step === 2 ? 66 : 100;
  const bioLen = bio.trim().length;

  return (
    <main className={`site-wrap ${styles.page}`}>
      <Link href={`/events/${event.slug}`} className={styles.backLink}>
        <ArrowLeft size={15} /> {event.title}
      </Link>

      <header className={styles.heroHeader}>
        <p className={styles.kicker}>
          <Sparkles size={13} /> {t('kicker')}
        </p>
        <h1>{t('heading', { event: event.title })}</h1>
        <p>{t('subtitle')}</p>
      </header>

      <div className={styles.card}>
        <div className={styles.stepper}>
          <div className={styles.stepperMeta}>
            <span>{t('stepOf', { step, total: 3 })}</span>
            <span>{t(step === 1 ? 'step1Label' : step === 2 ? 'step2Label' : 'step3Label')}</span>
          </div>
          <div className={styles.progressTrack} aria-hidden="true">
            <div className={styles.progressFill} style={{ width: `${progressPct}%` }} />
          </div>
          <p className={styles.autoSaveNote}>{t('autoSaveHint')}</p>
        </div>

        {submitError && (
          <div className={styles.errorAlert} role="alert" style={{ marginBottom: 16 }}>
            <AlertCircle size={17} />
            <span>{submitError}</span>
          </div>
        )}

        {step === 1 && (
          <div className={styles.stepBody}>
            <div>
              <h2 className={styles.stepTitle}>{t('step1Title')}</h2>
              <p className={styles.stepDesc}>{t('step1Desc')}</p>
            </div>

            <label className={`${styles.field} ${errors.name ? styles.fieldInvalid : ''}`}>
              <span>{t('fullName')} *</span>
              <input
                type="text"
                autoComplete="name"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  clearError('name');
                }}
                placeholder="Amara Ngono"
              />
              {errors.name && <span className={styles.fieldError}>{errors.name}</span>}
            </label>

            <label className={`${styles.field} ${errors.category ? styles.fieldInvalid : ''}`}>
              <span>{t('category')} *</span>
              {suggestedCategories.length > 0 && (
                <div className={styles.chipRow}>
                  {suggestedCategories.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      className={`${styles.chip} ${category === cat ? styles.chipActive : ''}`}
                      onClick={() => {
                        setCategory(cat);
                        clearError('category');
                      }}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              )}
              <input
                type="text"
                value={category}
                onChange={(e) => {
                  setCategory(e.target.value);
                  clearError('category');
                }}
                placeholder={t('categoryPlaceholder')}
              />
              {errors.category && <span className={styles.fieldError}>{errors.category}</span>}
            </label>

            <label className={styles.field}>
              <span>
                {t('city')} <span className={styles.fieldOptional}>({t('optional')})</span>
              </span>
              <input
                type="text"
                autoComplete="address-level2"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="Douala, Yaoundé, Buea..."
              />
            </label>

            <label className={`${styles.field} ${errors.applicantPhone ? styles.fieldInvalid : ''}`}>
              <span>{t('whatsappPhone')} *</span>
              <div
                className={`${styles.phoneWrap} ${errors.applicantPhone ? styles.phoneWrapInvalid : ''}`}
              >
                <span className={styles.phonePrefix}>+237</span>
                <input
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel-national"
                  value={applicantPhone}
                  onChange={(e) => {
                    setApplicantPhone(e.target.value);
                    clearError('applicantPhone');
                  }}
                  placeholder="670 123 456"
                />
              </div>
              <span className={styles.fieldHint}>{t('whatsappPhoneHint')}</span>
              {errors.applicantPhone && (
                <span className={styles.fieldError}>{errors.applicantPhone}</span>
              )}
            </label>

            <label
              className={`${styles.field} ${errors.applicantEmail ? styles.fieldInvalid : ''}`}
            >
              <span>
                {t('email')} <span className={styles.fieldOptional}>({t('optional')})</span>
              </span>
              <input
                type="email"
                inputMode="email"
                autoComplete="email"
                value={applicantEmail}
                onChange={(e) => {
                  setApplicantEmail(e.target.value);
                  clearError('applicantEmail');
                }}
                placeholder="you@example.com"
              />
              {errors.applicantEmail && (
                <span className={styles.fieldError}>{errors.applicantEmail}</span>
              )}
            </label>
          </div>
        )}

        {step === 2 && (
          <div className={styles.stepBody}>
            <div>
              <h2 className={styles.stepTitle}>{t('step2Title')}</h2>
              <p className={styles.stepDesc}>{t('step2Desc')}</p>
            </div>

            <label className={styles.field}>
              <span>
                {t('tagline')} <span className={styles.fieldOptional}>({t('optional')})</span>
              </span>
              <input
                type="text"
                maxLength={160}
                value={tagline}
                onChange={(e) => setTagline(e.target.value)}
                placeholder={t('taglinePlaceholder')}
              />
            </label>

            <label className={`${styles.field} ${errors.bio ? styles.fieldInvalid : ''}`}>
              <span className={styles.metaRow}>
                <span>{t('bio')} *</span>
                <span className={`${styles.charCount} ${bioLen >= 10 ? styles.charCountOk : ''}`}>
                  {bioLen} / 10+
                </span>
              </span>
              <textarea
                rows={4}
                value={bio}
                onChange={(e) => {
                  setBio(e.target.value);
                  clearError('bio');
                }}
                placeholder={t('bioPlaceholder')}
              />
              {errors.bio && <span className={styles.fieldError}>{errors.bio}</span>}
            </label>

            <ImageUploadField
              label={t('photoLabel')}
              folder="applications"
              currentUrl={photoUrl}
              hint={t('photoHint')}
              signatureEndpoint={`/api/events/${encodeURIComponent(event.slug)}/applications/upload-signature`}
              onUploaded={(result) => {
                setPhotoUrl(result.secureUrl);
                setPhotoPublicId(result.publicId);
              }}
            />

            <div className={styles.field}>
              <span>
                {t('accentColor')} <span className={styles.fieldOptional}>({t('optional')})</span>
              </span>
              <div className={styles.colorRow}>
                {SWATCH_COLORS.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    aria-label={hex}
                    className={`${styles.colorSwatch} ${color === hex ? styles.colorSwatchActive : ''}`}
                    style={{ background: hex }}
                    onClick={() => setColor(hex)}
                  />
                ))}
              </div>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className={styles.stepBody}>
            <div>
              <h2 className={styles.stepTitle}>{t('step3Title')}</h2>
              <p className={styles.stepDesc}>{t('step3Desc')}</p>
            </div>

            <div className={styles.previewCard}>
              <div className={styles.previewTop}>
                <div className={styles.previewAvatar} style={{ background: color }}>
                  {photoUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={optimizeCloudinaryUrl(photoUrl, 'thumb')} alt={name} />
                  ) : (
                    initialsOf(name)
                  )}
                </div>
                <div className={styles.previewMeta}>
                  <b>{name.trim() || '—'}</b>
                  <span>
                    {category.trim() || '—'}
                    {city.trim() ? ` · ${city.trim()}` : ''}
                  </span>
                  {tagline.trim() && <small>“{tagline.trim()}”</small>}
                </div>
              </div>
              <p className={styles.previewBio}>{bio.trim()}</p>
            </div>

            <p className={styles.previewNote}>{t('reviewNote')}</p>
          </div>
        )}

        <div className={styles.actions}>
          {step > 1 && (
            <button
              type="button"
              className={styles.btnBack}
              disabled={submitting}
              onClick={() => {
                setErrors({});
                setStep((prev) => (prev === 3 ? 2 : 1));
              }}
            >
              <ArrowLeft size={16} /> {t('back')}
            </button>
          )}
          {step < 3 ? (
            <button type="button" className={styles.btnNext} onClick={handleNext}>
              {t('continue')} <ArrowRight size={16} />
            </button>
          ) : (
            <button
              type="button"
              className={styles.btnNext}
              disabled={submitting}
              onClick={handleSubmit}
            >
              {submitting ? (
                <>
                  <Loader2 size={16} className="animate-spin" /> {t('submitting')}
                </>
              ) : (
                <>
                  {t('submitApplication')} <ArrowRight size={16} />
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </main>
  );
}
