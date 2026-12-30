import React, { type ReactElement } from 'react';

export type KrenuxPromoVariant = 'light' | 'dark' | 'mono-black' | 'mono-white';

function getPromoMarkColors(variant: KrenuxPromoVariant): {
  primary: string;
  accent: string;
} {
  switch (variant) {
    case 'light':
      return { primary: '#0A0C12', accent: '#6D28D9' };
    case 'dark':
      return { primary: '#FFFFFF', accent: '#7C3AED' };
    case 'mono-black':
      return { primary: '#0A0C12', accent: '#0A0C12' };
    case 'mono-white':
      return { primary: '#FFFFFF', accent: '#FFFFFF' };
  }
}

/**
 * Pure Satori-safe Optical Eclipse mark renderer.
 * Returns raw intrinsic <svg> elements directly (no custom React component inside <svg>).
 */
export function renderKrenuxMarkSvg({
  size,
  variant = 'light',
  clipId,
}: {
  size: number;
  variant?: KrenuxPromoVariant;
  clipId: string;
}): ReactElement {
  const { primary, accent } = getPromoMarkColors(variant);

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      style={{ flexShrink: 0 }}
    >
      <defs>
        <clipPath id={clipId}>
          <circle cx="32" cy="32" r="30" />
        </clipPath>
      </defs>
      <g clipPath={`url(#${clipId})`}>
        <rect x="0" y="0" width="21.5" height="64" fill={primary} />
        <path d="M28 0H55.4L28 27.4V0Z" fill={accent} />
        <path d="M28 36.6L55.4 64H28V36.6Z" fill={accent} />
        <path d="M32.6 32L64.6 0V64L32.6 32Z" fill={primary} />
      </g>
    </svg>
  );
}

/**
 * Subtle, editorial Krenux attribution badge for Satori promo posters & share cards.
 */
export function KrenuxPromoCredit({
  size = 18,
  variant = 'light',
  label = 'krenux.com',
  color = '#64748b',
  fontSize,
  clipId,
}: {
  size?: number;
  variant?: KrenuxPromoVariant;
  label?: string;
  color?: string;
  fontSize?: number;
  clipId: string;
}): ReactElement {
  const computedFontSize = fontSize ?? Math.max(12, Math.round(size * 0.86));
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: `${Math.max(5, Math.round(size * 0.36))}px`,
        flexShrink: 0,
      }}
    >
      {renderKrenuxMarkSvg({ size, variant, clipId })}
      <div
        style={{
          display: 'flex',
          fontSize: `${computedFontSize}px`,
          fontWeight: 700,
          letterSpacing: '0.01em',
          color,
          whiteSpace: 'nowrap',
        }}
      >
        {label}
      </div>
    </div>
  );
}
