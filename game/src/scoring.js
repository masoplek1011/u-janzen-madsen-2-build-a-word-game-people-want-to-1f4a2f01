// Scoring for Anagram Forge: rare letters are worth more, longer words pay more, a run
// of valid words in a row builds a combo multiplier, and using all seven rack letters
// in one word is a FORGE — a big multiplier plus a flat bonus.
export const LETTER_VALUES = {
  a: 1, b: 3, c: 3, d: 2, e: 1, f: 4, g: 2, h: 4, i: 1, j: 8, k: 5, l: 1, m: 3,
  n: 1, o: 1, p: 3, q: 10, r: 1, s: 1, t: 1, u: 1, v: 4, w: 4, x: 8, y: 4, z: 10,
};

/** The letter values of a word, added up. */
export function letterPoints(word) {
  let total = 0;
  for (const letter of word) total += LETTER_VALUES[letter] || 1;
  return total;
}

/** The combo multiplier for a streak of valid words in a row: x1, x2, x3, x4, x5. */
export function comboMultiplier(streak) {
  return Math.max(1, Math.min(5, streak));
}

/**
 * Points for one accepted word. `streak` is the combo streak after this word (1 for the
 * first word of a run). A 7-letter word is a FORGE: five times the base plus 100.
 */
export function scoreWord(word, streak) {
  const base = letterPoints(word) + word.length * 2;
  if (word.length >= 7) return { points: base * 5 + 100, forge: true, base };
  return { points: base * comboMultiplier(streak), forge: false, base };
}
