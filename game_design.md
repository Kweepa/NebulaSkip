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
| Contract list | 6 rows on screen, 16 in the save mask | Fine if only open contracts are listed (never more than 3 here). |
| Shop list | 6 rows on screen, bought items disappear | 5 used. |
| Terminal text (segment E) | 541 B spare | 7 more contracts need ~1.3 KB. Move the text to bank 2 or 3, both empty. |
| Enemies | 4 types, 12-16 points each | Section 6. |
| Map size | 4096 B packed, tune excluded | Syzygy is ~25 B under. This is memory, not disk. Syzygy only loads humans, so the cap can probably go up ~1 KB for maps like it. |
| Per map | 32 rooms, 24 enemies, 16 triggers (8 per room), 8 elevators | |
| Per room | 2 enemy types | |
| Frame time | nav ≤130 ms, combat ≤200 ms | |

The real budget is authoring time, so maps come in sizes: **L** (25+ rooms), **M** (14-18), **S** (6-8, one idea done well).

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
| 3 | The Breakers | Ships | M | The Chop Shop Four | Wrecks joined by airlocks | Suited humans | Cold Storage | proposed |
| 3 | Tilt Station | Station | M | The Pool Sharks | Casino front, back rooms | | Night Watch | proposed |
| 4 | Cinder | Refinery moon | M | The Night Shift | Moving machinery, lasers | Slag crab (maybe) | Undertow | proposed |
| 4 | Hulk Penitent | Ship | L | The Skeleton Crew | Everything at once | Turnkey | Long Dark | proposed |
| 5 | Port Aphelion | Station | S | The Lenders | Perihelion, but clean | Turnkey | Harbor Lights | proposed |

Spare tune: Outpost. Slot 12 is open.

## 5. Gear

**Every item is out there to be found.** [agreed] The shop sells them too, at prices you will never sensibly reach. The listing is the advert: it tells you the thing exists and what it does.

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

That is 8 shop rows with a recharge, and the screen shows 6. Bought and found items drop off the list, so pin the debt to the top, show the next five unowned, and let the rest move up as they go.

Keycards (alpha red, beta blue, gamma yellow) are per map and dropped when you leave. They gate *within* a map; gear gates *between* maps.

`shop_owned` is a 16-bit mask with 5 bits used. It is already quicksaved and can already drive remote doors. Found and bought gear should set the same bit, as the boost pack does.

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
- Fights should feel different: low gravity, long sight lines, no cover but struts. Two at a time, far apart.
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
- The type tables are sized for 4. This plan has 6: Human, Strider, Scorpion, Broodmother, Skate, Turnkey. Five if the Broodmother can be a scaled-up Scorpion.

### The cast [bird and scorpion from Steve, the rest proposed]

| Creature | Where | Silhouette | Does | Starts from |
| :--- | :--- | :--- | :--- | :--- |
| **Strider** | Verdan | Emu: two long legs, a long neck, a small head that bobs | Circles, then sprints in and kicks. Its neck is the tell: down means it's coming | Pinky |
| **Scorpion** | Zuzax | Low and wide, tail arched over the back | Claws up close, flings venom from the tail at range. | Imp |
| **Broodmother** | Zuzax, beside Kask | The same scorpion, bigger | Slow, tough, guards one room | Baron |
| **Skate** | Tarn | A flat ray with a whip tail | Slides in straight lines across the ice and can't turn until it hits something. Same rule as you | New |
| **Turnkey** | Penitent, Aphelion | Tall prison robot: box torso, one arm a ring of keys | Walks its block for ever. Slow, very hard to kill, better avoided | Baron |
| **Slag crab** | Cinder | | Only if there's time | |

One per planet is the target. Stations and ships get people and machines, which suits the story: nothing lives out there except what somebody sent. Syzygy stays human, it has no room for anything else.

### Wall laser [agreed idea, proposed details]

An environment puzzle, not an enemy. A mount on the wall sweeps a beam around a room, flat, at about knee height.

