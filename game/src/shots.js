// shots.js — the screenshot scenes behind ?shot=start|play|return|end.
// One file, one job: play the real rules forward from a fresh world with a
// simple autopilot (walk to the next objective, fight what stands in the
// way, drink when hurt), so each frame is what a short real game looks
// like and the same seed always gives the same frame.

import { TILE } from './config.js';
import { regionAt, tileAt, walkable, foeAt } from './world.js';
import { doTurn, adjacentFoe, startRun } from './logic.js';

// The autopilot's errands, in route order: read the clue, sweep the gear
// region by region (2, 3, 4, 5, 7, 8), settle the quest, then walk home.
// A shuffled order would send it zigzagging across the mountain and into
// region 9 under-geared; the sweep keeps it armed before the summit.
function errands(world) {
  const list = [{ x: world.sign.x, y: world.sign.y, label: 'clue' }];
  const gear = world.items
    .filter((it) => it.kind === 'gear')
    .sort((a, b) => regionAt(a.x, a.y) - regionAt(b.x, b.y));
  for (const item of gear) list.push({ x: item.x, y: item.y, label: item.gear, item });
  list.push({ x: world.quest.goalAt.x, y: world.quest.goalAt.y, label: 'goal' });
  return list;
}

/** Breadth-first steps from (sx, sy) to (tx, ty) through walkable tiles. */
function findPath(world, sx, sy, tx, ty) {
  const key = (x, y) => `${x},${y}`;
  const prev = new Map();
  const seen = new Set([key(sx, sy)]);
  const queue = [[sx, sy]];
  const gear = world.player.gear;
  while (queue.length > 0) {
    const [x, y] = queue.shift();
    if (x === tx && y === ty) {
      const path = [];
      let cur = key(tx, ty);
      while (cur !== key(sx, sy)) {
        const [cx, cy] = cur.split(',').map(Number);
        path.unshift([cx, cy]);
        cur = prev.get(cur);
      }
      return path;
    }
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx;
      const ny = y + dy;
      if (seen.has(key(nx, ny))) continue;
      if (!walkable(world, nx, ny, gear)) continue;
      // Never path through a foe: the autopilot bumps them instead.
      if (foeAt(world, nx, ny) && !(nx === tx && ny === ty)) continue;
      seen.add(key(nx, ny));
      prev.set(key(nx, ny), key(x, y));
      queue.push([nx, ny]);
    }
  }
  return null;
}

/** The key that steps from (x, y) toward (nx, ny). */
function stepKey(x, y, nx, ny) {
  const dx = nx - x;
  const dy = ny - y;
  if (dx === 1 && dy === 0) return 'ArrowRight';
  if (dx === -1 && dy === 0) return 'ArrowLeft';
  if (dx === 0 && dy === 1) return 'ArrowDown';
  if (dx === 0 && dy === -1) return 'ArrowUp';
  if (dx === 1 && dy === 1) return 'c';
  if (dx === -1 && dy === 1) return 'z';
  if (dx === 1 && dy === -1) return 'e';
  return 'q';
}

/** The autopilot's current errand: the next unfinished one, else home. */
function currentTarget(world, targets) {
  for (const t of targets) {
    if (t.item && t.item.taken) continue;
    if (t.label === 'clue' && world.clueSeen) continue;
    if (t.label === 'goal' && world.questDone) continue;
    return t;
  }
  return { x: world.exit.x, y: world.exit.y, label: 'home' };
}

/** One autopilot turn. Returns false when the run is over. */
function pilotTurn(world, rand, targets) {
  if (world.phase !== 'play') return false;
  const p = world.player;
  // Hurt and holding a draught: drink first.
  if (p.hp <= 16 && p.potions > 0) {
    doTurn(world, 'H', rand);
    return world.phase === 'play';
  }
  const foe = adjacentFoe(world);
  if (foe) {
    // A foe of fur, a torch in hand, and low health: scare it off.
    if (p.gear.torch && p.hp <= 14 && (foe.kind === 'wolf' || foe.kind === 'goat')) {
      doTurn(world, 'T', rand);
      return world.phase === 'play';
    }
    // Badly hurt beside a hard foe: raise the guard instead of swinging.
    if (p.hp <= 8 && foe.atk >= 6) {
      doTurn(world, 'D', rand);
      return world.phase === 'play';
    }
    // Hurt beside an armoured foe (a rock sprite): break away, heal, return.
    if (p.hp <= 12 && foe.def >= 2) {
      doTurn(world, 'F', rand);
      return world.phase === 'play';
    }
    // Otherwise walk into it: a bump is an attack.
    world.pilotSidesteps = 0;
    const key = stepKey(p.x, p.y, foe.x, foe.y);
    doTurn(world, key, rand);
    return world.phase === 'play';
  }
  // No fight: walk to the next unfinished errand.
  const target = currentTarget(world, targets);
  const path = findPath(world, p.x, p.y, target.x, target.y);
  if (!path || path.length === 0) {
    doTurn(world, '.', rand); // nowhere to go: wait a turn
    return world.phase === 'play';
  }
  doTurn(world, stepKey(p.x, p.y, path[0][0], path[0][1]), rand);
  return world.phase === 'play';
}

/**
 * Set `world` to the named scene and leave it there for the screenshot.
 * start: the title over a fresh pass. play: mid-run, beside a foe, gear in
 * hand. return: the quest settled and the changed pass behind you.
 * end: the run's outcome, won if the autopilot made it home.
 */
export function stageShot(name, world, rand) {
  if (name === 'start') {
    world.phase = 'title';
    return;
  }
  startRun(world);
  const targets = errands(world);
  if (name === 'play') {
    for (let turn = 0; turn < 400 && world.phase === 'play'; turn += 1) {
      if (adjacentFoe(world) && Object.keys(world.player.gear).length >= 2) break;
      if (!pilotTurn(world, rand, targets)) break;
    }
    return;
  }
  if (name === 'return') {
    for (let turn = 0; turn < 1200 && world.phase === 'play'; turn += 1) {
      if (world.changed && regionAt(world.player.x, world.player.y) !== 9) break;
      if (!pilotTurn(world, rand, targets)) break;
    }
    // Walk a few steps into the changed pass so the new gap shows.
    for (let turn = 0; turn < 6 && world.phase === 'play'; turn += 1) {
      if (!pilotTurn(world, rand, targets)) break;
    }
    return;
  }
  // end: play it out to the outcome.
  for (let turn = 0; turn < 2000 && world.phase === 'play'; turn += 1) {
    if (!pilotTurn(world, rand, targets)) break;
  }
}
