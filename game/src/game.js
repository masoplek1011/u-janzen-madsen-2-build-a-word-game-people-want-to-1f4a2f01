// The state machine for Anagram Forge: title / how-to, three timed rounds of forging
// words from a 7-letter rack, a summary between rounds, and a final breakdown.
// Pure logic — no DOM here — so the screenshot scenes can drive the real rules.
import { isWord } from './words.js';
import { dealRack } from './rack.js';
import { LETTER_VALUES, scoreWord } from './scoring.js';

export const ROUND_COUNT = 3;
export const ROUND_SECONDS = 60;
export const MIN_WORD_LENGTH = 3;

/** A fresh game for a seed: the rack, the score and the round are all dealt up front. */
export function createGame(seed) {
  const game = {
    seed,
    screen: 'howto',
    round: 1,
    rack: [],
    rackSource: '',
    rackFormable: 0,
    current: [],
    found: [],
    foundSet: new Set(),
    score: 0,
    roundScore: 0,
    roundScores: [],
    streak: 0,
    bestStreak: 0,
    longestWord: '',
    totalWords: 0,
    timeLeft: ROUND_SECONDS,
    message: { text: 'Type letters or click tiles, then press Enter to forge.', kind: 'info' },
    shake: false,
    forgeFlash: '',
    muted: false,
    returning: false,
  };
  dealRound(game);
  return game;
}

/** Deal the rack for the current round and clear the round's working state. */
export function dealRound(game) {
  const dealt = dealRack(game.seed, game.round);
  game.rack = dealt.letters.map((letter) => ({ letter, used: false }));
  game.rackSource = dealt.sourceWord;
  game.rackFormable = dealt.formable;
  game.current = [];
  game.found = [];
  game.foundSet = new Set();
  game.roundScore = 0;
  game.streak = 0;
  game.timeLeft = ROUND_SECONDS;
  game.forgeFlash = '';
  game.message = { text: `Round ${game.round}: forge as many words as you can in 60 seconds.`, kind: 'info' };
}

/** The word the player is building, as a string. */
export function currentWord(game) {
  return game.current.map((index) => game.rack[index].letter).join('');
}

/** The points the current word would score right now (0 while it is too short). */
export function previewPoints(game) {
  const word = currentWord(game);
  if (word.length < MIN_WORD_LENGTH) return 0;
  return scoreWord(word, game.streak + 1).points;
}

/** Add one rack tile to the word being built; returns false when the letter is spent. */
export function typeLetter(game, letter) {
  if (game.screen !== 'playing') return false;
  const index = game.rack.findIndex((tile) => tile.letter === letter && !tile.used);
  if (index === -1) return false;
  game.rack[index].used = true;
  game.current.push(index);
  game.shake = false;
  return true;
}

/** Take the last letter back off the word. */
export function backspace(game) {
  const index = game.current.pop();
  if (index !== undefined) game.rack[index].used = false;
}

/** Clear the whole word being built and free its tiles. */
export function clearCurrent(game) {
  for (const index of game.current) game.rack[index].used = false;
  game.current = [];
}

/** Shuffle the rack tiles that are not in the word being built. */
export function shuffleRack(game) {
  const free = game.rack.map((tile, index) => index).filter((index) => !game.rack[index].used);
  const letters = free.map((index) => game.rack[index].letter);
  for (let i = letters.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [letters[i], letters[j]] = [letters[j], letters[i]];
  }
  free.forEach((index, i) => { game.rack[index].letter = letters[i]; });
}

/**
 * Submit the word being built. Returns 'ok', 'short', 'used', 'unknown' or 'notword'
 * so the renderer and the sounds can answer each outcome differently.
 */
export function submitWord(game) {
  if (game.screen !== 'playing') return 'idle';
  const word = currentWord(game);
  if (word.length < MIN_WORD_LENGTH) {
    game.message = { text: `"${word.toUpperCase() || '…'}" is too short — forge words of 3 letters or more.`, kind: 'bad' };
    game.shake = true;
    return 'short';
  }
  if (game.foundSet.has(word)) {
    game.message = { text: `"${word.toUpperCase()}" is already forged — find a new word.`, kind: 'bad' };
    game.shake = true;
    return 'used';
  }
  if (!isWord(word)) {
    game.streak = 0;
    game.message = { text: `"${word.toUpperCase()}" is not in the forge dictionary — combo lost.`, kind: 'bad' };
    game.shake = true;
    clearCurrent(game);
    return 'notword';
  }
  game.streak += 1;
  game.bestStreak = Math.max(game.bestStreak, game.streak);
  const scored = scoreWord(word, game.streak);
  game.score += scored.points;
  game.roundScore += scored.points;
  game.totalWords += 1;
  if (word.length > game.longestWord.length) game.longestWord = word;
  game.found.push({ word, points: scored.points, forge: scored.forge });
  game.foundSet.add(word);
  game.forgeFlash = scored.forge ? word : '';
  game.message = scored.forge
    ? { text: `FORGE! "${word.toUpperCase()}" used all 7 letters — +${scored.points} points!`, kind: 'forge' }
    : { text: `"${word.toUpperCase()}" forged for +${scored.points} points (combo x${game.streak > 5 ? 5 : game.streak}).`, kind: 'good' };
  clearCurrent(game);
  return 'ok';
}

/** Advance the clock; when a round runs out, close it and show its summary. */
export function tick(game, seconds) {
  if (game.screen !== 'playing') return;
  game.timeLeft -= seconds;
  if (game.timeLeft <= 0) {
    game.timeLeft = 0;
    game.roundScores.push(game.roundScore);
    clearCurrent(game);
    game.screen = game.round >= ROUND_COUNT ? 'gameover' : 'roundend';
    game.message = game.screen === 'gameover'
      ? { text: 'The forge cools. Here is your final haul.', kind: 'info' }
      : { text: `Round ${game.round} done — ${game.roundScore} points forged.`, kind: 'info' };
  }
}

/** Start the game from the how-to screen. */
export function startGame(game) {
  dealRound(game);
  game.screen = 'playing';
}

/** Move on to the next round after a round summary. */
export function nextRound(game) {
  if (game.screen !== 'roundend') return;
  game.round += 1;
  dealRound(game);
  game.screen = 'playing';
}

/** Start over from round 1 with a fresh seed. */
export function restartGame(game) {
  game.seed = Math.floor(Math.random() * 1000000) + 1;
  game.round = 1;
  game.score = 0;
  game.roundScores = [];
  game.bestStreak = 0;
  game.longestWord = '';
  game.totalWords = 0;
  dealRound(game);
  game.screen = 'playing';
}

/** The letter values shown in the how-to panel, grouped by value. */
export function valueGroups() {
  const groups = {};
  for (const [letter, value] of Object.entries(LETTER_VALUES)) {
    (groups[value] = groups[value] || []).push(letter.toUpperCase());
  }
  return Object.entries(groups).sort((a, b) => Number(a[0]) - Number(b[0]));
}
