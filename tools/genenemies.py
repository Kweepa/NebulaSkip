#!/usr/bin/env python3
"""Export per-type pose PRGs + slim enemy_data.asm metadata."""

from __future__ import annotations

import json
import math
import re
import struct
from copy import deepcopy
from pathlib import Path

from gensounds import ENEMY_CUES

def js_round(n: float) -> int:
    """Math.round: halves go toward +inf."""
    return math.floor(n + 0.5)


ROOT = Path(__file__).resolve().parents[1]
DOC = ROOT / "editor" / "nebula.json"
OUT = ROOT / "src" / "enemy_data.asm"
BLOB_OUT = ROOT / "src" / "enemy_data_blob.asm"
SIZES_OUT = ROOT / "src" / "enemy_sizes.asm"
ENEMY_DIR = ROOT / "enemies"

MESH_BATCH_MIN_VERTS = 2
MESH_BATCH_VERTS = 16  # mesh.asm MESH_MAX_VERTS
MESH_BATCH_EDGES = 32
TYPES = ["Human", "Turnkey", "Strider", "Scorpion", "Skate", "Moth"]
DOS_NAME = ["human", "turnkey", "strider", "scorpion", "skate", "moth"]
ENEMY_POSE_MAX = 7680
ENEMY_DATA_BASE = 0x0701  # mem.asm asserts its ENEMY_DATA_BASE == $0701
META_ROW = 57  # mem.asm META_ROW; prepended to every .pose
ENEMY_MAX_SPHERES = 2  # keep in sync with editor/js/model.js
ENEMY_SPHERE_R_MAX = 127  # quarter-anim-units (1/16 world units)
PAIN_MAX = 4
SV_MAX = 8  # stand variants per type incl. the plain stand clip at index 0; mem.asm SV_MAX
PAIN_KEY = re.compile(r"^pain[a-z]?$")
DEATH_KEY = re.compile(r"^(bdeath|death[a-z]?)$")
# Clip-local hit when the attack clip has no attackFrame.
DEFAULT_ATTACK_FRAME = 1

# Game byte (Doom health / 5). editor/nebula.json "hp" overrides this.
DEFAULT_HP = {
    "Human": 4,
    "Turnkey": 200,
    "Strider": 30,
    "Scorpion": 12,
    "Skate": 30,
    "Moth": 12,
}

# Resident only while the type's bank is loaded. Two slots, not N columns.
RANGE = {
    "Human": 30,
    "Turnkey": 12,
    "Strider": 4,
    "Scorpion": 32,
    "Skate": 4,
    "Moth": 32,
}
# Used when the enemy record has no painChance. Editor value wins.
DEFAULT_PAIN_CHANCE = 0x80
PAIN_CHANCE = {"Scorpion": 0xFF, "Strider": 0xFF, "Turnkey": 0, "Skate": 0xFF, "Moth": 0xFF}
ENEMY_CLASS = {}
# Editor blockR wins. Footprint is (2R+1) cells square.
DEFAULT_BLOCK_R = 1
BLOCK_R_MAX = 3

# Single roles: (clip_name, len_override|None). Attack: first matching clip name.
# Scorpion, Moth and Turnkey share that one clip between claw and fireball.
ROLE_CLIPS = {
    "Human": {
        "stand": ("stand", None),
        "alert": ("stand", None),
        "run": ("walk", None),
        "walk": ("walk", None),
        "attack": ["missile"],
    },
    "Turnkey": {
        "stand": ("stand", None),
        "alert": ("stand", None),
        "run": ("walk", None),
        "walk": ("walk", None),
        "attack": ["attack"],
    },
    "Strider": {
        "stand": ("stand", None),
        "alert": ("stand", None),
        "run": ("walk", None),
        "walk": ("walk", None),
        "attack": ["melee"],
    },
    "Scorpion": {
        "stand": ("stand", None),
        "alert": ("stand", None),
        "run": ("walk", None),
        "walk": ("walk", None),
        "attack": ["attack"],
        "melee": ["melee"],
    },
    "Skate": {
        "stand": ("stand", None),
        "alert": ("stand", None),
        "run": ("walk", None),
        "walk": ("walk", None),
        "attack": ["melee"],
    },
    "Moth": {
        "stand": ("stand", None),
        "alert": ("stand", None),
        "run": ("walk", None),
        "walk": ("walk", None),
        "attack": ["attack"],
    },
}


def clip_key(name: str) -> str:
    return str(name).rstrip("_").lower()


def clip_sound_stem(raw) -> str:
    stem = str(raw or "").strip().upper()
    if stem.startswith("SOUND_"):
        stem = stem[6:]
    return stem


