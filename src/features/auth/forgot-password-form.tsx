'use client';

import { sendPasswordResetEmail } from 'firebase/auth';
import { ArrowRight, Mail } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useState, type FormEvent } from 'react';
import { getFirebaseClientAuth } from '@/lib/firebase/client';

export function ForgotPasswordForm() {
  const locale = useLocale();
  const t = useTranslations('auth');
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setSent(false);

    if (!email.trim()) {
      setError(t('errEmailReq'));
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch('/api/auth/password-reset', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: email.trim(),
          locale: locale === 'fr' ? 'fr' : 'en',
        }),
      });
      const payload = (await response.json().catch(() => ({}))) as { fallback?: boolean };
      if (payload.fallback) {
        const auth = getFirebaseClientAuth();
        await sendPasswordResetEmail(auth, email.trim());
      }
      setSent(true);
    } catch (err) {
      const code = typeof err === 'object' && err && 'code' in err ? String(err.code) : undefined;
      if (code === 'auth/invalid-email') {
        setError(t('errInvalidEmail'));
      } else {
        setSent(true);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form className="auth-form" onSubmit={handleSubmit} noValidate>
      {error && (
        <div className="auth-alert auth-error" role="alert">
          {error}
        </div>
      )}
      {sent && (
        <div className="auth-alert auth-success" role="status">
          {t('resetSent', { email: email.trim() })}
        </div>
      )}

      <label>
        {t('emailLabel')}
        <span>
          <Mail size={15} />
          <input
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </span>
      </label>

      <button className="btn btn-primary" type="submit" disabled={submitting}>
        {submitting ? t('sendingLink') : t('sendResetLink')} <ArrowRight size={17} />
      </button>
    </form>
  );
}
