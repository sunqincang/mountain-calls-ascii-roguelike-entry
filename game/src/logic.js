// logic.js — the rules of a turn.
// One file, one job: everything that happens when the adventurer acts and
// everything the mountain does back. It never touches the DOM; render.js
// draws whatever state this leaves behind, so the same rules can be driven
// by the keyboard, by the screenshot autopilot, or by a test.

import { TILE, PLAYER, FOES, GEAR, DEFEND_FACTOR, FLEE_CHANCE } from './config.js';
import { regionAt, tileAt, walkable, foeAt, itemAt, changePass } from './world.js';
import { mulberry32, int, shuffle } from './random.js';

// Eight directions: arrows/WASD plus QEZC diagonals.
export const DIRS = {
  ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0],
  w: [0, -1], s: [0, 1], a: [-1, 0], d: [1, 0],
  q: [-1, -1], e: [1, -1], z: [-1, 1], c: [1, 1],
};

function log(world, line) {
  world.log.push(line);
  if (world.log.length > 40) world.log.splice(0, world.log.length - 40);
}

/** The adventurer's attack, with gear. */
export function playerAtk(world) {
  return PLAYER.ATK + (world.player.gear.sword ? 3 : 0);
}

/** The adventurer's defence, with gear. */
export function playerDef(world) {
  return PLAYER.DEF + (world.player.gear.shield ? 2 : 0);
}

/** One hit of `atk` against `def`: at least 1, plus a little luck. */
function damage(rand, atk, def) {
  return Math.max(1, atk - def + int(rand, 0, 2));
}

/** Step onto a tile and take what is there: chests, draughts, the quest. */
function arrive(world, rand) {
  const p = world.player;
  const region = regionAt(p.x, p.y);
  if (region >= 1) world.maxRegion = Math.max(world.maxRegion, region);
  const tile = tileAt(world, p.x, p.y);
  const item = itemAt(world, p.x, p.y);
  if (item && item.kind === 'gear') {
    item.taken = true;
    p.gear[item.gear] = true;
    world.tiles[p.y][p.x] = TILE.FLOOR;
    log(world, `Found ${GEAR[item.gear].name}! ${GEAR[item.gear].desc}`);
  } else if (item && item.kind === 'potion') {
    item.taken = true;
    p.potions += 1;
    world.tiles[p.y][p.x] = TILE.FLOOR;
    log(world, 'Picked up a healing draught (!). Press H to drink one.');
  }
  if (tile === TILE.SIGN) {
    log(world, `Signpost: ${world.quest.clue}`);
    world.clueSeen = true;
  }
  if (!world.questDone && p.x === world.quest.goalAt.x && p.y === world.quest.goalAt.y) {
    settleQuest(world);
  }
  if (world.questDone && !world.changed && regionAt(p.x, p.y) !== 9) {
    // The pass changes the moment you turn back out of region 9.
    changePass(world, rand);
  }
  if (world.questDone && p.x === world.exit.x && p.y === world.exit.y) {
    world.phase = 'won';
    log(world, `You made it home. The mountain lets you go — ${world.turns} turns, ${world.kills} foes beaten.`);
  }
}

/** The quest's goal is reached: relic taken, shrine shattered, beast slain. */
function settleQuest(world) {
  const q = world.quest;
  if (q.type === 'beast') return; // the beast quest settles when the beast dies
  world.questDone = true;
  world.tiles[world.quest.goalAt.y][world.quest.goalAt.x] = TILE.FLOOR;
  if (q.type === 'relic') log(world, 'You lift the Sun Relic! It is warm as a coal. Now get home (>)!');
  if (q.type === 'curse') log(world, 'The shrine cracks and the curse lifts like smoke. Now get home (>)!');
}

/** Attack the foe at (x, y): one player turn. */
function attack(world, rand, foe) {
  const p = world.player;
  const hit = damage(rand, playerAtk(world), foe.def);
  foe.hp -= hit;
  log(world, `You hit the ${foe.name} for ${hit}. (${Math.max(0, foe.hp)}/${foe.maxHp})`);
  if (foe.hp <= 0) {
    world.kills += 1;
    log(world, `The ${foe.name} falls.`);
    if (foe.kind === 'beast' && world.quest.type === 'beast') {
      world.questDone = true;
      log(world, 'The Mountain Beast is driven out! Now get home (>)!');
    }
    return;
  }
  // A wounded foe strikes back at once, and has spent its step this turn.
  foe.struckBack = true;
  foeStrike(world, rand, foe);
}

/** A foe's blow against the adventurer, honouring a raised guard. */
function foeStrike(world, rand, foe) {
  const p = world.player;
  let hit = damage(rand, foe.atk, playerDef(world));
  if (p.defending) {
    hit = Math.max(1, Math.floor(hit * DEFEND_FACTOR));
    log(world, `Guard up! The ${foe.name} hits you for ${hit}.`);
  } else {
    log(world, `The ${foe.name} hits you for ${hit}.`);
  }
  p.hp -= hit;
  if (p.hp <= 0) {
    p.hp = 0;
    world.phase = 'dead';
    log(world, `Slain by a ${foe.name} in region ${regionAt(p.x, p.y)} after ${world.turns} turns. The mountain keeps you.`);
  }
}

/** The foe adjacent to the player, if the player is in a fight. */
export function adjacentFoe(world) {
  const p = world.player;
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) {
    const foe = foeAt(world, p.x + dx, p.y + dy);
    if (foe) return foe;
  }
  return null;
}

