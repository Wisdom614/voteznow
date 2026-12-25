import Link from 'next/link';
import { ArrowRight, ShieldCheck } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import type { AppLocale } from '@/lib/i18n/locale';
import type { PublicEvent } from '@/lib/services/public-data';
import { TemplateEventHero, TemplateEventStats } from '@/features/event-templates/template-hero';

export function EventHero({ event, locale }: { event: PublicEvent; locale?: AppLocale }) {
  return <TemplateEventHero event={event} locale={locale} />;
}

export function EventStats({ event, locale }: { event: PublicEvent; locale?: AppLocale }) {
  return <TemplateEventStats event={event} locale={locale} />;
}

export async function TrustStrip() {
  const tPub = await getTranslations('publicPages');
  return (
    <section className="trust-strip">
      <div className="site-wrap">
        <ShieldCheck />
        <div>
          <b>{tPub('trustTitle')}</b>
          <span>{tPub('trustDesc')}</span>
        </div>
        <Link href="/about">
          {tPub('trustLink')} <ArrowRight size={15} />
        </Link>
      </div>
    </section>
  );
}

export async function Breadcrumbs({
  items,
  locale,
}: {
  items: [string, string?][];
  locale?: AppLocale;
}) {
  const tCommon = locale
    ? await getTranslations({ locale, namespace: 'common' })
    : await getTranslations('common');
  return (
    <div className="breadcrumbs site-wrap">
      <Link href="/">{tCommon('home')}</Link>
      {items.map(([label, href]) => (
        <span key={label}>/ {href ? <Link href={href}>{label}</Link> : label}</span>
      ))}
    </div>
  );
}
