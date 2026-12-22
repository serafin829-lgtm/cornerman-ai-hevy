/**
 * CornerMan AI — Deterministic Boxing & Strength Analytics Engine
 * Transparent combat S&C heuristics designed with pro-boxing logic:
 * - Never hides reasoning; explicitly states what Hevy data shows AND what it cannot see.
 * - Generates Hevy API v1 POST /v1/routines payloads conforming to developers.hevy.com/openapi.json,
 *   resolving real exercise_template_id values from GET /v1/exercise_templates when connected.
 */

const PATTERNS = {
  push: /(bench|press|dip|push up|push-up|fly|tricep|chest|pec)/i,
  pull: /(row|pull up|pull-up|chin up|chin-up|pulldown|face pull|pull apart|pullapart|lat|rear delt|shrug|inverted)/i,
  anteriorShoulder: /(bench|overhead|incline|shoulder press|military|lateral raise|front raise|dip|push up|push-up)/i,
  rotationalCore: /(pallof|rotational|landmine|woodchop|russian twist|cable twist|medicine ball|med ball|plank|dead bug|ab wheel|hanging leg)/i,
  posteriorChain: /(deadlift|rdl|romanian|hip thrust|kettlebell swing|glute|hamstring|trap bar|nordic)/i,
  heavyLower: /(squat|deadlift|lunge|split squat|leg press)/i,
};

function clamp(n, min, max) {
  return Math.max(min, Math.min(max, n));
}

