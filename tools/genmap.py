#!/usr/bin/env python3
"""Cook editor/maps/map<a-z>.json → packed PRGs (maps/map<a-z>.prg) + map_counts.asm + map_sizes.asm."""

from __future__ import annotations

import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from roomgeom import clamp_room_shape, nudge_door_outside, room_geometry
import genenemies
import genitems
import genambient
import mapnames

ROOT = Path(__file__).resolve().parents[1]
EDITOR_MAPS = ROOT / "editor" / "maps"
MAP_DIR = ROOT / "maps"
COUNTS_OUT = ROOT / "src" / "map_counts.asm"
SIZES_OUT = ROOT / "src" / "map_sizes.asm"
ITEM_DOC = ROOT / "editor" / "nebula.json"
BOUNTIES = ROOT / "bounties.csv"
SHOP = ROOT / "shop.csv"
BTY_DOOR_OUT = ROOT / "src" / "bty_door.asm"

ENEMY_TYPE = {
    "Human": 0,
    "Turnkey": 1,
    "Strider": 2,
    "Scorpion": 3,
    "Skate": 4,
    "Moth": 5,
}
MAP_MAX_BYTES = 4096
ROOM_MAX_TYPES = 2
# Per-map physics, game units. Editor: jumpSpeed (units/s), gravity (units/s^2).
# Engine ticks fall physics at 32 ms; header bytes are pre-scaled so the engine does no math:
#   map_jump_v = jumpSpeed * 4.096   (8.8 vy per tick = byte * 2)
#   map_grav   = gravity   * 1.0486  (8.8 accel per tick^2 = byte / 4)
# Keep defaults and maxima in sync with editor/js/model.js.
DEFAULT_JUMP_SPEED = 23.0
DEFAULT_GRAVITY = 61.0
JUMP_V_PER_UNIT = 0.032 * 256 / 2
GRAV_PER_UNIT = 0.032 * 0.032 * 256 * 4
ROOM_MAX = 32  # keep in sync with editor/js/model.js
CRATE_MAX = 255  # byte index; the per-room slice keeps the runtime cost per room
SLOPE_MAX = 16
PLAT_MAX = 20
SWITCH_MAX = 16
ELEV_MAX = 8
ENEMY_MAX = 24  # keep in sync with src/mem.asm and editor/js/model.js
TRIG_MAX = 16
TRIG_ROOM_MAX = 8
TH_MAX = 128  # keep in sync with src/mem.asm (th_taken)
REC_MAX = 768  # QSAVE_N * 128 in src/mem.asm
FACE = {"+z": 0, "-z": 1, "+x": 2, "-x": 3}
# Width × height × thickness; keep in sync with editor/js/model.js doorSizeForScale.
DOOR_SIZE_BY_SCALE = {1: (4, 5, 1), 1.5: (6, 8, 1), 2: (8, 10, 1)}
# Room colour is one Atari byte (hue<<4 | lum, bit 0 unused) written by the editor
# as "a8Bg"; keep in sync with editor/js/model.js normalizeBg.
ROOM_BG_DEFAULT = 0x24  # brown
ROOM_BG_GREY_DARK = 0x04
ROOM_BG_GREY_LIGHT = 0x0A
# Bit 0 of the room byte is free (norm_bg clears it): editor "noCombat" room flag.
# Keep in sync with ROOM_NOCOMBAT in src/mem.asm.
ROOM_NOCOMBAT = 0x01
# room_flags column (editor "openSky"): no ceiling collision. Keep in sync with
# ROOM_OPEN_SKY in src/mem.asm.
ROOM_OPEN_SKY = 0x01


def norm_bg(val) -> int:
    """A8 paper byte. Black / white paper (ink == paper, or black gutters) → grey."""
    try:
        b = int(val) & 0xFE
    except (TypeError, ValueError):
        return ROOM_BG_DEFAULT
    if b & 0xF0 == 0:
        if b < 0x04:
            return ROOM_BG_GREY_DARK
        if b >= 0x0E:
            return ROOM_BG_GREY_LIGHT
    return b


def clamp_door_scale(val) -> float:
    try:
        n = float(val)
    except (TypeError, ValueError):
        return 1.0
    if n == 2:
        return 2.0
    if n == 1.5:
        return 1.5
    return 1.0


def door_size_for_scale(scale) -> tuple[int, int, int]:
    return DOOR_SIZE_BY_SCALE[clamp_door_scale(scale)]


def apply_door_scale_aabb(d: dict) -> None:
    """Bake doorScale + face into sx/sy/sz. Keep floor Y and grow width about centre."""
    w, h, t = door_size_for_scale(d.get("doorScale"))
    face = d.get("face") or "+z"
    old_sx = int(d.get("sx") or w)
    old_sz = int(d.get("sz") or t)
    if face in ("+x", "-x"):
        sx, sy, sz = t, h, w
        d["z"] = int(d.get("z") or 0) + (old_sz - sz) // 2
    else:
        sx, sy, sz = w, h, t
        d["x"] = int(d.get("x") or 0) + (old_sx - sx) // 2
    if int(d["x"]) < 0:
        d["x"] = 0
    if int(d.get("z") or 0) < 0:
        d["z"] = 0
    d["sx"], d["sy"], d["sz"] = sx, sy, sz


def aabb_overlap(a: dict, b: dict) -> bool:
    """Inclusive face-touch counts as overlap (editor model.js)."""
    return (
        a["x"] <= b["x"] + b["sx"]
        and b["x"] <= a["x"] + a["sx"]
        and a["y"] <= b["y"] + b["sy"]
        and b["y"] <= a["y"] + a["sy"]
        and a["z"] <= b["z"] + b["sz"]
        and b["z"] <= a["z"] + a["sz"]
    )


def aabb_volume(box: dict) -> int:
    return int(box["sx"]) * int(box["sy"]) * int(box["sz"])


# Atari GTIA hue names (NTSC); index = hue nibble of the colour byte.
A8_HUE_NAMES = [
    "grey", "gold", "orange", "red-orange", "pink", "purple", "purple-blue", "blue",
    "blue", "light blue", "turquoise", "green-blue", "green", "yellow-green", "orange-green", "light orange",
]

# Level key (MAPD) for error text; set by cook_one.
_MAP_KEY = ""


def bg_colour_name(room: dict) -> str:
    """Approximate colour word + paper byte, e.g. 'brown $24'. Matches the inspector's Background."""
    b = norm_bg(room["a8Bg"]) if "a8Bg" in room else ROOM_BG_DEFAULT
    hue, lum = b >> 4, b & 0x0E
    shade = "dark" if lum <= 0x04 else "mid" if lum <= 0x06 else "light"
    word = "brown" if hue == 2 and shade == "dark" else f"{shade} {A8_HUE_NAMES[hue]}"
    return f"{word} ${b:02X}"


def room_desc(room: dict) -> str:
    """Room name (or its position when unnamed) and colour, for error text."""
    name = str(room.get("name") or "").strip() or "(unnamed)"
    return f"{name!r} ({bg_colour_name(room)})"


def nearest_room(rooms: list[dict], obj: dict) -> tuple[dict, float] | None:
    """Room whose bounding box is closest to obj, with the gap in units."""
    best: tuple[dict, float] | None = None
    for r in rooms:
        d2 = 0
        for ax in "xyz":
            lo_a, hi_a = obj[ax], obj[ax] + obj["s" + ax]
            lo_b, hi_b = r[ax], r[ax] + r["s" + ax]
            gap = max(0, lo_b - hi_a, lo_a - hi_b)
            d2 += gap * gap
        if best is None or d2 < best[1]:
            best = (r, d2)
    return (best[0], best[1] ** 0.5) if best else None


def no_room_hint(rooms: list[dict], obj: dict) -> str:
    hit = nearest_room(rooms, obj)
    if not hit:
        return "no rooms in map"
    room, gap = hit
    return f"nearest room {room_desc(room)}, {gap:g} units away"


def fail(msg: str):
    raise SystemExit(f"{_MAP_KEY + ': ' if _MAP_KEY else ''}{msg}")


def closest_elevator(trigger: dict, elevs: list[dict]) -> int | None:
    """Index of the nearest elevator by xz footprint center. Ties keep the earlier car."""
    if not elevs:
        return None
    tx = trigger["x"] + trigger["sx"] / 2
    tz = trigger["z"] + trigger["sz"] / 2
    best_i = 0
    best_d = None
    for i, elev in enumerate(elevs):
        dx = tx - (elev["x"] + elev["sx"] / 2)
        dz = tz - (elev["z"] + elev["sz"] / 2)
        d = dx * dx + dz * dz
        if best_d is None or d < best_d:
            best_d = d
            best_i = i
    return best_i


_STAND_INDEX: dict[str, dict[str, int]] = {}


