'use client';

import { CheckCircle2, CircleAlert, Save } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import {
  detectCameroonCarrierFromPrefix,
  normalizeCameroonLocalPhone,
} from '@/lib/constants/cameroon-carriers';
import type { OrganizationType, OrganizerSettingsDoc } from '@/lib/services/organizer-settings';
import type { PaymentMethod } from '@/lib/services/voting';
import styles from '@/app/(organizer)/organizer/organizer-page.module.css';

export function OrganizerSettingsForm({
  initialSettings,
}: {
  initialSettings: OrganizerSettingsDoc;
}) {
  const t = useTranslations('organizer');
  const tCommon = useTranslations('common');
  const tCheckout = useTranslations('checkout');
  const [organizationName, setOrganizationName] = useState(initialSettings.organizationName);
  const [organizationType, setOrganizationType] = useState<OrganizationType>(
    initialSettings.organizationType,
  );
  const [city, setCity] = useState(initialSettings.city);
  const [contactEmail, setContactEmail] = useState(initialSettings.contactEmail);
  const [whatsappPhone, setWhatsappPhone] = useState(initialSettings.whatsappPhone);
  const [payoutPhone, setPayoutPhone] = useState(
    normalizeCameroonLocalPhone(initialSettings.payoutPhone),
  );
  const [payoutAccountName, setPayoutAccountName] = useState(initialSettings.payoutAccountName);
  const [payoutChannel, setPayoutChannel] = useState<PaymentMethod>(initialSettings.payoutChannel);
  const [defaultLiveResults, setDefaultLiveResults] = useState(
    initialSettings.defaultResultVisibility === 'live',
  );
  const [dailyDigest, setDailyDigest] = useState(initialSettings.dailyDigest);
  const [payoutAlerts, setPayoutAlerts] = useState(initialSettings.payoutAlerts);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const detectedCarrier = detectCameroonCarrierFromPrefix(payoutPhone);

  const handleSave = async () => {
    setFeedback(null);
    setSaving(true);
    try {
      const response = await fetch('/api/organizer/settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          organizationName,
          organizationType,
          city,
          contactEmail,
          whatsappPhone,
          payoutPhone,
          payoutAccountName,
          payoutChannel: detectedCarrier ?? payoutChannel,
          defaultResultVisibility: defaultLiveResults ? 'live' : 'hidden',
          dailyDigest,
          payoutAlerts,
        }),
      });
      const payload = (await response.json().catch(() => ({}))) as { error?: string };
      if (!response.ok) {
        setFeedback({ kind: 'err', text: payload.error ?? 'Could not save settings.' });
        return;
      }
      setFeedback({ kind: 'ok', text: t('settingsSaved') });
    } catch {
      setFeedback({ kind: 'err', text: 'Network error while saving settings.' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <main className={styles.page}>
      <header className={styles.heading}>
        <div>
          <p className="overline">{t('settingsOverline')}</p>
          <h1>
            {t('settingsLead')} <em>{t('settingsEm')}</em>
          </h1>
          <p>{t('settingsDesc')}</p>
        </div>
        <button className={styles.primaryBtn} type="button" onClick={handleSave} disabled={saving}>
          <Save size={15} /> {saving ? tCommon('saving') : t('saveChanges')}
        </button>
      </header>

      {feedback && (
        <div className={feedback.kind === 'ok' ? styles.savedNote : styles.previewNote}>
          {feedback.kind === 'ok' ? <CheckCircle2 size={16} /> : <CircleAlert size={16} />}
          <span>{feedback.text}</span>
        </div>
      )}

      <section className={styles.card}>
        <div className={styles.cardHeader}>
          <h2>{t('orgDetails')}</h2>
          <span className={styles.badge}>{t('connectedFirestore')}</span>
        </div>
        <div className={styles.formGrid}>
          <label className={styles.field}>
            {t('orgName')}
            <input
              type="text"
              value={organizationName}
              onChange={(e) => {
                setOrganizationName(e.target.value);
                setFeedback(null);
              }}
            />
          </label>
          <label className={styles.field}>
            {t('orgType')}
            <select
              value={organizationType}
              onChange={(e) => {
                setOrganizationType(e.target.value as OrganizationType);
                setFeedback(null);
              }}
              style={{
                border: '1px solid #d8e0e7',
                borderRadius: 8,
                padding: '11px 12px',
                fontSize: 13,
                background: '#fff',
              }}
            >
              <option value="event_agency">{t('typeAgency')}</option>
              <option value="school_campus">{t('typeCampus')}</option>
              <option value="media_brand">{t('typeMedia')}</option>
              <option value="association">{t('typeAssociation')}</option>
              <option value="individual">{t('typeIndividual')}</option>
            </select>
          </label>
          <label className={styles.field}>
            {t('cityRegion')}
            <input
              type="text"
              placeholder="Douala, Yaoundé, Buea"
              value={city}
              onChange={(e) => {
                setCity(e.target.value);
                setFeedback(null);
              }}
            />
          </label>
          <label className={styles.field}>
            {t('contactEmail')}
            <input
              type="email"
              value={contactEmail}
              onChange={(e) => {
                setContactEmail(e.target.value);
                setFeedback(null);
              }}
            />
          </label>
          <label className={styles.field}>
            {t('whatsappOptional')}
            <input
              type="tel"
              placeholder="+237 6XX XXX XXX"
              value={whatsappPhone}
              onChange={(e) => {
                setWhatsappPhone(e.target.value);
                setFeedback(null);
              }}
            />
            <small>{t('whatsappHint')}</small>
          </label>
          <label className={styles.field}>
            {t('registeredHolderName')}
            <input
              type="text"
              placeholder={t('accountHolderPlaceholder')}
              value={payoutAccountName}
              onChange={(e) => {
                setPayoutAccountName(e.target.value);
                setFeedback(null);
              }}
            />
            <small>{t('registeredHolderHint')}</small>
          </label>
          <label className={styles.field}>
            {t('defaultPayoutPhone')}
            <div className={styles.phonePrefixWrap}>
              <span>237</span>
              <input
                type="tel"
                inputMode="numeric"
                placeholder="6XX XXX XXX"
                value={payoutPhone}
                onChange={(e) => {
                  const normalized = normalizeCameroonLocalPhone(e.target.value);
                  setPayoutPhone(normalized);
                  const detected = detectCameroonCarrierFromPrefix(normalized);
                  if (detected) setPayoutChannel(detected);
                  setFeedback(null);
                }}
              />
            </div>
            <small>
              {detectedCarrier === 'mtn'
                ? tCheckout('carrierDetected', { carrier: tCommon('mtnFull') })
                : detectedCarrier === 'orange'
                  ? tCheckout('carrierDetected', { carrier: tCommon('orangeMoney') })
                  : t('prefilledPayoutHint')}
            </small>
          </label>
        </div>
      </section>

      <section className={styles.card}>
        <div className={styles.cardHeader}>
          <h2>{t('defaultsTitle')}</h2>
        </div>
        <div className={styles.toggleRow}>
          <div>
            <b>{t('defaultVisibilityTitle')}</b>
            <p>{t('defaultVisibilityDesc')}</p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={defaultLiveResults}
            aria-label={t('defaultVisibilityTitle')}
            className={`${styles.switch} ${defaultLiveResults ? styles.switchOn : ''}`}
            onClick={() => {
              setDefaultLiveResults((v) => !v);
              setFeedback(null);
            }}
          >
            <i />
          </button>
        </div>
        <div className={styles.toggleRow}>
          <div>
            <b>{t('dailyDigestTitle')}</b>
            <p>{t('dailyDigestDesc')}</p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={dailyDigest}
            aria-label={t('dailyDigestTitle')}
            className={`${styles.switch} ${dailyDigest ? styles.switchOn : ''}`}
            onClick={() => {
              setDailyDigest((v) => !v);
              setFeedback(null);
            }}
          >
            <i />
          </button>
        </div>
        <div className={styles.toggleRow}>
          <div>
            <b>{t('payoutAlertsTitle')}</b>
            <p>{t('payoutAlertsDesc')}</p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={payoutAlerts}
            aria-label={t('payoutAlertsTitle')}
            className={`${styles.switch} ${payoutAlerts ? styles.switchOn : ''}`}
            onClick={() => {
              setPayoutAlerts((v) => !v);
              setFeedback(null);
            }}
          >
            <i />
          </button>
        </div>
      </section>
    </main>
  );
}
