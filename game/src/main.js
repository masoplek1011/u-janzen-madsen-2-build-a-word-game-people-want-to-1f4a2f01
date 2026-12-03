// Boot for Anagram Forge: ?shot=howto|play|forge|end stages one frozen scene for a
// screenshot; without it, the live game runs — a 100 ms clock, keyboard and mouse input,
// and sounds on every forge. The timer pauses while the tab is hidden.
import { createGame, nextRound, restartGame, startGame, tick } from './game.js';
import { createClicks, createKeyboard } from './input.js';
import { render, updateClock } from './render.js';
import { stageShot } from './shots.js';
import { sounds } from './sound.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 999983) + 1;
const root = document.getElementById('app');

function playResult(result) {
  if (result === 'ok') sounds.good();
  else if (result === 'notword' || result === 'used' || result === 'short') sounds.bad();
}

function runShot(name) {
  const game = stageShot(name, seed);
  render(game, root);
  let painted = 0;
  function paint() {
    render(game, root);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const game = createGame(seed);
  let shownHowto = false;
  let lastTickSecond = -1;
  render(game, root);

  const hooks = {
    onChange() { render(game, root); },
    onSubmit(result) {
      if (!game.muted) {
        playResult(result);
        if (result === 'ok' && game.forgeFlash) sounds.forge();
      }
      render(game, root);
    },
    onConfirm() {
      sounds.unlock();
      if (game.screen === 'gameover') {
        restartGame(game);
        render(game, root);
      } else if (game.screen === 'roundend') {
        nextRound(game);
        render(game, root);
      } else if (game.screen === 'howto') {
        if (shownHowto) {
          // Came here from a running round: the Start button resumes it.
          shownHowto = false;
          game.returning = false;
          game.screen = 'playing';
        } else {
          startGame(game);
        }
        render(game, root);
      }
    },
    onNext() { nextRound(game); render(game, root); },
    onRestart() { restartGame(game); render(game, root); },
    onHowto() {
      if (game.screen === 'playing') { shownHowto = true; game.returning = true; game.screen = 'howto'; render(game, root); }
    },
    onCloseHowto() {
      if (shownHowto && game.screen === 'howto') { game.screen = 'playing'; render(game, root); }
    },
    onMute() { game.muted = !game.muted; render(game, root); },
  };

  createKeyboard(game, hooks);
  createClicks(game, hooks);

  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) lastTickSecond = -1;
  });

  setInterval(() => {
    if (game.screen !== 'playing' || document.hidden) return;
    const before = Math.ceil(game.timeLeft);
    tick(game, 0.1);
    const after = Math.ceil(game.timeLeft);
    if (after !== before && after <= 10 && after > 0 && after !== lastTickSecond) {
      lastTickSecond = after;
      if (!game.muted) sounds.tick();
    }
    if (game.screen !== 'playing') {
      if (!game.muted) sounds.roundEnd();
      render(game, root);
    } else {
      updateClock(game);
    }
  }, 100);
}

if (shot) runShot(shot);
else runGame();
