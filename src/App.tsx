import { useEffect, useMemo, useRef, useState } from "react";
import { AVATAR_OPTIONS, AvatarIcon } from "./components/AvatarIcon";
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

function NavIcon({ tab }: { tab: Tab }) {
  if (tab === "home") {
    return (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M3 10.5L12 3l9 7.5" />
        <path d="M5 9.5V20h14V9.5" />
      </svg>
    );
  }
  if (tab === "workout") {
    return (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M6.5 6.5v11" />
        <path d="M17.5 6.5v11" />
        <path d="M3 9v6" />
        <path d="M21 9v6" />
        <path d="M6.5 12h11" />
      </svg>
    );
  }
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3" y="8" width="18" height="4" rx="1" />
      <path d="M12 8v13" />
      <path d="M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7" />
      <path d="M7.5 8a2.5 2.5 0 0 1 0-5C11 3 12 8 12 8s1-5 4.5-5a2.5 2.5 0 0 1 0 5" />
    </svg>
  );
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
  const [showAvatarPicker, setShowAvatarPicker] = useState(false);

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

  const currentAvatar = state.avatar || "blue-shark";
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
              src="/gymbro.png"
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
              className="gq-avatar-btn"
              onClick={() => setShowAvatarPicker(true)}
              title="Byt avatar"
              aria-label="Byt avatar"
            >
              <AvatarIcon id={currentAvatar} size={26} />
            </button>
            <button
              type="button"
              className="gq-lock"
              onClick={() => setShowParent(true)}
              aria-label="Föräldraläge"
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

        <main className="gq-body">
          {tab === "home" && (
            <HomeView
              level={level}
              xpInLevel={xpInLevel}
              exerciseCount={state.exercises.length}
              mood={mood}
              avatar={currentAvatar}
              onMoodChange={setMood}
              onStartWorkout={handleStartWorkout}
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
          {(
            [
              ["home", "Hem"],
              ["workout", "Passet"],
              ["rewards", "Belöningar"],
            ] as [Tab, string][]
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              className={`gq-nav-btn ${tab === id ? "active" : ""}`}
              onClick={() => setTab(id)}
            >
              <NavIcon tab={id} />
              <span>{label}</span>
            </button>
          ))}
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
                    type="button"
                    className={`gq-avatar-option ${
                      currentAvatar === opt.id ? "active" : ""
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
              <button
                type="button"
                className="gq-btn"
                onClick={() => setShowAvatarPicker(false)}
              >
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