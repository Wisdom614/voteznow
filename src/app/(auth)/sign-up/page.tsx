import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { AuthShell } from '@/features/auth/auth-shell';
import { SignUpForm } from '@/features/auth/sign-up-form';

export const metadata: Metadata = {
  title: 'Create account — VotezNow',
};

export default function SignUpPage() {
  return (
    <AuthShell
      storyTitle="Launch and manage"
      storyEmphasis="competitions cleanly."
      storyDescription="Create an account to prepare drafts, manage contestant entries, or follow your campaign dashboard."
      heading={
        <div className="auth-heading">
          <h2>Create your account</h2>
          <p>
            Already registered?{' '}
            <Link href="/sign-in">
              Sign in <ArrowRight size={13} />
            </Link>
          </p>
        </div>
      }
    >
      <SignUpForm />
    </AuthShell>
  );
}
