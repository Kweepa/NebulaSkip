# Nebula Skip: game design

What the whole game is: story, maps, bounties, items, gates. How things work lives elsewhere (`README.md`, `editor_design.md`, `memorymap.md`).

Sections and rows are marked:

- **[built]** is in the maps, CSVs or code as of 2026-12-13.
- **[agreed]** is Steve's call.
- **[proposed]** is a suggestion. Change or strike freely.

Data sources: `bounties.csv`, `shop.csv`, `ship_map.csv`, `crimes.txt`, `readthis.txt`, `ending.txt`, `editor/maps/map*.json`.

---

## 1. Pitch

You owe seedy people serious bits. The Deep Nebula Authority (DNA) has just made bounty hunting legal for anyone with a ship and no standards. Take contracts at a terminal, fly to a rock, shoot the target, scan the corpse, get paid, find gear, get into places you couldn't before. Pay off the debt, a bit at a time.

The pistol never changes. **Progress is access**: what you can open, reach and survive.

The loop: terminal (contract) → ship → map → scan targets → find something → back to the ship → new places on old maps.

Maps have no exit. You finish when you decide to, by walking back to your ship and leaving. [agreed]

## 2. Size: 10-12 maps [agreed]

This plan has **11**, with room for a twelfth.

### Disk [agreed]

**Now:** one 360K image (2880 sectors of 128 bytes), switched 2026-12-13. Boot, quicksave and quickload checked in Altirra. 115 sectors free became 1955.

**Eventually:** two 130K sides for a stock 1050 drive, with one flip. Once play starts, the game only reads maps, cutscenes, enemy banks and the quicksave slot, so:

| Side | Holds | Sectors of 1040 |
| :--- | :--- | ---: |
| A | Boot, menu, engine | ~650 |
| B | 11 maps and cutscenes, enemy banks, save | ~730 |

Flip once after the menu and never again while playing. To keep that possible: **nothing on side A may be needed during play, and side B stays under 1035 sectors.** It needs a second image from `mkatr.py` and a "turn the disk over" prompt that checks which side is in.

The directory holds 31 files in a 512-byte buffer that is already full. One image with 11 maps, cutscenes and 6 enemy banks makes 39, so until the split `LoadPrg` has to search it a sector at a time.

### Other limits

| Limit | Value | Consequence |
| :--- | :--- | :--- |
| Ship chart | 13 usable rows, one node each | 11-12 maps fit. 13 is the ceiling. |
| Contract list | 6 rows on screen, scrolls; 16 in the save mask | Fine. |
| Shop list | 6 rows on screen, bought items disappear | 5 used. |
| Terminal text (segment E) | 679 B spare | 7 more contracts need ~1.3 KB. Move the text to bank 2 or 3, both empty. |
| Enemies | 4 types, 12-16 points each | Section 6. |
| Map size | 4096 B packed, tune excluded | Syzygy is ~25 B under. This is memory, not disk. Syzygy only loads humans, so the cap can probably go up ~1 KB for maps like it. |
| Per map | 32 rooms, 24 enemies, 16 triggers (8 per room), 8 elevators | |
| Per room | 2 enemy types | |
| Frame time | nav ≤130 ms, combat ≤200 ms | |

The real budget is authoring time, so maps come in sizes: **L** (25+ rooms), **M** (14-18), **S** (6-8, one idea done well).

### What a room can hold [agreed: a few objects, a couple of enemies, a few doors]

Every room has to be drawn from these. Worst view from any doorway, measured with `tools/perftour.py`:

| Room | Contents | Worst frame |
| :--- | :--- | ---: |
| Sump Station | 2 rocks, 2 small props, 2 doors | 136 ms |
| Lost Vein | 3 rocks, 1 item, 2 doors | 170 ms |
| Crusher Hall | 2 enemies, 2 small props, 2 boxes, 2 doors | 153 ms |
| The Stope | 2 enemies, 1 rock, 1 small prop, 3 platforms, 2 doors | 187 ms |
| Hoist Gallery | 2 enemies, 2 small props, 2 boxes, 5 doors | 204 ms |
| The Deep Cut | 3 enemies, 3 props, 1 box, 3 doors | 204 ms |
| Crystal Basin (Zuzax) | 2 enemies, 1 item, 4 boxes, 5 doors, S-shaped | 272 ms |
| Ridge Hall (Zuzax) | 3 enemies, 5 props, 3 doors, L-shaped | 272 ms |

So, per room:

| | Enemies | Big props (12-16 lines) | Boxes and platforms | Doors |
| :--- | ---: | ---: | ---: | ---: |
| Walking | 0 | 2 | 2-3 | 3 |
| Fighting | 2 | 1 | 2 | 3 |
| Laser or machine | 0 | 0-1 | 2 and the mover | 2 |
| Showpiece, one or two a map | 2 | 2 | 3 | 3 |

Going over in one column means giving something up in another.

**What's free or nearly, and has to do the work instead:**

- **Size and height.** A vast empty box is 12 lines, the same as a cupboard. Shafts, long corridors and big drops are the scenery. Plain boxes are cheapest; L, S, T and pit rooms have more edges, so spend them where the shape matters.
- **Colour.** One strong colour per map.
- **A rule.** Gravity, ice, vacuum, moving machines. A map is remembered for how you move through it.
- **Props of its own.** One or two light ones used all over the map, and at most one heavy landmark. See below.
- **Words.** "Tournament in progress. Players only." costs nothing.
- **The cutscene.** The one place to show what somewhere looks like from outside.

**What the engine can't do,** so no idea may depend on it: seeing into the next room, holes in a floor that lead to another room, tilted rooms, crowds, rows of anything.

