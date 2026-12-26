import { FirebaseApp, getApp, getApps, initializeApp } from 'firebase/app';
import {
  initializeAppCheck,
  ReCaptchaEnterpriseProvider,
  ReCaptchaV3Provider,
  type AppCheck,
} from 'firebase/app-check';
import { Auth, getAuth } from 'firebase/auth';
import { Analytics, getAnalytics, isSupported } from 'firebase/analytics';
import { Firestore, getFirestore } from 'firebase/firestore';

function readFirebaseConfig() {
  // Static property reads are required so Next.js inlines NEXT_PUBLIC_* vars in client bundles.
  const apiKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY;
  const authDomain = process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN;
  const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
  const storageBucket = process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET;
  const messagingSenderId = process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID;
  const appId = process.env.NEXT_PUBLIC_FIREBASE_APP_ID;
  const measurementId = process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID;

  const missing: string[] = [];
  if (!apiKey) missing.push('NEXT_PUBLIC_FIREBASE_API_KEY');
  if (!authDomain) missing.push('NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN');
  if (!projectId) missing.push('NEXT_PUBLIC_FIREBASE_PROJECT_ID');
  if (!storageBucket) missing.push('NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET');
  if (!messagingSenderId) missing.push('NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID');
  if (!appId) missing.push('NEXT_PUBLIC_FIREBASE_APP_ID');

  if (missing.length > 0) {
    throw new Error(`Firebase client configuration is missing: ${missing.join(', ')}`);
  }

  return {
    apiKey,
    authDomain,
    projectId,
    storageBucket,
    messagingSenderId,
    appId,
    measurementId,
  };
}

let cachedApp: FirebaseApp | undefined;
let cachedAppCheck: AppCheck | null | undefined;

export function getFirebaseClientApp(): FirebaseApp {
  if (cachedApp) return cachedApp;
  cachedApp = getApps().length ? getApp() : initializeApp(readFirebaseConfig());
  return cachedApp;
}

/**
 * Initializes Firebase App Check when NEXT_PUBLIC_FIREBASE_APP_CHECK_SITE_KEY is configured.
 * Safe no-op until enabled so local dev and unconfigured deployments keep working smoothly.
 */
export function initFirebaseAppCheck(): AppCheck | null {
  if (typeof window === 'undefined') return null;
  if (cachedAppCheck !== undefined) return cachedAppCheck;

  const siteKey = process.env.NEXT_PUBLIC_FIREBASE_APP_CHECK_SITE_KEY?.trim();
  if (!siteKey) {
    cachedAppCheck = null;
    return null;
  }

  const providerKind = process.env.NEXT_PUBLIC_FIREBASE_APP_CHECK_PROVIDER?.trim().toLowerCase();
  const debugToken = process.env.NEXT_PUBLIC_FIREBASE_APP_CHECK_DEBUG_TOKEN?.trim();

  if (process.env.NODE_ENV !== 'production' && debugToken) {
    (globalThis as { FIREBASE_APPCHECK_DEBUG_TOKEN?: string | boolean }).FIREBASE_APPCHECK_DEBUG_TOKEN =
      debugToken === 'true' ? true : debugToken;
  }

  try {
    const provider =
      providerKind === 'v3'
        ? new ReCaptchaV3Provider(siteKey)
        : new ReCaptchaEnterpriseProvider(siteKey);
    cachedAppCheck = initializeAppCheck(getFirebaseClientApp(), {
      provider,
      isTokenAutoRefreshEnabled: true,
    });
    return cachedAppCheck;
  } catch (error) {
    console.warn('Firebase App Check init skipped:', error);
    cachedAppCheck = null;
    return null;
  }
}

export function getFirebaseClientAuth(): Auth {
  return getAuth(getFirebaseClientApp());
}

export function getFirebaseClientFirestore(): Firestore {
  return getFirestore(getFirebaseClientApp());
}

export async function getFirebaseAnalytics(): Promise<Analytics | null> {
  if (typeof window === 'undefined' || !(await isSupported())) return null;
  return getAnalytics(getFirebaseClientApp());
}
