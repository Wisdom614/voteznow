'use client';

import Link from 'next/link';
import { optimizeCloudinaryUrl } from '@/lib/cloudinary/url';
import {
  ArrowRight,
  Check,
  CheckCircle2,
  CircleAlert,
  Copy,
  Eye,
  EyeOff,
  Pencil,
  Plus,
  Save,
  Sparkles,
  Trash2,
  UserPlus,
} from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import type {
  ContestantApplicationDocument,
  ContestantDocument,
  ContestantRegistrationMode,
  EventDefaultLanguage,
  EventDocument,
  EventHeroVisualMode,
  EventLogoMode,
  EventTemplateKey,
  OrganizerCommercialModel,
  ResultVisibility,
  VotingMode,
} from '@/types/domain';
import { DEFAULT_PRICE_PER_VOTE_FCFA } from '@/lib/constants/voting-packages';
import {
  formatNumber,
  isoToWatDatetimeLocal,
  watDatetimeLocalToIso,
} from '@/lib/i18n/locale';
import {
  buildCompetitionRankMap,
  formatContestantNumber,
  formatOrdinalRank,
} from '@/lib/utils/ranking';
import { getEventVotingPhase } from '@/lib/utils/event-lifecycle';
import { copyTextReliable } from '@/components/public/candidate-share-kit';
import { EventPromoSheet } from '@/components/public/event-promo-sheet';
import { PromoKitSheet } from '@/components/public/promo-kit-sheet';
import {
  EVENT_TEMPLATE_LIST,
  eventMonogram,
  getEventTemplate,
} from '@/features/event-templates/registry';
import { TemplatePreviewStudio } from '@/features/event-templates/template-preview-studio';
import { OrganizerApplicationsQueue } from '@/features/events/organizer-applications-queue';
import { OrganizerWinnersPanel } from '@/features/events/organizer-winners-panel';
import { ImageUploadField } from '@/components/shared/image-upload-field';
import styles from '@/app/(organizer)/organizer/organizer-page.module.css';

type FieldErrors = Record<string, string>;

type ApiErrorPayload = {
  error?: string;
  fieldErrors?: FieldErrors;
  issues?: {
    formErrors?: string[];
    fieldErrors?: Record<string, string[] | undefined>;
  };
};

type FeedbackState = {
  kind: 'ok' | 'err';
  text: string;
  items?: string[];
} | null;

const SLUG_RE = /^[a-z0-9-]+$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 70);
}

function toDatetimeLocalValue(iso?: string | null): string {
  return isoToWatDatetimeLocal(iso);
}

function toIsoOrNull(localValue: string): string | null {
  return watDatetimeLocalToIso(localValue);
}

function parseRules(text: string): string[] {
  return text
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);
}

function extractApiFieldErrors(payload: ApiErrorPayload): FieldErrors {
  const out: FieldErrors = {};
  if (payload.fieldErrors && typeof payload.fieldErrors === 'object') {
    for (const [k, v] of Object.entries(payload.fieldErrors)) {
      if (typeof v === 'string' && v.trim()) out[k] = v.trim();
    }
  }
  const flattened = payload.issues?.fieldErrors;
  if (flattened && typeof flattened === 'object') {
    for (const [k, list] of Object.entries(flattened)) {
      if (!out[k] && Array.isArray(list) && typeof list[0] === 'string' && list[0].trim()) {
        out[k] = list[0].trim();
      }
    }
  }
  return out;
}

function scrollToFirstError(scopePrefix: string, errors: FieldErrors) {
  const firstKey = Object.keys(errors)[0];
  if (!firstKey || typeof document === 'undefined') return;
  const target = document.querySelector(`[data-field="${scopePrefix}-${firstKey}"]`);
  if (target instanceof HTMLElement) {
    target.scrollIntoView({ behavior: 'smooth', block: 'center' });
    const control = target.querySelector('input, textarea, select');
    if (control instanceof HTMLElement) {
      control.focus({ preventScroll: true });
    }
  }
}

