import { App, cert, getApp, getApps, initializeApp } from 'firebase-admin/app';
import { Auth, getAuth } from 'firebase-admin/auth';
import { Firestore, getFirestore } from 'firebase-admin/firestore';
function adminConfig() { const projectId = process.env.FIREBASE_ADMIN_PROJECT_ID ?? process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID; const clientEmail = process.env.FIREBASE_ADMIN_CLIENT_EMAIL; const privateKey = process.env.FIREBASE_ADMIN_PRIVATE_KEY?.replace(/\\n/g, '\n'); return projectId && clientEmail && privateKey ? { projectId, clientEmail, privateKey } : null; }
let adminApp: App | undefined;
export function getFirebaseAdminApp(): App { if (adminApp) return adminApp; const configuration = adminConfig(); if (!configuration) throw new Error('Firebase Admin is not configured. Set FIREBASE_ADMIN_PROJECT_ID, FIREBASE_ADMIN_CLIENT_EMAIL, and FIREBASE_ADMIN_PRIVATE_KEY.'); adminApp = getApps().length ? getApp() : initializeApp({ credential: cert(configuration) }); return adminApp; }
export function getFirebaseAdminAuth(): Auth { return getAuth(getFirebaseAdminApp()); }
export function getFirebaseAdminFirestore(): Firestore { return getFirestore(getFirebaseAdminApp()); }
