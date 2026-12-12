[![make.fun](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)
[![rank](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/sunqincang/mountain-calls-ascii-roguelike-entry/rank.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/leaderboard)
[![reward](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/sunqincang/mountain-calls-ascii-roguelike-entry/reward.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/leaderboard)

# When the Mountain Calls: The ASCII Roguelike

An original desktop browser roguelike drawn in ASCII. One `@` adventurer crosses a seeded mountain pass of **nine connected regions**, one keyboard turn at a time. Each seed sets exactly one quest — recover a relic, break a curse, or drive out a beast — and a true clue, carved on a signpost in Region 2, names the goal, the region, and the gear the way demands.

## How to play

- **Explore** the nine regions. Doors (`+`) join every neighbouring region.
- **Read the clue** on the signpost (`i`) in Region 2: it tells you where the quest waits and what gear opens the way.
- **Gather gear** from supply caches (`C`): Iron-spiked Boots cross the frozen bridge (`~`), a Climbing Rope descends the cliff (`^`), a Storm Lantern lights the Dark Hollow (Region 6), a Notched Sword and Dented Shield win fights, a Pitch Torch scares wolves and goats.
- **Fight on your terms**: bump a foe to attack, `D` to defend (halved damage), `T` to scare furred foes with a torch, `F` to flee, `H` to drink a healing draught. Rock Sprites fear no fire; the Mountain Beast fears nothing.
- **Settle the quest** in Region 9, then walk home to the trailhead (`>`). The mountain answers: an avalanche seals the east pass, a rockfall opens a new gap, and fresh wolves prowl the trail — the pass is changed on the way back.
- **Death ends the run**, and the end screen reports the outcome, the turns, and the foes beaten.

## Controls

| Key | Action |
| --- | --- |
| Arrows / WASD | Move (QEZC diagonals) |
| Bump a foe | Attack |
| D (or Space) | Defend — halve the next hit |
| T | Torch scare (wolves and goats only) |
| F | Flee |
| H | Drink a healing draught |
| . | Wait a turn |
| R | New mountain (new seed) |
| Enter | Begin / play again |

## Running it

Serve `game/` with any static server (for example `node serve.ts`, then open http://localhost:8080) and play in a desktop browser. No build step, no dependencies, no network requests — pure HTML, CSS, and JavaScript. A seed can be fixed with `?seed=7`; the four screenshot scenes stage with `?shot=start|play|return|end&seed=7`.

## Credits

All art is original ASCII drawn by this game — no external assets, no itch.io pack used.

Entry for the [make.fun bounty](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890).
