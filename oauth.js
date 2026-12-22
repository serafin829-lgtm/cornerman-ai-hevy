/**
 * CornerMan AI — Real Hevy OAuth 2.0 Client Layer (Zero Secrets in Browser)
 * Follows https://developers.hevy.com/authentication
 */

export const HEVY_OAUTH_CONFIG = {
  authorizeEndpoint: "https://hevy.com/oauth/authorize",
  scopes: ["read-workout", "read-routine", "modify-routine", "read-exercise"],
  // Public OAuth client id (registered at developers.hevy.com). Secret lives only in Cloudflare.
  clientId: "f24c64877fb7c577958ddb84ac4aa09f",
  redirectUri: "https://cornerman-ai.pages.dev/oauth/callback",
  workerBaseUrl: "", // same-origin Cloudflare Pages backend (/api/*)
};

const STORAGE_KEYS = {
  state: "cornerman_oauth_state",
  session: "cornerman_hevy_session",
  config: "cornerman_oauth_config",
};

export function loadOAuthConfig() {
  try {
    return { ...HEVY_OAUTH_CONFIG };
  } catch {
    return { ...HEVY_OAUTH_CONFIG };
  }
}

export function saveOAuthConfig({ clientId, workerBaseUrl, redirectUri }) {
  const next = {
    clientId: (clientId || "").trim(),
    workerBaseUrl: (workerBaseUrl || "").trim().replace(/\/$/, ""),
    redirectUri: (redirectUri || HEVY_OAUTH_CONFIG.redirectUri).trim(),
  };
  sessionStorage.setItem(STORAGE_KEYS.config, JSON.stringify(next));
  return { ...HEVY_OAUTH_CONFIG, ...next };
}

function generateState() {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, b => b.toString(16).padStart(2, "0")).join("");
}

export function buildAuthorizeUrl(config = loadOAuthConfig()) {
  if (!config.clientId) {
    throw new Error("Missing Hevy OAuth Client ID. Register your app at developers.hevy.com first.");
  }
  const state = generateState();
  sessionStorage.setItem(STORAGE_KEYS.state, state);
  const url = new URL(config.authorizeEndpoint);
  url.searchParams.set("client_id", config.clientId);
  url.searchParams.set("redirect_uri", config.redirectUri);
  url.searchParams.set("response_type", "code");
  url.searchParams.set("scope", config.scopes.join(" "));
  url.searchParams.set("state", state);
  return url.toString();
}

export function getStoredSession() {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEYS.session);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function clearSession() {
  sessionStorage.removeItem(STORAGE_KEYS.session);
}

/**
 * Handles ?code=...&state=... redirect from Hevy OAuth.
 * Exchanges code via Cloudflare Worker so client_secret never touches the browser.
 */
export async function handleOAuthCallback(config = loadOAuthConfig()) {
  const params = new URLSearchParams(window.location.search);
  const error = params.get("error");
  if (error) {
    return { status: "error", message: "Hevy authorization declined: " + error };
  }
  const code = params.get("code");
  const returnedState = params.get("state");
  if (!code) return { status: "idle" };

  const expectedState = sessionStorage.getItem(STORAGE_KEYS.state);
  sessionStorage.removeItem(STORAGE_KEYS.state);
  if (!expectedState || returnedState !== expectedState) {
    return { status: "error", message: "Invalid OAuth CSRF state. Please retry connection." };
  }
  const res = await fetch(config.workerBaseUrl + "/api/oauth/exchange", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ grant_type: "authorization_code", code, state: returnedState }),
  });
  const data = await res.json();
  if (!res.ok || !data.access_token) {
    return { status: "error", message: data.error || "Token exchange failed (" + res.status + ")" };
  }

  const session = {
    access_token: data.access_token,
    refresh_token: data.refresh_token,
    expires_at: Date.now() + (Number(data.expires_in || 3600) * 1000),
    user_id: data.user_id,
    username: data.username,
    profile_pic: data.profile_pic || null,
  };
  sessionStorage.setItem(STORAGE_KEYS.session, JSON.stringify(session));
  window.history.replaceState({}, document.title, "/");
  return { status: "connected", session };
}

export async function fetchLiveWorkouts(session = getStoredSession(), config = loadOAuthConfig()) {
  if (!session?.access_token) {
    throw new Error("Live Hevy OAuth session not active.");
  }
  const res = await fetch(config.workerBaseUrl + "/api/hevy/v1/workouts?page=1&pageSize=10", {
    headers: { Authorization: "Bearer " + session.access_token },
  });
  if (!res.ok) throw new Error("Hevy API /v1/workouts returned HTTP " + res.status);
  const data = await res.json();
  return data.workouts || [];
}

/**
 * Paginates GET /v1/exercise_templates (max pageSize=100 per Hevy OpenAPI 3.0.0)
 * so every routine exercise uses a real exercise_template_id from the connected account.
 */
export async function fetchLiveExerciseTemplates(session = getStoredSession(), config = loadOAuthConfig()) {
  if (!session?.access_token) {
    throw new Error("Live Hevy OAuth session not active.");
  }
  const all = [];
  let page = 1;
  let pageCount = 1;
  const MAX_PAGES = 25;

  while (page <= pageCount && page <= MAX_PAGES) {
    const res = await fetch(
      config.workerBaseUrl + "/api/hevy/v1/exercise_templates?page=" + page + "&pageSize=100",
      { headers: { Authorization: "Bearer " + session.access_token } }
    );
    if (!res.ok) throw new Error("Hevy API /v1/exercise_templates returned HTTP " + res.status);
    const data = await res.json();
    if (Array.isArray(data.exercise_templates)) {
      all.push(...data.exercise_templates);
    }
    pageCount = Number(data.page_count || 1);
    page += 1;
  }

  return all;
}

export async function pushRoutineToHevy(routinePayload, session = getStoredSession(), config = loadOAuthConfig()) {
  if (!session?.access_token) {
    throw new Error("Connect your Hevy OAuth account first to push routines live.");
  }
  const res = await fetch(config.workerBaseUrl + "/api/hevy/v1/routines", {
    method: "POST",
    headers: {
      Authorization: "Bearer " + session.access_token,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(routinePayload),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.message || data.error || "Hevy API /v1/routines returned HTTP " + res.status);
  }
  return data;
}
