import { FIGHTER_PROFILES } from "./demo-data.js";
import { analyzeFighterData, generatePeriodizedRoutine } from "./engine.js";
import {
  loadOAuthConfig,
  saveOAuthConfig,
  buildAuthorizeUrl,
  getStoredSession,
  handleOAuthCallback,
  fetchLiveWorkouts,
  pushRoutineToHevy,
} from "./oauth.js";

const I18N = {
  en: {
    brandSub: "Boxing & Strength Coach · Hevy API",
    connectHevy: "Connect Hevy OAuth",
    eyebrow: "HEVY LABS · BEST NICHE SOLUTION",
    heroTitle: "Train like a fighter. Protect your guard, shoulders & CNS.",
    heroDesc: "Strength apps count tonnage. Boxers need snap, scapular durability, and zero sparring interference. CornerMan AI reads your Hevy workouts, exposes hidden combat imbalances, and builds periodized Hevy routines—with full transparency and user approval before every write.",
    selectDemo: "Instant Interactive Demo Profile",
    combatContextTitle: "Combat Load Context (Last 7 Days)",
    combatContextSub: "Adjust boxing workload to see real-time CNS readiness, shoulder stress & routine adaptation.",
    sparringRounds: "Sparring Rounds (7d)",
    heavyBag: "Heavy Bag / Mitts (7d)",
    nextSparring: "Next Live Sparring",
    daysToFight: "Days to Fight / Peak",
    cnsReadiness: "Neuromuscular Readiness",
    guardBalance: "Push : Pull Guard Ratio",
    shoulderLoad: "Anterior Shoulder & Rotator Load",
    corePosterior: "Rotational Core & Posterior Chain",
    coachReasoning: "CornerMan Reasoning & Decisions",
    coachReasoningSub: "Transparent combat S&C diagnostics derived directly from Hevy sets, RPE & boxing load.",
    honestTitle: "What Hevy data cannot see (you stay in control):",
    honestDesc: "API logs do not measure sleep debt, weight-cut dehydration, or head impact from sparring. Always override intensity downward if you feel dizzy, under-recovered, or joint-sharp pain.",
    recentWorkouts: "Synced Hevy Workouts (7d)",
    routineBuilder: "Periodized Fight-Camp Routine Builder",
    routineBuilderSub: "Auto-adapts to your fatigue & guard imbalances. Exports strict Hevy API v1 POST /v1/routines JSON.",
    campPhase: "Training Phase",
    phaseAuto: "Auto-Recommended by CornerMan",
    phaseBase: "Off-Camp Base Strength & Torque",
    phaseCamp: "Fight Camp Power & Guard Armor",
    phaseSpar: "Sparring-Safe Neural Primer",
    phaseTaper: "Fight Week Speed Taper",
    equipment: "Equipment Access",
    eqFull: "Full Strength Gym",
    eqBoxing: "Boxing Club (DBs + Med Ball + Bands)",
    eqHome: "Home / Travel (Bands + Bodyweight)",
    pushToHevy: "Preview & Push to Hevy",
    copyJson: "Copy Hevy API JSON",
    downloadJson: "Download JSON",
    inspectPayload: "Inspect live POST /v1/routines payload (OpenAPI 3.0.0)",
    oauthTitle: "Connect Hevy Account (OAuth 2.0)",
    oauthDesc: "Uses official Hevy OAuth 2.0 (hevy.com/oauth/authorize). Your client_secret stays strictly on the Cloudflare Worker backend—never in this browser.",
    oauthScopes: "Requested Minimum Scopes",
    oauthStart: "Authorize with Hevy",
    stayDemo: "Continue in Demo Mode",
    confirmTitle: "Confirm Routine Write to Hevy",
    confirmExecute: "Confirm & Send POST /v1/routines",
    cancel: "Cancel",
  },
  es: {
    brandSub: "Entrenador de Boxeo y Fuerza · Hevy API",
    connectHevy: "Conectar Hevy OAuth",
    eyebrow: "HEVY LABS · MEJOR SOLUCIÓN DE NICHO",
    heroTitle: "Entrena como un boxeador. Blinda tu guardia, hombros y SNC.",
    heroDesc: "Las apps de fuerza solo suman kilos. Un boxeador necesita chispa, estabilidad escapular y cero interferencia con el sparring. CornerMan AI lee tus entrenos de Hevy, detecta desequilibrios de combate y crea rutinas periodizadas con transparencia total y confirmación antes de escribir.",
    selectDemo: "Perfil Demo Interactivo Inmediato",
    combatContextTitle: "Contexto de Carga de Boxeo (Últimos 7 días)",
    combatContextSub: "Ajusta la carga de ring para recalcular en vivo tu preparación neural, sobrecarga de hombro y rutina.",
    sparringRounds: "Asaltos de Sparring (7d)",
    heavyBag: "Saco Pesado / Manoplas (7d)",
    nextSparring: "Próximo Sparring Real",
    daysToFight: "Días para Pelea / Pico",
    cnsReadiness: "Preparación Neuromuscular",
    guardBalance: "Ratio Empuje : Tracción (Guardia)",
    shoulderLoad: "Carga Deltoides Anterior y Manguito",
    corePosterior: "Core Rotacional y Cadena Posterior",
    coachReasoning: "Razonamiento y Decisiones de CornerMan",
    coachReasoningSub: "Diagnóstico transparente de fuerza para combate basado en series, RPE de Hevy y carga de boxeo.",
    honestTitle: "Lo que los datos de Hevy no ven (tú mandas siempre):",
    honestDesc: "La API no mide deuda de sueño, deshidratación por corte de peso ni impactos en sparring. Baja la intensidad si notas mareo, falta de descanso o dolor articular agudo.",
    recentWorkouts: "Entrenamientos Sincronizados de Hevy (7d)",
    routineBuilder: "Generador de Rutina Periodizada de Campamento",
    routineBuilderSub: "Se adapta a tu fatiga y desequilibrios de guardia. Exporta JSON estricto Hevy API v1 POST /v1/routines.",
    campPhase: "Fase de Campamento",
    phaseAuto: "Auto-Recomendada por CornerMan",
    phaseBase: "Fuera de Campamento · Fuerza y Par de Giro",
    phaseCamp: "Campamento · Potencia y Blindaje de Guardia",
    phaseSpar: "Semana de Sparring · Activación Neural",
    phaseTaper: "Semana de Pelea · Pico de Velocidad",
    equipment: "Material Disponible",
    eqFull: "Gimnasio Completo de Fuerza",
    eqBoxing: "Club de Boxeo (Mancuernas + Balón Med + Gomas)",
    eqHome: "Casa / Viaje (Bandas + Peso Corporal)",
    pushToHevy: "Revisar y Enviar a Hevy",
    copyJson: "Copiar JSON Hevy API",
    downloadJson: "Descargar JSON",
    inspectPayload: "Inspeccionar payload POST /v1/routines (OpenAPI 3.0.0)",
    oauthTitle: "Conectar Cuenta de Hevy (OAuth 2.0)",
    oauthDesc: "Usa el flujo oficial Hevy OAuth 2.0 (hevy.com/oauth/authorize). El client_secret vive solo en Cloudflare Worker, nunca en el navegador.",
    oauthScopes: "Permisos Mínimos Solicitados",
    oauthStart: "Autorizar con Hevy",
    stayDemo: "Seguir en Modo Demo",
    confirmTitle: "Confirmar Escritura de Rutina en Hevy",
    confirmExecute: "Confirmar y Enviar POST /v1/routines",
    cancel: "Cancelar",
  }
};

