import { getApp, getApps, initializeApp } from "firebase/app";
import {
  getAI,
  getGenerativeModel,
  GoogleAIBackend,
  Schema,
} from "firebase/ai";
import {
  initializeAppCheck,
  ReCaptchaEnterpriseProvider,
} from "firebase/app-check";

export const MODEL_NAME = "gemini-4-hydrogen";
export const AI_REQUEST_TIMEOUT_MS = 15000;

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
const appCheckDebugToken = import.meta.env.VITE_APPCHECK_DEBUG_TOKEN;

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

  // Local development only: use one fixed debug token so it can be registered once.
  // Must run before initializeAppCheck.
  if (import.meta.env.DEV && appCheckDebugToken && typeof self !== "undefined") {
    self.FIREBASE_APPCHECK_DEBUG_TOKEN = appCheckDebugToken;
  }

  initializeAppCheck(app, {
    provider: new ReCaptchaEnterpriseProvider(appCheckSiteKey),
    isTokenAutoRefreshEnabled: true,
  });

  ai = getAI(app, { backend: new GoogleAIBackend() });
  giftModel = getGenerativeModel(ai, { model: MODEL_NAME });
}

const recommendationSchema = Schema.object({
  description: "Four gift decisions for one recipient.",
  properties: {
    practicalElf: Schema.object({
      properties: {
        productId: Schema.string(),
        reasoning: Schema.string(),
      },
    }),
    sentimentalElf: Schema.object({
      properties: {
        productId: Schema.string(),
        reasoning: Schema.string(),
      },
    }),
    choosyElf: Schema.object({
      properties: {
        productId: Schema.string(),
        reasoning: Schema.string(),
        funnyNote: Schema.string(),
      },
    }),
    santa: Schema.object({
      properties: {
        productId: Schema.string(),
        finalDecision: Schema.string(),
      },
    }),
  },
});

const errorMessages = {
  noEligible: "No gifts fit this budget. Try raising it a little.",
  appCheck:
    "We couldn't verify this request securely. Please refresh and try again.",
  permission:
    "The gift service is currently unavailable. Please try again later.",
  model:
    "Our gift recommendation service is temporarily unavailable.",
  quota: "Santa is very busy right now. Please wait a minute and try again.",
  timeout: "The request took too long. Please try again.",
  network:
    "Please check your internet connection and try again.",
  invalid: "The gift response was invalid. Please try again.",
  unknown: "Something unexpected happened. Please try again.",
};

function cleanText(value) {
  if (typeof value !== "string") return null;
  const text = value.trim();
  if (!text) return null;
  return text.slice(0, 600);
}

function validateDecision(decision, requiredFields) {
  if (!decision || typeof decision !== "object") return null;
  if (typeof decision.productId !== "string") return null;

  const output = { productId: decision.productId.trim() };
  for (const field of requiredFields) {
    const text = cleanText(decision[field]);
    if (!text) return null;
    output[field] = text;
  }

  return output;
}

function validateResponse(payload, eligibleIds) {
  if (!payload || typeof payload !== "object") return null;

  const practicalElf = validateDecision(payload.practicalElf, ["reasoning"]);
  const sentimentalElf = validateDecision(payload.sentimentalElf, [
    "reasoning",
  ]);
  const choosyElf = validateDecision(payload.choosyElf, [
    "reasoning",
    "funnyNote",
  ]);
  const santa = validateDecision(payload.santa, ["finalDecision"]);

  const decisions = [practicalElf, sentimentalElf, choosyElf, santa];
  if (decisions.some((decision) => !decision)) return null;
  if (
    decisions.some((decision) => !eligibleIds.has(decision.productId))
  ) {
    return null;
  }

  return {
    practicalElf,
    sentimentalElf,
    choosyElf,
    santa,
  };
}

