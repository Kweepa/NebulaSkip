#!/usr/bin/env python3
"""Incremental Nebula Skip build.

A step runs when an output is missing, an input is missing, or the newest
input is strictly newer than the oldest output. ``build-a8.bat`` is a thin
wrapper around this.

Two products are rewritten by a later step (map PRGs, and ``game.prg`` from
the label assemble). Those steps compare against a private output so a later
rewrite does not make the earlier step look stale forever.
"""

from __future__ import annotations

import argparse
import os
import re
import shutil
import subprocess
import sys
from datetime import date
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import mapnames

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / "src"
TOOLS = ROOT / "tools"
ENEMIES = ROOT / "enemies"
MAPS = ROOT / "maps"
STAMPS = ROOT / "build" / "stamps"

DOS = ["human", "turnkey", "strider", "scorpion", "skate", "moth"]

SOURCE_RE = re.compile(
    r'(?m)^[ \t]*!(?:source|src|binary|bin)\s+"([^"]+)"'
)
CREDITS_DATE = re.compile(
    r"\d{1,2} (?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) \d{4}"
)
MONTHS = (
    "Jan", "Feb", "Mar", "Apr", "May", "Jun",
    "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
)

# Rewritten after the AI label assemble. Leaving them in that step's inputs
# would rebuild the label pass on every run.
AI_LABEL_DROP = {
    (SRC / "level_prefix.asm").resolve(),
    (SRC / "enemy_sizes.asm").resolve(),
}


class Step:
    def __init__(
        self,
        name: str,
        inputs,
        outputs,
        run,
        *,
        anchor=None,
        also_stale=None,
    ):
        self.name = name
        self.inputs = inputs
        self.outputs = outputs
        self.run = run
        self.anchor = anchor
        self.also_stale = also_stale


def uniq(paths) -> list[Path]:
    out: list[Path] = []
    seen: set[Path] = set()
    for path in paths:
        resolved = path.resolve()
        if resolved in seen:
            continue
        seen.add(resolved)
        out.append(resolved)
    return out


def asm_inputs(root: Path) -> list[Path]:
    """Root listing plus every transitive !source / !bin."""
    root = root.resolve()
    seen: set[Path] = set()
    ordered: list[Path] = []
    stack = [root]
    while stack:
        path = stack.pop()
        if path in seen:
            continue
        seen.add(path)
        ordered.append(path)
        if not path.is_file():
            continue
        text = path.read_text(encoding="utf-8", errors="replace")
        for raw in SOURCE_RE.findall(text):
            stack.append((path.parent / raw).resolve())
    return ordered


def mtime_ns(path: Path) -> int:
    return path.stat().st_mtime_ns


def needs_build(step: Step) -> bool:
    if step.also_stale and step.also_stale():
        return True
    inputs = uniq(step.inputs())
    outputs = uniq(step.outputs())
    if any(not path.exists() for path in inputs):
        return True
    if any(not path.is_file() for path in outputs):
        return True
    newest = max(mtime_ns(path) for path in inputs)
    anchor = step.anchor() if step.anchor else None
    targets = [anchor.resolve()] if anchor is not None else outputs
    if any(not path.is_file() for path in targets):
        return True
    oldest = min(mtime_ns(path) for path in targets)
    return newest > oldest


def touch(path: Path) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(path.read_bytes() if path.is_file() else b"")


def py(*args: str) -> None:
    subprocess.run([sys.executable, *args], cwd=ROOT, check=True)


def tool(script: str, *args: str) -> None:
    py(str(TOOLS / script), *args)


def find_acme() -> str:
    env = os.environ.get("ACME", "")
    if env and Path(env).is_file():
        return env
    found = shutil.which("acme")
    if found:
        return found
    raise SystemExit("ACME not found. Set ACME in setup-env.bat")


def acme(exe: str, args: list[str], moves: list[str] | None = None) -> None:
    subprocess.run([exe, *args], cwd=SRC, check=True)
    for name in moves or []:
        src = SRC / name
        if not src.is_file():
            raise SystemExit(f"missing {src}")
        dest = ROOT / name
        if dest.exists():
            dest.unlink()
        shutil.move(src, dest)


def run_checkaibanks() -> None:
    tool("checkaibanks.py")
    touch(STAMPS / "checkaibanks")


