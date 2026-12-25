'use client';

import { ArrowRight, Check } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import styles from './editorial-pages.module.css';

type ContactTopic = 'host_event' | 'voter_support' | 'partnership' | 'other';

const TOPICS: { id: ContactTopic; label: string }[] = [
  { id: 'host_event', label: 'Host an event' },
  { id: 'voter_support', label: 'Voter support' },
  { id: 'partnership', label: 'Partnership' },
  { id: 'other', label: 'Other' },
];

export function ContactForm() {
  const [topic, setTopic] = useState<ContactTopic>('host_event');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [eventDate, setEventDate] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [inquiryId, setInquiryId] = useState<string | null>(null);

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
        setError(data.error ?? 'Could not send your message. Please check your details.');
        return;
      }

      setInquiryId(data.id);
    } catch {
      setError('Network error while sending your message. Please try again.');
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
          <h2>Message received</h2>
          <p>
            Thanks for reaching out. Our team has saved your inquiry and will reply to{' '}
            <strong>{email}</strong> shortly.
          </p>
          <span className={styles.refPill}>Ref: {inquiryId}</span>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={resetForm}
            style={{ marginTop: 8 }}
          >
            Send another message
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.formCard}>
      <h2>Send a message</h2>
      <p className={styles.formIntro}>
        All inquiries are stored directly so the team can follow up without anything getting lost.
      </p>

      <form className={styles.form} onSubmit={handleSubmit}>
        <div>
          <span className={styles.topicLabel}>What is this about?</span>
          <div className={styles.topicRow} role="radiogroup" aria-label="Inquiry topic">
            {TOPICS.map((item) => {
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
            Your name
            <input
              type="text"
              required
              minLength={2}
              maxLength={100}
              placeholder="Full name"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </label>
          <label className={styles.field}>
            Email address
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
            Phone / WhatsApp (optional)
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
              Target event date (optional)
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
            ? 'Tell us about your event'
            : topic === 'voter_support'
              ? 'Describe the issue (include your payment ref if you have one)'
              : 'How can we help?'}
          <textarea
            required
            minLength={10}
            maxLength={2000}
            rows={5}
            placeholder={
              topic === 'host_event'
                ? 'Competition name, expected number of contestants, dates, and preferred theme...'
                : 'Share the details so we can help quickly...'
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
          {busy ? 'Sending…' : 'Send message'} {!busy && <ArrowRight size={16} />}
        </button>
      </form>
    </div>
  );
}
