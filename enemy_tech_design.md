Enemy types are Human, Turnkey, Strider, Scorpion, Skate and Moth (ids 0-5, `ENT_*`). Turnkey, Strider and Scorpion were the Baron, Pinky and Imp and still carry their bodies and behaviour; Skate is a dummy, a copy of the Strider. Moth has the Scorpion's body but its own behaviour (`ai_moth.asm`): it hovers at its placed Y and crosses holes (`enemy_floor_ok`, `enemy_cutout_ok` and `enemy_clamp_room` special-case `ENT_MOTH`), holds at `MOTH_HOLD_R` and sidesteps between fireballs, and falls to the floor when it dies. One skeleton layout, different proportions and poses. Vertex 12 is a weapon tip parented to the right wrist.

Animation poses are authored in the editor from shareware Doom MDLs: bind mesh verts to the 13 stick joints, then **Copy selected frames**. The Animation tab previews every original MDL clip; checkboxes choose which clips to copy. Defaults keep the first pain and first death variant (extra `painb` / `deathb` clips start unchecked). In-game pain and death each pick at random among whatever matching clips were exported.

Poses are stored as variable-length frame arrays plus a per-enemy `clips` table (`name`, `start`, `len`). Animation frames are defined in local space, with signed byte offsets from the base of the creature. Overlay scale defaults to **0.7**.

With 45° baked rotation tables, budget is roughly **65 bytes per pose** (13×3 + 13×2 for gx45/gz45). Typical kept clip counts land around 54–97 poses per character (~3.5–6.3 KB).

`tools/genenemies.py` writes the six clip sets into `src/enemy_data.asm`. Role windows (stand / alert / walk / attack / …) are looked up by clip name. Pain and death are per-type variant tables (`PAIN_MAX` slots); AI rolls among `enemy_pain_n` / `enemy_death_n` exported clips.

A room holds at most two of those six (`ROOM_MAX_TYPES`). Maps saved with the old names load as the new types (`LEGACY_ENEMY_NAME` in `editor/js/model.js`).
