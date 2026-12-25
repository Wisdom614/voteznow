'use client';

import Link from 'next/link';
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
  Trash2,
  UserPlus,
} from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import type {
  ContestantDocument,
  EventDocument,
  EventLogoMode,
  EventTemplateKey,
  OrganizerCommercialModel,
  ResultVisibility,
  VotingMode,
} from '@/types/domain';
import { DEFAULT_PRICE_PER_VOTE_FCFA } from '@/lib/constants/voting-packages';
import { copyTextReliable } from '@/components/public/candidate-share-kit';
import { EVENT_TEMPLATE_LIST, eventMonogram, getEventTemplate } from '@/features/event-templates/registry';
import { TemplatePreviewStudio } from '@/features/event-templates/template-preview-studio';
import { ImageUploadField } from '@/components/shared/image-upload-field';
import styles from '@/app/(organizer)/organizer/organizer-page.module.css';

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 70);
}

function toDatetimeLocalValue(iso?: string | null): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function toIsoOrNull(localValue: string): string | null {
  if (!localValue) return null;
  const d = new Date(localValue);
  if (Number.isNaN(d.getTime())) return null;
  return d.toISOString();
}

function parseRules(text: string): string[] {
  return text
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);
}

const selectStyle = {
  border: '1px solid #d8e0e7',
  borderRadius: 8,
  padding: '11px 12px',
  fontSize: 13,
  background: '#fff',
};

