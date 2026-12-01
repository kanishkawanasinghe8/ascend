/** Muscle map shared by the workout parser, the 3D body and the AI analysis. */
export const MUSCLES = {
  chest: { label: "Chest", group: "chest" },
  front_delts: { label: "Front shoulders", group: "shoulders" },
  side_delts: { label: "Side shoulders", group: "shoulders" },
  rear_delts: { label: "Rear shoulders", group: "shoulders" },
  biceps: { label: "Biceps", group: "arms" },
  triceps: { label: "Triceps", group: "arms" },
  forearms: { label: "Forearms", group: "arms" },
  abs: { label: "Abs", group: "core" },
  obliques: { label: "Obliques", group: "core" },
  traps: { label: "Traps", group: "back" },
  lats: { label: "Lats", group: "back" },
  upper_back: { label: "Upper back", group: "back" },
  lower_back: { label: "Lower back", group: "back" },
  glutes: { label: "Glutes", group: "legs" },
  quads: { label: "Quads", group: "legs" },
  hamstrings: { label: "Hamstrings", group: "legs" },
  adductors: { label: "Inner thighs", group: "legs" },
  calves: { label: "Calves", group: "legs" },
} as const;

export type Muscle = keyof typeof MUSCLES;
export const MUSCLE_KEYS = Object.keys(MUSCLES) as Muscle[];
export type Group = (typeof MUSCLES)[Muscle]["group"];

export const isMuscle = (m: string): m is Muscle => m in MUSCLES;

/** For entries saved before detailed muscles existed. */
export const GROUP_DEFAULT: Record<Group, Muscle[]> = {
  chest: ["chest"], back: ["lats", "upper_back"], shoulders: ["front_delts", "side_delts"],
  arms: ["biceps", "triceps"], legs: ["quads", "glutes", "hamstrings"], core: ["abs"],
};

type Pattern = { match: RegExp; name: string; primary: Muscle[]; secondary: Muscle[] };
const P = (match: RegExp, name: string, primary: Muscle[], secondary: Muscle[] = []): Pattern => ({ match, name, primary, secondary });

/** Ordered: more specific names first. */
const EXERCISES: Pattern[] = [
  P(/incline.*(bench|press|db|dumbbell)/, "Incline press", ["chest", "front_delts"], ["triceps"]),
  P(/decline.*(bench|press)/, "Decline press", ["chest"], ["triceps"]),
  P(/close.?grip.*bench/, "Close-grip bench press", ["triceps", "chest"], ["front_delts"]),
  P(/bench|chest press|floor press/, "Bench press", ["chest"], ["triceps", "front_delts"]),
  P(/pec ?deck|chest fly|flye?s?\b|cable cross|crossover/, "Chest fly", ["chest"], ["front_delts"]),
  P(/push.?ups?|press.?ups?/, "Push-up", ["chest"], ["triceps", "front_delts", "abs"]),
  P(/dips?\b/, "Dips", ["triceps", "chest"], ["front_delts"]),
  P(/romanian|rdl|stiff.?leg/, "Romanian deadlift", ["hamstrings", "glutes"], ["lower_back"]),
  P(/deadlift|dead lift/, "Deadlift", ["hamstrings", "glutes", "lower_back"], ["traps", "quads", "forearms", "upper_back"]),
  P(/pull.?ups?|chin.?ups?/, "Pull-up", ["lats"], ["biceps", "upper_back", "rear_delts"]),
  P(/pull.?downs?|lat pull/, "Lat pulldown", ["lats"], ["biceps", "upper_back"]),
  P(/face.?pull/, "Face pull", ["rear_delts", "upper_back"], ["traps"]),
  P(/reverse fly|rear delt/, "Rear delt fly", ["rear_delts"], ["upper_back"]),
  P(/\brows?\b|t.?bar|seated cable/, "Row", ["upper_back", "lats"], ["biceps", "rear_delts"]),
  P(/pull.?over/, "Pullover", ["lats"], ["chest", "triceps"]),
  P(/shrug/, "Shrug", ["traps"], ["forearms"]),
  P(/hyper.?extension|back extension|good.?morning/, "Back extension", ["lower_back"], ["glutes", "hamstrings"]),
  P(/lateral raise|side raise/, "Lateral raise", ["side_delts"], ["traps"]),
  P(/front raise/, "Front raise", ["front_delts"]),
  P(/upright row/, "Upright row", ["side_delts", "traps"]),
  P(/arnold|overhead press|shoulder press|military|\bohp\b/, "Shoulder press", ["front_delts", "side_delts"], ["triceps", "traps"]),
  P(/hammer/, "Hammer curl", ["biceps", "forearms"]),
  P(/wrist curl|forearm|farmer/, "Forearm work", ["forearms"], ["traps"]),
  P(/curls?\b/, "Biceps curl", ["biceps"], ["forearms"]),
  P(/skull|tricep|pushdown|push down|kickback|overhead extension|french press/, "Triceps extension", ["triceps"]),
  P(/front squat/, "Front squat", ["quads"], ["glutes", "abs"]),
  P(/split squat|bulgarian|lunge|step.?ups?/, "Lunge", ["quads", "glutes"], ["hamstrings", "adductors"]),
  P(/leg press|hack squat/, "Leg press", ["quads"], ["glutes", "adductors"]),
  P(/squat/, "Squat", ["quads", "glutes"], ["adductors", "hamstrings", "lower_back"]),
  P(/leg extension/, "Leg extension", ["quads"]),
  P(/leg curl|hamstring curl|nordic/, "Leg curl", ["hamstrings"], ["calves"]),
  P(/hip thrust|glute bridge|kickbacks? glute|glute/, "Hip thrust", ["glutes"], ["hamstrings"]),
  P(/adduct/, "Adductor machine", ["adductors"]),
  P(/abduct/, "Abductor machine", ["glutes"]),
  P(/calf|calves/, "Calf raise", ["calves"]),
  P(/russian twist|side plank|oblique|woodchop/, "Oblique work", ["obliques"], ["abs"]),
  P(/plank|crunch|sit.?ups?|leg raise|ab wheel|rollout|hollow|\babs?\b/, "Core work", ["abs"], ["obliques"]),
  P(/run|jog|sprint|treadmill/, "Running", ["quads", "calves", "hamstrings"], ["glutes"]),
  P(/cycl|bike/, "Cycling", ["quads"], ["calves", "glutes"]),
  P(/swim/, "Swimming", ["lats"], ["front_delts", "triceps"]),
];

