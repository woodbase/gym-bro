import { useEffect, useReducer } from "react";
import { PARENT_PIN } from "../domain/defaults";
import type { AppState, Exercise, Reward } from "../domain/types";

const STORAGE_KEY = "gym_quest_v3";
const LEGACY_KEY = "gym_quest_v2";

export type GymAction =
  | {
      type: "COMPLETE_SET";
      exerciseId: string;
      xpPerSet: number;
      trackWeight?: boolean;
      weightKg?: number;
      completedSetsInExercise: number;
    }
  | { type: "FINISH_WORKOUT" }
  | { type: "SET_WEIGHT"; exerciseId: string; weightKg: number }
  | { type: "IMPORT_EXERCISES"; exercises: Exercise[] }
  | { type: "IMPORT_REWARDS"; rewards: Reward[] }
  | { type: "UNLOCK_REWARD"; rewardId: string }
  | { type: "RELOCK_REWARD"; rewardId: string }
  | { type: "SET_PARENT_PIN"; pin: string }
  | { type: "SET_AVATAR"; avatar: string };

function migrateInitialState(
  fallbackExercises: Exercise[],
  fallbackRewards: Reward[]
): AppState {
  try {
    const v3 = localStorage.getItem(STORAGE_KEY);
    if (v3) {
      const parsed = JSON.parse(v3) as Partial<AppState>;
      return {
        schemaVersion: 3,
        xp: parsed.xp ?? 40,
        stamps: parsed.stamps ?? 1,
        completedWorkouts: parsed.completedWorkouts ?? 0,
        exercises: parsed.exercises?.length ? parsed.exercises : fallbackExercises,
        rewards: parsed.rewards?.length ? parsed.rewards : fallbackRewards,
        lastWeights: parsed.lastWeights ?? {},
        history: parsed.history ?? [],
        avatar:
          typeof parsed.avatar === "string" && parsed.avatar.length > 0
            ? parsed.avatar
            : "blue-shark",
        parentPin:
          typeof parsed.parentPin === "string" && parsed.parentPin.length > 0
            ? parsed.parentPin
            : PARENT_PIN,
        hasCustomPin: Boolean(parsed.hasCustomPin),
      };
    }

    const v2 = localStorage.getItem(LEGACY_KEY);
    if (v2) {
      const old = JSON.parse(v2);
      return {
        schemaVersion: 3,
        xp: old.xp ?? 40,
        stamps: old.stamps ?? 1,
        completedWorkouts: old.completedWorkouts ?? 0,
        exercises: old.exercises?.length ? old.exercises : fallbackExercises,
        rewards: old.rewards?.length ? old.rewards : fallbackRewards,
        lastWeights: old.lastWeights ?? {},
        history: [],
        avatar: "blue-shark",
        parentPin: PARENT_PIN,
        hasCustomPin: false,
      };
    }
  } catch {
    // fallback nedan
  }

  return {
    schemaVersion: 3,
    xp: 40,
    stamps: 1,
    completedWorkouts: 0,
    exercises: fallbackExercises,
    rewards: fallbackRewards,
    lastWeights: {},
    history: [],
    avatar: "blue-shark",
    parentPin: PARENT_PIN,
    hasCustomPin: false,
  };
}

function gymReducer(state: AppState, action: GymAction): AppState {
  switch (action.type) {
    case "SET_WEIGHT": {
      const kg = Math.max(0, Math.round(action.weightKg * 10) / 10);
      return {
        ...state,
        lastWeights: { ...state.lastWeights, [action.exerciseId]: kg },
      };
    }
    case "COMPLETE_SET": {
      const nextWeights =
        action.trackWeight && action.weightKg !== undefined
          ? { ...state.lastWeights, [action.exerciseId]: action.weightKg }
          : state.lastWeights;
      const nextHistory =
        action.trackWeight && action.weightKg !== undefined
          ? [
              ...state.history.slice(-199),
              {
                exerciseId: action.exerciseId,
                weightKg: action.weightKg,
                completedSets: action.completedSetsInExercise,
                date: new Date().toISOString(),
              },
            ]
          : state.history;

      return {
        ...state,
        xp: state.xp + action.xpPerSet,
        lastWeights: nextWeights,
        history: nextHistory,
      };
    }
    case "FINISH_WORKOUT":
      return {
        ...state,
        stamps: state.stamps + 1,
        xp: state.xp + 50,
        completedWorkouts: state.completedWorkouts + 1,
      };
    case "IMPORT_EXERCISES":
      return { ...state, exercises: action.exercises };
    case "IMPORT_REWARDS":
      return { ...state, rewards: action.rewards };
    case "UNLOCK_REWARD": {
      const target = state.rewards.find((r) => r.id === action.rewardId);
      if (!target || target.unlocked || state.stamps < target.cost) return state;
      return {
        ...state,
        stamps: state.stamps - target.cost,
        rewards: state.rewards.map((r) =>
          r.id === action.rewardId ? { ...r, unlocked: true } : r
        ),
      };
    }
    case "RELOCK_REWARD":
      return {
        ...state,
        rewards: state.rewards.map((r) =>
          r.id === action.rewardId ? { ...r, unlocked: false } : r
        ),
      };
    case "SET_PARENT_PIN":
      return {
        ...state,
        parentPin: action.pin,
        hasCustomPin: true,
      };
    case "SET_AVATAR":
      return {
        ...state,
        avatar: action.avatar,
      };
    default:
      return state;
  }
}

export function useGymState(
  defaultExercises: Exercise[],
  defaultRewards: Reward[]
) {
  const [state, dispatch] = useReducer(gymReducer, undefined, () =>
    migrateInitialState(defaultExercises, defaultRewards)
  );

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }, [state]);

  const setAvatar = (avatar: string) => {
    dispatch({ type: "SET_AVATAR", avatar });
  };

  return { state, dispatch, setAvatar };
}