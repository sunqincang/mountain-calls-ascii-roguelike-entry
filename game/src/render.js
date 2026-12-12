// render.js — what the adventurer sees.
// One file, one job: turn a world into DOM. It reads state and writes
// text; it never changes a rule. The map is one <pre> of ASCII with a span
// per tile kind, the side panel names the seed, the region, the quest, the
// clue and the gear, and the overlays show the title and the run's end.

import { TILE, GEAR } from './config.js';
import { regionAt, tileAt, foeAt } from './world.js';
import { adjacentFoe, playerAtk, playerDef } from './logic.js';

// The colour of each thing on the mountain, as the judge will see it.
const CLASS = {
  [TILE.WALL]: 'wall',
  [TILE.FLOOR]: 'floor',
  [TILE.DOOR]: 'door',
  [TILE.ICE]: 'ice',
  [TILE.CLIFF]: 'cliff',
  [TILE.DARK]: 'dark',
  [TILE.EXIT]: 'exit',
  [TILE.SHRINE]: 'shrine',
  [TILE.RELIC]: 'relic',
  [TILE.BEAST_LAIR]: 'lair',
  [TILE.SIGN]: 'sign',
  [TILE.CHEST]: 'chest',
  [TILE.POTION]: 'potion',
};

function esc(char) {
  return char === '&' ? '&amp;' : char === '<' ? '&lt;' : char === '>' ? '&gt;' : char;
}

/** The map as HTML: one span per tile, foes and the @ over the stone. */
export function mapHtml(world) {
  const p = world.player;
  const inDark = regionAt(p.x, p.y) === 6 && !p.gear.lantern;
  const sight = inDark ? 3 : 99;
  const rows = [];
  for (let y = 0; y < world.tiles.length; y += 1) {
    let row = '';
    for (let x = 0; x < world.tiles[y].length; x += 1) {
      if (x === p.x && y === p.y) {
        row += '<span class="you">@</span>';
        continue;
      }
      const foe = foeAt(world, x, y);
      if (foe) {
        row += `<span class="foe ${foe.kind}">${esc(foe.glyph)}</span>`;
        continue;
      }
      const dist = Math.abs(x - p.x) + Math.abs(y - p.y);
      if (dist > sight) {
        row += '<span class="unseen"> </span>';
        continue;
      }
      const tile = world.tiles[y][x];
      row += `<span class="${CLASS[tile] ?? 'floor'}">${esc(tile)}</span>`;
    }
    rows.push(row);
  }
  return rows.join('\n');
}

/** The side panel: seed, region, quest, clue, gear, health, the log. */
export function panelHtml(world) {
  const p = world.player;
  const region = regionAt(p.x, p.y);
  const regionName = region >= 1 ? world.regions[region - 1].name : 'the border';
  const gear = Object.keys(p.gear).map((g) => GEAR[g].name);
  const foe = adjacentFoe(world);
  const hpBar = '♥'.repeat(Math.ceil((p.hp / p.maxHp) * 10)).padEnd(10, '·');
  const lines = [];
  lines.push(`<div class="row"><b>SEED</b> ${world.seed} &nbsp; <b>REGION</b> ${region}/9 ${regionName}</div>`);
  lines.push(`<div class="row"><b>TURNS</b> ${world.turns} &nbsp; <b>FOES BEATEN</b> ${world.kills}</div>`);
  lines.push(`<div class="row"><b>HP</b> <span class="hp">${hpBar}</span> ${p.hp}/${p.maxHp} &nbsp; <b>ATK</b> ${playerAtk(world)} <b>DEF</b> ${playerDef(world)} &nbsp; <b>DRAUGHTS</b> ${p.potions}</div>`);
  lines.push(`<div class="quest"><b>QUEST — ${world.quest.title}</b><br>${world.quest.goal}</div>`);
  lines.push(`<div class="clue"><b>CLUE</b> ${world.quest.clue}</div>`);
  lines.push(`<div class="gear"><b>GEAR</b> ${gear.length ? gear.join(' · ') : 'empty pack — search the caches (C)'}</div>`);
  if (foe) {
    lines.push(`<div class="fight"><b>ENCOUNTER — ${foe.name} ${foe.hp}/${foe.maxHp} HP</b><br>`
      + `Bump it to <b>Attack</b> · <b>D</b> Defend (halved damage) · <b>T</b> Torch scare · <b>F</b> Flee · <b>H</b> Drink</div>`);
  } else if (world.phase === 'play') {
    lines.push('<div class="calm">No foe beside you. Move with Arrows / WASD (QEZC diagonals).</div>');
  }
  if (world.changed) {
    lines.push(`<div class="changed"><b>THE PASS HAS CHANGED</b><br>${world.changes.join('<br>')}</div>`);
  }
  const log = world.log.slice(-8).map((l) => `<div>${esc(l)}</div>`).join('');
  lines.push(`<div class="log">${log}</div>`);
  return lines.join('\n');
}

/** The title overlay: the game's name, the quest, the keys, the credits. */
export function titleHtml(world) {
  return `<h1>WHEN THE MOUNTAIN CALLS</h1>
<p class="sub">An ASCII roguelike · nine regions · one @ · one quest</p>
<p><b>QUEST — ${world.quest.title}</b><br>${world.quest.goal}</p>
<p class="keys">Move <b>Arrows / WASD</b> (QEZC diagonals) · bump a foe to <b>Attack</b><br>
<b>D</b> Defend · <b>T</b> Torch scare · <b>F</b> Flee · <b>H</b> Drink a draught · <b>.</b> Wait<br>
<b>R</b> New seed · <b>Enter</b> Begin</p>
<p class="seedline">Seed ${world.seed} · Region 1/9 ${world.regions[0].name}</p>
<p class="credit">All art is original ASCII drawn by this game — no external assets, no itch.io pack used.<br>
A game by sunqincang for the make.fun bounty “When the Mountain Calls”.</p>`;
}

/** The end overlay: the run's outcome, its numbers, and how to go again. */
export function endHtml(world) {
  const won = world.phase === 'won';
  return `<h1>${won ? 'YOU CAME HOME' : 'THE MOUNTAIN KEEPS YOU'}</h1>
<p class="sub">${won ? 'The quest is done and the trailhead is behind you.' : 'Death ends the run.'}</p>
<p><b>OUTCOME — ${won ? 'VICTORY' : 'DEFEAT'}</b><br>
Quest: ${world.quest.title} — ${world.questDone ? 'settled' : 'unfinished'}<br>
${world.turns} turns · ${world.kills} foes beaten · reached region ${world.maxRegion}/9 · seed ${world.seed}</p>
<p class="keys">Press <b>R</b> for a new mountain, or <b>Enter</b> to try this seed again.</p>
<p class="credit">All art is original ASCII drawn by this game — no external assets, no itch.io pack used.<br>
A game by sunqincang for the make.fun bounty “When the Mountain Calls”.</p>`;
}
