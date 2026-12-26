import {
  Barlow_Condensed,
  Bodoni_Moda,
  Cinzel,
  Cormorant_Garamond,
  DM_Sans,
  JetBrains_Mono,
  Playfair_Display,
  Space_Grotesk,
  Space_Mono,
  Syne,
} from 'next/font/google';

// Core variable fonts preloaded on every route
const dmSans = DM_Sans({
  subsets: ['latin'],
  display: 'swap',
  preload: true,
  variable: '--font-dm-sans',
});

const playfairDisplay = Playfair_Display({
  subsets: ['latin'],
  style: ['normal', 'italic'],
  display: 'swap',
  preload: true,
  variable: '--font-playfair',
});

// Theme display & mono fonts — self-hosted by Next.js, fetched only when used
const cormorantGaramond = Cormorant_Garamond({
  subsets: ['latin'],
  style: ['normal', 'italic'],
  display: 'swap',
  preload: false,
  variable: '--font-cormorant',
});

const syne = Syne({
  subsets: ['latin'],
  display: 'swap',
  preload: false,
  variable: '--font-syne',
});

const barlowCondensed = Barlow_Condensed({
  subsets: ['latin'],
  weight: ['700', '800'],
  style: ['normal', 'italic'],
  display: 'swap',
  preload: false,
  variable: '--font-barlow',
});

const spaceGrotesk = Space_Grotesk({
  subsets: ['latin'],
  display: 'swap',
  preload: false,
  variable: '--font-space-grotesk',
});

const bodoniModa = Bodoni_Moda({
  subsets: ['latin'],
  style: ['normal', 'italic'],
  display: 'swap',
  preload: false,
  variable: '--font-bodoni',
});

const cinzel = Cinzel({
  subsets: ['latin'],
  display: 'swap',
  preload: false,
  variable: '--font-cinzel',
});

const spaceMono = Space_Mono({
  subsets: ['latin'],
  weight: ['400', '700'],
  display: 'swap',
  preload: false,
  variable: '--font-space-mono',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  display: 'swap',
  preload: false,
  variable: '--font-jetbrains-mono',
});

export const fontVariablesClass = [
  dmSans.variable,
  playfairDisplay.variable,
  cormorantGaramond.variable,
  syne.variable,
  barlowCondensed.variable,
  spaceGrotesk.variable,
  bodoniModa.variable,
  cinzel.variable,
  spaceMono.variable,
  jetbrainsMono.variable,
].join(' ');