def run_mkreloc() -> None:
    tool("mkreloc.py", "--labels", "game.lbl")
    touch(STAMPS / "mkreloc")


def run_game_reloc(exe: str) -> None:
    acme(
        exe,
        ["-v3", "--vicelabels", str(ROOT / "game.lbl"), "nebula.asm"],
        ["game.prg"],
    )
    # This pass rewrites game.prg after mkreloc has already read it. The batch
    # file does not run mkreloc again on that binary, so the stamp stays fresh.
    touch(STAMPS / "mkreloc")


def run_ai_labels(exe: str) -> None:
    """Assemble GAME for labels only. ACME also writes src/game.prg; put that
    file back so the later GAME assemble is judged on its own output."""
    prg = SRC / "game.prg"
    saved = prg.read_bytes() if prg.is_file() else None
    stamp = prg.stat().st_mtime_ns if saved is not None else None
    try:
        acme(exe, ["-v3", "--vicelabels", str(ROOT / "game-ai.lbl"), "nebula.asm"])
    except Exception:
        (ROOT / "game-ai.lbl").unlink(missing_ok=True)
        raise
    finally:
        if saved is None:
            prg.unlink(missing_ok=True)
        else:
            prg.write_bytes(saved)
            os.utime(prg, ns=(stamp, stamp))


def credits_date_stale() -> bool:
    path = ROOT / "credits.txt"
    if not path.is_file():
        return True
    match = CREDITS_DATE.search(path.read_text(encoding="utf-8"))
    if match is None:
        return True
    today = date.today()
    stamp = f"{today.day} {MONTHS[today.month - 1]} {today.year}"
    return match.group(0) != stamp


def enemy_json() -> list[Path]:
    folder = ROOT / "editor" / "enemies"
    return [folder, *(folder / f"{dos}.json" for dos in DOS)]


def map_json() -> list[Path]:
    folder = ROOT / "editor" / "maps"
    return [folder, *(mapnames.json_path(l) for l in mapnames.all_letters())]


def ref_audio() -> list[Path]:
    return [ROOT / "ref" / "DOOM.WAD"]


def doom_sources(*, labels: bool) -> list[Path]:
    paths = asm_inputs(SRC / "nebula.asm")
    if not labels:
        return paths
    return [path for path in paths if path not in AI_LABEL_DROP]


def ai_sources(name: str) -> list[Path]:
    return asm_inputs(SRC / name)


def sege_sources() -> list[Path]:
    """Segment E source tree without the generated esyms.asm (genesyms writes it)."""
    esyms = (SRC / "esyms.asm").resolve()
    return [path for path in asm_inputs(SRC / "sege.asm") if path != esyms]


def map_prgs() -> list[Path]:
    return [mapnames.prg_path(l) for l in mapnames.map_letters()]


def cut_prgs() -> list[Path]:
    """maps/cut<x>.prg written by gencutscene --pack (only maps with a cutscene)."""
    return sorted(MAPS.glob("cut?.prg"))


def run_gencutscene_pack() -> None:
    tool("gencutscene.py", "--pack")
    touch(STAMPS / "gencutscene_pack")


def enemy_prgs() -> list[Path]:
    return [ENEMIES / f"{dos}.prg" for dos in DOS]


