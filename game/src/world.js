// world.js — the mountain pass itself.
// One file, one job: build a seeded pass of nine connected regions and
// answer questions about it (what region a tile is in, whether the
// adventurer may step there). It holds no turn rules and no drawing; those
// live in logic.js and render.js.

import { REGION_COLS, REGION_ROWS, REGION_COUNT, REGION_W, REGION_H, MAP_W, MAP_H, TILE, PLAYER, FOES, GEAR } from './config.js';
import { mulberry32, seedFrom, int, pick, shuffle } from './random.js';

// Region names, one per region, in region order 1..9.
const REGION_NAMES = [
  'Trailhead Pines', 'Goat Meadow', 'Windy Crag',
  'Frozen Falls', 'Old Mine', 'Dark Hollow',
  'Ember Shelf', 'Wolf Hollow', 'The Summit',
];

// The three quests, one per seed. Each names its goal, its tile, and the
// gear the clue will point at, so the clue is always true.
const QUESTS = [
  {
    type: 'relic',
    title: 'Recover the Sun Relic',
    goal: 'Take the Sun Relic (*) in region 9, then return to the trailhead (>).',
    tile: TILE.RELIC,
    gearHint: 'boots',
  },
  {
    type: 'curse',
    title: 'Break the Mountain Curse',
    goal: 'Shatter the cursed shrine (S) in region 9, then return to the trailhead (>).',
    tile: TILE.SHRINE,
    gearHint: 'rope',
  },
  {
    type: 'beast',
    title: 'Drive Out the Mountain Beast',
    goal: 'Slay the Mountain Beast (B) in region 9, then return to the trailhead (>).',
    tile: TILE.BEAST_LAIR,
    gearHint: 'sword',
  },
];

/** Region number (1..9) of tile (x, y), or 0 for the border walls. */
export function regionAt(x, y) {
  const col = Math.floor((x - 1) / (REGION_W + 1));
  const row = Math.floor((y - 1) / (REGION_H + 1));
  if (col < 0 || col >= REGION_COLS || row < 0 || row >= REGION_ROWS) return 0;
  const localX = (x - 1) % (REGION_W + 1);
  const localY = (y - 1) % (REGION_H + 1);
  if (localX >= REGION_W || localY >= REGION_H) return 0;
  return row * REGION_COLS + col + 1;
}

/** Top-left tile of region `n` (1..9). */
export function regionOrigin(n) {
  const col = (n - 1) % REGION_COLS;
  const row = Math.floor((n - 1) / REGION_COLS);
  return { x: 1 + col * (REGION_W + 1), y: 1 + row * (REGION_H + 1) };
}

/** The centre tile of region `n`. */
export function regionCentre(n) {
  const o = regionOrigin(n);
  return { x: o.x + Math.floor(REGION_W / 2), y: o.y + Math.floor(REGION_H / 2) };
}

