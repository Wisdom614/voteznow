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
      <section
        className="auth-story"
        style={{
          backgroundColor: '#101827',
          backgroundImage:
            'linear-gradient(to right, rgba(255,255,255,0.035) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.035) 1px, transparent 1px)',
          backgroundSize: '44px 44px',
        }}
      >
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

        <ul
          style={{
            position: 'relative',
            zIndex: 1,
            margin: '52px 0 0',
            padding: '22px 0 0',
            borderTop: '1px solid rgba(255,255,255,0.14)',
            listStyle: 'none',
            display: 'grid',
            gap: 12,
            maxWidth: 360,
          }}
        >
          {highlights.map((item) => (
            <li
              key={item}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                fontSize: 13.5,
                color: '#cbd5e1',
              }}
            >
              <span
                style={{
                  width: 22,
                  height: 22,
                  borderRadius: '50%',
                  background: 'rgba(32, 201, 166, 0.16)',
                  color: '#5eead4',
                  display: 'grid',
                  placeItems: 'center',
                  flex: 'none',
                }}
              >
                <Check size={13} />
              </span>
              {item}
            </li>
          ))}
        </ul>
      </section>

      <section className="auth-form-side">
        <div className="auth-form-wrap">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
            <Logo />
            <LanguageSwitcher variant="light" />
          </div>
          {heading}
          {children}
        </div>
      </section>
    </main>
  );
}