def clip_attack_frame(src: dict, length: int, default: int | None = None) -> int | None:
    """Clip-local attack frame. Missing stays missing unless default is set, then clamped."""
    length = max(1, int(length))
    raw = src.get("attackFrame") if isinstance(src, dict) else None
    if raw is None or raw == "":
        if default is None:
            return None
        frame = default
    else:
        try:
            frame = int(raw)
        except (TypeError, ValueError):
            if default is None:
                return None
            frame = default
    if frame < 0:
        frame = 0
    if frame >= length:
        frame = length - 1
    return frame


def clip_with_sound(dst: dict, src: dict) -> dict:
    frame = clip_attack_frame(src, int(dst["len"]))
    if frame is not None:
        dst["attackFrame"] = frame
    stem = clip_sound_stem(src.get("sound"))
    if not stem:
        return dst
    length = max(1, int(dst["len"]))
    sound_frame = int(src.get("soundFrame") or 0)
    if sound_frame < 0:
        sound_frame = 0
    if sound_frame >= length:
        sound_frame = length - 1
    dst["sound"] = stem
    dst["soundFrame"] = sound_frame
    return dst


CUE_ORDER = ["sight", "wince", "melee", "shoot", "death"]  # fixed: CUE_* indices in enemy.asm
CUE_REQUIRED = ("sight", "wince", "death")
CUE_NONE = 0xFF


def cue_ident(path) -> str:
    """sound/dog/ddeath.wav -> DOG_DDEATH (same ident gensounds.py exports)."""
    rest = str(path or "").strip().replace("\\", "/")
    if rest.lower().startswith("sound/"):
        rest = rest[6:]
    if rest.lower().endswith(".wav"):
        rest = rest[:-4]
    return re.sub(r"[^A-Za-z0-9]+", "_", rest).strip("_").upper()


def apply_tool_cues(enemy: dict) -> None:
    """Shipped types play the fixed Doom cues. JSON cue paths are not consulted."""
    mapped = ENEMY_CUES.get(enemy.get("name"))
    if mapped:
        enemy["cues"] = dict(mapped)


def pack_cues(enemy: dict, ids: dict[str, int]) -> bytes:
    """Five sound ids [sight, wince, melee, shoot, death]; $FF = none ($00 is a real sound)."""
    name = enemy.get("name", "?")
    cues = enemy.get("cues") or {}
    for k in cues:
        if k not in CUE_ORDER:
            raise SystemExit(f"{name}: unknown cue {k!r}")
    out = bytearray()
    for cue in CUE_ORDER:
        path = cues.get(cue)
        if not path:
            if cue in CUE_REQUIRED:
                raise SystemExit(f"{name}: required cue '{cue}' is not set")
            out.append(CUE_NONE)
            continue
        ident = cue_ident(path)
        if ident not in ids:
            if cue in CUE_REQUIRED:
                raise SystemExit(f"{name} cue {cue}: SOUND_{ident} not in bank (run gensounds.py first)")
            out.append(CUE_NONE)
            continue
        sid = ids[ident]
        if sid >= CUE_NONE:
            raise SystemExit(f"{name} cue {cue}: sound id {sid} overflow")
        out.append(sid)
    return bytes(out)


def resolve_clip_sound(enemy: dict, clip: dict) -> str | None:
    """Bank ident for a clip sound. melee/shoot names the cue. A legacy stem must match one."""
    stem = clip_sound_stem(clip.get("sound"))
    if not stem:
        return None
    name = enemy.get("name", "?")
    clip_name = clip.get("name", "?")
    cues = enemy.get("cues") or {}
    key = stem.lower()
    if key in ("melee", "shoot"):
        path = cues.get(key)
        if not path:
            raise SystemExit(f"{name} clip {clip_name}: {key} cue has no sound")
        return cue_ident(path)
    for cue in ("melee", "shoot"):
        path = cues.get(cue)
        if path and cue_ident(path) == stem:
            return stem
    raise SystemExit(
        f"{name} clip {clip_name}: {stem} is not this enemy's melee or shoot cue "
        f"(sight/wince/death play generically)"
    )


def pack_clip_events(enemy: dict, ids: dict[str, int]) -> bytes:
    """One {logical_frame, id} per clip carrying a melee/shoot sound. logical = clip.start + soundFrame."""
    name = enemy.get("name", "?")
    out: list[int] = []
    seen: set[tuple[int, int]] = set()
    for c in enemy.get("clips") or []:
        stem = resolve_clip_sound(enemy, c)
        if not stem:
            continue
        if stem not in ids:
            raise SystemExit(f"{name} clip {c.get('name')}: SOUND_{stem} not in bank (run gensounds.py first)")
        start = int(c["start"])
        length = max(1, int(c["len"]))
        frame = int(c.get("soundFrame") or 0)
        if frame < 0:
            frame = 0
        if frame >= length:
            frame = length - 1
        frames = [start + frame]
        sid = ids[stem]
        for logical in frames:
            if logical > 255 or sid > 255:
                raise SystemExit(f"{name} clip {c.get('name')}: event byte overflow")
            key = (logical, sid)
            if key in seen:
                continue
            seen.add(key)
            out.extend([logical, sid])
    n = len(out) // 2
    if n > 255:
        raise SystemExit(f"{name}: {n} clip events > 255")
    return bytes([n, *out])


