'use client';

import { useState, type FormEvent } from 'react';
import type {
  EventDocument,
  EventStatus,
  EventTemplateKey,
  OrganizerCommercialModel,
  ResultVisibility,
  VotingMode,
} from '@/types/domain';
import { DEFAULT_PRICE_PER_VOTE_FCFA } from '@/lib/constants/voting-packages';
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
  const [votingMode, setVotingMode] = useState<VotingMode>('paid');
  const [pricePerVoteFcfa, setPricePerVoteFcfa] = useState(String(DEFAULT_PRICE_PER_VOTE_FCFA));
  const [resultVisibility, setResultVisibility] = useState<ResultVisibility>('live');
  const [commercialModel, setCommercialModel] =
    useState<OrganizerCommercialModel>('revenue_share');
  const [coverImageUrl, setCoverImageUrl] = useState<string | null>(null);
  const [rulesText, setRulesText] = useState('');
  const [creating, setCreating] = useState(false);

  const activeEvent = events.find((e) => e.id === activeEventId) ?? null;
  const visibleEvents = events.filter((e) => filter === 'all' || e.status === filter);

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
          votingMode,
          pricePerVoteFcfa: Math.max(10, Math.round(Number(pricePerVoteFcfa) || DEFAULT_PRICE_PER_VOTE_FCFA)),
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
      setCoverImageUrl(null);
      setRulesText('');
      setShowCreate(false);
      setFeedback({ kind: 'ok', text: `Created draft "${payload.event.title}".` });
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
      setFeedback({ kind: 'ok', text: `"${payload.event.title}" is now the active competition.` });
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
      setFeedback({ kind: 'ok', text: `Closed "${payload.event.title}".` });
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
          <p className="overline">EVENT OPERATIONS</p>
          <h1>
            Competition <em>control.</em>
          </h1>
          <p>
            VotezNow enforces exactly one active competition at a time. Create drafts, activate
            the current event, or close it before launching the next one.
          </p>
        </div>
        <button type="button" onClick={() => setShowCreate((v) => !v)}>
          {showCreate ? 'Hide form' : 'Create competition'}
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
          <span>Active slot used</span>
        </article>
        <article>
          <b>{events.length}</b>
          <span>Total events</span>
        </article>
        <article>
          <b>{events.filter((e) => e.status === 'draft').length}</b>
          <span>Drafts ready</span>
        </article>
      </section>

      {showCreate && (
        <section className={styles.card}>
          <div className={styles.cardHeader}>
            <h2>New competition draft</h2>
          </div>
          <form className={styles.formGrid} onSubmit={handleCreate}>
            <label className={styles.field}>
              Title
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
              URL slug
              <input
                type="text"
                value={slug}
                onChange={(e) => setSlug(slugify(e.target.value))}
                placeholder="miss-cameroon-2026"
                required
              />
            </label>
            <label className={styles.field}>
              Organiser name
              <input
                type="text"
                value={organizerName}
                onChange={(e) => setOrganizerName(e.target.value)}
                placeholder="Miss Cameroon Foundation"
                required
              />
            </label>
            <label className={styles.field}>
              Template
              <select
                value={template}
                onChange={(e) => setTemplate(e.target.value as EventTemplateKey)}
              >
                <option value="royal">Royal — Beauty &amp; fashion</option>
                <option value="spotlight">Spotlight — Music &amp; entertainment</option>
                <option value="champion">Champion — Sports</option>
                <option value="campus">Campus — Student competitions</option>
                <option value="prestige">Prestige — Corporate awards</option>
              </select>
            </label>
            <label className={styles.field}>
              Voting mode
              <select
                value={votingMode}
                onChange={(e) => setVotingMode(e.target.value as VotingMode)}
              >
                <option value="paid">Paid Mobile Money voting</option>
              </select>
            </label>
            <label className={styles.field}>
              Price per vote (FCFA)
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
              Result visibility
              <select
                value={resultVisibility}
                onChange={(e) => setResultVisibility(e.target.value as ResultVisibility)}
              >
                <option value="live">Live leaderboard</option>
                <option value="hidden">Hidden until reveal</option>
              </select>
            </label>
            <label className={styles.field}>
              Commercial model
              <select
                value={commercialModel}
                onChange={(e) => setCommercialModel(e.target.value as OrganizerCommercialModel)}
              >
                <option value="revenue_share">Revenue share</option>
                <option value="fixed_subscription">Fixed subscription</option>
              </select>
            </label>
            <div className={styles.fullSpan}>
              <label className={styles.field}>
                Description
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe the competition and its purpose…"
                  required
                />
              </label>
            </div>
            <div className={styles.fullSpan}>
              <label className={styles.field}>
                Voting rules (optional — one per line)
                <textarea
                  rows={3}
                  value={rulesText}
                  onChange={(e) => setRulesText(e.target.value)}
                  placeholder="Leave blank if you don't want a rules section displayed yet."
                />
              </label>
            </div>
            <div className={styles.fullSpan}>
              <ImageUploadField
                label="Cover poster (Cloudinary)"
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
                {creating ? 'Creating draft…' : 'Save competition draft'}
              </button>
            </div>
          </form>
        </section>
      )}

      <section className={styles.card}>
        <div className={styles.cardHeader}>
          <h2>All competitions</h2>
          <div className={styles.filterGroup}>
            {(['all', 'active', 'draft', 'completed'] as const).map((item) => (
              <button
                key={item}
                type="button"
                className={`${styles.filter} ${filter === item ? styles.filterActive : ''}`}
                onClick={() => setFilter(item)}
              >
                {item === 'all' ? 'All' : item[0].toUpperCase() + item.slice(1)}
              </button>
            ))}
          </div>
        </div>

        {visibleEvents.length === 0 ? (
          <p style={{ fontSize: 13, color: '#718091', margin: '12px 0' }}>
            No competitions in Firestore yet. Click &ldquo;Create competition&rdquo; above to add
            your first event.
          </p>
        ) : (
          visibleEvents.map((event) => {
            const isActive = event.id === activeEventId;
            return (
              <div className={styles.row} key={event.id}>
                <div>
                  <b>{event.title}</b>
                  <small>
                    {event.organizerName} · {event.template} · {event.contestantCount} contestants
                  </small>
                </div>
                <small>
                  Results: {event.resultVisibility === 'live' ? 'Live' : 'Hidden'} ·{' '}
                  {event.votingMode}
                </small>
                <span
                  className={
                    isActive
                      ? ''
                      : event.status === 'draft'
                        ? styles.pending
                        : styles.danger
                  }
                >
                  {isActive ? 'Live' : event.status}
                </span>
                <div className={styles.actionGroup}>
                  {isActive ? (
                    <button
                      type="button"
                      className={`${styles.btnSmall} ${styles.btnClose}`}
                      disabled={busyId === event.id}
                      onClick={() => handleClose(event.id)}
                    >
                      {busyId === event.id ? 'Closing…' : 'Close event'}
                    </button>
                  ) : (
                    <button
                      type="button"
                      className={`${styles.btnSmall} ${styles.btnActivate}`}
                      disabled={busyId === event.id}
                      onClick={() => handleActivate(event.id)}
                    >
                      {busyId === event.id ? 'Activating…' : 'Activate'}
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