- **Read it, then beat it three ways:** time the gap, jump the beam (a plain jump clears 4 or more everywhere), or stand behind a crate, which blocks it.
- With the squid: switch it off at a panel.
- Cost: one mesh, one line to draw, and one test a frame. Enemies already have a "clear line to the player" check that knows about crates and walls, so the beam can use it.
- Draw the beam so it stops at the crate. Otherwise the cover doesn't look like cover.
- At 130-200 ms a frame, a fast beam would skip past you. Test the whole angle swept since the last frame, and keep it slow: 6-8 seconds a turn.
- Settings per mount: speed, direction, start angle, full circle or back and forth.
- First seen somewhere harmless on Tilt Station, used seriously on Cinder and the Penitent.

### Ice [agreed]

Tarn's floors, after the ice caves in Ultima Underworld II. Push off and you slide in a straight line until you hit something or reach a rough patch. You can look around and shoot while sliding, but not steer.

This is close to free. A jump already locks your heading and carries you at walking speed, and ice is the same thing without leaving the floor.

- **Ice** is a room flag, so a whole room's floor is icy. There are 7 spare flag bits.
- **Rough patches** are thin platforms or crates, 1 unit high. Standing on anything that isn't the bare floor is normal walking. No new map data.
- Stopped against a wall, you can push off in any direction, so you can't get stuck.
- Patches at least 4 units wide, so a slow frame can't carry you over one.
- Crates are the puzzle pieces: something to stop against in the right place.
- Can you jump while sliding? Suggest yes. It makes boost a way to skip a puzzle you've already understood.
- Rough patches need to look rough: a few scratch lines, or they read as plain boxes.

## 7. Gates

### What stops you today [built]

1. The freight elevator needs the Batty Boys contract.
2. The ship needs the docking fee.
3. A map needs its contract accepted. **All contracts are on offer from the start**, so once the fee is paid everything is open.

### Progression [proposed]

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
| Zuzax | Boost | The Penitent's name | Charges |
| Relay Nine | Vacsuit | | Squid |
| The Breakers | Vacsuit, boost | | Squid |
| Tilt Station | Vacsuit (in by the service lock) | **Squid** | Squid |
| Cinder | Squid | | Charges |
| Hulk Penitent | All four | | |

Each item is needed on the map where you find it, soon after you find it, and then on older maps. All three Act 2 contracts are on offer at once. Tarn and Zuzax let you in without boost, but not far.

### What unlocks a contract [proposed]

Scanning the **leader**, the highest bounty on the map, closes the contract. Closed contracts leave the list, so it never needs to scroll.

| When | On offer |
| :--- | :--- |
| Start | The Batty Boys |
| Batty Boys closed | The Deepcut Crew |
| Deepcut Crew closed | Kyllin's Band, Cold Callers, Zuzax Reavers |
| Vacsuit found | Dead Air, Chop Shop Four, Pool Sharks |
| All of Act 2 and 3 closed | The Night Shift |
| Night Shift closed | The Skeleton Crew |
| Skeleton Crew closed | The Lenders |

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

**Look:** deep green. Heavy gravity makes a plain jump feel stubby, so the map is about getting *up*: forest floor, canopy, crown. Trunks as columns, platforms as boughs, birds. A band camp, then a vault that has no business being in a jungle.

**Enemies:** humans, plus Striders on the forest floor. Long sight lines down there, so you see them decide.

| Tier | Rooms | Gate |
| :--- | :--- | :--- |
| Floor | LZ, Undergrowth, Tour Bus, Green Room, Acid Pit | Open |
| Vault | Back wall of the Acid Pit → Antechamber → Counting Room | Charges |
| Canopy | Low Boughs, Rope Walk, Lighting Rig, Crow's Nest | Boost: ledges 7-9 up |
| Crown | Main Stage: Bob, and a long drop to the LZ as the shortcut home | From the canopy |