def find_clip(enemy: dict, *names: str) -> tuple[int, int] | None:
    clips = enemy.get("clips") or []
    for want in names:
        for c in clips:
            if clip_key(c.get("name", "")) == want:
                return int(c["start"]), int(c["len"])
    return None


def find_role(enemy: dict, role: str) -> tuple[int, int] | None:
    """Single-window roles only (stand/alert/run/walk). Attack uses attack_window."""
    if role == "attack":
        return None
    spec = ROLE_CLIPS.get(enemy["name"], {}).get(role)
    if spec is None or not isinstance(spec, tuple):
        return None
    name, len_override = spec
    found = find_clip(enemy, name)
    if found is None:
        return None
    start, length = found
    if len_override is not None:
        length = min(length, int(len_override))
    return start, length


def require_role(enemy: dict, role: str) -> tuple[int, int]:
    found = find_role(enemy, role)
    if found is not None:
        return found
    found = find_clip(enemy, "stand", "walk", "hover")
    if found is not None:
        return found
    clips = enemy.get("clips") or []
    if clips:
        return int(clips[0]["start"]), max(1, int(clips[0]["len"]))
    raise SystemExit(f"{enemy['name']}: no {role} clip (and no fallback)")


def attack_window(enemy: dict) -> tuple[int, int, int]:
    """The one attack clip: start, len, clip-local hit frame."""
    names = ROLE_CLIPS.get(enemy["name"], {}).get("attack") or []
    want = {clip_key(n) for n in names if isinstance(n, str)}
    for c in enemy.get("clips") or []:
        if clip_key(c.get("name", "")) not in want:
            continue
        length = int(c["len"])
        return int(c["start"]), length, clip_attack_frame(c, length, DEFAULT_ATTACK_FRAME)
    stand = find_clip(enemy, "stand", "walk", "hover")
    if stand is None:
        clips = enemy.get("clips") or []
        if not clips:
            raise SystemExit(f"{enemy['name']}: no attack clip")
        src = clips[0]
        return int(src["start"]), 1, clip_attack_frame(src, 1, DEFAULT_ATTACK_FRAME)
    return stand[0], 1, clip_attack_frame({}, 1, DEFAULT_ATTACK_FRAME)


def melee_window(enemy: dict) -> tuple[int, int, int]:
    """Optional separate melee clip: start, len, clip-local hit frame. Falls back to attack_window."""
    names = ROLE_CLIPS.get(enemy["name"], {}).get("melee") or []
    want = {clip_key(n) for n in names if isinstance(n, str)}
    for c in enemy.get("clips") or []:
        if clip_key(c.get("name", "")) not in want:
            continue
        length = int(c["len"])
        return int(c["start"]), length, clip_attack_frame(c, length, DEFAULT_ATTACK_FRAME)
    return attack_window(enemy)


def apply_export_clips(enemy: dict) -> None:
    """Keep only exportClips, remapping stick frames/starts. Missing list → all clips."""
    names = enemy.get("exportClips")
    if not isinstance(names, list):
        return
    clips = enemy.get("clips") or []
    frames = enemy.get("frames") or []
    by_name = {c.get("name", ""): c for c in clips}
    by_key = {clip_key(c.get("name", "")): c for c in clips}
    new_frames: list = []
    new_clips: list[dict] = []
    start = 0
    for name in names:
        c = by_name.get(name) or by_key.get(clip_key(name))
        if c is None:
            continue
        a, n = int(c["start"]), int(c["len"])
        sl = frames[a : a + n]
        if not sl:
            continue
        nc = clip_with_sound({"name": c.get("name", name), "start": start, "len": len(sl)}, c)
        if c.get("standVar"):
            nc["standVar"] = True
        new_clips.append(nc)
        new_frames.extend(sl)
        start += len(sl)
    enemy["frames"] = new_frames
    enemy["clips"] = new_clips


def variant_key(what: str) -> re.Pattern:
    return PAIN_KEY if what == "pain" else DEATH_KEY


def find_variant_clips(enemy: dict, key_re: re.Pattern, what: str) -> list[tuple[int, int]]:
    out: list[tuple[int, int]] = []
    for c in enemy.get("clips") or []:
        if key_re.match(clip_key(c.get("name", ""))):
            out.append((int(c["start"]), int(c["len"])))
            if len(out) >= PAIN_MAX:
                break
    if not out:
        stand = find_clip(enemy, "stand", "walk", "hover")
        if stand is None:
            clips = enemy.get("clips") or []
            if not clips:
                raise SystemExit(f"{enemy['name']}: no {what} clip")
            out.append((int(clips[0]["start"]), 1))
        else:
            out.append((stand[0], 1))
    return out


