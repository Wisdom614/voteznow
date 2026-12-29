'use client';

import Link from 'next/link';
import {
  createUserWithEmailAndPassword,
  sendEmailVerification,
  signOut,
  updateProfile,
} from 'firebase/auth';
import { ArrowRight, LockKeyhole, Mail, UserRound } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useState, type FormEvent } from 'react';
import { getFirebaseClientAuth } from '@/lib/firebase/client';

export function SignUpForm() {
  const locale = useLocale();
  const t = useTranslations('auth');
  const tNav = useTranslations('nav');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [accepted, setAccepted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [createdEmail, setCreatedEmail] = useState<string | null>(null);

  function friendlySignUpError(code?: string): string {
    switch (code) {
      case 'auth/email-already-in-use':
        return t('errEmailInUse');
      case 'auth/invalid-email':
        return t('errInvalidEmail');
      case 'auth/weak-password':
        return t('errWeakPass');
      default:
        return t('errSignUpDefault');
    }
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);

    if (!name.trim()) {
      setError(t('errNameReq'));
      return;
    }
    if (!email.trim()) {
      setError(t('errEmailReq'));
      return;
    }
    if (password.length < 8) {
      setError(t('errPassLen'));
      return;
    }
    if (!accepted) {
      setError(t('errConsent'));
      return;
    }

    setSubmitting(true);
    try {
      const auth = getFirebaseClientAuth();
      const credential = await createUserWithEmailAndPassword(auth, email.trim(), password);
      await updateProfile(credential.user, { displayName: name.trim() });
      const idToken = await credential.user.getIdToken(true);
      const verifyResponse = await fetch('/api/auth/send-verification', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          idToken,
          name: name.trim(),
          locale: locale === 'fr' ? 'fr' : 'en',
        }),
      });
      const verifyPayload = (await verifyResponse.json().catch(() => ({}))) as {
        ok?: boolean;
        fallback?: boolean;
      };
      if (verifyPayload.fallback) {
        await sendEmailVerification(credential.user);
      } else if (!verifyResponse.ok) {
        await sendEmailVerification(credential.user);
      }
      await signOut(auth);
      setCreatedEmail(email.trim());
    } catch (err) {
      const code = typeof err === 'object' && err && 'code' in err ? String(err.code) : undefined;
      setError(friendlySignUpError(code));
    } finally {
      setSubmitting(false);
    }
  };

  if (createdEmail) {
    return (
      <div className="auth-form">
        <div className="auth-alert auth-success" role="status">
          <strong>{t('inboxTitle')}</strong>
          <span>{t('inboxBody', { email: createdEmail })}</span>
        </div>
        <Link className="btn btn-primary" href="/sign-in">
          {t('goToSignIn')} <ArrowRight size={17} />
        </Link>
      </div>
    );
  }

  return (
    <form className="auth-form" onSubmit={handleSubmit} noValidate>
      {error && (
        <div className="auth-alert auth-error" role="alert">
          {error}
        </div>
      )}

      <label>
        {t('nameLabel')}
        <span>
          <UserRound size={15} />
          <input
            type="text"
            autoComplete="name"
            placeholder={t('namePlaceholder')}
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
        </span>
      </label>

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

      <label>
        {t('createPasswordLabel')}
        <span>
          <LockKeyhole size={15} />
          <input
            type="password"
            autoComplete="new-password"
            placeholder={t('createPasswordPlaceholder')}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </span>
      </label>

      <label className="auth-consent">
        <input
          type="checkbox"
          checked={accepted}
          onChange={(e) => setAccepted(e.target.checked)}
        />
        <span>
          {t('agreePrefix')} <Link href="/terms">{tNav('terms')}</Link> {t('agreeAnd')}{' '}
          <Link href="/privacy">{tNav('privacy')}</Link>.
        </span>
      </label>

      <button className="btn btn-primary" type="submit" disabled={submitting}>
        {submitting ? t('creatingAccount') : t('createAccountBtn')} <ArrowRight size={17} />
      </button>
    </form>
  );
}