**Unique:** the boost pack, in the Counting Room. It's the flying rig from Bob's stage show.

**Bounties:** Bob Kyllin, Levon Helmet, Robbo Robotson, Rik Dankor, Dick Manwell, Garth Hubsun.

**Story:** Counting Room: "Loan papers. One is yours."

### Tarn [proposed]

**Look:** white and pale blue, sparse. A frozen lake with a drowned settlement under it. Low gravity (around 30). Frost pillars, a call centre full of chairs.

**Enemies:** humans, and Skates out on the ice.

**Structure:** one huge lake room in the middle, seen from every height. Its floor is ice, and the rooms around it each teach one slide: to a wall, to a crate, to a patch, then a chain. Cracks in the ice take charges and drop you into the settlement; a ring of ledges takes you back up with boost.

**Unique:** the vacsuit, in a ship frozen into the lake bed. Its airlock is the first one that lets you through.

**Contract:** *The Cold Callers. They have been trying to reach you about your ship's extended warranty.*

### Zuzax [built, ungated]

**Look:** a ridge above a warren. Mushroom groves, roots through the ceiling, hanging galleries, one lit tunnel that doesn't belong.

**Enemies:** Scorpions, and the Broodmother guarding Kask. Today it's 12 Imps, Pinkies and Barons; they swap in place, at the same spots.

**To do:** all 18 doors are unlocked, so it plays as one long walk.
- **Chasm Leap**: make the crossing 12-13 units so it needs boost. Keep the climb out of the pit so a miss isn't fatal.
- A cracked wall or two for side rooms.
- A door from Warden's Hold or Sump Cavern back to Landing Ridge, opened from inside. It's 10+ rooms back otherwise.
- It pays half what Syzygy does at a higher danger.

**Story:** in Warden's Hold: "A ship's bell. PENITENT."

### Relay Nine [proposed, small]

**Look:** a needle in empty space. One corridor inside, everything else on the hull: dishes, struts, a long walk along the mast with stars on all sides (`openSky`). Very low gravity.

**Enemies:** suited humans, outside. The first fight in vacuum.

**Structure:** the airlock map. Three locks, and you can only cross between the inside sections by going outside. About 8 rooms.

**Contract:** *Dead Air. Pirate broadcasters have seized the relay. Their taste in music is also actionable.*

**Story:** the transmitter log: "All contracts. One sender."

### The Breakers [proposed]

**Look:** a ship graveyard. Three or four wrecks moored together, each a different shape and tilt: a liner, a tug, something military. Reuses the ship and viper meshes outside.

**Enemies:** humans inside, suited humans on the hulls.

**Structure:** each wreck is 3-5 rooms, joined by airlocks and tethers. Boost gaps between hulls.

**Contract:** *The Chop Shop Four. If your ship is missing, it is here. If it is not missing, park elsewhere.*

**Story:** an inventory board: "Penitent: SOLD."

### Tilt Station [proposed]

**Look:** a casino. Bright no-combat floor with tables, a bar and bored staff; grubby back rooms behind it. Hosts the pinball championships and the Space Pool Alpha tournament from the ending text.

**Structure:** the front door only gets you the casino floor. The way behind is the service airlock outside. One spectacular room: the inside of a giant pinball table, with bumpers as crates and a ramp.

**Enemies:** humans only. Hired muscle in good chairs.

**Unique:** the hack squid, in the Sharks' workshop behind the machines. It's how they win. The door that shuts behind you is the first thing you use it on. The first wall laser is here too, sweeping an empty vault.

**Contract:** *The Pool Sharks. They win every tournament. Nobody has found the bodies of the runners-up.*

### Cinder [proposed]

**Look:** a refinery on a hot little moon. Dark red, heavy verticals, cranes, pistons, vats.

**Structure:** the squid and laser map. Every big room has a panel and something that moves. A raised piston is also cover from a beam. Lower the crane to make a step, raise the piston to clear a door, then reuse the same machine from the other side.

