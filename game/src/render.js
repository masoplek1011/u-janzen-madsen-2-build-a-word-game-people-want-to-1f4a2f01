// DOM rendering for Anagram Forge: the whole screen is rebuilt from the game state,
// so what the player sees is always exactly what the rules say. The timer bar and the
// clock are patched in place between frames so the countdown never flickers.
import { currentWord, previewPoints, valueGroups } from './game.js';
import { LETTER_VALUES } from './scoring.js';
import { WORDS } from './words.js';

function escapeHtml(text) {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function headerHtml(game) {
  // The combo badge only means something while a round is running: on the round-end
  // and game-over screens it would be a stale number from a finished round.
  const combo = game.screen === 'playing' && game.streak > 1
    ? `<span class="combo">COMBO x${Math.min(5, game.streak)}</span>` : '';
  return `<header>
    <div class="brand"><span class="brand-mark">A</span><div><h1>ANAGRAM FORGE</h1><p>Forge words fast. Spend every letter.</p></div></div>
    <div class="hud">
      <div class="hud-box"><span class="hud-label">Round</span><strong>${game.round} / 3</strong></div>
      <div class="hud-box timer-box"><span class="hud-label">Time left</span><strong id="timer-text">${Math.ceil(game.timeLeft)}s</strong>
        <div class="timer-bar"><div id="timer-fill" style="width:${(game.timeLeft / 60) * 100}%"></div></div></div>
      <div class="hud-box"><span class="hud-label">Score</span><strong id="score-text">${game.score}</strong></div>
      ${combo}
      <button class="icon-btn" data-action="mute" title="Sound on/off">${game.muted ? 'SOUND OFF' : 'SOUND ON'}</button>
    </div>
  </header>`;
}

function rackHtml(game) {
  const tiles = game.rack.map((tile, i) =>
    `<button class="tile${tile.used ? ' used' : ''}" data-tile="${i}" ${tile.used ? 'disabled' : ''}>
      <span class="tile-letter">${tile.letter.toUpperCase()}</span>
      <span class="tile-value">${LETTER_VALUES[tile.letter]}</span>
    </button>`).join('');
  return `<div class="rack">${tiles}</div>`;
}

function wordSlotsHtml(game) {
  const word = currentWord(game);
  const slots = [];
  for (let i = 0; i < 7; i += 1) {
    const letter = game.current[i] !== undefined ? game.rack[game.current[i]].letter.toUpperCase() : '';
    slots.push(`<button class="slot${letter ? ' filled' : ''}" data-slot="${i}">${letter}</button>`);
  }
  const preview = previewPoints(game);
  return `<div class="word-row ${game.shake ? 'shake' : ''}">
    <div class="slots">${slots.join('')}</div>
    <div class="preview">${word.length >= 3 ? `worth <strong>${preview}</strong> pts — press Enter` : 'type letters or click tiles'}</div>
  </div>`;
}

function foundHtml(game) {
  if (game.found.length === 0) {
    return `<p class="empty-found">No words forged yet this round — the rack hides ${game.rackFormable} words or more.</p>`;
  }
  const chips = game.found.map((entry) =>
    `<li class="${entry.forge ? 'forge-word' : ''}"><span>${escapeHtml(entry.word.toUpperCase())}</span><b>+${entry.points}</b></li>`).join('');
  return `<ul class="found">${chips}</ul>`;
}

function howtoHtml(game) {
  const values = valueGroups().map(([value, letters]) =>
    `<tr><td>${value} pt${value === '1' ? '' : 's'}</td><td>${letters.join(' ')}</td></tr>`).join('');
  return `<section class="panel howto">
    <h2>HOW TO PLAY</h2>
    <p class="lede">A 7-letter rack is dealt. Forge as many real words as you can before the 60-second timer runs out — 3 rounds, one fresh rack each.</p>
    <div class="howto-cols">
      <div>
        <h3>THE RULES</h3>
        <ol>
          <li>Type letters or click tiles to build a word, then press <b>Enter</b> to forge it.</li>
          <li>Words need <b>3–7 letters</b> and must be in the forge dictionary (<b>${WORDS.length}</b> words, built in — no internet).</li>
          <li>Every tile can be used <b>once</b> per word. A word already forged scores nothing twice.</li>
          <li>Valid words in a row build a <b>COMBO</b> up to <b>x5</b>. A wrong word breaks it.</li>
          <li>Use <b>all 7 letters</b> in one word and you strike a <b>FORGE</b>: 5x points + 100 bonus.</li>
        </ol>
        <h3>CONTROLS</h3>
        <p class="controls">Letters — build &nbsp;·&nbsp; Enter — forge &nbsp;·&nbsp; Backspace — undo a letter &nbsp;·&nbsp; Esc — clear &nbsp;·&nbsp; S — shuffle rack &nbsp;·&nbsp; H — this panel</p>
      </div>
      <div>
        <h3>LETTER VALUES</h3>
        <table>${values}</table>
        <p class="twist"><b>THE TWIST:</b> the rack is never random junk — it is always the shuffled letters of one real 7-letter word, so a FORGE is always hiding in it. Find it.</p>
        <p class="seed-line">Seed ${game.seed} · Round ${game.round} rack hides ${game.rackFormable}+ words</p>
      </div>
    </div>
    <button class="big-btn" data-action="start">${game.returning ? 'BACK TO THE FORGE' : 'START FORGING'}</button>
  </section>`;
}

function roundEndHtml(game) {
  const words = game.found.map((entry) => escapeHtml(entry.word.toUpperCase())).join(', ') || 'none';
  const best = game.found.reduce((top, entry) => (entry.points > (top?.points || 0) ? entry : top), null);
  return `<section class="panel summary">
    <h2>ROUND ${game.round} DONE</h2>
    <p class="big-score">${game.roundScore} <span>points this round</span></p>
    <dl>
      <div><dt>Words forged</dt><dd>${game.found.length} — ${words}</dd></div>
      <div><dt>Best word</dt><dd>${best ? `${best.word.toUpperCase()} (+${best.points})` : '—'}</dd></div>
      <div><dt>Best combo so far</dt><dd>x${Math.min(5, game.bestStreak)}</dd></div>
      <div><dt>Total score</dt><dd>${game.score}</dd></div>
    </dl>
    <button class="big-btn" data-action="next">DEAL ROUND ${game.round + 1} →</button>
  </section>`;
}

function gameOverHtml(game) {
  const rounds = game.roundScores.map((points, i) => `<div><dt>Round ${i + 1}</dt><dd>${points} pts</dd></div>`).join('');
  return `<section class="panel summary">
    <h2>THE FORGE COOLS</h2>
    <p class="big-score">${game.score} <span>points in total</span></p>
    <dl>
      ${rounds}
      <div><dt>Words forged</dt><dd>${game.totalWords}</dd></div>
      <div><dt>Longest word</dt><dd>${game.longestWord ? game.longestWord.toUpperCase() : '—'}</dd></div>
      <div><dt>Best combo</dt><dd>x${Math.min(5, game.bestStreak)}</dd></div>
    </dl>
    <button class="big-btn" data-action="restart">PLAY AGAIN</button>
    <button class="ghost-btn" data-action="howto">HOW TO PLAY</button>
  </section>`;
}

/** Rebuild the whole screen from the game state. */
export function render(game, root) {
  const message = `<p class="message ${game.message.kind}">${escapeHtml(game.message.text)}</p>`;
  let body = '';
  if (game.screen === 'howto') {
    body = howtoHtml(game);
  } else if (game.screen === 'roundend') {
    body = headerHtml(game) + roundEndHtml(game);
  } else if (game.screen === 'gameover') {
    body = headerHtml(game) + gameOverHtml(game);
  } else {
    const forgeBanner = game.forgeFlash
      ? `<div class="forge-banner">FORGE! ${escapeHtml(game.forgeFlash.toUpperCase())} — ALL 7 LETTERS</div>` : '';
    body = `${headerHtml(game)}
    <main class="play">
      <section class="board">
        ${forgeBanner}
        ${message}
        ${wordSlotsHtml(game)}
        ${rackHtml(game)}
        <div class="actions">
          <button class="big-btn" data-action="submit">FORGE (Enter)</button>
          <button class="ghost-btn" data-action="clear">CLEAR (Esc)</button>
          <button class="ghost-btn" data-action="shuffle">SHUFFLE (S)</button>
          <button class="ghost-btn" data-action="howto">HOW TO PLAY (H)</button>
        </div>
      </section>
      <aside class="side">
        <h3>FORGED THIS ROUND <span>${game.found.length}</span></h3>
        ${foundHtml(game)}
        <div class="side-stats">
          <div><span>Round score</span><strong>${game.roundScore}</strong></div>
          <div><span>Best combo</span><strong>x${Math.min(5, game.bestStreak)}</strong></div>
          <div><span>Longest word</span><strong>${game.longestWord ? game.longestWord.toUpperCase() : '—'}</strong></div>
          <div><span>Seed</span><strong>${game.seed}</strong></div>
        </div>
      </aside>
    </main>`;
  }
  root.innerHTML = body;
  const status = document.getElementById('status');
  if (status) status.textContent = game.message.text;
}

/** Patch only the countdown and the score between renders. */
export function updateClock(game) {
  const text = document.getElementById('timer-text');
  if (text) text.textContent = `${Math.ceil(game.timeLeft)}s`;
  const fill = document.getElementById('timer-fill');
  if (fill) {
    fill.style.width = `${Math.max(0, (game.timeLeft / 60) * 100)}%`;
    fill.classList.toggle('low', game.timeLeft <= 10);
  }
  const score = document.getElementById('score-text');
  if (score) score.textContent = String(game.score);
}
