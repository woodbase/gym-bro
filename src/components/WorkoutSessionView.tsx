import type { Exercise } from "../domain/types";

interface TimerProps {
  isRunning: boolean;
  remainingSeconds: number;
  totalSeconds: number;
  addSeconds: (delta: number) => void;
  skip: () => void;
}

interface WorkoutSessionViewProps {
  exercises: Exercise[];
  activeExIdx: number;
  doneSets: Record<string, boolean[]>;
  progressPct: number;
  showComplete: boolean;
  timer: TimerProps;
  lastWeights: Record<string, number>;
  sessionWeights: Record<string, number>;
  onSelectExercise: (idx: number) => void;
  onChangeWeight: (exerciseId: string, kg: number) => void;
  onToggleSet: (ex: Exercise, setIdx: number) => void;
  onNextExercise: () => void;
  onFinishWorkout: () => void;
  onGoToRewards: () => void;
}

export function WorkoutSessionView({
  exercises,
  activeExIdx,
  doneSets,
  progressPct,
  showComplete,
  timer,
  lastWeights,
  sessionWeights,
  onSelectExercise,
  onChangeWeight,
  onToggleSet,
  onNextExercise,
  onFinishWorkout,
  onGoToRewards,
}: WorkoutSessionViewProps) {
  if (showComplete) {
    return (
      <div className="gq-card" style={{ textAlign: "center", padding: "28px 20px" }}>
        <div style={{ fontSize: 64 }}>🏆</div>
        <h2 style={{ fontSize: 26, fontWeight: 900, margin: "10px 0 6px" }}>
          GRYMT JOBBAT!
        </h2>
        <p style={{ fontSize: 15, fontWeight: 700, color: "#475569", marginBottom: 18 }}>
          Du klarade dagens äventyr och fick <strong>+1 stämpel</strong> och{" "}
          <strong>+50 XP</strong>!
        </p>
        <button className="gq-btn-3d" onClick={onGoToRewards}>
          SE MINA BELÖNINGAR ⭐
        </button>
      </div>
    );
  }

  const activeEx = exercises[activeExIdx] || exercises[0];
  const activeDoneArr = doneSets[activeEx.id] || Array(activeEx.sets).fill(false);
  const activeWeight =
    sessionWeights[activeEx.id] ??
    lastWeights[activeEx.id] ??
    activeEx.defaultWeightKg ??
    0;
  const savedPreviousWeight = lastWeights[activeEx.id];

  return (
    <>
      <div className="gq-map">
        {exercises.map((ex, idx) => {
          const arr = doneSets[ex.id] || [];
          const allDone = arr.length === ex.sets && arr.every(Boolean);
          return (
            <button
              key={ex.id}
              className={`gq-node ${idx === activeExIdx ? "active" : ""} ${
                allDone ? "done" : ""
              }`}
              onClick={() => onSelectExercise(idx)}
              title={ex.name}
            >
              {allDone ? "✅" : ex.emoji}
            </button>
          );
        })}
      </div>

      <div style={{ fontSize: 12, fontWeight: 800, color: "#0f766e", marginBottom: 6 }}>
        Banans framsteg: {progressPct}%
      </div>
      <div className="gq-xp-bar" style={{ marginTop: 0, marginBottom: 14 }}>
        <div className="gq-xp-fill" style={{ width: `${progressPct}%` }} />
      </div>

      {timer.isRunning && (
        <div className="gq-timer-box">
          <div style={{ fontSize: 12, fontWeight: 800, opacity: 0.8 }}>
            VILA & ANDAS
          </div>
          <div className="gq-timer-num">{timer.remainingSeconds}s</div>
          <div className="gq-xp-bar">
            <div
              className="gq-xp-fill"
              style={{
                width: `${Math.min(
                  100,
                  (timer.remainingSeconds / Math.max(1, timer.totalSeconds)) * 100
                )}%`,
                background: "linear-gradient(90deg, #fde047, #fb923c)",
              }}
            />
          </div>
          <div className="gq-timer-actions">
            <button className="gq-mini-btn" onClick={() => timer.addSeconds(15)}>
              +15s
            </button>
            <button className="gq-mini-btn" onClick={timer.skip}>
              Hoppa över
            </button>
          </div>
        </div>
      )}

      <div className="gq-card">
        <div
          style={{
            fontSize: 12,
            fontWeight: 900,
            color: "#0284c7",
            textTransform: "uppercase",
          }}
        >
          {activeEx.section === "warmup"
            ? "Uppvärmning"
            : activeEx.section === "bonus"
            ? "Bonus / Bossfight"
            : "Huvuduppdrag"}
        </div>
        <div style={{ fontSize: 22, fontWeight: 900, marginTop: 4 }}>
          {activeEx.emoji} {activeEx.name}
        </div>
        <div style={{ fontSize: 14, fontWeight: 700, color: "#475569", marginTop: 6 }}>
          Mål: {activeEx.target} {activeEx.unit === "reps" ? "reps" : "sek"} per set
        </div>
        <div
          style={{
            marginTop: 10,
            background: "#f0fdf9",
            border: "2px solid #99f6e4",
            borderRadius: 14,
            padding: "10px 12px",
            fontSize: 13,
            fontWeight: 700,
            color: "#0f766e",
          }}
        >
          💡 {activeEx.focusCue}
        </div>

        {activeEx.trackWeight && (
          <div className="gq-kg-box">
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <span style={{ fontWeight: 900, fontSize: 13, color: "#854d0e" }}>
                ⚖️ Vikt (kg)
              </span>
              {savedPreviousWeight !== undefined && (
                <span style={{ fontSize: 12, fontWeight: 700, color: "#a16207" }}>
                  Senast: {savedPreviousWeight} kg
                </span>
              )}
            </div>
            <div className="gq-kg-row">
              <button
                className="gq-kg-step"
                onClick={() => onChangeWeight(activeEx.id, activeWeight - 2.5)}
              >
                -2.5
              </button>
              <input
                type="number"
                step="0.5"
                min="0"
                className="gq-kg-input"
                value={activeWeight}
                onChange={(e) =>
                  onChangeWeight(activeEx.id, parseFloat(e.target.value) || 0)
                }
              />
              <span style={{ fontWeight: 800, color: "#854d0e" }}>kg</span>
              <button
                className="gq-kg-step"
                onClick={() => onChangeWeight(activeEx.id, activeWeight + 2.5)}
              >
                +2.5
              </button>
            </div>
          </div>
        )}

        <div className="gq-set-grid">
          {Array.from({ length: activeEx.sets }).map((_, i) => {
            const isDone = activeDoneArr[i];
            return (
              <button
                key={i}
                className={`gq-set-btn ${isDone ? "done" : ""}`}
                onClick={() => onToggleSet(activeEx, i)}
              >
                {isDone ? "✔ Klart!" : `Set ${i + 1}`}
              </button>
            );
          })}
        </div>
      </div>

      <div style={{ display: "flex", gap: 10 }}>
        {activeExIdx < exercises.length - 1 ? (
          <button className="gq-btn-3d blue" onClick={onNextExercise}>
            Nästa station →
          </button>
        ) : (
          <button className="gq-btn-3d coral" onClick={onFinishWorkout}>
            KLAR MED PASSET! 🎉
          </button>
        )}
      </div>
    </>
  );
}