function mapError(error) {
  const code = String(error?.code || "").toLowerCase();
  const status = String(error?.status || error?.statusCode || "").toLowerCase();
  const message = String(error?.message || "").toLowerCase();

  console.error("Firebase AI request failed", {
    name: error?.name,
    code: error?.code,
    status: error?.status ?? error?.statusCode,
    message: error?.message,
  });

  if (
    code.includes("app-check") ||
    code.includes("appcheck") ||
    message.includes("app check") ||
    message.includes("appcheck") ||
    message.includes("attestation") ||
    message.includes("recaptcha") ||
    message.includes("token missing") ||
    message.includes("token rejected") ||
    message.includes("token is invalid")
  ) {
    return { ok: false, kind: "appCheck", message: errorMessages.appCheck };
  }

  if (
    status === "429" ||
    code.includes("resource-exhausted") ||
    code.includes("quota") ||
    message.includes("429") ||
    message.includes("quota") ||
    message.includes("too many requests")
  ) {
    return { ok: false, kind: "quota", message: errorMessages.quota };
  }

  if (
    code.includes("permission-denied") ||
    code.includes("permission_denied") ||
    code.includes("failed-precondition") ||
    code.includes("api-not-enabled") ||
    code.includes("api_not_enabled") ||
    status === "403" ||
    message.includes("permission denied") ||
    message.includes("api has not been used") ||
    message.includes("api is not enabled") ||
    message.includes("not enabled")
  ) {
    return {
      ok: false,
      kind: "permission",
      message: errorMessages.permission,
    };
  }

  if (
    code.includes("not-found") ||
    code.includes("model-not-found") ||
    code.includes("invalid-model") ||
    code === "404" ||
    status === "404" ||
    message.includes("model not found") ||
    message.includes("model does not exist") ||
    message.includes("unsupported model") ||
    message.includes("not supported")
  ) {
    return { ok: false, kind: "model", message: errorMessages.model };
  }

  if (
    error?.name === "AbortError" ||
    code.includes("deadline-exceeded") ||
    code.includes("timeout") ||
    message.includes("timed out") ||
    message.includes("timeout")
  ) {
    return { ok: false, kind: "timeout", message: errorMessages.timeout };
  }

  if (
    code.includes("network") ||
    code.includes("fetch") ||
    code.includes("offline") ||
    message.includes("network") ||
    message.includes("fetch") ||
    message.includes("offline") ||
    message.includes("failed to fetch")
  ) {
    return { ok: false, kind: "network", message: errorMessages.network };
  }

  return { ok: false, kind: "unknown", message: errorMessages.unknown };
}

function buildPrompt(recipient, eligibleProducts) {
  const safeProducts = eligibleProducts.map(
    ({ id, name, category, description, priceUSD }) => ({
      id,
      name,
      category,
      description,
      priceUSD,
    }),
  );

  return [
    "You are helping choose gifts from a fixed catalogue.",
    "Choose only from the given product IDs.",
    "Never invent products or prices.",
    "Return JSON that matches the response schema.",
    "The practical elf chooses a useful, affordable gift.",
    "The sentimental elf chooses a gift tied to interests and feelings.",
    "The choosy elf chooses a fun, unexpected gift and adds a humorous note.",
    "Santa chooses the best overall gift from the elves' choices or another eligible product.",
    "Recipient and eligible products:",
    JSON.stringify({ recipient, eligibleProducts: safeProducts }),
  ].join("\n");
}

export async function generateGiftRecommendations(
  recipient,
  eligibleProducts,
) {
  if (!firebaseReady) {
    return { ok: false, kind: "setup", message: firebaseSetupMessage };
  }

  if (!eligibleProducts.length) {
    return {
      ok: false,
      kind: "noEligible",
      message: errorMessages.noEligible,
    };
  }

  const controller = new AbortController();
  const timer = setTimeout(
    () => controller.abort(),
    AI_REQUEST_TIMEOUT_MS,
  );

  try {
    const result = await giftModel.generateContent(
      {
        contents: [
          {
            role: "user",
            parts: [{ text: buildPrompt(recipient, eligibleProducts) }],
          },
        ],
        generationConfig: {
          responseMimeType: "application/json",
          responseSchema: recommendationSchema,
        },
      },
      { signal: controller.signal },
    );

    const responseText = result?.response?.text();
    if (typeof responseText !== "string") {
      return { ok: false, kind: "invalid", message: errorMessages.invalid };
    }

    let payload;
    try {
      payload = JSON.parse(responseText);
    } catch {
      return { ok: false, kind: "invalid", message: errorMessages.invalid };
    }

    const eligibleIds = new Set(
      eligibleProducts.map((product) => product.id),
    );
    const recommendations = validateResponse(payload, eligibleIds);

    if (!recommendations) {
      return { ok: false, kind: "invalid", message: errorMessages.invalid };
    }

    return { ok: true, recommendations };
  } catch (error) {
    return mapError(error);
  } finally {
    clearTimeout(timer);
  }
}

export { app, ai, giftModel };