const state = {
  lang: "en",
  mode: "demo", // "demo" | "live"
  profileId: "fight_camp",
  workouts: FIGHTER_PROFILES.fight_camp.workouts,
  context: {
    sparringRounds7d: FIGHTER_PROFILES.fight_camp.sparringRounds7d,
    heavyBagMinutes7d: FIGHTER_PROFILES.fight_camp.heavyBagMinutes7d,
    nextSparringHours: FIGHTER_PROFILES.fight_camp.nextSparringHours,
    daysToFight: FIGHTER_PROFILES.fight_camp.daysToFight,
  },
  phase: "auto",
  equipment: "full_gym",
  lastAnalysis: null,
  lastRoutine: null,
  liveSession: null,
};

const $ = (id) => document.getElementById(id);

function showToast(msg) {
  const el = $("toastRegion");
  el.textContent = msg;
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => { el.textContent = ""; }, 3800);
}

function applyTranslations() {
  const dict = I18N[state.lang];
  document.documentElement.lang = state.lang;
  for (const el of document.querySelectorAll("[data-i18n]")) {
    const key = el.getAttribute("data-i18n");
    if (dict[key]) el.textContent = dict[key];
  }
  $("langToggle").textContent = state.lang === "en" ? "Español" : "English";
}

function renderProfilePills() {
  const wrap = $("profilePills");
  wrap.innerHTML = "";
  for (const p of Object.values(FIGHTER_PROFILES)) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "pill-btn" + (state.mode === "demo" && state.profileId === p.id ? " active" : "");
    btn.innerHTML = `<span class="pill-title">${p.name}</span><span class="pill-sub">${p.tag[state.lang]}</span>`;
    btn.addEventListener("click", () => selectDemoProfile(p.id));
    wrap.appendChild(btn);
  }
}