### Props [proposed, apart from the built ones]

What braces do for Syzygy and mushrooms do for Zuzax: you should know the map from one screenshot. **Dressing** is light, 10 lines or fewer, and turns up everywhere. A **landmark** is heavier and turns up once or twice. Line counts for new ones are targets.

| Map | Dressing | Landmark |
| :--- | :--- | :--- |
| Port Perihelion | Greeble (7), chair (10) [built] | DNA sign (11), viper (14) [built] |
| Syzygy Rock | Brace (12), rock (16), one chair [built] | Ore cart (14) |
| Verdan | Tree (9) [built], fern (8), hanging vine (4) | Bob's amp stack (12) |
| Tarn | Icicles (6), ice shard (8) | Desk with a phone (12) |
| Zuzax | Mushroom cap (10) and stem (9), tree root (15) [built] | |
| Relay Nine | Lattice strut (6) | Dish (10) |
| The Breakers | Broken hull rib (5), slack cable (4) | Winch (12), viper |
| Tilt Station | Ball: the sphere [built], cue (3) | Rack (6) |
| Cinder | Pipe elbow (8), valve wheel (8) | Control panel (10) |
| Hulk Penitent | Cell bars (6) | Bunk (10), control panel |
| Port Aphelion | Potted plant (8), the only living thing in the place | Desk (no phone), chair, DNA sign |

- **Each has a job.** Icicles and vines hang, so they show off a high ceiling. Ribs and struts show how long a hull is. A pipe says which way the machine is.
- **Mesh limits:** 16 points, 16 lines, 2 spheres, and no more than 6 different X and 6 different Z values.
- **Four props a map, loaded with the map.** [built 2026-12-13] Mark a prop **Per map** in the editor's Items tab; anything not marked is always loaded. The editor counts each map's props (things, doors and cutscene items) and warns past four, and the build refuses a fifth. The meshes ride in the map file's prefix, which is thrown away after loading, and get copied to a fixed four-slot block in segment E. So they don't count against the 4096 B map limit, and the total number of props in the game is limited only by disk.
- **Always loaded, not counted in the four:** pickups, terminal, ship, barrel, light post, arrows, bird, sphere, doors.
- **The built maps already fit.** Perihelion uses four (greeble, chair, DNA sign, viper), Verdan's stub one (tree), Syzygy three (brace, rock, chair), Zuzax four (mushroom cap, stem, root, tree). That's why Zuzax gets no egg clutch unless the tree goes.
- **It freed memory.** Segment E went from 541 B spare to 808. The copying code is in the prefix too, so it costs nothing once the map is loaded.
- A prop used on two maps is stored in both files, about 80 B each time. Every map's block is padded to the longest one, 382 B today.
- Arrival cutscenes run after the map has loaded, so they can use that map's four and the common set, nothing else. All four built ones already do.
- The ammo box (15 lines) is on no map and ammo is unlimited. Dropping its mesh frees another 84 B.

## 3. Story

### Told so far [built]

- **Opening** (`readthis.txt`): the DNA's Edict 451-F deregulates fugitive extraction. "We don't have the brig space."
- **Contracts**: station lowlifes, rebel miners, a heist-prone troubadour, cave smugglers. Four different issuers.
- **Ending** (`ending.txt`): miscreants hunted, debts paid, and don't miss the Space Cadet pinball championships.

### Through-line [agreed: the creditors are behind everything]

The joke under the job: **everyone you are hunting owes money to the same people you do.**

1. **Perihelion, Syzygy.** Simple work. The miners killed their foreman, and the "Claim owners" paying for it are never named.
2. **Verdan, Tarn, Zuzax.** Loan papers in Bob Kyllin's vault, one of them yours. The smugglers' boss is called *Warden* Kask. Warden of what?
3. **Relay Nine, The Breakers, Tilt Station.** The relay carries every contract in the nebula, and they all come from one address. A DNA brig ship is missing from the breakers' list.
4. **Cinder, Hulk Penitent.** The brig ship. Empty cells, deck after deck. There was always brig space. Selling it and paying for corpses was cheaper.
5. **Port Aphelion.** The buyer, the claim owners and your creditors share one small, tidy office.

### How it gets told

No dialogue system, so only what exists: blip pages, contract descriptions (5 lines of 30 characters including the issuer), one-line trigger messages, crimes on the rig screen, arrival cutscenes, ending pages. One story line per map, never longer than one trigger. Dry, bureaucratic, deadpan.

### Two endings

`end_level` is a leftover from the Doom/Quake port and isn't used. [agreed] It is also the only thing that shows the ending pages, so they need a new way in.

Both endings [agreed] are chosen on Port Aphelion and play when you go back to your ship and leave. [proposed]

- **Paid.** You made the last payment. The current `ending.txt`, more or less as it is. Everyone you killed still owes.
- **Cancelled.** You settled the lenders. A draft: *"With nobody left to owe, the outer nebula wakes up rich and confused. The DNA regrets to inform you that there is now a bounty on your head. The issuer is a formality. See you in Nebula Skip II."*

`ending.txt` is one list of pages today, so it needs a split, and `game_complete` needs to say which one.

## 4. The nebula

### Chart [proposed, apart from the four built]

Columns and rows as in `ship_map.csv`. Every node has its own row.

```text
row  2        Hulk Penitent
row  3                    Relay Nine
row  5      Port Perihelion
row  6              Tilt Station
row  7                      Zuzax
row  9                 Verdan
row 10    The Breakers
row 11                         Cinder
row 12         Syzygy Rock
row 13                   Port Aphelion
row 14     Tarn
```