/** Build the whole pass for `seedValue`. Returns the world object. */
export function buildWorld(seedValue) {
  const seed = seedFrom(seedValue);
  const rand = mulberry32(seed);
  const quest = QUESTS[seed % QUESTS.length];

  // --- the stone: walls everywhere, then nine rooms of floor ---
  const tiles = [];
  for (let y = 0; y < MAP_H; y += 1) tiles.push(new Array(MAP_W).fill(TILE.WALL));
  const regions = [];
  for (let n = 1; n <= REGION_COUNT; n += 1) {
    const o = regionOrigin(n);
    for (let y = 0; y < REGION_H; y += 1) {
      for (let x = 0; x < REGION_W; x += 1) tiles[o.y + y][o.x + x] = TILE.FLOOR;
    }
    regions.push({ id: n, name: REGION_NAMES[n - 1], dark: n === 6, origin: o });
  }

  // --- doors: every neighbouring pair of regions is joined ---
  // Horizontal neighbours share a wall column; vertical neighbours a wall row.
  const doors = [];
  const openDoor = (x, y) => {
    tiles[y][x] = TILE.DOOR;
    doors.push({ x, y });
  };
  for (let row = 0; row < REGION_ROWS; row += 1) {
    for (let col = 0; col < REGION_COLS - 1; col += 1) {
      const left = row * REGION_COLS + col + 1;
      const o = regionOrigin(left);
      const doorY = o.y + Math.floor(REGION_H / 2);
      openDoor(o.x + REGION_W, doorY);
    }
  }
  for (let row = 0; row < REGION_ROWS - 1; row += 1) {
    for (let col = 0; col < REGION_COLS; col += 1) {
      const above = row * REGION_COLS + col + 1;
      const o = regionOrigin(above);
      const doorX = o.x + Math.floor(REGION_W / 2);
      openDoor(doorX, o.y + REGION_H);
    }
  }

  // --- the gates to region 9: ice from the west, a cliff from the north ---
  // The frozen bridge: three ice tiles just inside region 9's west door.
  const r9 = regionOrigin(9);
  const iceRow = r9.y + Math.floor(REGION_H / 2);
  for (let i = 0; i < 3; i += 1) tiles[iceRow][r9.x + i] = TILE.ICE;
  // The cliff: three cliff tiles just inside region 9's north door.
  const cliffCol = r9.x + Math.floor(REGION_W / 2);
  for (let i = 0; i < 3; i += 1) tiles[r9.y + i][cliffCol] = TILE.CLIFF;

  // --- the dark region: region 6's floor is unlit rock ---
  const r6 = regionOrigin(6);
  for (let y = 0; y < REGION_H; y += 1) {
    for (let x = 0; x < REGION_W; x += 1) {
      if (rand() < 0.35) tiles[r6.y + y][r6.x + x] = TILE.DARK;
    }
  }

  // --- the trailhead exit and the clue signpost ---
  const start = regionCentre(1);
  tiles[start.y][start.x + 2] = TILE.EXIT;
  const sign = regionCentre(2);
  tiles[sign.y][sign.x] = TILE.SIGN;

  // --- the quest objective, deep in region 9 ---
  const goalAt = { x: r9.x + REGION_W - 3, y: r9.y + 2 };
  tiles[goalAt.y][goalAt.x] = quest.tile;

  // --- gear caches: each piece waits in a chest somewhere on the way ---
  const gearSpots = shuffle(rand, [
    { gear: 'torch', region: 2 },
    { gear: 'lantern', region: 3 },
    { gear: 'boots', region: 4 },
    { gear: 'rope', region: 5 },
    { gear: 'sword', region: 7 },
    { gear: 'shield', region: 8 },
  ]);
  const items = [];
  const placeInRegion = (region, avoid) => {
    const o = regionOrigin(region);
    for (let tries = 0; tries < 40; tries += 1) {
      const x = o.x + int(rand, 1, REGION_W - 2);
      const y = o.y + int(rand, 1, REGION_H - 2);
      if (tiles[y][x] !== TILE.FLOOR) continue;
      if (avoid.some((p) => p.x === x && p.y === y)) continue;
      return { x, y };
    }
    return { x: o.x + 2, y: o.y + 2 };
  };
  for (const spot of gearSpots) {
    const at = placeInRegion(spot.region, [start, sign, goalAt]);
    tiles[at.y][at.x] = TILE.CHEST;
    items.push({ kind: 'gear', gear: spot.gear, x: at.x, y: at.y, taken: false });
  }
  // Healing draughts scattered on the trail.
  for (const region of [1, 2, 3, 4, 5, 6, 7, 8]) {
    const at = placeInRegion(region, [start, sign, goalAt]);
    tiles[at.y][at.x] = TILE.POTION;
    items.push({ kind: 'potion', x: at.x, y: at.y, taken: false });
  }

  // --- foes: the pass is lived in ---
  const foes = [];
  const foeKinds = (region) => {
    if (region === 1) return ['goat'];
    if (region === 9) return ['sprite', 'sprite'];
    return shuffle(rand, ['goat', 'wolf', 'sprite', 'wolf', 'goat']).slice(0, 2);
  };
  for (let region = 1; region <= REGION_COUNT; region += 1) {
    for (const kind of foeKinds(region)) {
      const at = placeInRegion(region, [start, sign, goalAt]);
      const base = FOES[kind];
      const scale = region >= 7 ? 1 : 0;
      foes.push({
        kind, glyph: base.glyph, name: base.name,
        x: at.x, y: at.y,
        hp: base.hp + scale * 2, maxHp: base.hp + scale * 2,
        atk: base.atk + scale, def: base.def, xp: base.xp,
      });
    }
  }
  // The beast itself. For the beast quest it guards its lair, the goal; for
  // the other quests it haunts a far corner of region 9, a hard fight the
  // adventurer may walk around instead of through.
  const beastAt = quest.type === 'beast'
    ? { x: goalAt.x, y: goalAt.y + 1 }
    : { x: r9.x + 2, y: r9.y + REGION_H - 3 };
  const beast = {
    kind: 'beast', glyph: FOES.beast.glyph, name: FOES.beast.name,
    x: beastAt.x, y: beastAt.y,
    hp: FOES.beast.hp, maxHp: FOES.beast.hp, atk: FOES.beast.atk, def: FOES.beast.def, xp: 0,
  };
  foes.push(beast);
  // Never stack two foes on one tile: nudge a sprite off the beast's feet.
  for (const foe of foes) {
    if (foe === beast || foe.x !== beast.x || foe.y !== beast.y) continue;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      if (tileAt({ tiles }, beast.x + dx, beast.y + dy) === TILE.FLOOR && !foeAt({ foes }, beast.x + dx, beast.y + dy)) {
        foe.x = beast.x + dx;
        foe.y = beast.y + dy;
        break;
      }
    }
  }

  // --- the true clue: it names the quest, the region and the gear ---
  const gearName = GEAR[quest.gearHint].name;
  const clue =
    quest.type === 'relic'
      ? `The Sun Relic sleeps in Region 9. The west bridge is frozen solid — only ${gearName} will carry you across the ice.`
      : quest.type === 'curse'
        ? `The cursed shrine stands in Region 9. The north way drops down a cliff — only a ${gearName} lets you descend.`
        : `The Mountain Beast dens in Region 9. Bring a ${gearName} — a bare fist will not do.`;

  return {
    seed,
    seedText: String(seedValue ?? seed),
    tiles,
    regions,
    doors,
    foes,
    items,
    quest: { ...quest, clue, targetRegion: 9, goalAt },
    player: {
      x: start.x, y: start.y, hp: PLAYER.HP, maxHp: PLAYER.HP,
      gear: {}, potions: 1, defending: false,
    },
    start: { x: start.x, y: start.y },
    exit: { x: start.x + 2, y: start.y },
    sign: { x: sign.x, y: sign.y },
    turns: 0,
    kills: 0,
    maxRegion: 1,
    phase: 'title',
    questDone: false,
    changed: false,
    changes: [],
    log: [`Seed ${seed} — the mountain calls.`, `Quest: ${quest.title}.`, 'Read the signpost in Region 2 (i) for the true clue.'],
  };
}

