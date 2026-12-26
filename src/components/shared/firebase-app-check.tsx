'use client';

import { useEffect } from 'react';
import { initFirebaseAppCheck } from '@/lib/firebase/client';

/**
 * Mounts Firebase App Check client-side once per browser session when configured.
 */
export function FirebaseAppCheckBootstrap() {
  useEffect(() => {
    initFirebaseAppCheck();
  }, []);

  return null;
}