def steps(exe: str) -> list[Step]:
    doc = ROOT / "editor" / "nebula.json"
    return [
        Step(
            "gen_smc_tags",
            lambda: [TOOLS / "gen_smc_tags.py"],
            lambda: [SRC / "smc_tags.asm"],
            lambda: tool("gen_smc_tags.py"),
        ),
        Step(
            "gentables",
            lambda: [TOOLS / "gentables.py"],
            lambda: [SRC / "tables.asm", SRC / "sqtab.asm"],
            lambda: tool("gentables.py"),
        ),
        Step(
            "genscreens",
            lambda: [TOOLS / "genscreens.py"],
            lambda: [SRC / "screens.asm"],
            lambda: tool("genscreens.py"),
        ),
        Step(
            "genlinebodies",
            lambda: [TOOLS / "genlinebodies.py"],
            lambda: [SRC / "_a8line_bodies.asm"],
            lambda: tool("genlinebodies.py"),
        ),
        Step(
            "genrotate",
            lambda: [TOOLS / "genrotate.py"],
            lambda: [SRC / "_rotate_body.asm"],
            lambda: tool("genrotate.py"),
        ),
        Step(
            "genuifont",
            lambda: [
                TOOLS / "genuifont.py",
                ROOT / "editor" / "font.json",
            ],
            lambda: [SRC / "uifont_data.asm", SRC / "uifont.asm"],
            lambda: tool("genuifont.py"),
        ),
        Step(
            "genenemymuzzle",
            lambda: [
                TOOLS / "genenemymuzzle.py",
                TOOLS / "sprmask.py",
                TOOLS / "spritejson.py",
                ROOT / "editor" / "sprites.json",
            ],
            lambda: [SRC / "enemy_muzzle.asm"],
            lambda: tool("genenemymuzzle.py"),
        ),
        Step(
            "gensplat",
            lambda: [
                TOOLS / "gensplat.py",
                TOOLS / "sprmask.py",
                TOOLS / "spritejson.py",
                ROOT / "editor" / "sprites.json",
            ],
            lambda: [SRC / "splat_spr.asm"],
            lambda: tool("gensplat.py"),
        ),
        Step(
            "gensounds",
            lambda: [
                TOOLS / "gensounds.py",
                TOOLS / "pcsrc.py",
                *ref_audio(),
            ],
            lambda: [
                SRC / "pcsounds.asm",
                ENEMIES / "sound_ids.json",
            ],
            lambda: tool("gensounds.py"),
        ),
        Step(
            "genenemies",
            lambda: [
                TOOLS / "genenemies.py",
                doc,
                *enemy_json(),
                ENEMIES / "sound_ids.json",
            ],
            # Pose PRGs and enemy_sizes.asm are rewritten by genaibanks.
            lambda: [
                SRC / "enemy_data.asm",
                SRC / "enemy_data_blob.asm",
                *(ENEMIES / f"{dos}.pose" for dos in DOS),
                *(ENEMIES / f"{dos}.skel" for dos in DOS),
            ],
            lambda: tool("genenemies.py"),
        ),
        Step(
            "genmap",
            lambda: [TOOLS / "genmap.py", TOOLS / "genitems.py", TOOLS / "genambient.py", TOOLS / "genmenutune.py", TOOLS / "genpokey.py", TOOLS / "genenemies.py", TOOLS / "roomgeom.py", ROOT / "src" / "overlay.asm", doc, *enemy_json(), *map_json()],
            # Map PRGs are rewritten by mkreloc. Counts/sizes are not.
            lambda: [SRC / "map_counts.asm", SRC / "map_sizes.asm", *map_prgs()],
            lambda: tool("genmap.py"),
        ),
        Step(
            "gencutscene flags",
            lambda: [TOOLS / "gencutscene.py", TOOLS / "mapnames.py", doc, *map_json()],
            lambda: [SRC / "cut_maps.asm"],
            lambda: tool("gencutscene.py", "--flags"),
        ),
        Step(
            "genitems",
            lambda: [TOOLS / "genitems.py", doc],
            lambda: [SRC / "item_mesh.asm", SRC / "item_blob.asm"],
            lambda: tool("genitems.py"),
        ),
        Step(
            "genweapons",
            lambda: [
                TOOLS / "genweapons.py",
                TOOLS / "sprmask.py",
                TOOLS / "spritejson.py",
                ROOT / "editor" / "sprites.json",
            ],
            lambda: [SRC / "weapon_spr.asm"],
            lambda: tool("genweapons.py"),
        ),
        Step(
            "gen_menu_text",
            lambda: [
                TOOLS / "gen_menu_text.py",
                ROOT / "credits.txt",
                ROOT / "control.txt",
                ROOT / "readthis.txt",
                ROOT / "ending.txt",
            ],
            lambda: [SRC / "menu_text.asm"],
            lambda: tool("gen_menu_text.py"),
            also_stale=credits_date_stale,
        ),
        Step(
            "genterminal",
            lambda: [
                TOOLS / "genterminal.py",
                ROOT / "terminal.txt",
                ROOT / "shop.csv",
                ROOT / "bounties.csv",
                ROOT / "crimes.txt",
                ROOT / "ship_map.csv",
                SRC / "map_counts.asm",
                *sorted((ROOT / "editor" / "maps").glob("map[a-z].json")),
            ],
            lambda: [SRC / "terminal_data.asm", SRC / "terminal_consts.asm"],
            lambda: tool("genterminal.py"),
        ),
        Step(
            "gen_menu_title",
            lambda: [TOOLS / "gen_menu_title.py", ROOT / "ui" / "NEBULASKIPlogo.png"],
            lambda: [SRC / "menu_title.asm"],
            lambda: tool("gen_menu_title.py"),
        ),
        Step(
            "gen_drive_cursor",
            lambda: [TOOLS / "gen_drive_cursor.py", ROOT / "ui" / "drivecursorlow.png"],
            lambda: [SRC / "menu_cursor_spr.asm", SRC / "a8_cursor_tab.asm"],
            lambda: tool("gen_drive_cursor.py"),
        ),
        Step(
            "genmenutune",
            lambda: [TOOLS / "genmenutune.py", TOOLS / "genpokey.py"],
            lambda: [ROOT / "music" / "menu_tunes.asm"],
            lambda: tool("genmenutune.py"),
        ),
        Step(
            "genambient",
            lambda: [TOOLS / "genambient.py", TOOLS / "genmenutune.py", TOOLS / "genpokey.py"],
            # Editor tune library. The game gets its tune through genmap (packed into the map).
            lambda: [ROOT / "editor" / "js" / "tunesData.js"],
            lambda: tool("genambient.py"),
        ),
        Step(
            "acme enemy_data_blob.asm",
            lambda: asm_inputs(SRC / "enemy_data_blob.asm"),
            lambda: [ROOT / "enemydata.prg"],
            lambda: acme(exe, ["enemy_data_blob.asm"], ["enemydata.prg"]),
        ),
        Step(
            "acme tables.asm",
            lambda: asm_inputs(SRC / "tables.asm"),
            lambda: [ROOT / "tab.prg"],
            lambda: acme(exe, ["tables.asm"], ["tab.prg"]),
        ),
        Step(
            "acme sqtab.asm",
            lambda: asm_inputs(SRC / "sqtab.asm"),
            lambda: [ROOT / "sqt.prg"],
            lambda: acme(exe, ["sqtab.asm"], ["sqt.prg"]),
        ),
        Step(
            "acme uifont.asm",
            lambda: asm_inputs(SRC / "uifont.asm"),
            lambda: [ROOT / "fnt.prg"],
            lambda: acme(exe, ["uifont.asm"], ["fnt.prg"]),
        ),
        Step(
            "acme overlay.asm",
            lambda: asm_inputs(SRC / "overlay.asm"),
            lambda: [SRC / "overlay.bin", ROOT / "overlay.lbl"],
            lambda: acme(exe, ["--vicelabels", str(ROOT / "overlay.lbl"), "overlay.asm"]),
        ),
        Step(
            "acme nebula.asm ai",
            lambda: doom_sources(labels=True),
            lambda: [ROOT / "game-ai.lbl"],
            lambda: run_ai_labels(exe),
        ),
        Step(
            "genaisymbols",
            lambda: [TOOLS / "genaisymbols.py", TOOLS / "mkreloc.py", ROOT / "game-ai.lbl"],
            lambda: [SRC / "ai_game_syms.asm"],
            lambda: tool("genaisymbols.py", "--labels", "game-ai.lbl"),
        ),
        *[
            Step(
                f"acme {asm}",
                lambda asm=asm: ai_sources(asm),
                lambda stem=stem: [ENEMIES / f"{stem}.bin", ENEMIES / f"{stem}.lbl"],
                lambda asm=asm, stem=stem: acme(
                    exe,
                    ["--vicelabels", str(ENEMIES / f"{stem}.lbl"), asm],
                ),
            )
            for asm, stem in (
                ("ai_human.asm", "ai_human"),
                ("ai_turnkey.asm", "ai_turnkey"),
                ("ai_strider.asm", "ai_strider"),
                ("ai_scorpion.asm", "ai_scorpion"),
                ("ai_skate.asm", "ai_skate"),
                ("ai_moth.asm", "ai_moth"),
            )
        ],
        Step(
            "genaimeta",
            lambda: [
                TOOLS / "genaimeta.py",
                TOOLS / "mkreloc.py",
                SRC / "mem.asm",
                *(ENEMIES / f"ai_{dos}.bin" for dos in DOS),
                *(ENEMIES / f"ai_{dos}.lbl" for dos in DOS),
            ],
            lambda: [
                *(ENEMIES / f"ai_{dos}.rel" for dos in DOS),
            ],
            lambda: tool("genaimeta.py"),
        ),
        Step(
            "genaibanks",
            lambda: [
                TOOLS / "genaibanks.py",
                *(ENEMIES / f"{dos}.pose" for dos in DOS),
                *(ENEMIES / f"{dos}.skel" for dos in DOS),
                *(ENEMIES / f"ai_{dos}.bin" for dos in DOS),
                *(ENEMIES / f"ai_{dos}.rel" for dos in DOS),
            ],
            lambda: [*enemy_prgs(), SRC / "enemy_sizes.asm"],
            lambda: tool("genaibanks.py"),
        ),
        Step(
            "checkaibanks",
            lambda: [
                TOOLS / "checkaibanks.py",
                TOOLS / "genaibanks.py",
                TOOLS / "genaimeta.py",
                TOOLS / "mkreloc.py",
                SRC / "mem.asm",
                *enemy_prgs(),
                *(ENEMIES / f"ai_{dos}.lbl" for dos in DOS),
            ],
            lambda: [STAMPS / "checkaibanks"],
            run_checkaibanks,
        ),
        Step(
            "acme nebula.asm",
            lambda: doom_sources(labels=False),
            lambda: [ROOT / "game.prg", ROOT / "game.lbl"],
            lambda: acme(
                exe,
                ["-v3", "--vicelabels", str(ROOT / "game.lbl"), "nebula.asm"],
                ["game.prg"],
            ),
        ),
        Step(
            "acme a8boot.asm",
            lambda: asm_inputs(SRC / "a8boot.asm"),
            lambda: [SRC / "a8boot.bin", SRC / "a8boot.lbl"],
            lambda: acme(exe, ["--vicelabels", str(SRC / "a8boot.lbl"), "a8boot.asm"]),
        ),
        Step(
            "mkreloc",
            lambda: [
                TOOLS / "mkreloc.py",
                TOOLS / "genitems.py",
                doc,
                *map_json(),
                SRC / "mem.asm",
                SRC / "overlay.bin",
                ROOT / "overlay.lbl",
                ROOT / "game.prg",
                ROOT / "game.lbl",
                *map_prgs(),
            ],
            # level_prefix.asm is not the freshness anchor: mkreloc leaves it
            # untouched when the constants match, and the map PRGs are inputs
            # as well as outputs. The stamp records that this input set was built.
            lambda: [SRC / "level_prefix.asm", *map_prgs(), STAMPS / "mkreloc"],
            run_mkreloc,
            anchor=lambda: STAMPS / "mkreloc",
        ),
        Step(
            "acme nebula.asm reloc",
            lambda: doom_sources(labels=False),
            lambda: [ROOT / "game.prg", ROOT / "game.lbl"],
            lambda: run_game_reloc(exe),
        ),
        Step(
            "acme menu.asm",
            lambda: asm_inputs(SRC / "menu.asm"),
            lambda: [ROOT / "menu.prg", ROOT / "menu.lbl"],
            lambda: acme(
                exe,
                ["-v3", "--vicelabels", str(ROOT / "menu.lbl"), "menu.asm"],
                ["menu.prg"],
            ),
        ),
        Step(
            "genqsyms",
            lambda: [TOOLS / "genqsyms.py", TOOLS / "mkreloc.py", ROOT / "game.lbl"],
            lambda: [SRC / "qsyms.asm"],
            lambda: tool("genqsyms.py", "--labels", "game.lbl"),
        ),
        Step(
            "acme a8qsave.asm",
            lambda: asm_inputs(SRC / "a8qsave.asm"),
            lambda: [ROOT / "qsave.prg", ROOT / "qsave.lbl"],
            lambda: acme(
                exe,
                ["-v3", "--vicelabels", str(ROOT / "qsave.lbl"), "a8qsave.asm"],
                ["qsave.prg"],
            ),
        ),
        Step(
            "gencutsyms",
            lambda: [TOOLS / "gencutsyms.py", TOOLS / "mkreloc.py", ROOT / "game.lbl"],
            lambda: [SRC / "cutsyms.asm"],
            lambda: tool("gencutsyms.py", "--labels", "game.lbl"),
        ),
        Step(
            "acme a8cutscene.asm",
            lambda: asm_inputs(SRC / "a8cutscene.asm"),
            lambda: [ROOT / "cutscn.prg", ROOT / "cutscn.lbl"],
            lambda: acme(
                exe,
                ["-v3", "--vicelabels", str(ROOT / "cutscn.lbl"), "a8cutscene.asm"],
                ["cutscn.prg"],
            ),
        ),
        Step(
            "gencutscene pack",
            lambda: [
                TOOLS / "gencutscene.py",
                TOOLS / "genitems.py",
                TOOLS / "mapnames.py",
                SRC / "mem.asm",
                ROOT / "cutscn.prg",
                ROOT / "cutscn.lbl",
                doc,
                *map_json(),
            ],
            lambda: [STAMPS / "gencutscene_pack"],
            run_gencutscene_pack,
            anchor=lambda: STAMPS / "gencutscene_pack",
        ),
        Step(
            "genesyms",
            lambda: [
                TOOLS / "genesyms.py",
                TOOLS / "mkreloc.py",
                ROOT / "game.lbl",
                *sege_sources(),
            ],
            lambda: [SRC / "esyms.asm"],
            lambda: tool("genesyms.py", "--labels", "game.lbl"),
        ),
        Step(
            "acme sege.asm",
            lambda: [*sege_sources(), SRC / "esyms.asm"],
            lambda: [ROOT / "gamee.prg", ROOT / "gamee.lbl"],
            lambda: acme(
                exe,
                ["-v3", "--vicelabels", str(ROOT / "gamee.lbl"), "sege.asm"],
                ["gamee.prg"],
            ),
        ),
        Step(
            "mkatr",
            lambda: [
                TOOLS / "mkatr.py",
                SRC / "mem.asm",
                SRC / "a8boot.bin",
                SRC / "a8boot.lbl",
                ROOT / "enemydata.prg",
                ROOT / "game.prg",
                ROOT / "sqt.prg",
                ROOT / "fnt.prg",
                ROOT / "tab.prg",
                ROOT / "menu.prg",
                ROOT / "qsave.prg",
                ROOT / "gamee.prg",
                STAMPS / "gencutscene_pack",
                *map_prgs(),
                *cut_prgs(),
                *enemy_prgs(),
            ],
            lambda: [ROOT / "nebula.atr"],
            lambda: tool("mkatr.py"),
        ),
        Step(
            "buildreport",
            lambda: [
                TOOLS / "buildreport.py",
                TOOLS / "checkheap.py",
                TOOLS / "memoryreport.py",
                TOOLS / "mkatr.py",
                TOOLS / "genaibanks.py",
                TOOLS / "mkreloc.py",
                ROOT / "nebula.atr",
                ROOT / "game.lbl",
                ROOT / "gamee.prg",
                *enemy_prgs(),
            ],
            lambda: [ROOT / "build-report.json"],
            lambda: tool("buildreport.py"),
        ),
    ]