/** The tile character at (x, y); walls outside the map. */
export function tileAt(world, x, y) {
  if (x < 0 || y < 0 || x >= MAP_W || y >= MAP_H) return TILE.WALL;
  return world.tiles[y][x];
}

/** Whether the adventurer, with `gear`, may step onto (x, y). */
export function walkable(world, x, y, gear) {
  const tile = tileAt(world, x, y);
  if (tile === TILE.WALL) return false;
  if (tile === TILE.ICE && !gear.boots) return false;
  if (tile === TILE.CLIFF && !gear.rope) return false;
  return true;
}

/** The foe standing at (x, y), if any. */
export function foeAt(world, x, y) {
  return world.foes.find((f) => f.hp > 0 && f.x === x && f.y === y) ?? null;
}

/** The item lying at (x, y), if any. */
export function itemAt(world, x, y) {
  return world.items.find((it) => !it.taken && it.x === x && it.y === y) ?? null;
}

/**
 * The return journey changes the pass: an avalanche seals the east pass
 * (the door between regions 2 and 3), a rockfall opens a new gap between
 * regions 4 and 5, and fresh wolves prowl the trail home.
 */
export function changePass(world, rand) {
  if (world.changed) return;
  world.changed = true;
  // Seal the 2 -> 3 door (east pass).
  const r2 = regionOrigin(2);
  const sealY = r2.y + Math.floor(REGION_H / 2);
  const sealX = r2.x + REGION_W;
  if (tileAt(world, sealX, sealY) === TILE.DOOR) {
    world.tiles[sealY][sealX] = TILE.WALL;
    world.changes.push('Avalanche! The east pass (Region 2 -> 3) is sealed.');
  }
  // Open a new gap between regions 4 and 5 (a second door, low in the wall).
  const r4 = regionOrigin(4);
  const gapY = r4.y + REGION_H - 3;
  const gapX = r4.x + REGION_W;
  if (tileAt(world, gapX, gapY) === TILE.WALL) {
    world.tiles[gapY][gapX] = TILE.DOOR;
    world.changes.push('Rockfall! A new gap opens between Regions 4 and 5.');
  }
  // Fresh wolves on the trail home.
  const trail = [8, 7, 5];
  for (let i = 0; i < 3; i += 1) {
    const region = trail[i];
    const o = regionOrigin(region);
    const x = o.x + int(rand, 2, REGION_W - 3);
    const y = o.y + int(rand, 2, REGION_H - 3);
    if (tileAt(world, x, y) !== TILE.FLOOR) continue;
    const base = FOES.wolf;
    world.foes.push({
      kind: 'wolf', glyph: base.glyph, name: base.name,
      x, y, hp: base.hp, maxHp: base.hp, atk: base.atk, def: base.def, xp: base.xp,
    });
  }
  world.changes.push('Fresh wolves prowl the trail home.');
  world.log.push('THE MOUNTAIN ANSWERS: the pass has changed behind you.');
  for (const line of world.changes) world.log.push(line);
}
