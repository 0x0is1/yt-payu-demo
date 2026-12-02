import { getApps, initializeApp } from 'firebase/app';
import { connectAuthEmulator, getAuth } from 'firebase/auth';

const apiKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY || 'demo-key';
const authDomain = process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN || 'demo-paylink.firebaseapp.com';
const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || 'demo-paylink';

const firebaseConfig = { apiKey, authDomain, projectId };

const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];

const useEmulator =
  typeof window !== 'undefined' &&
  process.env.NEXT_PUBLIC_USE_EMULATOR === '1' &&
  projectId.startsWith('demo-');

const globalState = globalThis as unknown as { __paylinkAuthEmulatorWired?: boolean };

export const auth = getAuth(app);

if (useEmulator && !globalState.__paylinkAuthEmulatorWired) {
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
  globalState.__paylinkAuthEmulatorWired = true;
}
