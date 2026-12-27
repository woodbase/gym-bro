import { useEffect, useMemo, useRef, useState } from "react";
import { HomeView } from "./components/HomeView";
import { ParentModal } from "./components/ParentModal";
import { RewardsView } from "./components/RewardsView";
import { WorkoutSessionView } from "./components/WorkoutSessionView";
import { pickBoostComment } from "./domain/boosts";
import { DEFAULT_EXERCISES, DEFAULT_REWARDS } from "./domain/defaults";
import type { Exercise, Mood, Tab } from "./domain/types";
import { useGymState } from "./hooks/useGymState";
import { useRestTimer } from "./hooks/useRestTimer";
import "./styles/gymQuest.css";

interface BoostBannerState {
  title: string;
  comment: string;
  xp: number;
}

export default function App() {
  const { state, dispatch } = useGymState(DEFAULT_EXERCISES, DEFAULT_REWARDS);
  const timer = useRestTimer();

  const [tab, setTab] = useState<Tab>("home");
  const [mood, setMood] = useState<Mood>("pigg");
  const [activeExIdx, setActiveExIdx] = useState(0);
  const [doneSets, setDoneSets] = useState<Record<string, boolean[]>>({});
  const [sessionWeights, setSessionWeights] = useState<Record<string, number>>({});
  const [showComplete, setShowComplete] = useState(false);
  const [showConfetti, setShowConfetti] = useState(false);
  const [showParent, setShowParent] = useState(false);

  const [boostBanner, setBoostBanner] = useState<BoostBannerState | null>(null);
  const lastBoostRef = useRef<string | undefined>(undefined);
  const bannerTimeoutRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (bannerTimeoutRef.current !== null) {
        window.clearTimeout(bannerTimeoutRef.current);
      }
    };
  }, []);

  const level = Math.floor(state.xp / 100) + 1;
  const xpInLevel = state.xp % 100;

  const totalSets = useMemo(
    () => state.exercises.reduce((sum, ex) => sum + ex.sets, 0),
    [state.exercises]
  );

  const completedSetsCount = useMemo(
    () => Object.values(doneSets).flat().filter(Boolean).length,
    [doneSets]
  );

  const progressPct =
    totalSets > 0 ? Math.round((completedSetsCount / totalSets) * 100) : 0;

  const triggerBoostBanner = (title: string, xp: number) => {
    const comment = pickBoostComment(lastBoostRef.current);
    lastBoostRef.current = comment;
    setBoostBanner({ title, comment, xp });

    if (bannerTimeoutRef.current !== null) {
      window.clearTimeout(bannerTimeoutRef.current);
    }
    bannerTimeoutRef.current = window.setTimeout(() => {
      setBoostBanner(null);
    }, 5500);
  };

  const triggerConfetti = (ms = 2400) => {
    setShowConfetti(true);
    window.setTimeout(() => setShowConfetti(false), ms);
  };

  const handleStartWorkout = () => {
    const initialWeights: Record<string, number> = {};
    for (const ex of state.exercises) {
      if (ex.trackWeight) {
        initialWeights[ex.id] =
          state.lastWeights[ex.id] ?? ex.defaultWeightKg ?? 0;
      }
    }
    setSessionWeights(initialWeights);
    setDoneSets({});
    setActiveExIdx(0);
    setShowComplete(false);
    timer.skip();
    setTab("workout");
  };

  const handleChangeWeight = (exerciseId: string, kg: number) => {
    const safeKg = Math.max(
      0,
      Number.isFinite(kg) ? Math.round(kg * 10) / 10 : 0
    );
    setSessionWeights((prev) => ({ ...prev, [exerciseId]: safeKg }));
    dispatch({ type: "SET_WEIGHT", exerciseId, weightKg: safeKg });
  };

  const handleToggleSet = (ex: Exercise, setIdx: number) => {
    const prevArr = doneSets[ex.id] || Array(ex.sets).fill(false);
    const nextArr = [...prevArr];
    const nowDone = !nextArr[setIdx];
    nextArr[setIdx] = nowDone;
    setDoneSets((prev) => ({ ...prev, [ex.id]: nextArr }));

    if (nowDone) {
      if (navigator.vibrate) navigator.vibrate(40);
      const weightKg =
        sessionWeights[ex.id] ?? state.lastWeights[ex.id] ?? ex.defaultWeightKg ?? 0;
      const completedCount = nextArr.filter(Boolean).length;

      dispatch({
        type: "COMPLETE_SET",
        exerciseId: ex.id,
        xpPerSet: ex.xpPerSet,
        trackWeight: ex.trackWeight,
        weightKg,
        completedSetsInExercise: completedCount,
      });

      timer.start(ex.restSeconds);

      if (completedCount === ex.sets) {
        triggerBoostBanner(`Grymt jobbat! ${ex.name} klar!`, ex.xpPerSet);
      }
    }
  };

  const handleNextExercise = () => {
    timer.skip();
    setActiveExIdx((idx) => Math.min(idx + 1, state.exercises.length - 1));
  };

  const handleFinishWorkout = () => {
    timer.skip();
    setShowComplete(true);
    triggerConfetti(3200);
    if (navigator.vibrate) navigator.vibrate([80, 40, 80, 40, 160]);
    dispatch({ type: "FINISH_WORKOUT" });
    triggerBoostBanner("Passet slutfört! +1 stämpel", 50);
  };

  const handleGoToRewards = () => {
    timer.skip();
    setDoneSets({});
    setSessionWeights({});
    setActiveExIdx(0);
    setShowComplete(false);
    setTab("rewards");
  };

  return (
    <div className="gq-bg">
      <div className="gq-phone">
        {showConfetti && <div className="gq-confetti" aria-hidden="true" />}

        <header className="gq-header">
          <div className="gq-brand">
            <img
              src="/gym-bro-icon.jpg"
              alt="Gym Bro"
              className="gq-brand-icon"
            />
            <span>Gym Bro</span>
          </div>
          <div className="gq-stats">
            <div className="gq-pill">⭐ {state.stamps}</div>
            <div className="gq-pill">Lv {level}</div>
            <button
              type="button"
              className="gq-pill"
              onClick={() => setShowParent(true)}
            >
              🔒
            </button>
          </div>
        </header>

        {boostBanner && (
          <div className="gq-boost-banner" role="status">
            <div>
              <div className="gq-boost-title">🔥 {boostBanner.title}</div>
              <div className="gq-boost-sub">
                {boostBanner.comment} <strong>+{boostBanner.xp} XP</strong>
              </div>
            </div>
            <button
              type="button"
              className="gq-boost-close"
              aria-label="Stäng"
              onClick={() => setBoostBanner(null)}
            >
              ×
            </button>
          </div>
        )}

        <main className="gq-main">
          {tab === "home" && (
            <HomeView
              level={level}
              xpInLevel={xpInLevel}
              exerciseCount={state.exercises.length}
              mood={mood}
              onMoodChange={setMood}
              onStartWorkout={handleStartWorkout}
            />
          )}

          {tab === "workout" && (
            <WorkoutSessionView
              exercises={state.exercises}
              activeExIdx={activeExIdx}
              doneSets={doneSets}
              progressPct={progressPct}
              showComplete={showComplete}
              timer={{
                isRunning: timer.isRunning,
                remainingSeconds: timer.remainingSeconds,
                totalSeconds: timer.totalSeconds,
                onAddSeconds: timer.addSeconds,
                onSkip: timer.skip,
              }}
              lastWeights={state.lastWeights}
              sessionWeights={sessionWeights}
              onSelectExercise={(idx) => {
                timer.skip();
                setActiveExIdx(idx);
              }}
              onChangeWeight={handleChangeWeight}
              onToggleSet={handleToggleSet}
              onNextExercise={handleNextExercise}
              onFinishWorkout={handleFinishWorkout}
              onGoToRewards={handleGoToRewards}
            />
          )}

          {tab === "rewards" && (
            <RewardsView
              stamps={state.stamps}
              rewards={state.rewards}
              onUnlock={(id) => dispatch({ type: "UNLOCK_REWARD", rewardId: id })}
              onRelock={(id) => dispatch({ type: "RELOCK_REWARD", rewardId: id })}
            />
          )}
        </main>

        <nav className="gq-nav" aria-label="Huvudmeny">
          <button
            type="button"
            className={tab === "home" ? "active" : ""}
            onClick={() => setTab("home")}
          >
            Hem
          </button>
          <button
            type="button"
            className={tab === "workout" ? "active" : ""}
            onClick={() => setTab("workout")}
          >
            Passet
          </button>
          <button
            type="button"
            className={tab === "rewards" ? "active" : ""}
            onClick={() => setTab("rewards")}
          >
            Belöningar
          </button>
        </nav>

        {showParent && (
          <ParentModal
            exercises={state.exercises}
            rewards={state.rewards}
            parentPin={state.parentPin}
            hasCustomPin={state.hasCustomPin}
            onClose={() => setShowParent(false)}
            onSaveExercises={(exercises) => {
              dispatch({ type: "IMPORT_EXERCISES", exercises });
              setSessionWeights({});
              setActiveExIdx(0);
            }}
            onSaveRewards={(rewards) =>
              dispatch({ type: "IMPORT_REWARDS", rewards })
            }
            onSavePin={(pin) => dispatch({ type: "SET_PARENT_PIN", pin })}
          />
        )}
      </div>
    </div>
  );
}