import { useId } from 'react';

export type KrenuxMarkVariant =
  | 'light'
  | 'dark'
  | 'mono-black'
  | 'mono-white'
  | 'current';

function getMarkColors(variant: KrenuxMarkVariant): {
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
    case 'current':
      return { primary: 'currentColor', accent: 'currentColor' };
  }
}

export function KrenuxMark({
  size = 16,
  variant = 'dark',
  className,
}: {
  size?: number;
  variant?: KrenuxMarkVariant;
  className?: string;
}) {
  const rawId = useId();
  const clipId = `krenux-eclipse-${rawId.replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const { primary, accent } = getMarkColors(variant);

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 64 64"
      width={size}
      height={size}
      className={className}
      aria-hidden="true"
      focusable="false"
      style={{ display: 'inline-block', flexShrink: 0 }}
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