### Maps

| Act | Place | Type | Size | Contract | Its one idea | Creature | Tune | State |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| 1 | Port Perihelion | Station | M | The Batty Boys | Hub | | Dockside | built |
| 1 | Syzygy Rock | Asteroid | L | The Deepcut Crew | Vertical mine, keycards | | Deep Shaft | built, rough |
| 2 | Verdan | Planet | M | Bob Kyllin's Band | Climbing in heavy gravity | Strider | Canopy | stub, 3 rooms |
| 2 | Tarn | Ice moon | M | The Cold Callers | Sliding floors | Skate | Thin Air | proposed |
| 2 | Zuzax | Planet | L | The Zuzax Reavers | Wildlife | Scorpion | Drift | built, ungated |
| 3 | Relay Nine | Station | S | Dead Air | Mostly outside the hull | Suited humans | Signal | proposed |
| 3 | The Breakers | Ships | M | The Chop Shop Four | Crossing between two hulls | Suited humans | Cold Storage | proposed |
| 3 | Tilt Station | Station | S | The Pool Sharks | You're on the pool table | | Night Watch | proposed |
| 4 | Cinder | Refinery moon | M | The Night Shift | Moving machinery, lasers | Slag moth | Undertow | proposed |
| 4 | Hulk Penitent | Ship | M | The Skeleton Crew | The same corridor, again and again | Turnkey | Long Dark | proposed |
| 5 | Port Aphelion | Station | S | The Lenders | Perihelion, but clean | Turnkey | Harbor Lights | proposed |

Spare tune: Outpost. Slot 12 is open.

## 5. Gear

**Every item is out there to be found.** [agreed] The shop sells the gear below too, at prices you will never sensibly reach. The listing is the advert: it tells you the thing exists and what it does.

| Gear | Found | Shop price | Opens | State |
| :--- | :--- | ---: | :--- | :--- |
| Pistol, jump | Start | | | built |
| DNA rig | | 49 | Income | built |
| Docking fees | | 227 | The ship, so every other map | built |
| Mining charges | Syzygy, Powder Store | 6999 | Cracked walls | agreed, not built |
| Boost pack | Verdan, the vault: Bob's stage flying rig | 7999 (now 999) | Height and gaps | built; finding one already counts as owning it |
| Vacsuit | Tarn, the ship under the ice | 8999 | Airlocks | agreed, not built |
| Hack squid | Tilt Station: how the Pool Sharks win | 9999 (now 1399) | Locked doors, terminals, machinery | **sold but does nothing yet** |
| Pay debt | | 250 at a time, 7500 in all | Ending one | instalments agreed, numbers proposed |

Places and prices are proposed. The rig and docking fees stay cheap: they are the tutorial, not gear.

That is 8 shop rows with a recharge, and the screen shows 6. The list scrolls [built], and bought and found items drop off it. Put the debt first.

Keycards (alpha red, beta blue, gamma yellow) are per map and dropped when you leave. They gate *within* a map; gear gates *between* maps.

`shop_owned` is a 16-bit mask with 5 bits used. It is already quicksaved and can already drive remote doors. Found and bought gear should set the same bit, as the boost pack does.

### Upgrades [proposed]

The four items above open things. These don't: they're permanent, so more of the maps have something worth finding. The Breakers has none yet: ammo is unlimited, so nothing to do with ammo is worth having. Nothing may ever require one.

| Item | Found | Does |
| :--- | :--- | :--- |
| **Scorpion shell** | Zuzax, from the Broodmother | You take less damage |
| **Receiver** | Relay Nine | The ship chart shows how many bounties are left on each map |
| **Overcharged coil** | Cinder | The pistol hits harder, in time for the Turnkeys |
| **The Penitent's bell** | Hulk Penitent | Story only: proof of what the lenders did, and the reason to go after them |

- Found only, never sold. They'd only pad the shop list.
- Each is a bit in `shop_owned`: 5 used, 2 more for charges and the suit, 4 for these, 5 left.
- Nothing to draw but the pickup, so each counts as a prop in its room.
- The Receiver reads the per-map records (engine 1), plus a bounty total for maps you haven't visited.
- How much less damage and more punch: decide by playing. Code space not checked.

### Vacsuit and airlocks [agreed]

Stations and ships have airlocks that won't cycle unless you're wearing the suit. Planets don't have them.

[proposed] How one works:

- A small room with two doors. Never both open.
- Step in without the suit: "No suit. Cycle refused." The outer door stays shut.
- With the suit: the door behind you shuts, a couple of seconds of hiss, the far one opens. Same coming back.
- The suit is permanent and always on. The current pickup is a 45-second hazard timer from Doom; that goes.
- No damage in vacuum. The door is the gate, so there's nothing to balance and no triggers spent on hurting you.
- Outside, the tune stops and you hear your own breathing. [agreed, if it sounds good] See below.

Every station and ship should show you an airlock early. Perihelion's can be the first locked thing in the game.

### Scanner beep [built 2026-12-13]

With the DNA rig, the scanner beeps when there's a body in the room that still needs scanning.

- It beeps whatever gear you have in hand. It's the cue to switch to scan.
- About every 1.8 s from across a big room, speeding up to about 0.3 s at the body. Silent once scanned. Walking out of a room that's still beeping is your own fault.
- Quiet while anything in the room is still alive, so it doesn't get lost in a fight or distract from one. The first beep is also the "room clear" signal.
- Lowest sound priority, so doors and shots cut over it.
- Works outside too. It's inside your helmet.

