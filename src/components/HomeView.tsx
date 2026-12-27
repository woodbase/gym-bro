import { AvatarIcon } from "./AvatarIcon";
import type { Mood } from "../domain/types";

interface HomeViewProps {
  level: number;
  xpInLevel: number;
  exerciseCount: number;
  mood: Mood;
  avatar?: string;
  onMoodChange: (m: Mood) => void;
  onStartWorkout: () => void;
  onOpenAvatarPicker: () => void;
}

export function HomeView({
  level,
  xpInLevel,
  exerciseCount,
  mood,
  avatar,
  onMoodChange,
  onStartWorkout,
  onOpenAvatarPicker,
}: HomeViewProps) {
  return (
    <div className="gq-hud-wrap">
      <section className="gq-card gq-hero">
        <button
          type="button"
          className="gq-mascot"
          onClick={onOpenAvatarPicker}
          title="Byt avatar"
          aria-label="Byt avatar"
        >
          <AvatarIcon id={avatar} size={48} />
        </button>
        <div style={{ flex: 1 }}>
          <div className="gq-hero-title">Redo för dagens äventyr?</div>
          <div className="gq-hero-sub">
            Nivå {level} · {xpInLevel}/100 XP till nästa level
          </div>
          <div className="gq-progress-bar">
            <div className="gq-progress-fill" style={{ width: `${xpInLevel}%` }} />
          </div>
        </div>
      </section>

      <section className="gq-card">
        <div className="gq-section-title">Hur känns energin idag?</div>
        <div className="gq-mood-row">
          {(
            [
              ["pigg", "⚡ Pigg"],
              ["okej", "😊 Okej"],
              ["seg", "🐢 Seg"],
            ] as [Mood, string][]
          ).map(([m, label]) => (
            <button
              key={m}
              type="button"
              className={`gq-mood-btn ${mood === m ? "active" : ""}`}
              onClick={() => onMoodChange(m)}
            >
              {label}
            </button>
          ))}
        </div>
        {mood === "seg" && (
          <div className="gq-cue-box" style={{ marginTop: 12, marginBottom: 0 }}>
            Inga problem! Idag räknas varje lugnt set som en vinst 💚
          </div>
        )}
      </section>

      <section className="gq-card">
        <div className="gq-section-title">Dagens pass ({exerciseCount} stationer)</div>
        <p className="gq-muted-copy">
          Inga streck som straffar dig – varje avslutat pass ger +1 stämpel och +50 XP.
        </p>
        <button type="button" className="gq-next-station-btn" onClick={onStartWorkout}>
          STARTA ÄVENTYRET 🚀
        </button>
      </section>
    </div>
  );
}