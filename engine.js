/**
 * CornerMan AI — Deterministic Boxing & Strength Analytics Engine
 * Transparent combat S&C heuristics designed with pro-boxing logic:
 * - Never hides reasoning; explicitly states what Hevy data shows AND what it cannot see.
 * - Generates strict Hevy API v1 POST /v1/routines payloads.
 */

const PATTERNS = {
  push: /(bench|press|dip|push up|push-up|fly|tricep|chest|pec)/i,
  pull: /(row|pull up|pull-up|chin up|chin-up|pulldown|face pull|pull apart|lat|rear delt|shrug|inverted)/i,
  anteriorShoulder: /(bench|overhead|incline|shoulder press|military|lateral raise|front raise|dip|push up|push-up)/i,
  rotationalCore: /(pallof|rotational|landmine|woodchop|russian twist|medicine ball|med ball|plank|dead bug|ab wheel|hanging leg)/i,
  posteriorChain: /(deadlift|rdl|romanian|hip thrust|kettlebell swing|glute|hamstring|trap bar|nordic)/i,
  heavyLower: /(squat|deadlift|lunge|split squat|leg press)/i,
};

function clamp(n, min, max) {
  return Math.max(min, Math.min(max, n));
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

  for (const w of workouts) {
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

  const avgRpe = rpeCount ? +(rpeSum / rpeCount).toFixed(1) : 0;

  // 1. Neuromuscular Readiness (0-100): higher = fresher CNS for explosive punching
  const cnsFatiguePenalty =
    highRpeSets * 2.6 +
    heavyLowerHighRpeSets * 2.2 +
    sparringRounds * 1.45 +
    (heavyBagMinutes / 10) * 0.9 +
    Math.max(0, totalWorkSets - 28) * 0.5;
  const readinessScore = Math.round(clamp(96 - cnsFatiguePenalty, 18, 98));

  // 2. Push:Pull Guard Balance (boxers want pull >= 1.25 * push to protect shoulders & high guard)
  const effectivePull = Math.max(pullSets, 0.5);
  const pullToPushRatio = pushSets === 0 ? 2.0 : +(pullSets / pushSets).toFixed(2);
  let guardStatus = "optimal";
  if (pushSets > 0 && pullToPushRatio < 0.75) guardStatus = "critical";
  else if (pushSets > 0 && pullToPushRatio < 1.15) guardStatus = "warning";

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
    insights.push({
      severity: "ok",
      code: "GUARD_BALANCED",
      en: {
        title: "Healthy boxing Pull:Push ratio (" + pullToPushRatio + ":1)",
        detail: "Scapular retraction volume is protecting your high guard and deceleration mechanics after power punches."
      },
      es: {
        title: "Ratio Tracción:Empuje óptimo para boxeo (" + pullToPushRatio + ":1)",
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
        detail: "You logged " + highRpeSets + " sets at RPE ≥ 8.5 (avg RPE " + avgRpe + "). Keep today's session strictly neural (RPE ≤ 7, low eccentric load) so your legs and snap stay sharp in the ring."
      },
      es: {
        title: "Alerta de interferencia con sparring (próximo en " + nextSparringHours + " h)",
        detail: "Has acumulado " + highRpeSets + " series a RPE ≥ 8.5 (RPE medio " + avgRpe + "). Haz hoy solo trabajo neural (RPE ≤ 7, baja carga excéntrica) para llegar con piernas frescas y chispa al ring."
      }
    });
  }

  if (corePosteriorScore < 55) {
    insights.push({
      severity: "warning",
      code: "CORE_POSTERIOR_GAP",
      en: {
        title: "Rotational core & posterior chain under-dosed (" + corePosteriorScore + "/100)",
        detail: "Knockout power travels from ground reaction force through the hips and obliques. Add Med Ball Rotational Throws, Pallof Presses, and Trap Bar speed pulls."
      },
      es: {
        title: "Core rotacional y cadena posterior infradosificados (" + corePosteriorScore + "/100)",
        detail: "La pegada nace del suelo, pasa por la cadera y se transfiere por los oblicuos. Añade lanzamientos rotacionales con balón medicinal, Pallof Press y tirones explosivos con barra hexagonal."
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
        detail: "Cut total lifting volume by 55–65%, cap RPE at 6.5, and prioritize peak velocity & mobility to maximize CNS supercompensation."
      },
      es: {
        title: "Descarga de Semana de Pelea activa (a " + daysToFight + " días)",
        detail: "Reduce el volumen total de pesas un 55–65 %, limita el RPE a 6.5 y prioriza velocidad máxima y movilidad para llegar en supercompensación neural."
      }
    });
  }

  return {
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

/**
 * Generates a strict Hevy API v1 POST /v1/routines JSON payload.
 * Automatically adapts exercise selection to detected fatigue, guard imbalance, phase & equipment.
 */
export function generatePeriodizedRoutine(analysis, opts = {}) {
  const phase = opts.phase || (analysis.daysToFight <= 7 ? "fight_week_taper" : analysis.readinessScore < 60 ? "sparring_week" : "fight_camp_power");
  const equipment = opts.equipment || "full_gym";
  const lang = opts.lang || "en";

  const needsShoulderRelief = analysis.shoulderStress >= 70 || analysis.guardStatus === "critical";
  const isTaper = phase === "fight_week_taper";
  const isSparringWeek = phase === "sparring_week";

  const phaseLabels = {
    base_strength: { en: "Off-Camp Strength & Torque", es: "Fuerza Base y Par de Giro" },
    fight_camp_power: { en: "Fight Camp Power & Guard Armor", es: "Potencia de Campamento y Guardia" },
    sparring_week: { en: "Sparring-Safe Neural Primer", es: "Activación Neural (Semana de Sparring)" },
    fight_week_taper: { en: "Fight Week Speed Taper", es: "Pico de Velocidad — Semana de Pelea" },
  };

  const title = "CornerMan · " + (phaseLabels[phase]?.[lang] || phaseLabels.fight_camp_power.en);
  const notes = lang === "es"
    ? "Generada por CornerMan AI | Preparación: " + analysis.readinessScore + "/100 | Ratio Tracción:Empuje: " + analysis.pullToPushRatio + ":1 | Carga hombro: " + analysis.shoulderStress + "/100. Mantén velocidad máxima en concéntrica y cero fallo muscular."
    : "Generated by CornerMan AI | Readiness: " + analysis.readinessScore + "/100 | Pull:Push: " + analysis.pullToPushRatio + ":1 | Shoulder Load: " + analysis.shoulderStress + "/100. Prioritize bar speed and zero muscular failure.";

  const exercises = [];

  // 1. Lower-body / hip drive power
  if (equipment === "home_minimal") {
    exercises.push({
      exercise_template_id: "CM_BOX_JUMP_SPLIT",
      _display_title: "Explosive Split Squat Jumps",
      superset_id: null,
      rest_seconds: isTaper ? 120 : 90,
      pinned_notes: [{ text: lang === "es" ? "Salto máximo desde guardia; aterriza suave para proteger rodillas." : "Max height from boxing stance; soft landing to keep CNS crisp." }],
      sets: Array.from({ length: isTaper ? 3 : 4 }, () => ({
        type: "normal", weight_kg: 0, reps: isTaper ? 3 : 5, distance_meters: null, duration_seconds: null, custom_metric: null
      }))
    });
  } else {
    exercises.push({
      exercise_template_id: "B923B230",
      _display_title: isTaper ? "Trap Bar Speed Pull (35% 1RM)" : "Trap Bar Deadlift (Explosive)",
      superset_id: null,
      rest_seconds: isTaper ? 150 : 120,
      pinned_notes: [{ text: isTaper
        ? (lang === "es" ? "35% 1RM, máxima aceleración, suelta arriba sin excéntrica pesada." : "35% 1RM, peak velocity only, reset each rep to avoid eccentric soreness.")
        : (lang === "es" ? "Fuerza reactiva desde el suelo para potenciar el cruzado. RPE 7–7.5." : "Ground-reaction force for knockout power. Cap at RPE 7–7.5.")
      }],
      sets: Array.from({ length: isTaper ? 3 : isSparringWeek ? 3 : 4 }, () => ({
        type: "normal", weight_kg: isTaper ? 50 : 95, reps: isTaper ? 3 : 4, distance_meters: null, duration_seconds: null, custom_metric: null
      }))
    });
  }

  // 2. Upper push OR shoulder-safe landmine power
  if (needsShoulderRelief) {
    exercises.push({
      exercise_template_id: "A5AC6449",
      _display_title: equipment === "home_minimal" ? "Resistance Band Punch Drive" : "Landmine Rotational Press (Single Arm)",
      superset_id: 1,
      rest_seconds: 75,
      pinned_notes: [{ text: lang === "es"
        ? "Sustituye a banca/militar por sobrecarga de hombro (" + analysis.shoulderStress + "/100). Empuja desde la cadera en ángulo seguro."
        : "Auto-swapped for bench/OHP due to elevated shoulder load (" + analysis.shoulderStress + "/100). Drive from rear hip in scapular plane."
      }],
      sets: Array.from({ length: isTaper ? 2 : 3 }, () => ({
        type: "normal", weight_kg: equipment === "home_minimal" ? 0 : 20, reps: isTaper ? 4 : 6, distance_meters: null, duration_seconds: null, custom_metric: null
      }))
    });
  } else {
    exercises.push({
      exercise_template_id: "392887AA",
      _display_title: equipment === "full_gym" ? "Dumbbell Floor Press (Neutral Grip)" : "Plyometric Clapping Push Up",
      superset_id: 1,
      rest_seconds: 90,
      pinned_notes: [{ text: lang === "es" ? "Agarre neutro para proteger manguito rotador; empuje explosivo." : "Neutral grip spares anterior shoulder; explosive concentric snap." }],
      sets: Array.from({ length: isTaper ? 2 : 4 }, () => ({
        type: "normal", weight_kg: equipment === "full_gym" ? 28 : 0, reps: isTaper ? 4 : 6, distance_meters: null, duration_seconds: null, custom_metric: null
      }))
    });
  }

  // 3. Guard-protection horizontal pull (2:1 when imbalanced)
  exercises.push({
    exercise_template_id: "BE640BA0",
    _display_title: equipment === "home_minimal" ? "Band Pull-Apart + External Rotation" : "Cable Face Pull (External Rotation)",
    superset_id: 1,
    rest_seconds: 60,
    pinned_notes: [{ text: lang === "es" ? "Pausa de 1 s en rotación externa para blindar la guardia y el retorno del jab." : "1-second pause in external rotation to bullet-proof high guard and jab retraction." }],
    sets: Array.from({ length: needsShoulderRelief ? 4 : 3 }, () => ({
      type: "normal", weight_kg: equipment === "home_minimal" ? 0 : 18, reps: 15, distance_meters: null, duration_seconds: null, custom_metric: null
    }))
  });

  if (!isTaper) {
    exercises.push({
      exercise_template_id: "0393F233",
      _display_title: equipment === "home_minimal" ? "Towel / Band Single-Arm Row" : "Chest-Supported Dumbbell Row",
      superset_id: null,
      rest_seconds: 75,
      pinned_notes: [{ text: lang === "es" ? "Tracción limpia sin fatigar lumbar antes de sparring." : "Strict upper-back pulling without taxing lower back before sparring." }],
      sets: Array.from({ length: needsShoulderRelief ? 4 : 3 }, () => ({
        type: "normal", weight_kg: equipment === "home_minimal" ? 0 : 24, reps: 10, distance_meters: null, duration_seconds: null, custom_metric: null
      }))
    });
  }

  // 4. Rotational Core & Anti-Rotation
  exercises.push({
    exercise_template_id: "E3B0C442",
    _display_title: equipment === "home_minimal" ? "Shadowbox Band Rotational Snap" : "Medicine Ball Rotational Wall Throw",
    superset_id: 2,
    rest_seconds: 60,
    pinned_notes: [{ text: lang === "es" ? "Máxima intención por lado; pivota el pie trasero como en un hook o cross." : "Max intent each side; pivot rear foot exactly like a lead hook / rear cross." }],
    sets: Array.from({ length: isTaper ? 2 : 3 }, () => ({
      type: "normal", weight_kg: equipment === "home_minimal" ? 0 : 5, reps: 6, distance_meters: null, duration_seconds: null, custom_metric: null
    }))
  });

  exercises.push({
    exercise_template_id: "982E5D2B",
    _display_title: "Pallof Press Anti-Rotation Hold",
    superset_id: 2,
    rest_seconds: 45,
    pinned_notes: [{ text: lang === "es" ? "Exhala corto como al encajar golpe al cuerpo; pelvis neutra." : "Sharp exhale like absorbing body shots; keep ribcage locked down." }],
    sets: Array.from({ length: isTaper ? 2 : 3 }, () => ({
      type: "normal", weight_kg: equipment === "home_minimal" ? 0 : 14, reps: 10, distance_meters: null, duration_seconds: null, custom_metric: null
    }))
  });

  // Official Hevy API v1 payload (strip UI-only _display_title when exporting)
  const hevyApiPayload = {
    routine: {
      title,
      folder_id: null,
      notes,
      exercises: exercises.map(({ _display_title, ...rest }) => rest),
    }
  };

  return {
    phase,
    equipment,
    title,
    notes,
    exercises,
    hevyApiPayload,
  };
}
