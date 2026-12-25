'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { sendEmailVerification, signInWithEmailAndPassword, signOut } from 'firebase/auth';
import { ArrowRight, Eye, EyeOff, LockKeyhole, Mail } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { getFirebaseClientAuth } from '@/lib/firebase/client';
import { sanitizeNextPath } from '@/lib/auth/authorization';

function friendlyAuthError(code?: string): string {
  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Incorrect email address or password.';
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait a moment and try again.';
    case 'auth/user-disabled':
      return 'This account has been disabled. Contact support for help.';
    default:
      return 'Unable to sign in right now. Please try again.';
  }
}

export function SignInForm() {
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

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setNotice(null);
    setNeedsVerification(false);

    if (!email.trim() || !password) {
      setError('Enter both your email address and password.');
      return;
    }

    setSubmitting(true);
    try {
      const auth = getFirebaseClientAuth();
      const credential = await signInWithEmailAndPassword(auth, email.trim(), password);

      if (!credential.user.emailVerified) {
        setNeedsVerification(true);
        setError('Please verify your email address before signing in.');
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
        setError(payload.error ?? 'Unable to establish your session.');
        return;
      }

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
        await sendEmailVerification(auth.currentUser);
        await signOut(auth);
        setNotice('Verification email sent. Check your inbox (and spam folder), then sign in.');
      } else {
        setError('Submit your email and password first so we can resend your verification link.');
      }
    } catch {
      setError('Could not resend verification email right now. Please try again shortly.');
    } finally {
      setResending(false);
    }
  };

  return (
    <form className="auth-form" onSubmit={handleSubmit} noValidate>
      {error && (
        <div className={needsVerification ? 'auth-alert auth-info' : 'auth-alert auth-error'} role="alert">
          <span>{error}</span>
          {needsVerification && (
            <button
              className="auth-inline-btn"
              type="button"
              onClick={handleResendVerification}
              disabled={resending}
            >
              {resending ? 'Sending link…' : 'Resend verification email'}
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

      <label>
        Password
        <span>
          <LockKeyhole size={15} />
          <input
            type={showPassword ? 'text' : 'password'}
            autoComplete="current-password"
            placeholder="Enter your password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
          <button
            className="auth-eye-btn"
            type="button"
            aria-label={showPassword ? 'Hide password' : 'Show password'}
            onClick={() => setShowPassword((value) => !value)}
          >
            {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
          </button>
        </span>
      </label>

      <div className="auth-options">
        <label>
          <input type="checkbox" defaultChecked /> Remember me
        </label>
        <Link href="/forgot-password">Forgot password?</Link>
      </div>

      <button className="btn btn-primary" type="submit" disabled={submitting}>
        {submitting ? 'Signing in…' : 'Sign in'} <ArrowRight size={17} />
      </button>
    </form>
  );
}