function selectDemoProfile(id) {
  const p = FIGHTER_PROFILES[id];
  if (!p) return;
  state.mode = "demo";
  state.profileId = id;
  state.workouts = p.workouts;
  state.context = {
    sparringRounds7d: p.sparringRounds7d,
    heavyBagMinutes7d: p.heavyBagMinutes7d,
    nextSparringHours: p.nextSparringHours,
    daysToFight: p.daysToFight,
  };
  syncSlidersFromState();
  renderAll();
}

function syncSlidersFromState() {
  $("inputSparring").value = state.context.sparringRounds7d;
  $("inputBag").value = state.context.heavyBagMinutes7d;
  $("inputNextSpar").value = state.context.nextSparringHours;
  $("inputDaysFight").value = state.context.daysToFight;
}

function renderAll() {
  applyTranslations();
  renderProfilePills();

  // Badge
  const badge = $("modeBadge");
  if (state.mode === "live" && state.liveSession) {
    badge.className = "badge badge-live";
    badge.textContent = "HEVY LIVE · @" + (state.liveSession.username || "athlete");
  } else {
    badge.className = "badge badge-demo";
    badge.textContent = state.lang === "es" ? "MODO DEMO" : "DEMO MODE";
  }

  // Slider labels
  $("valSparring").textContent = state.context.sparringRounds7d + (state.lang === "es" ? " asaltos" : " rds");
  $("valBag").textContent = state.context.heavyBagMinutes7d + " min";
  $("valNextSpar").textContent = state.context.nextSparringHours + " h";
  $("valDaysFight").textContent = state.context.daysToFight + " d";

  const profile = FIGHTER_PROFILES[state.profileId];
  $("fighterMeta").textContent = state.mode === "live"
    ? (state.lang === "es" ? "Cuenta Hevy conectada" : "Connected Hevy Account")
    : `${profile.stance} · ${profile.weightClassKg} kg`;

  // Run combat S&C engine
  const analysis = analyzeFighterData(state.workouts, state.context);
  state.lastAnalysis = analysis;

  // 1. Readiness Ring Gauge
  const circumference = 351.86;
  const offset = circumference - (analysis.readinessScore / 100) * circumference;
  const arc = $("readinessArc");
  arc.style.strokeDashoffset = String(offset);
  arc.style.stroke = analysis.readinessScore >= 72 ? "#22c55e" : analysis.readinessScore >= 52 ? "#f59e0b" : "#ef4444";
  $("readinessValue").textContent = String(analysis.readinessScore);

  const rTag = $("readinessTag");
  if (analysis.readinessScore >= 72) {
    rTag.className = "status-pill status-ok";
    rTag.textContent = state.lang === "es" ? "Óptimo · Listo para potencia" : "Prime · Ready for Power";
  } else if (analysis.readinessScore >= 52) {
    rTag.className = "status-pill status-warn";
    rTag.textContent = state.lang === "es" ? "Fatiga media · Ajustar volumen" : "Moderate Fatigue · Cap RPE";
  } else {
    rTag.className = "status-pill status-crit";
    rTag.textContent = state.lang === "es" ? "SNC fatigado · Priorizar descarga" : "CNS Taxed · Deload / Neural Only";
  }

  // 2. Push:Pull Guard Ratio
  $("guardRatioVal").textContent = `${analysis.pullToPushRatio} : 1`;
  const guardPct = Math.min(100, Math.round((analysis.pullToPushRatio / 1.5) * 100));
  const gBar = $("guardBar");
  gBar.style.width = guardPct + "%";
  gBar.style.background = analysis.guardStatus === "optimal" ? "#22c55e" : analysis.guardStatus === "warning" ? "#f59e0b" : "#ef4444";
  $("guardCaption").textContent = state.lang === "es"
    ? `${analysis.pullSets} series tracción vs ${analysis.pushSets} empuje (objetivo boxeo ≥ 1.25:1)`
    : `${analysis.pullSets} pull vs ${analysis.pushSets} push sets (boxing target ≥ 1.25:1)`;

  // 3. Shoulder Stress
  $("shoulderVal").textContent = `${analysis.shoulderStress} / 100`;
  const sBar = $("shoulderBar");
  sBar.style.width = analysis.shoulderStress + "%";
  sBar.style.background = analysis.shoulderStress < 55 ? "#22c55e" : analysis.shoulderStress < 72 ? "#f59e0b" : "#ef4444";
  $("shoulderCaption").textContent = state.lang === "es"
    ? (analysis.shoulderStress >= 72 ? "Riesgo alto: sustituye press pesado por rotación externa" : "Carga asumible para mantener guardia alta")
    : (analysis.shoulderStress >= 72 ? "Elevated risk: swap heavy pressing for external rotation" : "Sustainable load for high-guard durability");

  // 4. Rotational Core & Posterior Chain
  $("coreVal").textContent = `${analysis.corePosteriorScore} / 100`;
  const cBar = $("coreBar");
  cBar.style.width = analysis.corePosteriorScore + "%";
  cBar.style.background = analysis.corePosteriorScore >= 65 ? "#22c55e" : analysis.corePosteriorScore >= 45 ? "#f59e0b" : "#ef4444";
  $("coreCaption").textContent = state.lang === "es"
    ? "Transferencia de par de giro desde suelo y cadera al golpeo"
    : "Ground-to-hip rotational torque & anti-rotation coverage";

  // 5. Insights
  const iWrap = $("insightsList");
  iWrap.innerHTML = "";
  for (const ins of analysis.insights) {
    const copy = ins[state.lang] || ins.en;
    const div = document.createElement("div");
    div.className = "insight-item " + ins.severity;
    div.innerHTML = `<div class="insight-title">${copy.title}</div><p class="insight-detail">${copy.detail}</p>`;
    iWrap.appendChild(div);
  }

  // 6. Recent Workouts
  $("workoutTotals").textContent = state.lang === "es"
    ? `${analysis.workoutSummaries.length} sesiones · ${analysis.totalWorkSets} series efectivas · ${analysis.totalTonnageKg.toLocaleString()} kg · RPE medio ${analysis.avgRpe}`
    : `${analysis.workoutSummaries.length} sessions · ${analysis.totalWorkSets} work sets · ${analysis.totalTonnageKg.toLocaleString()} kg · Avg RPE ${analysis.avgRpe}`;

  const wWrap = $("workoutsList");
  wWrap.innerHTML = "";
  for (const w of analysis.workoutSummaries) {
    const row = document.createElement("div");
    row.className = "workout-row";
    row.innerHTML = `
      <div>
        <div class="workout-title">${w.title}</div>
        <div class="workout-meta">${w.date} · ${w.sets} ${state.lang === "es" ? "series" : "sets"}</div>
      </div>
      <div class="workout-metrics tabular">
        <div>${w.tonnageKg.toLocaleString()} kg</div>
        <div class="workout-meta">Max RPE ${w.maxRpe}</div>
      </div>
    `;
    wWrap.appendChild(row);
  }

  // 7. Periodized Routine Builder
  const routine = generatePeriodizedRoutine(analysis, {
    phase: state.phase === "auto" ? undefined : state.phase,
    equipment: state.equipment,
    lang: state.lang,
  });
  state.lastRoutine = routine;

  $("routineHeader").innerHTML = `
    <div class="routine-banner-title">${routine.title}</div>
    <p class="routine-banner-notes">${routine.notes}</p>
  `;

  const exWrap = $("routineExercises");
  exWrap.innerHTML = "";
  for (const ex of routine.exercises) {
    const setCount = ex.sets.length;
    const first = ex.sets[0] || {};
    const repText = first.reps ? `${setCount}×${first.reps}` : `${setCount}×${first.duration_seconds || 45}s`;
    const wtText = first.weight_kg ? ` @ ${first.weight_kg} kg` : "";
    const noteText = ex.pinned_notes?.[0]?.text || "";
    const card = document.createElement("div");
    card.className = "ex-card";
    card.innerHTML = `
      <div class="ex-top">
        <span class="ex-name">${ex._display_title}</span>
        <span class="ex-sets">${repText}${wtText} · ${ex.rest_seconds}s</span>
      </div>
      <p class="ex-note">${noteText}</p>
    `;
    exWrap.appendChild(card);
  }

  $("jsonPreview").textContent = JSON.stringify(routine.hevyApiPayload, null, 2);
}