Code is `rig_beep` in `src/rig.asm` (`RB_MIN` and `RB_DIST_MAX` set the rate). The sound is `BEEP` in `tools/gensounds.py`.

### Vacuum

**Breathing.** Channel 4 plays the ambient tune and already knows noise as well as tone, so breathing is two slow noise swells, in and out, at slightly different pitches. A room flag switches the tune for it. Let it speed up when health is low: it's the only health warning you'd need out there. Enemy and door sounds go silent in vacuum; your own gun becomes a dull thud.

**Fighting out there works.** [proposed] Nothing about shooting depends on air, and Zuzax's Ridge Hall is already an open-sky combat room with three enemies.

- Enemies wear a circle on the head. The renderer already draws circles for items and projectiles, so it's one more per enemy, at the head joint. Frame cost not measured.
- It's the human bank with a flag, not a new enemy, so it costs no memory or disk.
- Fights should feel different: low gravity, long sight lines, no cover. Two at a time, far apart, in an otherwise empty room, which leaves time for the helmets.
- A miss that goes nowhere is fine. A hit could vent: a burst of pixels from the suit, using the existing splat.

### Hack squid

1. **Opens locked doors.** [agreed] Keycard doors, plus doors marked as squid-only. Not contract doors, or it skips the story.
2. **Gets cash from terminals.** [agreed] Once per terminal, remembered for good. Gives a reason to revisit every old map the moment you buy it.
3. **Moves machinery up and down.** [agreed] Scan-style gear: stand at a control panel, press fire, and something in the room moves.

Elevators already move solid platforms by tag, so a panel can drive a crane hook, a bridge, a piston or a stack of cargo, up to 8 per map. It can also switch off a laser. Sideways travel and rotation are left out: collision is axis-aligned boxes, so rotation would mean 90° snaps.

Cinder is the map built around it.

### Boost reach

From the editor's jump maths. A ledge can be up to 2 units above the apex, because step-up also applies in the air. Ranges are for level ground.

| Map | Jump height | Jump range | Boost height | Boost range |
| :--- | ---: | ---: | ---: | ---: |
| Port Perihelion | 5.4 | 7.7 | 10.8 | 13.1 |
| Verdan | 4.0 | 5.9 | 7.9 | 10.0 |
| Syzygy Rock | 5.7 | 8.7 | 11.4 | 14.8 |
| Zuzax | 6.1 | 8.7 | 12.3 | 14.6 |

**Rule for a boost gate:** a ledge 3 or more above jump height, or a gap 3 or more past jump range.

## 6. Creatures and hazards

Imp, Pinky and Baron are Doom's and all go. [agreed] Human stays.

### What an enemy is made of

- A stick skeleton of **12 to 16 points** and about as many lines. That's the whole drawing budget, so a creature has to read as a silhouette.
- 5 or so clips: stand, walk, attack, pain, death. 33-48 frames each today. The old ones were traced from Doom's art; new creatures are posed by hand in the editor, and that's most of the work.
- A behaviour. Keep the old ones and swap the bodies: Pinky's is "run in and bite", the Imp's is "throw, or claw up close", the Baron's is the slow tank.
- A bank of 1.4-2.1 KB, 11-17 sectors. Two types per room.
- The type tables hold 6: Human, Turnkey, Strider, Scorpion, Skate, Moth. Turnkey, Strider and Scorpion are the old Baron, Pinky and Imp, renamed and not yet re-posed. Skate is a dummy (a copy of the Strider). Moth has its own behaviour on the Scorpion's body. The Broodmother is a scaled-up Scorpion, not a type of its own.

### The cast [bird and scorpion from Steve, the rest proposed]

| Creature | Where | Silhouette | Does | Starts from |
| :--- | :--- | :--- | :--- | :--- |
| **Strider** | Verdan | Emu: two long legs, a long neck, a small head that bobs | Circles, then sprints in and kicks. Its neck is the tell: down means it's coming | Pinky |
| **Scorpion** | Zuzax | Low and wide, tail arched over the back | Claws up close, flings venom from the tail at range. | Imp |
| **Broodmother** | Zuzax, beside Kask | The same scorpion, bigger | Slow, tough, guards one room | Baron |
| **Skate** | Tarn | A flat ray with a whip tail | Slides in straight lines across the ice and can't turn until it hits something. Same rule as you | New |
| **Turnkey** | Penitent, Aphelion | Tall prison robot: box torso, one arm a ring of keys | Walks its block for ever. Slow, very hard to kill, better avoided | Baron |
| **Slag moth** | Cinder | A butterfly: thin body, two big wings that beat | Hovers above the floor and crosses gaps you can't. Holds off and lobs fireballs | Imp's fireball, Quake64's Scrag movement |

### Slag moth [Steve; behaviour built 2026-12-15, body still the Scorpion's]

Replaces the slag crab. Something that lives in the refinery's heat, drawn to the furnaces.

