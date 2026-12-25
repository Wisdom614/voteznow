'use client';

import { ArrowRight, Save, Trophy } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { ContestantDocument, EventDocument, EventTemplateKey } from '@/types/domain';
import { DEFAULT_PRICE_PER_VOTE_FCFA } from '@/lib/constants/voting-packages';
import { EVENT_TEMPLATE_LIST, getEventTemplate } from './registry';
import { TemplateScope } from './template-shell';
import { ThemeHeroArt, ThemeTicker } from './theme-art';
import orgStyles from '@/app/(organizer)/organizer/organizer-page.module.css';

export function TemplatePreviewStudio({
  event,
  sampleContestant,
  saving,
  onSave,
}: {
  event: EventDocument;
  sampleContestant?: ContestantDocument | null;
  saving: boolean;
  onSave: (updates: {
    template: EventTemplateKey;
    heroKicker: string | null;
    ctaLabel: string | null;
  }) => Promise<void> | void;
}) {
  const [selectedTemplate, setSelectedTemplate] = useState<EventTemplateKey>(event.template);
  const [heroKicker, setHeroKicker] = useState(event.heroKicker ?? '');
  const [ctaLabel, setCtaLabel] = useState(event.ctaLabel ?? '');

  useEffect(() => {
    setSelectedTemplate(event.template);
    setHeroKicker(event.heroKicker ?? '');
    setCtaLabel(event.ctaLabel ?? '');
  }, [event.id, event.template, event.heroKicker, event.ctaLabel]);

  const spec = getEventTemplate(selectedTemplate);
  const resolvedKicker = heroKicker.trim() || spec.defaultKicker;
  const resolvedCta = ctaLabel.trim() || spec.defaultCta;
  const hasChanges =
    selectedTemplate !== event.template ||
    (heroKicker.trim() || null) !== (event.heroKicker ?? null) ||
    (ctaLabel.trim() || null) !== (event.ctaLabel ?? null);

  const previewName = sampleContestant?.name ?? 'Amara Ngono';
  const previewNumber = sampleContestant?.number ?? '01';
  const previewColor = sampleContestant?.color ?? '#b76e59';
  const previewPhoto = sampleContestant?.photoUrl ?? null;

  return (
    <section className={orgStyles.card}>
      <div className={orgStyles.cardHeader}>
        <div>
          <p className="overline" style={{ marginBottom: 6 }}>
            LIVE TEMPLATE STUDIO
          </p>
          <h2>
            Event <em>templates</em>
          </h2>
        </div>
        <button
          className={orgStyles.primaryBtn}
          type="button"
          disabled={saving || !hasChanges}
          onClick={() =>
            onSave({
              template: selectedTemplate,
              heroKicker: heroKicker.trim() || null,
              ctaLabel: ctaLabel.trim() || null,
            })
          }
          style={{ opacity: !hasChanges ? 0.6 : 1 }}
        >
          <Save size={14} /> {saving ? 'Saving…' : hasChanges ? 'Save template & branding' : 'Saved'}
        </button>
      </div>

      <div className="tpl-studio-grid">
        {EVENT_TEMPLATE_LIST.map((item) => {
          const active = selectedTemplate === item.id;
          return (
            <button
              key={item.id}
              type="button"
              className={`tpl-studio-card ${active ? 'tpl-studio-card-active' : ''}`}
              style={{ background: item.swatch }}
              onClick={() => setSelectedTemplate(item.id)}
            >
              {active && <small>{item.id === event.template ? 'LIVE' : 'PREVIEW'}</small>}
              <b>
                {item.emblem} {item.name}
              </b>
              <span>{item.styleTag}</span>
            </button>
          );
        })}
      </div>

      <div className="tpl-studio-controls">
        <label className={orgStyles.field}>
          Hero kicker (optional)
          <input
            type="text"
            maxLength={60}
            placeholder={spec.defaultKicker}
            value={heroKicker}
            onChange={(e) => setHeroKicker(e.target.value)}
          />
          <small>Defaults to “{spec.defaultKicker}” for the {spec.name} template.</small>
        </label>
        <label className={orgStyles.field}>
          Primary button label (optional)
          <input
            type="text"
            maxLength={40}
            placeholder={spec.defaultCta}
            value={ctaLabel}
            onChange={(e) => setCtaLabel(e.target.value)}
          />
          <small>Defaults to “{spec.defaultCta}” for the {spec.name} template.</small>
        </label>
      </div>

      <div className="tpl-preview-frame">
        <div className="tpl-preview-bar">
          <span>LIVE PREVIEW · {spec.name.toUpperCase()} ({spec.styleTag.toUpperCase()})</span>
          <span>{spec.use}</span>
        </div>
        <TemplateScope template={selectedTemplate} className="tpl-preview-canvas">
          <div className="tpl-preview-hero">
            <div
              className="tpl-hero"
              style={
                event.coverImageUrl
                  ? {
                      backgroundImage: `${spec.heroScrim}, url(${event.coverImageUrl})`,
                      backgroundSize: 'cover',
                      backgroundPosition: 'center',
                    }
                  : undefined
              }
            >
              <ThemeHeroArt template={selectedTemplate} compact />
              <div className="tpl-hero-inner">
                <div className="tpl-hero-copy">
                  <p className="tpl-kicker">{resolvedKicker}</p>
                  <h1>{event.title}</h1>
                  <p className="tpl-hero-desc">{event.description}</p>
                  <div className="hero-buttons" style={{ marginTop: 14 }}>
                    <span className="btn btn-primary">
                      {resolvedCta} <ArrowRight size={14} />
                    </span>
                  </div>
                </div>
              </div>
            </div>
            <ThemeTicker
              template={selectedTemplate}
              items={[
                event.title,
                spec.styleTag.toUpperCase(),
                `${(event.pricePerVoteFcfa ?? DEFAULT_PRICE_PER_VOTE_FCFA).toLocaleString()} FCFA / VOTE`,
                'MTN MOMO · ORANGE MONEY',
              ]}
            />
          </div>

          <div className="tpl-preview-card-wrap">
            <article className="contestant-card" style={{ height: '100%' }}>
              <div className="contestant-photo" style={{ background: previewColor }}>
                <span>#{previewNumber}</span>
                {previewPhoto ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={previewPhoto} alt={previewName} className="contestant-photo-img" />
                ) : (
                  <div>
                    {previewName
                      .split(' ')
                      .map((p) => p[0])
                      .join('')}
                  </div>
                )}
                <small>
                  <Trophy size={11} /> #1
                </small>
              </div>
              <div className="contestant-info">
                <p>
                  {spec.contestantTerm.toUpperCase()} {previewNumber}
                </p>
                <h3>{previewName}</h3>
                <span>
                  {event.resultVisibility === 'live'
                    ? `${(sampleContestant?.votes ?? 0).toLocaleString()} votes`
                    : 'Results hidden'}
                </span>
                <div>
                  <span
                    style={{
                      border: '1px solid #dde3ea',
                      fontSize: 11,
                      fontWeight: 700,
                      padding: '8px 9px',
                      borderRadius: 6,
                      flex: 1,
                      textAlign: 'center',
                    }}
                  >
                    Profile
                  </span>
                  <span
                    className="card-vote"
                    style={{
                      fontSize: 11,
                      fontWeight: 700,
                      padding: '8px 9px',
                      borderRadius: 6,
                      flex: 1,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 3,
                    }}
                  >
                    Vote <ArrowRight size={12} />
                  </span>
                </div>
              </div>
            </article>
          </div>
        </TemplateScope>
      </div>
    </section>
  );
}
