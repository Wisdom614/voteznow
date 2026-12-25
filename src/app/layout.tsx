import type { Metadata } from 'next';
import './globals.css';
import '@/features/event-templates/event-templates.css';

export const metadata: Metadata = {
  title: 'VotezNow — Competition Voting in Cameroon',
  description:
    'Online competition voting with custom event branding, live leaderboards, and MTN MoMo & Orange Money.',
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