def pad_variants(clips: list[tuple[int, int]]) -> tuple[int, list[int], list[int]]:
    starts: list[int] = []
    lens: list[int] = []
    for i in range(PAIN_MAX):
        if i < len(clips):
            starts.append(clips[i][0])
            lens.append(clips[i][1])
        else:
            starts.append(0)
            lens.append(0)
    return len(clips), starts, lens


def stand_variants(enemy: dict) -> list[dict]:
    """Shipped stand-variant clips in game order: entry i is variant i + 1 (0 = plain stand).

    Call on an enemy after apply_export_clips. tools/genmap.py resolves a placement's `stand`
    name through this same list, so the two can't disagree.
    """
    out = [c for c in enemy.get("clips") or [] if c.get("standVar")]
    return out[: SV_MAX - 1]


def stand_var_table(enemy: dict, nframes: int) -> tuple[list[int], list[int]]:
    """SV_MAX start/len pairs. Index 0 is the plain stand clip; unused entries are 0/0."""
    starts = [0] * SV_MAX
    lens = [0] * SV_MAX
    start, length = require_role(enemy, "stand")
    if start + length > nframes:
        length = max(1, nframes - start)
    starts[0], lens[0] = start, length
    for i, c in enumerate(stand_variants(enemy), 1):
        st, ln = int(c["start"]), int(c["len"])
        if st >= nframes or ln <= 0:
            continue
        starts[i], lens[i] = st, min(ln, nframes - st)
    return starts, lens


def build_meta_row(
    name: str,
    enemy: dict,
    nframes: int,
    n_stored: int,
    spheres: list[tuple[int, int]] = (),
) -> bytes:
    """META_ROW-byte pose prefix. Offsets match copy_meta_row in loader.asm."""
    row = bytearray(META_ROW)
    o = 0
    for role in ("stand", "alert", "run", "walk"):
        start, length = require_role(enemy, role)
        if start + length > nframes:
            length = max(1, nframes - start)
        row[o] = start & 0xFF
        row[o + 1] = length & 0xFF
        o += 2
    s, ln, fr = attack_window(enemy)
    if s >= nframes or ln <= 0:
        s, ln, fr = 0, 1, 0
    else:
        ln = min(ln, nframes - s)
        if fr < 0:
            fr = 0
        if fr >= ln:
            fr = ln - 1
    row[o] = s & 0xFF
    row[o + 1] = ln & 0xFF
    o += 2
    attack_frame = fr & 0xFF
    for what in ("pain", "death"):
        n, starts, lens = pad_variants(find_variant_clips(enemy, variant_key(what), what))
        row[o] = n
        o += 1
        for b in starts + lens:
            row[o] = b & 0xFF
            o += 1
    row[o] = RANGE[name]
    o += 1
    row[o] = enemy_pain_chance_byte(enemy, name)
    o += 1
    row[o] = attack_frame
    o += 1
    row[o] = ENEMY_CLASS.get(name, 0)
    o += 1
    row[o] = n_stored & 0xFF
    o += 1
    row[o] = enemy_block_r_byte(enemy)
    o += 1
    sv_starts, sv_lens = stand_var_table(enemy, nframes)
    for b in sv_starts + sv_lens:
        row[o] = b & 0xFF
        o += 1
    ms, mln, mfr = melee_window(enemy)
    if ms >= nframes or mln <= 0:
        ms, mln, mfr = s, ln, attack_frame
    else:
        mln = min(mln, nframes - ms)
        mfr = max(0, min(mln - 1, mfr))
    row[o] = ms & 0xFF
    row[o + 1] = mln & 0xFF
    row[o + 2] = mfr & 0xFF
    o += 3
    sv0 = spheres[0][0] if len(spheres) > 0 else 0
    sv1 = spheres[1][0] if len(spheres) > 1 else 0
    sr0 = spheres[0][1] if len(spheres) > 0 else 0
    sr1 = spheres[1][1] if len(spheres) > 1 else 0
    row[o] = sv0 & 0xFF
    row[o + 1] = sv1 & 0xFF
    row[o + 2] = sr0 & 0xFF
    row[o + 3] = sr1 & 0xFF
    o += 4
    if o != META_ROW:
        raise SystemExit(f"{name}: meta row wrote {o} bytes, expected {META_ROW}")
    return bytes(row)


def s8(n: int) -> int:
    n = int(n)
    if n < -128 or n > 127:
        raise ValueError(f"vert coord out of signed byte range: {n}")
    return n & 0xFF


def enemy_nv(enemy: dict) -> int:
    if not enemy.get("customSkeleton"):
        raise SystemExit(f"{enemy['name']}: customSkeleton required")
    joints = (enemy.get("mdlRig") or {}).get("jointVerts") or []
    nv = len(joints) if joints else int(enemy.get("verts") or 0)
    if not MESH_BATCH_MIN_VERTS <= nv <= MESH_BATCH_VERTS:
        raise SystemExit(f"{enemy['name']}: vert count {nv} not in {MESH_BATCH_MIN_VERTS}..{MESH_BATCH_VERTS}")
    return nv


