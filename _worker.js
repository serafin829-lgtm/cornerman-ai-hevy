const PRIVACY_HTML = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Privacy Policy — CornerMan AI</title>
  <link rel="stylesheet" href="/styles.css" />
</head>
<body>
  <main class="container main-grid" style="max-width:760px;">
    <section class="card">
      <div class="eyebrow">CORNERMAN AI · PRIVACY &amp; DATA HANDLING</div>
      <h1>Privacy Policy</h1>
      <p class="muted">Effective date: December 22, 2026</p>
      <h2>What data CornerMan AI accesses</h2>
      <p class="muted">When you connect your Hevy account via official Hevy OAuth 2.0, CornerMan AI requests four scopes: <code>read-workout</code>, <code>read-routine</code>, <code>modify-routine</code>, and <code>read-exercise</code>. It reads your last 10 workouts and your exercise templates so it can build valid routines for your account.</p>
      <h2>How your data is stored</h2>
      <p class="muted">CornerMan AI does not operate a server-side database of your workouts, routines, or tokens. Your OAuth access token is stored only in your browser's <code>sessionStorage</code> and is cleared when you click Disconnect or close the tab. The OAuth <code>client_secret</code> is stored only as an encrypted Cloudflare Pages environment secret and is never exposed to the browser.</p>
      <h2>User control &amp; writes</h2>
      <p class="muted">CornerMan AI never writes to your Hevy account without showing a full exercise preview and waiting for your explicit confirmation. We do not sell user data, share it with third parties, or use it to train AI models.</p>
      <p style="margin-top:16px;"><a href="/" class="btn btn-secondary">Back to CornerMan AI</a></p>
    </section>
  </main>
</body>
</html>`;
// CornerMan AI — Cloudflare Pages advanced-mode Worker (0 € free tier)
// Secrets live ONLY in Cloudflare env (HEVY_CLIENT_SECRET as encrypted secret). Never in browser or Git.
const API_BASE = "https://api.hevyapp.com";
const ALLOWED = [/^\/v1\/workouts(\/.*)?$/, /^\/v1\/routines(\/.*)?$/, /^\/v1\/exercise_templates(\/.*)?$/, /^\/v1\/user\/info$/];
const SEC = { "X-Content-Type-Options": "nosniff", "Referrer-Policy": "strict-origin-when-cross-origin", "Cache-Control": "no-store" };
const json = (d, s = 200) => new Response(JSON.stringify(d), { status: s, headers: { "Content-Type": "application/json; charset=utf-8", ...SEC } });
async function hmacOk(raw, sig, secret) {
  if (!sig || !sig.startsWith("sha256=") || !secret) return false;
  const e = new TextEncoder();
  const k = await crypto.subtle.importKey("raw", e.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const b = await crypto.subtle.sign("HMAC", k, e.encode(raw));
  const exp = "sha256=" + [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, "0")).join("");
  if (exp.length !== sig.length) return false;
  let d = 0; for (let i = 0; i < exp.length; i++) d |= exp.charCodeAt(i) ^ sig.charCodeAt(i);
  return d === 0;
}
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const p = url.pathname;
    const configured = Boolean(env.HEVY_CLIENT_ID && env.HEVY_CLIENT_SECRET && env.HEVY_TOKEN_URL);
    if (p === "/api/health") return json({ ok: true, service: "cornerman-ai", oauthConfigured: configured });
    if (p === "/api/oauth/config") return json({
      clientId: env.HEVY_CLIENT_ID || null, authorizeUrl: env.HEVY_AUTH_URL || null,
      redirectUri: env.HEVY_REDIRECT_URI || null, scopes: (env.HEVY_SCOPES || "").split(" ").filter(Boolean),
      secretStoredServerSide: Boolean(env.HEVY_CLIENT_SECRET),
    });
    if ((p === "/api/oauth/exchange" || p === "/api/oauth/token") && request.method === "POST") {
      if (!configured) return json({ error: "OAuth not configured on server" }, 503);
      const body = await request.json().catch(() => null);
      const f = new URLSearchParams();
      f.set("client_id", env.HEVY_CLIENT_ID); f.set("client_secret", env.HEVY_CLIENT_SECRET);
      if (body && body.grant_type === "authorization_code" && typeof body.code === "string" && body.code) {
        f.set("grant_type", "authorization_code"); f.set("code", body.code); f.set("redirect_uri", env.HEVY_REDIRECT_URI);
      } else if (body && body.grant_type === "refresh_token" && typeof body.refresh_token === "string" && body.refresh_token) {
        f.set("grant_type", "refresh_token"); f.set("refresh_token", body.refresh_token);
      } else return json({ error: "Invalid OAuth grant payload" }, 400);
      const r = await fetch(env.HEVY_TOKEN_URL, { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded", Accept: "application/json" }, body: f.toString() });
      const d = await r.json().catch(() => ({ error: "Invalid upstream response" }));
      return json(d, r.status);
    }
    if (p.startsWith("/api/hevy/")) {
      const auth = request.headers.get("Authorization") || "";
      if (!auth.startsWith("Bearer ")) return json({ error: "Missing Bearer token" }, 401);
      const hp = p.slice("/api/hevy".length);
      if (!ALLOWED.some(rx => rx.test(hp))) return json({ error: "Endpoint not allowed" }, 403);
      if (!["GET", "POST", "PUT"].includes(request.method)) return json({ error: "Method not allowed" }, 405);
      const up = await fetch(API_BASE + hp + url.search, { method: request.method, headers: { Authorization: auth, "Content-Type": "application/json", Accept: "application/json" }, body: request.method === "GET" ? undefined : await request.text() });
      return new Response(await up.text(), { status: up.status, headers: { "Content-Type": "application/json; charset=utf-8", ...SEC } });
    }
    if (p === "/api/webhook" && request.method === "POST") {
      const raw = await request.text();
      if (!(await hmacOk(raw, request.headers.get("Hevy-Signature") || "", env.HEVY_CLIENT_SECRET))) return json({ error: "Invalid signature" }, 401);
      return json({ received: true });
    }
    if (p.startsWith("/api/")) return json({ error: "Not found" }, 404);
    if (p === "/privacy" || p === "/privacy/") return new Response(PRIVACY_HTML, { status: 200, headers: { "Content-Type": "text/html; charset=utf-8", ...SEC } });
    if (p === "/oauth/callback" || p === "/oauth/callback/") {
      const r = await env.ASSETS.fetch(new Request(new URL("/", url), request));
      return new Response(r.body, { status: 200, headers: r.headers });
    }
    return env.ASSETS.fetch(request);
  },
};
