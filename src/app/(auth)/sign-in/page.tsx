import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { ArrowRight, ShieldCheck } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import { AuthShell } from '@/features/auth/auth-shell';
import { SignInForm } from '@/features/auth/sign-in-form';

export async function generateMetadata(): Promise<Metadata> {
  const tMeta = await getTranslations('meta');
  return {
    title: tMeta('signInTitle'),
    robots: { index: false, follow: false },
  };
}

export default async function SignInPage() {
  const t = await getTranslations('auth');
  return (
    <AuthShell
      storyTitle={t('signInStoryTitle')}
      storyEmphasis={t('signInStoryEm')}
      storyDescription={t('signInStoryDesc')}
      heading={
        <div className="auth-heading">
          <h2>{t('signInHeading')}</h2>
          <p>
            {t('needAccount')}{' '}
            <Link href="/sign-up">
              {t('createOne')} <ArrowRight size={13} />
            </Link>
          </p>
        </div>
      }
    >
      <Suspense fallback={<div className="auth-form">{t('loadingSignIn')}</div>}>
        <SignInForm />
      </Suspense>
      <p className="auth-security">
        <ShieldCheck size={16} /> {t('protectedByFirebase')}
      </p>
    </AuthShell>
  );
}
