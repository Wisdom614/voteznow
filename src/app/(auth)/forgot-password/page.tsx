import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import { AuthShell } from '@/features/auth/auth-shell';
import { ForgotPasswordForm } from '@/features/auth/forgot-password-form';

export async function generateMetadata(): Promise<Metadata> {
  const tMeta = await getTranslations('meta');
  return {
    title: tMeta('forgotTitle'),
    robots: { index: false, follow: false },
  };
}

export default async function ForgotPasswordPage() {
  const t = await getTranslations('auth');
  return (
    <AuthShell
      storyTitle={t('forgotStoryTitle')}
      storyEmphasis={t('forgotStoryEm')}
      storyDescription={t('forgotStoryDesc')}
      heading={
        <div className="auth-heading">
          <h2>{t('forgotHeading')}</h2>
          <p>{t('forgotSub')}</p>
        </div>
      }
    >
      <ForgotPasswordForm />
      <p className="auth-back-link">
        <Link href="/sign-in">
          <ArrowLeft size={14} /> {t('backToSignIn')}
        </Link>
      </p>
    </AuthShell>
  );
}