SKEL_PFX = 4  # size.w, nv, ne; one baked batch follows


SPRITE_Q = 4


def enemy_fine(enemy: dict) -> bool:
    """Pack stick coords at 1:1 anim units (world = v / 4 via scale_q4_88) so enemies stay ~4 world high."""
    del enemy
    return False


def parse_spheres(enemy: dict, nv: int) -> list[tuple[int, int]]:
    """Up to ENEMY_MAX_SPHERES {vert, r}: vert index in 0..nv-1, r in quarter-anim-units (1..127)."""
    name = enemy.get("name", "?")
    out: list[tuple[int, int]] = []
    for s in enemy.get("spheres") if isinstance(enemy.get("spheres"), list) else []:
        if not isinstance(s, dict) or len(out) >= ENEMY_MAX_SPHERES:
            continue
        raw_v = s.get("vert")
        if isinstance(raw_v, bool) or not isinstance(raw_v, (int, float)) or int(raw_v) != raw_v:
            raise SystemExit(f"{name}: bad sphere vert {raw_v!r}")
        vert = int(raw_v)
        if not 0 <= vert < nv:
            raise SystemExit(f"{name}: sphere vert {vert} out of 0..{nv - 1}")
        try:
            rq = js_round(float(s.get("r", 0)) * SPRITE_Q)
        except (TypeError, ValueError):
            continue
        rq = max(0, min(ENEMY_SPHERE_R_MAX, rq))
        if rq <= 0:
            continue
        out.append((vert, rq))
    return out


def pose_int(v, fine: bool) -> int:
    n = js_round(float(v) * SPRITE_Q) if fine else js_round(float(v))
    return int(n)


def one_batch(
    lines: list[list[int]], name: str, extra_verts: list[int] | tuple[int, ...] = ()
) -> bytes:
    """nslot, nedge, slot→vert, starts, ends, 0. File order. One batch or fail."""
    if not 1 <= len(lines) <= MESH_BATCH_EDGES:
        raise SystemExit(f"{name}: line count {len(lines)} not in 1..{MESH_BATCH_EDGES}")
    slots: list[int] = []
    starts: list[int] = []
    ends: list[int] = []
    for a, b in lines:
        ai, bi = int(a), int(b)
        for v in (ai, bi):
            if v not in slots:
                if len(slots) >= MESH_BATCH_VERTS:
                    raise SystemExit(f"{name}: more than one batch")
                slots.append(v)
        starts.append(slots.index(ai))
        ends.append(slots.index(bi))
    for v in extra_verts:
        vi = int(v)
        if vi not in slots:
            if len(slots) >= MESH_BATCH_VERTS:
                raise SystemExit(f"{name}: more than one batch")
            slots.append(vi)
    nslot = len(slots)
    if not MESH_BATCH_MIN_VERTS <= nslot <= MESH_BATCH_VERTS:
        raise SystemExit(f"{name}: {nslot} slots not in {MESH_BATCH_MIN_VERTS}..{MESH_BATCH_VERTS}")
    return bytes([nslot, len(starts)]) + bytes(slots) + bytes(starts) + bytes(ends) + bytes([0])


WEAPON_SLOT = 12  # cube.asm try_enemy_muzzle


def pin_vert_slot(body: bytearray, vert: int, anchor: int) -> bool:
    """One batch of 2..16 slots: put vert in slot `anchor` and remap edge pairs."""
    if not body or body[0] < MESH_BATCH_MIN_VERTS or body[0] > MESH_BATCH_VERTS:
        return False
    nslot = body[0]
    nedge = body[1]
    if anchor < 0 or anchor >= nslot:
        return False
    end = 2 + nslot + nedge * 2
    if end >= len(body) or body[end] != 0:
        return False
    slots = bytearray(body[2 : 2 + nslot])
    try:
        src = slots.index(vert)
    except ValueError:
        return False
    if src != anchor:
        slots[src], slots[anchor] = slots[anchor], slots[src]
        body[2 : 2 + nslot] = slots
        pair_at = 2 + nslot
        for i in range(nedge * 2):
            p = body[pair_at + i]
            if p == src:
                body[pair_at + i] = anchor
            elif p == anchor:
                body[pair_at + i] = src
    return True


