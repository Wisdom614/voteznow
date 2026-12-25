'use client';

import { sendPasswordResetEmail } from 'firebase/auth';
import { ArrowRight, Mail } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { getFirebaseClientAuth } from '@/lib/firebase/client';

export function ForgotPasswordForm() {
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setSent(false);

    if (!email.trim()) {
      setError('Please enter your email address.');
      return;
    }

    setSubmitting(true);
    try {
      const auth = getFirebaseClientAuth();
      await sendPasswordResetEmail(auth, email.trim());
      setSent(true);
    } catch (err) {
      const code = typeof err === 'object' && err && 'code' in err ? String(err.code) : undefined;
      if (code === 'auth/invalid-email') {
        setError('Please enter a valid email address.');
      } else {
        // Avoid enumerating whether an email exists.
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
          If an account matches <b>{email.trim()}</b>, we&apos;ve sent a password reset link to
          that inbox.
        </div>
      )}

      <label>
        Email address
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
        {submitting ? 'Sending link…' : 'Send reset link'} <ArrowRight size={17} />
      </button>
    </form>
  );
}