export function OrganizerEventsStudio({
  initialEvents,
  initialContestantsByEvent,
  initialApplicationsByEvent = {},
  defaultOrganizerName,
  defaultWhatsappPhone = '',
}: {
  initialEvents: EventDocument[];
  initialContestantsByEvent: Record<string, ContestantDocument[]>;
  initialApplicationsByEvent?: Record<string, ContestantApplicationDocument[]>;
  defaultOrganizerName: string;
  defaultWhatsappPhone?: string;
}) {
  const locale = useLocale();
  const t = useTranslations('organizer');
  const tCommon = useTranslations('common');
  const tTplAll = useTranslations('templates');

  const [events, setEvents] = useState<EventDocument[]>(initialEvents);
  const [selectedEventId, setSelectedEventId] = useState<string | null>(
    initialEvents.find((e) => e.status === 'active')?.id ?? initialEvents[0]?.id ?? null,
  );
  const [contestantsByEvent, setContestantsByEvent] = useState(initialContestantsByEvent);
  const [applicationsByEvent, setApplicationsByEvent] = useState(initialApplicationsByEvent);
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'draft' | 'completed'>('all');
  const [activeStudioTab, setActiveStudioTab] = useState<
    'branding' | 'theme' | 'roster' | 'applications' | 'winners'
  >('branding');

  const handleWinnerEventUpdated = useCallback((updatedEvent: EventDocument) => {
    setEvents((prev) =>
      prev.map((ev) => (ev.id === updatedEvent.id ? updatedEvent : ev)),
    );
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const targetEventId = params.get('event');
    const targetTab = params.get('tab');
    if (targetEventId && initialEvents.some((e) => e.id === targetEventId)) {
      setSelectedEventId(targetEventId);
    }
    if (
      targetTab === 'applications' ||
      targetTab === 'roster' ||
      targetTab === 'theme' ||
      targetTab === 'branding' ||
      targetTab === 'winners'
    ) {
      setActiveStudioTab(targetTab);
    }
  }, [initialEvents]);
  const [showDraftForm, setShowDraftForm] = useState(initialEvents.length === 0);
  const [showContestantForm, setShowContestantForm] = useState(false);
  const [feedback, setFeedback] = useState<FeedbackState>(null);
  const [saving, setSaving] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Field-level error maps
  const [draftErrors, setDraftErrors] = useState<FieldErrors>({});
  const [editErrors, setEditErrors] = useState<FieldErrors>({});
  const [contestantErrors, setContestantErrors] = useState<FieldErrors>({});
  const [editContestantErrors, setEditContestantErrors] = useState<FieldErrors>({});

  // Create draft event form
  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [slugTouched, setSlugTouched] = useState(false);
  const [organizerName, setOrganizerName] = useState(defaultOrganizerName);
  const [votingStartsAt, setVotingStartsAt] = useState('');
  const [closesAt, setClosesAt] = useState('');
  const [description, setDescription] = useState('');
  const [template, setTemplate] = useState<EventTemplateKey>('royal');
  const [heroVisualMode, setHeroVisualMode] = useState<EventHeroVisualMode>('stage');
  const [heroKicker, setHeroKicker] = useState('');
  const [ctaLabel, setCtaLabel] = useState('');
  const [defaultLanguage, setDefaultLanguage] = useState<EventDefaultLanguage>('auto');
  const [votingMode] = useState<VotingMode>('paid');
  const [pricePerVoteFcfa, setPricePerVoteFcfa] = useState(String(DEFAULT_PRICE_PER_VOTE_FCFA));
  const [resultVisibility, setResultVisibility] = useState<ResultVisibility>('live');
  const [commercialModel, setCommercialModel] =
    useState<OrganizerCommercialModel>('revenue_share');
  const [coverImageUrl, setCoverImageUrl] = useState<string | null>(null);
  const [logoMode, setLogoMode] = useState<EventLogoMode>('letter');
  const [logoUrl, setLogoUrl] = useState<string | null>(null);
  const [logoLetters, setLogoLetters] = useState('');
  const [supportEmail, setSupportEmail] = useState('');
  const [supportPhone, setSupportPhone] = useState('');
  const [registrationMode, setRegistrationMode] = useState<ContestantRegistrationMode>('manual');
  const [applicationWhatsappPhone, setApplicationWhatsappPhone] = useState(defaultWhatsappPhone);
  const [rulesText, setRulesText] = useState('');

  // Selected event editor state
  const selectedEvent = events.find((e) => e.id === selectedEventId) ?? events[0] ?? null;
  const inFlightEventDataRef = useRef<Set<string>>(new Set());

  // Lazily load contestants and applications when switching to an event that wasn't preloaded.
  useEffect(() => {
    const eventId = selectedEvent?.id;
    if (!eventId) return;
    const needsContestants = !(eventId in contestantsByEvent);
    const needsApplications = !(eventId in applicationsByEvent);
    if (!needsContestants && !needsApplications) return;
    if (inFlightEventDataRef.current.has(eventId)) return;

    const controller = new AbortController();
    inFlightEventDataRef.current.add(eventId);

    const loadMissing = async () => {
      try {
        const [contestantsRes, applicationsRes] = await Promise.all([
          needsContestants
            ? fetch(`/api/events/${eventId}/contestants`, { signal: controller.signal })
            : Promise.resolve(null),
          needsApplications
            ? fetch(`/api/events/${eventId}/applications`, { signal: controller.signal })
            : Promise.resolve(null),
        ]);

        if (contestantsRes?.ok) {
          const data = (await contestantsRes.json()) as { contestants?: ContestantDocument[] };
          if (!controller.signal.aborted && Array.isArray(data.contestants)) {
            setContestantsByEvent((prev) =>
              eventId in prev ? prev : { ...prev, [eventId]: data.contestants! },
            );
          }
        }

        if (applicationsRes?.ok) {
          const data = (await applicationsRes.json()) as {
            applications?: ContestantApplicationDocument[];
          };
          if (!controller.signal.aborted && Array.isArray(data.applications)) {
            setApplicationsByEvent((prev) =>
              eventId in prev ? prev : { ...prev, [eventId]: data.applications! },
            );
          }
        }
      } catch (err) {
        if (!controller.signal.aborted) {
          console.error('Failed to lazily load event data:', err);
        }
      } finally {
        inFlightEventDataRef.current.delete(eventId);
      }
    };

    void loadMissing();

    return () => {
      controller.abort();
      inFlightEventDataRef.current.delete(eventId);
    };
  }, [selectedEvent?.id, contestantsByEvent, applicationsByEvent]);
  const [editTitle, setEditTitle] = useState('');
  const [editSlug, setEditSlug] = useState('');
  const [editOrganizerName, setEditOrganizerName] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editPrice, setEditPrice] = useState(String(DEFAULT_PRICE_PER_VOTE_FCFA));
  const [editVotingStartsAt, setEditVotingStartsAt] = useState('');
  const [editClosesAt, setEditClosesAt] = useState('');
  const [editDefaultLanguage, setEditDefaultLanguage] = useState<EventDefaultLanguage>('auto');
  const [editHeroKicker, setEditHeroKicker] = useState('');
  const [editCtaLabel, setEditCtaLabel] = useState('');
  const [editCoverUrl, setEditCoverUrl] = useState<string | null>(null);
  const [editLogoMode, setEditLogoMode] = useState<EventLogoMode>('letter');
  const [editLogoUrl, setEditLogoUrl] = useState<string | null>(null);
  const [editLogoLetters, setEditLogoLetters] = useState('');
  const [editRulesText, setEditRulesText] = useState('');
  const [editSupportEmail, setEditSupportEmail] = useState('');
  const [editSupportPhone, setEditSupportPhone] = useState('');
  const [editRegistrationMode, setEditRegistrationMode] =
    useState<ContestantRegistrationMode>('manual');
  const [editApplicationWhatsappPhone, setEditApplicationWhatsappPhone] = useState('');

  useEffect(() => {
    if (!selectedEvent) return;
    setEditTitle(selectedEvent.title);
    setEditSlug(selectedEvent.slug);
    setEditOrganizerName(selectedEvent.organizerName);
    setEditDescription(selectedEvent.description);
    setEditPrice(String(selectedEvent.pricePerVoteFcfa ?? DEFAULT_PRICE_PER_VOTE_FCFA));
    setEditVotingStartsAt(toDatetimeLocalValue(selectedEvent.votingStartsAt));
    setEditClosesAt(toDatetimeLocalValue(selectedEvent.closesAt));
    setEditDefaultLanguage(
      selectedEvent.defaultLanguage === 'en' || selectedEvent.defaultLanguage === 'fr'
        ? selectedEvent.defaultLanguage
        : 'auto',
    );
    setEditHeroKicker(selectedEvent.heroKicker ?? '');
    setEditCtaLabel(selectedEvent.ctaLabel ?? '');
    setEditCoverUrl(selectedEvent.coverImageUrl ?? null);
    setEditLogoMode(
      selectedEvent.logoMode === 'image' && selectedEvent.logoUrl ? 'image' : 'letter',
    );
    setEditLogoUrl(selectedEvent.logoUrl ?? null);
    setEditLogoLetters(selectedEvent.logoLetters ?? '');
    setEditRulesText(Array.isArray(selectedEvent.rules) ? selectedEvent.rules.join('\n') : '');
    setEditSupportEmail(selectedEvent.supportEmail ?? '');
    setEditSupportPhone(selectedEvent.supportPhone ?? '');
    setEditRegistrationMode(
      selectedEvent.contestantRegistrationMode === 'self_apply' ? 'self_apply' : 'manual',
    );
    setEditApplicationWhatsappPhone(
      selectedEvent.applicationWhatsappPhone ?? selectedEvent.supportPhone ?? defaultWhatsappPhone,
    );
    setEditErrors({});
  }, [selectedEvent, defaultWhatsappPhone]);

  // Add contestant form
  const [cName, setCName] = useState('');
  const [cNumber, setCNumber] = useState('01');
  const [cCategory, setCCategory] = useState('People’s Choice');
  const [cCity, setCCity] = useState('');
  const [cTagline, setCTagline] = useState('');
  const [cWebsiteUrl, setCWebsiteUrl] = useState('');
  const [cBio, setCBio] = useState('');
  const [cColor, setCColor] = useState('#b76e59');
  const [cPhotoUrl, setCPhotoUrl] = useState<string | null>(null);
  const [cPhotoPublicId, setCPhotoPublicId] = useState<string | null>(null);

  // Edit / share / delete contestant state
  const [editingContestantId, setEditingContestantId] = useState<string | null>(null);
  const [ecName, setEcName] = useState('');
  const [ecNumber, setEcNumber] = useState('');
  const [ecCategory, setEcCategory] = useState('');
  const [ecCity, setEcCity] = useState('');
  const [ecTagline, setEcTagline] = useState('');
  const [ecWebsiteUrl, setEcWebsiteUrl] = useState('');
  const [ecBio, setEcBio] = useState('');
  const [ecColor, setEcColor] = useState('#b76e59');
  const [ecPhotoUrl, setEcPhotoUrl] = useState<string | null>(null);
  const [ecPhotoPublicId, setEcPhotoPublicId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [promoContestant, setPromoContestant] = useState<ContestantDocument | null>(null);
  const [eventPromoOpen, setEventPromoOpen] = useState(false);

  const selectedContestants = selectedEvent ? contestantsByEvent[selectedEvent.id] ?? [] : [];
  const selectedApplications = selectedEvent ? applicationsByEvent[selectedEvent.id] ?? [] : [];
  const pendingApplicationsCount = selectedApplications.filter((a) => a.status === 'pending').length;
  const contestantRankById = buildCompetitionRankMap(selectedContestants);
  const visibleEvents = events.filter((e) => statusFilter === 'all' || e.status === statusFilter);
  const activeTemplateMeta = selectedEvent ? getEventTemplate(selectedEvent.template) : null;

  const filterLabel = (f: 'all' | 'active' | 'draft' | 'completed') => {
    if (f === 'all') return tCommon('all');
    if (f === 'active') return tCommon('active');
    if (f === 'draft') return tCommon('draft');
    return tCommon('completed');
  };

  const eventFieldLabel = (key: string): string => {
    const map: Record<string, string> = {
      title: t('competitionTitle'),
      slug: t('urlSlug'),
      organizerName: t('presenterName'),
      description: t('descriptionLabel'),
      pricePerVoteFcfa: t('pricePerVoteFcfa'),
      votingStartsAt: t('startsAtLabel'),
      closesAt: t('closesAtLabel'),
      logoUrl: t('eventLogoLabel'),
      logoLetters: t('logoLettersLabel'),
      coverImageUrl: t('coverPosterLabel'),
      heroKicker: t('heroKickerLabel'),
      ctaLabel: t('ctaLabelField'),
      supportEmail: t('supportEmailLabel'),
      supportPhone: t('supportPhoneLabel'),
      rules: t('rulesOptional'),
    };
    return map[key] ?? key;
  };

  const contestantFieldLabel = (key: string): string => {
    const map: Record<string, string> = {
      name: t('fullName'),
      slug: t('urlSlug'),
      number: t('contestantNumber'),
      category: t('category'),
      city: t('cityRegion'),
      tagline: t('shortTagline'),
      websiteUrl: t('websiteUrlLabel'),
      bio: t('shortBio'),
      color: t('accentColour'),
      photoUrl: t('contestantPhoto'),
    };
    return map[key] ?? key;
  };

  const clearFieldError = (
    setter: React.Dispatch<React.SetStateAction<FieldErrors>>,
    key: string,
  ) => {
    setter((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const showValidationBanner = (
    errors: FieldErrors,
    labelFn: (key: string) => string,
    scopePrefix: string,
  ) => {
    const items = Object.entries(errors).map(([key, msg]) => `${labelFn(key)}: ${msg}`);
    setFeedback({
      kind: 'err',
      text: t('validationBannerTitle'),
      items,
    });
    scrollToFirstError(scopePrefix, errors);
  };

  const validateEventFields = (values: {
    title: string;
    slug: string;
    organizerName: string;
    description: string;
    priceRaw: string;
    votingStartsAtRaw: string;
    closesAtRaw: string;
    logoMode: EventLogoMode;
    logoUrl: string | null;
    logoLetters: string;
    heroKicker: string;
    ctaLabel: string;
    supportEmail: string;
    supportPhone: string;
    rules: string[];
  }): FieldErrors => {
    const errs: FieldErrors = {};
    const trimmedTitle = values.title.trim();
    const trimmedSlug = values.slug.trim();
    const trimmedOrg = values.organizerName.trim();
    const trimmedDesc = values.description.trim();
    const trimmedEmail = values.supportEmail.trim();
    const trimmedPhone = values.supportPhone.trim();
    const price = Number(values.priceRaw);

    if (trimmedTitle.length < 3) errs.title = t('errTitleMin');
    else if (trimmedTitle.length > 120) errs.title = t('errTitleMax');

    if (trimmedSlug.length < 3) errs.slug = t('errSlugMin');
    else if (trimmedSlug.length > 80) errs.slug = t('errSlugMax');
    else if (!SLUG_RE.test(trimmedSlug)) errs.slug = t('errSlugFormat');

    if (trimmedOrg.length < 2) errs.organizerName = t('errOrgMin');

    if (trimmedDesc.length < 10) errs.description = t('errDescMin');
    else if (trimmedDesc.length > 1000) errs.description = t('errDescMax');

    if (!Number.isFinite(price) || !Number.isInteger(price)) {
      errs.pricePerVoteFcfa = t('errPriceInt');
    } else if (price < 10 || price > 100000) {
      errs.pricePerVoteFcfa = t('errPriceRange');
    }

    const startIso = values.votingStartsAtRaw ? toIsoOrNull(values.votingStartsAtRaw) : null;
    const closeIso = values.closesAtRaw ? toIsoOrNull(values.closesAtRaw) : null;
    if (values.votingStartsAtRaw && !startIso) {
      errs.votingStartsAt = t('errStartsAt');
    }
    if (values.closesAtRaw && !closeIso) {
      errs.closesAt = t('errClosesAt');
    }
    if (startIso && closeIso && Date.parse(startIso) >= Date.parse(closeIso)) {
      errs.votingStartsAt = t('errStartBeforeClose');
    }

    if (values.logoMode === 'letter' && values.logoLetters.trim().length > 3) {
      errs.logoLetters = t('errLogoLettersMax');
    }

    if (values.heroKicker.trim().length > 60) {
      errs.heroKicker = t('errHeroKickerMax');
    }

    if (values.ctaLabel.trim().length > 40) {
      errs.ctaLabel = t('errCtaLabelMax');
    }

    if (trimmedEmail && !EMAIL_RE.test(trimmedEmail)) {
      errs.supportEmail = t('errSupportEmail');
    }

    if (trimmedPhone.length > 30) {
      errs.supportPhone = t('errSupportPhoneMax');
    }

    if (values.rules.length > 12) {
      errs.rules = t('errRulesMax');
    } else if (values.rules.some((line) => line.length > 200)) {
      errs.rules = t('errRuleLineMax');
    }

    return errs;
  };

  const validateContestantFields = (values: {
    name: string;
    number: string;
    category: string;
    city: string;
    tagline: string;
    bio: string;
  }): FieldErrors => {
    const errs: FieldErrors = {};
    const slugValue = slugify(values.name);
    if (values.name.trim().length < 2) errs.name = t('errNameMin');
    else if (slugValue.length < 2) errs.slug = t('errSlugMin');
    if (values.number.trim().length < 1) errs.number = t('errNumberReq');
    if (values.category.trim().length < 2) errs.category = t('errCategoryMin');
    if (values.city.trim().length > 80) errs.city = t('errCityMax');
    if (values.tagline.trim().length > 160) errs.tagline = t('errTaglineMax');
    if (values.bio.trim().length < 10) errs.bio = t('errBioMin');
    return errs;
  };

  const handleCreateDraft = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setFeedback(null);

    const effectiveSlug = slug.trim() || slugify(title);
    const rules = parseRules(rulesText);
    const clientErrors = validateEventFields({
      title,
      slug: effectiveSlug,
      organizerName: organizerName || defaultOrganizerName,
      description,
      priceRaw: pricePerVoteFcfa,
      votingStartsAtRaw: votingStartsAt,
      closesAtRaw: closesAt,
      logoMode,
      logoUrl,
      logoLetters,
      heroKicker,
      ctaLabel,
      supportEmail,
      supportPhone,
      rules,
    });

    if (Object.keys(clientErrors).length > 0) {
      setDraftErrors(clientErrors);
      showValidationBanner(clientErrors, eventFieldLabel, 'draft');
      return;
    }

    setDraftErrors({});
    setSaving(true);
    try {
      const unitPrice = Math.round(Number(pricePerVoteFcfa));
      const response = await fetch('/api/events', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: title.trim(),
          slug: effectiveSlug,
          organizerName: (organizerName || defaultOrganizerName).trim(),
          description: description.trim(),
          template,
          heroVisualMode,
          heroKicker: heroKicker.trim() || null,
          ctaLabel: ctaLabel.trim() || null,
          defaultLanguage,
          votingMode,
          pricePerVoteFcfa: unitPrice,
          resultVisibility,
          commercialModel,
          votingStartsAt: toIsoOrNull(votingStartsAt),
          closesAt: toIsoOrNull(closesAt),
          coverImageUrl,
          logoMode,
          logoUrl: logoMode === 'image' ? logoUrl : null,
          logoLetters: logoMode === 'letter' ? logoLetters.trim().toUpperCase() || null : null,
          supportEmail: supportEmail.trim() || null,
          supportPhone: supportPhone.trim() || null,
          contestantRegistrationMode: registrationMode,
          applicationWhatsappPhone:
            registrationMode === 'self_apply'
              ? applicationWhatsappPhone.trim() || supportPhone.trim() || null
              : null,
          rules,
        }),
      });
      const payload = (await response.json().catch(() => ({}))) as ApiErrorPayload & {
        event?: EventDocument;
      };
      if (!response.ok || !payload.event) {
        const apiFieldErrors = extractApiFieldErrors(payload);
        if (Object.keys(apiFieldErrors).length > 0) {
          setDraftErrors(apiFieldErrors);
          showValidationBanner(apiFieldErrors, eventFieldLabel, 'draft');
        } else {
          setFeedback({
            kind: 'err',
            text: payload.error ?? 'Could not create event draft.',
          });
        }
        return;
      }

      setEvents((prev) => [payload.event!, ...prev]);
      setContestantsByEvent((prev) => ({ ...prev, [payload.event!.id]: [] }));
      setApplicationsByEvent((prev) => ({ ...prev, [payload.event!.id]: [] }));
      setSelectedEventId(payload.event.id);
      setTitle('');
      setSlug('');
      setSlugTouched(false);
      setVotingStartsAt('');
      setClosesAt('');
      setDescription('');
      setHeroVisualMode('stage');
      setHeroKicker('');
      setCtaLabel('');
      setDefaultLanguage('auto');
      setPricePerVoteFcfa(String(DEFAULT_PRICE_PER_VOTE_FCFA));
      setResultVisibility('live');
      setCommercialModel('revenue_share');
      setCoverImageUrl(null);
      setLogoMode('letter');
      setLogoUrl(null);
      setLogoLetters('');
      setSupportEmail('');
      setSupportPhone('');
      setRegistrationMode('manual');
      setApplicationWhatsappPhone(defaultWhatsappPhone);
      setRulesText('');
      setDraftErrors({});
      setShowDraftForm(false);
      setFeedback({
        kind: 'ok',
        text:
          locale === 'fr'
            ? `Brouillon « ${payload.event.title} » enregistré.`
            : `Saved draft "${payload.event.title}". An admin can activate it once the active slot is free.`,
      });
    } catch {
      setFeedback({ kind: 'err', text: 'Network error while creating draft.' });
    } finally {
      setSaving(false);
    }
  };

  const patchSelectedEvent = async (
    updates: Partial<EventDocument>,
    successMsg: string,
    onFieldErrors?: (errs: FieldErrors) => void,
  ) => {
    if (!selectedEvent) return;
    setFeedback(null);
    setSaving(true);
    try {
      const response = await fetch(`/api/events/${selectedEvent.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates),
      });
      const payload = (await response.json().catch(() => ({}))) as ApiErrorPayload & {
        event?: EventDocument;
      };
      if (!response.ok || !payload.event) {
        const apiFieldErrors = extractApiFieldErrors(payload);
        if (Object.keys(apiFieldErrors).length > 0 && onFieldErrors) {
          onFieldErrors(apiFieldErrors);
          showValidationBanner(apiFieldErrors, eventFieldLabel, 'edit');
        } else {
          setFeedback({ kind: 'err', text: payload.error ?? 'Could not update event.' });
        }
        return;
      }
      setEvents((prev) => prev.map((ev) => (ev.id === payload.event!.id ? payload.event! : ev)));
      setEditErrors({});
      setFeedback({ kind: 'ok', text: successMsg });
    } catch {
      setFeedback({ kind: 'err', text: 'Network error while updating event.' });
    } finally {
      setSaving(false);
    }
  };

  const handleSaveDetails = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!selectedEvent) return;

    const effectiveSlug = slugify(editSlug || editTitle);
    const rules = parseRules(editRulesText);
    const clientErrors = validateEventFields({
      title: editTitle,
      slug: effectiveSlug,
      organizerName: editOrganizerName,
      description: editDescription,
      priceRaw: editPrice,
      votingStartsAtRaw: editVotingStartsAt,
      closesAtRaw: editClosesAt,
      logoMode: editLogoMode,
      logoUrl: editLogoUrl,
      logoLetters: editLogoLetters,
      heroKicker: editHeroKicker,
      ctaLabel: editCtaLabel,
      supportEmail: editSupportEmail,
      supportPhone: editSupportPhone,
      rules,
    });

    if (Object.keys(clientErrors).length > 0) {
      setEditErrors(clientErrors);
      showValidationBanner(clientErrors, eventFieldLabel, 'edit');
      return;
    }

    setEditErrors({});
    await patchSelectedEvent(
      {
        title: editTitle.trim(),
        slug: effectiveSlug,
        organizerName: editOrganizerName.trim(),
        description: editDescription.trim(),
        pricePerVoteFcfa: Math.round(Number(editPrice)),
        votingStartsAt: toIsoOrNull(editVotingStartsAt),
        closesAt: toIsoOrNull(editClosesAt),
        defaultLanguage: editDefaultLanguage,
        heroKicker: editHeroKicker.trim() || null,
        ctaLabel: editCtaLabel.trim() || null,
        coverImageUrl: editCoverUrl,
        logoMode: editLogoMode,
        logoUrl: editLogoMode === 'image' ? editLogoUrl : null,
        logoLetters: editLogoMode === 'letter' ? editLogoLetters.trim().toUpperCase().slice(0, 3) || null : null,
        rules,
        supportEmail: editSupportEmail.trim() || null,
        supportPhone: editSupportPhone.trim() || null,
        contestantRegistrationMode: editRegistrationMode,
        applicationWhatsappPhone:
          editRegistrationMode === 'self_apply'
            ? editApplicationWhatsappPhone.trim() || editSupportPhone.trim() || null
            : null,
      },
      locale === 'fr'
        ? `Détails enregistrés pour « ${editTitle.trim()} ».`
        : `Saved event details & branding for "${editTitle.trim()}".`,
      setEditErrors,
    );
  };

  const handleAddContestant = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!selectedEvent) return;
    setFeedback(null);

    const clientErrors = validateContestantFields({
      name: cName,
      number: cNumber,
      category: cCategory,
      city: cCity,
      tagline: cTagline,
      bio: cBio,
    });

    if (Object.keys(clientErrors).length > 0) {
      setContestantErrors(clientErrors);
      showValidationBanner(clientErrors, contestantFieldLabel, 'cadd');
      return;
    }

    setContestantErrors({});
    setSaving(true);
    try {
      const response = await fetch(`/api/events/${selectedEvent.id}/contestants`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: cName.trim(),
          slug: slugify(cName),
          number: cNumber.trim(),
          category: cCategory.trim(),
          city: cCity.trim() || null,
          tagline: cTagline.trim() || null,
          websiteUrl: cWebsiteUrl.trim() || null,
          bio: cBio.trim(),
          color: cColor,
          photoUrl: cPhotoUrl,
          photoPublicId: cPhotoPublicId,
        }),
      });
      const payload = (await response.json().catch(() => ({}))) as ApiErrorPayload & {
        contestant?: ContestantDocument;
      };
      if (!response.ok || !payload.contestant) {
        const apiFieldErrors = extractApiFieldErrors(payload);
        if (Object.keys(apiFieldErrors).length > 0) {
          setContestantErrors(apiFieldErrors);
          showValidationBanner(apiFieldErrors, contestantFieldLabel, 'cadd');
        } else {
          setFeedback({ kind: 'err', text: payload.error ?? 'Could not add contestant.' });
        }
        return;
      }
      setContestantsByEvent((prev) => ({
        ...prev,
        [selectedEvent.id]: [...(prev[selectedEvent.id] ?? []), payload.contestant!],
      }));
      setEvents((prev) =>
        prev.map((ev) =>
          ev.id === selectedEvent.id
            ? { ...ev, contestantCount: (ev.contestantCount || 0) + 1 }
            : ev,
        ),
      );
      setCName('');
      setCNumber(String(selectedContestants.length + 2).padStart(2, '0'));
      setCCity('');
      setCTagline('');
      setCWebsiteUrl('');
      setCBio('');
      setCPhotoUrl(null);
      setCPhotoPublicId(null);
      setContestantErrors({});
      setShowContestantForm(false);
      setFeedback({
        kind: 'ok',
        text: `${payload.contestant.name} — ${tCommon('saved')}.`,
      });
    } catch {
      setFeedback({ kind: 'err', text: 'Network error while adding contestant.' });
    } finally {
      setSaving(false);
    }
  };

  const openEditContestant = (c: ContestantDocument) => {
    setEditingContestantId(c.id);
    setEcName(c.name);
    setEcNumber(c.number);
    setEcCategory(c.category);
    setEcCity(c.city ?? '');
    setEcTagline(c.tagline ?? '');
    setEcWebsiteUrl(c.websiteUrl ?? '');
    setEcBio(c.bio);
    setEcColor(c.color || '#b76e59');
    setEcPhotoUrl(c.photoUrl ?? null);
    setEcPhotoPublicId(c.photoPublicId ?? null);
    setEditContestantErrors({});
  };

  const handleSaveContestant = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!selectedEvent || !editingContestantId) return;
    setFeedback(null);

    const clientErrors = validateContestantFields({
      name: ecName,
      number: ecNumber,
      category: ecCategory,
      city: ecCity,
      tagline: ecTagline,
      bio: ecBio,
    });

    if (Object.keys(clientErrors).length > 0) {
      setEditContestantErrors(clientErrors);
      showValidationBanner(clientErrors, contestantFieldLabel, 'cedit');
      return;
    }

    setEditContestantErrors({});
    setSaving(true);
    try {
      const response = await fetch(
        `/api/events/${selectedEvent.id}/contestants/${editingContestantId}`,
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: ecName.trim(),
            slug: slugify(ecName),
            number: ecNumber.trim(),
            category: ecCategory.trim(),
            city: ecCity.trim() || null,
            tagline: ecTagline.trim() || null,
            websiteUrl: ecWebsiteUrl.trim() || null,
            bio: ecBio.trim(),
            color: ecColor,
            photoUrl: ecPhotoUrl,
            photoPublicId: ecPhotoPublicId,
          }),
        },
      );
      const payload = (await response.json().catch(() => ({}))) as ApiErrorPayload & {
        contestant?: ContestantDocument;
      };
      if (!response.ok || !payload.contestant) {
        const apiFieldErrors = extractApiFieldErrors(payload);
        if (Object.keys(apiFieldErrors).length > 0) {
          setEditContestantErrors(apiFieldErrors);
          showValidationBanner(apiFieldErrors, contestantFieldLabel, 'cedit');
        } else {
          setFeedback({ kind: 'err', text: payload.error ?? 'Could not update contestant.' });
        }
        return;
      }
      setContestantsByEvent((prev) => ({
        ...prev,
        [selectedEvent.id]: (prev[selectedEvent.id] ?? []).map((item) =>
          item.id === editingContestantId ? payload.contestant! : item,
        ),
      }));
      setEditingContestantId(null);
      setEditContestantErrors({});
      setFeedback({ kind: 'ok', text: `${payload.contestant.name} — ${tCommon('saved')}.` });
    } catch {
      setFeedback({ kind: 'err', text: 'Network error while updating contestant.' });
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteContestant = async (c: ContestantDocument) => {
    if (!selectedEvent) return;
    if ((c.votes ?? 0) > 0) {
      setFeedback({
        kind: 'err',
        text:
          locale === 'fr'
            ? `${c.name} possède déjà des votes payés et ne peut pas être supprimé.`
            : `${c.name} already has paid votes and cannot be deleted.`,
      });
      return;
    }
    setConfirmDeleteId(null);
    setFeedback(null);
    setSaving(true);
    try {
      const response = await fetch(`/api/events/${selectedEvent.id}/contestants/${c.id}`, {
        method: 'DELETE',
      });
      const payload = (await response.json().catch(() => ({}))) as ApiErrorPayload;
      if (!response.ok) {
        setFeedback({ kind: 'err', text: payload.error ?? 'Could not remove contestant.' });
        return;
      }
      setContestantsByEvent((prev) => ({
        ...prev,
        [selectedEvent.id]: (prev[selectedEvent.id] ?? []).filter((item) => item.id !== c.id),
      }));
      setEvents((prev) =>
        prev.map((ev) =>
          ev.id === selectedEvent.id
            ? { ...ev, contestantCount: Math.max(0, (ev.contestantCount || 1) - 1) }
            : ev,
        ),
      );
      if (editingContestantId === c.id) setEditingContestantId(null);
      setFeedback({ kind: 'ok', text: `${c.name} removed.` });
    } catch {
      setFeedback({ kind: 'err', text: 'Network error while removing contestant.' });
    } finally {
      setSaving(false);
    }
  };

  const handleCopyVoteLink = async (contestantId: string) => {
    const url = `${window.location.origin}/vote/${contestantId}`;
    const ok = await copyTextReliable(url);
    if (ok) {
      setCopiedId(contestantId);
      window.setTimeout(() => setCopiedId((prev) => (prev === contestantId ? null : prev)), 2200);
    }
  };

  const draftDescLen = description.trim().length;
  const editDescLen = editDescription.trim().length;

  return (
    <main className={styles.page}>
      <header className={styles.heading}>
        <div>
          <p className="overline">{t('studioOverline')}</p>
          <h1>
            {t('yourCompetitionsLead')} <em>{t('yourCompetitionsEm')}</em>
          </h1>
          <p>{t('studioSubtitle')}</p>
        </div>
        <button
          className={styles.primaryBtn}
          type="button"
          onClick={() => {
            setShowDraftForm((v) => !v);
            setDraftErrors({});
            setFeedback(null);
          }}
        >
          <Plus size={15} /> {showDraftForm ? t('hideDraftForm') : t('newEventDraft')}
        </button>
      </header>

      {feedback && (
        <div
          role={feedback.kind === 'err' ? 'alert' : 'status'}
          className={feedback.kind === 'ok' ? styles.savedNote : styles.errorNote}
        >
          {feedback.kind === 'ok' ? <CheckCircle2 size={16} /> : <CircleAlert size={16} />}
          <div>
            <strong>{feedback.text}</strong>
            {feedback.items && feedback.items.length > 0 && (
              <ul className={styles.errorList}>
                {feedback.items.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}

      {showDraftForm && (
        <section className={styles.card}>
          <div className={styles.cardHeader}>
            <h2>{t('createDraftTitle')}</h2>
          </div>
          <form className={styles.formGrid} onSubmit={handleCreateDraft} noValidate>
            {/* Section 1 — Event basics */}
            <div className={`${styles.formSection} ${styles.formSectionFirst}`}>
              <h3>{t('secBasicsTitle')}</h3>
              <p>{t('secBasicsDesc')}</p>
            </div>

            <label
              className={`${styles.field} ${draftErrors.title ? styles.fieldInvalid : ''}`}
              data-field="draft-title"
            >
              {t('competitionTitle')} *
              <input
                type="text"
                value={title}
                aria-invalid={Boolean(draftErrors.title)}
                onChange={(e) => {
                  const nextTitle = e.target.value;
                  setTitle(nextTitle);
                  if (!slugTouched) {
                    setSlug(slugify(nextTitle));
                    clearFieldError(setDraftErrors, 'slug');
                  }
                  clearFieldError(setDraftErrors, 'title');
                }}
                placeholder="Best Computer Engineering Student"
              />
              {draftErrors.title && <span className={styles.fieldError}>{draftErrors.title}</span>}
            </label>

            <label
              className={`${styles.field} ${draftErrors.slug ? styles.fieldInvalid : ''}`}
              data-field="draft-slug"
            >
              {t('urlSlug')} *
              <input
                type="text"
                value={slug}
                aria-invalid={Boolean(draftErrors.slug)}
                onChange={(e) => {
                  setSlugTouched(true);
                  setSlug(slugify(e.target.value));
                  clearFieldError(setDraftErrors, 'slug');
                }}
                placeholder="best-computer-engineering-student"
              />
              <span className={styles.slugPreview}>
                {t('slugPreview', { slug: slug || slugify(title) || 'your-event' })}
              </span>
              {draftErrors.slug && <span className={styles.fieldError}>{draftErrors.slug}</span>}
            </label>

            <label
              className={`${styles.field} ${draftErrors.organizerName ? styles.fieldInvalid : ''}`}
              data-field="draft-organizerName"
            >
              {t('presenterName')} *
              <input
                type="text"
                value={organizerName}
                aria-invalid={Boolean(draftErrors.organizerName)}
                onChange={(e) => {
                  setOrganizerName(e.target.value);
                  clearFieldError(setDraftErrors, 'organizerName');
                }}
              />
              {draftErrors.organizerName && (
                <span className={styles.fieldError}>{draftErrors.organizerName}</span>
              )}
            </label>

            <label
              className={`${styles.field} ${draftErrors.votingStartsAt ? styles.fieldInvalid : ''}`}
              data-field="draft-votingStartsAt"
            >
              {t('startsAtLabel')}
              <input
                type="datetime-local"
                value={votingStartsAt}
                aria-invalid={Boolean(draftErrors.votingStartsAt)}
                onChange={(e) => {
                  setVotingStartsAt(e.target.value);
                  clearFieldError(setDraftErrors, 'votingStartsAt');
                }}
              />
              <small>{t('startsAtHint')}</small>
              {draftErrors.votingStartsAt && (
                <span className={styles.fieldError}>{draftErrors.votingStartsAt}</span>
              )}
            </label>

            <label
              className={`${styles.field} ${draftErrors.closesAt ? styles.fieldInvalid : ''}`}
              data-field="draft-closesAt"
            >
              {t('closesAtLabel')}
              <input
                type="datetime-local"
                value={closesAt}
                aria-invalid={Boolean(draftErrors.closesAt)}
                onChange={(e) => {
                  setClosesAt(e.target.value);
                  clearFieldError(setDraftErrors, 'closesAt');
                }}
              />
              <small>{t('closesAtHint')}</small>
              {draftErrors.closesAt && (
                <span className={styles.fieldError}>{draftErrors.closesAt}</span>
              )}
            </label>

            <div style={{ gridColumn: '1 / -1' }}>
              <label
                className={`${styles.field} ${draftErrors.description ? styles.fieldInvalid : ''}`}
                data-field="draft-description"
              >
                <span className={styles.fieldMetaRow}>
                  <span>{t('descriptionLabel')} *</span>
                  <span
                    className={`${styles.charCount} ${draftDescLen >= 10 ? styles.charCountOk : ''}`}
                  >
                    {t('descCharCount', { count: draftDescLen })}
                  </span>
                </span>
                <textarea
                  rows={3}
                  value={description}
                  aria-invalid={Boolean(draftErrors.description)}
                  onChange={(e) => {
                    setDescription(e.target.value);
                    clearFieldError(setDraftErrors, 'description');
                  }}
                  placeholder={t('descriptionPlaceholder')}
                />
                {draftErrors.description && (
                  <span className={styles.fieldError}>{draftErrors.description}</span>
                )}
              </label>
            </div>

            {/* Section 2 — Voting & pricing */}
            <div className={styles.formSection}>
              <h3>{t('secVotingTitle')}</h3>
              <p>{t('secVotingDesc')}</p>
            </div>

            <label
              className={`${styles.field} ${draftErrors.pricePerVoteFcfa ? styles.fieldInvalid : ''}`}
              data-field="draft-pricePerVoteFcfa"
            >
              {t('pricePerVoteFcfa')} *
              <input
                type="number"
                min={10}
                max={100000}
                step={10}
                value={pricePerVoteFcfa}
                aria-invalid={Boolean(draftErrors.pricePerVoteFcfa)}
                onChange={(e) => {
                  setPricePerVoteFcfa(e.target.value);
                  clearFieldError(setDraftErrors, 'pricePerVoteFcfa');
                }}
              />
              <small>{t('priceHint')}</small>
              {draftErrors.pricePerVoteFcfa && (
                <span className={styles.fieldError}>{draftErrors.pricePerVoteFcfa}</span>
              )}
            </label>

            <label className={styles.field} data-field="draft-resultVisibility">
              {t('resultVisibility')}
              <select
                value={resultVisibility}
                onChange={(e) => setResultVisibility(e.target.value as ResultVisibility)}
              >
                <option value="live">{t('liveLeaderboard')}</option>
                <option value="hidden">{t('hiddenUntilReveal')}</option>
              </select>
            </label>

            <label className={styles.field} data-field="draft-commercialModel">
              {t('commercialModel')}
              <select
                value={commercialModel}
                onChange={(e) => setCommercialModel(e.target.value as OrganizerCommercialModel)}
              >
                <option value="revenue_share">{t('revenueShare')}</option>
                <option value="fixed_subscription">{t('fixedSub')}</option>
              </select>
            </label>

            <label className={styles.field} data-field="draft-defaultLanguage">
              {t('defaultLanguageLabel')}
              <select
                value={defaultLanguage}
                onChange={(e) => setDefaultLanguage(e.target.value as EventDefaultLanguage)}
              >
                <option value="auto">{t('langAuto')}</option>
                <option value="en">{t('langEn')}</option>
                <option value="fr">{t('langFr')}</option>
              </select>
              <small>{t('defaultLanguageHint')}</small>
            </label>

            {/* Section 3 — Website theme & branding */}
            <div className={styles.formSection}>
              <h3>{t('secBrandingTitle')}</h3>
              <p>{t('secBrandingDesc')}</p>
            </div>

            <label className={styles.field} data-field="draft-template">
              {t('templateLabel')}
              <select
                value={template}
                onChange={(e) => setTemplate(e.target.value as EventTemplateKey)}
              >
                {EVENT_TEMPLATE_LIST.map((item) => (
                  <option key={item.id} value={item.id}>
                    {tTplAll(`${item.id}.name`)} — {tTplAll(`${item.id}.use`)}
                  </option>
                ))}
              </select>
            </label>

            <label className={styles.field} data-field="draft-heroVisualMode">
              {t('heroVisualLabel')}
              <select
                value={heroVisualMode}
                onChange={(e) => setHeroVisualMode(e.target.value as EventHeroVisualMode)}
              >
                <option value="stage">{t('heroModeStage')}</option>
                <option value="minimal">{t('heroModeMinimal')}</option>
                <option value="poster">{t('heroModePoster')}</option>
              </select>
              {heroVisualMode === 'poster' && !coverImageUrl && (
                <small>{t('heroPosterMissingHint')}</small>
              )}
            </label>

            <label className={styles.field} data-field="draft-logoMode">
              {t('logoStyle')}
              <select
                value={logoMode}
                onChange={(e) => setLogoMode(e.target.value as EventLogoMode)}
              >
                <option value="letter">{t('letterMonogram')}</option>
                <option value="image">{t('customLogoImage')}</option>
              </select>
            </label>

            {logoMode === 'letter' ? (
              <label
                className={`${styles.field} ${draftErrors.logoLetters ? styles.fieldInvalid : ''}`}
                data-field="draft-logoLetters"
              >
                {t('logoLettersLabel')}
                <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                  <span
                    style={{
                      width: 40,
                      height: 40,
                      borderRadius: 10,
                      background: '#162a42',
                      color: '#20c9a6',
                      display: 'grid',
                      placeItems: 'center',
                      fontWeight: 800,
                      fontSize: 14,
                      fontFamily: 'var(--font-playfair), Georgia, serif',
                      flex: 'none',
                    }}
                  >
                    {eventMonogram(title || 'EV', logoLetters)}
                  </span>
                  <input
                    type="text"
                    maxLength={3}
                    value={logoLetters}
                    aria-invalid={Boolean(draftErrors.logoLetters)}
                    onChange={(e) => {
                      setLogoLetters(e.target.value.toUpperCase());
                      clearFieldError(setDraftErrors, 'logoLetters');
                    }}
                    placeholder={eventMonogram(title || 'EV')}
                  />
                </div>
                {draftErrors.logoLetters && (
                  <span className={styles.fieldError}>{draftErrors.logoLetters}</span>
                )}
              </label>
            ) : (
              <div style={{ gridColumn: '1 / -1' }} data-field="draft-logoUrl">
                <ImageUploadField
                  label={t('eventLogoLabel')}
                  folder="events"
                  currentUrl={logoUrl}
                  hint={t('eventLogoHint')}
                  onUploaded={(result) => {
                    setLogoUrl(result.secureUrl);
                    clearFieldError(setDraftErrors, 'logoUrl');
                  }}
                />
                {draftErrors.logoUrl && (
                  <span className={styles.fieldError}>{draftErrors.logoUrl}</span>
                )}
              </div>
            )}

            <label
              className={`${styles.field} ${draftErrors.heroKicker ? styles.fieldInvalid : ''}`}
              data-field="draft-heroKicker"
            >
              {t('heroKickerLabel')}
              <input
                type="text"
                maxLength={60}
                value={heroKicker}
                aria-invalid={Boolean(draftErrors.heroKicker)}
                onChange={(e) => {
                  setHeroKicker(e.target.value);
                  clearFieldError(setDraftErrors, 'heroKicker');
                }}
                placeholder="Edition 2026 · Official Vote"
              />
              <small>
                {t('heroKickerHint', {
                  value: tTplAll(`${template}.defaultKicker`),
                  name: tTplAll(`${template}.name`),
                })}
              </small>
              {draftErrors.heroKicker && (
                <span className={styles.fieldError}>{draftErrors.heroKicker}</span>
              )}
            </label>

            <label
              className={`${styles.field} ${draftErrors.ctaLabel ? styles.fieldInvalid : ''}`}
              data-field="draft-ctaLabel"
            >
              {t('ctaLabelField')}
              <input
                type="text"
                maxLength={40}
                value={ctaLabel}
                aria-invalid={Boolean(draftErrors.ctaLabel)}
                onChange={(e) => {
                  setCtaLabel(e.target.value);
                  clearFieldError(setDraftErrors, 'ctaLabel');
                }}
                placeholder="Vote for your finalist"
              />
              <small>
                {t('ctaLabelHint', {
                  value: tTplAll(`${template}.defaultCta`),
                  name: tTplAll(`${template}.name`),
                })}
              </small>
              {draftErrors.ctaLabel && (
                <span className={styles.fieldError}>{draftErrors.ctaLabel}</span>
              )}
            </label>

            <div style={{ gridColumn: '1 / -1' }} data-field="draft-coverImageUrl">
              <ImageUploadField
                label={t('coverPosterLabel')}
                folder="events"
                currentUrl={coverImageUrl}
                onUploaded={(result) => {
                  setCoverImageUrl(result.secureUrl);
                  clearFieldError(setDraftErrors, 'coverImageUrl');
                }}
              />
              {draftErrors.coverImageUrl && (
                <span className={styles.fieldError}>{draftErrors.coverImageUrl}</span>
              )}
            </div>

            {/* Section 4 — Voter support & rules */}
            <div className={styles.formSection}>
              <h3>{t('secSupportTitle')}</h3>
              <p>{t('secSupportDesc')}</p>
            </div>

            <label
              className={`${styles.field} ${draftErrors.supportEmail ? styles.fieldInvalid : ''}`}
              data-field="draft-supportEmail"
            >
              {t('supportEmailLabel')}
              <input
                type="email"
                placeholder="contact@yourevent.cm"
                value={supportEmail}
                aria-invalid={Boolean(draftErrors.supportEmail)}
                onChange={(e) => {
                  setSupportEmail(e.target.value);
                  clearFieldError(setDraftErrors, 'supportEmail');
                }}
              />
              {draftErrors.supportEmail && (
                <span className={styles.fieldError}>{draftErrors.supportEmail}</span>
              )}
            </label>

            <label
              className={`${styles.field} ${draftErrors.supportPhone ? styles.fieldInvalid : ''}`}
              data-field="draft-supportPhone"
            >
              {t('supportPhoneLabel')}
              <input
                type="tel"
                placeholder="+237 6XX XXX XXX"
                value={supportPhone}
                aria-invalid={Boolean(draftErrors.supportPhone)}
                onChange={(e) => {
                  setSupportPhone(e.target.value);
                  clearFieldError(setDraftErrors, 'supportPhone');
                }}
              />
              {draftErrors.supportPhone && (
                <span className={styles.fieldError}>{draftErrors.supportPhone}</span>
              )}
            </label>

            <div style={{ gridColumn: '1 / -1' }}>
              <label
                className={`${styles.field} ${draftErrors.rules ? styles.fieldInvalid : ''}`}
                data-field="draft-rules"
              >
                {t('rulesOptional')}
                <textarea
                  rows={3}
                  value={rulesText}
                  aria-invalid={Boolean(draftErrors.rules)}
                  onChange={(e) => {
                    setRulesText(e.target.value);
                    clearFieldError(setDraftErrors, 'rules');
                  }}
                  placeholder={t('rulesPlaceholder')}
                />
                <small>{t('rulesHint')}</small>
                {draftErrors.rules && (
                  <span className={styles.fieldError}>{draftErrors.rules}</span>
                )}
              </label>
            </div>

            {/* Section 5 — Contestant onboarding */}
            <div className={styles.formSection}>
              <h3>{t('secOnboardingTitle')}</h3>
              <p>{t('secOnboardingDesc')}</p>
            </div>

            <div style={{ gridColumn: '1 / -1' }} className={styles.modeGrid}>
              <button
                type="button"
                className={`${styles.modeCard} ${registrationMode === 'manual' ? styles.modeCardActive : ''}`}
                onClick={() => setRegistrationMode('manual')}
              >
                <b>{t('modeManualTitle')}</b>
                <span>{t('modeManualDesc')}</span>
              </button>
              <button
                type="button"
                className={`${styles.modeCard} ${registrationMode === 'self_apply' ? styles.modeCardActive : ''}`}
                onClick={() => setRegistrationMode('self_apply')}
              >
                <b>{t('modeSelfApplyTitle')}</b>
                <span>{t('modeSelfApplyDesc')}</span>
              </button>
            </div>

            {registrationMode === 'self_apply' && (
              <div style={{ gridColumn: '1 / -1' }}>
                <label className={styles.field} data-field="draft-applicationWhatsappPhone">
                  {t('appWhatsappPhoneLabel')}
                  <input
                    type="tel"
                    placeholder="+237 6XX XXX XXX"
                    value={applicationWhatsappPhone}
                    onChange={(e) => setApplicationWhatsappPhone(e.target.value)}
                  />
                  <small>{t('appWhatsappPhoneHint')}</small>
                </label>
              </div>
            )}

            <div style={{ gridColumn: '1 / -1' }}>
              <button className={styles.primaryBtn} type="submit" disabled={saving}>
                {saving ? t('savingDraft') : t('saveDraft')}
              </button>
            </div>
          </form>
        </section>
      )}

      {selectedEvent && (
        <section className={styles.banner}>
          <div>
            <span className={styles.bannerBadge}>
              <i />{' '}
              {selectedEvent.status === 'active'
                ? t('activeCompetition')
                : selectedEvent.status.toUpperCase()}
            </span>
            <h2>{selectedEvent.title}</h2>
            <p>{selectedEvent.description}</p>
          </div>
          <div className={styles.bannerActions}>
            <button
              className={styles.ghostBtn}
              type="button"
              onClick={() => setEventPromoOpen(true)}
            >
              <Sparkles size={14} />
              {t('eventPromoKitBtn')}
            </button>
            <button
              className={styles.ghostBtn}
              type="button"
              disabled={saving}
              onClick={() =>
                patchSelectedEvent(
                  {
                    resultVisibility:
                      selectedEvent.resultVisibility === 'live' ? 'hidden' : 'live',
                  },
                  selectedEvent.resultVisibility === 'live'
                    ? t('resultsHiddenBtn')
                    : t('resultsLive'),
                )
              }
            >
              {selectedEvent.resultVisibility === 'live' ? <Eye size={14} /> : <EyeOff size={14} />}
              {selectedEvent.resultVisibility === 'live' ? t('resultsLive') : t('resultsHiddenBtn')}
            </button>
            {selectedEvent.published && (
              <Link className={styles.primaryBtn} href="/">
                {t('viewLiveSite')} <ArrowRight size={14} />
              </Link>
            )}
          </div>
          <div className={styles.bannerMeta}>
            <div>
              <span>{t('contestantsLabel')}</span>
              <b>{t('listedCount', { count: selectedContestants.length })}</b>
              <small>{t('recordedFirestore')}</small>
            </div>
            <div>
              <span>{t('pricePerVoteFcfa')}</span>
              <b>
                {formatNumber(
                  selectedEvent.pricePerVoteFcfa ?? DEFAULT_PRICE_PER_VOTE_FCFA,
                  locale,
                )}{' '}
                FCFA
              </b>
              <small>{t('autoDetected')}</small>
            </div>
            <div>
              <span>{t('templateLabel')}</span>
              <b>
                {activeTemplateMeta ? tTplAll(`${activeTemplateMeta.id}.name`) : selectedEvent.template}
              </b>
              <small>{activeTemplateMeta ? tTplAll(`${activeTemplateMeta.id}.use`) : ''}</small>
            </div>
            <div>
              <span>{t('logoLabel')}</span>
              <b>
                {selectedEvent.logoMode === 'image' && selectedEvent.logoUrl
                  ? t('customImage')
                  : t('lettersLogo', {
                      letters: eventMonogram(selectedEvent.title, selectedEvent.logoLetters),
                    })}
              </b>
              <small>{t('shownHeaderFooter')}</small>
            </div>
          </div>
        </section>
      )}

      <section className={styles.card}>
        <div className={styles.cardHeader}>
          <h2>{t('allCompetitions')}</h2>
          <div className={styles.filterGroup}>
            {(['all', 'active', 'draft', 'completed'] as const).map((filter) => (
              <button
                key={filter}
                type="button"
                className={`${styles.filterBtn} ${statusFilter === filter ? styles.filterBtnActive : ''}`}
                onClick={() => setStatusFilter(filter)}
              >
                {filterLabel(filter)}
              </button>
            ))}
          </div>
        </div>
        {visibleEvents.length === 0 ? (
          <p style={{ fontSize: 13, color: '#718091', margin: '10px 0' }}>
            {t('noCompetitionsYet')}
          </p>
        ) : (
          visibleEvents.map((event) => (
            <div className={styles.row} key={event.id}>
              <div>
                <b>{event.title}</b>
                <small>
                  {event.template} · {event.contestantCount} {t('contestantsLabel').toLowerCase()} ·{' '}
                  {event.resultVisibility}
                </small>
              </div>
              <span className={styles.rowMeta}>
                {tCommon('votesCount', { count: event.totalVotes ?? 0 })}
              </span>
              <div className={styles.rowRight}>
                <span
                  className={`${styles.badge} ${
                    event.status === 'draft'
                      ? styles.badgePending
                      : event.status === 'completed'
                        ? styles.badgeMuted
                        : ''
                  }`}
                >
                  {filterLabel(event.status)}
                </span>
                <button
                  type="button"
                  className={styles.secondaryBtn}
                  onClick={() => setSelectedEventId(event.id)}
                >
                  {selectedEvent?.id === event.id ? t('selected') : t('manage')}
                </button>
              </div>
            </div>
          ))
        )}
      </section>

      {selectedEvent && (
        <>
          <div className={styles.studioTabs} role="tablist" aria-label={t('studioOverline')}>
            <button
              type="button"
              role="tab"
              aria-selected={activeStudioTab === 'branding'}
              className={`${styles.studioTab} ${activeStudioTab === 'branding' ? styles.studioTabActive : ''}`}
              onClick={() => setActiveStudioTab('branding')}
            >
              {t('tabBranding')}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeStudioTab === 'theme'}
              className={`${styles.studioTab} ${activeStudioTab === 'theme' ? styles.studioTabActive : ''}`}
              onClick={() => setActiveStudioTab('theme')}
            >
              {t('tabTheme')}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeStudioTab === 'roster'}
              className={`${styles.studioTab} ${activeStudioTab === 'roster' ? styles.studioTabActive : ''}`}
              onClick={() => setActiveStudioTab('roster')}
            >
              {t('tabRoster', { count: selectedContestants.length })}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeStudioTab === 'applications'}
              className={`${styles.studioTab} ${activeStudioTab === 'applications' ? styles.studioTabActive : ''}`}
              onClick={() => setActiveStudioTab('applications')}
            >
              {t('tabApplications')}
              {pendingApplicationsCount > 0 && (
                <span className={styles.pendingPill}>{pendingApplicationsCount}</span>
              )}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeStudioTab === 'winners'}
              className={`${styles.studioTab} ${activeStudioTab === 'winners' ? styles.studioTabActive : ''}`}
              onClick={() => setActiveStudioTab('winners')}
            >
              {t('tabWinners')}
              {getEventVotingPhase(selectedEvent) === 'announced' ? (
                <span className={styles.tabStatusDotOk} aria-hidden="true" />
              ) : getEventVotingPhase(selectedEvent) === 'closed' &&
                selectedEvent.status !== 'draft' ? (
                <span className={styles.tabStatusDotWarn} aria-hidden="true" />
              ) : null}
            </button>
          </div>

          {activeStudioTab === 'branding' && (
            <section className={styles.card}>
              <div className={styles.cardHeader}>
                <div>
                  <p className="overline" style={{ marginBottom: 6 }}>
                    {t('whiteLabelOverline')}
                  </p>
                  <h2>
                    {t('eventDetailsLead')} <em>{t('eventDetailsEm')}</em>
                  </h2>
                </div>
                <span className={styles.badge}>{t('liveOnSite')}</span>
              </div>

              <form className={styles.formGrid} onSubmit={handleSaveDetails} noValidate>
                <label
                  className={`${styles.field} ${editErrors.title ? styles.fieldInvalid : ''}`}
                  data-field="edit-title"
                >
                  {t('eventTitle')} *
                  <input
                    type="text"
                    value={editTitle}
                    aria-invalid={Boolean(editErrors.title)}
                    onChange={(e) => {
                      setEditTitle(e.target.value);
                      clearFieldError(setEditErrors, 'title');
                    }}
                  />
                  {editErrors.title && <span className={styles.fieldError}>{editErrors.title}</span>}
                </label>

                <label
                  className={`${styles.field} ${editErrors.slug ? styles.fieldInvalid : ''}`}
                  data-field="edit-slug"
                >
                  {t('urlSlug')} *
                  <input
                    type="text"
                    value={editSlug}
                    aria-invalid={Boolean(editErrors.slug)}
                    onChange={(e) => {
                      setEditSlug(slugify(e.target.value));
                      clearFieldError(setEditErrors, 'slug');
                    }}
                  />
                  <span className={styles.slugPreview}>
                    {t('slugPreview', { slug: editSlug || slugify(editTitle) || 'your-event' })}
                  </span>
                  {editErrors.slug && <span className={styles.fieldError}>{editErrors.slug}</span>}
                </label>

                <label
                  className={`${styles.field} ${editErrors.organizerName ? styles.fieldInvalid : ''}`}
                  data-field="edit-organizerName"
                >
                  {t('presenterName')} *
                  <input
                    type="text"
                    value={editOrganizerName}
                    aria-invalid={Boolean(editErrors.organizerName)}
                    onChange={(e) => {
                      setEditOrganizerName(e.target.value);
                      clearFieldError(setEditErrors, 'organizerName');
                    }}
                  />
                  {editErrors.organizerName && (
                    <span className={styles.fieldError}>{editErrors.organizerName}</span>
                  )}
                </label>

                <label
                  className={`${styles.field} ${editErrors.pricePerVoteFcfa ? styles.fieldInvalid : ''}`}
                  data-field="edit-pricePerVoteFcfa"
                >
                  {t('pricePerVoteFcfa')} *
                  <input
                    type="number"
                    min={10}
                    max={100000}
                    step={10}
                    value={editPrice}
                    aria-invalid={Boolean(editErrors.pricePerVoteFcfa)}
                    onChange={(e) => {
                      setEditPrice(e.target.value);
                      clearFieldError(setEditErrors, 'pricePerVoteFcfa');
                    }}
                  />
                  {editErrors.pricePerVoteFcfa && (
                    <span className={styles.fieldError}>{editErrors.pricePerVoteFcfa}</span>
                  )}
                </label>

                <label className={styles.field} data-field="edit-defaultLanguage">
                  {t('defaultLanguageLabel')}
                  <select
                    value={editDefaultLanguage}
                    onChange={(e) => setEditDefaultLanguage(e.target.value as EventDefaultLanguage)}
                  >
                    <option value="auto">{t('langAuto')}</option>
                    <option value="en">{t('langEn')}</option>
                    <option value="fr">{t('langFr')}</option>
                  </select>
                  <small>{t('defaultLanguageHint')}</small>
                </label>

                <label
                  className={`${styles.field} ${editErrors.votingStartsAt ? styles.fieldInvalid : ''}`}
                  data-field="edit-votingStartsAt"
                >
                  {t('startsAtLabel')}
                  <input
                    type="datetime-local"
                    value={editVotingStartsAt}
                    aria-invalid={Boolean(editErrors.votingStartsAt)}
                    onChange={(e) => {
                      setEditVotingStartsAt(e.target.value);
                      clearFieldError(setEditErrors, 'votingStartsAt');
                    }}
                  />
                  <small>{t('startsAtHint')}</small>
                  {editErrors.votingStartsAt && (
                    <span className={styles.fieldError}>{editErrors.votingStartsAt}</span>
                  )}
                </label>

                <label
                  className={`${styles.field} ${editErrors.closesAt ? styles.fieldInvalid : ''}`}
                  data-field="edit-closesAt"
                >
                  {t('closesAtLabel')}
                  <input
                    type="datetime-local"
                    value={editClosesAt}
                    aria-invalid={Boolean(editErrors.closesAt)}
                    onChange={(e) => {
                      setEditClosesAt(e.target.value);
                      clearFieldError(setEditErrors, 'closesAt');
                    }}
                  />
                  {editErrors.closesAt && (
                    <span className={styles.fieldError}>{editErrors.closesAt}</span>
                  )}
                </label>

                <label
                  className={`${styles.field} ${editErrors.heroKicker ? styles.fieldInvalid : ''}`}
                  data-field="edit-heroKicker"
                >
                  {t('heroKickerLabel')}
                  <input
                    type="text"
                    maxLength={60}
                    value={editHeroKicker}
                    aria-invalid={Boolean(editErrors.heroKicker)}
                    onChange={(e) => {
                      setEditHeroKicker(e.target.value);
                      clearFieldError(setEditErrors, 'heroKicker');
                    }}
                    placeholder="Edition 2026 · Official Vote"
                  />
                  <small>
                    {t('heroKickerHint', {
                      value: tTplAll(`${selectedEvent.template}.defaultKicker`),
                      name: tTplAll(`${selectedEvent.template}.name`),
                    })}
                  </small>
                  {editErrors.heroKicker && (
                    <span className={styles.fieldError}>{editErrors.heroKicker}</span>
                  )}
                </label>

                <label
                  className={`${styles.field} ${editErrors.ctaLabel ? styles.fieldInvalid : ''}`}
                  data-field="edit-ctaLabel"
                >
                  {t('ctaLabelField')}
                  <input
                    type="text"
                    maxLength={40}
                    value={editCtaLabel}
                    aria-invalid={Boolean(editErrors.ctaLabel)}
                    onChange={(e) => {
                      setEditCtaLabel(e.target.value);
                      clearFieldError(setEditErrors, 'ctaLabel');
                    }}
                    placeholder="Vote for your finalist"
                  />
                  <small>
                    {t('ctaLabelHint', {
                      value: tTplAll(`${selectedEvent.template}.defaultCta`),
                      name: tTplAll(`${selectedEvent.template}.name`),
                    })}
                  </small>
                  {editErrors.ctaLabel && (
                    <span className={styles.fieldError}>{editErrors.ctaLabel}</span>
                  )}
                </label>

                <label className={styles.field} data-field="edit-logoMode">
                  {t('navLogoStyle')}
                  <select
                    value={editLogoMode}
                    onChange={(e) => setEditLogoMode(e.target.value as EventLogoMode)}
                  >
                    <option value="letter">{t('letterMonogram')}</option>
                    <option value="image">{t('uploadedLogoImage')}</option>
                  </select>
                </label>

                {editLogoMode === 'letter' ? (
                  <label
                    className={`${styles.field} ${editErrors.logoLetters ? styles.fieldInvalid : ''}`}
                    data-field="edit-logoLetters"
                  >
                    {t('logoLettersLabel')}
                    <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                      <span
                        style={{
                          width: 40,
                          height: 40,
                          borderRadius: 10,
                          background: '#162a42',
                          color: '#20c9a6',
                          display: 'grid',
                          placeItems: 'center',
                          fontWeight: 800,
                          fontSize: 14,
                          fontFamily: 'var(--font-playfair), Georgia, serif',
                          flex: 'none',
                        }}
                      >
                        {eventMonogram(editTitle || 'EV', editLogoLetters)}
                      </span>
                      <input
                        type="text"
                        maxLength={3}
                        value={editLogoLetters}
                        aria-invalid={Boolean(editErrors.logoLetters)}
                        onChange={(e) => {
                          setEditLogoLetters(e.target.value.toUpperCase());
                          clearFieldError(setEditErrors, 'logoLetters');
                        }}
                        placeholder={eventMonogram(editTitle || 'EV')}
                      />
                    </div>
                    {editErrors.logoLetters && (
                      <span className={styles.fieldError}>{editErrors.logoLetters}</span>
                    )}
                  </label>
                ) : (
                  <div style={{ gridColumn: '1 / -1' }} data-field="edit-logoUrl">
                    <ImageUploadField
                      label={t('eventLogoLabel')}
                      folder="events"
                      currentUrl={editLogoUrl}
                      hint={t('eventLogoHint')}
                      onUploaded={(result) => {
                        setEditLogoUrl(result.secureUrl);
                        clearFieldError(setEditErrors, 'logoUrl');
                      }}
                    />
                  </div>
                )}

                <label
                  className={`${styles.field} ${editErrors.supportEmail ? styles.fieldInvalid : ''}`}
                  data-field="edit-supportEmail"
                >
                  {t('supportEmailLabel')}
                  <input
                    type="email"
                    placeholder="contact@yourevent.cm"
                    value={editSupportEmail}
                    aria-invalid={Boolean(editErrors.supportEmail)}
                    onChange={(e) => {
                      setEditSupportEmail(e.target.value);
                      clearFieldError(setEditErrors, 'supportEmail');
                    }}
                  />
                  {editErrors.supportEmail && (
                    <span className={styles.fieldError}>{editErrors.supportEmail}</span>
                  )}
                </label>

                <label
                  className={`${styles.field} ${editErrors.supportPhone ? styles.fieldInvalid : ''}`}
                  data-field="edit-supportPhone"
                >
                  {t('supportPhoneLabel')}
                  <input
                    type="tel"
                    placeholder="+237 6XX XXX XXX"
                    value={editSupportPhone}
                    aria-invalid={Boolean(editErrors.supportPhone)}
                    onChange={(e) => {
                      setEditSupportPhone(e.target.value);
                      clearFieldError(setEditErrors, 'supportPhone');
                    }}
                  />
                  {editErrors.supportPhone && (
                    <span className={styles.fieldError}>{editErrors.supportPhone}</span>
                  )}
                </label>

                <div style={{ gridColumn: '1 / -1' }}>
                  <label
                    className={`${styles.field} ${editErrors.description ? styles.fieldInvalid : ''}`}
                    data-field="edit-description"
                  >
                    <span className={styles.fieldMetaRow}>
                      <span>{t('descriptionLabel')} *</span>
                      <span
                        className={`${styles.charCount} ${editDescLen >= 10 ? styles.charCountOk : ''}`}
                      >
                        {t('descCharCount', { count: editDescLen })}
                      </span>
                    </span>
                    <textarea
                      rows={3}
                      value={editDescription}
                      aria-invalid={Boolean(editErrors.description)}
                      onChange={(e) => {
                        setEditDescription(e.target.value);
                        clearFieldError(setEditErrors, 'description');
                      }}
                    />
                    {editErrors.description && (
                      <span className={styles.fieldError}>{editErrors.description}</span>
                    )}
                  </label>
                </div>

                <div style={{ gridColumn: '1 / -1' }}>
                  <label
                    className={`${styles.field} ${editErrors.rules ? styles.fieldInvalid : ''}`}
                    data-field="edit-rules"
                  >
                    {t('rulesOptional')}
                    <textarea
                      rows={4}
                      value={editRulesText}
                      aria-invalid={Boolean(editErrors.rules)}
                      onChange={(e) => {
                        setEditRulesText(e.target.value);
                        clearFieldError(setEditErrors, 'rules');
                      }}
                      placeholder={t('rulesPlaceholder')}
                    />
                    <small>{t('rulesHint')}</small>
                    {editErrors.rules && (
                      <span className={styles.fieldError}>{editErrors.rules}</span>
                    )}
                  </label>
                </div>

                <div style={{ gridColumn: '1 / -1' }}>
                  <ImageUploadField
                    label={t('coverPosterLabel')}
                    folder="events"
                    currentUrl={editCoverUrl}
                    onUploaded={(result) => setEditCoverUrl(result.secureUrl)}
                  />
                </div>

                {/* Contestant onboarding mode */}
                <div className={styles.formSection}>
                  <h3>{t('secOnboardingTitle')}</h3>
                  <p>{t('secOnboardingDesc')}</p>
                </div>

                <div style={{ gridColumn: '1 / -1' }} className={styles.modeGrid}>
                  <button
                    type="button"
                    className={`${styles.modeCard} ${editRegistrationMode === 'manual' ? styles.modeCardActive : ''}`}
                    onClick={() => setEditRegistrationMode('manual')}
                  >
                    <b>{t('modeManualTitle')}</b>
                    <span>{t('modeManualDesc')}</span>
                  </button>
                  <button
                    type="button"
                    className={`${styles.modeCard} ${editRegistrationMode === 'self_apply' ? styles.modeCardActive : ''}`}
                    onClick={() => setEditRegistrationMode('self_apply')}
                  >
                    <b>{t('modeSelfApplyTitle')}</b>
                    <span>{t('modeSelfApplyDesc')}</span>
                  </button>
                </div>

                {editRegistrationMode === 'self_apply' && (
                  <div style={{ gridColumn: '1 / -1' }}>
                    <label className={styles.field} data-field="edit-applicationWhatsappPhone">
                      {t('appWhatsappPhoneLabel')}
                      <input
                        type="tel"
                        placeholder="+237 6XX XXX XXX"
                        value={editApplicationWhatsappPhone}
                        onChange={(e) => setEditApplicationWhatsappPhone(e.target.value)}
                      />
                      <small>{t('appWhatsappPhoneHint')}</small>
                    </label>
                  </div>
                )}

                <div style={{ gridColumn: '1 / -1' }}>
                  <button className={styles.primaryBtn} type="submit" disabled={saving}>
                    <Save size={14} /> {saving ? tCommon('saving') : t('saveEventDetails')}
                  </button>
                </div>
              </form>
            </section>
          )}

          {activeStudioTab === 'theme' && (
            <TemplatePreviewStudio
              event={selectedEvent}
              sampleContestant={selectedContestants[0] ?? null}
              saving={saving}
              onSave={(updates) =>
                patchSelectedEvent(
                  updates,
                  `${tTplAll(`${updates.template}.name`)} — ${tCommon('saved')}.`,
                )
              }
            />
          )}

          {activeStudioTab === 'roster' && (
            <section className={styles.card}>
              <div className={styles.cardHeader}>
                <h2>{t('finalistsRoster')}</h2>
                <button
                  className={styles.primaryBtn}
                  type="button"
                  onClick={() => {
                    setShowContestantForm((v) => !v);
                    setContestantErrors({});
                  }}
                >
                  <UserPlus size={14} /> {showContestantForm ? t('hideForm') : t('addContestant')}
                </button>
              </div>

              {showContestantForm && (
                <form
                  className={styles.formGrid}
                  onSubmit={handleAddContestant}
                  noValidate
                  style={{
                    paddingBottom: 20,
                    marginBottom: 14,
                    borderBottom: '1px solid #edf0f3',
                  }}
                >
                  <label
                    className={`${styles.field} ${contestantErrors.name || contestantErrors.slug ? styles.fieldInvalid : ''}`}
                    data-field="cadd-name"
                  >
                    {t('fullName')} *
                    <input
                      type="text"
                      value={cName}
                      aria-invalid={Boolean(contestantErrors.name || contestantErrors.slug)}
                      onChange={(e) => {
                        setCName(e.target.value);
                        clearFieldError(setContestantErrors, 'name');
                        clearFieldError(setContestantErrors, 'slug');
                      }}
                      placeholder="Amara Ngono"
                    />
                    {(contestantErrors.name || contestantErrors.slug) && (
                      <span className={styles.fieldError}>
                        {contestantErrors.name || contestantErrors.slug}
                      </span>
                    )}
                  </label>
                  <label
                    className={`${styles.field} ${contestantErrors.number ? styles.fieldInvalid : ''}`}
                    data-field="cadd-number"
                  >
                    {t('contestantNumber')} *
                    <input
                      type="text"
                      value={cNumber}
                      aria-invalid={Boolean(contestantErrors.number)}
                      onChange={(e) => {
                        setCNumber(e.target.value);
                        clearFieldError(setContestantErrors, 'number');
                      }}
                      placeholder="01"
                    />
                    {contestantErrors.number && (
                      <span className={styles.fieldError}>{contestantErrors.number}</span>
                    )}
                  </label>
                  <label
                    className={`${styles.field} ${contestantErrors.category ? styles.fieldInvalid : ''}`}
                    data-field="cadd-category"
                  >
                    {t('category')} *
                    <input
                      type="text"
                      value={cCategory}
                      aria-invalid={Boolean(contestantErrors.category)}
                      onChange={(e) => {
                        setCCategory(e.target.value);
                        clearFieldError(setContestantErrors, 'category');
                      }}
                    />
                    {contestantErrors.category && (
                      <span className={styles.fieldError}>{contestantErrors.category}</span>
                    )}
                  </label>
                  <label
                    className={`${styles.field} ${contestantErrors.city ? styles.fieldInvalid : ''}`}
                    data-field="cadd-city"
                  >
                    {t('cityRegion')}
                    <input
                      type="text"
                      value={cCity}
                      aria-invalid={Boolean(contestantErrors.city)}
                      onChange={(e) => {
                        setCCity(e.target.value);
                        clearFieldError(setContestantErrors, 'city');
                      }}
                      placeholder="Yaoundé"
                    />
                    {contestantErrors.city && (
                      <span className={styles.fieldError}>{contestantErrors.city}</span>
                    )}
                  </label>
                  <label
                    className={`${styles.field} ${contestantErrors.tagline ? styles.fieldInvalid : ''}`}
                    data-field="cadd-tagline"
                  >
                    {t('shortTagline')}
                    <input
                      type="text"
                      maxLength={160}
                      value={cTagline}
                      aria-invalid={Boolean(contestantErrors.tagline)}
                      onChange={(e) => {
                        setCTagline(e.target.value);
                        clearFieldError(setContestantErrors, 'tagline');
                      }}
                    />
                    {contestantErrors.tagline && (
                      <span className={styles.fieldError}>{contestantErrors.tagline}</span>
                    )}
                  </label>
                  <label
                    className={`${styles.field} ${contestantErrors.websiteUrl ? styles.fieldInvalid : ''}`}
                    data-field="cadd-websiteUrl"
                  >
                    {t('websiteUrlLabel')}
                    <input
                      type="url"
                      inputMode="url"
                      placeholder={t('websiteUrlPlaceholder')}
                      value={cWebsiteUrl}
                      aria-invalid={Boolean(contestantErrors.websiteUrl)}
                      onChange={(e) => {
                        setCWebsiteUrl(e.target.value);
                        clearFieldError(setContestantErrors, 'websiteUrl');
                      }}
                    />
                    {contestantErrors.websiteUrl && (
                      <span className={styles.fieldError}>{contestantErrors.websiteUrl}</span>
                    )}
                  </label>
                  <label className={styles.field}>
                    {t('accentColour')}
                    <input
                      type="color"
                      value={cColor}
                      onChange={(e) => setCColor(e.target.value)}
                      style={{ height: 42, padding: 4 }}
                    />
                  </label>
                  <div style={{ gridColumn: '1 / -1' }}>
                    <label
                      className={`${styles.field} ${contestantErrors.bio ? styles.fieldInvalid : ''}`}
                      data-field="cadd-bio"
                    >
                      {t('shortBio')} *
                      <textarea
                        rows={3}
                        value={cBio}
                        aria-invalid={Boolean(contestantErrors.bio)}
                        onChange={(e) => {
                          setCBio(e.target.value);
                          clearFieldError(setContestantErrors, 'bio');
                        }}
                      />
                      {contestantErrors.bio && (
                        <span className={styles.fieldError}>{contestantErrors.bio}</span>
                      )}
                    </label>
                  </div>
                  <div style={{ gridColumn: '1 / -1' }}>
                    <ImageUploadField
                      label={t('contestantPhoto')}
                      folder="contestants"
                      currentUrl={cPhotoUrl}
                      onUploaded={(result) => {
                        setCPhotoUrl(result.secureUrl);
                        setCPhotoPublicId(result.publicId);
                      }}
                    />
                  </div>
                  <div style={{ gridColumn: '1 / -1' }}>
                    <button className={styles.primaryBtn} type="submit" disabled={saving}>
                      {saving ? t('addingContestant') : t('saveContestant')}
                    </button>
                  </div>
                </form>
              )}

              {selectedContestants.length === 0 ? (
                <p style={{ fontSize: 13, color: '#718091', margin: '10px 0' }}>
                  {t('noContestantsYet')}
                </p>
              ) : (
                selectedContestants.map((contestant, index) => (
                  <div key={contestant.id}>
                    <div className={styles.row}>
                      <div className={styles.rowMain}>
                        {contestant.photoUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={optimizeCloudinaryUrl(contestant.photoUrl, 'avatar')}
                            alt={contestant.name}
                            className={styles.avatar}
                            style={{ objectFit: 'cover' }}
                            loading="lazy"
                            decoding="async"
                          />
                        ) : (
                          <span className={styles.avatar} style={{ background: contestant.color }}>
                            {contestant.name
                              .split(' ')
                              .map((part) => part[0])
                              .join('')}
                          </span>
                        )}
                        <div>
                          <b>
                            {contestant.name} · {formatContestantNumber(contestant.number, locale)}
                          </b>
                          <small>
                            {contestant.category}
                            {contestant.city ? ` · ${contestant.city}` : ''}
                          </small>
                        </div>
                      </div>
                      <span className={styles.rowMeta}>
                        {tCommon('votesCount', { count: contestant.votes ?? 0 })} ·{' '}
                        {t('rankLabel', {
                          rank: formatOrdinalRank(
                            contestantRankById[contestant.id] ?? index + 1,
                            locale,
                          ),
                        })}
                      </span>
                      <div className={styles.rowActionGroup}>
                        <button
                          type="button"
                          className={styles.secondaryBtn}
                          onClick={() => handleCopyVoteLink(contestant.id)}
                        >
                          {copiedId === contestant.id ? <Check size={13} /> : <Copy size={13} />}
                          {copiedId === contestant.id ? tCommon('copied') : t('voteLink')}
                        </button>
                        {selectedEvent.published && (
                          <button
                            type="button"
                            className={styles.secondaryBtn}
                            onClick={() => setPromoContestant(contestant)}
                          >
                            <Sparkles size={13} /> {t('promoKitBtn')}
                          </button>
                        )}
                        <button
                          type="button"
                          className={styles.secondaryBtn}
                          onClick={() =>
                            editingContestantId === contestant.id
                              ? setEditingContestantId(null)
                              : openEditContestant(contestant)
                          }
                        >
                          <Pencil size={13} />{' '}
                          {editingContestantId === contestant.id ? tCommon('close') : tCommon('edit')}
                        </button>
                        <button
                          type="button"
                          className={styles.dangerBtn}
                          aria-label={t('deleteContestantAria', { name: contestant.name })}
                          disabled={saving || (contestant.votes ?? 0) > 0}
                          onClick={() =>
                            setConfirmDeleteId((prev) =>
                              prev === contestant.id ? null : contestant.id,
                            )
                          }
                        >
                          <Trash2 size={13} />
                        </button>
                        {selectedEvent.published && (
                          <Link
                            className={styles.rowLink}
                            href={`/events/${selectedEvent.slug}/contestants/${contestant.slug}`}
                          >
                            {tCommon('profile')} <ArrowRight size={13} />
                          </Link>
                        )}
                      </div>
                    </div>

                    {confirmDeleteId === contestant.id && (
                      <div
                        style={{
                          display: 'flex',
                          flexWrap: 'wrap',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: 10,
                          padding: '10px 14px',
                          borderRadius: 10,
                          background: '#fef2f2',
                          border: '1px solid #fecaca',
                        }}
                      >
                        <span style={{ fontSize: 13, fontWeight: 600, color: '#991b1b' }}>
                          {t('confirmRemovePrompt', {
                            name: contestant.name,
                            number: formatContestantNumber(contestant.number, locale),
                            event: selectedEvent.title,
                          })}
                        </span>
                        <div style={{ display: 'inline-flex', gap: 8 }}>
                          <button
                            type="button"
                            className={styles.secondaryBtn}
                            onClick={() => setConfirmDeleteId(null)}
                          >
                            {tCommon('cancel')}
                          </button>
                          <button
                            type="button"
                            className={styles.dangerBtn}
                            disabled={saving}
                            onClick={() => void handleDeleteContestant(contestant)}
                          >
                            <Trash2 size={13} /> {t('confirmRemoveBtn')}
                          </button>
                        </div>
                      </div>
                    )}

                    {editingContestantId === contestant.id && (
                      <form
                        className={`${styles.inlineEditBox} ${styles.formGrid}`}
                        onSubmit={handleSaveContestant}
                        noValidate
                      >
                        <label
                          className={`${styles.field} ${editContestantErrors.name || editContestantErrors.slug ? styles.fieldInvalid : ''}`}
                          data-field="cedit-name"
                        >
                          {t('fullName')} *
                          <input
                            type="text"
                            value={ecName}
                            aria-invalid={Boolean(
                              editContestantErrors.name || editContestantErrors.slug,
                            )}
                            onChange={(e) => {
                              setEcName(e.target.value);
                              clearFieldError(setEditContestantErrors, 'name');
                              clearFieldError(setEditContestantErrors, 'slug');
                            }}
                          />
                          {(editContestantErrors.name || editContestantErrors.slug) && (
                            <span className={styles.fieldError}>
                              {editContestantErrors.name || editContestantErrors.slug}
                            </span>
                          )}
                        </label>
                        <label
                          className={`${styles.field} ${editContestantErrors.number ? styles.fieldInvalid : ''}`}
                          data-field="cedit-number"
                        >
                          {t('contestantNumber')} *
                          <input
                            type="text"
                            value={ecNumber}
                            aria-invalid={Boolean(editContestantErrors.number)}
                            onChange={(e) => {
                              setEcNumber(e.target.value);
                              clearFieldError(setEditContestantErrors, 'number');
                            }}
                          />
                          {editContestantErrors.number && (
                            <span className={styles.fieldError}>
                              {editContestantErrors.number}
                            </span>
                          )}
                        </label>
                        <label
                          className={`${styles.field} ${editContestantErrors.category ? styles.fieldInvalid : ''}`}
                          data-field="cedit-category"
                        >
                          {t('category')} *
                          <input
                            type="text"
                            value={ecCategory}
                            aria-invalid={Boolean(editContestantErrors.category)}
                            onChange={(e) => {
                              setEcCategory(e.target.value);
                              clearFieldError(setEditContestantErrors, 'category');
                            }}
                          />
                          {editContestantErrors.category && (
                            <span className={styles.fieldError}>
                              {editContestantErrors.category}
                            </span>
                          )}
                        </label>
                        <label
                          className={`${styles.field} ${editContestantErrors.city ? styles.fieldInvalid : ''}`}
                          data-field="cedit-city"
                        >
                          {t('cityRegion')}
                          <input
                            type="text"
                            value={ecCity}
                            aria-invalid={Boolean(editContestantErrors.city)}
                            onChange={(e) => {
                              setEcCity(e.target.value);
                              clearFieldError(setEditContestantErrors, 'city');
                            }}
                          />
                          {editContestantErrors.city && (
                            <span className={styles.fieldError}>{editContestantErrors.city}</span>
                          )}
                        </label>
                        <label
                          className={`${styles.field} ${editContestantErrors.tagline ? styles.fieldInvalid : ''}`}
                          data-field="cedit-tagline"
                        >
                          {t('shortTagline')}
                          <input
                            type="text"
                            maxLength={160}
                            value={ecTagline}
                            aria-invalid={Boolean(editContestantErrors.tagline)}
                            onChange={(e) => {
                              setEcTagline(e.target.value);
                              clearFieldError(setEditContestantErrors, 'tagline');
                            }}
                          />
                          {editContestantErrors.tagline && (
                            <span className={styles.fieldError}>
                              {editContestantErrors.tagline}
                            </span>
                          )}
                        </label>
                        <label
                          className={`${styles.field} ${editContestantErrors.websiteUrl ? styles.fieldInvalid : ''}`}
                          data-field="cedit-websiteUrl"
                        >
                          {t('websiteUrlLabel')}
                          <input
                            type="url"
                            inputMode="url"
                            placeholder={t('websiteUrlPlaceholder')}
                            value={ecWebsiteUrl}
                            aria-invalid={Boolean(editContestantErrors.websiteUrl)}
                            onChange={(e) => {
                              setEcWebsiteUrl(e.target.value);
                              clearFieldError(setEditContestantErrors, 'websiteUrl');
                            }}
                          />
                          {editContestantErrors.websiteUrl && (
                            <span className={styles.fieldError}>
                              {editContestantErrors.websiteUrl}
                            </span>
                          )}
                        </label>
                        <label className={styles.field}>
                          {t('accentColour')}
                          <input
                            type="color"
                            value={ecColor}
                            onChange={(e) => setEcColor(e.target.value)}
                            style={{ height: 42, padding: 4 }}
                          />
                        </label>
                        <div style={{ gridColumn: '1 / -1' }}>
                          <label
                            className={`${styles.field} ${editContestantErrors.bio ? styles.fieldInvalid : ''}`}
                            data-field="cedit-bio"
                          >
                            {t('shortBio')} *
                            <textarea
                              rows={3}
                              value={ecBio}
                              aria-invalid={Boolean(editContestantErrors.bio)}
                              onChange={(e) => {
                                setEcBio(e.target.value);
                                clearFieldError(setEditContestantErrors, 'bio');
                              }}
                            />
                            {editContestantErrors.bio && (
                              <span className={styles.fieldError}>{editContestantErrors.bio}</span>
                            )}
                          </label>
                        </div>
                        <div style={{ gridColumn: '1 / -1' }}>
                          <ImageUploadField
                            label={t('contestantPhoto')}
                            folder="contestants"
                            currentUrl={ecPhotoUrl}
                            onUploaded={(result) => {
                              setEcPhotoUrl(result.secureUrl);
                              setEcPhotoPublicId(result.publicId);
                            }}
                          />
                        </div>
                        <div style={{ gridColumn: '1 / -1', display: 'flex', gap: 8 }}>
                          <button className={styles.primaryBtn} type="submit" disabled={saving}>
                            <Save size={14} /> {saving ? tCommon('saving') : t('saveChanges')}
                          </button>
                          <button
                            className={styles.secondaryBtn}
                            type="button"
                            onClick={() => setEditingContestantId(null)}
                          >
                            {tCommon('cancel')}
                          </button>
                        </div>
                      </form>
                    )}
                  </div>
                ))
              )}
            </section>
          )}

          {activeStudioTab === 'applications' && (
            <OrganizerApplicationsQueue
              event={selectedEvent}
              applications={selectedApplications}
              contestants={selectedContestants}
              onSwitchToBranding={() => setActiveStudioTab('branding')}
              onReviewed={(updatedApp, createdContestant) => {
                setApplicationsByEvent((prev) => ({
                  ...prev,
                  [selectedEvent.id]: (prev[selectedEvent.id] ?? []).map((item) =>
                    item.id === updatedApp.id ? updatedApp : item,
                  ),
                }));
                if (createdContestant) {
                  setContestantsByEvent((prev) => ({
                    ...prev,
                    [selectedEvent.id]: [...(prev[selectedEvent.id] ?? []), createdContestant],
                  }));
                  setEvents((prev) =>
                    prev.map((ev) =>
                      ev.id === selectedEvent.id
                        ? { ...ev, contestantCount: (ev.contestantCount || 0) + 1 }
                        : ev,
                    ),
                  );
                }
              }}
            />
          )}

          {activeStudioTab === 'winners' && (
            <OrganizerWinnersPanel
              event={selectedEvent}
              contestants={selectedContestants}
              onEventUpdated={handleWinnerEventUpdated}
            />
          )}

          {promoContestant && (
            <PromoKitSheet
              open={Boolean(promoContestant)}
              onClose={() => setPromoContestant(null)}
              contestantId={promoContestant.id}
              contestantName={promoContestant.name}
              contestantNumber={promoContestant.number}
              eventSlug={selectedEvent.slug}
              eventTitle={selectedEvent.title}
              pricePerVoteFcfa={
                selectedEvent.pricePerVoteFcfa ?? DEFAULT_PRICE_PER_VOTE_FCFA
              }
              votePath={`/vote/${promoContestant.id}`}
              profilePath={`/events/${selectedEvent.slug}/contestants/${promoContestant.slug}`}
              organizerMode
            />
          )}

          {eventPromoOpen && (
            <EventPromoSheet
              open={eventPromoOpen}
              onClose={() => setEventPromoOpen(false)}
              eventId={selectedEvent.id}
              eventSlug={selectedEvent.slug}
              eventTitle={selectedEvent.title}
              organizerName={selectedEvent.organizerName}
              pricePerVoteFcfa={
                selectedEvent.pricePerVoteFcfa ?? DEFAULT_PRICE_PER_VOTE_FCFA
              }
              contestantCount={selectedContestants.length}
              closesAt={selectedEvent.closesAt ?? null}
              contestants={selectedContestants}
              resultsVisible={selectedEvent.resultVisibility !== 'hidden'}
            />
          )}
        </>
      )}
    </main>
  );
}