def skel_prefix(
    nv: int,
    lines: list[list[int]],
    name: str,
    weapon: int = WEAPON_SLOT,
    extra_verts: list[int] | tuple[int, ...] = (),
) -> tuple[bytes, list[int]]:
    ne = len(lines)
    body = bytearray(one_batch(lines, name, extra_verts))
    anchor = min(WEAPON_SLOT, body[0] - 1) if body else WEAPON_SLOT
    if pin_vert_slot(body, weapon, anchor):
        print(f"{name}: weapon vert {weapon} in slot {anchor}")
    else:
        print(f"{name}: weapon vert {weapon} not in slot {anchor}")
    slots = list(body[2 : 2 + body[0]])
    size = SKEL_PFX + len(body)
    out = bytearray(size)
    out[0] = size & 0xFF
    out[1] = (size >> 8) & 0xFF
    out[2] = nv & 0xFF
    out[3] = ne & 0xFF
    out[SKEL_PFX:] = body
    return bytes(out), slots


def export_type(enemy: dict) -> tuple[list[int], list[int], list[int], list[list[int]], list[dict], int]:
    if not enemy.get("customSkeleton"):
        raise SystemExit(f"{enemy['name']}: customSkeleton required")
    lines = enemy["lines"]
    frames = enemy["frames"]
    clips = enemy.get("clips") or []
    nv = enemy_nv(enemy)
    if not 1 <= len(lines) <= MESH_BATCH_EDGES:
        raise SystemExit(f"{enemy['name']}: line count {len(lines)} not in 1..{MESH_BATCH_EDGES}")
    for a, b in lines:
        ai, bi = int(a), int(b)
        if ai == bi or not 0 <= ai < nv or not 0 <= bi < nv:
            raise SystemExit(f"{enemy['name']}: bad line {a}-{b}")
    if not frames:
        raise SystemExit(f"{enemy['name']}: no frames")
    fine = enemy_fine(enemy)
    gx: list[int] = []
    gy: list[int] = []
    gz: list[int] = []
    for fi, fr in enumerate(frames):
        if len(fr) != nv:
            raise SystemExit(f"{enemy['name']} frame {fi}: bad vert count")
        for v in fr:
            try:
                gx.append(s8(pose_int(v["x"], fine)))
                gy.append(s8(pose_int(v["y"], fine)))
                gz.append(s8(pose_int(v["z"], fine)))
            except ValueError as e:
                raise SystemExit(f"{enemy['name']}: {e}") from e
    return gx, gy, gz, lines, clips, nv


def trim_to_budget(gx: list[int], gy: list[int], gz: list[int], enemy: dict, nv: int) -> int:
    """Keep authored logical frames; packed .pose size is the real budget."""
    del gy, gz
    if nv <= 0:
        return max(1, len(enemy.get("frames") or [None]))
    return len(gx) // nv


def load_doc() -> dict:
    doc = json.loads(DOC.read_text(encoding="utf-8"))
    enemies = []
    edir = ROOT / "editor" / "enemies"
    for dos in DOS_NAME:
        path = edir / f"{dos}.json"
        if not path.is_file():
            raise SystemExit(f"missing {path}")
        enemies.append(json.loads(path.read_text(encoding="utf-8")))
    doc["enemies"] = enemies
    return doc


def pack_kept(
    gx: list[int], gy: list[int], gz: list[int], kept: list[int], nv: int, name: str
) -> tuple[list[int], list[int], list[int], list[int], int]:
    """Alias identical XYZ, then pack stored axes. pose_map indexes stored slots."""
    seen: dict[tuple[int, ...], int] = {}
    unique: list[int] = []
    alias = [0] * len(kept)
    for old_i, fi in enumerate(kept):
        off = fi * nv
        key = tuple(gx[off : off + nv] + gy[off : off + nv] + gz[off : off + nv])
        slot = seen.get(key)
        if slot is None:
            slot = len(unique)
            seen[key] = slot
            unique.append(fi)
        alias[old_i] = slot
    n_stored = len(unique)
    if n_stored > 127:
        raise SystemExit(f"{name}: {n_stored} stored poses > 127")

    def pack_axis(src: list[int]) -> list[int]:
        out: list[int] = []
        for fi in unique:
            off = fi * nv
            out.extend(src[off : off + nv])
        return out

    return pack_axis(gx), pack_axis(gy), pack_axis(gz), alias, n_stored


def pack_poses(
    gx: list[int],
    gy: list[int],
    gz: list[int],
    enemy: dict,
    nframes: int,
    nv: int,
) -> tuple[list[int], list[int], list[int], list[int], int]:
    """Store every authored frame. pose_map indexes stored slots."""
    return pack_kept(gx, gy, gz, list(range(nframes)), nv, str(enemy.get("name", "?")))


def enemy_hp_byte(enemy: dict, name: str) -> int:
    raw = enemy.get("hp", DEFAULT_HP[name])
    try:
        v = int(raw)
    except (TypeError, ValueError):
        v = DEFAULT_HP[name]
    return max(1, min(255, v))


def enemy_pain_chance_byte(enemy: dict, name: str) -> int:
    raw = enemy.get("painChance", PAIN_CHANCE.get(name, DEFAULT_PAIN_CHANCE))
    try:
        v = int(raw)
    except (TypeError, ValueError):
        v = PAIN_CHANCE.get(name, DEFAULT_PAIN_CHANCE)
    return max(0, min(255, v))