function normalizeTitle(str) {
  return String(str || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

/**
 * Resolves a real Hevy exercise template from GET /v1/exercise_templates.
 * Priority:
 *  1) Exact normalized title match against ordered candidate titles
 *  2) Substring title match against ordered candidate titles (preferring built-in templates)
 *  3) Keyword + primary_muscle_group match
 *  4) Primary muscle group fallback
 * When no live catalog is loaded (Demo Mode), returns the demo preview slot marked resolved=false.
 */
export function resolveExerciseTemplate(slot, templates = []) {
  if (!Array.isArray(templates) || templates.length === 0) {
    return {
      id: slot.demoTemplateId,
      title: slot.demoTitle,
      type: slot.demoType || "weight_reps",
      equipment: slot.demoEquipment || null,
      resolved: false,
    };
  }

  const indexed = templates
    .filter(t => t && typeof t.id === "string" && t.id && typeof t.title === "string")
    .map(t => ({ ...t, _norm: normalizeTitle(t.title) }));

  // 1. Exact title match in priority order
  for (const cand of slot.candidates || []) {
    const nc = normalizeTitle(cand);
    const exact = indexed.find(t => t._norm === nc && !t.is_custom) || indexed.find(t => t._norm === nc);
    if (exact) {
      return { id: exact.id, title: exact.title, type: exact.type || "weight_reps", equipment: exact.equipment || null, resolved: true };
    }
  }

  // 2. Substring match in priority order
  for (const cand of slot.candidates || []) {
    const nc = normalizeTitle(cand);
    if (!nc) continue;
    const sub = indexed.find(t => (t._norm.includes(nc) || nc.includes(t._norm)) && !t.is_custom)
      || indexed.find(t => t._norm.includes(nc) || nc.includes(t._norm));
    if (sub) {
      return { id: sub.id, title: sub.title, type: sub.type || "weight_reps", equipment: sub.equipment || null, resolved: true };
    }
  }

  // 3. Keyword + muscle group fallback
  const muscles = new Set(slot.muscleGroups || []);
  for (const kw of slot.fallbackKeywords || []) {
    const nkw = normalizeTitle(kw);
    const match = indexed.find(t => t._norm.includes(nkw) && (!muscles.size || muscles.has(t.primary_muscle_group)) && !t.is_custom)
      || indexed.find(t => t._norm.includes(nkw));
    if (match) {
      return { id: match.id, title: match.title, type: match.type || "weight_reps", equipment: match.equipment || null, resolved: true };
    }
  }

  // 4. Muscle group fallback
  if (muscles.size) {
    const byMuscle = indexed.find(t => muscles.has(t.primary_muscle_group) && !t.is_custom)
      || indexed.find(t => muscles.has(t.primary_muscle_group));
    if (byMuscle) {
      return { id: byMuscle.id, title: byMuscle.title, type: byMuscle.type || "weight_reps", equipment: byMuscle.equipment || null, resolved: true };
    }
  }

  return {
    id: slot.demoTemplateId,
    title: slot.demoTitle,
    type: slot.demoType || "weight_reps",
    equipment: slot.demoEquipment || null,
    resolved: false,
  };
}

export function analyzeFighterData(workouts = [], ctx = {}) {
  const sparringRounds = Number(ctx.sparringRounds7d ?? 0);
  const heavyBagMinutes = Number(ctx.heavyBagMinutes7d ?? 0);
  const daysToFight = Number(ctx.daysToFight ?? 28);
  const nextSparringHours = Number(ctx.nextSparringHours ?? 48);

  let totalWorkSets = 0;
  let highRpeSets = 0;
  let totalTonnageKg = 0;
  let pushSets = 0;
  let pullSets = 0;
  let anteriorShoulderSets = 0;
  let coreSets = 0;
  let posteriorSets = 0;
  let heavyLowerHighRpeSets = 0;
  let rpeSum = 0;
  let rpeCount = 0;

  const workoutSummaries = [];

  for (const w of workouts || []) {
    let wSets = 0;
    let wTonnage = 0;
    let wMaxRpe = 0;
    for (const ex of w.exercises || []) {
      const name = ex.title || "";
      const workSets = (ex.sets || []).filter(s => s.type !== "warmup");
      const n = workSets.length;
      wSets += n;
      totalWorkSets += n;

      if (PATTERNS.push.test(name)) pushSets += n;
      if (PATTERNS.pull.test(name)) pullSets += n;
      if (PATTERNS.anteriorShoulder.test(name)) anteriorShoulderSets += n;
      if (PATTERNS.rotationalCore.test(name)) coreSets += n;
      if (PATTERNS.posteriorChain.test(name)) posteriorSets += n;

      for (const s of workSets) {
        const kg = Number(s.weight_kg || 0);
        const reps = Number(s.reps || 0);
        const rpe = s.rpe != null ? Number(s.rpe) : 7.5;
        wTonnage += kg * reps;
        totalTonnageKg += kg * reps;
        rpeSum += rpe;
        rpeCount += 1;
        if (rpe > wMaxRpe) wMaxRpe = rpe;
        if (rpe >= 8.5) {
          highRpeSets += 1;
          if (PATTERNS.heavyLower.test(name)) heavyLowerHighRpeSets += 1;
        }
      }
    }
    workoutSummaries.push({
      id: w.id,
      title: w.title,
      date: (w.start_time || "").slice(0, 10),
      sets: wSets,
      tonnageKg: Math.round(wTonnage),
      maxRpe: wMaxRpe || 7,
    });
  }

  const hasEnoughData = totalWorkSets > 0;

  if (!hasEnoughData) {
    return {
      hasEnoughData: false,
      readinessScore: null,
      totalWorkSets: 0,
      highRpeSets: 0,
      avgRpe: null,
      totalTonnageKg: 0,
      pushSets: 0,
      pullSets: 0,
      pullToPushRatio: null,
      guardStatus: "insufficient_data",
      shoulderStress: null,
      corePosteriorScore: null,
      interferenceLevel: "unknown",
      sparringRounds,
      heavyBagMinutes,
      daysToFight,
      nextSparringHours,
      workoutSummaries,
      effectivePull: 0,
      insights: [
        {
          severity: "info",
          code: "INSUFFICIENT_DATA",
          en: {
            title: "Not enough Hevy workouts yet",
            detail: "Your connected Hevy account has 0 logged work sets. Metrics are hidden so no fake values are shown. You can still build and save a general phase template below."
          },
          es: {
            title: "No hay entrenamientos suficientes en Hevy",
            detail: "Tu cuenta conectada tiene 0 series registradas. No se muestran métricas calculadas para evitar datos inventados. Puedes generar y guardar una plantilla general de la fase abajo."
          }
        }
      ],
    };
  }

  const avgRpe = rpeCount ? +(rpeSum / rpeCount).toFixed(1) : 0;

  // 1. Estimated Freshness Score (0-100): heuristic from high-RPE sets + manual boxing load
  const cnsFatiguePenalty =
    highRpeSets * 2.6 +
    heavyLowerHighRpeSets * 2.2 +
    sparringRounds * 1.45 +
    (heavyBagMinutes / 10) * 0.9 +
    Math.max(0, totalWorkSets - 28) * 0.5;
  const readinessScore = Math.round(clamp(96 - cnsFatiguePenalty, 18, 98));

  // 2. Push:Pull Guard Balance (boxers want pull >= 1.25 * push to protect shoulders & high guard)
  const effectivePull = Math.max(pullSets, 0.5);
  let pullToPushRatio = null;
  let guardStatus = "insufficient_data";
  if (pushSets > 0) {
    pullToPushRatio = +(pullSets / pushSets).toFixed(2);
    if (pullToPushRatio < 0.75) guardStatus = "critical";
    else if (pullToPushRatio < 1.15) guardStatus = "warning";
    else guardStatus = "optimal";
  } else if (pullSets > 0) {
    pullToPushRatio = null;
    guardStatus = "optimal";
  }

  // 3. Anterior Shoulder & Rotator Load (0-100): punching volume + pressing sets
  const punchShoulderLoad = sparringRounds * 2.1 + heavyBagMinutes * 0.25;
  const shoulderStress = Math.round(clamp(anteriorShoulderSets * 3.4 + punchShoulderLoad, 8, 99));

  // 4. Rotational Core & Posterior Chain Coverage (0-100)
  const corePosteriorScore = Math.round(clamp((coreSets * 8.5) + (posteriorSets * 7.5), 10, 100));

  // 5. Sparring Interference Risk
  let interferenceLevel = "low";
  if (nextSparringHours <= 24 && (highRpeSets >= 6 || heavyLowerHighRpeSets >= 2)) {
    interferenceLevel = "high";
  } else if (nextSparringHours <= 36 && highRpeSets >= 4) {
    interferenceLevel = "moderate";
  }

  // Transparent Coach Insights (bilingual EN/ES)
  const insights = [];

  if (guardStatus === "critical") {
    insights.push({
      severity: "critical",
      code: "GUARD_IMBALANCE",
      en: {
        title: "Push-dominant guard imbalance (" + pushSets + " push vs " + pullSets + " pull sets)",
        detail: "Heavy pressing plus " + sparringRounds + " sparring rounds internally rotates the humerus, slowing jab retraction and risking impingement. Replace flat bench volume with 2:1 horizontal pulls & external rotations."
      },
      es: {
        title: "Desequilibrio de guardia por exceso de empuje (" + pushSets + " empuje vs " + pullSets + " tracción)",
        detail: "El press pesado sumado a " + sparringRounds + " asaltos de sparring rota internamente el hombro, frena el retorno del jab y sobrecarga el manguito. Sustituye volumen de banca por tracción horizontal 2:1 y rotación externa."
      }
    });
  } else if (guardStatus === "optimal") {
    const ratioLabel = pullToPushRatio != null ? pullToPushRatio + ":1" : pullSets + " pull / 0 push";
    insights.push({
      severity: "ok",
      code: "GUARD_BALANCED",
      en: {
        title: "Healthy boxing Pull:Push balance (" + ratioLabel + ")",
        detail: "Scapular retraction volume is protecting your high guard and deceleration mechanics after power punches."
      },
      es: {
        title: "Balance Tracción:Empuje óptimo para boxeo (" + ratioLabel + ")",
        detail: "Tu volumen de retracción escapular protege la guardia alta y la frenada del hombro tras golpes de potencia."
      }
    });
  }

  if (shoulderStress >= 72) {
    insights.push({
      severity: "critical",
      code: "SHOULDER_OVERLOAD",
      en: {
        title: "Anterior deltoid & rotator load elevated (" + shoulderStress + "/100)",
        detail: anteriorShoulderSets + " pressing sets combined with " + heavyBagMinutes + " min heavy bag + " + sparringRounds + " sparring rounds. Drop barbell OHP & heavy flat bench for 5 days; use Landmine speed work + Face Pulls."
      },
      es: {
        title: "Sobrecarga alta de deltoides anterior y manguito (" + shoulderStress + "/100)",
        detail: anteriorShoulderSets + " series de press junto con " + heavyBagMinutes + " min de saco y " + sparringRounds + " asaltos de sparring. Elimina press militar y banca pesada 5 días; pasa a Landmine explosivo + Face Pulls."
      }
    });
  }

  if (interferenceLevel === "high") {
    insights.push({
      severity: "warning",
      code: "SPARRING_INTERFERENCE",
      en: {
        title: "Sparring interference alert (next sparring in " + nextSparringHours + "h)",
        detail: "You logged " + highRpeSets + " sets at RPE ≥ 8.5 (avg RPE " + avgRpe + "). Keep today's session low-fatigue (RPE ≤ 7, low eccentric load) so your legs and snap stay sharp in the ring."
      },
      es: {
        title: "Alerta de interferencia con sparring (próximo en " + nextSparringHours + " h)",
        detail: "Has acumulado " + highRpeSets + " series a RPE ≥ 8.5 (RPE medio " + avgRpe + "). Haz hoy solo trabajo de baja fatiga (RPE ≤ 7, baja carga excéntrica) para llegar con piernas frescas y chispa al ring."
      }
    });
  }

  if (corePosteriorScore < 55) {
    insights.push({
      severity: "warning",
      code: "CORE_POSTERIOR_GAP",
      en: {
        title: "Rotational core & posterior chain under-dosed (" + corePosteriorScore + "/100)",
        detail: "Knockout power travels from ground reaction force through the hips and obliques. Add rotational core work, Pallof Presses, and Trap Bar speed pulls."
      },
      es: {
        title: "Core rotacional y cadena posterior infradosificados (" + corePosteriorScore + "/100)",
        detail: "La pegada nace del suelo, pasa por la cadera y se transfiere por los oblicuos. Añade trabajo rotacional de core, Pallof Press y tirones explosivos con barra hexagonal."
      }
    });
  } else {
    insights.push({
      severity: "ok",
      code: "CORE_POSTERIOR_STRONG",
      en: {
        title: "Strong rotational core & hip-drive foundation (" + corePosteriorScore + "/100)",
        detail: "Good posterior chain and anti-rotation coverage supporting punching torque and clinch stability."
      },
      es: {
        title: "Buena base de core rotacional y potencia de cadera (" + corePosteriorScore + "/100)",
        detail: "Buena cobertura de cadena posterior y anti-rotación para transferir par de giro al golpeo y sostener el clinch."
      }
    });
  }

  if (daysToFight <= 7) {
    insights.push({
      severity: "info",
      code: "FIGHT_WEEK_TAPER",
      en: {
        title: "Fight Week Taper active (" + daysToFight + " days out)",
        detail: "Cut total lifting volume by 55–65%, cap RPE at 6.5, and prioritize peak velocity & mobility to arrive fresh for fight night."
      },
      es: {
        title: "Descarga de Semana de Pelea activa (a " + daysToFight + " días)",
        detail: "Reduce el volumen total de pesas un 55–65 %, limita el RPE a 6.5 y prioriza velocidad máxima y movilidad para llegar fresco a la noche del combate."
      }
    });
  }

  return {
    hasEnoughData: true,
    readinessScore,
    totalWorkSets,
    highRpeSets,
    avgRpe,
    totalTonnageKg: Math.round(totalTonnageKg),
    pushSets,
    pullSets,
    pullToPushRatio,
    guardStatus,
    shoulderStress,
    corePosteriorScore,
    interferenceLevel,
    sparringRounds,
    heavyBagMinutes,
    daysToFight,
    nextSparringHours,
    workoutSummaries,
    insights,
    effectivePull,
  };
}

function buildSets(count, { weightKg = null, reps = null, durationSeconds = null }, resolvedType) {
  const isDuration =
    resolvedType === "duration" ||
    resolvedType === "weight_duration" ||
    resolvedType === "distance_duration";
  const isNoWeight =
    resolvedType === "duration" ||
    resolvedType === "distance_duration" ||
    resolvedType === "bodyweight_reps" ||
    resolvedType === "bodyweight_assisted_reps" ||
    resolvedType === "assisted_bodyweight" ||
    resolvedType === "reps_only";
  return Array.from({ length: count }, () => ({
    type: "normal",
    weight_kg: isNoWeight || weightKg == null || weightKg <= 0 ? null : Number(weightKg),
    reps: isDuration ? null : (reps != null ? Math.round(reps) : 10),
    distance_meters: null,
    duration_seconds: isDuration ? Math.round(durationSeconds || 45) : null,
    custom_metric: null,
  }));
}

/**
 * Generates a Hevy API v1 POST /v1/routines JSON payload (OpenAPI 3.0.0).
 * Uses resolved exercise_template_id values from GET /v1/exercise_templates when provided.
 */
export function generatePeriodizedRoutine(analysis, opts = {}) {
  const hasEnoughData = Boolean(analysis && analysis.hasEnoughData);
  const equipment = opts.equipment || "full_gym";
  const lang = opts.lang || "en";
  const templates = Array.isArray(opts.templates) ? opts.templates : [];

  const phase = opts.phase || (
    !hasEnoughData
      ? "fight_camp_power"
      : (analysis.daysToFight <= 7
          ? "fight_week_taper"
          : analysis.readinessScore < 60
            ? "sparring_week"
            : "fight_camp_power")
  );

  const needsShoulderRelief = hasEnoughData && (analysis.shoulderStress >= 70 || analysis.guardStatus === "critical");
  const isTaper = phase === "fight_week_taper";
  const isSparringWeek = phase === "sparring_week";

  const phaseLabels = {
    base_strength: { en: "Off-Camp Strength & Torque", es: "Fuerza Base y Par de Giro" },
    fight_camp_power: { en: "Fight Camp Power & Guard Armor", es: "Potencia de Campamento y Guardia" },
    sparring_week: { en: "Sparring-Safe Low-Fatigue Primer", es: "Activación de Baja Fatiga (Semana de Sparring)" },
    fight_week_taper: { en: "Fight Week Speed Taper", es: "Pico de Velocidad — Semana de Pelea" },
  };

  const title = "CornerMan · " + (phaseLabels[phase]?.[lang] || phaseLabels.fight_camp_power.en);
  const ratioTxt = analysis?.pullToPushRatio != null ? analysis.pullToPushRatio + ":1" : (analysis?.pullSets ?? 0) + ":0";
  const notes = hasEnoughData
    ? (lang === "es"
        ? "Generada por CornerMan AI | Frescura estimada: " + analysis.readinessScore + "/100 | Ratio Tracción:Empuje: " + ratioTxt + " | Carga hombro: " + analysis.shoulderStress + "/100. Mantén velocidad máxima en concéntrica y cero fallo muscular."
        : "Generated by CornerMan AI | Estimated Freshness: " + analysis.readinessScore + "/100 | Pull:Push: " + ratioTxt + " | Shoulder Load: " + analysis.shoulderStress + "/100. Prioritize bar speed and zero muscular failure.")
    : (lang === "es"
        ? "Plantilla general de fase generada por CornerMan AI (sin entrenamientos suficientes en Hevy para personalizar carga). Prioriza velocidad concéntrica y técnica limpia."
        : "General phase template generated by CornerMan AI (not enough Hevy workouts logged yet for personalized load). Prioritize concentric speed and clean technique.");

  const exercises = [];

  function pushExercise(slot, { supersetId, restSeconds, noteContent, setCount, weightKg, reps, durationSeconds = 45 }) {
    const resolved = resolveExerciseTemplate(slot, templates);
    exercises.push({
      exercise_template_id: resolved.id,
      _display_title: resolved.title,
      _template_resolved: resolved.resolved,
      _template_type: resolved.type,
      superset_id: supersetId,
      rest_seconds: restSeconds,
      pinned_notes: [{ content: noteContent }],
      sets: buildSets(setCount, { weightKg, reps, durationSeconds }, resolved.type),
    });
  }

  // 1. Lower-body / hip drive power
  if (equipment === "home_minimal") {
    pushExercise(
      {
        demoTemplateId: "DEMO_LOWER_HOME",
        demoTitle: "Jump Squat",
        demoType: "bodyweight_reps",
        candidates: ["Jump Squat", "Bulgarian Split Squat", "Lunge (Bodyweight)", "Squat (Bodyweight)"],
        fallbackKeywords: ["jump squat", "split squat", "lunge", "squat"],
        muscleGroups: ["quadriceps", "glutes"],
      },
      {
        supersetId: null,
        restSeconds: isTaper ? 120 : 90,
        noteContent: lang === "es"
          ? "Salto explosivo desde posición estable; aterriza suave para proteger rodillas."
          : "Explosive takeoff with soft landing to keep fatigue low and protect knees.",
        setCount: isTaper ? 3 : 4,
        weightKg: null,
        reps: isTaper ? 4 : 6,
      }
    );
  } else {
    pushExercise(
      {
        demoTemplateId: "DEMO_LOWER_GYM",
        demoTitle: "Trap Bar Deadlift",
        demoType: "weight_reps",
        candidates: ["Trap Bar Deadlift", "Deadlift (Barbell)", "Romanian Deadlift (Dumbbell)", "Kettlebell Swing"],
        fallbackKeywords: ["trap bar", "deadlift", "kettlebell swing"],
        muscleGroups: ["hamstrings", "glutes", "quadriceps"],
      },
      {
        supersetId: null,
        restSeconds: isTaper ? 150 : 120,
        noteContent: isTaper
          ? (lang === "es" ? "35% 1RM, máxima aceleración, reinicia cada rep sin excéntrica pesada." : "35% 1RM, peak velocity only, reset each rep to avoid eccentric soreness.")
          : (lang === "es" ? "Fuerza reactiva desde el suelo para potenciar el cruzado. RPE 7–7.5." : "Ground-reaction force for knockout power. Cap at RPE 7–7.5."),
        setCount: isTaper ? 3 : isSparringWeek ? 3 : 4,
        weightKg: isTaper ? 50 : 95,
        reps: isTaper ? 3 : 4,
      }
    );
  }

  // 2. Upper push OR shoulder-safe landmine power
  if (needsShoulderRelief) {
    pushExercise(
      equipment === "home_minimal"
        ? {
            demoTemplateId: "DEMO_PUSH_RELIEF_HOME",
            demoTitle: "Push Up",
            demoType: "bodyweight_reps",
            candidates: ["Push Up", "Incline Push Ups", "Knee Push Up"],
            fallbackKeywords: ["push up", "push-up"],
            muscleGroups: ["chest", "shoulders"],
          }
        : {
            demoTemplateId: "DEMO_PUSH_RELIEF_GYM",
            demoTitle: "Landmine 180",
            demoType: "weight_reps",
            candidates: ["Landmine 180", "Single Arm Landmine Press (Barbell)", "Chest Press (Machine)", "Incline Bench Press (Dumbbell)"],
            fallbackKeywords: ["landmine", "incline bench", "chest press"],
            muscleGroups: ["shoulders", "chest"],
          },
      {
        supersetId: 1,
        restSeconds: 75,
        noteContent: lang === "es"
          ? "Sustituye a banca/militar por sobrecarga de hombro (" + analysis.shoulderStress + "/100). Empuja desde la cadera en ángulo seguro."
          : "Auto-swapped for bench/OHP due to elevated shoulder load (" + analysis.shoulderStress + "/100). Drive from rear hip in scapular plane.",
        setCount: isTaper ? 2 : 3,
        weightKg: equipment === "home_minimal" ? null : 20,
        reps: isTaper ? 4 : 6,
      }
    );
  } else {
    pushExercise(
      equipment === "full_gym"
        ? {
            demoTemplateId: "DEMO_PUSH_GYM",
            demoTitle: "Floor Press (Dumbbell)",
            demoType: "weight_reps",
            candidates: ["Floor Press (Dumbbell)", "Bench Press (Dumbbell)", "Incline Bench Press (Dumbbell)", "Bench Press (Barbell)"],
            fallbackKeywords: ["floor press", "bench press", "dumbbell press"],
            muscleGroups: ["chest", "triceps"],
          }
        : {
            demoTemplateId: "DEMO_PUSH_HOME",
            demoTitle: "Push Up",
            demoType: "bodyweight_reps",
            candidates: ["Clap Push Ups", "Push Up", "Bench Press (Dumbbell)"],
            fallbackKeywords: ["push up", "push-up", "bench press"],
            muscleGroups: ["chest", "triceps"],
          },
      {
        supersetId: 1,
        restSeconds: 90,
        noteContent: lang === "es"
          ? "Agarre neutro o codos a 45° para proteger manguito rotador; empuje explosivo."
          : "Neutral grip or 45-degree elbows to spare anterior shoulder; explosive concentric snap.",
        setCount: isTaper ? 2 : 4,
        weightKg: equipment === "full_gym" ? 28 : null,
        reps: isTaper ? 4 : 6,
      }
    );
  }

  // 3. Guard-protection horizontal pull / external rotation
  pushExercise(
    equipment === "home_minimal"
      ? {
          demoTemplateId: "DEMO_PULL_HOME",
          demoTitle: "Band Pullaparts",
          demoType: "bodyweight_reps",
          candidates: ["Band Pullaparts", "Face Pull", "Rear Delt Reverse Fly (Dumbbell)"],
          fallbackKeywords: ["band pullapart", "pull apart", "face pull", "rear delt"],
          muscleGroups: ["upper_back", "shoulders"],
        }
      : {
          demoTemplateId: "DEMO_PULL_GYM",
          demoTitle: "Face Pull",
          demoType: "weight_reps",
          candidates: ["Face Pull", "Rear Delt Reverse Fly (Cable)", "Band Pullaparts", "Rear Delt Reverse Fly (Dumbbell)"],
          fallbackKeywords: ["face pull", "rear delt", "reverse fly"],
          muscleGroups: ["shoulders", "upper_back"],
        },
    {
      supersetId: 1,
      restSeconds: 60,
      noteContent: lang === "es"
        ? "Pausa de 1 s en rotación externa para blindar la guardia y el retorno del jab."
        : "1-second pause in external rotation to protect high guard and jab retraction.",
      setCount: needsShoulderRelief ? 4 : 3,
      weightKg: equipment === "home_minimal" ? null : 18,
      reps: 15,
    }
  );

  if (!isTaper) {
    pushExercise(
      equipment === "home_minimal"
        ? {
            demoTemplateId: "DEMO_ROW_HOME",
            demoTitle: "Inverted Row",
            demoType: "bodyweight_reps",
            candidates: ["Inverted Row", "Dumbbell Row", "Bent Over Row (Band)", "Seated Cable Row - V Grip (Cable)"],
            fallbackKeywords: ["inverted row", "row"],
            muscleGroups: ["upper_back", "lats"],
          }
        : {
            demoTemplateId: "DEMO_ROW_GYM",
            demoTitle: "Chest Supported Incline Row (Dumbbell)",
            demoType: "weight_reps",
            candidates: ["Chest Supported Incline Row (Dumbbell)", "Dumbbell Row", "Seated Cable Row - V Grip (Cable)", "Bent Over Row (Dumbbell)"],
            fallbackKeywords: ["chest supported", "dumbbell row", "seated cable row", "row"],
            muscleGroups: ["upper_back", "lats"],
          },
      {
        supersetId: null,
        restSeconds: 75,
        noteContent: lang === "es"
          ? "Tracción controlada de espalda alta sin fatigar lumbar antes de sparring."
          : "Controlled upper-back pulling without taxing lower back before sparring.",
        setCount: needsShoulderRelief ? 4 : 3,
        weightKg: equipment === "home_minimal" ? null : 24,
        reps: 10,
      }
    );
  }

  // 4. Rotational Core & Anti-Rotation
  pushExercise(
    equipment === "home_minimal"
      ? {
          demoTemplateId: "DEMO_ROT_HOME",
          demoTitle: "Russian Twist (Bodyweight)",
          demoType: "bodyweight_reps",
          candidates: ["Russian Twist (Bodyweight)", "Bicycle Crunch", "Russian Twist (Weighted)"],
          fallbackKeywords: ["russian twist", "twist", "woodchop", "crunch"],
          muscleGroups: ["abdominals"],
        }
      : {
          demoTemplateId: "DEMO_ROT_GYM",
          demoTitle: "Russian Twist (Weighted)",
          demoType: "weight_reps",
          candidates: ["Russian Twist (Weighted)", "Cable Twist (Up to down)", "Cable Twist (Down to up)", "Landmine 180", "Russian Twist (Bodyweight)"],
          fallbackKeywords: ["cable twist", "russian twist", "woodchop", "twist"],
          muscleGroups: ["abdominals"],
        },
    {
      supersetId: 2,
      restSeconds: 60,
      noteContent: lang === "es"
        ? "Máxima intención por lado; transfiere la rotación desde la cadera como en un hook o cross."
        : "Max intent each side; drive rotation from the hips like a lead hook or rear cross.",
      setCount: isTaper ? 2 : 3,
      weightKg: equipment === "home_minimal" ? null : 5,
      reps: 10,
    }
  );

  pushExercise(
    {
      demoTemplateId: "DEMO_ANTIR_CORE",
      demoTitle: "Plank",
      demoType: "duration",
      candidates: ["Pallof Press", "Plank", "Dead Bug", "Ab Wheel"],
      fallbackKeywords: ["pallof", "plank", "dead bug", "ab wheel"],
      muscleGroups: ["abdominals"],
    },
    {
      supersetId: 2,
      restSeconds: 45,
      noteContent: lang === "es"
        ? "Exhala corto como al encajar golpe al cuerpo; pelvis neutra y costillas cerradas."
        : "Sharp exhale like absorbing body shots; keep pelvis neutral and ribcage locked down.",
      setCount: isTaper ? 2 : 3,
      weightKg: null,
      reps: 10,
      durationSeconds: 45,
    }
  );

  // Hevy API v1 POST /v1/routines payload (strip UI-only underscore fields)
  const hevyApiPayload = {
    routine: {
      title,
      folder_id: null,
      notes,
      exercises: exercises.map(({ _display_title, _template_resolved, _template_type, ...rest }) => rest),
    }
  };

  const hasUnresolvedTemplates = exercises.some(ex => !ex._template_resolved);

  return {
    phase,
    equipment,
    title,
    notes,
    isGeneralTemplate: !hasEnoughData,
    hasUnresolvedTemplates,
    exercises,
    hevyApiPayload,
  };
}
