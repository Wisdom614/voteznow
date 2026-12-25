import Link from 'next/link';
import { ArrowRight, ShieldCheck } from 'lucide-react';
import type { PublicEvent } from '@/lib/services/public-data';
import { TemplateEventHero, TemplateEventStats } from '@/features/event-templates/template-hero';

export function EventHero({ event }: { event: PublicEvent }) {
  return <TemplateEventHero event={event} />;
}

export function EventStats({ event }: { event: PublicEvent }) {
  return <TemplateEventStats event={event} />;
}

export function TrustStrip() {
  return (
    <section className="trust-strip">
      <div className="site-wrap">
        <ShieldCheck />
        <div>
          <b>Votes you can trust.</b>
          <span>Secure payments, clear rules, and a fair experience for everyone.</span>
        </div>
        <Link href="/about">
          How VotezNow protects your vote <ArrowRight size={15} />
        </Link>
      </div>
    </section>
  );
}

export function Breadcrumbs({ items }: { items: [string, string?][] }) {
  return (
    <div className="breadcrumbs site-wrap">
      <Link href="/">Home</Link>
      {items.map(([label, href]) => (
        <span key={label}>/ {href ? <Link href={href}>{label}</Link> : label}</span>
      ))}
    </div>
  );
}
