// input.js — the keyboard.
// One file, one job: translate key presses into game actions. It owns the
// listener and the key map; logic.js owns what a key does. Arrow keys and
// the space bar never scroll the page while the game has focus.

import { doTurn, startRun } from './logic.js';

/**
 * Wire the keyboard to a world. `hooks` carries the callbacks the page
 * owns: `draw()` repaints after every action, `newSeed()` starts a fresh
 * mountain, `restart()` retries this seed. `rand` is the world's fight RNG.
 */
export function bindKeys(world, rand, hooks) {
  window.addEventListener('keydown', (event) => {
    const key = event.key;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(key)) {
      event.preventDefault();
    }
    if (world.phase === 'title' && (key === 'Enter' || key === ' ')) {
      startRun(world);
      hooks.draw();
      return;
    }
    if ((world.phase === 'won' || world.phase === 'dead') && key === 'Enter') {
      hooks.restart();
      return;
    }
    if (key === 'r' || key === 'R') {
      hooks.newSeed();
      return;
    }
    if (world.phase !== 'play') return;
    // Uppercase letters are the encounter choices; lowercase are moves.
    if (doTurn(world, key, rand)) hooks.draw();
    else hooks.draw();
  });
}
