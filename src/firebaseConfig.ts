// Firebase web app config. These values are public identifiers (not secrets):
// access is protected by Firestore security rules + Google sign-in (see firestore.rules).
// They can be overridden with VITE_FIREBASE_* environment variables at build time.
const env = (import.meta as any).env || {};

export const FIREBASE_WEB_CONFIG = {
  apiKey: env.VITE_FIREBASE_API_KEY || '',
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN || '',
  projectId: env.VITE_FIREBASE_PROJECT_ID || '',
  appId: env.VITE_FIREBASE_APP_ID || '',
};

export function isFirebaseConfigured(): boolean {
  return Boolean(FIREBASE_WEB_CONFIG.apiKey && FIREBASE_WEB_CONFIG.projectId);
}
