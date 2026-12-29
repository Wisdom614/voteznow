import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import { AuthShell } from '@/features/auth/auth-shell';
import { SignUpForm } from '@/features/auth/sign-up-form';

export async function generateMetadata(): Promise<Metadata> {
  const tMeta = await getTranslations('meta');
  return {
    title: tMeta('signUpTitle'),
    robots: { index: false, follow: false },
  };
}

export default async function SignUpPage() {
  const [t, tCommon] = await Promise.all([getTranslations('auth'), getTranslations('common')]);
  return (
    <AuthShell
      storyTitle={t('signUpStoryTitle')}
      storyEmphasis={t('signUpStoryEm')}
      storyDescription={t('signUpStoryDesc')}
      heading={
        <div className="auth-heading">
          <h2>{t('signUpHeading')}</h2>
          <p>
            {t('alreadyRegistered')}{' '}
            <Link href="/sign-in">
              {tCommon('signIn')} <ArrowRight size={13} />
            </Link>
          </p>
        </div>
      }
    >
      <SignUpForm />
    </AuthShell>
  );
}
