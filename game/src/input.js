// Keyboard and mouse input for Anagram Forge: typing letters, Enter to forge a word,
// Backspace to take a letter back, Escape to clear, S to shuffle, H for how-to.
// Clicking a rack tile adds it; clicking a letter of the word takes it back.
import { backspace, clearCurrent, shuffleRack, submitWord, typeLetter } from './game.js';
import { sounds } from './sound.js';

/** Wire the keyboard; `hooks` is what the game does for each action. */
export function createKeyboard(game, hooks) {
  function onKey(event) {
    if (game.screen !== 'playing') {
      if ((event.key === 'Enter' || event.key === ' ') && hooks.onConfirm) {
        event.preventDefault();
        hooks.onConfirm();
      }
      return;
    }
    const key = event.key.toLowerCase();
    if (key >= 'a' && key <= 'z' && key.length === 1) {
      if (typeLetter(game, key)) { sounds.key(); hooks.onChange(); }
    } else if (event.key === 'Enter') {
      event.preventDefault();
      hooks.onSubmit(submitWord(game));
    } else if (event.key === 'Backspace') {
      event.preventDefault();
      backspace(game);
      hooks.onChange();
    } else if (event.key === 'Escape') {
      clearCurrent(game);
      hooks.onChange();
    } else if (key === 's') {
      shuffleRack(game);
      hooks.onChange();
    } else if (key === 'h') {
      hooks.onHowto();
    }
  }
  document.addEventListener('keydown', onKey);
  return () => document.removeEventListener('keydown', onKey);
}

/** Wire clicks inside the app: rack tiles, word letters and every button. */
export function createClicks(game, hooks) {
  function onClick(event) {
    const tile = event.target.closest('[data-tile]');
    if (tile && game.screen === 'playing') {
      const index = Number(tile.dataset.tile);
      if (!game.rack[index].used) {
        game.rack[index].used = true;
        game.current.push(index);
        sounds.key();
        hooks.onChange();
      }
      return;
    }
    const slot = event.target.closest('[data-slot]');
    if (slot && game.screen === 'playing') {
      const position = Number(slot.dataset.slot);
      const index = game.current[position];
      if (index !== undefined) {
        game.rack[index].used = false;
        game.current.splice(position, 1);
        hooks.onChange();
      }
      return;
    }
    const button = event.target.closest('[data-action]');
    if (!button) return;
    const action = button.dataset.action;
    if (action === 'submit') hooks.onSubmit(submitWord(game));
    else if (action === 'clear') { clearCurrent(game); hooks.onChange(); }
    else if (action === 'shuffle') { shuffleRack(game); hooks.onChange(); }
    else if (action === 'start') hooks.onConfirm();
    else if (action === 'next') hooks.onNext();
    else if (action === 'restart') hooks.onRestart();
    else if (action === 'howto') hooks.onHowto();
    else if (action === 'close-howto') hooks.onCloseHowto();
    else if (action === 'mute') hooks.onMute();
  }
  document.addEventListener('click', onClick);
  return () => document.removeEventListener('click', onClick);
}