def fail(name: str) -> None:
    print(f"FAILED: {name}", flush=True)
    subprocess.run(
        [sys.executable, str(TOOLS / "buildreport.py"), "--failed", name],
        cwd=ROOT,
    )
    raise SystemExit(1)


def execute(step: Step, force: bool) -> None:
    if not force and not needs_build(step):
        print(f"skip {step.name}", flush=True)
        return
    print(f"build {step.name}", flush=True)
    try:
        step.run()
    except subprocess.CalledProcessError:
        fail(step.name)
    except SystemExit as exc:
        if exc.code not in (0, None):
            fail(step.name)
        raise


def main() -> None:
    parser = argparse.ArgumentParser(description="Incremental Nebula Skip build")
    parser.add_argument("--all", action="store_true", help="rebuild every step")
    args = parser.parse_args()

    try:
        import PIL  # noqa: F401
    except ImportError:
        print("Pillow missing. Run: python -m pip install pillow")
        fail("pillow")

    try:
        exe = find_acme()
    except SystemExit as exc:
        if exc.code not in (0, None):
            print(exc)
            fail("acme")
        raise

    for step in steps(exe):
        execute(step, args.all)

    atr = ROOT / "nebula.atr"
    if not atr.is_file():
        print("nebula.atr missing after build")
        raise SystemExit(1)
    print(f"Built {atr.name}  {atr.stat().st_size} bytes")


if __name__ == "__main__":
    main()
