import type { Reward } from "../domain/types";

interface RewardsViewProps {
  stamps: number;
  rewards: Reward[];
  onUnlock: (id: string) => void;
  onRelock: (id: string) => void;
}

export function RewardsView({
  stamps,
  rewards,
  onUnlock,
  onRelock,
}: RewardsViewProps) {
  return (
    <>
      <div className="gq-card" style={{ textAlign: "center" }}>
        <div style={{ fontSize: 14, fontWeight: 800, color: "#64748b" }}>
          Dina stämplar
        </div>
        <div style={{ fontSize: 40, fontWeight: 900, color: "#ca8a04" }}>
          ⭐ {stamps}
        </div>
      </div>

      {rewards.map((r) => (
        <div
          key={r.id}
          className="gq-card"
          style={{ display: "flex", alignItems: "center", gap: 12 }}
        >
          <div style={{ fontSize: 34 }}>{r.emoji}</div>
          <div style={{ flex: 1 }}>
            <div style={{ fontWeight: 900, fontSize: 16 }}>{r.title}</div>
            <div style={{ fontSize: 13, fontWeight: 700, color: "#64748b" }}>
              Kostar {r.cost} stämplar
            </div>
          </div>
          {r.unlocked ? (
            <div style={{ textAlign: "right" }}>
              <div style={{ fontWeight: 900, color: "#16a34a" }}>✅ Upplåst</div>
              <button className="gq-relock-btn" onClick={() => onRelock(r.id)}>
                Använd / Lås om
              </button>
            </div>
          ) : (
            <button
              className="gq-btn-3d blue"
              style={{ width: "auto", padding: "10px 14px", fontSize: 13 }}
              disabled={stamps < r.cost}
              onClick={() => onUnlock(r.id)}
            >
              Lås upp
            </button>
          )}
        </div>
      ))}
    </>
  );
}