def enemy_block_r_byte(enemy: dict) -> int:
    """Player-vs-enemy Chebyshev radius in cells (editor blockR, 0..3)."""
    raw = enemy.get("blockR", DEFAULT_BLOCK_R)
    try:
        v = int(raw)
    except (TypeError, ValueError):
        v = DEFAULT_BLOCK_R
    return max(0, min(BLOCK_R_MAX, v))


def main() -> None:
    doc = load_doc()
    by_name = {e["name"]: e for e in doc["enemies"]}
    ids_path = ENEMY_DIR / "sound_ids.json"
    if not ids_path.is_file():
        raise SystemExit(f"missing {ids_path}; run gensounds.py first")
    ids_raw = json.loads(ids_path.read_text(encoding="utf-8"))
    if not isinstance(ids_raw, dict):
        raise SystemExit(f"{ids_path}: expected object")
    sound_ids = {str(k).upper(): int(v) for k, v in ids_raw.items()}
    ENEMY_DIR.mkdir(exist_ok=True)
    parts = [
        "; Generated by tools/genenemies.py — metadata only; poses load from disk",
        "PAIN_MAX	= 4		; variants per type; pain_var_off uses ASL×2",
        f"SV_MAX	= {SV_MAX}		; stand variants per type (0 = plain stand); sv_var_off uses ASL×3",
        "",
    ]
    pose_sizes: list[int] = []
    max_nframes = 0
    nframes_list: list[int] = []
    stored_list: list[int] = []

    for ti, name in enumerate(TYPES):
        if name not in by_name:
            raise SystemExit(f"missing enemy {name}")
        enemy = deepcopy(by_name[name])
        apply_tool_cues(enemy)
        if not (isinstance(enemy.get("frames"), list) and enemy["frames"]):
            raise SystemExit(f"{name}: no authored frames")
        apply_export_clips(enemy)
        gx, gy, gz, lines, _clips, nv = export_type(enemy)
        nframes = trim_to_budget(gx, gy, gz, enemy, nv)
        dos = DOS_NAME[ti]
        raw_weapon = enemy.get("weaponVert", WEAPON_SLOT)
        try:
            weapon = int(raw_weapon)
        except (TypeError, ValueError):
            weapon = WEAPON_SLOT
        raw_spheres = parse_spheres(enemy, nv)
        prefix, slots = skel_prefix(nv, lines, name, weapon, [v for v, _ in raw_spheres])
        sph_slots = [(slots.index(v), rq) for v, rq in raw_spheres]
        while True:
            pgx, pgy, pgz, pose_map, n_stored = pack_poses(
                gx, gy, gz, enemy, nframes, nv
            )
            row = build_meta_row(name, enemy, nframes, n_stored, sph_slots)
            payload = (
                prefix
                + row
                + bytes([n_stored, nframes])
                + bytes(pose_map)
                + bytes(pgx)
                + bytes(pgy)
                + bytes(pgz)
            )
            payload += pack_cues(enemy, sound_ids)
            payload += pack_clip_events(enemy, sound_ids)
            if len(payload) <= ENEMY_POSE_MAX:
                gx, gy, gz = pgx, pgy, pgz
                break
            raise SystemExit(f"{name} pose {len(payload)} exceeds {ENEMY_POSE_MAX}")
        (ENEMY_DIR / f"{dos}.pose").write_bytes(payload)
        (ENEMY_DIR / f"{dos}.skel").write_bytes(bytes([1 if prefix else 0]))
        (ENEMY_DIR / f"{dos}.prg").write_bytes(struct.pack("<H", 0) + payload)
        pose_sizes.append(len(payload))
        nframes_list.append(nframes)
        stored_list.append(n_stored)
        print(f"{name}: logical={nframes} stored={n_stored} bytes={len(payload)}")
        if nframes > max_nframes:
            max_nframes = nframes

    hp_bytes = ", ".join(str(enemy_hp_byte(by_name[t], t)) for t in TYPES)
    parts.append(f"enemy_hp_init\t!byte {hp_bytes}")
    parts.append("")
    parts.append("; Two resident rows, copied from the loaded bank. Width 2; variants are slot*4.")
    parts.append("; Zeros until patch_enemy_bank. meta_slot_type $ff = empty.")
    slot2 = "0, 0"
    slot8 = "0, 0, 0, 0, 0, 0, 0, 0"
    for label in (
        "enemy_stand_start",
        "enemy_stand_len",
        "enemy_alert_start",
        "enemy_alert_len",
        "enemy_run_start",
        "enemy_run_len",
        "enemy_walk_start",
        "enemy_walk_len",
        "enemy_attack_start",
        "enemy_attack_len",
    ):
        parts.append(f"{label}\t!byte {slot2}")
    parts.append(f"enemy_pain_n\t!byte {slot2}")
    parts.append(f"enemy_pain_start\t!byte {slot8}")
    parts.append(f"enemy_pain_len\t!byte {slot8}")
    parts.append(f"enemy_death_n\t!byte {slot2}")
    parts.append(f"enemy_death_start\t!byte {slot8}")
    parts.append(f"enemy_death_len\t!byte {slot8}")
    for label in (
        "enemy_range",
        "enemy_pain_chance",
    ):
        parts.append(f"{label}\t!byte {slot2}")
    parts.append(f"enemy_fire_frame\t!byte {slot2}")
    for label in (
        "enemy_class",
        "enemy_nframes",
        "enemy_block_r",
    ):
        parts.append(f"{label}\t!byte {slot2}")
    parts.append("meta_slot_type\t!byte $ff, $ff")
    parts.append("meta_scratch\t!byte 0")
    parts.append("; Stand variants: slot*SV_MAX + variant. Variant 0 is the plain stand clip.")
    slot16 = ", ".join(["0"] * (2 * SV_MAX))
    parts.append(f"enemy_sv_start\t!byte {slot16}")
    parts.append(f"enemy_sv_len\t!byte {slot16}")
    for label in ("enemy_melee_start", "enemy_melee_len", "enemy_melee_frame"):
        parts.append(f"{label}\t!byte {slot2}")
    slot4 = "0, 0, 0, 0"
    for label in ("enemy_sph_v", "enemy_sph_r"):
        parts.append(f"{label}\t!byte {slot4}")
    parts.append("")

    data_text = "\n".join(parts) + "\n"
    BLOB_OUT.write_text(
        '; Generated by tools/genenemies.py — boot-loaded enemy metadata\n'
        '!cpu 6502\n'
        '!to "enemydata.prg", cbm\n'
        '!source "mem.asm"\n'
        '*= ENEMY_DATA_BASE\n'
        + data_text
        + 'enemy_data_end = *\n'
        + '!if enemy_data_end > ENEMY_DATA_LIMIT {\n'
        + '\t!error "Enemy metadata overlaps streamed AI pointers"\n'
        + '}\n',
        encoding="utf-8",
    )

    # GAME sees the same absolute labels, but emits no copy of the data.
    # Keep the generated blob and these aliases mechanically locked together.
    aliases: list[tuple[str, int]] = []
    addr = ENEMY_DATA_BASE
    pending: str | None = None
    for raw in data_text.splitlines():
        line = raw.split(";", 1)[0].strip()
        if not line or line.startswith(("PAIN_MAX", "SV_MAX")):
            continue
        inline = re.match(r"^([A-Za-z_][A-Za-z0-9_]*)\s+!byte\s+(.+)$", line)
        if inline:
            label, values = inline.groups()
            aliases.append((label, addr))
            addr += len(values.split(","))
            pending = None
            continue
        label_only = re.match(r"^([A-Za-z_][A-Za-z0-9_]*)$", line)
        if label_only:
            pending = label_only.group(1)
            continue
        byte_row = re.match(r"^!byte\s+(.+)$", line)
        if byte_row:
            if pending is None:
                raise SystemExit(f"enemy metadata byte row without label: {raw}")
            aliases.append((pending, addr))
            addr += len(byte_row.group(1).split(","))
            pending = None
    if pending is not None:
        raise SystemExit(f"enemy metadata label without bytes: {pending}")
    alias_lines = [
        "; Generated by tools/genenemies.py — labels for boot-loaded enemy metadata",
        "PAIN_MAX\t= 4\t\t; variants per type; pain_var_off uses ASL×2",
        f"SV_MAX	= {SV_MAX}		; stand variants per type (0 = plain stand); sv_var_off uses ASL×3",
        "",
    ]
    alias_lines.extend(f"{name}\t= ${value:04x}" for name, value in aliases)
    alias_lines.extend(
        [
            f"ENEMY_DATA_BYTES\t= {addr - ENEMY_DATA_BASE}",
            f"ENEMY_DATA_END\t= ${addr:04x}",
            "",
        ]
    )
    OUT.write_text("\n".join(alias_lines), encoding="utf-8")
    size_lo = ",".join(str(s & 0xFF) for s in pose_sizes)
    size_hi = ",".join(str((s >> 8) & 0xFF) for s in pose_sizes)
    SIZES_OUT.write_text(
        "; Generated by tools/genenemies.py — pose payload bytes per type (sfx blob + cue ids + clip events)\n"
        f"enemy_size_lo	!byte {size_lo}\n"
        f"enemy_size_hi	!byte {size_hi}\n",
        encoding="utf-8",
    )
    print(
        f"Wrote {OUT.relative_to(ROOT)} + {BLOB_OUT.relative_to(ROOT)} "
        f"+ enemy PRGs sizes={pose_sizes} "
        f"logical={nframes_list} stored={stored_list}"
    )


if __name__ == "__main__":
    main()
