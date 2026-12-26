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
  onOpenAvatarPicker?: () => void;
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
    <>
      <div className="gq-card gq-hero">
        <button
          type="button"
          className="gq-mascot"
          onClick={onOpenAvatarPicker}
          title={onOpenAvatarPicker ? "Byt avatar" : undefined}
          style={{
            border: "2px solid rgba(202, 138, 4, 0.35)",
            cursor: onOpenAvatarPicker ? "pointer" : "default",
          }}
        >
          <AvatarIcon id={avatar} size={46} />
        </button>
        <div style={{ flex: 1 }}>
          <div style={{ fontWeight: 900, fontSize: 18, color: "#713f12" }}>
            Redo för dagens äventyr?
          </div>
          <div style={{ fontSize: 13, fontWeight: 700, color: "#854d0e" }}>
            Nivå {level} · {xpInLevel}/100 XP till nästa level
          </div>
          <div className="gq-xp-bar">
            <div className="gq-xp-fill" style={{ width: `${xpInLevel}%` }} />
          </div>
        </div>
      </div>

      <div className="gq-card">
        <div style={{ fontWeight: 900, fontSize: 15 }}>Hur känns energin idag?</div>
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
              className={`gq-mood-btn ${mood === m ? "active" : ""}`}
              onClick={() => onMoodChange(m)}
            >
              {label}
            </button>
          ))}
        </div>
        {mood === "seg" && (
          <div
            style={{
              marginTop: 10,
              fontSize: 13,
              fontWeight: 700,
              color: "#0f766e",
            }}
          >
            Inga problem! Idag räknas varje lugnt set som en vinst 💚
          </div>
        )}
      </div>

      <div className="gq-card">
        <div style={{ fontWeight: 900, fontSize: 16, marginBottom: 6 }}>
          Dagens pass ({exerciseCount} stationer)
        </div>
        <div style={{ fontSize: 13, color: "#64748b", marginBottom: 14 }}>
          Inga streck som straffar dig – varje avslutat pass ger +1 stämpel och +50 XP.
        </div>
        <button className="gq-btn-3d" onClick={onStartWorkout}>
          STARTA ÄVENTYRET 🚀
        </button>
      </div>
    </>
  );
}