def stand_var_index(enemy_type: str, stand: str) -> int:
    """Game stand-variant index (1-based, 0 = plain stand) for a placement's `stand` clip name.

    Resolved through genenemies.stand_variants on the exported clip list, so it matches the
    enemy_sv_* tables genenemies bakes into each type's pose row.
    """
    if not _STAND_INDEX:
        for name, dos in zip(genenemies.TYPES, genenemies.DOS_NAME):
            path = ROOT / "editor" / "enemies" / f"{dos}.json"
            enemy = json.loads(path.read_text(encoding="utf-8"))
            genenemies.apply_export_clips(enemy)
            _STAND_INDEX[name] = {
                c["name"]: i for i, c in enumerate(genenemies.stand_variants(enemy), 1)
            }
    return _STAND_INDEX.get(enemy_type, {}).get(stand, 0)


_TYPE_HP: dict[str, int] = {}


def enemy_hp0(enemy_type: str, placed) -> int:
    """Starting hp byte for a placement: its own `hp` (1..255), else the enemy type's hp."""
    try:
        v = int(placed)
    except (TypeError, ValueError):
        v = 0
    if v > 0:
        return min(255, v)
    if not _TYPE_HP:
        for name, dos in zip(genenemies.TYPES, genenemies.DOS_NAME):
            path = ROOT / "editor" / "enemies" / f"{dos}.json"
            enemy = json.loads(path.read_text(encoding="utf-8"))
            _TYPE_HP[name] = genenemies.enemy_hp_byte(enemy, name)
    return _TYPE_HP[enemy_type]


def room_index(rooms: list[dict], obj: dict, kind: str) -> int:
    rid = obj.get("roomId")
    id_to_i = {r.get("id"): i for i, r in enumerate(rooms)}
    if rid in id_to_i:
        return id_to_i[rid]
    fail(f"{kind} at {obj.get('x')},{obj.get('y')},{obj.get('z')} has no room ({no_room_hint(rooms, obj)})")


def unique_u8(vals: list[int], cap: int, what: str, name: str) -> tuple[list[int], list[int]]:
    seen: list[int] = []
    idx: list[int] = []
    for v in vals:
        v = v & 0xFF
        if v not in seen:
            if len(seen) >= cap:
                fail(f"room {name} has >{cap} unique {what}")
            seen.append(v)
        idx.append(seen.index(v))
    return seen, idx


def assign_missing_parents(objs: list[dict], rooms: list[dict]) -> None:
    """JSON v6 fallback: smallest overlapping room, like the old editor tree."""
    for obj in objs:
        if obj.get("kind") == "room":
            continue
        if obj.get("kind") == "doorway":
            # Door links are derived from touching hull geometry by the editor
            # (relinkAllDoors on save). Never re-infer them by AABB overlap here.
            continue
        if obj.get("roomId"):
            continue
        hits = [r for r in rooms if aabb_overlap(obj, r)]
        hits.sort(key=lambda r: aabb_volume(r))
        if hits:
            obj["roomId"] = hits[0].get("id")


def door_rooms(rooms: list[dict], d: dict) -> tuple[int, int]:
    id_to_i = {r.get("id"): i for i, r in enumerate(rooms)}
    ra = id_to_i.get(d.get("roomId"), 255)
    rb = id_to_i.get(d.get("otherRoomId"), 255)
    if ra == 255 and rb != 255:
        ra, rb = rb, 255  # stale JSON: only the second link survived
    if ra == 255:
        fail(
            f"doorway at {d.get('x')},{d.get('y')},{d.get('z')} has no owner room: "
            f"it touches no room wall ({no_room_hint(rooms, d)})"
        )
    return ra, rb


def _xz_overlap(ax: int, asx: int, bx: int, bsx: int) -> bool:
    """Strict overlap matching door.asm .oo_ovx / .oo_ovz (face-touch alone = no)."""
    return ax + asx > bx and bx + bsx > ax


def bake_door_face(door: dict, cols: list[dict]) -> int:
    """Nearer slab plane toward room collider centre (matches door.asm orient_one_door)."""
    dx, dz = int(door["x"]), int(door["z"])
    dsx, dsz = int(door["sx"]), int(door["sz"])
    if dsz <= dsx:
        chosen = None
        for c in cols:
            if int(c["sx"]) == 0:
                continue
            if _xz_overlap(int(c["x"]), int(c["sx"]), dx, dsx):
                chosen = c
                break
        if chosen is None:
            for c in cols:
                if int(c["sx"]) != 0:
                    chosen = c
                    break
        if chosen is None:
            return FACE["+z"]
        cz = int(chosen["z"]) + (int(chosen["sz"]) >> 1)
        d0 = abs(cz - dz)
        d1 = abs(cz - (dz + dsz))
        return FACE["+z"] if d1 < d0 else FACE["-z"]
    chosen = None
    for c in cols:
        if int(c["sx"]) == 0:
            continue
        if _xz_overlap(int(c["z"]), int(c["sz"]), dz, dsz):
            chosen = c
            break
    if chosen is None:
        for c in cols:
            if int(c["sx"]) != 0:
                chosen = c
                break
    if chosen is None:
        return FACE["+x"]
    cx = int(chosen["x"]) + (int(chosen["sx"]) >> 1)
    d0 = abs(cx - dx)
    d1 = abs(cx - (dx + dsx))
    return FACE["+x"] if d1 < d0 else FACE["-x"]


def xz_aabb_gap(a: dict, b: dict) -> int:
    """XZ separation between AABBs; 0 if footprints overlap or touch on an edge."""
    ax0, ax1 = a["x"], a["x"] + a["sx"]
    bx0, bx1 = b["x"], b["x"] + b["sx"]
    if ax1 < bx0:
        dx = bx0 - ax1
    elif bx1 < ax0:
        dx = ax0 - bx1
    else:
        dx = 0
    az0, az1 = a["z"], a["z"] + a["sz"]
    bz0, bz1 = b["z"], b["z"] + b["sz"]
    if az1 < bz0:
        dz = bz0 - az1
    elif bz1 < az0:
        dz = az0 - bz1
    else:
        dz = 0
    return dx + dz


def xz_strict_overlap(a: dict, b: dict) -> bool:
    """XZ interiors overlap. A shared edge is not enough."""
    return (
        int(a["x"]) < int(b["x"]) + int(b["sx"])
        and int(b["x"]) < int(a["x"]) + int(a["sx"])
        and int(a["z"]) < int(b["z"]) + int(b["sz"])
        and int(b["z"]) < int(a["z"]) + int(a["sz"])
    )


def elev_rest_floor(elev: dict, room: dict) -> int:
    """Highest collider floor under the car, else the room AABB min Y."""
    floor = int(room["y"])
    elev_y = int(elev["y"])
    best: int | None = None
    for c in room_geometry(room).get("colliders") or []:
        if int(c.get("sx") or 0) <= 0:
            continue
        cy = int(c["y"])
        if cy > elev_y:
            continue
        if not xz_strict_overlap(elev, c):
            continue
        if best is None or cy > best:
            best = cy
    return floor if best is None else best


def nearest_floor_home(elev: dict, room: dict, floor_y: int) -> int | None:
    """Upper stop so elev top meets another collider floor in this room, or None."""
    elev_sy = int(elev["sy"])
    elev_top = int(elev["y"]) + elev_sy
    best_key: tuple[int, int] | None = None
    best_home: int | None = None
    for c in room_geometry(room).get("colliders") or []:
        if int(c.get("sx") or 0) <= 0:
            continue
        cy = int(c["y"])
        if cy <= floor_y:
            continue
        home = cy - elev_sy
        if home <= floor_y:
            continue
        key = (xz_aabb_gap(elev, c), abs(cy - elev_top))
        if best_key is None or key < best_key:
            best_key = key
            best_home = home
    return best_home


def nearest_plat_home(
    elev: dict, room_i: int, plats: list[dict], plat_rooms: list[int], floor_y: int
) -> int | None:
    """Upper stop so elev top meets nearest same-room solid platform top, or None."""
    elev_sy = int(elev["sy"])
    elev_top = int(elev["y"]) + elev_sy
    best_key: tuple[int, int] | None = None
    best_home: int | None = None
    for pi, p in enumerate(plats):
        if plat_rooms[pi] != room_i:
            continue
        if p.get("collide") is False:
            continue
        surface = int(p["y"]) + int(p.get("sy") or 1)
        home = surface - elev_sy
        if home <= floor_y:
            continue
        key = (xz_aabb_gap(elev, p), abs(surface - elev_top))
        if best_key is None or key < best_key:
            best_key = key
            best_home = home
    return best_home


