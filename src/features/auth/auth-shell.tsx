import Link from 'next/link';
import { ArrowLeft, Check } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import { Logo } from '@/components/public/site-shell';
import { LanguageSwitcher } from '@/components/shared/language-switcher';

export async function AuthShell({
  heading,
  storyTitle,
  storyEmphasis,
  storyDescription,
  children,
}: {
  heading: React.ReactNode;
  storyTitle: string;
  storyEmphasis: string;
  storyDescription: string;
  children: React.ReactNode;
}) {
  const t = await getTranslations('auth');
  const highlights = [t('highlight1'), t('highlight2'), t('highlight3')];

  return (
    <main className="auth-page">
      <section className="auth-story">
        <Link className="auth-back" href="/">
          <ArrowLeft size={16} /> {t('backToVotezNow')}
        </Link>

        <div className="auth-story-copy">
          <h1>
            {storyTitle}
            <br />
            <em>{storyEmphasis}</em>
          </h1>
          <p>{storyDescription}</p>
        </div>

        <ul className="auth-story-highlights">
          {highlights.map((item) => (
            <li key={item}>
              <span className="auth-story-check">
                <Check size={13} />
              </span>
              {item}
            </li>
          ))}
        </ul>
      </section>

      <section className="auth-form-side">
        <div className="auth-mobile-bar">
          <Link className="auth-mobile-back" href="/" aria-label={t('backToVotezNow')}>
            <ArrowLeft size={16} />
          </Link>
          <Logo />
          <LanguageSwitcher variant="light" mode="dropdown" align="right" />
        </div>

        <div className="auth-form-wrap">
          <div className="auth-desktop-brand">
            <Logo />
            <LanguageSwitcher variant="light" mode="dropdown" align="right" />
          </div>
          {heading}
          {children}
        </div>
      </section>
    </main>
  );
}
