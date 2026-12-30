'use client';

import { ArrowUp } from 'lucide-react';
import { useEffect, useState, type RefObject } from 'react';

export function FloatingCornerAction({
  footerRef,
  whatsappHref,
  whatsappLabel,
  backToTopLabel,
}: {
  footerRef: RefObject<HTMLElement | null>;
  whatsappHref?: string | null;
  whatsappLabel?: string;
  backToTopLabel: string;
}) {
  const [nearFooter, setNearFooter] = useState(false);
  const [hasScrolled, setHasScrolled] = useState(false);

  useEffect(() => {
    const updateScroll = () => {
      const scrolled = window.scrollY > 180;
      setHasScrolled(scrolled);
      const footer = footerRef.current;
      if (footer) {
        const rect = footer.getBoundingClientRect();
        setNearFooter(rect.top <= window.innerHeight + 240);
      }
    };

    updateScroll();

    const footer = footerRef.current;
    let observer: IntersectionObserver | null = null;
    if (footer && typeof IntersectionObserver !== 'undefined') {
      observer = new IntersectionObserver(
        (entries) => {
          const entry = entries[0];
          if (!entry) return;
          setNearFooter(
            entry.isIntersecting || entry.boundingClientRect.top <= window.innerHeight + 240,
          );
        },
        { rootMargin: '0px 0px 240px 0px', threshold: 0.01 },
      );
      observer.observe(footer);
    }

    window.addEventListener('scroll', updateScroll, { passive: true });
    window.addEventListener('resize', updateScroll, { passive: true });

    return () => {
      observer?.disconnect();
      window.removeEventListener('scroll', updateScroll);
      window.removeEventListener('resize', updateScroll);
    };
  }, [footerRef]);

  const showBackToTop = nearFooter && hasScrolled;
  const showWhatsapp = !showBackToTop && Boolean(whatsappHref);

  if (!showBackToTop && !showWhatsapp) {
    return null;
  }

  if (showBackToTop) {
    return (
      <button
        type="button"
        className="floating-corner-btn floating-corner-top"
        onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
        aria-label={backToTopLabel}
        title={backToTopLabel}
      >
        <ArrowUp size={19} aria-hidden="true" />
      </button>
    );
  }

  return (
    <a
      href={whatsappHref!}
      target="_blank"
      rel="noopener noreferrer"
      className="floating-corner-btn floating-corner-wa"
      aria-label={whatsappLabel || 'Contact organiser on WhatsApp'}
      title={whatsappLabel || 'Contact organiser on WhatsApp'}
    >
      <svg
        viewBox="0 0 24 24"
        width="22"
        height="22"
        fill="currentColor"
        aria-hidden="true"
        focusable="false"
      >
        <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z" />
        <path d="M12.004 2C6.486 2 2 6.486 2 12.003c0 1.765.462 3.488 1.34 5.004L2 22l5.121-1.318A9.96 9.96 0 0 0 12.004 22C17.52 22 22 17.515 22 12.003 22 6.486 17.52 2 12.004 2zm0 18.215a8.21 8.21 0 0 1-4.185-1.147l-.3-.178-3.038.782.811-2.961-.195-.31a8.18 8.18 0 0 1-1.262-4.398c0-4.53 3.686-8.215 8.169-8.215 4.53 0 8.213 3.686 8.213 8.215 0 4.53-3.683 8.212-8.213 8.212z" />
      </svg>
    </a>
  );
}
