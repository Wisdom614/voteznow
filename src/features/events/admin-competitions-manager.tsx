'use client';

import { useTranslations } from 'next-intl';
import { useState, type FormEvent } from 'react';
import type {
  EventDefaultLanguage,
  EventDocument,
  EventStatus,
  EventTemplateKey,
  OrganizerCommercialModel,
  ResultVisibility,
  VotingMode,
} from '@/types/domain';
import { DEFAULT_PRICE_PER_VOTE_FCFA } from '@/lib/constants/voting-packages';
import { EVENT_TEMPLATE_LIST } from '@/features/event-templates/registry';
import { ImageUploadField } from '@/components/shared/image-upload-field';
import styles from '@/app/(admin)/admin/admin-page.module.css';

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 70);
}

export function AdminCompetitionsManager({
  initialEvents,
  initialActiveEventId,
}: {
  initialEvents: EventDocument[];
  initialActiveEventId: string | null;
}) {
  const t = useTranslations('admin');
  const tOrg = useTranslations('organizer');
  const tCommon = useTranslations('common');
  const tTplAll = useTranslations('templates');
  const [events, setEvents] = useState<EventDocument[]>(initialEvents);
  const [activeEventId, setActiveEventId] = useState<string | null>(initialActiveEventId);
  const [filter, setFilter] = useState<'all' | EventStatus>('all');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [organizerName, setOrganizerName] = useState('');
  const [description, setDescription] = useState('');
  const [template, setTemplate] = useState<EventTemplateKey>('royal');
  const [defaultLanguage, setDefaultLanguage] = useState<EventDefaultLanguage>('auto');
  const [votingMode] = useState<VotingMode>('paid');
  const [pricePerVoteFcfa, setPricePerVoteFcfa] = useState(String(DEFAULT_PRICE_PER_VOTE_FCFA));
  const [resultVisibility, setResultVisibility] = useState<ResultVisibility>('live');
  const [commercialModel, setCommercialModel] =
    useState<OrganizerCommercialModel>('revenue_share');
  const [coverImageUrl, setCoverImageUrl] = useState<string | null>(null);
  const [rulesText, setRulesText] = useState('');
  const [creating, setCreating] = useState(false);

  const activeEvent = events.find((e) => e.id === activeEventId) ?? null;
  const visibleEvents = events.filter((e) => filter === 'all' || e.status === filter);

  const statusLabel = (status: EventStatus | 'all') => {
    if (status === 'all') return tCommon('all');
    if (status === 'active') return tCommon('active');
    if (status === 'draft') return tCommon('draft');
    return tCommon('completed');
  };

  const handleCreate = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFeedback(null);
    setCreating(true);
    try {
      const response = await fetch('/api/events', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title,
          slug: slug || slugify(title),
          organizerName,
          description,
          template,
          defaultLanguage,
          votingMode,
          pricePerVoteFcfa: Math.max(
            10,
            Math.round(Number(pricePerVoteFcfa) || DEFAULT_PRICE_PER_VOTE_FCFA),
          ),
          resultVisibility,
          commercialModel,
          coverImageUrl,
          rules: rulesText
            .split('\n')
            .map((line) => line.trim())
            .filter(Boolean),
        }),
      });
      const payload = (await response.json().catch(() => ({}))) as {
        error?: string;
        event?: EventDocument;
      };
      if (!response.ok || !payload.event) {
        setFeedback({ kind: 'err', text: payload.error ?? 'Could not create competition draft.' });
        return;
      }

      setEvents((prev) => [payload.event!, ...prev]);
      setTitle('');
      setSlug('');
      setOrganizerName('');
      setDescription('');
      setDefaultLanguage('auto');
      setCoverImageUrl(null);
      setRulesText('');
      setShowCreate(false);
      setFeedback({ kind: 'ok', text: `${payload.event.title} — ${tCommon('saved')}` });
    } catch {
      setFeedback({ kind: 'err', text: 'Network error while creating competition.' });
    } finally {
      setCreating(false);
    }
  };

  const handleActivate = async (eventId: string) => {
    setFeedback(null);
    setBusyId(eventId);
    try {
      const response = await fetch(`/api/events/${eventId}/activate`, { method: 'POST' });
      const payload = (await response.json().catch(() => ({}))) as {
        error?: string;
        event?: EventDocument;
      };
      if (!response.ok || !payload.event) {
        setFeedback({ kind: 'err', text: payload.error ?? 'Unable to activate competition.' });
        return;
      }
      setActiveEventId(payload.event.id);
      setEvents((prev) => prev.map((e) => (e.id === eventId ? payload.event! : e)));
      setFeedback({ kind: 'ok', text: `${payload.event.title} — ${tCommon('live')}` });
    } catch {
      setFeedback({ kind: 'err', text: 'Network error while activating competition.' });
    } finally {
      setBusyId(null);
    }
  };

  const handleClose = async (eventId: string) => {
    setFeedback(null);
    setBusyId(eventId);
    try {
      const response = await fetch(`/api/events/${eventId}/activate`, { method: 'DELETE' });
      const payload = (await response.json().catch(() => ({}))) as {
        error?: string;
        event?: EventDocument;
      };
      if (!response.ok || !payload.event) {
        setFeedback({ kind: 'err', text: payload.error ?? 'Unable to close competition.' });
        return;
      }
      if (activeEventId === eventId) setActiveEventId(null);
      setEvents((prev) => prev.map((e) => (e.id === eventId ? payload.event! : e)));
      setFeedback({ kind: 'ok', text: `${payload.event.title} — ${tCommon('completed')}` });
    } catch {
      setFeedback({ kind: 'err', text: 'Network error while closing competition.' });
    } finally {
      setBusyId(null);
    }
  };

  return (
    <main className={styles.page}>
      <header className={styles.heading}>
        <div>
          <p className="overline">{t('eventOps')}</p>
          <h1>
            {t('compControlLead')} <em>{t('compControlEm')}</em>
          </h1>
          <p>{t('compControlDesc')}</p>
        </div>
        <button type="button" onClick={() => setShowCreate((v) => !v)}>
          {showCreate ? tOrg('hideForm') : t('createCompetition')}
        </button>
      </header>

      {feedback && (
        <div
          className={`${styles.feedback} ${
            feedback.kind === 'ok' ? styles.feedbackOk : styles.feedbackErr
          }`}
        >
          {feedback.text}
        </div>
      )}

      <section className={styles.stats}>
        <article>
          <b>{activeEvent ? '1' : '0'} / 1</b>
          <span>{t('activeSlotUsed')}</span>
        </article>
        <article>
          <b>{events.length}</b>
          <span>{t('totalEvents')}</span>
        </article>
        <article>
          <b>{events.filter((e) => e.status === 'draft').length}</b>
          <span>{t('draftsReadyLabel')}</span>
        </article>
      </section>

      {showCreate && (
        <section className={styles.card}>
          <div className={styles.cardHeader}>
            <h2>{t('newCompDraft')}</h2>
          </div>
          <form className={styles.formGrid} onSubmit={handleCreate}>
            <label className={styles.field}>
              {tOrg('eventTitle')}
              <input
                type="text"
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  if (!slug) setSlug(slugify(e.target.value));
                }}
                placeholder="Miss Cameroon 2026"
                required
              />
            </label>
            <label className={styles.field}>
              {tOrg('urlSlug')}
              <input
                type="text"
                value={slug}
                onChange={(e) => setSlug(slugify(e.target.value))}
                placeholder="miss-cameroon-2026"
                required
              />
            </label>
            <label className={styles.field}>
              {tOrg('presenterName')}
              <input
                type="text"
                value={organizerName}
                onChange={(e) => setOrganizerName(e.target.value)}
                required
              />
            </label>
            <label className={styles.field}>
              {tOrg('templateLabel')}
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
            <label className={styles.field}>
              {tOrg('defaultLanguageLabel')}
              <select
                value={defaultLanguage}
                onChange={(e) => setDefaultLanguage(e.target.value as EventDefaultLanguage)}
              >
                <option value="auto">{tOrg('langAuto')}</option>
                <option value="en">{tOrg('langEn')}</option>
                <option value="fr">{tOrg('langFr')}</option>
              </select>
            </label>
            <label className={styles.field}>
              {tOrg('pricePerVoteFcfa')}
              <input
                type="number"
                min={10}
                max={100000}
                step={10}
                value={pricePerVoteFcfa}
                onChange={(e) => setPricePerVoteFcfa(e.target.value)}
                required
              />
            </label>
            <label className={styles.field}>
              {tOrg('resultVisibility')}
              <select
                value={resultVisibility}
                onChange={(e) => setResultVisibility(e.target.value as ResultVisibility)}
              >
                <option value="live">{tOrg('liveLeaderboard')}</option>
                <option value="hidden">{tOrg('hiddenUntilReveal')}</option>
              </select>
            </label>
            <label className={styles.field}>
              {tOrg('commercialModel')}
              <select
                value={commercialModel}
                onChange={(e) => setCommercialModel(e.target.value as OrganizerCommercialModel)}
              >
                <option value="revenue_share">{tOrg('revenueShare')}</option>
                <option value="fixed_subscription">{tOrg('fixedSub')}</option>
              </select>
            </label>
            <div className={styles.fullSpan}>
              <label className={styles.field}>
                {tOrg('descriptionLabel')}
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  required
                />
              </label>
            </div>
            <div className={styles.fullSpan}>
              <label className={styles.field}>
                {tOrg('rulesOptional')}
                <textarea
                  rows={3}
                  value={rulesText}
                  onChange={(e) => setRulesText(e.target.value)}
                  placeholder={tOrg('rulesPlaceholder')}
                />
              </label>
            </div>
            <div className={styles.fullSpan}>
              <ImageUploadField
                label={tOrg('coverPosterLabel')}
                folder="events"
                currentUrl={coverImageUrl}
                onUploaded={(result) => setCoverImageUrl(result.secureUrl)}
              />
            </div>
            <div className={styles.fullSpan}>
              <button
                className={`${styles.btnSmall} ${styles.btnActivate}`}
                type="submit"
                disabled={creating}
                style={{ padding: '11px 16px', fontSize: 12 }}
              >
                {creating ? tOrg('savingDraft') : tOrg('saveDraft')}
              </button>
            </div>
          </form>
        </section>
      )}

      <section className={styles.card}>
        <div className={styles.cardHeader}>
          <h2>{tOrg('allCompetitions')}</h2>
          <div className={styles.filterGroup}>
            {(['all', 'active', 'draft', 'completed'] as const).map((item) => (
              <button
                key={item}
                type="button"
                className={`${styles.filter} ${filter === item ? styles.filterActive : ''}`}
                onClick={() => setFilter(item)}
              >
                {statusLabel(item)}
              </button>
            ))}
          </div>
        </div>

        {visibleEvents.length === 0 ? (
          <p style={{ fontSize: 13, color: '#718091', margin: '12px 0' }}>
            {tOrg('noCompetitionsYet')}
          </p>
        ) : (
          visibleEvents.map((event) => {
            const isActive = event.id === activeEventId;
            return (
              <div className={styles.row} key={event.id}>
                <div>
                  <b>{event.title}</b>
                  <small>
                    {event.organizerName} · {event.template} · {event.contestantCount}{' '}
                    {tOrg('contestantsLabel').toLowerCase()}
                  </small>
                </div>
                <small>
                  {event.resultVisibility === 'live' ? tCommon('live') : tCommon('hidden')}
                </small>
                <span
                  className={
                    isActive ? '' : event.status === 'draft' ? styles.pending : styles.danger
                  }
                >
                  {isActive ? tCommon('live') : statusLabel(event.status)}
                </span>
                <div className={styles.actionGroup}>
                  {isActive ? (
                    <button
                      type="button"
                      className={`${styles.btnSmall} ${styles.btnClose}`}
                      disabled={busyId === event.id}
                      onClick={() => handleClose(event.id)}
                    >
                      {busyId === event.id ? t('closing') : t('closeEvent')}
                    </button>
                  ) : (
                    <button
                      type="button"
                      className={`${styles.btnSmall} ${styles.btnActivate}`}
                      disabled={busyId === event.id}
                      onClick={() => handleActivate(event.id)}
                    >
                      {busyId === event.id ? t('activating') : t('activate')}
                    </button>
                  )}
                </div>
              </div>
            );
          })
        )}
      </section>
    </main>
  );
}