- **Body:** about 12 points. Head, thorax and tail on one line, two antennae, and three points a wing (root, fore tip, hind tip) so each wing reads as two lobes. One more point for the fireball's muzzle.
- **Clips:** the wing beat is the stand and walk clip, a short loop of the wing tips swinging up and down about the body line. Attack is a wing snap forward. Death drops it, wings folded.
- **Fires fireballs:** a red circle. Reuse the Imp's fireball (`RKT_F_FIREBALL`: clears on impact, no splash). Slower to reattack than the Imp.
- **Hovers:** it keeps its height and is never snapped to the floor. A step is legal if there is any floor under it at any depth, so it crosses pits, slag channels and gaps between machines that the player has to go round. Quake64's Scrag does exactly this (`enemy_try_step` / `enemy_patrol_step` skip the floor snap, `enemy_floor_ok` takes any floor below), so it's a type check in three places, not a new mover.
- **Holds off:** inside about 12 units with a clear shot it stops closing and sidesteps left or right between shots, like the Scrag's hold bubble. It doesn't back off.
- **Dies over a gap:** it falls to whatever floor is below, as the Scrag does, landing on the last death frame. Enemies drop no loot in this build, so nothing is lost down a pit.
- **Rooms:** it suits the fight rooms between Cinder's machines. A moth over a pit can only be shot, never reached, which is the point of it. Put cover on the near side.
- **Height:** the placed Y in the editor is the hover height. Place it a few units above the floor.
- **Heap:** its bank is 2.2 KB. A Moth sharing a room with a Scorpion is over MAPD's heap by 317 bytes, and an over-heap room hangs on load. Give moths a room to themselves or pair them with the Human.

One per planet is the target. Stations and ships get people and machines, which suits the story: nothing lives out there except what somebody sent. Syzygy stays human, it has no room for anything else.

### Wall laser [agreed idea, proposed details]

An environment puzzle, not an enemy. A mount on the wall sweeps a beam around a room, flat, at about knee height.

- **Read it, then beat it three ways:** time the gap, jump the beam (a plain jump clears 4 or more everywhere), or stand behind a crate, which blocks it.
- With the squid: switch it off at a panel.
- Cost: one mesh, one line to draw, and one test a frame. Enemies already have a "clear line to the player" check that knows about crates and walls, so the beam can use it.
- Draw the beam so it stops at the crate. Otherwise the cover doesn't look like cover.
- At 130-200 ms a frame, a fast beam would skip past you. Test the whole angle swept since the last frame, and keep it slow: 6-8 seconds a turn.
- Settings per mount: speed, direction, start angle, full circle or back and forth.
- A laser room has no enemies in it and at most two crates.
- First seen somewhere harmless on Tilt Station, used seriously on Cinder and the Penitent.

### Ice [agreed]

Tarn's floors, after the ice caves in Ultima Underworld II. Push off and you slide in a straight line until you hit something or reach a rough patch. You can look around and shoot while sliding, but not steer.

This is close to free. A jump already locks your heading and carries you at walking speed, and ice is the same thing without leaving the floor.

- **Ice** is a room flag, so a whole room's floor is icy. There are 7 spare flag bits.
- **Rough patches** are thin platforms or crates, 1 unit high. Standing on anything that isn't the bare floor is normal walking. No new map data.
- Stopped against a wall, you can push off in any direction, so you can't get stuck.
- Patches at least 4 units wide, so a slow frame can't carry you over one.
- Crates are the puzzle pieces: something to stop against in the right place. Two or three stopping points a room, patches included.
- Can you jump while sliding? Suggest yes. It makes boost a way to skip a puzzle you've already understood.
- Rough patches need to look rough: a few scratch lines, or they read as plain boxes.

## 7. Gates

### What stops you today [built]

1. The freight elevator needs the Batty Boys contract.
2. The ship needs the docking fee.
3. A map needs its contract accepted. Three are on offer from the start, Zuzax after 6 scans.

### Progression [proposed]

The acts are the order the gear suggests, not a sequence the contracts enforce.

```text
ACT 1   Perihelion -> Syzygy Rock                     find mining charges
ACT 2   Verdan, then Tarn and Zuzax                   find boost (Verdan), vacsuit (Tarn)
ACT 3   Relay Nine, Breakers, Tilt   any order        find hack squid (Tilt)
ACT 4   Cinder -> Hulk Penitent                       everything
ACT 5   Port Aphelion                                 pay or shoot
```

| Map | Needs, to reach its leader | Gives | Optional areas need |
| :--- | :--- | :--- | :--- |
| Syzygy Rock | Its own keycards | **Charges** | Boost, charges |
| Verdan | Charges, then its own boost | **Boost** | Squid |
| Tarn | Boost, charges | **Vacsuit** | Squid |
| Zuzax | Boost | Scorpion shell, the Penitent's name | Charges |
| Relay Nine | Vacsuit | Receiver | Squid |
| The Breakers | Vacsuit, boost | | Squid |
| Tilt Station | Vacsuit (in by the service lock) | **Squid** | Squid |
| Cinder | Squid | Overcharged coil | Charges |
| Hulk Penitent | All four | The Penitent's bell | |

Each item in bold is needed on the map where you find it, soon after you find it, and then on older maps. Tarn and Zuzax let you in without boost, but not far.

### Contracts [agreed, built 2026-12-14]

**Gear is what gates the game, not contracts.** Contracts arrive slowly, but in no fixed order: nothing waits for one particular contract to be finished.

- **Closing:** a contract closes when **every** target on its map is scanned, then leaves the list. The rig says "contract closed". So Deepcut stays open until you come back with the boost for Yan Koss.
- **Offering:** each contract has a number in `bounties.csv` (6th column): how many targets, on any map, you must have scanned before it's listed. 0 = from the start. At least two must be 0.
- The list scrolls when it's longer than the screen. So does the shop.
- One contract per map.

| Contract | Scans needed |
| :--- | ---: |
| The Batty Boys, The Deepcut Crew, Bob Kyllin's Band | 0 |
| The Zuzax Reavers | 6 |

The 6 is a placeholder, and so is which three come first. [proposed] Kyllin's Band can't close yet: Verdan has no bounty targets. Later contracts get a number when their maps have targets to count.

### Reasons to go back

