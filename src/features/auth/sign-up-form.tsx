'use client';

import Link from 'next/link';
import {
  createUserWithEmailAndPassword,
  sendEmailVerification,
  signOut,
  updateProfile,
} from 'firebase/auth';
import { ArrowRight, LockKeyhole, Mail, UserRound } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { getFirebaseClientAuth } from '@/lib/firebase/client';

function friendlySignUpError(code?: string): string {
  switch (code) {
    case 'auth/email-already-in-use':
      return 'An account already exists with that email address.';
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/weak-password':
      return 'Choose a stronger password (at least 8 characters).';
    default:
      return 'Unable to create your account right now. Please try again.';
  }
}

export function SignUpForm() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [accepted, setAccepted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [createdEmail, setCreatedEmail] = useState<string | null>(null);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);

    if (!name.trim()) {
      setError('Please enter your full name.');
      return;
    }
    if (!email.trim()) {
      setError('Please enter your email address.');
      return;
    }
    if (password.length < 8) {
      setError('Your password must be at least 8 characters long.');
      return;
    }
    if (!accepted) {
      setError('Please agree to the Terms and Privacy Policy to continue.');
      return;
    }

    setSubmitting(true);
    try {
      const auth = getFirebaseClientAuth();
      const credential = await createUserWithEmailAndPassword(auth, email.trim(), password);
      await updateProfile(credential.user, { displayName: name.trim() });
      await sendEmailVerification(credential.user);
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
          <strong>Check your inbox.</strong>
          <span>
            We sent a verification link to <b>{createdEmail}</b>. Click it to verify your email,
            then sign in to your VotezNow account.
          </span>
        </div>
        <Link className="btn btn-primary" href="/sign-in">
          Go to sign in <ArrowRight size={17} />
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
        Your name
        <span>
          <UserRound size={15} />
          <input
            type="text"
            autoComplete="name"
            placeholder="Your full name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
        </span>
      </label>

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
        Create password
        <span>
          <LockKeyhole size={15} />
          <input
            type="password"
            autoComplete="new-password"
            placeholder="At least 8 characters"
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
          I agree to the <Link href="/terms">Terms</Link> and{' '}
          <Link href="/privacy">Privacy Policy</Link>.
        </span>
      </label>

      <button className="btn btn-primary" type="submit" disabled={submitting}>
        {submitting ? 'Creating account…' : 'Create account'} <ArrowRight size={17} />
      </button>
    </form>
  );
}
