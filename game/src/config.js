// config.js — the fixed numbers of When the Mountain Calls.
// One file, one job: every tunable constant of the game lives here so
// world.js, logic.js and render.js never disagree about a size or a cost.
// (Authored in this session for the make.fun bounty
//  u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890.)

// The pass is a 3x3 grid of regions; region numbers run 1..9, left to right,
// top to bottom. Each region is one room of REGION_W x REGION_H tiles.
export const REGION_COLS = 3;
export const REGION_ROWS = 3;
export const REGION_COUNT = 9;
export const REGION_W = 22;
export const REGION_H = 13;

// The whole map is the regions plus one-tile walls between neighbours.
export const MAP_W = REGION_COLS * REGION_W + (REGION_COLS + 1);
export const MAP_H = REGION_ROWS * REGION_H + (REGION_ROWS + 1);

// Tiles. The map is plain ASCII: walls, floor, doors, hazards, things.
export const TILE = {
  WALL: '#',
  FLOOR: '.',
  DOOR: '+',
  ICE: '~', // frozen bridge: needs Boots to cross
  CLIFF: '^', // a climb down: needs Rope to descend
  DARK: ' ', // unlit rock in the dark region (floor you cannot see far into)
  EXIT: '>', // the trailhead home, in region 1
  SHRINE: 'S', // the cursed shrine (curse quest)
  RELIC: '*', // the relic (relic quest)
  BEAST_LAIR: 'B', // the beast's den (beast quest)
  SIGN: 'i', // a carved signpost carrying the true clue
  CHEST: 'C', // a supply cache holding gear
  POTION: '!', // a healing draught on the ground
};

// The adventurer.
export const PLAYER = {
  GLYPH: '@',
  HP: 40,
  ATK: 5,
  DEF: 1,
  POTION_HEAL: 12,
};

// Enemies. hp/atk/def are the base; the world scales them a little by region.
export const FOES = {
  goat: { glyph: 'g', name: 'Mountain Goat', hp: 8, atk: 2, def: 0, xp: 1 },
  wolf: { glyph: 'w', name: 'Snow Wolf', hp: 10, atk: 3, def: 0, xp: 2 },
  sprite: { glyph: 'r', name: 'Rock Sprite', hp: 12, atk: 2, def: 2, xp: 2 },
  beast: { glyph: 'B', name: 'The Mountain Beast', hp: 30, atk: 6, def: 2, xp: 0 },
};

// Gear. Each piece is a decision: it opens a way, or changes a fight.
export const GEAR = {
  boots: { name: 'Iron-spiked Boots', desc: 'Cross the frozen bridge (~).' },
  lantern: { name: 'Storm Lantern', desc: 'Light the dark region; see far.' },
  rope: { name: 'Climbing Rope', desc: 'Descend the cliff (^) to region 9.' },
  sword: { name: 'Notched Sword', desc: '+3 attack.' },
  shield: { name: 'Dented Shield', desc: '+2 defence.' },
  torch: { name: 'Pitch Torch', desc: 'Scares wolves and goats (T in a fight).' },
};

// Combat choices. Defending halves the next hit you take; a torch scare
// drives off a beast of fur, never a rock sprite; fleeing steps away.
export const DEFEND_FACTOR = 0.5;
export const FLEE_CHANCE = 0.7;

// After the quest is settled the mountain answers: the pass changes.
export const RETURN_NEW_WOLVES = 3;

// The dark region (region 6) without a lantern: how far you can see.
export const SIGHT_DARK = 3;
export const SIGHT_LIT = 9;

// Screenshot scenes, one per ?shot= name. The cover is the title screen.
export const SHOTS = ['start', 'play', 'return', 'end'];
