import { cert, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { FieldValue, getFirestore } from 'firebase-admin/firestore';

const VALID_ROLES = new Set(['voter', 'contestant', 'organizer', 'super_admin']);

const [, , email, role] = process.argv;

if (!email || !role || !VALID_ROLES.has(role)) {
  console.error('Usage: node --env-file=.env.local scripts/set-role.mjs <email> <voter|contestant|organizer|super_admin>');
  process.exit(1);
}

const projectId = process.env.FIREBASE_ADMIN_PROJECT_ID || process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
const clientEmail = process.env.FIREBASE_ADMIN_CLIENT_EMAIL;
const privateKey = process.env.FIREBASE_ADMIN_PRIVATE_KEY?.replace(/\\n/g, '\n');

if (!projectId || !clientEmail || !privateKey) {
  console.error('Missing Firebase Admin environment variables in .env.local');
  process.exit(1);
}

const app = getApps().length
  ? getApps()[0]
  : initializeApp({ credential: cert({ projectId, clientEmail, privateKey }) });

const auth = getAuth(app);
const db = getFirestore(app);

const user = await auth.getUserByEmail(email);
const claims = user.customClaims ?? {};
await auth.setCustomUserClaims(user.uid, { ...claims, role });

const userRef = db.collection('users').doc(user.uid);
const snap = await userRef.get();

if (!snap.exists) {
  await userRef.set({
    uid: user.uid,
    email: user.email ?? email,
    displayName: user.displayName ?? null,
    role,
    createdAt: FieldValue.serverTimestamp(),
    updatedAt: FieldValue.serverTimestamp(),
  });
} else {
  await userRef.update({
    role,
    updatedAt: FieldValue.serverTimestamp(),
  });
}

await db.collection('auditLogs').add({
  action: 'user.role.bootstrapped',
  actorUid: 'cli-script',
  targetType: 'user',
  targetId: user.uid,
  details: { email: user.email ?? email, nextRole: role },
  createdAt: FieldValue.serverTimestamp(),
});

console.log(`Updated ${email} (${user.uid}) to role "${role}". Sign out and sign back in to refresh your session.`);
