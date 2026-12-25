'use client';

import { ArrowRight, Check } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState, type FormEvent } from 'react';
import styles from './editorial-pages.module.css';

type ContactTopic = 'host_event' | 'voter_support' | 'partnership' | 'other';

export function ContactForm() {
  const t = useTranslations('publicPages');
  const [topic, setTopic] = useState<ContactTopic>('host_event');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [eventDate, setEventDate] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [inquiryId, setInquiryId] = useState<string | null>(null);

  const topics: { id: ContactTopic; label: string }[] = [
    { id: 'host_event', label: t('contactTopicHost') },
    { id: 'voter_support', label: t('contactTopicSupport') },
    { id: 'partnership', label: t('contactTopicPartner') },
    { id: 'other', label: t('contactTopicOther') },
  ];

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);

    try {
      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          topic,
          name,
          email,
          phone: phone.trim() || null,
          eventDate: topic === 'host_event' ? eventDate.trim() || null : null,
          message,
        }),
      });
      const data = (await response.json().catch(() => ({}))) as {
        error?: string;
        id?: string;
      };

      if (!response.ok || !data.id) {
        setError(data.error ?? t('contactErrorDefault'));
        return;
      }

      setInquiryId(data.id);
    } catch {
      setError(t('contactErrorNetwork'));
    } finally {
      setBusy(false);
    }
  };

  const resetForm = () => {
    setInquiryId(null);
    setName('');
    setEmail('');
    setPhone('');
    setEventDate('');
    setMessage('');
    setError(null);
  };

  if (inquiryId) {
    return (
      <div className={styles.formCard}>
        <div className={styles.successBox}>
          <span className={styles.successIcon}>
            <Check size={24} />
          </span>
          <h2>{t('contactSuccessTitle')}</h2>
          <p>{t('contactSuccessBody', { email })}</p>
          <span className={styles.refPill}>{t('contactRef', { id: inquiryId })}</span>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={resetForm}
            style={{ marginTop: 8 }}
          >
            {t('contactSendAnother')}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.formCard}>
      <h2>{t('contactFormTitle')}</h2>
      <p className={styles.formIntro}>{t('contactFormIntro')}</p>

      <form className={styles.form} onSubmit={handleSubmit}>
        <div>
          <span className={styles.topicLabel}>{t('contactTopicLabel')}</span>
          <div className={styles.topicRow} role="radiogroup" aria-label={t('contactTopicLabel')}>
            {topics.map((item) => {
              const active = topic === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  className={`${styles.topicBtn} ${active ? styles.topicActive : ''}`}
                  onClick={() => setTopic(item.id)}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className={styles.fieldRow}>
          <label className={styles.field}>
            {t('contactName')}
            <input
              type="text"
              required
              minLength={2}
              maxLength={100}
              placeholder={t('contactNamePlaceholder')}
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </label>
          <label className={styles.field}>
            {t('contactEmail')}
            <input
              type="email"
              required
              maxLength={120}
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </label>
        </div>

        <div className={styles.fieldRow}>
          <label className={styles.field}>
            {t('contactPhone')}
            <input
              type="tel"
              maxLength={30}
              placeholder="+237 6XX XXX XXX"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
          </label>
          {topic === 'host_event' && (
            <label className={styles.field}>
              {t('contactDate')}
              <input
                type="date"
                value={eventDate}
                onChange={(e) => setEventDate(e.target.value)}
              />
            </label>
          )}
        </div>

        <label className={styles.field}>
          {topic === 'host_event'
            ? t('contactMsgHost')
            : topic === 'voter_support'
              ? t('contactMsgSupport')
              : t('contactMsgOther')}
          <textarea
            required
            minLength={10}
            maxLength={2000}
            rows={5}
            placeholder={
              topic === 'host_event'
                ? t('contactMsgHostPlaceholder')
                : t('contactMsgOtherPlaceholder')
            }
            value={message}
            onChange={(e) => setMessage(e.target.value)}
          />
        </label>

        {error && (
          <div className={styles.formError} role="alert">
            {error}
          </div>
        )}

        <button className={`btn btn-primary ${styles.submitBtn}`} type="submit" disabled={busy}>
          {busy ? t('contactSending') : t('contactSend')} {!busy && <ArrowRight size={16} />}
        </button>
      </form>
    </div>
  );
}
