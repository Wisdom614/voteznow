'use client';

import { AlignCenter, ArrowRight, Image as ImageIcon, LayoutGrid, Save, Trophy } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import type {
  ContestantDocument,
  EventDocument,
  EventHeroVisualMode,
  EventTemplateKey,
} from '@/types/domain';
import { optimizeCloudinaryUrl } from '@/lib/cloudinary/url';
import { DEFAULT_PRICE_PER_VOTE_FCFA } from '@/lib/constants/voting-packages';
import { formatNumber } from '@/lib/i18n/locale';
import { formatContestantNumber, formatOrdinalRank } from '@/lib/utils/ranking';
import { EVENT_TEMPLATE_LIST, eventMonogram } from './registry';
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
    heroVisualMode: EventHeroVisualMode;
    heroKicker: string | null;
    ctaLabel: string | null;
  }) => Promise<void> | void;
}) {
  const locale = useLocale();
  const tOrg = useTranslations('organizer');
  const tCommon = useTranslations('common');
  const tPub = useTranslations('publicPages');
  const tTplAll = useTranslations('templates');
  const [selectedTemplate, setSelectedTemplate] = useState<EventTemplateKey>(event.template);
  const [heroVisualMode, setHeroVisualMode] = useState<EventHeroVisualMode>(
    event.heroVisualMode === 'minimal' || event.heroVisualMode === 'poster'
      ? event.heroVisualMode
      : 'stage',
  );
  const [heroKicker, setHeroKicker] = useState(event.heroKicker ?? '');
  const [ctaLabel, setCtaLabel] = useState(event.ctaLabel ?? '');

  useEffect(() => {
    setSelectedTemplate(event.template);
    setHeroVisualMode(
      event.heroVisualMode === 'minimal' || event.heroVisualMode === 'poster'
        ? event.heroVisualMode
        : 'stage',
    );
    setHeroKicker(event.heroKicker ?? '');
    setCtaLabel(event.ctaLabel ?? '');
  }, [event.id, event.template, event.heroVisualMode, event.heroKicker, event.ctaLabel]);

  const tplName = tTplAll(`${selectedTemplate}.name`);
  const tplStyle = tTplAll(`${selectedTemplate}.styleTag`);
  const tplUse = tTplAll(`${selectedTemplate}.use`);
  const defaultKicker = tTplAll(`${selectedTemplate}.defaultKicker`);
  const defaultCta = tTplAll(`${selectedTemplate}.defaultCta`);
  const contestantTerm = tTplAll(`${selectedTemplate}.contestantTerm`);
  const currentMode: EventHeroVisualMode =
    event.heroVisualMode === 'minimal' || event.heroVisualMode === 'poster'
      ? event.heroVisualMode
      : 'stage';

  const resolvedKicker = heroKicker.trim() || defaultKicker;
  const resolvedCta = ctaLabel.trim() || defaultCta;
  const hasChanges =
    selectedTemplate !== event.template ||
    heroVisualMode !== currentMode ||
    (heroKicker.trim() || null) !== (event.heroKicker ?? null) ||
    (ctaLabel.trim() || null) !== (event.ctaLabel ?? null);

  const previewName = sampleContestant?.name ?? 'Amara Ngono';
  const previewNumber = sampleContestant?.number ?? '01';
  const previewColor = sampleContestant?.color ?? '#b76e59';
  const previewPhoto = sampleContestant?.photoUrl ?? null;
  const monogram = eventMonogram(event.title, event.logoLetters);

  const heroModes: {
    id: EventHeroVisualMode;
    label: string;
    desc: string;
    icon: typeof LayoutGrid;
  }[] = [
    {
      id: 'stage',
      label: tOrg('heroModeStage'),
      desc: tOrg('heroModeStageDesc'),
      icon: LayoutGrid,
    },
    {
      id: 'minimal',
      label: tOrg('heroModeMinimal'),
      desc: tOrg('heroModeMinimalDesc'),
      icon: AlignCenter,
    },
    {
      id: 'poster',
      label: tOrg('heroModePoster'),
      desc: tOrg('heroModePosterDesc'),
      icon: ImageIcon,
    },
  ];

  const effectivePreviewMode: EventHeroVisualMode =
    heroVisualMode === 'poster' && !event.coverImageUrl ? 'stage' : heroVisualMode;

  return (
    <section className={orgStyles.card}>
      <div className={orgStyles.cardHeader}>
        <div>
          <p className="overline" style={{ marginBottom: 6 }}>
            {tOrg('templateStudioOverline')}
          </p>
          <h2>
            {tOrg('eventTemplatesLead')} <em>{tOrg('eventTemplatesEm')}</em>
          </h2>
        </div>
        <button
          className={orgStyles.primaryBtn}
          type="button"
          disabled={saving || !hasChanges}
          onClick={() =>
            onSave({
              template: selectedTemplate,
              heroVisualMode,
              heroKicker: heroKicker.trim() || null,
              ctaLabel: ctaLabel.trim() || null,
            })
          }
          style={{ opacity: !hasChanges ? 0.6 : 1 }}
        >
          <Save size={14} />{' '}
          {saving
            ? tCommon('saving')
            : hasChanges
              ? tOrg('saveTemplateBranding')
              : tCommon('saved')}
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
              {active && (
                <small>{item.id === event.template ? tCommon('live').toUpperCase() : 'PREVIEW'}</small>
              )}
              <b>
                {item.emblem} {tTplAll(`${item.id}.name`)}
              </b>
              <span>{tTplAll(`${item.id}.styleTag`)}</span>
            </button>
          );
        })}
      </div>

      <div className="tpl-hero-mode-section">
        <p className="tpl-hero-mode-heading">{tOrg('heroVisualLabel')}</p>
        <div className="tpl-hero-mode-grid" role="radiogroup" aria-label={tOrg('heroVisualLabel')}>
          {heroModes.map(({ id, label, desc, icon: Icon }) => {
            const active = heroVisualMode === id;
            return (
              <button
                key={id}
                type="button"
                role="radio"
                aria-checked={active}
                className={`tpl-hero-mode-btn${active ? ' active' : ''}`}
                onClick={() => setHeroVisualMode(id)}
              >
                <span className="tpl-hero-mode-top">
                  <Icon size={15} />
                  <b>{label}</b>
                </span>
                <small>{desc}</small>
              </button>
            );
          })}
        </div>
        {heroVisualMode === 'poster' && !event.coverImageUrl && (
          <p className="tpl-hero-mode-hint">{tOrg('heroPosterMissingHint')}</p>
        )}
      </div>

      <div className="tpl-studio-controls">
        <label className={orgStyles.field}>
          {tOrg('heroKickerLabel')}
          <input
            type="text"
            maxLength={60}
            placeholder={defaultKicker}
            value={heroKicker}
            onChange={(e) => setHeroKicker(e.target.value)}
          />
          <small>{tOrg('heroKickerHint', { value: defaultKicker, name: tplName })}</small>
        </label>
        <label className={orgStyles.field}>
          {tOrg('ctaLabelField')}
          <input
            type="text"
            maxLength={40}
            placeholder={defaultCta}
            value={ctaLabel}
            onChange={(e) => setCtaLabel(e.target.value)}
          />
          <small>{tOrg('ctaLabelHint', { value: defaultCta, name: tplName })}</small>
        </label>
      </div>

      <div className="tpl-preview-frame">
        <div className="tpl-preview-bar">
          <span>
            {tOrg('livePreviewLabel', {
              name: tplName.toUpperCase(),
              style: tplStyle.toUpperCase(),
            })}
          </span>
          <span>{tplUse}</span>
        </div>
        <TemplateScope template={selectedTemplate} className="tpl-preview-canvas">
          <div className="tpl-preview-hero">
            <div className="tpl-hero">
              <ThemeHeroArt template={selectedTemplate} compact />
              <div
                className={
                  effectivePreviewMode === 'minimal'
                    ? 'tpl-preview-hero-centered'
                    : 'tpl-hero-inner'
                }
              >
                <div className="tpl-hero-copy">
                  <p className="tpl-kicker">{resolvedKicker}</p>
                  <h1>{event.title}</h1>
                  <p className="tpl-hero-desc">{event.description}</p>
                  <div
                    className="hero-buttons"
                    style={{
                      marginTop: 14,
                      justifyContent: effectivePreviewMode === 'minimal' ? 'center' : undefined,
                    }}
                  >
                    <span className="btn btn-primary">
                      {resolvedCta} <ArrowRight size={14} />
                    </span>
                  </div>
                </div>

                {effectivePreviewMode === 'stage' && (
                  <div className="tpl-preview-stage" aria-hidden="true">
                    <div className="tpl-preview-stage-top">
                      <span>● {tPub('votingOpenBadge')}</span>
                      <b>{monogram}</b>
                    </div>
                    <div className="tpl-preview-stage-cd">
                      <span><b>14</b><small>{tPub('cdDays')}</small></span>
                      <span><b>08</b><small>{tPub('cdHours')}</small></span>
                      <span><b>42</b><small>{tPub('cdMins')}</small></span>
                    </div>
                    <div className="tpl-preview-stage-foot">
                      {formatNumber(event.pricePerVoteFcfa ?? DEFAULT_PRICE_PER_VOTE_FCFA, locale)} FCFA / {tCommon('voteSingular')}
                    </div>
                  </div>
                )}

                {effectivePreviewMode === 'poster' && event.coverImageUrl && (
                  <div className="tpl-preview-poster" aria-hidden="true">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={optimizeCloudinaryUrl(event.coverImageUrl, 'hero')}
                      alt=""
                      loading="lazy"
                      decoding="async"
                    />
                  </div>
                )}
              </div>
            </div>
            <ThemeTicker
              template={selectedTemplate}
              items={[
                event.title,
                tplStyle.toUpperCase(),
                `${formatNumber(event.pricePerVoteFcfa ?? DEFAULT_PRICE_PER_VOTE_FCFA, locale)} FCFA / VOTE`,
                'MTN MOMO · ORANGE MONEY',
              ]}
            />
          </div>

          <div className="tpl-preview-card-wrap">
            <article className="contestant-card" style={{ height: '100%' }}>
              <div className="contestant-photo" style={{ background: previewColor }}>
                <span>{formatContestantNumber(previewNumber, locale)}</span>
                {previewPhoto ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={optimizeCloudinaryUrl(previewPhoto, 'card')}
                    alt={previewName}
                    className="contestant-photo-img"
                    loading="lazy"
                    decoding="async"
                  />
                ) : (
                  <div>
                    {previewName
                      .split(' ')
                      .map((p) => p[0])
                      .join('')}
                  </div>
                )}
                <small>
                  <Trophy size={11} /> {formatOrdinalRank(1, locale)}
                </small>
              </div>
              <div className="contestant-info">
                <p>
                  {contestantTerm.toUpperCase()}{' '}
                  {formatContestantNumber(previewNumber, locale).toUpperCase()}
                </p>
                <h3>{previewName}</h3>
                <span>
                  {event.resultVisibility === 'live'
                    ? tCommon('votesCount', { count: sampleContestant?.votes ?? 0 })
                    : tCommon('resultsHidden')}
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
                    {tCommon('profile')}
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
                    {tCommon('vote')} <ArrowRight size={12} />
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
