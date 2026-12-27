export const BOOST_COMMENTS = [
  "Starkt kämpat, du krossade målet!",
  "Ren kraft – nästa nivå närmar sig.",
  "Snyggt tempo, det där såg stabilt ut!",
  "Haj-läge aktiverat. Full kontroll genom hela setet.",
  "Pang! Ännu en bock i protokollet.",
  "Bra tryck – du bygger pannben utan att blinka.",
] as const;

export function pickBoostComment(previous?: string): string {
  const pool = BOOST_COMMENTS.filter((c) => c !== previous);
  const candidates = pool.length > 0 ? pool : BOOST_COMMENTS;
  return candidates[Math.floor(Math.random() * candidates.length)];
}
