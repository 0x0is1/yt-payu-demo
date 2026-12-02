import { cert, getApps, initializeApp, type App, type ServiceAccount } from 'firebase-admin/app';
import { getAuth, type Auth } from 'firebase-admin/auth';

const PROJECT_ID = process.env.FIREBASE_PROJECT_ID || process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || 'demo-paylink';

export const isFirebaseEmulator =
  !process.env.VERCEL &&
  PROJECT_ID.startsWith('demo-') &&
  Boolean(process.env.FIREBASE_AUTH_EMULATOR_HOST);

function loadServiceAccount(): ServiceAccount {
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT;
  if (!raw) {
    throw new Error('FIREBASE_SERVICE_ACCOUNT env var is not set');
  }
  const parsed = JSON.parse(raw) as Record<string, unknown>;
  for (const key of ['type', 'project_id', 'private_key', 'client_email'] as const) {
    if (!parsed[key] || typeof parsed[key] !== 'string') {
      throw new Error(`FIREBASE_SERVICE_ACCOUNT missing required field: ${key}`);
    }
  }
  return parsed as unknown as ServiceAccount;
}

let cachedApp: App | null = null;

function getAdminApp(): App {
  if (cachedApp) return cachedApp;
  if (getApps().length > 0) {
    cachedApp = getApps()[0]!;
  } else if (isFirebaseEmulator || !process.env.FIREBASE_SERVICE_ACCOUNT) {
    cachedApp = initializeApp({ projectId: PROJECT_ID });
  } else {
    cachedApp = initializeApp({ credential: cert(loadServiceAccount()) });
  }
  return cachedApp;
}

export const adminAuth: Auth = new Proxy({} as Auth, {
  get(_target, prop) {
    const target = getAuth(getAdminApp());
    const value = (target as unknown as Record<string | symbol, unknown>)[prop as string];
    return typeof value === 'function'
      ? (value as (...args: unknown[]) => unknown).bind(target)
      : value;
  },
});

export async function ensureLocalFirebaseAdminSeeded(): Promise<void> {
  if (!isFirebaseEmulator) return;
  const email = (process.env.ADMIN_EMAIL || 'admin@payflow.internal').trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD || 'AdminPassword123!';

  try {
    let userRecord;
    try {
      userRecord = await adminAuth.getUserByEmail(email);
    } catch {
      userRecord = await adminAuth.createUser({
        email,
        password,
        displayName: 'Merchant Administrator',
        emailVerified: true,
      });
    }

    if (userRecord.customClaims?.role !== 'admin') {
      await adminAuth.setCustomUserClaims(userRecord.uid, { role: 'admin' });
    }
  } catch {
    return;
  }
}
