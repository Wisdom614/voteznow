import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { ArrowRight, ShieldCheck } from 'lucide-react';
import { AuthShell } from '@/features/auth/auth-shell';
import { SignInForm } from '@/features/auth/sign-in-form';

export const metadata: Metadata = {
  title: 'Sign in — VotezNow',
};

export default function SignInPage() {
  return (
    <AuthShell
      storyTitle="Manage your event"
      storyEmphasis="in one place."
      storyDescription="Sign in to access Organiser Studio, update your contestant profile, or oversee live competitions."
      heading={
        <div className="auth-heading">
          <h2>Sign in to VotezNow</h2>
          <p>
            Need an account?{' '}
            <Link href="/sign-up">
              Create one <ArrowRight size={13} />
            </Link>
          </p>
        </div>
      }
    >
      <Suspense fallback={<div className="auth-form">Loading sign-in form…</div>}>
        <SignInForm />
      </Suspense>
      <p className="auth-security">
        <ShieldCheck size={16} /> Protected by Firebase Authentication.
      </p>
    </AuthShell>
  );
}
