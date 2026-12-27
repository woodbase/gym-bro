import { useEffect, useMemo, useRef, useState } from "react";
import type { Exercise, Mood, Tab } from "./domain/types";
import { pickBoostComment } from "./domain/boosts";
import { useGymState } from "./hooks/useGymState";
import { useRestTimer } from "./hooks/useRestTimer";
import { PhoneFrame } from "./components/PhoneFrame";
import { HomeView } from "./components/HomeView";
import { WorkoutSessionView } from "./components/WorkoutSessionView";
import "./styles/gymQuest.css";

interface BoostBannerState {
  title: string;
  comment: string;
  xp: number;
}

export default function App() {
  const {
    state,
    dispatch,
    level,
    xpInLevel,
    setExerciseWeight,
    toggleSetDone,
    finishWorkout,
  } = useGymState();

  const [tab, setTab] = useState<Tab>("home");
  const [mood, setMood] = useState<Mood>("pigg");
  const [activeExIdx, setActiveExIdx] = useState(0);
  const [doneSets, setDoneSets] = useState<Record<string, boolean[]>>({});
  const [sessionWeights, setSessionWeights] = useState<Record<string, number>>({});
  const [showComplete, setShowComplete] = useState(false);

  const [boostBanner, setBoostBanner] = useState<BoostBannerState | null>(null);
  const lastBoostRef = useRef<string | undefined>(undefined);
  const bannerTimeoutRef = useRef<number | null>(null);

  const restTimer = useRestTimer();

  useEffect(() => {
    return () => {
      if (bannerTimeoutRef.current !== null) {
        window.clearTimeout(bannerTimeoutRef.current);
      }
    };
  }, []);

  const totalSets = useMemo(
    () => state.exercises.reduce((sum, ex) => sum + ex.sets, 0),
    [state.exercises]
  );

  const completedSets = useMemo(
    () =>
      Object.values(doneSets).reduce(
        (sum, arr) => sum + arr.filter(Boolean).length,
        0
      ),
    [doneSets]
  );

  const progressPct =
    totalSets > 0 ? Math.round((completedSets / totalSets) * 100) : 0;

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

  const handleStartWorkout = () => {
    setShowComplete(false);
    setActiveExIdx(0);
    setTab("workout");
  };

  const handleChangeWeight = (exerciseId: string, kg: number) => {
    const safeKg = Math.max(0, Math.round(kg * 2) / 2);
    setSessionWeights((prev) => ({ ...prev, [exerciseId]: safeKg }));
    setExerciseWeight(exerciseId, safeKg);
  };

  const handleToggleSet = (ex: Exercise, setIdx: number) => {
    const currentArr =
      doneSets[ex.id] ?? Array.from({ length: ex.sets }, () => false);
    const nextVal = !currentArr[setIdx];
    const nextArr = currentArr.map((v, idx) => (idx === setIdx ? nextVal : v));

    setDoneSets((prev) => ({ ...prev, [ex.id]: nextArr }));
    toggleSetDone(ex, setIdx, nextVal);

    if (nextVal) {
      restTimer.start(ex.restSeconds);
      const doneCount = nextArr.filter(Boolean).length;
      if (doneCount === ex.sets) {
        triggerBoostBanner(`Grymt jobbat! ${ex.name} klar!`, ex.xpPerSet);
      }
    }
  };

  const handleNextExercise = () => {
    restTimer.stop();
    setActiveExIdx((idx) => Math.min(idx + 1, state.exercises.length - 1));
  };

  const handleFinishWorkout = () => {
    restTimer.stop();
    finishWorkout(sessionWeights);
    setShowComplete(true);
    triggerBoostBanner("Passet slutfört! +1 stämpel", 50);
  };

  const handleResetSession = () => {
    restTimer.stop();
    setDoneSets({});
    setSessionWeights({});
    setActiveExIdx(0);
    setShowComplete(false);
    dispatch({ type: "RESET_SESSION_UI" });
  };

  return (
    <div className="gq-bg">
      <PhoneFrame>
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
                isRunning: restTimer.isRunning,
                remainingSeconds: restTimer.remainingSeconds,
                totalSeconds: restTimer.totalSeconds,
                onAddSeconds: restTimer.addSeconds,
                onSkip: restTimer.stop,
              }}
              lastWeights={state.lastWeights}
              sessionWeights={sessionWeights}
              onSelectExercise={(idx) => {
                restTimer.stop();
                setActiveExIdx(idx);
              }}
              onChangeWeight={handleChangeWeight}
              onToggleSet={handleToggleSet}
              onNextExercise={handleNextExercise}
              onFinishWorkout={handleFinishWorkout}
              onGoToRewards={() => {
                handleResetSession();
                setTab("rewards");
              }}
            />
          )}

          {tab === "rewards" && (
            <section className="gq-card">
              <div className="gq-section-title">Belöningar</div>
              <p className="gq-muted-copy">
                Du har {state.stamps} stämplar sparade.
              </p>
            </section>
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
      </PhoneFrame>
    </div>
  );
}