// Event Wiring
$("langToggle").addEventListener("click", () => {
  state.lang = state.lang === "en" ? "es" : "en";
  renderAll();
});

for (const [id, key] of [
  ["inputSparring", "sparringRounds7d"],
  ["inputBag", "heavyBagMinutes7d"],
  ["inputNextSpar", "nextSparringHours"],
  ["inputDaysFight", "daysToFight"],
]) {
  $(id).addEventListener("input", (e) => {
    state.context[key] = Number(e.target.value);
    renderAll();
  });
}

$("selectPhase").addEventListener("change", (e) => {
  state.phase = e.target.value;
  renderAll();
});
$("selectEquipment").addEventListener("change", (e) => {
  state.equipment = e.target.value;
  renderAll();
});

$("copyJsonBtn").addEventListener("click", async () => {
  if (!state.lastRoutine) return;
  try {
    await navigator.clipboard.writeText(JSON.stringify(state.lastRoutine.hevyApiPayload, null, 2));
    showToast(state.lang === "es" ? "JSON de Hevy API copiado al portapapeles." : "Hevy API v1 JSON copied to clipboard.");
  } catch {
    showToast("Copy failed — expand the payload drawer to select manually.");
  }
});

$("downloadJsonBtn").addEventListener("click", () => {
  if (!state.lastRoutine) return;
  const blob = new Blob([JSON.stringify(state.lastRoutine.hevyApiPayload, null, 2)], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "cornerman-hevy-routine.json";
  a.click();
  URL.revokeObjectURL(a.href);
  showToast(state.lang === "es" ? "Rutina descargada en formato Hevy API v1." : "Routine downloaded in Hevy API v1 format.");
});

// OAuth Modal
const oauthModal = $("oauthModal");
function fillOauthModal() {
  const cfg = loadOAuthConfig();
  $("oauthClientId").value = cfg.clientId;
  $("oauthRedirectUri").value = cfg.redirectUri;
}
fillOauthModal();
$("connectHevyBtn").addEventListener("click", () => {
  // Real Hevy OAuth 2.0 flow (authorization code). Demo mode stays available without an account.
  window.location.href = buildAuthorizeUrl(loadOAuthConfig());
});
$("closeOauthModal").addEventListener("click", () => oauthModal.close());
$("stayDemoBtn").addEventListener("click", () => oauthModal.close());

$("oauthForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const cfg = loadOAuthConfig();
  if (!cfg.clientId) {
    showToast(state.lang === "es" ? "Introduce tu Client ID de developers.hevy.com." : "Enter your Client ID from developers.hevy.com.");
    return;
  }
  window.location.href = buildAuthorizeUrl(cfg);
});

