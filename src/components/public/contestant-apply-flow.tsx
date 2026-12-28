'use client';

import Link from 'next/link';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Camera,
  Check,
  Copy,
  ExternalLink,
  Globe,
  Loader2,
  MessageCircle,
  UserRound,
} from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useEffect, useMemo, useState, type ChangeEvent } from 'react';
import { copyTextReliable } from '@/components/public/candidate-share-kit';
import { DEFAULT_PUBLIC_APP_ORIGIN } from '@/lib/app-origin';
import { uploadImageToCloudinary } from '@/lib/cloudinary/upload';
import { optimizeCloudinaryUrl } from '@/lib/cloudinary/url';
import {
  formatExternalUrlDisplay,
  normalizeAndValidateExternalUrl,
} from '@/lib/security/external-url';
import type { PublicEvent } from '@/lib/services/public-data';
import { buildApplicationWhatsappMessage, buildWhatsappUrl } from '@/lib/utils/whatsapp';
import { formatContestantNumber } from '@/lib/utils/ranking';
import type { ContestantApplicationDocument } from '@/types/domain';
import styles from './contestant-apply.module.css';

const SWATCH_COLORS = ['#ff5a1f', '#0f5c38', '#1d4ed8', '#7a2650', '#1f4e5f', '#8f671e'];
const DEFAULT_STARTUP_TRACKS = {
  en: ['Software & AI', 'Hardware & IoT', 'AgriTech & Industrial', 'FinTech & Campus'],
  fr: ['Logiciel & IA', 'Matériel & IoT', 'AgriTech & Industrie', 'FinTech & Campus'],
} as const;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type DraftState = {
  name: string;
  category: string;
  city: string;
  applicantPhone: string;
  applicantEmail: string;
  tagline: string;
  websiteUrl: string;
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
  const isStartup = event.template === 'startup';
  const trackOptions = useMemo(() => {
    if (suggestedCategories.length > 0) return suggestedCategories;
    return isStartup ? [...DEFAULT_STARTUP_TRACKS[locale]] : [];
  }, [suggestedCategories, isStartup, locale]);
  const storageKey = `voteznow:apply:${event.id}`;

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [stepDir, setStepDir] = useState<'forward' | 'back'>('forward');
  const [draftRestored, setDraftRestored] = useState(false);
  const [name, setName] = useState('');
  const [category, setCategory] = useState(
    suggestedCategories[0] ?? (isStartup ? DEFAULT_STARTUP_TRACKS[locale][0] : ''),
  );
  const [city, setCity] = useState('');
  const [applicantPhone, setApplicantPhone] = useState('');
  const [applicantEmail, setApplicantEmail] = useState('');
  const [showEmail, setShowEmail] = useState(false);
  const [tagline, setTagline] = useState('');
  const [showTagline, setShowTagline] = useState(isStartup);
  const [websiteUrl, setWebsiteUrl] = useState('');
  const [showWebsite, setShowWebsite] = useState(isStartup);
  const [bio, setBio] = useState('');
  const [color, setColor] = useState(SWATCH_COLORS[0]);
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [photoPublicId, setPhotoPublicId] = useState<string | null>(null);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [photoError, setPhotoError] = useState<string | null>(null);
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
        if (saved.applicantEmail) {
          setApplicantEmail(saved.applicantEmail);
          setShowEmail(true);
        }
        if (saved.tagline) {
          setTagline(saved.tagline);
          setShowTagline(true);
        }
        if (saved.websiteUrl) {
          setWebsiteUrl(saved.websiteUrl);
          setShowWebsite(true);
        }
        if (saved.bio) setBio(saved.bio);
        if (saved.color) setColor(saved.color);
        if (saved.photoUrl) setPhotoUrl(saved.photoUrl);
        if (saved.photoPublicId) setPhotoPublicId(saved.photoPublicId);
        if (saved.name || saved.bio || saved.applicantPhone || saved.photoUrl) {
          setDraftRestored(true);
        }
      }
    } catch {
      // Ignore blocked or invalid localStorage.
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
        websiteUrl,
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
    websiteUrl,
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

  const handlePhotoSelect = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhotoError(null);
    setUploadingPhoto(true);
    try {
      const result = await uploadImageToCloudinary(
        file,
        'applications',
        undefined,
        `/api/events/${encodeURIComponent(event.slug)}/applications/upload-signature`,
      );
      setPhotoUrl(result.secureUrl);
      setPhotoPublicId(result.publicId);
    } catch (err) {
      setPhotoError(err instanceof Error ? err.message : t('networkError'));
    } finally {
      setUploadingPhoto(false);
      e.target.value = '';
    }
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
    if (websiteUrl.trim()) {
      const check = normalizeAndValidateExternalUrl(websiteUrl);
      if (!check.valid) {
        errs.websiteUrl = check.reason === 'protocol' ? t('errWebsiteHttps') : t('errWebsite');
      }
    }
    return errs;
  };

  const focusFirstError = (errs: Record<string, string>) => {
    const firstField = Object.keys(errs)[0];
    if (!firstField || typeof document === 'undefined') return;
    window.requestAnimationFrame(() => {
      const el = document.querySelector<HTMLElement>(`[data-apply-field="${firstField}"]`);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        el.focus({ preventScroll: true });
      }
    });
  };

  const handleNext = () => {
    setSubmitError(null);
    const stepErrors = step === 1 ? validateStep1() : validateStep2();
    if (Object.keys(stepErrors).length > 0) {
      setErrors(stepErrors);
      if (stepErrors.applicantEmail) setShowEmail(true);
      focusFirstError(stepErrors);
      return;
    }
    setErrors({});
    setStepDir('forward');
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
          websiteUrl: websiteUrl.trim()
            ? normalizeAndValidateExternalUrl(websiteUrl).normalized ?? websiteUrl.trim()
            : null,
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
    const appOrigin = origin || DEFAULT_PUBLIC_APP_ORIGIN;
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
      window.setTimeout(() => setCopiedMsg(false), 2200);
    }
  };

  if (submitted) {
    return (
      <main className={`site-wrap ${styles.page}`}>
        <div className={`${styles.card} ${styles.successCard}`}>
          <div className={styles.successIcon}>
            <Check size={28} strokeWidth={2.8} />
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
                <MessageCircle size={19} /> {t('sendWhatsappCta')}
              </a>
              <p className={styles.whatsappHint}>
                {whatsappClicked ? t('whatsappOpenedHint') : t('whatsappMicrocopy')}
              </p>
            </>
          )}

          <div className={styles.messageBox}>{whatsappMessage}</div>

          <div className={styles.safetyActions}>
            <button type="button" className={styles.btnSecondaryFull} onClick={handleCopyMessage}>
              {copiedMsg ? <Check size={15} /> : <Copy size={15} />}
              {copiedMsg ? t('messageCopied') : t('copyMessage')}
            </button>
            <Link href={`/events/${event.slug}`} className={styles.btnSecondaryFull}>
              <ArrowLeft size={15} /> {t('backToEvent')}
            </Link>
          </div>
        </div>
      </main>
    );
  }

  const bioLen = bio.trim().length;
  const websiteCheck = useMemo(
    () => normalizeAndValidateExternalUrl(websiteUrl),
    [websiteUrl],
  );
  const websitePreview = websiteUrl.trim() && websiteCheck.valid ? formatExternalUrlDisplay(websiteCheck.normalized) : null;

  return (
    <main className={`site-wrap ${styles.page}`}>
      <div className={styles.topBar}>
        <Link href={`/events/${event.slug}`} className={styles.backLink}>
          <ArrowLeft size={15} /> {t('back')}
        </Link>
        <div className={styles.topMeta}>
          {draftRestored && <span className={styles.draftBadge}>{t('draftRestored')}</span>}
          <span className={styles.stepBadge}>{t('stepOf', { step, total: 3 })}</span>
        </div>
      </div>

      <h1 className={styles.title}>
        {isStartup
          ? t('startupHeading', { event: event.title })
          : t('heading', { event: event.title })}
      </h1>

      <div className={styles.card}>
        <div className={styles.stepBars} aria-hidden="true">
          {[1, 2, 3].map((idx) => (
            <div
              key={idx}
              className={`${styles.stepSegment} ${
                idx < step
                  ? styles.stepSegmentDone
                  : idx === step
                    ? styles.stepSegmentActive
                    : ''
              }`}
            >
              <span className={styles.stepSegmentFill} />
            </div>
          ))}
        </div>

        {submitError && (
          <div className={styles.errorAlert} role="alert">
            <AlertCircle size={16} />
            <span>{submitError}</span>
          </div>
        )}

        <div
          key={step}
          className={`${styles.stepPane} ${
            stepDir === 'back' ? styles.stepPaneBack : styles.stepPaneForward
          }`}
        >
          <h2 className={styles.stepHeading}>
            {step === 1
              ? isStartup
                ? t('startupStep1Title')
                : t('step1Title')
              : step === 2
                ? isStartup
                  ? t('startupStep2Title')
                  : t('step2Title')
                : isStartup
                  ? t('startupStep3Title')
                  : t('step3Title')}
          </h2>

          {step === 1 && (
            <>
              <label className={`${styles.field} ${errors.name ? styles.fieldInvalid : ''}`}>
                <span>{isStartup ? t('startupNameLabel') : t('fullName')}</span>
                <input
                  type="text"
                  data-apply-field="name"
                  autoComplete={isStartup ? 'organization' : 'name'}
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    clearError('name');
                  }}
                  placeholder={isStartup ? t('startupNamePlaceholder') : 'Amara Ngono'}
                />
                {errors.name && <span className={styles.fieldError}>{errors.name}</span>}
              </label>

              <label className={`${styles.field} ${errors.category ? styles.fieldInvalid : ''}`}>
                <span>{isStartup ? t('startupCategoryLabel') : t('category')}</span>
                {trackOptions.length > 0 && (
                  <div
                    className={`${styles.chipRow} ${
                      trackOptions.length >= 2 && trackOptions.length <= 4 ? styles.chipGrid : ''
                    }`}
                  >
                    {trackOptions.map((cat) => (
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
                  data-apply-field="category"
                  value={category}
                  onChange={(e) => {
                    setCategory(e.target.value);
                    clearError('category');
                  }}
                  placeholder={
                    isStartup ? t('startupCategoryPlaceholder') : t('categoryPlaceholder')
                  }
                />
                {errors.category && <span className={styles.fieldError}>{errors.category}</span>}
              </label>

              <label className={styles.field}>
                <span>
                  {isStartup ? t('startupCityLabel') : t('city')}{' '}
                  <span className={styles.fieldOpt}>({t('optional')})</span>
                </span>
                <input
                  type="text"
                  autoComplete="address-level2"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder={isStartup ? t('startupCityPlaceholder') : 'Douala'}
                />
              </label>

              <label
                className={`${styles.field} ${errors.applicantPhone ? styles.fieldInvalid : ''}`}
              >
                <span>{t('whatsappPhone')}</span>
                <div
                  className={`${styles.phoneWrap} ${
                    errors.applicantPhone ? styles.phoneWrapInvalid : ''
                  }`}
                >
                  <span className={styles.phonePrefix}>+237</span>
                  <input
                    type="tel"
                    data-apply-field="applicantPhone"
                    inputMode="tel"
                    autoComplete="tel-national"
                    value={applicantPhone}
                    onChange={(e) => {
                      setApplicantPhone(e.target.value);
                      clearError('applicantPhone');
                    }}
                    onBlur={() => {
                      if (!applicantPhone.trim()) return;
                      const digits = applicantPhone.replace(/\D+/g, '');
                      if (digits.length < 8) {
                        setErrors((prev) => ({ ...prev, applicantPhone: t('errPhone') }));
                      }
                    }}
                    placeholder="670 123 456"
                  />
                </div>
                {errors.applicantPhone ? (
                  <span className={styles.fieldError}>{errors.applicantPhone}</span>
                ) : (
                  <span className={styles.fieldHint}>{t('whatsappPhoneHint')}</span>
                )}
              </label>

              {showEmail ? (
                <label
                  className={`${styles.field} ${errors.applicantEmail ? styles.fieldInvalid : ''}`}
                >
                  <span>
                    {t('email')} <span className={styles.fieldOpt}>({t('optional')})</span>
                  </span>
                  <input
                    type="email"
                    data-apply-field="applicantEmail"
                    inputMode="email"
                    autoComplete="email"
                    value={applicantEmail}
                    onChange={(e) => {
                      setApplicantEmail(e.target.value);
                      clearError('applicantEmail');
                    }}
                    onBlur={() => {
                      if (applicantEmail.trim() && !EMAIL_RE.test(applicantEmail.trim())) {
                        setErrors((prev) => ({ ...prev, applicantEmail: t('errEmail') }));
                      }
                    }}
                    placeholder="founder@startup.cm"
                  />
                  {errors.applicantEmail && (
                    <span className={styles.fieldError}>{errors.applicantEmail}</span>
                  )}
                </label>
              ) : (
                <button
                  type="button"
                  className={styles.optionalToggle}
                  onClick={() => setShowEmail(true)}
                >
                  {t('addEmail')}
                </button>
              )}
            </>
          )}

          {step === 2 && (
            <>
              <div className={styles.photoPickerWrap}>
                <label
                  className={`${styles.photoPickerBtn} ${photoUrl ? styles.photoPickerFilled : ''}`}
                >
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className={styles.hiddenInput}
                    disabled={uploadingPhoto}
                    onChange={handlePhotoSelect}
                  />
                  {uploadingPhoto ? (
                    <Loader2 size={26} className={styles.photoSpinner} />
                  ) : photoUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={optimizeCloudinaryUrl(photoUrl, 'thumb')} alt={name || 'Portrait'} />
                  ) : (
                    <UserRound size={36} strokeWidth={1.6} />
                  )}
                  <span className={styles.photoCamBadge} aria-hidden="true">
                    <Camera size={14} />
                  </span>
                </label>

                <label className={styles.photoLabelText}>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className={styles.hiddenInput}
                    disabled={uploadingPhoto}
                    onChange={handlePhotoSelect}
                  />
                  {uploadingPhoto
                    ? t('photoUploading')
                    : photoUrl
                      ? t('photoChange')
                      : isStartup
                        ? t('startupPhotoTap')
                        : t('photoTap')}
                </label>
                {photoError ? (
                  <span className={styles.fieldError}>{photoError}</span>
                ) : (
                  <span className={styles.photoHint}>
                    {isStartup ? t('startupPhotoHint') : t('photoHint')}
                  </span>
                )}
              </div>

              {showTagline || isStartup ? (
                <label className={styles.field}>
                  <span>
                    {isStartup ? t('startupTaglineLabel') : t('tagline')}{' '}
                    <span className={styles.fieldOpt}>({t('optional')})</span>
                  </span>
                  <input
                    type="text"
                    maxLength={160}
                    value={tagline}
                    onChange={(e) => setTagline(e.target.value)}
                    placeholder={
                      isStartup ? t('startupTaglinePlaceholder') : t('taglinePlaceholder')
                    }
                  />
                </label>
              ) : (
                <button
                  type="button"
                  className={styles.optionalToggle}
                  onClick={() => setShowTagline(true)}
                >
                  {t('addTagline')}
                </button>
              )}

              <label className={`${styles.field} ${errors.bio ? styles.fieldInvalid : ''}`}>
                <span className={styles.metaRow}>
                  <span>{isStartup ? t('startupBioLabel') : t('bio')}</span>
                  <span className={`${styles.charCount} ${bioLen >= 10 ? styles.charCountOk : ''}`}>
                    {bioLen} / 10+
                  </span>
                </span>
                <textarea
                  rows={4}
                  data-apply-field="bio"
                  value={bio}
                  onChange={(e) => {
                    setBio(e.target.value);
                    clearError('bio');
                  }}
                  placeholder={isStartup ? t('startupBioPlaceholder') : t('bioPlaceholder')}
                />
                {errors.bio && <span className={styles.fieldError}>{errors.bio}</span>}
              </label>

              {showWebsite || isStartup ? (
                <label className={`${styles.field} ${errors.websiteUrl ? styles.fieldInvalid : ''}`}>
                  <span>
                    {t('websiteLabel')} <span className={styles.fieldOpt}>({t('optional')})</span>
                  </span>
                  <input
                    type="url"
                    inputMode="url"
                    autoComplete="url"
                    data-apply-field="websiteUrl"
                    value={websiteUrl}
                    onChange={(e) => {
                      setWebsiteUrl(e.target.value);
                      clearError('websiteUrl');
                    }}
                    onBlur={() => {
                      if (!websiteUrl.trim()) return;
                      const check = normalizeAndValidateExternalUrl(websiteUrl);
                      if (check.valid && check.normalized) {
                        setWebsiteUrl(check.normalized);
                        clearError('websiteUrl');
                      } else if (!check.valid) {
                        setErrors((prev) => ({
                          ...prev,
                          websiteUrl:
                            check.reason === 'protocol' ? t('errWebsiteHttps') : t('errWebsite'),
                        }));
                      }
                    }}
                    placeholder={t('websitePlaceholder')}
                  />
                  {errors.websiteUrl ? (
                    <span className={styles.fieldError}>{errors.websiteUrl}</span>
                  ) : websitePreview ? (
                    <span className={styles.websiteOk}>
                      <Globe size={12} aria-hidden="true" />{' '}
                      {t('websitePreviewOk', { host: websitePreview })}
                    </span>
                  ) : (
                    <span className={styles.fieldHint}>{t('websiteHint')}</span>
                  )}
                </label>
              ) : (
                <button
                  type="button"
                  className={styles.optionalToggle}
                  onClick={() => setShowWebsite(true)}
                >
                  {t('addWebsite')}
                </button>
              )}

              {!photoUrl && (
                <div className={styles.field}>
                  <span>{t('accentColor')}</span>
                  <div className={styles.colorRow}>
                    {SWATCH_COLORS.map((hex) => (
                      <button
                        key={hex}
                        type="button"
                        aria-label={hex}
                        className={`${styles.colorSwatch} ${
                          color === hex ? styles.colorSwatchActive : ''
                        }`}
                        style={{ background: hex }}
                        onClick={() => setColor(hex)}
                      />
                    ))}
                  </div>
                </div>
              )}
            </>
          )}

          {step === 3 && (
            <>
              <div className={styles.previewCard}>
                <div className={styles.previewVisual} style={{ background: color }}>
                  <span className={styles.previewBadge}>
                    {formatContestantNumber(t('newBadge'), locale)}
                  </span>
                  {photoUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={optimizeCloudinaryUrl(photoUrl, 'card')} alt={name} />
                  ) : (
                    initialsOf(name)
                  )}
                </div>
                <div className={styles.previewBody}>
                  <span className={styles.previewCat}>
                    {category.trim()}
                    {city.trim() ? ` · ${city.trim()}` : ''}
                  </span>
                  <b>{name.trim()}</b>
                  {tagline.trim() && <span className={styles.previewTagline}>{tagline.trim()}</span>}
                  {websitePreview && (
                    <span className={styles.previewWebsite}>
                      <Globe size={12} aria-hidden="true" />
                      <span>{websitePreview}</span>
                      <ExternalLink size={11} aria-hidden="true" />
                    </span>
                  )}
                  <p className={styles.previewBio}>{bio.trim()}</p>
                </div>
              </div>

              <div className={styles.reviewEditRow}>
                <button
                  type="button"
                  className={styles.reviewEditBtn}
                  onClick={() => {
                    setStepDir('back');
                    setStep(1);
                  }}
                >
                  {t('editStep1')}
                </button>
                <button
                  type="button"
                  className={styles.reviewEditBtn}
                  onClick={() => {
                    setStepDir('back');
                    setStep(2);
                  }}
                >
                  {t('editStep2')}
                </button>
              </div>

              <p className={styles.reviewNote}>{t('reviewNote')}</p>
            </>
          )}
        </div>

        <div className={styles.actions}>
          {step > 1 && (
            <button
              type="button"
              className={styles.btnBack}
              aria-label={locale === 'fr' ? 'Retour' : 'Back'}
              disabled={submitting || uploadingPhoto}
              onClick={() => {
                setErrors({});
                setStepDir('back');
                setStep((prev) => (prev === 3 ? 2 : 1));
              }}
            >
              <ArrowLeft size={16} />
            </button>
          )}
          {step < 3 ? (
            <button
              type="button"
              className={styles.btnNext}
              disabled={uploadingPhoto}
              onClick={handleNext}
            >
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
                  <Loader2 size={16} className={styles.photoSpinner} /> {t('submitting')}
                </>
              ) : (
                <>
                  {isStartup ? t('startupSubmitCta') : t('submitApplication')}{' '}
                  <ArrowRight size={16} />
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </main>
  );
}
