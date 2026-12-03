// The deterministic screenshot scenes behind ?shot=howto|play|forge|end. Each one plays
// the real rules forward from a fresh game with a fixed seed, so the frame is what a
// real game looks like and the same seed always gives the same frame.
import { createGame, nextRound, startGame, submitWord, tick, typeLetter } from './game.js';
import { listFormable } from './rack.js';

/** Type a word letter by letter and forge it; returns whether it was accepted. */
function forgeWord(game, word) {
  for (const letter of word) typeLetter(game, letter);
  return submitWord(game) === 'ok';
}

/** A few real words from the current rack, longest first, without the 7-letter one. */
function pickWords(game, count) {
  const formable = listFormable(game.rack.map((tile) => tile.letter));
  return formable
    .filter((word) => word.length >= 3 && word.length < 7)
    .sort((a, b) => b.length - a.length || a.localeCompare(b))
    .slice(0, count);
}

/** The mid-round scene: three words forged, a fourth half-typed, 37 seconds left. */
function stagePlay(seed) {
  const game = createGame(seed);
  startGame(game);
  const words = pickWords(game, 3);
  for (const word of words) forgeWord(game, word);
  const next = pickWords(game, 4).find((word) => !game.foundSet.has(word));
  if (next) {
    const letters = next.slice(0, 3);
    for (const letter of letters) typeLetter(game, letter);
  }
  game.timeLeft = 37;
  game.forgeFlash = '';
  return game;
}

/** The FORGE scene: the 7-letter word hiding in the rack, just struck. */
function stageForge(seed) {
  const game = createGame(seed);
  startGame(game);
  const words = pickWords(game, 2);
  for (const word of words) forgeWord(game, word);
  forgeWord(game, game.rackSource);
  game.timeLeft = 41;
  return game;
}

/** The final scene: three rounds played through, the breakdown on screen. */
function stageEnd(seed) {
  const game = createGame(seed);
  startGame(game);
  for (let round = 1; round <= 3; round += 1) {
    const words = pickWords(game, 4);
    for (const word of words) forgeWord(game, word);
    if (game.rackSource.length === 7) forgeWord(game, game.rackSource);
    tick(game, 60);
    if (round < 3) nextRound(game);
  }
  return game;
}

/** Set `game` to the named scene (howto, play, forge or end; any other name is howto). */
export function stageShot(name, seed) {
  if (name === 'play') return stagePlay(seed);
  if (name === 'forge') return stageForge(seed);
  if (name === 'end') return stageEnd(seed);
  return createGame(seed);
}
