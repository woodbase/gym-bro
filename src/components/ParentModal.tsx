import { useEffect, useRef, useState } from "react";
import type { Exercise, ParentTab, Reward, Section, TargetUnit } from "../domain/types";
import { parseExercisesImport, parseRewardsImport } from "../domain/validators";

interface ParentModalProps {
  exercises: Exercise[];
  rewards: Reward[];
  parentPin: string;
  hasCustomPin: boolean;
  onClose: () => void;
  onSaveExercises: (exercises: Exercise[]) => void;
  onSaveRewards: (rewards: Reward[]) => void;
  onSavePin: (newPin: string) => void;
}

const EMPTY_EXERCISE: Exercise = {
  id: "",
  name: "",
  emoji: "🏋️",
  section: "main",
  sets: 3,
  target: 10,
  unit: "reps",
  restSeconds: 45,
  focusCue: "",
  xpPerSet: 25,
  trackWeight: true,
  defaultWeightKg: 10,
};

function downloadJsonFile(filename: string, json: string) {
  const blob = new Blob([json], { type: "application/json;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

async function shareOrDownloadJson(filename: string, json: string): Promise<string> {
  const file = new File([json], filename, { type: "application/json" });
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    await navigator.share({ files: [file], title: filename });
    return `Delade ${filename}.`;
  }
  downloadJsonFile(filename, json);
  return `Laddade ner ${filename}.`;
}

export function ParentModal({
  exercises,
  rewards,
  parentPin,
  hasCustomPin,
  onClose,
  onSaveExercises,
  onSaveRewards,
  onSavePin,
}: ParentModalProps) {
  const [pinInput, setPinInput] = useState("");
  const [pinOk, setPinOk] = useState(false);
  const [parentTab, setParentTab] = useState<ParentTab>("exercises");
  const [showJsonEx, setShowJsonEx] = useState(false);
  const [showJsonRew, setShowJsonRew] = useState(false);

  const [exercisesJson, setExercisesJson] = useState(() =>
    JSON.stringify(exercises, null, 2)
  );
  const [rewardsJson, setRewardsJson] = useState(() =>
    JSON.stringify(rewards, null, 2)
  );
  const [msg, setMsg] = useState<{ text: string; ok: boolean } | null>(null);

  const exerciseFileInputRef = useRef<HTMLInputElement | null>(null);
  const rewardFileInputRef = useRef<HTMLInputElement | null>(null);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState<Exercise>(EMPTY_EXERCISE);

  const [newEmoji, setNewEmoji] = useState("🎁");
  const [newTitle, setNewTitle] = useState("");
  const [newCost, setNewCost] = useState(2);

  // Byte av PIN i Parent-fliken
  const [nextPin, setNextPin] = useState("");
  const [confirmPin, setConfirmPin] = useState("");

  useEffect(() => {
    setExercisesJson(JSON.stringify(exercises, null, 2));
  }, [exercises]);

  useEffect(() => {
    setRewardsJson(JSON.stringify(rewards, null, 2));
  }, [rewards]);

  const checkPin = () => {
    if (pinInput === parentPin) {
      setPinOk(true);
      setMsg(null);
    } else {
      setMsg({ text: "Fel PIN-kod.", ok: false });
    }
  };

  const handleSavePin = () => {
    const trimmed = nextPin.trim();
    if (trimmed.length < 4) {
      setMsg({ text: "Välj minst 4 tecken för PIN-koden.", ok: false });
      return;
    }
    if (trimmed !== confirmPin.trim()) {
      setMsg({ text: "PIN-koderna matchar inte.", ok: false });
      return;
    }
    onSavePin(trimmed);
    setNextPin("");
    setConfirmPin("");
    setMsg({ text: "Ny PIN-kod sparad.", ok: true });
  };

  const handleSaveExerciseForm = () => {
    const trimmed = draft.name.trim();
    if (!trimmed) {
      setMsg({ text: "Skriv ett namn på övningen.", ok: false });
      return;
    }

    const cleaned: Exercise = {
      ...draft,
      id: editingId ?? `ex-${Date.now()}`,
      name: trimmed,
      emoji: draft.emoji.trim() || "🏋️",
      sets: Math.max(1, Number(draft.sets) || 1),
      target: Math.max(1, Number(draft.target) || 1),
      restSeconds: Math.max(0, Number(draft.restSeconds) || 0),
      xpPerSet: draft.section === "bonus" ? 35 : draft.section === "warmup" ? 15 : 25,
      defaultWeightKg: draft.trackWeight
        ? Math.max(0, Number(draft.defaultWeightKg) || 0)
        : undefined,
    };

    const next = editingId
      ? exercises.map((ex) => (ex.id === editingId ? cleaned : ex))
      : [...exercises, cleaned];

    onSaveExercises(next);
    setEditingId(null);
    setDraft(EMPTY_EXERCISE);
    setMsg({
      text: editingId ? `Uppdaterade "${cleaned.name}".` : `Lade till "${cleaned.name}".`,
      ok: true,
    });
  };

  const handleEditExercise = (ex: Exercise) => {
    setEditingId(ex.id);
    setDraft({ ...ex });
    setMsg(null);
  };

  const handleDeleteExercise = (id: string) => {
    if (exercises.length <= 1) {
      setMsg({ text: "Passet måste ha minst en övning.", ok: false });
      return;
    }
    onSaveExercises(exercises.filter((e) => e.id !== id));
    if (editingId === id) {
      setEditingId(null);
      setDraft(EMPTY_EXERCISE);
    }
    setMsg({ text: "Övningen togs bort.", ok: true });
  };

  const handleMoveExercise = (idx: number, dir: -1 | 1) => {
    const targetIdx = idx + dir;
    if (targetIdx < 0 || targetIdx >= exercises.length) return;
    const next = [...exercises];
    [next[idx], next[targetIdx]] = [next[targetIdx], next[idx]];
    onSaveExercises(next);
  };

  const applyExercisesRaw = (raw: string, sourceLabel: string) => {
    const res = parseExercisesImport(raw);
    if (!res.ok) {
      setMsg({ text: res.error, ok: false });
      return;
    }
    onSaveExercises(res.data);
    setExercisesJson(JSON.stringify(res.data, null, 2));
    setMsg({ text: `Övningarna sparades (${sourceLabel}). Belöningar orörda.`, ok: true });
  };

  const applyRewardsRaw = (raw: string, sourceLabel: string) => {
    const res = parseRewardsImport(raw);
    if (!res.ok) {
      setMsg({ text: res.error, ok: false });
      return;
    }
    onSaveRewards(res.data);
    setRewardsJson(JSON.stringify(res.data, null, 2));
    setMsg({ text: `Belöningarna sparades (${sourceLabel}). Övningar orörda.`, ok: true });
  };

  const handleExerciseFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    const text = await file.text();
    applyExercisesRaw(text, file.name);
  };

  const handleRewardFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    const text = await file.text();
    applyRewardsRaw(text, file.name);
  };

  const handleShareExercises = async () => {
    try {
      const text = await shareOrDownloadJson("ovningar.json", exercisesJson);
      setMsg({ text, ok: true });
    } catch {
      setMsg({ text: "Delningen avbröts eller stöds inte här.", ok: false });
    }
  };

  const handleShareRewards = async () => {
    try {
      const text = await shareOrDownloadJson("beloningar.json", rewardsJson);
      setMsg({ text, ok: true });
    } catch {
      setMsg({ text: "Delningen avbröts eller stöds inte här.", ok: false });
    }
  };

  const handleAddQuickReward = () => {
    const trimmed = newTitle.trim();
    if (!trimmed) {
      setMsg({ text: "Skriv ett namn på belöningen först.", ok: false });
      return;
    }
    const next: Reward[] = [
      ...rewards,
      {
        id: `r-${Date.now()}`,
        title: trimmed,
        emoji: newEmoji.trim() || "🎁",
        cost: Math.max(1, Number(newCost) || 1),
        unlocked: false,
      },
    ];
    onSaveRewards(next);
    setNewTitle("");
    setMsg({ text: `Lade till "${trimmed}".`, ok: true });
  };

  const handleDeleteReward = (id: string) => {
    onSaveRewards(rewards.filter((r) => r.id !== id));
    setMsg({ text: "Belöningen togs bort.", ok: true });
  };

  return (
    <div className="gq-modal">
      <div className="gq-modal-card">
        <div style={{ fontWeight: 900, fontSize: 18, marginBottom: 4 }}>
          🔒 Föräldraläge
        </div>

        {!pinOk ? (
          <>
            <div style={{ fontSize: 13, color: "#64748b" }}>
              {hasCustomPin
                ? "Ange PIN-kod för att hantera program, belöningar och lösen."
                : "Ange PIN-kod för att hantera program, belöningar och lösen (standard: 1234)."}
            </div>
            <input
              className="gq-input"
              type="password"
              value={pinInput}
              onChange={(e) => setPinInput(e.target.value)}
              placeholder="PIN-kod"
            />
            {msg && (
              <div style={{ color: "#e11d48", fontSize: 13, fontWeight: 700, marginBottom: 8 }}>
                {msg.text}
              </div>
            )}
            <div style={{ display: "flex", gap: 8 }}>
              <button className="gq-btn-3d" onClick={checkPin}>
                Lås upp
              </button>
              <button className="gq-btn-3d blue" onClick={onClose}>
                Stäng
              </button>
            </div>
          </>
        ) : (
          <>
            <div className="gq-subtabs" style={{ gridTemplateColumns: "repeat(3, 1fr)" }}>
              <button
                className={`gq-subtab ${parentTab === "exercises" ? "active" : ""}`}
                onClick={() => {
                  setParentTab("exercises");
                  setMsg(null);
                }}
              >
                🏋️ Övningar
              </button>
              <button
                className={`gq-subtab ${parentTab === "rewards" ? "active" : ""}`}
                onClick={() => {
                  setParentTab("rewards");
                  setMsg(null);
                }}
              >
                🎁 Belöningar
              </button>
              <button
                className={`gq-subtab ${parentTab === "parent" ? "active" : ""}`}
                onClick={() => {
                  setParentTab("parent");
                  setMsg(null);
                }}
              >
                🔑 Parent
              </button>
            </div>

            {msg && (
              <div
                style={{
                  color: msg.ok ? "#0f766e" : "#e11d48",
                  fontSize: 13,
                  fontWeight: 700,
                  marginBottom: 8,
                }}
              >
                {msg.text}
              </div>
            )}

            {parentTab === "exercises" && (
              <>
                <div style={{ display: "flex", gap: 6, marginBottom: 10 }}>
                  <input
                    ref={exerciseFileInputRef}
                    type="file"
                    accept=".json,application/json"
                    style={{ display: "none" }}
                    onChange={handleExerciseFile}
                  />
                  <button
                    className="gq-relock-btn"
                    style={{ flex: 1, padding: "8px 6px", fontSize: 12 }}
                    onClick={() => exerciseFileInputRef.current?.click()}
                  >
                    📂 Ladda upp JSON
                  </button>
                  <button
                    className="gq-relock-btn"
                    style={{ flex: 1, padding: "8px 6px", fontSize: 12 }}
                    onClick={() => downloadJsonFile("ovningar.json", exercisesJson)}
                  >
                    ⬇ Spara fil
                  </button>
                  <button
                    className="gq-relock-btn"
                    style={{ flex: 1, padding: "8px 6px", fontSize: 12 }}
                    onClick={handleShareExercises}
                  >
                    📤 Skicka
                  </button>
                </div>

                <div
                  style={{
                    background: "#f8fafc",
                    border: "2px solid #e2e8f0",
                    borderRadius: 16,
                    padding: 12,
                    marginBottom: 12,
                  }}
                >
                  <div style={{ fontWeight: 900, fontSize: 13, marginBottom: 8 }}>
                    {editingId ? "✏️ Redigera övning" : "➕ Lägg till ny övning"}
                  </div>

                  <div style={{ display: "grid", gridTemplateColumns: "56px 1fr", gap: 6 }}>
                    <input
                      className="gq-input"
                      style={{ margin: 0, textAlign: "center" }}
                      value={draft.emoji}
                      onChange={(e) => setDraft({ ...draft, emoji: e.target.value })}
                      placeholder="🏋️"
                    />
                    <input
                      className="gq-input"
                      style={{ margin: 0 }}
                      value={draft.name}
                      onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                      placeholder="Namn (t.ex. Benpress)"
                    />
                  </div>

                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "1fr 1fr 1fr",
                      gap: 6,
                      marginTop: 6,
                    }}
                  >
                    <input
                      className="gq-input"
                      style={{ margin: 0 }}
                      type="number"
                      min={1}
                      value={draft.sets}
                      onChange={(e) =>
                        setDraft({ ...draft, sets: parseInt(e.target.value, 10) || 1 })
                      }
                      placeholder="Set"
                    />
                    <input
                      className="gq-input"
                      style={{ margin: 0 }}
                      type="number"
                      min={1}
                      value={draft.target}
                      onChange={(e) =>
                        setDraft({ ...draft, target: parseInt(e.target.value, 10) || 1 })
                      }
                      placeholder="Mål"
                    />
                    <select
                      className="gq-input"
                      style={{ margin: 0 }}
                      value={draft.unit}
                      onChange={(e) =>
                        setDraft({ ...draft, unit: e.target.value as TargetUnit })
                      }
                    >
                      <option value="reps">reps</option>
                      <option value="seconds">sek</option>
                    </select>
                  </div>

                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "1fr 1fr",
                      gap: 6,
                      marginTop: 6,
                    }}
                  >
                    <select
                      className="gq-input"
                      style={{ margin: 0 }}
                      value={draft.section}
                      onChange={(e) =>
                        setDraft({ ...draft, section: e.target.value as Section })
                      }
                    >
                      <option value="warmup">Uppvärmning</option>
                      <option value="main">Huvuduppdrag</option>
                      <option value="bonus">Bonus / Bossfight</option>
                    </select>
                    <input
                      className="gq-input"
                      style={{ margin: 0 }}
                      type="number"
                      min={0}
                      value={draft.restSeconds}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          restSeconds: parseInt(e.target.value, 10) || 0,
                        })
                      }
                      placeholder="Vila (sek)"
                    />
                  </div>

                  <input
                    className="gq-input"
                    style={{ margin: "6px 0" }}
                    value={draft.focusCue}
                    onChange={(e) => setDraft({ ...draft, focusCue: e.target.value })}
                    placeholder="Inställning / tips (t.ex. Säte: 7)"
                  />

                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: 8,
                      marginBottom: 8,
                    }}
                  >
                    <label style={{ fontSize: 13, fontWeight: 700, display: "flex", gap: 6 }}>
                      <input
                        type="checkbox"
                        checked={Boolean(draft.trackWeight)}
                        onChange={(e) =>
                          setDraft({ ...draft, trackWeight: e.target.checked })
                        }
                      />
                      Spåra vikt (kg)
                    </label>
                    {draft.trackWeight && (
                      <input
                        className="gq-input"
                        style={{ width: 88, margin: 0, padding: "6px 8px" }}
                        type="number"
                        step="0.5"
                        min={0}
                        value={draft.defaultWeightKg ?? 0}
                        onChange={(e) =>
                          setDraft({
                            ...draft,
                            defaultWeightKg: parseFloat(e.target.value) || 0,
                          })
                        }
                        placeholder="Start kg"
                      />
                    )}
                  </div>

                  <div style={{ display: "flex", gap: 6 }}>
                    <button
                      className="gq-btn-3d"
                      style={{ padding: "10px 12px", fontSize: 14 }}
                      onClick={handleSaveExerciseForm}
                    >
                      {editingId ? "Spara ändring" : "+ Lägg till övning"}
                    </button>
                    {editingId && (
                      <button
                        className="gq-btn-3d blue"
                        style={{ width: "auto", padding: "10px 12px", fontSize: 14 }}
                        onClick={() => {
                          setEditingId(null);
                          setDraft(EMPTY_EXERCISE);
                        }}
                      >
                        Avbryt
                      </button>
                    )}
                  </div>
                </div>

                <div style={{ display: "flex", flexDirection: "column", gap: 6, marginBottom: 12 }}>
                  {exercises.map((ex, idx) => (
                    <div
                      key={ex.id}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 6,
                        padding: "8px 10px",
                        borderRadius: 12,
                        border: "1.5px solid #e2e8f0",
                        background: "white",
                      }}
                    >
                      <span style={{ fontSize: 18 }}>{ex.emoji}</span>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontWeight: 800, fontSize: 13 }}>{ex.name}</div>
                        <div style={{ fontSize: 11, color: "#64748b" }}>
                          {ex.sets}×{ex.target} {ex.unit === "reps" ? "reps" : "sek"}
                          {ex.trackWeight ? " · kg" : ""}
                        </div>
                      </div>
                      <button className="gq-relock-btn" onClick={() => handleMoveExercise(idx, -1)}>
                        ↑
                      </button>
                      <button className="gq-relock-btn" onClick={() => handleMoveExercise(idx, 1)}>
                        ↓
                      </button>
                      <button className="gq-relock-btn" onClick={() => handleEditExercise(ex)}>
                        ✏️
                      </button>
                      <button className="gq-relock-btn" onClick={() => handleDeleteExercise(ex.id)}>
                        🗑
                      </button>
                    </div>
                  ))}
                </div>

                <button
                  className="gq-relock-btn"
                  style={{ width: "100%", padding: 8, marginBottom: 8 }}
                  onClick={() => setShowJsonEx((v) => !v)}
                >
                  {showJsonEx ? "Dölj JSON-text" : "Visa / klistra in JSON-text"}
                </button>

                {showJsonEx && (
                  <>
                    <textarea
                      className="gq-textarea"
                      value={exercisesJson}
                      onChange={(e) => setExercisesJson(e.target.value)}
                    />
                    <button
                      className="gq-btn-3d blue"
                      style={{ marginBottom: 8, padding: "10px 12px", fontSize: 14 }}
                      onClick={() => applyExercisesRaw(exercisesJson, "JSON-text")}
                    >
                      Spara från JSON-text
                    </button>
                  </>
                )}

                <button className="gq-btn-3d blue" onClick={onClose}>
                  Klar & stäng
                </button>
              </>
            )}

            {parentTab === "rewards" && (
              <>
                <div style={{ display: "flex", gap: 6, marginBottom: 10 }}>
                  <input
                    ref={rewardFileInputRef}
                    type="file"
                    accept=".json,application/json"
                    style={{ display: "none" }}
                    onChange={handleRewardFile}
                  />
                  <button
                    className="gq-relock-btn"
                    style={{ flex: 1, padding: "8px 6px", fontSize: 12 }}
                    onClick={() => rewardFileInputRef.current?.click()}
                  >
                    📂 Ladda upp JSON
                  </button>
                  <button
                    className="gq-relock-btn"
                    style={{ flex: 1, padding: "8px 6px", fontSize: 12 }}
                    onClick={() => downloadJsonFile("beloningar.json", rewardsJson)}
                  >
                    ⬇ Spara fil
                  </button>
                  <button
                    className="gq-relock-btn"
                    style={{ flex: 1, padding: "8px 6px", fontSize: 12 }}
                    onClick={handleShareRewards}
                  >
                    📤 Skicka
                  </button>
                </div>

                <div style={{ fontSize: 12, fontWeight: 700, color: "#475569", marginBottom: 4 }}>
                  Snabbtillägg:
                </div>
                <div className="gq-quick-add">
                  <input
                    className="gq-input"
                    style={{ margin: 0, textAlign: "center" }}
                    value={newEmoji}
                    onChange={(e) => setNewEmoji(e.target.value)}
                  />
                  <input
                    className="gq-input"
                    style={{ margin: 0 }}
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    placeholder="Ny belöning..."
                  />
                  <input
                    className="gq-input"
                    style={{ margin: 0, textAlign: "center" }}
                    type="number"
                    min={1}
                    value={newCost}
                    onChange={(e) => setNewCost(parseInt(e.target.value, 10) || 1)}
                  />
                </div>
                <button
                  className="gq-btn-3d"
                  style={{ marginBottom: 12, padding: "10px 12px", fontSize: 14 }}
                  onClick={handleAddQuickReward}
                >
                  + Lägg till belöning
                </button>

                <div style={{ display: "flex", flexDirection: "column", gap: 6, marginBottom: 12 }}>
                  {rewards.map((r) => (
                    <div
                      key={r.id}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 8,
                        padding: "8px 10px",
                        borderRadius: 12,
                        border: "1.5px solid #e2e8f0",
                        background: "white",
                      }}
                    >
                      <span style={{ fontSize: 18 }}>{r.emoji}</span>
                      <div style={{ flex: 1 }}>
                        <div style={{ fontWeight: 800, fontSize: 13 }}>{r.title}</div>
                        <div style={{ fontSize: 11, color: "#64748b" }}>
                          {r.cost} stämplar
                        </div>
                      </div>
                      <button className="gq-relock-btn" onClick={() => handleDeleteReward(r.id)}>
                        🗑
                      </button>
                    </div>
                  ))}
                </div>

                <button
                  className="gq-relock-btn"
                  style={{ width: "100%", padding: 8, marginBottom: 8 }}
                  onClick={() => setShowJsonRew((v) => !v)}
                >
                  {showJsonRew ? "Dölj JSON-text" : "Visa / klistra in JSON-text"}
                </button>

                {showJsonRew && (
                  <>
                    <textarea
                      className="gq-textarea"
                      value={rewardsJson}
                      onChange={(e) => setRewardsJson(e.target.value)}
                    />
                    <button
                      className="gq-btn-3d blue"
                      style={{ marginBottom: 8, padding: "10px 12px", fontSize: 14 }}
                      onClick={() => applyRewardsRaw(rewardsJson, "JSON-text")}
                    >
                      Spara från JSON-text
                    </button>
                  </>
                )}

                <button className="gq-btn-3d blue" onClick={onClose}>
                  Klar & stäng
                </button>
              </>
            )}

            {parentTab === "parent" && (
              <>
                <div
                  style={{
                    background: "#f8fafc",
                    border: "2px solid #e2e8f0",
                    borderRadius: 16,
                    padding: 12,
                    marginBottom: 12,
                  }}
                >
                  <div style={{ fontWeight: 900, fontSize: 14, marginBottom: 6 }}>
                    Byt PIN-kod
                  </div>
                  <div style={{ fontSize: 12, color: "#64748b", marginBottom: 8 }}>
                    {hasCustomPin
                      ? "Egen PIN-kod är aktiv."
                      : "Ingen egen PIN-kod satt ännu."}
                  </div>

                  <input
                    className="gq-input"
                    type="password"
                    value={nextPin}
                    onChange={(e) => setNextPin(e.target.value)}
                    placeholder="Ny PIN-kod (minst 4 tecken)"
                  />
                  <input
                    className="gq-input"
                    type="password"
                    value={confirmPin}
                    onChange={(e) => setConfirmPin(e.target.value)}
                    placeholder="Bekräfta ny PIN-kod"
                  />

                  <button
                    className="gq-btn-3d"
                    style={{ padding: "10px 12px", fontSize: 14 }}
                    onClick={handleSavePin}
                  >
                    Spara ny PIN-kod
                  </button>
                </div>

                <button className="gq-btn-3d blue" onClick={onClose}>
                  Klar & stäng
                </button>
              </>
            )}
          </>
        )}
      </div>
    </div>
  );
}