// Confirm Push Modal (Human-in-the-loop before any write)
const confirmModal = $("confirmPushModal");
$("pushHevyBtn").addEventListener("click", () => {
  if (!state.lastRoutine) return;
  const exCount = state.lastRoutine.exercises.length;
  $("confirmSummary").textContent = state.mode === "live"
    ? (state.lang === "es"
        ? `Se creará la rutina "${state.lastRoutine.title}" (${exCount} ejercicios) en tu cuenta de Hevy mediante POST /v1/routines.`
        : `This will create "${state.lastRoutine.title}" (${exCount} exercises) in your Hevy account via POST /v1/routines.`)
    : (state.lang === "es"
        ? `Modo Demo activo: conecta tu cuenta Hevy OAuth para enviar "${state.lastRoutine.title}" (${exCount} ejercicios) directamente a tu app Hevy, o copia/descarga el JSON ahora mismo.`
        : `Demo Mode active: connect your Hevy OAuth account to push "${state.lastRoutine.title}" (${exCount} exercises) live to Hevy, or copy/download the verified JSON now.`);
  confirmModal.showModal();
});
$("closeConfirmModal").addEventListener("click", () => confirmModal.close());
$("cancelPushBtn").addEventListener("click", () => confirmModal.close());

$("confirmPushExecute").addEventListener("click", async () => {
  confirmModal.close();
  if (state.mode !== "live" || !state.liveSession) {
    oauthModal.showModal();
    return;
  }
  try {
    await pushRoutineToHevy(state.lastRoutine.hevyApiPayload, state.liveSession);
    showToast(state.lang === "es" ? "¡Rutina creada en tu cuenta de Hevy!" : "Routine created in your Hevy account!");
  } catch (err) {
    showToast("Hevy API error: " + err.message);
  }
});

// Bootstrap (check OAuth callback or existing live session)
async function init() {
  try {
    const cb = await handleOAuthCallback();
    if (cb.status === "connected") {
      state.liveSession = cb.session;
      state.mode = "live";
      state.workouts = await fetchLiveWorkouts(cb.session);
      showToast("Connected to Hevy" + (cb.session.username ? " as @" + cb.session.username : " (Live OAuth)"));
    } else if (cb.status === "error") {
      showToast(cb.message);
    } else {
      const existing = getStoredSession();
      if (existing?.access_token) {
        state.liveSession = existing;
        state.mode = "live";
        state.workouts = await fetchLiveWorkouts(existing);
      }
    }
  } catch (err) {
    state.mode = "demo";
    showToast("Loaded Demo Mode (" + err.message + ")");
  }
  syncSlidersFromState();
  renderAll();
}

init();