**Enemies:** humans. Slag crabs if they get made.

**Contract:** *The Night Shift. They clocked in eleven years ago and have not let anyone clock out.*

### Hulk Penitent [proposed]

**Look:** DNA prison ship, cut loose and dark. Straight lines, hard edges, cell blocks repeating either side of a spine: the opposite of Zuzax, and cheap to draw. Cell doors all open. All cells empty.

**Enemies:** humans, and Turnkeys still walking their rounds past empty cells. Nobody told them.

**Structure:** a spine with four spokes, each a gear check, each ending in a switch that opens part of the bridge. Cell block (squid), breached deck (vacsuit), drive shaft (boost), armory (charges). Then the Purser, who sold the ship for parts.

**Contract:** *The Skeleton Crew. Squatters aboard a surplus vessel. Contents of vessel are not your concern.*

**Story:** "Capacity 4000. Occupancy 0."

### Port Aphelion [proposed, small]

**Look:** Perihelion's docking bay and office, mirrored and spotless. Same shapes, no crates, nobody telling you to move along. About 6 rooms.

**Structure:** a no-combat lobby and two ways to clear the debt.

- **Pay.** The last instalment has to be made in person. That's why you come here.
- **Don't.** Squid the other door. Three lenders, two Turnkeys polished to match the furniture, one very short fight. Everything you've paid them so far is in the safe.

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

1. **Maps must remember.** [agreed: the dead stay where they fell, and can be scanned at any time] Travelling reloads the map from scratch: enemies, pickups, keycard doors and shortcuts all reset. From reading the code (not tested), bounties do too, so the same corpses can be farmed by flying away and back.
   - **Every corpse stays for good**, scanned or not, where it died. So no bounty can ever be lost by leaving.
   - Enemies never leave the room they start in, so a corpse needs about 4 bytes: position, plus facing and which death pose. With 24 enemies that's ~100 B a map.
   - Also per map: things taken (16 B), enemies dead and scanned (6 B), doors unlocked (4 B), terminal hacked (1 bit).
   - About 125 B a map, 1.4 KB for eleven, 11 sectors on disk. Banks 2-3 are empty, so RAM is easy.
   - A corpse costs as much to draw as a live enemy, so frame times on a return visit are the same as at the end of the fight.
   - It's an extension of the save game: the quicksave holds the current map in detail, plus this record for every other one. The disk has room now. The save code has only ~57 B left in its slot, so write the records straight from bank 2, a sector at a time.
   - **Dying has to fit this too.** Restarting the map today revives everyone and clears the scans. Suggest: dying puts you back to how things were when you landed, bits included. The record already holds that.
2. **Contracts must close.** A `bounty_done` mask set by scanning the leader. It drives which contracts are listed.
3. ~~Scanner beep.~~ Built.
4. **Directory search a sector at a time**, before the 32nd file. There are 23 now.
5. **Shop list longer than the screen**: pinned debt row, found items sharing the shop's owned bits.
6. **Terminal text out of segment E**, before the fifth or sixth contract.
7. **More than 4 enemy types**, and the Doom three replaced.
8. **Mining charges**: place, explode (the `rkt_*` explosion was kept for this), open a `Crack` door.
9. **Ice.**
10. **Airlocks, the permanent vacsuit, breathing, suited enemies.**
11. **Hack squid**: doors, then terminals, then machinery.
12. **Wall laser.**
13. **Two endings**, shown when you leave Aphelion.

## 11. Build order

1. Map memory, closing contracts (engine 1-2).
2. Make the four maps play in order: Zuzax gates, contract unlocking, first-pass bounty values.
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
- [ ] The cast: Strider, Scorpion, Skate, Turnkey. Names and bodies.
- [ ] Jumping while sliding on ice?
- [ ] Dying: back to how things were when you landed?
- [ ] The last payment has to be made in person, on Port Aphelion?

### Settled 2026-12-13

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
