import { getApp, getApps, initializeApp } from "firebase/app";
import {
  getAI,
  getGenerativeModel,
  GoogleAIBackend,
} from "firebase/ai";
import {
  initializeAppCheck,
  ReCaptchaV3Provider,
} from "firebase/app-check";

export const MODEL_NAME = "gemini-4-hydrogen";

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID,
};

const appCheckSiteKey = import.meta.env.VITE_FIREBASE_APPCHECK_SITE_KEY;
const missingConfig = [
  ...Object.entries(firebaseConfig)
    .filter(([, value]) => !value)
    .map(([key]) => key),
  ...(appCheckSiteKey ? [] : ["appCheckSiteKey"]),
];

export const firebaseSetupMessage =
  "Firebase setup is incomplete. Add the VITE_FIREBASE_* values and VITE_FIREBASE_APPCHECK_SITE_KEY to .env.local, then restart the dev server.";

export const firebaseReady = missingConfig.length === 0;

let app = null;
let ai = null;
let giftModel = null;

if (firebaseReady) {
  app = getApps().length ? getApp() : initializeApp(firebaseConfig);

  if (import.meta.env.DEV && typeof self !== "undefined") {
    self.FIREBASE_APPCHECK_DEBUG_TOKEN = true;
  }

  initializeAppCheck(app, {
    provider: new ReCaptchaV3Provider(appCheckSiteKey),
    isTokenAutoRefreshEnabled: true,
  });

  ai = getAI(app, { backend: new GoogleAIBackend() });
  giftModel = getGenerativeModel(ai, { model: MODEL_NAME });
}

export { app, ai, giftModel };
