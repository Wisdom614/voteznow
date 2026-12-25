import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { AuthShell } from '@/features/auth/auth-shell';
import { ForgotPasswordForm } from '@/features/auth/forgot-password-form';

export const metadata: Metadata = {
  title: 'Reset password — VotezNow',
};

export default function ForgotPasswordPage() {
  return (
    <AuthShell
      storyTitle="Reset access"
      storyEmphasis="quickly."
      storyDescription="Enter the email address connected to your VotezNow account and we will send a password reset link."
      heading={
        <div className="auth-heading">
          <h2>Forgot your password?</h2>
          <p>Enter your email and we&apos;ll send you a reset link.</p>
        </div>
      }
    >
      <ForgotPasswordForm />
      <p className="auth-back-link">
        <Link href="/sign-in">
          <ArrowLeft size={14} /> Back to sign in
        </Link>
      </p>
    </AuthShell>
  );
}
