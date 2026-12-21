import type { Exercise, Reward, Section, TargetUnit } from "./types";

export type ParseResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: string };

export function parseExercisesImport(raw: string): ParseResult<Exercise[]> {
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) {
      return { ok: false, error: "Övningar måste vara en icke-tom JSON-array." };
    }

    const data: Exercise[] = parsed.map((item, i) => {
      if (!item || typeof item.name !== "string" || !item.name.trim()) {
        throw new Error(`Övning #${i + 1} saknar namn.`);
      }

      const section: Section =
        item.section === "warmup" || item.section === "bonus" ? item.section : "main";
      const unit: TargetUnit = item.unit === "seconds" ? "seconds" : "reps";

      return {
        id: String(item.id ?? `ex-${i + 1}`),
        name: item.name.trim(),
        emoji: typeof item.emoji === "string" ? item.emoji : "🏋️",
        section,
        sets: Math.max(1, Number(item.sets) || 3),
        target: Math.max(1, Number(item.target) || 10),
        unit,
        restSeconds: Math.max(0, Number(item.restSeconds) || 45),
        focusCue: typeof item.focusCue === "string" ? item.focusCue : "",
        xpPerSet: Math.max(0, Number(item.xpPerSet) || 25),
        trackWeight: Boolean(item.trackWeight),
        defaultWeightKg:
          typeof item.defaultWeightKg === "number" && item.defaultWeightKg >= 0
            ? item.defaultWeightKg
            : undefined,
      };
    });

    return { ok: true, data };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Ogiltig JSON." };
  }
}

export function parseRewardsImport(raw: string): ParseResult<Reward[]> {
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) {
      return { ok: false, error: "Belöningar måste vara en icke-tom JSON-array." };
    }

    const data: Reward[] = parsed.map((item, i) => {
      if (!item || typeof item.title !== "string" || !item.title.trim()) {
        throw new Error(`Belöning #${i + 1} saknar titel.`);
      }

      return {
        id: String(item.id ?? `rew-${i + 1}`),
        title: item.title.trim(),
        emoji: typeof item.emoji === "string" ? item.emoji : "🎁",
        cost: Math.max(0, Number(item.cost) || 1),
        unlocked: Boolean(item.unlocked),
      };
    });

    return { ok: true, data };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Ogiltig JSON." };
  }
}