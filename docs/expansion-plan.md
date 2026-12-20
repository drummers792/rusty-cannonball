# Rusty — The Pirate Cannonball: Expansion Plan (v3)

Target: **60 rooms, 50 puzzles, 14 NPCs, 12 enemy types**, 5-act story, around 2–3 hours of play.

## 1. Engine rewrite

| Area | Now | Rewrite |
|---|---|---|
| Rooms | Hard-coded `ROOMS` object in `game.js` | `data/rooms.json`: grid of regions; each room has bg, platforms, ladders, exits, hazards and entities |
| Puzzles | `if` chains inside the interact code | Data-driven rules: `{when:{room,item,flag}, do:[removeItem, setFlag, spawn, say, cutscene, swapArt]}` |
| Art states | Overlays coded per puzzle | Each room lists `states`: flag → overlay sprite/region (door open, lamp lit…) |
| NPCs/enemies | Special-cased | Entity components: `patrol`, `chase`, `shoot`, `fly`, `swim`, `talk`, `trade`, `follow` |
| Dialogue | Strings in code | `data/dialogue.json` with branching by flag and hint tiers |
| Cutscenes | Functions | Timeline scripts: `pan`, `fade`, `move`, `say`, `shake`, `particles`, `sfx` |
| Save | None | Autosave to `localStorage` on room entry; continue option |
| Map | None | Map screen (M / ⧉ button) showing visited rooms and the current objective |
| Build | Single `index.html` | Same single file; JSON and art inlined by `tools/build.py` |
| Testing | One route script | Route script generated from the puzzle graph, plus a solvability checker (no soft-locks with the 3-item limit) |

Files: `src/engine/{core,physics,entities,script,cutscene,render,ui}.js`, `data/*.json`, `tools/validate.py`.

## 2. World map: 8 regions, 60 rooms

```
                 [VOLCANO PEAK 4]
                        |
 [LIGHTHOUSE 5]--[JUNGLE & RUINS 9]--[SKULL FORT 7]
        |               |                  |
 [GULLWATCH TOWN 8]--[SHIPWRECK BEACH 6]--[SMUGGLERS' CAVES 7]
                        |
                 [DROWNED REEF 6]
                        |
               [IRONCLAD FLAGSHIP 8]
```

| Region | Rooms | Backdrops (new = generated) | Feature |
|---|---|---|---|
| Shipwreck Beach | 6 | beach, wreck, sky | Hub and tutorial |
| Gullwatch Town | 8 | tavern, **market**, **dock**, **chapel**, **jail** | Most NPCs, trading chain |
| Lighthouse | 5 | cliff, lighthouse, **lamp room** | Vertical climb |
| Jungle & Ruins | 9 | jungle, **temple**, **river** | Temple puzzle doors |
| Volcano Peak | 4 | volcano, **forge** | Lava hazards, timed jumps |
| Skull Fort | 7 | fort, **armoury**, **dungeon** | Stealth past guards |
| Smugglers' Caves | 7 | cave, **mine cart**, **crystal** | Darkness, mine-cart ride |
| Drowned Reef | 6 | grotto, **kelp**, **sunken temple** | Air meter while swimming |
| Ironclad Flagship | 8 | deck, hold, cabin, **gunroom**, **crow's nest** | Final assault |

Doubloons: 120. The final door needs 100 (Dizzy-style).

## 3. Storyboard: 5 acts

| Act | Beat | Key cutscene |
|---|---|---|
| **1 Shipwrecked** | Ironclad sinks the *Kestrel*. Rusty is fired ashore and the crew are captured | Intro raid → cannon blast → wash ashore |
| **2 Gullwatch** | The town lives in fear of Ironclad. Earn trust, find Bill, learn about the Three Medallions that open his vault | Town under curfew, Mayor's plea |
| **3 The Medallions** | Sun medallion (jungle temple), Moon medallion (sunken reef temple), Fire medallion (volcano forge) | One reveal scene per medallion |
| **4 The Fort & Caves** | Spring Sal from the fort dungeon, light the beacon, and ride the mine cart to the hidden cove | Beacon lit; the crew's skiff arrives |
| **5 The Flagship** | Board via the cannon, free the crew, sabotage the guns and duel the Admiral | Boss duel, magazine flood, the ship sinks; reunion and an epilogue showing every NPC |