| Where | What's there | Needs |
| :--- | :--- | :--- |
| Perihelion: Storage → airlock → outside the hull | Armor today; add a safe | Vacsuit |
| Perihelion: the "Access denied" doors | Customs lockup and a story line | Squid ("not on station please!") |
| Syzygy: Blind Raise → Lost Vein → Old Magazine | Soulsphere, blue armor, Yan Koss (159) | Boost. **[built]**: the ledge is 10 up, the jump clears 7.7 |
| Syzygy: Glory Hole | Swap its health for a safe, use a `Crack` door | Charges |
| Verdan: crashed pod | Safe | Squid |
| Zuzax: Sky Roost | Two bit safes | Boost. **Check this one**: the ledge is 8 up and the jump clears 8.1, so it may be reachable without. Raise it 2. |
| Every terminal | Cash | Squid |

## 8. Maps

### Port Perihelion [built, needs finishing]

**Look:** worn civic spaceport. Docking bay with the ship and a viper outside, DNA office, a terminal hall of people who want you to move along, a sunken concourse. Below: freight elevator, dim storage, the drive bay where the Batty Boys strip shielding.

**Teaches:** terminal, contract opens a door, fight, scan, pay, leave.

**To do:**
- Turn the Acid Pit into the first airlock. It is already a narrow passage off Storage, up a crate climb, with the Bone Yard beyond. The Bone Yard becomes hull exterior. Players see "Cycle refused" in the first ten minutes and remember it.
- Give the two blank doors (Concourse, Meditation Area) somewhere to go, or drop them.
- "Press fire to meditate" promises something. Cheapest payoff: a full heal, once per visit.

### Syzygy Rock [built, rough]

**Look:** a tidally locked rock under open sky. Headframe, then down by cage and winze to the Deep Cut. Braces, rock piles, ore pockets. The skip hoist runs the full height back to the surface.

**Structure:** already the best metroidvania map. Three tiers gated by yellow then blue keycard, with shortcuts that open from the far side.

**Unique:** mining charges, in the Powder Store.

**Bounties:** 21 miners, led by Old Brakk. Values to come down. [agreed]

**Story:** Krail is sitting in the dead foreman's chair.

**To do:** swaps only unless the map cap goes up. Raise the danger to medium: 21 enemies is not "low".

### Verdan [stub; layout proposed]

**Look:** deep green. Heavy gravity makes a plain jump feel stubby, so the map is about getting *up*: forest floor, canopy, crown. One or two trunks to a room, as tall plain columns that run up out of sight. Boughs are platforms. The height does the work: the landing zone is already 46 units tall.

**Props:** trees, ferns and hanging vines. Bob's amp stack on the Main Stage.

**Enemies:** humans, plus Striders on the forest floor, never more than one Strider and one human. Big bare rooms down there, so you see it decide.

| Tier | Rooms | Gate |
| :--- | :--- | :--- |
| Floor | LZ, Undergrowth, Tour Bus (a narrow box room), Green Room, Roadie Run | Open |
| Vault | Back wall of the Roadie Run → Antechamber → Counting Room | Charges |
| Canopy | Low Boughs, Long Bough, Crow's Nest: 3 platforms each, nothing else | Boost: ledges 7-9 up |
| Crown | Main Stage: Bob, one guard, one amp. A door high in the LZ wall is the shortcut home | From the canopy |

**Unique:** the boost pack, in the Counting Room. It's the flying rig from Bob's stage show.

**Bounties:** Bob Kyllin, Levon Helmet, Robbo Robotson, Rik Dankor, Dick Manwell, Garth Hubsun.

**Story:** Counting Room: "Loan papers. One is yours."

### Tarn [proposed]

**Look:** white and pale blue, and almost nothing in it. That's right for ice, and cheap. Low gravity (around 30).

**Props:** icicles and ice shards. In the settlement, a desk with a phone on it. One per room, always ringing, never two.

**Enemies:** humans, and Skates out on the ice. One Skate in an empty room is a whole fight.

**Structure:** one huge bare lake room in the middle, with a ledge around one side, so there's a high way and a low way through. The rooms off it each teach one slide: to a wall, to a crate, to a patch, then two in a row. **Three stopping points a room at most**, since every patch is another box to draw. A cracked wall on the shore leads down to the settlement.

**Unique:** the vacsuit, in a ship frozen into the ice. From outside it's just its airlock door. That airlock is the first one that lets you through.

**Contract:** *The Cold Callers. They have been trying to reach you about your ship's extended warranty.*

### Zuzax [built, ungated]

**Look:** a ridge above a warren. Mushroom groves, roots through the ceiling, hanging galleries, one lit tunnel that doesn't belong.

**Enemies:** Scorpions, and the Broodmother guarding Kask. Today it's 12 Imps, Pinkies and Barons; they swap in place, at the same spots.

**To do:** all 18 doors are unlocked, so it plays as one long walk.
- **Chasm Leap**: make the crossing 12-13 units so it needs boost. Keep the climb out of the pit so a miss isn't fatal.
- **It's over budget.** Frame tour 2026-12-13: Crystal Basin 272 ms, Ridge Hall 272, Mushroom Grove 255 (limit 200). Crystal Basin has 5 doors and 4 boxes in an S-shaped room; the other two have 3 enemies each. Drop to 3 doors or 2 enemies, and tour it again when the new creatures go in.
- A cracked wall or two for side rooms.
- A door from Warden's Hold or Sump Cavern back to Landing Ridge, opened from inside. It's 10+ rooms back otherwise.
- It pays half what Syzygy does at a higher danger.

**Unique:** the Scorpion shell, left by the Broodmother.

**Story:** in Warden's Hold: "A brass nameplate. PENITENT."

