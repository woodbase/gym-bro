export type Section = "warmup" | "main" | "bonus";
export type TargetUnit = "reps" | "seconds";
export type Mood = "pigg" | "okej" | "seg";
export type Tab = "home" | "workout" | "rewards";
export type ParentTab = "exercises" | "rewards" | "parent";

export interface Exercise {
  id: string;
  name: string;
  emoji: string;
  section: Section;
  sets: number;
  target: number;
  unit: TargetUnit;
  restSeconds: number;
  focusCue: string;
  xpPerSet: number;
  trackWeight?: boolean;
  defaultWeightKg?: number;
}

export interface Reward {
  id: string;
  title: string;
  emoji: string;
  cost: number;
  unlocked: boolean;
}

export interface SessionWeightEntry {
  exerciseId: string;
  weightKg: number;
  completedSets: number;
  date: string;
}

export interface AppState {
  schemaVersion: 3;
  xp: number;
  stamps: number;
  completedWorkouts: number;
  exercises: Exercise[];
  rewards: Reward[];
  lastWeights: Record<string, number>;
  history: SessionWeightEntry[];
  parentPin: string;
  hasCustomPin: boolean;
  avatar?: string
}