def nearest_door_home(elev: dict, room_id, doors: list[dict], floor_y: int) -> int | None:
    """Upper stop so elev top meets a doorway sill on this room, or None."""
    elev_sy = int(elev["sy"])
    elev_top = int(elev["y"]) + elev_sy
    best_key: tuple[int, int] | None = None
    best_home: int | None = None
    for d in doors:
        if d.get("roomId") != room_id and d.get("otherRoomId") != room_id:
            continue
        surface = int(d["y"])
        home = surface - elev_sy
        if home <= floor_y:
            continue
        key = (xz_aabb_gap(elev, d), abs(surface - elev_top))
        if best_key is None or key < best_key:
            best_key = key
            best_home = home
    return best_home


def btable(name: str, vals: list[int]) -> str:
    if not vals:
        return f"{name}\n"
    lines = [name]
    for i in range(0, len(vals), 16):
        chunk = vals[i : i + 16]
        lines.append("\t!byte " + ",".join(str(v & 0xFF) for v in chunk))
    return "\n".join(lines) + "\n"


def bounty_doors() -> list[tuple[int, str, str, str]]:
    """bounties.csv (name, desc, issuer, difficulty, map, scans[, door tag]) and shop.csv (name, desc, price[, map, door tag])
    -> one entry per row that names a door: (mask bit, map key, tag, where).
    The bit indexes the 32-bit mask bounty_acc..shop_owned_h (mem.asm): bounty i is bit i, shop item i is
    bit 16+i. Row order is the item index (genterminal.py uses the same order)."""
    import csv
    import re

    out = []
    # (file, bit base, field count without the door columns)
    for path, base, nbase in ((BOUNTIES, 0, 6), (SHOP, 16, 3)):
        i = -1
        with open(path, newline="", encoding="utf-8") as f:
            for n, r in enumerate(csv.reader(f, skipinitialspace=True), 1):
                r = [c.strip() for c in r]
                if not any(r):
                    continue
                i += 1
                nok = (nbase, nbase + 1) if path == BOUNTIES else (nbase, nbase + 2)
                if len(r) not in nok:
                    raise SystemExit(f"{path.name} line {n}: expected {' or '.join(map(str, nok))} fields, got {len(r)}")
                tag = r[-1] if len(r) > nbase else ""
                if path == BOUNTIES or tag:  # a shop row without a door has no map field
                    mi = 4 if path == BOUNTIES else 3
                    m = re.fullmatch(r"map([a-z])", r[mi].lower())
                    if not m:
                        raise SystemExit(f"{path.name} line {n}: bad map {r[mi]!r}")
                if tag:
                    out.append((base + i, "MAP" + m.group(1).upper(), tag, f"{path.name} line {n}"))
    return out


# door entry index (bounty_doors order) -> cooked remote-door tag id on its map (filled by cook_one)
BTY_DOOR_ID: dict[int, int] = {}


def obj_tag(o) -> str:
    return (o.get("tag") or "").strip()


def door_lock_key(d) -> int:
    lk = str(d.get("lockKey") or "").strip().lower()
    if lk in ("blue", "gold"):
        return 2
    if lk in ("yellow", "silver"):
        return 1
    if lk == "red":
        return 4
    if lk == "remote":
        return 3
    if d.get("locked"):
        tag = str(d.get("keyTag") or "").lower()
        if "red" in tag:
            return 4
        return 2 if "gold" in tag or "blue" in tag else 1
    return 0


def ascii_screen(s: str, maxlen: int = 40) -> list[int]:
    """ASCII screen codes for the UI font (mixed case, 32..126)."""
    line = s.replace("\r\n", "\n").split("\n", 1)[0]
    out = []
    for ch in line[:maxlen]:
        o = ord(ch)
        out.append(o if 32 <= o <= 126 else 32)
    return out


def phys_byte(level: dict, key: str, default: float, per_unit: float, map_key: str) -> int:
    """Map physics field (game units) -> one header byte; missing = default."""
    raw = level.get(key)
    val = default if raw is None else float(raw)
    b = round(val * per_unit)
    if not 0 <= b <= 255:
        raise SystemExit(f"{map_key} {key} {val} out of range (packs to {b}, max 255)")
    return b