### Relay Nine [proposed, small]

**Look:** a needle in empty space. One corridor inside, everything else on the hull: long, narrow, black, and empty. Very low gravity. Open-sky rooms have no ceiling to draw, so outside is the cheapest place in the game.

**Props:** lattice struts along the hull. One dish, at the end of the mast.

**Enemies:** suited humans, outside, one or two at a time with nothing else in the room. The first fight in vacuum.

**Structure:** the airlock map. Three locks, and you can only cross between the inside sections by going outside. About 8 rooms.

**Unique:** the Receiver, in the transmitter room, beside the log.

**Contract:** *Dead Air. Pirate broadcasters have seized the relay. Their taste in music is also actionable.*

**Story:** the transmitter log: "All contracts. One sender."

### The Breakers [proposed]

**Look:** two wrecks moored side by side, told apart by proportion and colour. The liner is wide, low and pale. The tug is tight, tall and rust red. Neither needs furniture: they've been stripped, which is the point of the place.

**Props:** broken hull ribs and slack cable, and one winch. The ship and viper meshes turn up once each, outside.

**Enemies:** humans inside, suited humans on the hulls.

**Structure:** 4-5 rooms in each wreck and three crossings between them. A crossing is one long open-sky room: a ledge, a boost gap, a ledge, an airlock at each end. You go back and forth, and each crossing lands you somewhere new. About 13 rooms.

**Contract:** *The Chop Shop Four. If your ship is missing, it is here. If it is not missing, park elsewhere.*

**Story:** an inventory board: "Penitent: SOLD."

### Tilt Station [pool table agreed, rest proposed]

**Look:** home of the Space Pool Alpha tournament. The main hall **is** a pool table: one enormous empty green room with a low rail, and doors for pockets. You come in through a corner pocket, a foot tall by comparison.

**Props:** the balls are the existing sphere item, which is one circle and no lines. Two or three on the table, sitting still, with a cue lying across it. The rack hangs in the workshop.

**Structure:** about 8 rooms. The front is a closed lobby: "Tournament in progress. Players only." You go round by the service airlock, along the hull, and up through the ball return, a long low tunnel, onto the table. Keep it to 4 pockets, one a corner, so you never see more than two or three at once. Behind the far pocket is the workshop.

**Enemies:** humans only. Two on the table, no cover but the balls. Never more than two in a room.

**Unique:** the hack squid, in the workshop. It's how they win. The door that shuts behind you is the first thing you use it on. The first wall laser is here too, sweeping an empty vault.

**Contract:** *The Pool Sharks. They win every tournament. Nobody has found the bodies of the runners-up.*

### Cinder [proposed]

**Look:** a refinery on a hot little moon. Dark red and tall. **One machine to a room**, and the machine is the room: a piston, a lift, a block on a chain. Each is a plain box that moves.

**Props:** pipe elbows and valve wheels. A control panel, which every later use of the squid needs too.

**Structure:** the squid and laser map. Each puzzle room has a panel, one thing that moves, two plain boxes and no enemies. Lower the block to make a step. Raise the piston to clear a door, or to hide behind from a beam. Then come back through the same room from the other side and use the same machine differently. Fights happen in the rooms between.

**Enemies:** humans and slag moths. Moths hold the rooms with pits and channels, where they can hover where you can't stand.

**Unique:** the Overcharged coil, behind the hardest machine.

**Contract:** *The Night Shift. They clocked in eleven years ago and have not let anyone clock out.*

### Hulk Penitent [proposed]

**Look:** DNA prison ship, cut loose and dark. Straight lines and hard edges, the opposite of Zuzax. It can't show you a thousand cells, so it shows you **the same corridor over and over**: three doors, one number on the wall, every cell empty. Block 3. Block 7. Block 12. The size comes from walking it.

**Props:** cell bars, and one bunk to a cell.

**Enemies:** humans, and one Turnkey to a corridor, still walking its round. Nobody told it.

**Structure:** about 16 rooms. Two junction rooms with two branches each, so no room needs more than three doors. Each branch is one gear check with a switch at the end that opens part of the bridge: cell blocks (squid), breached deck (vacsuit), drive shaft (boost), armory (charges). Then the Purser, who sold the ship for parts.

Repeating rooms are also quick to author: build one corridor and one cell well, then copy.

**Unique:** the Penitent's bell, on the bridge, behind the Purser. Its line when you take it is the push towards the second ending.

**Contract:** *The Skeleton Crew. Squatters aboard a surplus vessel. Contents of vessel are not your concern.*

**Story:** "Capacity 4000. Occupancy 0."

### Port Aphelion [proposed, small]

**Look:** Perihelion's docking bay and office, mirrored and spotless. Same shapes, no crates, nobody telling you to move along. It's meant to be bare, which is why it's unsettling. About 7 rooms.

**Structure:** a no-combat lobby and two ways to clear the debt.

- **Pay.** The last instalment has to be made in person. That's why you come here.
- **Don't.** Squid the other door. Three offices in a row, one lender in each with one Turnkey, polished to match the door. Everything you've paid them so far is in the safe.

Then back to the ship, and the ending you earned.

**Contract:** *The Lenders. You know who they are. They know where you live.* Issuer: a friend.

## 9. Economy

Numbers are placeholders until there are maps to play. [agreed] What to balance *toward*: [proposed]

- **Pay rises with danger.** Today Syzygy (low) pays 1575 and Zuzax (high) pays 768.
- **The absurd prices stay absurd.** A thorough player should never be able to afford an item before finding it. Bits cap at 9999, so that's the ceiling.

### The debt

