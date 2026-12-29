export type AvatarId =
  | "buff-shark"
  | "blue-shark"
  | "flex"
  | "lightning"
  | "trophy"
  | "cat"
  | "rocket";

export const AVATAR_OPTIONS: { id: AvatarId; label: string }[] = [
  { id: "buff-shark", label: "Gym-haj" },
  { id: "blue-shark", label: "Blå haj" },
  { id: "flex", label: "Styrka" },
  { id: "lightning", label: "Blixt" },
  { id: "trophy", label: "Pokal" },
  { id: "cat", label: "Katt" },
  { id: "rocket", label: "Raket" },
];

export function AvatarIcon({ id, size = 32 }: { id?: string; size?: number }) {
  if (id === "buff-shark") {
    return (
      <img
        src="/gymbro.png"
        alt="Gym-haj"
        width={size}
        height={size}
        style={{
          width: size,
          height: size,
          borderRadius: "24%",
          objectFit: "cover",
          display: "block",
        }}
      />
    );
  }

  if (id === "blue-shark") {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-label="Blå haj"
      >
        <circle cx="32" cy="32" r="30" fill="#e0f2fe" />
        {/* Ryggfena */}
        <path d="M28 16 C32 8, 40 8, 42 18 Z" fill="#0284c7" />
        {/* Stjärtfena */}
        <path d="M10 30 L4 22 L8 34 L4 44 L14 38 Z" fill="#0284c7" />
        {/* Kropp */}
        <path
          d="M12 34 C16 20, 42 16, 54 28 C58 32, 56 38, 48 40 C36 43, 20 42, 12 34 Z"
          fill="#0ea5e9"
        />
        {/* Mage */}
        <path
          d="M18 36 C26 40, 42 40, 50 35 C44 41, 28 42, 18 36 Z"
          fill="#bae6fd"
        />
        {/* Öga */}
        <circle cx="46" cy="28" r="2.2" fill="#0f172a" />
        <circle cx="46.8" cy="27.2" r="0.7" fill="#ffffff" />
        {/* Leende */}
        <path
          d="M44 35 Q48 37 52 34"
          stroke="#0f172a"
          strokeWidth="2"
          strokeLinecap="round"
        />
        {/* Gälar */}
        <path
          d="M36 28 L35 34 M39 28 L38 34"
          stroke="#0369a1"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  const emojiMap: Record<string, string> = {
    flex: "💪",
    lightning: "⚡",
    trophy: "🏆",
    cat: "🐱",
    rocket: "🚀",
  };

  return (
    <span
      style={{ fontSize: size * 0.72, lineHeight: 1 }}
      role="img"
      aria-label="avatar"
    >
      {emojiMap[id ?? ""] ?? "💪"}
    </span>
  );
}