export type ParsedExercise = {
  line: string;
  exercise: string;
  sets: number;
  reps: number;
  weight_kg: number;
  primary: Muscle[];
  secondary: Muscle[];
  recognised: boolean;
};

const round = (n: number, d = 2) => Math.round(n * 10 ** d) / 10 ** d;

/** Reads sets, reps and weight from one line of free text. */
export function readNumbers(line: string) {
  const text = line.toLowerCase().replace(/,/g, ".");
  let sets = 0, reps = 0, weight = 0;

  const sxr = text.match(/(\d+)\s*(?:sets?)?\s*[x×*]\s*(\d+)/) ?? text.match(/(\d+)\s*sets?\s*(?:of)?\s*(\d+)/);
  if (sxr) { sets = Number(sxr[1]); reps = Number(sxr[2]); }
  else {
    const s = text.match(/(\d+)\s*sets?/); const r = text.match(/(\d+)\s*reps?/);
    if (s) sets = Number(s[1]);
    if (r) reps = Number(r[1]);
  }
  const w = text.match(/(\d+(?:\.\d+)?)\s*(kg|kgs|kilos?|lbs?|pounds?)\b/) ?? text.match(/@\s*(\d+(?:\.\d+)?)/) ?? text.match(/\bat\s+(\d+(?:\.\d+)?)/);
  if (w) weight = Number(w[1]) * (w[2] && /lb|pound/.test(w[2]) ? 0.4536 : 1);

  return {
    sets: Math.min(50, Math.max(1, sets || 1)),
    reps: Math.min(200, Math.max(1, reps || 1)),
    weight_kg: Math.min(1000, round(weight)),
  };
}

function cleanName(line: string) {
  const name = line.replace(/^[-*•\d.)\s]+(?=[a-z])/i, "").split(/\s*(?:\d|@|:|–|-\s)/)[0].trim();
  return (name || line).replace(/\s+/g, " ").slice(0, 80);
}

export function splitLines(text: string) {
  return text.split(/\n|;/).map((l) => l.trim()).filter((l) => /[a-z]/i.test(l)).slice(0, 40);
}

export function parseLine(line: string): ParsedExercise {
  const lower = line.toLowerCase();
  const hit = EXERCISES.find((e) => e.match.test(lower));
  const typed = cleanName(line);
  const name = typed.length >= 3 ? typed.charAt(0).toUpperCase() + typed.slice(1) : hit?.name ?? typed;
  return {
    line, exercise: name, ...readNumbers(line),
    primary: hit?.primary ?? [], secondary: (hit?.secondary ?? []).filter((m) => !hit?.primary.includes(m)),
    recognised: Boolean(hit),
  };
}

/** Group used for the existing muscle_group column (first primary muscle). */
export const groupOf = (p: { primary: Muscle[] }): Group => (p.primary[0] ? MUSCLES[p.primary[0]].group : "core");

export type Load = Partial<Record<Muscle, number>>;

/** Sets per muscle: a primary muscle counts each set, a helper muscle counts half. */
export function muscleLoad(rows: { sets: number; primary_muscles?: string[] | null; secondary_muscles?: string[] | null; muscle_group: string }[]): Load {
  const load: Load = {};
  for (const r of rows) {
    let primary = (r.primary_muscles ?? []).filter(isMuscle);
    if (!primary.length) primary = GROUP_DEFAULT[r.muscle_group as Group] ?? [];
    for (const m of primary) load[m] = (load[m] ?? 0) + r.sets;
    for (const m of (r.secondary_muscles ?? []).filter(isMuscle)) {
      if (!primary.includes(m)) load[m] = (load[m] ?? 0) + r.sets / 2;
    }
  }
  return load;
}