export function OrganizerEventsStudio({
  initialEvents,
  initialContestantsByEvent,
  defaultOrganizerName,
}: {
  initialEvents: EventDocument[];
  initialContestantsByEvent: Record<string, ContestantDocument[]>;
  defaultOrganizerName: string;
}) {
  const [events, setEvents] = useState<EventDocument[]>(initialEvents);
  const [selectedEventId, setSelectedEventId] = useState<string | null>(
    initialEvents.find((e) => e.status === 'active')?.id ?? initialEvents[0]?.id ?? null,
  );
  const [contestantsByEvent, setContestantsByEvent] = useState(initialContestantsByEvent);
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'draft' | 'completed'>('all');
  const [showDraftForm, setShowDraftForm] = useState(initialEvents.length === 0);
  const [showContestantForm, setShowContestantForm] = useState(false);
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [saving, setSaving] = useState(false);

  // Create draft event form
  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [organizerName, setOrganizerName] = useState(defaultOrganizerName);
  const [description, setDescription] = useState('');
  const [template, setTemplate] = useState<EventTemplateKey>('royal');
  const [votingMode] = useState<VotingMode>('paid');
  const [pricePerVoteFcfa, setPricePerVoteFcfa] = useState(String(DEFAULT_PRICE_PER_VOTE_FCFA));
  const [resultVisibility, setResultVisibility] = useState<ResultVisibility>('live');
  const [commercialModel, setCommercialModel] =
    useState<OrganizerCommercialModel>('revenue_share');
  const [coverImageUrl, setCoverImageUrl] = useState<string | null>(null);
  const [logoMode, setLogoMode] = useState<EventLogoMode>('letter');
  const [logoUrl, setLogoUrl] = useState<string | null>(null);
  const [logoLetters, setLogoLetters] = useState('');
  const [rulesText, setRulesText] = useState('');

  // Selected event editor state
  const selectedEvent = events.find((e) => e.id === selectedEventId) ?? events[0] ?? null;
  const [editTitle, setEditTitle] = useState('');
  const [editSlug, setEditSlug] = useState('');
  const [editOrganizerName, setEditOrganizerName] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editPrice, setEditPrice] = useState(String(DEFAULT_PRICE_PER_VOTE_FCFA));
  const [editClosesAt, setEditClosesAt] = useState('');
  const [editCoverUrl, setEditCoverUrl] = useState<string | null>(null);
  const [editLogoMode, setEditLogoMode] = useState<EventLogoMode>('letter');
  const [editLogoUrl, setEditLogoUrl] = useState<string | null>(null);
  const [editLogoLetters, setEditLogoLetters] = useState('');
  const [editRulesText, setEditRulesText] = useState('');
  const [editSupportEmail, setEditSupportEmail] = useState('');
  const [editSupportPhone, setEditSupportPhone] = useState('');

  useEffect(() => {
    if (!selectedEvent) return;
    setEditTitle(selectedEvent.title);
    setEditSlug(selectedEvent.slug);
    setEditOrganizerName(selectedEvent.organizerName);
    setEditDescription(selectedEvent.description);
    setEditPrice(String(selectedEvent.pricePerVoteFcfa ?? DEFAULT_PRICE_PER_VOTE_FCFA));
    setEditClosesAt(toDatetimeLocalValue(selectedEvent.closesAt));
    setEditCoverUrl(selectedEvent.coverImageUrl ?? null);
    setEditLogoMode(selectedEvent.logoMode === 'image' && selectedEvent.logoUrl ? 'image' : 'letter');
    setEditLogoUrl(selectedEvent.logoUrl ?? null);
    setEditLogoLetters(selectedEvent.logoLetters ?? '');
    setEditRulesText(Array.isArray(selectedEvent.rules) ? selectedEvent.rules.join('\n') : '');
    setEditSupportEmail(selectedEvent.supportEmail ?? '');
    setEditSupportPhone(selectedEvent.supportPhone ?? '');
  }, [selectedEvent]);

  // Add contestant form
  const [cName, setCName] = useState('');
  const [cNumber, setCNumber] = useState('01');
  const [cCategory, setCCategory] = useState('People’s Choice');
  const [cCity, setCCity] = useState('');
  const [cTagline, setCTagline] = useState('');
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
  const [ecBio, setEcBio] = useState('');
  const [ecColor, setEcColor] = useState('#b76e59');
  const [ecPhotoUrl, setEcPhotoUrl] = useState<string | null>(null);
  const [ecPhotoPublicId, setEcPhotoPublicId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const selectedContestants = selectedEvent ? contestantsByEvent[selectedEvent.id] ?? [] : [];
  const visibleEvents = events.filter((e) => statusFilter === 'all' || e.status === statusFilter);
  const activeTemplateMeta = selectedEvent ? getEventTemplate(selectedEvent.template) : null;

  const handleCreateDraft = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setFeedback(null);
    setSaving(true);
    try {
      const unitPrice = Math.max(
        10,
        Math.round(Number(pricePerVoteFcfa) || DEFAULT_PRICE_PER_VOTE_FCFA),
      );
      const response = await fetch('/api/events', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title,
          slug: slug || slugify(title),
          organizerName: organizerName || defaultOrganizerName,
          description,
          template,
          votingMode,
          pricePerVoteFcfa: unitPrice,
          resultVisibility,
          commercialModel,
          coverImageUrl,
          logoMode,
          logoUrl: logoMode === 'image' ? logoUrl : null,
          logoLetters: logoMode === 'letter' ? logoLetters.trim() || null : null,
          rules: parseRules(rulesText),
        }),
      });
      const payload = (await response.json().catch(() => ({}))) as {
        error?: string;
        event?: EventDocument;
      };
      if (!response.ok || !payload.event) {
        setFeedback({ kind: 'err', text: payload.error ?? 'Could not create event draft.' });
        return;
      }

      setEvents((prev) => [payload.event!, ...prev]);
      setContestantsByEvent((prev) => ({ ...prev, [payload.event!.id]: [] }));
      setSelectedEventId(payload.event.id);
      setTitle('');
      setSlug('');
      setDescription('');
      setCoverImageUrl(null);
      setLogoUrl(null);
      setLogoLetters('');
      setRulesText('');
      setShowDraftForm(false);
      setFeedback({
        kind: 'ok',
        text: `Saved draft "${payload.event.title}" in Firestore. An admin can activate it once the active slot is free.`,
      });
    } catch {
      setFeedback({ kind: 'err', text: 'Network error while creating draft.' });
    } finally {
      setSaving(false);
    }
  };

  const patchSelectedEvent = async (updates: Partial<EventDocument>, successMsg: string) => {
    if (!selectedEvent) return;
    setFeedback(null);
    setSaving(true);
    try {
      const response = await fetch(`/api/events/${selectedEvent.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates),
      });
      const payload = (await response.json().catch(() => ({}))) as {
        error?: string;
        event?: EventDocument;
      };
      if (!response.ok || !payload.event) {
        setFeedback({ kind: 'err', text: payload.error ?? 'Could not update event.' });
        return;
      }
      setEvents((prev) => prev.map((ev) => (ev.id === payload.event!.id ? payload.event! : ev)));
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

    const unitPrice = Math.round(Number(editPrice));
    if (!Number.isFinite(unitPrice) || unitPrice < 10) {
      setFeedback({ kind: 'err', text: 'Minimum price per vote is 10 FCFA.' });
      return;
    }

    await patchSelectedEvent(
      {
        title: editTitle.trim(),
        slug: slugify(editSlug || editTitle),
        organizerName: editOrganizerName.trim(),
        description: editDescription.trim(),
        pricePerVoteFcfa: unitPrice,
        closesAt: toIsoOrNull(editClosesAt),
        coverImageUrl: editCoverUrl,
        logoMode: editLogoMode,
        logoUrl: editLogoMode === 'image' ? editLogoUrl : editLogoUrl,
        logoLetters: editLogoLetters.trim().toUpperCase().slice(0, 3) || null,
        rules: parseRules(editRulesText),
        supportEmail: editSupportEmail.trim() || null,
        supportPhone: editSupportPhone.trim() || null,
      },
      `Saved event details & branding for "${editTitle.trim()}".`,
    );
  };

  const handleAddContestant = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!selectedEvent) return;
    setFeedback(null);
    setSaving(true);
    try {
      const response = await fetch(`/api/events/${selectedEvent.id}/contestants`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: cName,
          slug: slugify(cName),
          number: cNumber,
          category: cCategory,
          city: cCity || null,
          tagline: cTagline.trim() || null,
          bio: cBio,
          color: cColor,
          photoUrl: cPhotoUrl,
          photoPublicId: cPhotoPublicId,
        }),
      });
      const payload = (await response.json().catch(() => ({}))) as {
        error?: string;
        contestant?: ContestantDocument;
      };
      if (!response.ok || !payload.contestant) {
        setFeedback({ kind: 'err', text: payload.error ?? 'Could not add contestant.' });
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
      setCBio('');
      setCPhotoUrl(null);
      setCPhotoPublicId(null);
      setShowContestantForm(false);
      setFeedback({
        kind: 'ok',
        text: `Added ${payload.contestant.name} to ${selectedEvent.title}.`,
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
    setEcBio(c.bio);
    setEcColor(c.color || '#b76e59');
    setEcPhotoUrl(c.photoUrl ?? null);
    setEcPhotoPublicId(c.photoPublicId ?? null);
  };

  const handleSaveContestant = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!selectedEvent || !editingContestantId) return;
    setFeedback(null);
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
            bio: ecBio.trim(),
            color: ecColor,
            photoUrl: ecPhotoUrl,
            photoPublicId: ecPhotoPublicId,
          }),
        },
      );
      const payload = (await response.json().catch(() => ({}))) as {
        error?: string;
        contestant?: ContestantDocument;
      };
      if (!response.ok || !payload.contestant) {
        setFeedback({ kind: 'err', text: payload.error ?? 'Could not update contestant.' });
        return;
      }
      setContestantsByEvent((prev) => ({
        ...prev,
        [selectedEvent.id]: (prev[selectedEvent.id] ?? []).map((item) =>
          item.id === editingContestantId ? payload.contestant! : item,
        ),
      }));
      setEditingContestantId(null);
      setFeedback({ kind: 'ok', text: `Updated ${payload.contestant.name}.` });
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
        text: `${c.name} already has paid votes and cannot be deleted.`,
      });
      return;
    }
    if (!window.confirm(`Remove ${c.name} (#${c.number}) from ${selectedEvent.title}?`)) {
      return;
    }
    setFeedback(null);
    setSaving(true);
    try {
      const response = await fetch(
        `/api/events/${selectedEvent.id}/contestants/${c.id}`,
        { method: 'DELETE' },
      );
      const payload = (await response.json().catch(() => ({}))) as { error?: string };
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
      setFeedback({ kind: 'ok', text: `Removed ${c.name} from the roster.` });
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

  return (
    <main className={styles.page}>
      <header className={styles.heading}>
        <div>
          <p className="overline">EVENT STUDIO</p>
          <h1>
            Your <em>competitions.</em>
          </h1>
          <p>
            Customise every detail of your event website — logo, cover poster, rules, vote pricing,
            template, and finalists.
          </p>
        </div>
        <button
          className={styles.primaryBtn}
          type="button"
          onClick={() => setShowDraftForm((v) => !v)}
        >
          <Plus size={15} /> {showDraftForm ? 'Hide draft form' : 'New event draft'}
        </button>
      </header>

      {feedback && (
        <div className={feedback.kind === 'ok' ? styles.savedNote : styles.previewNote}>
          {feedback.kind === 'ok' ? <CheckCircle2 size={16} /> : <CircleAlert size={16} />}
          <span>{feedback.text}</span>
        </div>
      )}

      {showDraftForm && (
        <section className={styles.card}>
          <div className={styles.cardHeader}>
            <h2>Create event draft</h2>
          </div>
          <form className={styles.formGrid} onSubmit={handleCreateDraft}>
            <label className={styles.field}>
              Competition title
              <input
                type="text"
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  if (!slug) setSlug(slugify(e.target.value));
                }}
                placeholder="Miss & Master Fonakeukeu"
                required
              />
            </label>
            <label className={styles.field}>
              URL slug
              <input
                type="text"
                value={slug}
                onChange={(e) => setSlug(slugify(e.target.value))}
                placeholder="miss-master-fonakeukeu"
                required
              />
            </label>
            <label className={styles.field}>
              Organiser / presenter name
              <input
                type="text"
                value={organizerName}
                onChange={(e) => setOrganizerName(e.target.value)}
                required
              />
            </label>
            <label className={styles.field}>
              Template
              <select
                value={template}
                onChange={(e) => setTemplate(e.target.value as EventTemplateKey)}
                style={selectStyle}
              >
                {EVENT_TEMPLATE_LIST.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name} — {item.use}
                  </option>
                ))}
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
              <small>Voters pick any vote count and pay count × price.</small>
            </label>
            <label className={styles.field}>
              Commercial model
              <select
                value={commercialModel}
                onChange={(e) => setCommercialModel(e.target.value as OrganizerCommercialModel)}
                style={selectStyle}
              >
                <option value="revenue_share">Revenue share</option>
                <option value="fixed_subscription">Fixed subscription</option>
              </select>
            </label>
            <label className={styles.field}>
              Result visibility
              <select
                value={resultVisibility}
                onChange={(e) => setResultVisibility(e.target.value as ResultVisibility)}
                style={selectStyle}
              >
                <option value="live">Live leaderboard</option>
                <option value="hidden">Hidden until reveal</option>
              </select>
            </label>
            <label className={styles.field}>
              Logo style
              <select
                value={logoMode}
                onChange={(e) => setLogoMode(e.target.value as EventLogoMode)}
                style={selectStyle}
              >
                <option value="letter">Letter monogram logo</option>
                <option value="image">Upload custom logo image</option>
              </select>
            </label>
            {logoMode === 'letter' ? (
              <label className={styles.field}>
                Logo letters (optional, max 3)
                <input
                  type="text"
                  maxLength={3}
                  value={logoLetters}
                  onChange={(e) => setLogoLetters(e.target.value.toUpperCase())}
                  placeholder={eventMonogram(title || 'EV')}
                />
              </label>
            ) : (
              <div style={{ gridColumn: '1 / -1' }}>
                <ImageUploadField
                  label="Event logo (Cloudinary)"
                  folder="events"
                  currentUrl={logoUrl}
                  hint="Square PNG, WebP, or JPEG · Max 5 MB"
                  onUploaded={(result) => setLogoUrl(result.secureUrl)}
                />
              </div>
            )}
            <div style={{ gridColumn: '1 / -1' }}>
              <label className={styles.field}>
                Description
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Tell voters what this competition celebrates…"
                  required
                />
              </label>
            </div>
            <div style={{ gridColumn: '1 / -1' }}>
              <label className={styles.field}>
                Voting rules (optional — one per line)
                <textarea
                  rows={3}
                  value={rulesText}
                  onChange={(e) => setRulesText(e.target.value)}
                  placeholder="Leave blank if you don't want a rules section shown yet."
                />
              </label>
            </div>
            <div style={{ gridColumn: '1 / -1' }}>
              <ImageUploadField
                label="Cover poster (Cloudinary)"
                folder="events"
                currentUrl={coverImageUrl}
                onUploaded={(result) => setCoverImageUrl(result.secureUrl)}
              />
            </div>
            <div style={{ gridColumn: '1 / -1' }}>
              <button className={styles.primaryBtn} type="submit" disabled={saving}>
                {saving ? 'Saving draft…' : 'Save event draft'}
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
                ? 'ACTIVE COMPETITION'
                : selectedEvent.status.toUpperCase()}
            </span>
            <h2>{selectedEvent.title}</h2>
            <p>{selectedEvent.description}</p>
          </div>
          <div className={styles.bannerActions}>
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
                    ? 'Results are now hidden from voters.'
                    : 'Live leaderboard is now visible to voters.',
                )
              }
            >
              {selectedEvent.resultVisibility === 'live' ? <Eye size={14} /> : <EyeOff size={14} />}
              {selectedEvent.resultVisibility === 'live' ? 'Results: Live' : 'Results: Hidden'}
            </button>
            {selectedEvent.published && (
              <Link className={styles.primaryBtn} href="/">
                View live site <ArrowRight size={14} />
              </Link>
            )}
          </div>
          <div className={styles.bannerMeta}>
            <div>
              <span>Contestants</span>
              <b>{selectedContestants.length} listed</b>
              <small>Stored in Firestore</small>
            </div>
            <div>
              <span>Price per vote</span>
              <b>
                {(selectedEvent.pricePerVoteFcfa ?? DEFAULT_PRICE_PER_VOTE_FCFA).toLocaleString()}{' '}
                FCFA
              </b>
              <small>Auto-detected MoMo / OM</small>
            </div>
            <div>
              <span>Template</span>
              <b>{activeTemplateMeta?.name ?? selectedEvent.template}</b>
              <small>{activeTemplateMeta?.use ?? 'Custom style'}</small>
            </div>
            <div>
              <span>Logo</span>
              <b>{selectedEvent.logoMode === 'image' && selectedEvent.logoUrl ? 'Custom image' : `Letters (${eventMonogram(selectedEvent.title, selectedEvent.logoLetters)})`}</b>
              <small>Shown on header &amp; footer</small>
            </div>
          </div>
        </section>
      )}

      <section className={styles.card}>
        <div className={styles.cardHeader}>
          <h2>All competitions</h2>
          <div className={styles.filterGroup}>
            {(['all', 'active', 'draft', 'completed'] as const).map((filter) => (
              <button
                key={filter}
                type="button"
                className={`${styles.filterBtn} ${statusFilter === filter ? styles.filterBtnActive : ''}`}
                onClick={() => setStatusFilter(filter)}
              >
                {filter === 'all' ? 'All' : filter[0].toUpperCase() + filter.slice(1)}
              </button>
            ))}
          </div>
        </div>
        {visibleEvents.length === 0 ? (
          <p style={{ fontSize: 13, color: '#718091', margin: '10px 0' }}>
            No competitions found yet. Create your first event draft above.
          </p>
        ) : (
          visibleEvents.map((event) => (
            <div className={styles.row} key={event.id}>
              <div>
                <b>{event.title}</b>
                <small>
                  {event.template} template · {event.contestantCount} contestants ·{' '}
                  {event.resultVisibility}
                </small>
              </div>
              <span className={styles.rowMeta}>
                {(event.totalVotes ?? 0).toLocaleString()} votes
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
                  {event.status}
                </span>
                <button
                  type="button"
                  className={styles.secondaryBtn}
                  onClick={() => setSelectedEventId(event.id)}
                >
                  {selectedEvent?.id === event.id ? 'Selected' : 'Manage'}
                </button>
              </div>
            </div>
          ))
        )}
      </section>

      {selectedEvent && (
        <>
          {/* Full Event Details, Logo & White-Label Editor */}
          <section className={styles.card}>
            <div className={styles.cardHeader}>
              <div>
                <p className="overline" style={{ marginBottom: 6 }}>
                  WHITE-LABEL WEBSITE SETTINGS
                </p>
                <h2>
                  Event details &amp; <em>branding</em>
                </h2>
              </div>
              <span className={styles.badge}>Live on your website</span>
            </div>

            <form className={styles.formGrid} onSubmit={handleSaveDetails}>
              <label className={styles.field}>
                Event title
                <input
                  type="text"
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  required
                />
              </label>
              <label className={styles.field}>
                URL slug
                <input
                  type="text"
                  value={editSlug}
                  onChange={(e) => setEditSlug(slugify(e.target.value))}
                  required
                />
              </label>
              <label className={styles.field}>
                Organiser / presenter name
                <input
                  type="text"
                  value={editOrganizerName}
                  onChange={(e) => setEditOrganizerName(e.target.value)}
                  required
                />
              </label>
              <label className={styles.field}>
                Price per vote (FCFA)
                <input
                  type="number"
                  min={10}
                  max={100000}
                  step={10}
                  value={editPrice}
                  onChange={(e) => setEditPrice(e.target.value)}
                  required
                />
              </label>
              <label className={styles.field}>
                Voting close date &amp; time (optional)
                <input
                  type="datetime-local"
                  value={editClosesAt}
                  onChange={(e) => setEditClosesAt(e.target.value)}
                />
              </label>
              <label className={styles.field}>
                Navbar &amp; footer logo style
                <select
                  value={editLogoMode}
                  onChange={(e) => setEditLogoMode(e.target.value as EventLogoMode)}
                  style={selectStyle}
                >
                  <option value="letter">Letter monogram logo</option>
                  <option value="image">Uploaded logo image</option>
                </select>
              </label>

              {editLogoMode === 'letter' ? (
                <label className={styles.field}>
                  Logo letters (1–3 chars, optional)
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
                        fontFamily: "'Playfair Display', Georgia, serif",
                        flex: 'none',
                      }}
                    >
                      {eventMonogram(editTitle || 'EV', editLogoLetters)}
                    </span>
                    <input
                      type="text"
                      maxLength={3}
                      value={editLogoLetters}
                      onChange={(e) => setEditLogoLetters(e.target.value.toUpperCase())}
                      placeholder={eventMonogram(editTitle || 'EV')}
                    />
                  </div>
                </label>
              ) : (
                <div style={{ gridColumn: '1 / -1' }}>
                  <ImageUploadField
                    label="Event logo image (Cloudinary)"
                    folder="events"
                    currentUrl={editLogoUrl}
                    hint="Square PNG, WebP, or JPEG · Shown in header, hero & footer"
                    onUploaded={(result) => setEditLogoUrl(result.secureUrl)}
                  />
                </div>
              )}

              <label className={styles.field}>
                Support email (optional, shown in footer)
                <input
                  type="email"
                  placeholder="contact@yourevent.cm"
                  value={editSupportEmail}
                  onChange={(e) => setEditSupportEmail(e.target.value)}
                />
              </label>
              <label className={styles.field}>
                Support phone / WhatsApp (optional)
                <input
                  type="tel"
                  placeholder="+237 6XX XXX XXX"
                  value={editSupportPhone}
                  onChange={(e) => setEditSupportPhone(e.target.value)}
                />
              </label>

              <div style={{ gridColumn: '1 / -1' }}>
                <label className={styles.field}>
                  Description
                  <textarea
                    rows={3}
                    value={editDescription}
                    onChange={(e) => setEditDescription(e.target.value)}
                    required
                  />
                </label>
              </div>

              <div style={{ gridColumn: '1 / -1' }}>
                <label className={styles.field}>
                  Official voting rules (optional — one per line)
                  <textarea
                    rows={4}
                    value={editRulesText}
                    onChange={(e) => setEditRulesText(e.target.value)}
                    placeholder="Leave blank to hide the Rules section & nav link."
                  />
                  <small>Each line appears as one rule. Blank hides the Rules section entirely.</small>
                </label>
              </div>

              <div style={{ gridColumn: '1 / -1' }}>
                <ImageUploadField
                  label="Cover poster (Cloudinary)"
                  folder="events"
                  currentUrl={editCoverUrl}
                  onUploaded={(result) => setEditCoverUrl(result.secureUrl)}
                />
              </div>

              <div style={{ gridColumn: '1 / -1' }}>
                <button className={styles.primaryBtn} type="submit" disabled={saving}>
                  <Save size={14} /> {saving ? 'Saving…' : 'Save event details'}
                </button>
              </div>
            </form>
          </section>

          <TemplatePreviewStudio
            event={selectedEvent}
            sampleContestant={selectedContestants[0] ?? null}
            saving={saving}
            onSave={(updates) =>
              patchSelectedEvent(
                updates,
                `Saved ${getEventTemplate(updates.template).name} template & branding for "${selectedEvent.title}".`,
              )
            }
          />

          <section className={styles.card}>
            <div className={styles.cardHeader}>
              <h2>Finalists roster</h2>
              <button
                className={styles.primaryBtn}
                type="button"
                onClick={() => setShowContestantForm((v) => !v)}
              >
                <UserPlus size={14} /> {showContestantForm ? 'Hide form' : 'Add contestant'}
              </button>
            </div>

            {showContestantForm && (
              <form
                className={styles.formGrid}
                onSubmit={handleAddContestant}
                style={{
                  paddingBottom: 20,
                  marginBottom: 14,
                  borderBottom: '1px solid #edf0f3',
                }}
              >
                <label className={styles.field}>
                  Full name
                  <input
                    type="text"
                    value={cName}
                    onChange={(e) => setCName(e.target.value)}
                    placeholder="Amara Ngono"
                    required
                  />
                </label>
                <label className={styles.field}>
                  Contestant number
                  <input
                    type="text"
                    value={cNumber}
                    onChange={(e) => setCNumber(e.target.value)}
                    placeholder="01"
                    required
                  />
                </label>
                <label className={styles.field}>
                  Category
                  <input
                    type="text"
                    value={cCategory}
                    onChange={(e) => setCCategory(e.target.value)}
                    placeholder="People’s Choice"
                    required
                  />
                </label>
                <label className={styles.field}>
                  City / region
                  <input
                    type="text"
                    value={cCity}
                    onChange={(e) => setCCity(e.target.value)}
                    placeholder="Yaoundé"
                  />
                </label>
                <label className={styles.field}>
                  Short tagline (optional)
                  <input
                    type="text"
                    maxLength={160}
                    value={cTagline}
                    onChange={(e) => setCTagline(e.target.value)}
                    placeholder="e.g. Advocating for youth innovation"
                  />
                </label>
                <label className={styles.field}>
                  Accent colour
                  <input
                    type="color"
                    value={cColor}
                    onChange={(e) => setCColor(e.target.value)}
                    style={{ height: 42, padding: 4 }}
                  />
                </label>
                <div style={{ gridColumn: '1 / -1' }}>
                  <label className={styles.field}>
                    Short bio
                    <textarea
                      rows={3}
                      value={cBio}
                      onChange={(e) => setCBio(e.target.value)}
                      placeholder="Share the contestant’s story and project…"
                      required
                    />
                  </label>
                </div>
                <div style={{ gridColumn: '1 / -1' }}>
                  <ImageUploadField
                    label="Contestant photo (Cloudinary)"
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
                    {saving ? 'Adding contestant…' : 'Save contestant'}
                  </button>
                </div>
              </form>
            )}

            {selectedContestants.length === 0 ? (
              <p style={{ fontSize: 13, color: '#718091', margin: '10px 0' }}>
                No contestants added yet. Click &ldquo;Add contestant&rdquo; to upload finalists.
              </p>
            ) : (
              selectedContestants.map((contestant, index) => (
                <div key={contestant.id}>
                  <div className={styles.row}>
                    <div className={styles.rowMain}>
                      {contestant.photoUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={contestant.photoUrl}
                          alt={contestant.name}
                          className={styles.avatar}
                          style={{ objectFit: 'cover' }}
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
                          {contestant.name} · #{contestant.number}
                        </b>
                        <small>
                          {contestant.category}
                          {contestant.city ? ` · ${contestant.city}` : ''}
                        </small>
                      </div>
                    </div>
                    <span className={styles.rowMeta}>
                      {(contestant.votes ?? 0).toLocaleString()} votes · Rank #{index + 1}
                    </span>
                    <div className={styles.rowActionGroup}>
                      <button
                        type="button"
                        className={styles.secondaryBtn}
                        onClick={() => handleCopyVoteLink(contestant.id)}
                        title="Copy direct vote checkout URL"
                      >
                        {copiedId === contestant.id ? <Check size={13} /> : <Copy size={13} />}
                        {copiedId === contestant.id ? 'Copied' : 'Vote link'}
                      </button>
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
                        {editingContestantId === contestant.id ? 'Close' : 'Edit'}
                      </button>
                      <button
                        type="button"
                        className={styles.dangerBtn}
                        disabled={saving || (contestant.votes ?? 0) > 0}
                        title={
                          (contestant.votes ?? 0) > 0
                            ? 'Cannot delete a contestant with confirmed paid votes'
                            : 'Remove contestant'
                        }
                        onClick={() => handleDeleteContestant(contestant)}
                      >
                        <Trash2 size={13} />
                      </button>
                      {selectedEvent.published && (
                        <Link
                          className={styles.rowLink}
                          href={`/events/${selectedEvent.slug}/contestants/${contestant.slug}`}
                        >
                          Profile <ArrowRight size={13} />
                        </Link>
                      )}
                    </div>
                  </div>

                  {editingContestantId === contestant.id && (
                    <form className={`${styles.inlineEditBox} ${styles.formGrid}`} onSubmit={handleSaveContestant}>
                      <label className={styles.field}>
                        Full name
                        <input
                          type="text"
                          value={ecName}
                          onChange={(e) => setEcName(e.target.value)}
                          required
                        />
                      </label>
                      <label className={styles.field}>
                        Number
                        <input
                          type="text"
                          value={ecNumber}
                          onChange={(e) => setEcNumber(e.target.value)}
                          required
                        />
                      </label>
                      <label className={styles.field}>
                        Category
                        <input
                          type="text"
                          value={ecCategory}
                          onChange={(e) => setEcCategory(e.target.value)}
                          required
                        />
                      </label>
                      <label className={styles.field}>
                        City / region
                        <input
                          type="text"
                          value={ecCity}
                          onChange={(e) => setEcCity(e.target.value)}
                        />
                      </label>
                      <label className={styles.field}>
                        Tagline (optional)
                        <input
                          type="text"
                          maxLength={160}
                          value={ecTagline}
                          onChange={(e) => setEcTagline(e.target.value)}
                        />
                      </label>
                      <label className={styles.field}>
                        Accent colour
                        <input
                          type="color"
                          value={ecColor}
                          onChange={(e) => setEcColor(e.target.value)}
                          style={{ height: 42, padding: 4 }}
                        />
                      </label>
                      <div style={{ gridColumn: '1 / -1' }}>
                        <label className={styles.field}>
                          Bio
                          <textarea
                            rows={3}
                            value={ecBio}
                            onChange={(e) => setEcBio(e.target.value)}
                            required
                          />
                        </label>
                      </div>
                      <div style={{ gridColumn: '1 / -1' }}>
                        <ImageUploadField
                          label="Portrait photo (Cloudinary)"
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
                          <Save size={14} /> {saving ? 'Saving…' : 'Save changes'}
                        </button>
                        <button
                          className={styles.secondaryBtn}
                          type="button"
                          onClick={() => setEditingContestantId(null)}
                        >
                          Cancel
                        </button>
                      </div>
                    </form>
                  )}
                </div>
              ))
            )}
          </section>
        </>
      )}
    </main>
  );
}
