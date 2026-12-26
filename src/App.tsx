import { useEffect, useRef, useState } from "react";
import { AVATAR_OPTIONS, AvatarIcon } from "./components/AvatarIcon";
import { HomeView } from "./components/HomeView";
import { ParentModal } from "./components/ParentModal";
import { RewardsView } from "./components/RewardsView";
import { WorkoutSessionView } from "./components/WorkoutSessionView";
import { DEFAULT_EXERCISES, DEFAULT_REWARDS } from "./domain/defaults";
import type { Exercise, Mood, Tab } from "./domain/types";
import { useGymState } from "./hooks/useGymState";
import { useRestTimer } from "./hooks/useRestTimer";
import "./styles/gymQuest.css";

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
  const [xpPop, setXpPop] = useState<string | null>(null);
  const [showParent, setShowParent] = useState(false);
  const [showAvatarPicker, setShowAvatarPicker] = useState(false);

  const xpPopTimer = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (xpPopTimer.current) window.clearTimeout(xpPopTimer.current);
    };
  }, []);

  const level = Math.floor(state.xp / 100) + 1;
  const xpInLevel = state.xp % 100;

  const triggerXpPop = (text: string) => {
    setXpPop(text);
    if (xpPopTimer.current) window.clearTimeout(xpPopTimer.current);
    xpPopTimer.current = window.setTimeout(() => setXpPop(null), 1100);
  };

  const triggerConfetti = (ms = 2400) => {
    setShowConfetti(true);
    window.setTimeout(() => setShowConfetti(false), ms);
  };

  const startWorkout = () => {
    const initialWeights: Record<string, number> = {};
    for (const ex of state.exercises) {
      if (ex.trackWeight) {
        initialWeights[ex.id] = state.lastWeights[ex.id] ?? ex.defaultWeightKg ?? 0;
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
    const safeKg = Math.max(0, Number.isFinite(kg) ? Math.round(kg * 10) / 10 : 0);
    setSessionWeights((prev) => ({ ...prev, [exerciseId]: safeKg }));
    dispatch({ type: "SET_WEIGHT", exerciseId, weightKg: safeKg });
  };

  const handleToggleSet = (ex: Exercise, setIdx: number) => {
    const prevArr = doneSets[ex.id] || Array(ex.sets).fill(false);
    const nextArr = [...prevArr];
    const nowDone = !nextArr[setIdx];
    nextArr[setIdx] = nowDone;
    setDoneSets({ ...doneSets, [ex.id]: nextArr });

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
      triggerXpPop(`+${ex.xpPerSet} XP`);
      timer.start(ex.restSeconds);
    }
  };

  const handleFinishWorkout = () => {
    timer.skip();
    setShowComplete(true);
    triggerConfetti(3200);
    if (navigator.vibrate) navigator.vibrate([80, 40, 80, 40, 160]);
    dispatch({ type: "FINISH_WORKOUT" });
  };

  const totalSets = state.exercises.reduce((acc, e) => acc + e.sets, 0);
  const completedSetsCount = Object.values(doneSets).flat().filter(Boolean).length;
  const progressPct =
    totalSets > 0 ? Math.round((completedSetsCount / totalSets) * 100) : 0;

  return (
    <div className="gq-bg">
      <div className="gq-phone">
        {xpPop && <div className="gq-xp-pop">{xpPop} ✨</div>}

        {showConfetti && (
          <div className="gq-confetti">
            {Array.from({ length: 28 }).map((_, i) => (
              <span
                key={i}
                style={{
                  left: `${(i * 3.7) % 100}%`,
                  background: ["#fde047", "#14b8a6", "#fb7185", "#38bdf8", "#a855f7"][
                    i % 5
                  ],
                  animationDelay: `${(i % 7) * 0.12}s`,
                }}
              />
            ))}
          </div>
        )}

        <header className="gq-header">
          <div className="gq-brand">
            <img src="/gymbro.png" alt="Gym Bro" className="gq-brand-icon" /> Gym Bro
          </div>
          <div className="gq-stats">
            <button
              className="gq-avatar-btn"
              onClick={() => setShowAvatarPicker(true)}
              title="Byt avatar"
            >
              <AvatarIcon id={state.avatar} size={28} />
            </button>
            <div className="gq-pill">⭐ {state.stamps}</div>
            <div className="gq-pill">Lv {level}</div>
            <button
              className="gq-lock"
              onClick={() => setShowParent(true)}
              title="Föräldraläge"
            >
              🔒
            </button>
          </div>
        </header>

        <main className="gq-body">
          {tab === "home" && (
            <HomeView
              level={level}
              xpInLevel={xpInLevel}
              exerciseCount={state.exercises.length}
              mood={mood}
              avatar={state.avatar}
              onMoodChange={setMood}
              onStartWorkout={startWorkout}
              onOpenAvatarPicker={() => setShowAvatarPicker(true)}
            />
          )}

          {tab === "workout" && (
            <WorkoutSessionView
              exercises={state.exercises}
              activeExIdx={activeExIdx}
              doneSets={doneSets}
              progressPct={progressPct}
              showComplete={showComplete}
              timer={timer}
              lastWeights={state.lastWeights}
              sessionWeights={sessionWeights}
              onSelectExercise={setActiveExIdx}
              onChangeWeight={handleChangeWeight}
              onToggleSet={handleToggleSet}
              onNextExercise={() =>
                setActiveExIdx((i) => Math.min(state.exercises.length - 1, i + 1))
              }
              onFinishWorkout={handleFinishWorkout}
              onGoToRewards={() => setTab("rewards")}
            />
          )}

          {tab === "rewards" && (
            <RewardsView
              stamps={state.stamps}
              rewards={state.rewards}
              onUnlock={(id) => {
                dispatch({ type: "UNLOCK_REWARD", rewardId: id });
                triggerConfetti(2200);
              }}
              onRelock={(id) => dispatch({ type: "RELOCK_REWARD", rewardId: id })}
            />
          )}
        </main>

        <nav className="gq-nav">
          <button
            className={`gq-nav-btn ${tab === "home" ? "active" : ""}`}
            onClick={() => setTab("home")}
          >
            <span style={{ fontSize: 20 }}>🏠</span>
            Hem
          </button>
          <button
            className={`gq-nav-btn ${tab === "workout" ? "active" : ""}`}
            onClick={() => setTab("workout")}
          >
            <span style={{ fontSize: 20 }}>🗺️</span>
            Passet
          </button>
          <button
            className={`gq-nav-btn ${tab === "rewards" ? "active" : ""}`}
            onClick={() => setTab("rewards")}
          >
            <span style={{ fontSize: 20 }}>🎁</span>
            Belöningar
          </button>
        </nav>

        {showAvatarPicker && (
          <div
            className="gq-modal-backdrop"
            onClick={() => setShowAvatarPicker(false)}
          >
            <div className="gq-modal" onClick={(e) => e.stopPropagation()}>
              <h3>Välj din avatar</h3>
              <div className="gq-avatar-grid">
                {AVATAR_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    className={`gq-avatar-option ${
                      state.avatar === opt.id ? "active" : ""
                    }`}
                    onClick={() => {
                      dispatch({ type: "SET_AVATAR", avatar: opt.id });
                      setShowAvatarPicker(false);
                    }}
                  >
                    <AvatarIcon id={opt.id} size={44} />
                    <span>{opt.label}</span>
                  </button>
                ))}
              </div>
              <button className="gq-btn" onClick={() => setShowAvatarPicker(false)}>
                Stäng
              </button>
            </div>
          </div>
        )}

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
            onSaveRewards={(rewards) => dispatch({ type: "IMPORT_REWARDS", rewards })}
            onSavePin={(pin) => dispatch({ type: "SET_PARENT_PIN", pin })}
          />
        )}
      </div>
    </div>
  );
}