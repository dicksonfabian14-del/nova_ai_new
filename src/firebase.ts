import { initializeApp, getApps, type FirebaseApp } from 'firebase/app';
import {
  getAuth,
  getAdditionalUserInfo,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  onAuthStateChanged,
  type User,
  type UserCredential,
} from 'firebase/auth';
import { initializeFirestore, persistentLocalCache, persistentMultipleTabManager, type Firestore } from 'firebase/firestore';
import configJson from '../firebase-applet-config.json';

export interface FirebaseConfigType {
  apiKey: string;
  authDomain: string;
  projectId: string;
  storageBucket: string;
  messagingSenderId: string;
  appId: string;
  firestoreDatabaseId?: string;
}

// Prefer Vercel/Vite environment variables, while retaining the checked-in
// config as a fallback for local development and existing deployments.
const env = import.meta.env;
const fallbackConfig = configJson as Partial<FirebaseConfigType>;

const firebaseConfig: FirebaseConfigType = {
  apiKey: env.VITE_FIREBASE_API_KEY || fallbackConfig.apiKey || '',
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN || fallbackConfig.authDomain || '',
  projectId: env.VITE_FIREBASE_PROJECT_ID || fallbackConfig.projectId || '',
  storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET || fallbackConfig.storageBucket || '',
  messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID || fallbackConfig.messagingSenderId || '',
  appId: env.VITE_FIREBASE_APP_ID || fallbackConfig.appId || '',
  firestoreDatabaseId: env.VITE_FIREBASE_FIRESTORE_DATABASE_ID || fallbackConfig.firestoreDatabaseId,
};

let app: FirebaseApp;
if (!getApps().length) {
  app = initializeApp(firebaseConfig);
} else {
  app = getApps()[0];
}

export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.addScope('email');
googleProvider.addScope('profile');
googleProvider.setCustomParameters({ prompt: 'select_account' });

export const db: Firestore = initializeFirestore(app, {
  localCache: persistentLocalCache({
    tabManager: persistentMultipleTabManager(),
  }),
}, firebaseConfig.firestoreDatabaseId);

function decodeJwtPayload(token: string): Record<string, unknown> | null {
  try {
    const parts = token.split('.');
    if (parts.length < 2) return null;
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4);
    const json = atob(padded);
    return JSON.parse(json) as Record<string, unknown>;
  } catch {
    return null;
  }
}

export function resolveFirebaseUserEmail(user: User | null, result?: UserCredential): string | null {
  if (user?.email && user.email.trim()) {
    return user.email.trim();
  }
  const providerEmail = user?.providerData?.find(
    (p) => typeof p?.email === 'string' && p.email.trim().length > 0
  )?.email;
  if (providerEmail) {
    return providerEmail.trim();
  }
  if (result) {
    const profile = getAdditionalUserInfo(result)?.profile as Record<string, unknown> | undefined;
    const profileEmail = typeof profile?.email === 'string' ? profile.email.trim() : '';
    if (profileEmail) return profileEmail;

    const cred = GoogleAuthProvider.credentialFromResult(result);
    if (cred?.idToken) {
      const claims = decodeJwtPayload(cred.idToken);
      const claimEmail = typeof claims?.email === 'string' ? claims.email.trim() : '';
      if (claimEmail) return claimEmail;
    }
  }
  return null;
}

export interface GoogleSignInResult {
  user: User;
  email: string | null;
  displayName: string;
}

export async function signInWithGoogle(): Promise<GoogleSignInResult> {
  const result = await signInWithPopup(auth, googleProvider);
  const email = resolveFirebaseUserEmail(result.user, result);
  const profile = getAdditionalUserInfo(result)?.profile as Record<string, unknown> | undefined;
  const profileName = typeof profile?.name === 'string' ? profile.name.trim() : '';
  const providerName = result.user.providerData?.find((p) => p?.displayName)?.displayName?.trim() || '';
  const displayName =
    result.user.displayName?.trim() ||
    profileName ||
    providerName ||
    email?.split('@')[0] ||
    'Google User';
  return { user: result.user, email, displayName };
}

export async function signOutUser(): Promise<void> {
  await signOut(auth);
}

export { onAuthStateChanged };
export type { User };