**Bits are for paying off the debt, in instalments.** [agreed] Everything else is small change: the rig, the docking fee, recharges. No upgrades to buy. How it works is proposed:

- One row at the top of every shop: `pay debt`, with the **balance left** where other items show a price. Fire pays 250, or whatever you have if it's less.
- The balance is on screen every time you use a terminal, so the goal is always in front of you, going down.
- Payments are optional and never late. No interest: it could make the game unwinnable.
- Each quarter paid brings a line from the creditors, warmer each time. *"Payment received. Your kneecaps thank you."* → *"You are now a Valued Debtor."* → *"We have named a chair after you."* → *"Final payment must be made in person. Port Aphelion. Dress nicely."*
- The balance can be bigger than 9999 if needed, since you never hold it all at once. It's two more bytes in the save.

The joke lands at the end: the player has been funding the villains from the first hour.

A starting point:

| Act | Earn | Spend |
| :--- | ---: | :--- |
| 1 | 1234 (Batty Boys 334, Syzygy 900) | rig 49, docking 227 |
| 2 | 2200 over three maps | |
| 3 | 2700 over three maps | |
| 4 | 3000 over two maps | |
| Any | | debt 7500, in instalments |
| **Total** | **9134** | **7776** |

That leaves about 15% for recharges and missed scans. By the end of Act 3 you can have paid at most 5858, so nobody finishes before the Penitent.

Today: 2677 in bounties, plus wallets (5-20) and safes (27-42).

## 10. Engine work

In order. The first two unblock everything else.

1. ~~Maps must remember.~~ Built 2026-12-13.
   - Leaving a map (ship, exit trigger, map cheat) stores its whole state in a 768 B record in bank 2, one per map, up to 16. Coming back applies it: corpses where they fell with their scans, pickups, drops, barrels, unlocked doors, spent triggers, lifts, and that map's keycards.
   - **Living enemies go back to their posts at full health.** So you can't land on top of one.
   - **Dying puts you back to how things were when you landed**: the map, bits, contracts, shopping and star chart. HP and armour reset as before. [proposed, built that way]
   - Quicksave writes the records that changed since the last save, then the current state. They take the last 102 sectors of the disk.
   - Still to add when it exists: terminal hacked (1 bit a map).
2. ~~Contracts must close.~~ Built 2026-12-14. `bounty_done` (mask) and `scan_n` (targets scanned) decide which contracts are listed. Both are saved, and dying puts them back like the rest.
3. ~~Scanner beep.~~ Built.
4. **Directory search a sector at a time**, before the 32nd file. There are 23 now.
5. **Debt row at the top of the shop**, and found items sharing the shop's owned bits. Scrolling is built.
6. **Terminal text out of segment E**, before the fifth or sixth contract.
7. **More than 4 enemy types**, and the Doom three replaced.
8. **Mining charges**: place, explode (the `rkt_*` explosion was kept for this), open a `Crack` door.
9. **Ice.**
10. **Airlocks, the permanent vacsuit, breathing, suited enemies.**
11. **Hack squid**: doors, then terminals, then machinery.
12. **Wall laser.**
13. **Two endings**, shown when you leave Aphelion.
14. **Upgrades**: each one lands with its map. The Receiver needs item 1.
15. ~~Four props per map, loaded with the map.~~ Built.

## 11. Build order

1. ~~Map memory, closing contracts, contracts offered gradually.~~ Done.
2. Make the four maps gate on gear: Zuzax's boost gates, bounty targets on Verdan, first-pass bounty values.
3. **The Scorpion**, in place on Zuzax. It's the first hand-posed creature, so it shows what the others will cost.
4. Verdan, with charges, boost and the Strider.
5. Port Aphelion with the paid ending. **The game can now be finished**, at five maps.
6. Tarn, with ice, the Skate and the vacsuit. Perihelion's airlock.
7. Relay Nine (small, proves airlocks and vacuum fights), then The Breakers.
8. Tilt Station, with the squid and the first laser. The second ending.
9. Cinder and Hulk Penitent.
10. Slot 12, if there's an idea worth it.

Every step after 5 makes a complete game bigger, so it can stop anywhere. Until the squid works, take it off the shop.

## 12. Open decisions

- [ ] Where each item is found: charges on Syzygy, boost on Verdan, suit on Tarn, squid on Tilt Station?
- [ ] The shell and the coil: how strong? Does The Breakers need an item?
- [ ] Props: which of the proposed set to draw?
- [ ] The cast: Strider, Scorpion, Skate, Turnkey. Names and bodies.
- [ ] Jumping while sliding on ice?
- [ ] Dying: back to how things were when you landed? Built that way; confirm by playing it.
- [ ] The last payment has to be made in person, on Port Aphelion?

### Settled 2026-12-13

- Rooms hold a few objects, a couple of enemies and a few doors. Map ideas have to work within that.
- Tilt Station's main hall is a giant pool table. No casino.
- The creditors are behind everything.
- 10-12 maps. Bigger disk image now, two sides with one flip eventually.
- Items are found. The shop sells them at silly prices, as adverts.
- The squid opens doors, gets cash from terminals, and moves machinery up and down.
- Mining charges are in.
- Airlocks need the suit. Breathing instead of music outside.
- Imp, Pinky and Baron are replaced.
- Two endings. No `end_level`.
- The dead stay where they fell and can be scanned at any time.
- The scanner beeps when a body in the room needs scanning.
- Bits are for paying off the debt, in instalments.

### Settled 2026-12-14

- Not linear: gear gates progress, not contracts.
- Two or three contracts on offer at the start, the rest added slowly. The list scrolls.
- A contract closes only when all its targets are scanned.