/**
 * One player turn. `key` is a keyboard key; returns true when a turn passed.
 * Movement, attacks, defend, torch, drink and waiting all cost one turn,
 * and then every foe takes its step.
 */
export function doTurn(world, key, rand) {
  if (world.phase !== 'play') return false;
  const p = world.player;
  p.defending = false;

  // --- the encounter choices: defend, torch, drink, wait ---
  if (key === 'D' || key === ' ') {
    p.defending = true;
    log(world, 'You raise your guard and brace (damage halved this turn).');
  } else if (key === 'T') {
    const foe = adjacentFoe(world);
    if (!p.gear.torch) log(world, 'You have no torch. Find one in a cache (C).');
    else if (!foe) log(world, 'You wave the torch at empty air. Nothing to scare.');
    else if (foe.kind === 'sprite' || foe.kind === 'beast') {
      log(world, `The ${foe.name} does not fear fire. It is rock and old anger.`);
    } else {
      foe.hp = 0;
      world.kills += 1;
      log(world, `The torch flares — the ${foe.name} yelps and flees into the dark!`);
    }
  } else if (key === 'H') {
    if (p.potions <= 0) log(world, 'No draughts left. Search the caches (C).');
    else if (p.hp >= p.maxHp) log(world, 'You are already hale. Save the draught.');
    else {
      p.potions -= 1;
      p.hp = Math.min(p.maxHp, p.hp + PLAYER.POTION_HEAL);
      log(world, `You drink a draught. (+${PLAYER.POTION_HEAL} HP, now ${p.hp}/${p.maxHp})`);
    }
  } else if (key === 'F') {
    const foe = adjacentFoe(world);
    if (!foe) log(world, 'Nothing to flee from.');
    else if (rand() < FLEE_CHANCE) {
      // Step away from the foe, if there is room.
      const dx = Math.sign(p.x - foe.x);
      const dy = Math.sign(p.y - foe.y);
      const nx = p.x + (dx !== 0 ? dx : 1);
      const ny = p.y + dy;
      if (walkable(world, nx, ny, p.gear) && !foeAt(world, nx, ny)) {
        p.x = nx; p.y = ny;
        log(world, `You break away from the ${foe.name}!`);
      } else log(world, 'No room to flee — the mountain hems you in.');
    } else log(world, `The ${foe.name} cuts you off! No escape this turn.`);
  } else if (key === '.') {
    log(world, 'You wait, listening to the mountain.');
  } else if (DIRS[key]) {
    // --- movement: a step, or a bump-attack into a foe ---
    const [dx, dy] = DIRS[key];
    const nx = p.x + dx;
    const ny = p.y + dy;
    const foe = foeAt(world, nx, ny);
    if (foe) {
      attack(world, rand, foe);
    } else if (!walkable(world, nx, ny, p.gear)) {
      const tile = tileAt(world, nx, ny);
      if (tile === TILE.ICE) log(world, 'The frozen bridge (~) is impassable without Iron-spiked Boots.');
      else if (tile === TILE.CLIFF) log(world, 'The cliff (^) drops away. You need a Climbing Rope to descend.');
      else log(world, 'Stone. The mountain says no.');
      return false; // a blocked step costs no turn
    } else {
      p.x = nx; p.y = ny;
      arrive(world, rand);
    }
  } else {
    return false; // an unbound key costs no turn
  }

  if (world.phase !== 'play') return true;
  world.turns += 1;
  foesAct(world, rand);
  return true;
}

/** Every living foe takes its step: chase when close, wander when far. */
function foesAct(world, rand) {
  const p = world.player;
  for (const foe of world.foes) {
    if (foe.hp <= 0 || world.phase !== 'play') continue;
    if (foe.struckBack) continue; // it already struck back at your attack
    // Mountain creatures are sluggish: one in three turns they hesitate.
    if (rand() < 0.33) continue;
    const dist = Math.abs(foe.x - p.x) + Math.abs(foe.y - p.y);
    if (dist === 1) {
      foeStrike(world, rand, foe);
      if (world.phase !== 'play') return;
      continue;
    }
    if (dist > 8) continue; // too far to notice you
    if (foe.kind === 'beast' && dist > 4) continue; // the beast guards its lair and only stirs up close
    // Step toward the adventurer, one tile, through open ground.
    const dx = Math.sign(p.x - foe.x);
    const dy = Math.sign(p.y - foe.y);
    const steps = shuffle(rand, [[dx, 0], [0, dy], [dx, dy]]);
    for (const [sx, sy] of steps) {
      if (sx === 0 && sy === 0) continue;
      const nx = foe.x + sx;
      const ny = foe.y + sy;
      if ((nx === p.x && ny === p.y) || foeAt(world, nx, ny)) continue;
      if (tileAt(world, nx, ny) === TILE.WALL) continue;
      foe.x = nx; foe.y = ny;
      break;
    }
  }
  // A new turn, a clean slate: every foe may act again next turn.
  for (const foe of world.foes) foe.struckBack = false;
}

/** Start a fresh run from the title screen. */
export function startRun(world) {
  world.phase = 'play';
  log(world, 'You shoulder your pack and step onto the trail. (Arrows/WASD to move, bump foes to fight.)');
}

/** A fresh RNG for a world's fights, seeded from the world's seed. */
export function worldRand(world) {
  return mulberry32(world.seed ^ 0x9e3779b9);
}
