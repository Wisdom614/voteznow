'use client';

import { useRouter } from 'next/navigation';
import { signOut } from 'firebase/auth';
import { LogOut } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { getFirebaseClientAuth } from '@/lib/firebase/client';
import { clearClientSessionCache } from '@/lib/auth/client-session';

export async function performSignOut(): Promise<void> {
  try {
    await signOut(getFirebaseClientAuth());
  } catch {
    // Client auth may not be initialized or signed in; always clear server session cookie.
  }

  await fetch('/api/auth/session', { method: 'DELETE' });
  clearClientSessionCache();
}

export function SignOutButton({
  className,
  label,
  showIcon = true,
  onDone,
}: {
  className?: string;
  label?: string;
  showIcon?: boolean;
  onDone?: () => void;
}) {
  const tCommon = useTranslations('common');
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  const handleClick = async () => {
    setBusy(true);
    try {
      await performSignOut();
      onDone?.();
      router.push('/sign-in');
      router.refresh();
    } finally {
      setBusy(false);
    }
  };

  return (
    <button className={className} type="button" onClick={handleClick} disabled={busy}>
      {showIcon && <LogOut size={15} />}
      <span>{busy ? tCommon('signingOut') : label ?? tCommon('signOut')}</span>
    </button>
  );
}
