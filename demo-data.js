/**
 * Realistic Hevy API v1 Demo Datasets for CornerMan AI
 * Strictly conforms to Hevy Public API OpenAPI 3.0.0 Workout schema.
 */

export const FIGHTER_PROFILES = {
  fight_camp: {
    id: "fight_camp",
    name: "Carlos 'El Rayo' Vega",
    tag: { en: "Fight Camp · 14 Days Out", es: "Campamento · A 14 días del combate" },
    stance: "Orthodox",
    weightClassKg: 72.5,
    daysToFight: 14,
    sparringRounds7d: 18,
    heavyBagMinutes7d: 95,
    nextSparringHours: 22,
    workouts: [
      {
        id: "w-fc-01",
        title: "Upper Push & Boxing Conditioning",
        start_time: "2026-12-20T17:30:00Z",
        end_time: "2026-12-20T18:40:00Z",
        exercises: [
          {
            index: 0,
            title: "Bench Press (Barbell)",
            exercise_template_id: "79D0BB3A",
            notes: "Felt tight in front delts after morning mitts.",
            sets: [
              { index: 0, type: "warmup", weight_kg: 60, reps: 8, rpe: 6 },
              { index: 1, type: "normal", weight_kg: 92.5, reps: 5, rpe: 8.5 },
              { index: 2, type: "normal", weight_kg: 95, reps: 5, rpe: 9 },
              { index: 3, type: "normal", weight_kg: 95, reps: 4, rpe: 9.5 },
              { index: 4, type: "normal", weight_kg: 90, reps: 5, rpe: 9 }
            ]
          },
          {
            index: 1,
            title: "Overhead Press (Barbell)",
            exercise_template_id: "7B8D84E8",
            notes: "Slight shoulder fatigue on last set.",
            sets: [
              { index: 0, type: "normal", weight_kg: 55, reps: 6, rpe: 8.5 },
              { index: 1, type: "normal", weight_kg: 57.5, reps: 5, rpe: 9 },
              { index: 2, type: "normal", weight_kg: 57.5, reps: 5, rpe: 9.5 }
            ]
          },
          {
            index: 2,
            title: "Incline Dumbbell Press",
            exercise_template_id: "07B38369",
            notes: "",
            sets: [
              { index: 0, type: "normal", weight_kg: 32, reps: 8, rpe: 8.5 },
              { index: 1, type: "normal", weight_kg: 32, reps: 8, rpe: 9 },
              { index: 2, type: "normal", weight_kg: 32, reps: 7, rpe: 9.5 }
            ]
          },
          {
            index: 3,
            title: "Pull Up",
            exercise_template_id: "1B2B1E7C",
            notes: "",
            sets: [
              { index: 0, type: "normal", weight_kg: 0, reps: 10, rpe: 7.5 },
              { index: 1, type: "normal", weight_kg: 0, reps: 9, rpe: 8 }
            ]
          }
        ]
      },
      {
        id: "w-fc-02",
        title: "Explosive Lower & Heavy Bag Finisher",
        start_time: "2026-12-18T18:00:00Z",
        end_time: "2026-12-18T19:15:00Z",
        exercises: [
          {
            index: 0,
            title: "Back Squat (Barbell)",
            exercise_template_id: "D04AC939",
            notes: "Heavy eccentric soreness next morning.",
            sets: [
              { index: 0, type: "warmup", weight_kg: 70, reps: 6, rpe: 6 },
              { index: 1, type: "normal", weight_kg: 120, reps: 5, rpe: 8.5 },
              { index: 2, type: "normal", weight_kg: 125, reps: 5, rpe: 9 },
              { index: 3, type: "normal", weight_kg: 125, reps: 5, rpe: 9.5 }
            ]
          },
          {
            index: 1,
            title: "Romanian Deadlift (Barbell)",
            exercise_template_id: "2B4B7310",
            notes: "",
            sets: [
              { index: 0, type: "normal", weight_kg: 100, reps: 6, rpe: 8 },
              { index: 1, type: "normal", weight_kg: 105, reps: 6, rpe: 8.5 }
            ]
          },
          {
            index: 2,
            title: "Seated Cable Row",
            exercise_template_id: "0393F233",
            notes: "",
            sets: [
              { index: 0, type: "normal", weight_kg: 65, reps: 10, rpe: 8 },
              { index: 1, type: "normal", weight_kg: 65, reps: 10, rpe: 8 }
            ]
          },
          {
            index: 3,
            title: "Plank",
            exercise_template_id: "C6C9B8A0",
            notes: "",
            sets: [
              { index: 0, type: "normal", weight_kg: null, reps: null, duration_seconds: 60, rpe: 7 },
              { index: 1, type: "normal", weight_kg: null, reps: null, duration_seconds: 60, rpe: 7.5 }
            ]
          }
        ]
      },
      {
        id: "w-fc-03",
        title: "Chest, Triceps & Speed Work",
        start_time: "2026-12-16T17:00:00Z",
        end_time: "2026-12-16T18:05:00Z",
        exercises: [
          {
            index: 0,
            title: "Push Up",
            exercise_template_id: "392887AA",
            notes: "Clapping explosive push ups.",
            sets: [
              { index: 0, type: "normal", weight_kg: 0, reps: 15, rpe: 7.5 },
              { index: 1, type: "normal", weight_kg: 0, reps: 15, rpe: 8 },
              { index: 2, type: "normal", weight_kg: 0, reps: 12, rpe: 8.5 }
            ]
          },
          {
            index: 1,
            title: "Dips (Weighted)",
            exercise_template_id: "6FCD7755",
            notes: "",
            sets: [
              { index: 0, type: "normal", weight_kg: 15, reps: 8, rpe: 8.5 },
              { index: 1, type: "normal", weight_kg: 15, reps: 8, rpe: 9 }
            ]
          },
          {
            index: 2,
            title: "Face Pull (Cable)",
            exercise_template_id: "BE640BA0",
            notes: "",
            sets: [
              { index: 0, type: "normal", weight_kg: 22, reps: 15, rpe: 7 },
              { index: 1, type: "normal", weight_kg: 22, reps: 15, rpe: 7.5 }
            ]
          }
        ]
      }
    ]
  },

  off_camp: {
    id: "off_camp",
    name: "Elena 'Iron Guard' Morales",
    tag: { en: "Off-Camp · Base Strength & Power", es: "Fuera de Campamento · Fuerza Base" },
    stance: "Southpaw",
    weightClassKg: 60.0,
    daysToFight: 56,
    sparringRounds7d: 6,
    heavyBagMinutes7d: 60,
    nextSparringHours: 72,
    workouts: [
      {
        id: "w-oc-01",
        title: "Posterior Chain & Rotational Core",
        start_time: "2026-12-20T10:00:00Z",
        end_time: "2026-12-20T11:10:00Z",
        exercises: [
          {
            index: 0,
            title: "Trap Bar Deadlift",
            exercise_template_id: "B923B230",
            notes: "Crisp bar speed on every rep.",
            sets: [
              { index: 0, type: "warmup", weight_kg: 65, reps: 5, rpe: 6 },
              { index: 1, type: "normal", weight_kg: 105, reps: 4, rpe: 7.5 },
              { index: 2, type: "normal", weight_kg: 110, reps: 4, rpe: 8 },
              { index: 3, type: "normal", weight_kg: 110, reps: 4, rpe: 8 }
            ]
          },
          {
            index: 1,
            title: "Bent Over Row (Barbell)",
            exercise_template_id: "55E6546F",
            notes: "",
            sets: [
              { index: 0, type: "normal", weight_kg: 52.5, reps: 8, rpe: 7.5 },
              { index: 1, type: "normal", weight_kg: 55, reps: 8, rpe: 8 },
              { index: 2, type: "normal", weight_kg: 55, reps: 8, rpe: 8 }
            ]
          },
          {
            index: 2,
            title: "Face Pull (Cable)",
            exercise_template_id: "BE640BA0",
            notes: "External rotation pause 1s.",
            sets: [
              { index: 0, type: "normal", weight_kg: 18, reps: 15, rpe: 7 },
              { index: 1, type: "normal", weight_kg: 18, reps: 15, rpe: 7 },
              { index: 2, type: "normal", weight_kg: 18, reps: 15, rpe: 7.5 }
            ]
          },
          {
            index: 3,
            title: "Pallof Press (Cable)",
            exercise_template_id: "982E5D2B",
            notes: "Anti-rotation core lock.",
            sets: [
              { index: 0, type: "normal", weight_kg: 15, reps: 12, rpe: 7 },
              { index: 1, type: "normal", weight_kg: 15, reps: 12, rpe: 7.5 },
              { index: 2, type: "normal", weight_kg: 15, reps: 12, rpe: 7.5 }
            ]
          }
        ]
      },
      {
        id: "w-oc-02",
        title: "Upper Balance & Landmine Torque",
        start_time: "2026-12-18T10:30:00Z",
        end_time: "2026-12-18T11:30:00Z",
        exercises: [
          {
            index: 0,
            title: "Landmine Press (Single Arm)",
            exercise_template_id: "A5AC6449",
            notes: "Explosive hip-to-fist drive.",
            sets: [
              { index: 0, type: "normal", weight_kg: 22.5, reps: 6, rpe: 7.5 },
              { index: 1, type: "normal", weight_kg: 25, reps: 6, rpe: 8 },
              { index: 2, type: "normal", weight_kg: 25, reps: 6, rpe: 8 }
            ]
          },
          {
            index: 1,
            title: "Pull Up",
            exercise_template_id: "1B2B1E7C",
            notes: "",
            sets: [
              { index: 0, type: "normal", weight_kg: 0, reps: 8, rpe: 7.5 },
              { index: 1, type: "normal", weight_kg: 0, reps: 8, rpe: 8 },
              { index: 2, type: "normal", weight_kg: 0, reps: 8, rpe: 8 }
            ]
          },
          {
            index: 2,
            title: "Medicine Ball Rotational Throw",
            exercise_template_id: "E3B0C442",
            notes: "Max intent per throw.",
            sets: [
              { index: 0, type: "normal", weight_kg: 5, reps: 6, rpe: 7 },
              { index: 1, type: "normal", weight_kg: 5, reps: 6, rpe: 7 },
              { index: 2, type: "normal", weight_kg: 5, reps: 6, rpe: 7 }
            ]
          }
        ]
      }
    ]
  },

  fight_week: {
    id: "fight_week",
    name: "Serafín 'Invicto' Camp — Taper",
    tag: { en: "Fight Week · 4 Days Out (Peak)", es: "Semana de Pelea · A 4 días (Pico)" },
    stance: "Orthodox",
    weightClassKg: 75.0,
    daysToFight: 4,
    sparringRounds7d: 4,
    heavyBagMinutes7d: 35,
    nextSparringHours: 96,
    workouts: [
      {
        id: "w-fw-01",
        title: "CNS Primer — Speed & Snap",
        start_time: "2026-12-20T11:00:00Z",
        end_time: "2026-12-20T11:40:00Z",
        exercises: [
          {
            index: 0,
            title: "Trap Bar Jump",
            exercise_template_id: "B923B230",
            notes: "Light 30% 1RM, peak velocity only.",
            sets: [
              { index: 0, type: "normal", weight_kg: 40, reps: 3, rpe: 6 },
              { index: 1, type: "normal", weight_kg: 40, reps: 3, rpe: 6 },
              { index: 2, type: "normal", weight_kg: 40, reps: 3, rpe: 6.5 }
            ]
          },
          {
            index: 1,
            title: "Medicine Ball Chest Pass",
            exercise_template_id: "E3B0C442",
            notes: "Snap and relax.",
            sets: [
              { index: 0, type: "normal", weight_kg: 4, reps: 5, rpe: 6 },
              { index: 1, type: "normal", weight_kg: 4, reps: 5, rpe: 6 }
            ]
          },
          {
            index: 2,
            title: "Band Pull Apart",
            exercise_template_id: "BE640BA0",
            notes: "Keep scapula fresh for guard.",
            sets: [
              { index: 0, type: "normal", weight_kg: 0, reps: 15, rpe: 6 },
              { index: 1, type: "normal", weight_kg: 0, reps: 15, rpe: 6 },
              { index: 2, type: "normal", weight_kg: 0, reps: 15, rpe: 6.5 }
            ]
          },
          {
            index: 3,
            title: "Dead Bug",
            exercise_template_id: "C6C9B8A0",
            notes: "Breathing + brace.",
            sets: [
              { index: 0, type: "normal", weight_kg: 0, reps: 10, rpe: 6 },
              { index: 1, type: "normal", weight_kg: 0, reps: 10, rpe: 6 }
            ]
          }
        ]
      }
    ]
  }
};
