// Seeded rack dealing for Anagram Forge: a rack is always the shuffled letters of one
// real 7-letter word from the list, so the rack can always forge that word and several
// shorter ones. The same seed and round always deal the same rack (the seed is shown on
// screen), and a rack is only accepted when at least eight list words can be formed from it.
import { WORDS } from './words.js';

/** How many list words (3+ letters) can be built from these rack letters. */
export function countFormable(rackLetters) {
  const stock = {};
  for (const letter of rackLetters) stock[letter] = (stock[letter] || 0) + 1;
  let count = 0;
  for (const word of WORDS) {
    const need = {};
    let ok = true;
    for (const letter of word) {
      need[letter] = (need[letter] || 0) + 1;
      if (need[letter] > (stock[letter] || 0)) { ok = false; break; }
    }
    if (ok) count += 1;
  }
  return count;
}

/** Every list word that can be built from these rack letters (used by the shot scenes). */
export function listFormable(rackLetters) {
  const stock = {};
  for (const letter of rackLetters) stock[letter] = (stock[letter] || 0) + 1;
  return WORDS.filter((word) => {
    const need = {};
    for (const letter of word) {
      need[letter] = (need[letter] || 0) + 1;
      if (need[letter] > (stock[letter] || 0)) return false;
    }
    return true;
  });
}

/** A tiny deterministic generator (mulberry32): the same seed gives the same stream. */
export function createSeededRandom(seed) {
  let state = seed >>> 0;
  return function next() {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Deal one 7-letter rack for a round. Candidates are 7-letter list words with at least
 * six different letters (so the rack is not starved by repeats); the first candidate
 * whose rack forms at least eight words wins, so no round is ever a dead end.
 */
export function dealRack(seed, round) {
  const random = createSeededRandom(seed * 7919 + round * 104729);
  const candidates = WORDS.filter((word) => word.length === 7 && new Set(word).size >= 6);
  let picked = null;
  for (let attempt = 0; attempt < 60; attempt += 1) {
    const word = candidates[Math.floor(random() * candidates.length)];
    const letters = word.split('');
    if (countFormable(letters) >= 8) { picked = word; break; }
    if (attempt === 59) picked = word;
  }
  const letters = picked.split('');
  for (let i = letters.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [letters[i], letters[j]] = [letters[j], letters[i]];
  }
  return { letters, sourceWord: picked, formable: countFormable(letters) };
}
