'use client';

import { CheckCircle2, CircleAlert, Save } from 'lucide-react';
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
      setFeedback({ kind: 'ok', text: 'Workspace settings saved to Firestore.' });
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
          <p className="overline">WORKSPACE SETTINGS</p>
          <h1>
            Organiser <em>profile.</em>
          </h1>
          <p>
            Configure your organisation details, default payout channel, and competition
            preferences stored in Firestore.
          </p>
        </div>
        <button className={styles.primaryBtn} type="button" onClick={handleSave} disabled={saving}>
          <Save size={15} /> {saving ? 'Saving…' : 'Save changes'}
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
          <h2>Organisation details</h2>
          <span className={styles.badge}>Connected to Firestore</span>
        </div>
        <div className={styles.formGrid}>
          <label className={styles.field}>
            Organisation name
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
            Organisation type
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
              <option value="event_agency">Event agency</option>
              <option value="school_campus">School / Campus committee</option>
              <option value="media_brand">Media / Entertainment brand</option>
              <option value="association">Association / Community</option>
              <option value="individual">Independent organiser</option>
            </select>
          </label>
          <label className={styles.field}>
            City / region
            <input
              type="text"
              placeholder="e.g. Douala, Yaoundé, Buea"
              value={city}
              onChange={(e) => {
                setCity(e.target.value);
                setFeedback(null);
              }}
            />
          </label>
          <label className={styles.field}>
            Contact email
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
            WhatsApp support number (optional)
            <input
              type="tel"
              placeholder="+237 6XX XXX XXX"
              value={whatsappPhone}
              onChange={(e) => {
                setWhatsappPhone(e.target.value);
                setFeedback(null);
              }}
            />
            <small>Used by VotezNow admins for urgent launch coordination.</small>
          </label>
          <label className={styles.field}>
            Registered MoMo / OM account holder name
            <input
              type="text"
              placeholder="Exact name on Mobile Money account"
              value={payoutAccountName}
              onChange={(e) => {
                setPayoutAccountName(e.target.value);
                setFeedback(null);
              }}
            />
            <small>Verified by Super Admin before settling payouts.</small>
          </label>
          <label className={styles.field}>
            Default payout Mobile Money number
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
                ? 'MTN Mobile Money detected automatically.'
                : detectedCarrier === 'orange'
                  ? 'Orange Money detected automatically.'
                  : 'Prefilled when you submit a payout request.'}
            </small>
          </label>
        </div>
      </section>

      <section className={styles.card}>
        <div className={styles.cardHeader}>
          <h2>Competition &amp; notification defaults</h2>
        </div>
        <div className={styles.toggleRow}>
          <div>
            <b>Default result visibility</b>
            <p>Show live leaderboard rankings to voters while voting is open.</p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={defaultLiveResults}
            aria-label="Toggle default result visibility"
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
            <b>Daily voting digest</b>
            <p>Receive a morning summary of votes, paid orders, and momentum trends.</p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={dailyDigest}
            aria-label="Toggle daily voting digest"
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
            <b>Payout &amp; webhook alerts</b>
            <p>Get notified when settlements are submitted, approved, or placed on hold.</p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={payoutAlerts}
            aria-label="Toggle payout alerts"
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
