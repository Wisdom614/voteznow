'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { sendEmailVerification, signInWithEmailAndPassword, signOut } from 'firebase/auth';
import { ArrowRight, Eye, EyeOff, LockKeyhole, Mail } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState, type FormEvent } from 'react';
import { getFirebaseClientAuth } from '@/lib/firebase/client';
import { clearClientSessionCache } from '@/lib/auth/client-session';
import { sanitizeNextPath } from '@/lib/auth/authorization';

export function SignInForm() {
  const t = useTranslations('auth');
  const tCommon = useTranslations('common');
  const router = useRouter();
  const searchParams = useSearchParams();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [resending, setResending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [needsVerification, setNeedsVerification] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  function friendlyAuthError(code?: string): string {
    switch (code) {
      case 'auth/invalid-credential':
      case 'auth/wrong-password':
      case 'auth/user-not-found':
        return t('errInvalidCreds');
      case 'auth/invalid-email':
        return t('errInvalidEmail');
      case 'auth/too-many-requests':
        return t('errTooMany');
      case 'auth/user-disabled':
        return t('errDisabled');
      default:
        return t('errSignInDefault');
    }
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setNotice(null);
    setNeedsVerification(false);

    if (!email.trim() || !password) {
      setError(t('bothRequired'));
      return;
    }

    setSubmitting(true);
    try {
      const auth = getFirebaseClientAuth();
      const credential = await signInWithEmailAndPassword(auth, email.trim(), password);

      if (!credential.user.emailVerified) {
        setNeedsVerification(true);
        setError(t('verifyEmailErr'));
        return;
      }

      const idToken = await credential.user.getIdToken(true);
      const response = await fetch('/api/auth/session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
      });

      const payload = (await response.json().catch(() => ({}))) as {
        error?: string;
        redirectTo?: string;
      };

      if (!response.ok) {
        if (response.status === 403) {
          setNeedsVerification(true);
        }
        setError(payload.error ?? t('sessionFailed'));
        return;
      }

      clearClientSessionCache();
      const nextPath = sanitizeNextPath(searchParams.get('next'));
      router.push(nextPath ?? payload.redirectTo ?? '/events');
      router.refresh();
    } catch (err) {
      const code = typeof err === 'object' && err && 'code' in err ? String(err.code) : undefined;
      setError(friendlyAuthError(code));
    } finally {
      setSubmitting(false);
    }
  };

  const handleResendVerification = async () => {
    setResending(true);
    setNotice(null);
    try {
      const auth = getFirebaseClientAuth();
      if (auth.currentUser) {
        const idToken = await auth.currentUser.getIdToken(true);
        const verifyResponse = await fetch('/api/auth/send-verification', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ idToken }),
        });
        const verifyPayload = (await verifyResponse.json().catch(() => ({}))) as {
          fallback?: boolean;
        };
        if (verifyPayload.fallback || !verifyResponse.ok) {
          await sendEmailVerification(auth.currentUser);
        }
        await signOut(auth);
        setNotice(t('resendSent'));
      } else {
        setError(t('resendNeedCreds'));
      }
    } catch {
      setError(t('resendFailed'));
    } finally {
      setResending(false);
    }
  };

  return (
    <form className="auth-form" onSubmit={handleSubmit} noValidate>
      {error && (
        <div
          className={needsVerification ? 'auth-alert auth-info' : 'auth-alert auth-error'}
          role="alert"
        >
          <span>{error}</span>
          {needsVerification && (
            <button
              className="auth-inline-btn"
              type="button"
              onClick={handleResendVerification}
              disabled={resending}
            >
              {resending ? t('sendingLink') : t('sendResend')}
            </button>
          )}
        </div>
      )}
      {notice && (
        <div className="auth-alert auth-success" role="status">
          {notice}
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

      <label>
        {t('passwordLabel')}
        <span>
          <LockKeyhole size={15} />
          <input
            type={showPassword ? 'text' : 'password'}
            autoComplete="current-password"
            placeholder={t('passwordPlaceholder')}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
          <button
            className="auth-eye-btn"
            type="button"
            aria-label={showPassword ? t('hidePassword') : t('showPassword')}
            onClick={() => setShowPassword((value) => !value)}
          >
            {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
          </button>
        </span>
      </label>

      <div className="auth-options">
        <label>
          <input type="checkbox" defaultChecked /> {t('rememberMe')}
        </label>
        <Link href="/forgot-password">{t('forgotPasswordLink')}</Link>
      </div>

      <button className="btn btn-primary" type="submit" disabled={submitting}>
        {submitting ? t('signingIn') : tCommon('signIn')} <ArrowRight size={17} />
      </button>
    </form>
  );
}