def cook_one(level: dict, map_key: str) -> bytes:
    global _MAP_KEY
    _MAP_KEY = map_key.upper()
    objs = level["objects"]

    rooms = [o for o in objs if o["kind"] == "room"]
    assign_missing_parents(objs, rooms)
    id_to_room = {r.get("id"): r for r in rooms}
    doors = [o for o in objs if o["kind"] == "doorway"]
    for d in doors:
        apply_door_scale_aabb(d)
        room = id_to_room.get(d.get("roomId")) or id_to_room.get(d.get("otherRoomId"))
        if room:
            nudge_door_outside(d, room)
    crates = [o for o in objs if o["kind"] == "crate"]
    slopes = [o for o in objs if o["kind"] == "slope"]
    plats = [o for o in objs if o["kind"] == "platform"]
    switches = [o for o in objs if o["kind"] == "switch"]
    elevs = [o for o in objs if o["kind"] == "elevator"]
    enemies = [o for o in objs if o["kind"] == "enemy"]
    triggers = [o for o in objs if o["kind"] == "trigger"]
    things = [o for o in objs if o["kind"] in ("pickup", "boost_pack", "key")]
    spawns = [o for o in objs if o["kind"] == "spawn"]

    # Room-sorted (stable): runtime loops walk one room slice via room_*_o.
    for lst, kind in ((slopes, "slope"), (plats, "platform"), (triggers, "trigger"), (things, "pickup")):
        lst.sort(key=lambda o: room_index(rooms, o, kind))

    if not spawns:
        raise SystemExit(f"{map_key} needs a spawn")
    enabled = [o for o in spawns if o.get("enabled")]
    spawn = enabled[0] if enabled else spawns[0]

    if len(objs) > 256:
        raise SystemExit(f"{map_key} has {len(objs)} objects; map id is u8")
    # Unique id per world object (order in level.objects)
    map_id = {id(o): i for i, o in enumerate(objs)}

    TH_TYPE = {
        "small health": 0,
        "large health": 1,
        "green armor": 2,
        "blue armor": 3,
        "ammo box": 4,
        "boost pack": 5,
        "red keycard": 6,
        "yellow keycard": 7,
        "blue keycard": 8,
        "soulsphere": 9,
        "radsuit": 10,
        "bit wallet": 11,
        "bit safe": 12,
        "lightpost": 13,
        "barrel": 14,
        "health 25%": 0,
        "health 50%": 1,
        "armour": 2,
        "quad damage": 10,
        "pentagram of protection": 9,
        "ring of shadows": 10,
        "silver key": 7,
        "gold key": 8,
        "rune of earth magic": 6,
    }
    # Door type byte = mesh slot: items sit at their TH number (the map's own props in the per-map
    # slots), the four shipped doors follow (genitems.item_slots). Any item can be a door.
    DOOR_SLOT = genitems.item_slots(level, map_key)
    for cname in custom_item_names():
        if cname in DOOR_SLOT:
            TH_TYPE[cname] = DOOR_SLOT[cname]
    if max(DOOR_SLOT.values()) > 126:
        fail(f"{map_key}: {max(DOOR_SLOT.values()) + 1} item slots; door type is 7 bits")

    # Tag → first elevator index. Shared tags are one group (elev_grp).
    # Switch and summon stay single-car; a repeated tag is a cook error there.
    elev_by_tag: dict[str, int] = {}
    elev_tag_n: dict[str, int] = {}
    elev_grp_of: dict[str, int] = {}
    elev_grp: list[int] = []
    for i, e in enumerate(elevs):
        tag = (e.get("tag") or "").strip()
        if not tag:
            elev_grp.append(0)
            continue
        elev_tag_n[tag] = elev_tag_n.get(tag, 0) + 1
        if tag not in elev_grp_of:
            elev_grp_of[tag] = len(elev_grp_of) + 1
            elev_by_tag[tag] = i
        elev_grp.append(elev_grp_of[tag])

    TRIG_MSG = 0
    TRIG_END = 1
    TRIG_HURT = 2
    TRIG_SPAWN = 3  # was teleport; wakes tagged enemies (EN_GONE -> EN_IDLE), one-shot
    # 8 unused (was electrode). Do not renumber.
    TRIG_ELEV = 4
    TRIG_SUMMON = 5
    TRIG_UNLOCK = 6
    TRIG_UNHIDE = 7
    TRIG_HURT_SM = 9
    TRIG_TERM = 10  # message while inside; fire opens the DNA terminal
    TRIG_SHIP = 11  # message while inside; fire opens the ship's nebula chart
    TRIG_PURPOSE = {
        "message": TRIG_MSG,
        "end_level": TRIG_END,
        "hurt": TRIG_HURT,
        "hurt_small": TRIG_HURT_SM,
        "elevator": TRIG_ELEV,
        "summon": TRIG_SUMMON,
        "unlock": TRIG_UNLOCK,
        "unhide": TRIG_UNHIDE,
        "spawn": TRIG_SPAWN,
        "terminal": TRIG_TERM,
        "ship": TRIG_SHIP,
    }
    SW_DEST_DOOR = 0
    SW_DEST_ELEV = 1
    SW_DEST_TRIG = 2
    SW_DEST_END = 3
    SW_SHOOT = 0x80
    TRIG_ENABLE_SHIFT = 4
    TRIG_ENABLE_MAX = 14  # 15 is the spent fan-out gate (world.asm .te_elev)

    doors_by_tag: dict[str, list] = {}
    for d in doors:
        tag = obj_tag(d)
        if tag:
            doors_by_tag.setdefault(tag, []).append(d)

    door_tag_ids: dict[str, int] = {}
    for d in doors:
        if door_lock_key(d) != 3:
            continue
        tag = obj_tag(d)
        if not tag:
            raise SystemExit(f"{map_key} remote door has empty tag")
        if tag not in door_tag_ids:
            n = len(door_tag_ids) + 1
            if n > 255:
                raise SystemExit(f"{map_key} has too many remote door tags")
            door_tag_ids[tag] = n

    remote_ctrl = {tag: False for tag in door_tag_ids}
    for bi, (_bit, bkey, btag, where) in enumerate(bounty_doors()):
        if bkey != map_key:
            continue
        if btag not in door_tag_ids:
            raise SystemExit(f"{where}: no remote door tagged {btag!r} on {map_key}")
        remote_ctrl[btag] = True
        BTY_DOOR_ID[bi] = door_tag_ids[btag]
    for s in switches:
        tag = obj_tag(s)
        if tag in remote_ctrl:
            remote_ctrl[tag] = True
    for t in triggers:
        if (t.get("purpose") or "") == "unlock":
            tag = obj_tag(t)
            if tag in remote_ctrl:
                remote_ctrl[tag] = True
    for tag, ok in remote_ctrl.items():
        if not ok:
            raise SystemExit(
                f"{map_key} remote door tag {tag!r} has no switch or unlock trigger"
            )

    # Hidden non-remote doors get a tag id only for unhide triggers.
    # Assigned after remote ids so existing remote tag numbers stay put.
    for d in doors:
        if not d.get("hidden") or door_lock_key(d) == 3:
            continue
        tag = obj_tag(d)
        if not tag or tag in door_tag_ids:
            continue
        n = len(door_tag_ids) + 1
        if n > 255:
            raise SystemExit(f"{map_key} has too many door tags")
        door_tag_ids[tag] = n

    enable_tag_ids: dict[str, int] = {}
    for t in triggers:
        et = (t.get("enableTag") or "").strip()
        if not et:
            continue
        if et not in enable_tag_ids:
            n = len(enable_tag_ids) + 1
            if n > TRIG_ENABLE_MAX:
                raise SystemExit(
                    f"{map_key} has too many trigger enable tags (max {TRIG_ENABLE_MAX})"
                )
            enable_tag_ids[et] = n
    enable_ctrl = {tag: False for tag in enable_tag_ids}
    for s in switches:
        tag = obj_tag(s)
        if tag in enable_ctrl:
            enable_ctrl[tag] = True
    for tag, ok in enable_ctrl.items():
        if not ok:
            raise SystemExit(f"{map_key} trigger enable tag {tag!r} has no switch")

    # Rooms SoA
    room_x = [r["x"] for r in rooms]
    room_y = [r["y"] for r in rooms]
    room_z = [r["z"] for r in rooms]
    room_sx = [r["sx"] for r in rooms]
    room_sy = [r["sy"] for r in rooms]
    room_sz = [r["sz"] for r in rooms]
    room_bg = [
        (norm_bg(r["a8Bg"]) if "a8Bg" in r else ROOM_BG_DEFAULT)
        | (ROOM_NOCOMBAT if r.get("noCombat") else 0)
        for r in rooms
    ]
    room_flags = [ROOM_OPEN_SKY if r.get("openSky") else 0 for r in rooms]
    room_id = [map_id[id(r)] for r in rooms]

    col_x: list[int] = []
    col_y: list[int] = []
    col_z: list[int] = []
    col_sx: list[int] = []
    col_sy: list[int] = []
    col_sz: list[int] = []
    cut_x: list[int] = []
    cut_y: list[int] = []
    cut_z: list[int] = []
    cut_sx: list[int] = []
    cut_sy: list[int] = []
    cut_sz: list[int] = []
    room_nv: list[int] = []
    room_ne: list[int] = []
    room_vo: list[int] = []
    room_eo: list[int] = []
    room_nx: list[int] = []
    room_nz: list[int] = []
    room_uo: list[int] = []
    room_zo: list[int] = []
    mesh_ux: list[int] = []
    mesh_uz: list[int] = []
    mesh_vy: list[int] = []
    mesh_xid: list[int] = []
    mesh_zid: list[int] = []
    mesh_col: list[int] = []
    mesh_e0: list[int] = []
    mesh_e1: list[int] = []

    for r in rooms:
        geom = room_geometry(r)
        cols = geom["colliders"]
        if len(cols) > 3:
            fail(f"room {room_desc(r)} has {len(cols)} floor areas (max 3)")
        while len(cols) < 3:
            cols.append({"x": 0, "y": 0, "z": 0, "sx": 0, "sy": 0, "sz": 0})
        for c in cols:
            col_x.append(int(c["x"]) & 0xFF)
            col_y.append(int(c["y"]) & 0xFF)
            col_z.append(int(c["z"]) & 0xFF)
            col_sx.append(int(c["sx"]) & 0xFF)
            col_sy.append(int(c["sy"]) & 0xFF)
            col_sz.append(int(c["sz"]) & 0xFF)
        cuts = geom.get("cutouts", [])[:2]
        while len(cuts) < 2:
            cuts.append({"x": 0, "y": 0, "z": 0, "sx": 0, "sy": 0, "sz": 0})
        for c in cuts:
            cut_x.append(int(c["x"]) & 0xFF)
            cut_y.append(int(c["y"]) & 0xFF)
            cut_z.append(int(c["z"]) & 0xFF)
            cut_sx.append(int(c["sx"]) & 0xFF)
            cut_sy.append(int(c["sy"]) & 0xFF)
            cut_sz.append(int(c["sz"]) & 0xFF)
        if clamp_room_shape(r.get("shape")) == "box":
            room_nv.append(0)
            room_ne.append(0)
            room_vo.append(0)
            room_eo.append(0)
            room_nx.append(0)
            room_nz.append(0)
            room_uo.append(0)
            room_zo.append(0)
            continue
        verts = geom["verts"]
        edges = geom["edges"]
        rname = room_desc(r)
        if len(verts) > 16:
            fail(f"room {rname} has {len(verts)} verts (max 16)")
        if len(edges) > 32:
            fail(f"room {rname} has {len(edges)} edges (max 32)")
        ux, xid = unique_u8([int(v["x"]) for v in verts], 4, "X", rname)
        uz, zid = unique_u8([int(v["z"]) for v in verts], 4, "Z", rname)
        pairs: list[tuple[int, int]] = []
        col: list[int] = []
        for xi, zi in zip(xid, zid):
            p = (xi, zi)
            if p not in pairs:
                if len(pairs) >= 16:
                    fail(f"room {rname} has >16 unique XZ columns")
                pairs.append(p)
            col.append(pairs.index(p))
        room_nv.append(len(verts))
        room_ne.append(len(edges))
        room_vo.append(len(mesh_vy))
        room_eo.append(len(mesh_e0))
        room_nx.append(len(ux))
        room_nz.append(len(uz))
        room_uo.append(len(mesh_ux))
        room_zo.append(len(mesh_uz))
        mesh_ux.extend(ux)
        mesh_uz.extend(uz)
        for v, xi, zi, ci in zip(verts, xid, zid, col):
            mesh_vy.append(int(v["y"]) & 0xFF)
            mesh_xid.append(xi)
            mesh_zid.append(zi)
            mesh_col.append(ci)
        for e in edges:
            mesh_e0.append(int(e["a"]) & 0xFF)
            mesh_e1.append(int(e["b"]) & 0xFF)

    # Doors — one baked instance per owning room, face toward that room
    room_cols: list[list[dict]] = []
    for r in rooms:
        cols = room_geometry(r)["colliders"]
        while len(cols) < 3:
            cols.append({"x": 0, "y": 0, "z": 0, "sx": 0, "sy": 0, "sz": 0})
        room_cols.append(cols[:3])

    by_room: list[list[dict]] = [[] for _ in rooms]
    for d in doors:
        ra, rb = door_rooms(rooms, d)
        key = door_lock_key(d)
        dt = str(d.get("doorType") or "Tech").strip()
        if dt not in DOOR_SLOT:
            fail(f"{map_key}: unknown door type {dt!r} (not an item)")
        dtype = DOOR_SLOT[dt]  # absolute mesh slot (item_mesh.asm); bit 7 stays DOOR_HIDDEN
        if d.get("hidden"):
            dtype |= 0x80
        did = map_id[id(d)]
        ot = obj_tag(d)
        tag_id = door_tag_ids[ot] if ot and (key == 3 or d.get("hidden")) else 0
        base = {
            "x": d["x"],
            "y": d["y"],
            "z": d["z"],
            "sx": d["sx"],
            "sy": d["sy"],
            "sz": d["sz"],
            "key": key,
            "type": dtype,
            "id": did,
            "tag": tag_id,
        }
        by_room[ra].append({**base, "face": bake_door_face(d, room_cols[ra]), "other": rb})
        if rb != 255:
            by_room[rb].append({**base, "face": bake_door_face(d, room_cols[rb]), "other": ra})

    door_x: list[int] = []
    door_y: list[int] = []
    door_z: list[int] = []
    door_sx: list[int] = []
    door_sy: list[int] = []
    door_sz: list[int] = []
    door_face: list[int] = []
    door_key: list[int] = []
    door_type: list[int] = []
    door_other: list[int] = []
    door_tag: list[int] = []
    room_door_o: list[int] = []
    room_ndoor: list[int] = []
    for lst in by_room:
        room_door_o.append(len(door_x))
        room_ndoor.append(len(lst))
        for inst in lst:
            door_x.append(inst["x"])
            door_y.append(inst["y"])
            door_z.append(inst["z"])
            door_sx.append(inst["sx"])
            door_sy.append(inst["sy"])
            door_sz.append(inst["sz"])
            door_face.append(inst["face"])
            door_key.append(inst["key"])
            door_type.append(inst["type"])
            door_other.append(inst["other"])
            door_tag.append(inst["tag"])

    if len(door_x) > 255:
        raise SystemExit(f"{map_key} has {len(door_x)} baked doors (max 255)")

    # Crates
    crate_x, crate_y, crate_z = [], [], []
    crate_sx, crate_sy, crate_sz, crate_room = [], [], [], []
    crate_flags = []
    crate_id = []
    for c in crates:
        ri = room_index(rooms, c, "crate")
        crate_x.append(c["x"])
        crate_y.append(c["y"])
        crate_z.append(c["z"])
        crate_sx.append(c["sx"])
        crate_sy.append(c["sy"])
        crate_sz.append(c["sz"])
        crate_room.append(ri)
        # 2 = hidden collider (not drawn, shots and sight pass); 1 = stroke all edges
        crate_flags.append(2 if c.get("playerOnly") else 1 if c.get("allEdges") else 0)
        crate_id.append(map_id[id(c)])
    # Solid props: a hidden crate (flags bit 1 = not drawn) holding the mesh bbox. The prop itself
    # is still drawn as a thing.
    item_meshes, item_custom, item_meta = genitems.load_item_meshes()
    for b in things:
        box = item_collide_box(b, item_meshes, item_custom, item_meta)
        if not box:
            continue
        crate_x.append(box[0])
        crate_y.append(box[1])
        crate_z.append(box[2])
        crate_sx.append(box[3])
        crate_sy.append(box[4])
        crate_sz.append(box[5])
        crate_room.append(room_index(rooms, b, "pickup"))
        crate_flags.append(2)
        crate_id.append(map_id[id(b)])
    # Room-sorted (stable) so the runtime walks one room slice via room_crate_o.
    order = sorted(range(len(crate_room)), key=lambda i: crate_room[i])
    for col in (crate_x, crate_y, crate_z, crate_sx, crate_sy, crate_sz, crate_room, crate_flags, crate_id):
        col[:] = [col[i] for i in order]

    # Slopes
    slope_x, slope_y, slope_z = [], [], []
    slope_sx, slope_sy, slope_sz = [], [], []
    slope_axis, slope_dir, slope_room = [], [], []
    slope_id, slope_flags = [], []
    for s in slopes:
        ri = room_index(rooms, s, "slope")
        slope_x.append(s["x"])
        slope_y.append(s["y"])
        slope_z.append(s["z"])
        slope_sx.append(s["sx"])
        slope_sy.append(s["sy"])
        slope_sz.append(s["sz"])
        slope_axis.append(0 if s.get("axis") == "x" else 1)
        slope_dir.append(1 if s.get("dir", 1) >= 0 else 0)  # 1=+ 0=-
        slope_room.append(ri)
        slope_id.append(map_id[id(s)])
        slope_flags.append(int(s.get("flags") or 0) & 3)

    # Platforms (horizontal floor quads)
    plat_x, plat_y, plat_z = [], [], []
    plat_sx, plat_sz, plat_room, plat_solid = [], [], [], []
    plat_id = []
    for p in plats:
        ri = room_index(rooms, p, "platform")
        plat_x.append(p["x"])
        plat_y.append(int(p["y"]) + int(p.get("sy") or 1))
        plat_z.append(p["z"])
        plat_sx.append(p["sx"])
        plat_sz.append(p["sz"])
        plat_room.append(ri)
        plat_solid.append(0 if p.get("collide") is False else 1)
        plat_id.append(map_id[id(p)])

    # Elevators (toggle only)
    elev_x, elev_y, elev_z = [], [], []
    elev_sx, elev_sy, elev_sz = [], [], []
    elev_home, elev_dest, elev_room = [], [], []
    elev_id, elev_flags = [], []
    for e in elevs:
        ri = room_index(rooms, e, "elevator")
        elev_x.append(e["x"])
        elev_y.append(e["y"])
        elev_z.append(e["z"])
        elev_sx.append(e["sx"])
        elev_sy.append(e["sy"])
        elev_sz.append(e["sz"])
        auto = e.get("elevAuto") is not False
        if auto:
            floor_y = elev_rest_floor(e, rooms[ri])
            home = e["y"]
            dest = floor_y
            if e["y"] <= floor_y:
                dest = e["y"]
                raised = nearest_floor_home(e, rooms[ri], floor_y)
                if raised is None:
                    raised = nearest_plat_home(e, ri, plats, plat_room, floor_y)
                if raised is None:
                    raised = nearest_door_home(e, rooms[ri].get("id"), doors, floor_y)
                if raised is not None:
                    home = raised
        else:
            low = 0 if e.get("elevLow") is None else int(e["elevLow"])
            high = 1 if e.get("elevHigh") is None else int(e["elevHigh"])
            if high <= low:
                high = low + 1
            room_min_y = int(rooms[ri]["y"])
            dest = room_min_y + low
            home = room_min_y + high
        elev_home.append(home)
        elev_dest.append(dest)
        elev_room.append(ri)
        elev_id.append(map_id[id(e)])
        elev_flags.append(1 if e.get("elevSlow") else 0)

    # Switches
    sw_x, sw_y, sw_z = [], [], []
    sw_sx, sw_sy, sw_sz = [], [], []
    sw_kind, sw_tag, sw_room, sw_face = [], [], [], []
    sw_id = []
    for s in switches:
        ri = room_index(rooms, s, "switch")
        tag = obj_tag(s)
        tagged_doors = doors_by_tag.get(tag, [])
        in_elev = tag in elev_by_tag
        in_trig = tag in enable_tag_ids
        hits = int(in_elev) + int(bool(tagged_doors)) + int(in_trig)
        if s.get("endLevel"):
            kind, arg = SW_DEST_END, 0
        elif not tag:
            kind, arg = 255, 0
        elif hits > 1:
            raise SystemExit(
                f"{map_key} switch tag {tag!r} matches more than one of elevator, doorway, trigger"
            )
        elif in_elev:
            if elev_tag_n[tag] > 1:
                raise SystemExit(
                    f"{map_key} switch tag {tag!r} matches more than one elevator"
                )
            kind, arg = SW_DEST_ELEV, elev_by_tag[tag]
        elif tagged_doors:
            for d in tagged_doors:
                if door_lock_key(d) != 3:
                    raise SystemExit(
                        f"{map_key} switch tag {tag!r} matches a non-remote doorway"
                    )
            kind, arg = SW_DEST_DOOR, door_tag_ids[tag]
        elif in_trig:
            kind, arg = SW_DEST_TRIG, enable_tag_ids[tag]
        else:
            raise SystemExit(f"{map_key} switch tag {tag!r} has no destination")
        if s.get("shootable") and kind <= SW_DEST_END:
            kind |= SW_SHOOT
        sw_x.append(s["x"])
        sw_y.append(s["y"])
        sw_z.append(s["z"])
        sw_sx.append(s["sx"])
        sw_sy.append(s["sy"])
        sw_sz.append(s["sz"])
        sw_kind.append(kind)
        sw_tag.append(arg)
        sw_room.append(ri)
        sw_face.append(FACE.get(s.get("face") or "+z", 0))
        sw_id.append(map_id[id(s)])

    # Enemies
    en_x, en_y, en_z = [], [], []
    en_type, en_rot, en_room = [], [], []
    en_id = []
    en_tag = []
    en_bty = []  # bounty n (bits paid = 4n-1); 0 = not a bounty
    en_bnm = []  # bounty name: offset into text_blob (filled after the trigger texts)
    en_hp0 = []  # starting hp byte: placed enemy "hp", else the type's hp (genenemies.enemy_hp_byte)
    en_tag_ids: dict[str, int] = {}  # enemy tag -> 1..N (0 = untagged)
    for e in enemies:
        etag = (e.get("tag") or "").strip()
        if etag and etag not in en_tag_ids:
            en_tag_ids[etag] = len(en_tag_ids) + 1
    for e in enemies:
        ri = room_index(rooms, e, "enemy")
        name = e.get("enemy") or "Human"
        if name not in ENEMY_TYPE:
            raise SystemExit(f"unknown enemy type {name}")
        # Center of placement box (feet on y)
        en_x.append(e["x"] + e["sx"] // 2)
        en_y.append(e["y"])
        en_z.append(e["z"] + e["sz"] // 2)
        en_type.append(ENEMY_TYPE[name])
        # Bits 0-2 octant, bits 3-5 stand variant (init_enemies splits them). Variants only
        # play in no-combat rooms, so the runtime needs no room check: zero it elsewhere.
        stand = 0
        if e.get("stand") and rooms[ri].get("noCombat"):
            stand = stand_var_index(name, e["stand"])
            if not stand:
                print(f"{map_key}: {name} stand {e['stand']!r} is not an exported stand animation; using the plain stand")
        en_rot.append((int(e.get("rot") or 0) & 7) | (stand << 3))
        en_hp0.append(enemy_hp0(name, e.get("hp")))
        en_room.append(ri)
        en_tag.append(en_tag_ids.get((e.get("tag") or "").strip(), 0))
        bits = int(e.get("bounty") or 0)
        if bits:
            if bits < 3 or bits > 1019 or (bits + 1) % 4:
                raise SystemExit(
                    f"{map_key} enemy bounty {bits} must be 4n-1 (3, 7, 11 ... 1019)"
                )
            en_bty.append((bits + 1) // 4)
        else:
            en_bty.append(0)
        en_id.append(map_id[id(e)])

    # Triggers
    tr_x, tr_y, tr_z = [], [], []
    tr_sx, tr_sy, tr_sz, tr_room = [], [], [], []
    tr_purpose, tr_arg, tr_id = [], [], []
    text_blob: list[int] = []
    next_grp = len(elev_grp_of)
    for t in triggers:
        ri = room_index(rooms, t, "trigger")
        purpose_s = t.get("purpose") or "message"
        if purpose_s not in TRIG_PURPOSE:
            raise SystemExit(f"unknown trigger purpose {purpose_s!r}")
        purpose = TRIG_PURPOSE[purpose_s]
        arg = 0
        if purpose in (TRIG_MSG, TRIG_TERM, TRIG_SHIP):
            text = t.get("text") or ""
            arg = len(text_blob)
            if arg > 255:
                raise SystemExit(f"{map_key} trigger message text offset {arg} exceeds 255 (tr_arg is one byte)")
            chars = ascii_screen(text)
            text_blob.extend(chars)
            text_blob.append(0)  # NUL
        elif purpose == TRIG_ELEV:
            tag = (t.get("tag") or "").strip()
            if not tag:
                i = closest_elevator(t, elevs)
                if i is None:
                    raise SystemExit(f"elevator trigger tag {tag!r} has no elevator")
                # Untagged cars are group 0, which would match every untagged car.
                if elev_grp[i] == 0:
                    next_grp += 1
                    elev_grp[i] = next_grp
                arg = elev_grp[i]
            elif tag not in elev_grp_of:
                raise SystemExit(f"elevator trigger tag {tag!r} has no elevator")
            else:
                arg = elev_grp_of[tag]
        elif purpose == TRIG_SUMMON:
            tag = (t.get("tag") or "").strip()
            if not tag:
                i = closest_elevator(t, elevs)
                if i is None:
                    raise SystemExit(f"summon trigger tag {tag!r} has no elevator")
                arg = i
            elif tag not in elev_by_tag:
                raise SystemExit(f"summon trigger tag {tag!r} has no elevator")
            elif elev_tag_n[tag] > 1:
                raise SystemExit(
                    f"{map_key} summon trigger tag {tag!r} matches more than one elevator"
                )
            else:
                arg = elev_by_tag[tag]
        elif purpose == TRIG_UNLOCK:
            tag = obj_tag(t)
            remote_hit = any(
                door_lock_key(d) == 3 and obj_tag(d) == tag for d in doors
            )
            if remote_hit:
                arg = door_tag_ids[tag]
            elif tag in elev_by_tag:
                raise SystemExit(
                    f"{map_key} unlock trigger tag {tag!r} is an elevator (use elevator/summon)"
                )
            elif tag in doors_by_tag:
                raise SystemExit(
                    f"{map_key} unlock trigger tag {tag!r} matches a non-remote doorway"
                )
            else:
                raise SystemExit(
                    f"{map_key} unlock trigger tag {tag!r} has no remote door"
                )
        elif purpose == TRIG_UNHIDE:
            tag = obj_tag(t)
            if tag in elev_by_tag:
                raise SystemExit(
                    f"{map_key} unhide trigger tag {tag!r} is an elevator (use elevator/summon)"
                )
            group = doors_by_tag.get(tag, [])
            hidden = [d for d in group if d.get("hidden")]
            if not hidden:
                if group:
                    raise SystemExit(
                        f"{map_key} unhide trigger tag {tag!r} matches a doorway that is not hidden"
                    )
                raise SystemExit(
                    f"{map_key} unhide trigger tag {tag!r} has no hidden door"
                )
            if len(hidden) != len(group):
                raise SystemExit(
                    f"{map_key} unhide trigger tag {tag!r} matches a doorway that is not hidden"
                )
            if any(obj_tag(s) == tag for s in switches):
                raise SystemExit(
                    f"{map_key} unhide trigger tag {tag!r} is also a switch"
                )
            if any(
                (u.get("purpose") or "") == "unlock" and obj_tag(u) == tag
                for u in triggers
            ):
                raise SystemExit(
                    f"{map_key} unhide trigger tag {tag!r} is also an unlock trigger"
                )
            arg = door_tag_ids[tag]
        elif purpose == TRIG_SPAWN:
            tag = (t.get("tag") or "").strip()
            if tag not in en_tag_ids:
                raise SystemExit(
                    f"{map_key} spawn trigger tag {tag!r} matches no tagged enemy"
                )
            arg = en_tag_ids[tag]
        tr_x.append(t["x"])
        tr_y.append(t["y"])
        tr_z.append(t["z"])
        tr_sx.append(t["sx"])
        tr_sy.append(t["sy"])
        tr_sz.append(t["sz"])
        et = (t.get("enableTag") or "").strip()
        gated = (enable_tag_ids[et] << TRIG_ENABLE_SHIFT) if et else 0
        tr_room.append(ri)
        tr_purpose.append(purpose | gated)
        tr_arg.append(arg)
        tr_id.append(map_id[id(t)])

    # Bounty names go after every trigger text so trigger offsets don't move.
    for e, bty in zip(enemies, en_bty):
        if not bty:
            en_bnm.append(0)
            continue
        off = len(text_blob)
        if off > 255:
            raise SystemExit(
                f"{map_key} bounty name offset {off} exceeds 255 (en_bnm is one byte): "
                "shorten trigger texts or bounty names"
            )
        en_bnm.append(off)
        text_blob.extend(ascii_screen((e.get("bountyName") or "").strip() or "unknown", 20))
        text_blob.append(0)

    by_room_tr: dict[int, int] = {}
    for ri in tr_room:
        by_room_tr[ri] = by_room_tr.get(ri, 0) + 1
    for ri, n in by_room_tr.items():
        if n > TRIG_ROOM_MAX:
            raise SystemExit(
                f"{map_key} room {ri} has {n} triggers (max {TRIG_ROOM_MAX})"
            )

    # Things
    th_x, th_y, th_z, th_type, th_room = [], [], [], [], []
    th_ori = []  # bits 0-2 = Y facing in 45-degree steps (static items), bits 6-7 = scale shift (1x/2x/4x/8x)
    th_id = []
    for b in things:
        kind = b.get("kind")
        ri = room_index(rooms, b, "pickup")
        if kind == "key":
            tag = f"{b.get('tag') or ''} {b.get('keyTag') or ''} {b.get('pickup') or ''}".lower()
            if "red" in tag:
                bt = 6
            elif "blue" in tag or "gold" in tag:
                bt = 8
            else:
                bt = 7
        else:
            name = (b.get("pickup") or b.get("boost_pack") or "ammo box").strip()
            if name not in TH_TYPE:
                fail(f"{map_key}: unknown item {name!r} (not a built-in or customItems entry)")
            bt = TH_TYPE[name]
        th_x.append(b["x"])
        th_y.append(b["y"])
        th_z.append(b["z"])
        th_type.append(bt)
        th_room.append(ri)
        sc = int(b.get("scale") or (8 if b.get("big") else 1))  # "big" = legacy 8x flag
        if sc not in (1, 2, 4, 8):
            fail(f"{map_key}: item scale {sc} (must be 1, 2, 4 or 8)")
        th_ori.append((int(b.get("rot") or 0) & 7) | ({1: 0, 2: 1, 4: 2, 8: 3}[sc] << 6))
        th_id.append(map_id[id(b)])

    spawn_room = room_index(rooms, spawn, "spawn")
    spawn_id = map_id[id(spawn)]

    caps = [
        (rooms, ROOM_MAX, "rooms"),
        (crate_x, CRATE_MAX, "crates (incl. solid props)"),
        (slopes, SLOPE_MAX, "slopes"),
        (plats, PLAT_MAX, "platforms"),
        (switches, SWITCH_MAX, "switches"),
        (elevs, ELEV_MAX, "elevators"),
        (enemies, ENEMY_MAX, "enemies"),
        (triggers, TRIG_MAX, "triggers"),
        (things, TH_MAX, "things"),
    ]
    for lst, cap, what in caps:
        if len(lst) > cap:
            raise SystemExit(f"{map_key} has {len(lst)} {what} (max {cap})")
    # Saved state of one map (src/a8qsave.asm): 16 bytes an enemy, one per thing / baked door /
    # trigger / elevator, and 60 fixed.
    rec = 16 * len(enemies) + len(things) + len(door_x) + len(triggers) + len(elevs) + 60
    if rec > REC_MAX:
        raise SystemExit(f"{map_key} needs {rec} B of saved state (max {REC_MAX})")

    # Per-room cap (streaming holds at most ROOM_MAX_TYPES banks).
    by_room: dict[int, set[int]] = {}
    for r, t in zip(en_room, en_type):
        by_room.setdefault(r, set()).add(t)
    for r, ts in sorted(by_room.items()):
        if len(ts) > ROOM_MAX_TYPES:
            raise SystemExit(
                f"{map_key} room {r} uses {len(ts)} enemy types "
                f"(max {ROOM_MAX_TYPES})"
            )
    jump_v = phys_byte(level, "jumpSpeed", DEFAULT_JUMP_SPEED, JUMP_V_PER_UNIT, map_key)
    grav = phys_byte(level, "gravity", DEFAULT_GRAVITY, GRAV_PER_UNIT, map_key)

    n_ux, n_uz = len(mesh_ux), len(mesh_uz)
    n_vert, n_edge = len(mesh_vy), len(mesh_e0)
    for n, what in (
        (n_ux, "unique X"),
        (n_uz, "unique Z"),
        (n_vert, "mesh verts"),
        (n_edge, "mesh edges"),
    ):
        if n > 255:
            msg = f"{map_key} {what} length {n} > 255"
            if what == "mesh edges":
                msg += (
                    "\nBox rooms cost 0 edges; L is 18, T and S are 24. "
                    "Turn one into a box (T or S to L only saves 6)."
                )
            raise SystemExit(msg)

    payload = bytearray()
    payload.extend(
        [
            len(rooms),
            len(door_x),
            len(crate_x),
            len(slopes),
            len(plats),
            len(switches),
            len(elevs),
            len(enemies),
            len(triggers),
            len(things),
            jump_v,  # map_jump_v
        ]
    )
    payload.extend([grav, 0])  # map_grav, map_pad
    payload.extend([n_ux, n_uz, n_vert, n_edge])
    payload.extend(
        [
            spawn["x"] & 0xFF,
            spawn["y"] & 0xFF,
            spawn["z"] & 0xFF,
            int(spawn.get("rot") or 0) & 7,
            spawn_room,
            spawn_id,
        ]
    )
    payload.extend(ascii_screen(level.get("name") or ""))
    payload.append(0)
    # Enter-card verb ("docking at"); empty = HUD falls back to "entering".
    payload.extend(ascii_screen(level.get("enterVerb") or "", 16))
    payload.append(0)

    def add(vals: list[int]) -> None:
        payload.extend(v & 0xFF for v in vals)

    add(room_x)
    add(room_y)
    add(room_z)
    add(room_sx)
    add(room_sy)
    add(room_sz)
    add(room_bg)
    add(room_flags)
    add(col_x)
    add(col_y)
    add(col_z)
    add(col_sx)
    add(col_sy)
    add(col_sz)
    add(cut_x)
    add(cut_y)
    add(cut_z)
    add(cut_sx)
    add(cut_sy)
    add(cut_sz)
    add(room_nv)
    add(room_ne)
    add(room_vo)
    add(room_eo)
    add(room_nx)
    add(room_nz)
    add(room_uo)
    add(room_zo)
    add(room_door_o)
    add(room_ndoor)
    add(mesh_ux)
    add(mesh_uz)
    add(mesh_vy)
    add(mesh_xid)
    add(mesh_zid)
    add(mesh_col)
    add(mesh_e0)
    add(mesh_e1)
    add(door_x)
    add(door_y)
    add(door_z)
    add(door_sx)
    add(door_sy)
    add(door_sz)
    add(door_face)
    add(door_key)
    add(door_type)
    add(door_other)
    add(door_tag)
    add(crate_x)
    add(crate_y)
    add(crate_z)
    add(crate_sx)
    add(crate_sy)
    add(crate_sz)
    add(crate_room)
    add(crate_flags)
    add(slope_x)
    add(slope_y)
    add(slope_z)
    add(slope_sx)
    add(slope_sy)
    add(slope_sz)
    add(slope_axis)
    add(slope_dir)
    add(slope_room)
    add(slope_flags)
    add(plat_x)
    add(plat_y)
    add(plat_z)
    add(plat_sx)
    add(plat_sz)
    add(plat_room)
    add(plat_solid)
    add(elev_x)
    add(elev_y)
    add(elev_z)
    add(elev_sx)
    add(elev_sy)
    add(elev_sz)
    add(elev_home)
    add(elev_dest)
    add(elev_room)
    add(elev_id)
    add(elev_grp)
    add(elev_flags)
    add(sw_x)
    add(sw_y)
    add(sw_z)
    add(sw_sx)
    add(sw_sy)
    add(sw_sz)
    add(sw_kind)
    add(sw_tag)
    add(sw_room)
    add(sw_face)
    add(en_x)
    add(en_y)
    add(en_z)
    add(en_type)
    add(en_rot)
    add(en_room)
    add(en_tag)
    add(en_bty)
    add(en_bnm)
    add(en_hp0)
    add(tr_x)
    add(tr_y)
    add(tr_z)
    add(tr_sx)
    add(tr_sy)
    add(tr_sz)
    add(tr_room)
    add(tr_purpose)
    add(tr_arg)
    add(th_x)
    add(th_y)
    add(th_z)
    add(th_type)
    add(th_room)
    add(th_ori)
    # room_<type>_o: first index of each room's slice (nrooms+1; last = count)
    for lst in (crate_room, slope_room, plat_room, tr_room, th_room):
        add([sum(1 for r in lst if r < i) for i in range(len(rooms) + 1)])
    # Ambient tune (level "tune", tools/genambient.py): length word + tune bytes, between the
    # columns and the text. bind_map reads the word to find map_text. Not counted against
    # MAP_MAX_BYTES (genambient caps a tune; checkheap sees the whole map).
    tune = genambient.map_block(level.get("tune"), map_key)
    text = bytes(text_blob if text_blob else [0])

    if len(payload) + len(text) > MAP_MAX_BYTES:
        raise SystemExit(
            f"{map_key} packed size {len(payload) + len(text)} exceeds {MAP_MAX_BYTES}"
        )
    payload.extend(tune)
    payload.extend(text)
    return bytes(payload)


ENUMS = """; Generated by tools/genmap.py — counts / types (runtime n* live in BSS)
ROOM_MAX	= 32
CRATE_MAX	= 255
SLOPE_MAX	= 16
PLAT_MAX	= 20
SWITCH_MAX	= 16
ELEV_MAX	= 8
TRIG_MAX	= 16
TRIG_ROOM_MAX	= 8
ROOM_MAX_TYPES	= 2
MAP_MAX_BYTES	= 4096
ENEMY_POSE_MAX	= 7680
MAP_NLEVELS	= @NLEVELS@
TRIG_MSG	= 0
TRIG_END	= 1
TRIG_HURT	= 2
TRIG_SPAWN	= 3
; 8 unused (was electrode). Do not renumber.
TRIG_ELEV	= 4
TRIG_SUMMON	= 5
TRIG_UNLOCK	= 6
TRIG_UNHIDE	= 7
TRIG_HURT_SM	= 9
TRIG_TERM	= 10
TRIG_SHIP	= 11
TRIG_PURPOSE_MASK	= $0F
TRIG_GATED_MASK	= $F0
SW_DEST_DOOR	= 0
SW_DEST_ELEV	= 1
SW_DEST_TRIG	= 2
SW_DEST_END	= 3
SW_SHOOT	= $80
FACE_PZ	= 0
FACE_MZ	= 1
FACE_PX	= 2
FACE_MX	= 3
TH_HEALTH_SM	= 0
TH_HEALTH_LG	= 1
TH_ARMOR_G	= 2
TH_ARMOR_B	= 3
TH_BULLETS	= 4
TH_BOOST_PACK	= 5
TH_KEY_RED	= 6
TH_KEY_YELLOW	= 7
TH_KEY_BLUE	= 8
TH_SOUL	= 9
TH_RADSUIT	= 10
TH_BIT_WALLET	= 11
TH_BIT_SAFE	= 12
TH_NPICKUP	= 13
TH_LIGHTPOST	= 13
TH_BARREL	= 14
DOOR_KEY_NONE	= 0
DOOR_KEY_YELLOW	= 1
DOOR_KEY_BLUE	= 2
DOOR_KEY_REMOTE	= 3
DOOR_KEY_RED	= 4
DOOR_TECH	= 0
DOOR_ARCH	= 1
DOOR_TRI	= 2
DOOR_CRACK	= 3
DOOR_NTYPES	= 4
DOOR_HIDDEN	= $80
ENT_HUMAN	= 0
ENT_TURNKEY	= 1
ENT_STRIDER	= 2
ENT_SCORPION	= 3
ENT_SKATE	= 4
ENT_MOTH	= 5
ENEMY_NTYPES	= 6
ENEMY_CLASS_HUM	= 0
"""


# TH_* names (TH 0..14, fixed by the asm): the pickup block (0..12), then the props. Editor items
# follow at TH 15... Keep in sync with genitems.py BP_MESH_KEY and the TH_* block in ENUMS.
BUILTIN_ITEMS = [
    "small health", "large health", "green armor", "blue armor", "ammo box",
    "boost pack", "red keycard", "yellow keycard", "blue keycard", "soulsphere",
    "radsuit", "bit wallet", "bit safe", "lightpost", "barrel",
]
DOOR_ITEM_NAMES = ["tech", "arch", "tri", "crack"]


def custom_item_names() -> list[str]:
    """Editor items not in BUILTIN_ITEMS, from editor/nebula.json, TH 15.. in order (mirrors genitems.custom_items)."""
    if not ITEM_DOC.is_file():
        return []
    doc = json.loads(ITEM_DOC.read_text(encoding="utf-8"))
    taken = {k.lower() for k in BUILTIN_ITEMS} | set(DOOR_ITEM_NAMES)
    out: list[str] = []
    for src in doc.get("customItems") or []:
        if not isinstance(src, str):
            continue
        name = src.strip()
        if not name or name.lower() in taken:
            continue
        taken.add(name.lower())
        out.append(name)
    return out


def item_collide_box(b: dict, items: dict, custom: list[str], meta: dict) -> tuple[int, int, int, int, int, int] | None:
    """AABB (x, y, z, sx, sy, sz) of a placed prop's mesh verts when the item opts into collision.

    Mirrors the editor (itemMeshWorldSegs): scale, 45-degree facing, +1 world bias. Props only: a
    pickup or a barrel disappears at runtime, a crate cannot. Spinning items box their XZ radius.
    """
    import math

    if b.get("collide") is not True:
        return None
    name = (b.get("pickup") or b.get("boost_pack") or "").strip()
    if name == "barrel" or name in genitems.BP_PICKUP_KEY:
        return None
    m = meta.get(name) if isinstance(meta.get(name), dict) else {}
    if name in custom:
        if m.get("pickup"):
            return None
        rotating = m.get("rotating") is not False
    elif name == "lightpost":
        rotating = bool(m.get("rotating"))
    else:
        return None
    mesh = items.get(name) or {}
    verts = mesh.get("verts") or []
    if not verts:
        return None
    k = int(b.get("scale") or (8 if b.get("big") else 1))
    yaw = 0.0 if rotating else (int(b.get("rot") or 0) & 7) * math.pi / 4
    c, s = math.cos(yaw), math.sin(yaw)
    xs, ys, zs = [], [], []
    for v in verts:
        lx, lz = float(v["x"]) * k, float(v["z"]) * k
        if rotating:
            r = math.hypot(lx, lz)
            xs += [-r, r]
            zs += [-r, r]
        else:
            xs.append(lx * c + lz * s)
            zs.append(-lx * s + lz * c)
        ys.append(float(v["y"]) * k)
    eps = 1e-6
    ox, oy, oz = b["x"] + 1, b["y"], b["z"] + 1  # ITEM_WORLD_BIAS
    lo = [math.floor(ox + min(xs) + eps), math.floor(oy + min(ys) + eps), math.floor(oz + min(zs) + eps)]
    hi = [math.ceil(ox + max(xs) - eps), math.ceil(oy + max(ys) - eps), math.ceil(oz + max(zs) - eps)]
    lo = [max(0, min(255, n)) for n in lo]
    hi = [max(lo[i] + 1, min(255, hi[i])) for i in range(3)]
    return (lo[0], lo[1], lo[2], hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2])


def load_level(letter: str) -> dict:
    path = mapnames.json_path(letter)
    if not path.is_file():
        raise SystemExit(f"missing {path}")
    level = json.loads(path.read_text(encoding="utf-8"))
    if not isinstance(level, dict):
        raise SystemExit(f"{path}: expected object")
    return level


def main() -> None:
    import struct

    MAP_DIR.mkdir(exist_ok=True)
    letters = mapnames.map_letters()
    if not letters:
        raise SystemExit(f"{mapnames.json_path('A')} must exist and have a spawn")
    # PRGs for maps past the playable run (empty or gapped maps, or deleted ones) go.
    keep = {mapnames.prg_path(l).name for l in letters}
    for stale in MAP_DIR.glob("map?.prg"):
        if stale.name not in keep:
            stale.unlink()
    for stale in MAP_DIR.glob("e1m?.prg"):
        stale.unlink()
    sizes: list[int] = []
    cooked: list[str] = []
    for letter in letters:
        key = mapnames.key(letter)
        payload = cook_one(load_level(letter), key)
        mapnames.prg_path(letter).write_bytes(struct.pack("<H", 0) + payload)
        sizes.append(len(payload))
        cooked.append(f"{key} {len(payload)}B")

    bd = bounty_doors()
    for k, (_bit, key, tag, where) in enumerate(bd):
        if k not in BTY_DOOR_ID:
            raise SystemExit(f"{where}: map {key} was not cooked, so door {tag!r} has no id")
    BTY_DOOR_OUT.write_text(
        "; Generated by tools/genmap.py from bounties.csv (7th column) and shop.csv (5th column). One entry per\n"
        "; unlocking item: its bit in the 32-bit mask bounty_acc..shop_owned_h (bounty i = i, shop item i = 16+i),\n"
        "; its map (level_num) and the cooked remote-door tag id on that map. bty_apply (ship.asm).\n"
        f"BTY_DOOR_N\t= {len(bd)}\n"
        "bty_door_bit\t!byte " + (",".join(str(b) for b, _k, _t, _w in bd) or "0") + "\n"
        "bty_door_map\t!byte " + (",".join(str(ord(k[3]) - 64) for _b, k, _t, _w in bd) or "0") + "\n"
        "bty_door_tag\t!byte " + (",".join(str(BTY_DOOR_ID[k]) for k in range(len(bd))) or "0") + "\n",
        encoding="utf-8",
    )

    # Editor activeLevel is which map is open. The game always boots MAPA.
    start_level = 1
    n = len(letters)
    counts = ENUMS.replace("@NLEVELS@", str(n)).replace(
        f"MAP_NLEVELS\t= {n}\n",
        f"MAP_NLEVELS\t= {n}\nSTART_LEVEL\t= {start_level}\n",
        1,
    )
    COUNTS_OUT.write_text(counts, encoding="utf-8")
    size_lo = ",".join(str(s & 0xFF) for s in sizes)
    size_hi = ",".join(str((s >> 8) & 0xFF) for s in sizes)
    SIZES_OUT.write_text(
        f"; Generated by tools/genmap.py — payload bytes per map, MAPA..MAP{letters[-1]}\n"
        f"map_size_lo\t!byte {size_lo}\n"
        f"map_size_hi\t!byte {size_hi}\n",
        encoding="utf-8",
    )
    print(f"Wrote map_counts.asm + map_sizes.asm: {', '.join(cooked)} START_LEVEL MAPA")


if __name__ == "__main__":
    main()
