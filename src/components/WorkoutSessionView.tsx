import type { Exercise } from "../domain/types";

interface TimerProps {
  isRunning: boolean;
  remainingSeconds: number;
  totalSeconds: number;
  onAddSeconds: (delta: number) => void;
  onSkip: () => void;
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
      <section className="gq-card gq-complete-card">
        <div style={{ fontSize: 60 }}>🏆</div>
        <h2 className="gq-complete-title">GRYMT JOBBAT!</h2>
        <p className="gq-muted-copy">
          Du klarade dagens äventyr och fick <strong>+1 stämpel</strong> och{" "}
          <strong>+50 XP</strong>!
        </p>
        <button type="button" className="gq-next-station-btn" onClick={onGoToRewards}>
          SE MINA BELÖNINGAR ⭐
        </button>
      </section>
    );
  }

  const activeEx = exercises[activeExIdx] || exercises[0];
  if (!activeEx) return null;

  const activeDoneArr = doneSets[activeEx.id] || Array(activeEx.sets).fill(false);
  const activeWeight =
    sessionWeights[activeEx.id] ??
    lastWeights[activeEx.id] ??
    activeEx.defaultWeightKg ??
    0;
  const savedPreviousWeight = lastWeights[activeEx.id];
  const timerPct =
    timer.totalSeconds > 0
      ? Math.max(0, Math.min(100, (timer.remainingSeconds / timer.totalSeconds) * 100))
      : 0;

  return (
    <div className="gq-hud-wrap">
      <section className="gq-card gq-map-card">
        <div className="gq-map-track">
          {exercises.map((ex, idx) => {
            const arr = doneSets[ex.id] || [];
            const allDone = arr.length === ex.sets && arr.every(Boolean);
            const shortName = ex.name.length > 10 ? `${ex.name.slice(0, 9)}…` : ex.name;

            return (
              <button
                key={ex.id}
                type="button"
                className={`gq-map-node ${idx === activeExIdx ? "active" : ""} ${
                  allDone ? "done" : ""
                }`}
                onClick={() => onSelectExercise(idx)}
                title={ex.name}
              >
                <span className="gq-map-dot">{allDone ? "✓" : idx + 1}</span>
                <span className="gq-map-label">{shortName}</span>
              </button>
            );
          })}
        </div>

        <div className="gq-map-progress-meta">Banans framsteg: {progressPct}%</div>
        <div className="gq-progress-bar">
          <div className="gq-progress-fill" style={{ width: `${progressPct}%` }} />
        </div>
      </section>

      {timer.isRunning && (
        <section className="gq-rest-card" aria-live="polite">
          <div className="gq-rest-eyebrow">VILA &amp; ANDAS</div>
          <div className="gq-rest-seconds">{timer.remainingSeconds}s</div>
          <div className="gq-rest-bar">
            <div className="gq-rest-bar-fill" style={{ width: `${timerPct}%` }} />
          </div>
          <div className="gq-rest-actions">
            <button type="button" className="gq-btn-rest" onClick={() => timer.onAddSeconds(15)}>
              +15s
            </button>
            <button type="button" className="gq-btn-rest" onClick={timer.onSkip}>
              Hoppa över
            </button>
          </div>
        </section>
      )}

      <section className="gq-card gq-mission-card">
        <div className="gq-mission-badge">
          {activeEx.section === "warmup"
            ? "UPPVÄRMNING"
            : activeEx.section === "bonus"
            ? "BONUS / BOSSFIGHT"
            : "HUVUDUPPDRAG"}
        </div>

        <h2 className="gq-mission-title">
          <span aria-hidden="true">{activeEx.emoji || "⚡"}</span> {activeEx.name}
        </h2>
        <p className="gq-mission-goal">
          Mål: {activeEx.target} {activeEx.unit === "reps" ? "reps" : "sek"} per set
        </p>

        {activeEx.focusCue && (
          <div className="gq-cue-box">💡 {activeEx.focusCue}</div>
        )}

        {activeEx.trackWeight && (
          <div className="gq-weight-row">
            <div className="gq-weight-meta">
              ⚖️ Vikt (kg)
              {savedPreviousWeight !== undefined && (
                <> · Senast: <strong>{savedPreviousWeight} kg</strong></>
              )}
            </div>
            <div className="gq-weight-controls">
              <button
                type="button"
                className="gq-weight-btn"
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
              <button
                type="button"
                className="gq-weight-btn"
                onClick={() => onChangeWeight(activeEx.id, activeWeight + 2.5)}
              >
                +2.5
              </button>
            </div>
          </div>
        )}

        <div className="gq-sets-grid">
          {Array.from({ length: activeEx.sets }).map((_, i) => {
            const isDone = !!activeDoneArr[i];
            return (
              <button
                key={i}
                type="button"
                className={`gq-set-capsule ${isDone ? "done" : ""}`}
                onClick={() => onToggleSet(activeEx, i)}
              >
                {isDone ? "✓ Klart!" : `Set ${i + 1}`}
              </button>
            );
          })}
        </div>
      </section>

      {activeExIdx < exercises.length - 1 ? (
        <button type="button" className="gq-next-station-btn" onClick={onNextExercise}>
          NÄSTA STATION →
        </button>
      ) : (
        <button
          type="button"
          className="gq-next-station-btn coral"
          onClick={onFinishWorkout}
        >
          KLAR MED PASSET! 🎉
        </button>
      )}
    </div>
  );
}