## 4. Puzzle list (50)

Rules: no more than 3 items carried, each item has one main use, hints come from NPCs.

**Beach (6):** 1 dig up the spade with your hands under the X · 2 plank → bridge · 3 crowbar → salvage hatch · 4 lantern oil → lantern · 5 bottle message → Bill trusts you · 6 tide-table: wait for low tide to reach the rock pool

**Gullwatch (10):** 7 fish → cat moves off the ladder · 8 bucket → grog from Sal · 9 coin purse → buy rope · 10 forged pass → past the curfew guard · 11 bell rope → ring the chapel bell to clear the square · 12 key mould + wax → copy the jail key · 13 parrot cracker → parrot repeats the safe code · 14 shoes → cobbler trade chain step · 15 the Mayor's lost spectacles → he reads the map · 16 dock crane lever → lifts the crate to make a platform

**Lighthouse (5):** 17 oil → lamp · 18 lens cloth → clean the lens · 19 matches (from Wick) → light the lamp · 20 crank handle → raise the lift · 21 telescope → spot the flagship's route (unlocks act 5)

**Jungle & Ruins (8):** 22 key → gate · 23 rope → ladder · 24 machete → clear vines · 25 banana → monkey gives the idol · 26 idol → statue opens the temple · 27 order of the floor tiles (sun, moon, stars, from the mural) · 28 mirror shards → bounce light to open the door · 29 Sun Medallion

**Volcano (5):** 30 water bucket → cool the lava · 31 bellows → light the forge · 32 iron ore + mould → forge the Fire Medallion · 33 heat-proof boots → walk on the ash · 34 rock-steam vents timed jump

**Skull Fort (6):** 35 powder → cannon · 36 guard uniform → disguise · 37 sleeping draught in the guard's grog · 38 dungeon key → free Sal · 39 armoury lever → drawbridge · 40 fire the cannon → reach the flagship

**Caves (4):** 41 Wick lights the dark · 42 pickaxe → rockfall · 43 rails repaired with a spike → mine-cart ride · 44 crystal tuning order → open the treasure grotto

**Reef (3):** 45 diving helmet → breathe · 46 pearl → trade · 47 Moon Medallion via the sunken temple tide-wheel

**Flagship (3):** 48 spare key → free the crew · 49 spike the cannons with nails · 50 grog → defuse the magazine and win the duel

## 5. Cast

**NPCs (14):** Barnacle Bill, Sal, Wick (all existing); **new:** Mayor Pumice, Granny Gull (hints), Cobbler Crabbe, Polly the parrot, Monkey Mo, Smith Ember, Keeper Lumen, Diver Dot, Guard Snoozle, Cook Kettle, Captain Rivet (Ironclad's turncoat officer).

**Enemies (12):** Bilge Rat (existing patrol), Admiral Ironclad (boss, existing), crab (scuttle), seagull (swoop), jungle snake (drop from trees), bat (cave flutter), lava blob (hop), fort guard (patrol + alarm), cannon turret (shoot), jellyfish (reef float), eel (reef dash), iron marine (flagship charge).

## 6. Art needed (needs your approval roll first)

- 14 new backdrops (bold names above), state overlays for each changing object.
- 11 NPC + 10 enemy sprites in the style of your reference sheet. Options: you draw/supply sheets (best match), or I generate a roll for approval.
- Item icons (~45), map screen tiles.

## 7. Build stages

| Stage | Contents | Playable result |
|---|---|---|
| A | Engine rewrite + port the current 22 rooms to data | Same game, new engine, save + map screen |
| B | Gullwatch + Beach extension (act 1–2) | 36 rooms, 22 puzzles |
| C | Jungle ruins + Volcano + Lighthouse (act 3) | 50 rooms, 38 puzzles |
| D | Fort, Caves, Reef, Flagship rework (acts 4–5) | 60 rooms, 50 puzzles |
| E | Cutscenes, sound/music, balance, full playtest | Release |

Each stage ships to `main` and is playable on GitHub Pages; art rolls are sent for approval before wiring in.
