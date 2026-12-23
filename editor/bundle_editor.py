#!/usr/bin/env python3
"""Bundle the editor into a single self-contained HTML file (no server)."""

from __future__ import annotations

import base64
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent
OUT = ROOT / "index.html"

JS_ORDER = [
    "js/tunesData.js",
    "js/roomGeom.js",
    "js/fontModel.js",
    "js/spriteModel.js",
    "js/model.js",
    "js/cutsceneModel.js",
  "js/math3d.js",
  "js/gizmo.js",
  "js/io.js",
    "js/pak.js",
    "js/mdl.js",
    "js/fbx.js",
    "js/layoutView.js",
    "js/overheadView.js",
    "js/previewView.js",
    "js/cutsceneView.js",
    "js/animView.js",
    "js/itemView.js",
    "js/fontView.js",
    "js/spriteView.js",
    "js/buildView.js",
    "js/wadSprites.js",
    "js/stickOrtho.js",
    "js/tunePlayer.js",
    "js/cutAudio.js",
    "js/main.js",
]


def strip_module(src: str) -> str:
    src = re.sub(r"^import\s+[\s\S]*?;\s*\n", "", src, flags=re.M)
    src = re.sub(r"^export\s*\{[\s\S]*?\};\s*\n", "", src, flags=re.M)
    src = re.sub(r"^export\s+default\s+", "", src, flags=re.M)
    src = re.sub(r"^export\s+", "", src, flags=re.M)
    return src


def main() -> None:
    css = (ROOT / "styles.css").read_text(encoding="utf-8")
    parts = []
    for rel in JS_ORDER:
        raw = (ROOT / rel).read_text(encoding="utf-8")
        parts.append(f"// ---- {rel} ----\n{strip_module(raw)}")
    js = "\n\n".join(parts)

    icon_path = ROOT / "icon.png"
    favicon_link = ""
    if icon_path.exists():
        b64 = base64.b64encode(icon_path.read_bytes()).decode("ascii")
        favicon_link = f'  <link rel="icon" type="image/png" href="data:image/png;base64,{b64}" />\n'

    html = f"""<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Nebula Skip Editor</title>
{favicon_link}  <style>
{css}
  </style>
</head>
<body>
  <header class="toolbar">
    <h1>Nebula Skip</h1>
    <div class="toolbar-actions" role="group" aria-label="Editor mode">
      <button type="button" id="btn-mode-layout" class="active">Maps</button>
      <button type="button" id="btn-mode-anim">Enemies</button>
      <button type="button" id="btn-mode-items">Items</button>
      <button type="button" id="btn-mode-cutscene">Cutscenes</button>
      <button type="button" id="btn-mode-font">Font</button>
      <button type="button" id="btn-mode-sprites">Sprites</button>
      <button type="button" id="btn-mode-build">Build</button>
    </div>
    <div class="toolbar-actions" id="draw-mode-group" role="group" aria-label="Draw mode">
      <button type="button" id="btn-draw-all" class="active">All</button>
      <button type="button" id="btn-draw-local">Local</button>
      <button type="button" id="btn-draw-neighbours" class="toggle" title="Door-linked rooms (when Local is on)">Neighbours</button>
      <button type="button" id="btn-draw-rooms-only" class="toggle" title="Hide contents; rooms and doors only">Rooms Only</button>
    </div>
    <div class="toolbar-actions">
      <button type="button" id="btn-undo" title="Ctrl+Z" disabled>Undo</button>
      <button type="button" id="btn-redo" title="Ctrl+Y" disabled>Redo</button>
      <button type="button" id="btn-save">Save</button>
      <button type="button" id="btn-load">Load</button>
    </div>
    <p id="status" class="status" role="status"></p>
  </header>

  <main class="layout">
    <aside class="left">
      <section id="layout-left">
        <div class="layout-left-fixed">
          <input
            type="search"
            id="layout-search"
            class="layout-search"
            placeholder="items, enemies, rooms"
            spellcheck="false"
            autocomplete="off"
          />
          <section id="level-list"></section>
          <h2>Place</h2>
          <div id="item-palette" class="item-palette"></div>
        </div>
        <div class="layout-left-scroll">
          <h2>Objects</h2>
          <ul id="object-list" class="object-list"></ul>
        </div>
      </section>
      <section id="anim-left" hidden>
        <h2>Enemies</h2>
        <ul id="enemy-list" class="object-list"></ul>
        <div class="toolbar-actions mdl-overlay-row">
          <button type="button" id="btn-mdl-overlay" class="toggle active">Ref sprite</button>
          <button type="button" id="btn-mesh-overlay" class="toggle active" title="Reference mesh in the perspective view (pick it under References)">Ref mesh</button>
          <button type="button" id="btn-side-right" class="toggle active" title="Side view: on = right view, off = left view (mirrors the axis and the sprite)">Right view</button>
          <button type="button" id="btn-collision-overlay" class="toggle active" title="Player-vs-enemy block volume (ENEMY_BLOCK_R x ENEMY_CULL_H)">Collision</button>
        </div>
        <div class="btn-row">
          <button type="button" id="btn-anim-folder">Open shareware folder</button>
        </div>
      </section>
      <section id="items-left" hidden>
        <table id="item-budget" class="item-budget">
          <tbody id="item-budget-body"></tbody>
        </table>
        <div class="toolbar-actions mdl-overlay-row">
          <button type="button" id="btn-item-spin" class="toggle active" title="Spin rotating items in the viewport while the pointer is off it">Spin preview</button>
          <button type="button" id="btn-item-ghost" class="toggle" title="Ghost player spawn (2x4x2 box + figure) at game scale, for sizing">Ghost player</button>
        </div>
        <h2>Items</h2>
        <div class="btn-row item-list-actions">
          <button type="button" id="btn-item-add" title="Add a prop (non-pickup) item">+ Add</button>
          <button type="button" id="btn-item-remove" class="danger" disabled>Remove</button>
        </div>
        <h3 class="item-group">Always loaded</h3>
        <div id="item-mesh-list" class="palette-things item-grid"></div>
        <h3 class="item-group">Per map</h3>
        <p id="map-prop-warn" class="error" hidden></p>
        <table class="item-budget" title="Per-map props each map uses (things, doors, cutscene items)">
          <tbody id="map-prop-body"></tbody>
        </table>
        <div id="item-mesh-list-map" class="palette-things item-grid"></div>
      </section>
      <section id="font-left" hidden></section>
      <section id="sprites-left" hidden></section>
      <section id="cut-left" hidden></section>
    </aside>

    <section class="center">
      <div class="center-heading">
        <h2 id="center-title">Map</h2>
        <p id="map-stats" class="map-stats" aria-live="polite"></p>
      </div>
      <div class="map-stage" id="map-stage">
        <div class="stick-pane" id="stick-left" hidden>
          <canvas id="stick-left-canvas"></canvas>
          <span class="stick-label" id="stick-side-label">Right</span>
        </div>
        <div class="stick-pane" id="stick-front" hidden>
          <canvas id="stick-front-canvas"></canvas>
          <span class="stick-label">Front</span>
        </div>
        <canvas id="view-canvas" tabindex="0"></canvas>
        <div class="stick-pane item-pane" id="item-front" hidden>
          <canvas id="item-front-canvas" tabindex="0"></canvas>
        </div>
        <div class="stick-pane item-pane" id="item-right" hidden>
          <canvas id="item-right-canvas" tabindex="0"></canvas>
        </div>
        <div class="stick-pane item-pane" id="item-top" hidden>
          <canvas id="item-top-canvas" tabindex="0"></canvas>
        </div>
      </div>
      <p class="hint" id="hint"></p>
      <div id="cut-transport" class="cut-transport" hidden></div>
      <div id="build-panel" class="build-panel" hidden></div>
      <div id="font-panel" class="font-panel" hidden></div>
      <div id="sprites-panel" class="sprites-panel" hidden></div>
    </section>

    <aside class="right">
      <div class="right-editors" id="right-editors"></div>
      <div id="preview-panel" class="preview-panel panel">
        <h2>Preview</h2>
        <div class="preview-frame preview-3d-frame">
          <canvas id="preview-canvas"></canvas>
        </div>
        <p class="muted" id="preview-hint">Drag L/R to rotate · U/D to walk</p>
      </div>
      <div id="overhead-panel" class="preview-panel panel">
        <div class="toolbar-actions ortho-tabs" role="group" aria-label="Ortho view">
          <button type="button" id="btn-ortho-top" class="active">Top</button>
          <button type="button" id="btn-ortho-left">Left</button>
          <button type="button" id="btn-ortho-forward">Forward</button>
        </div>
        <div class="preview-frame">
          <canvas id="overhead-canvas"></canvas>
        </div>
        <p class="muted" id="ortho-hint">XZ · +Z up · camera arrow</p>
      </div>
    </aside>
  </main>

  <script>
{js}
  </script>
</body>
</html>
"""
    OUT.write_text(html, encoding="utf-8")
    print(f"Wrote {OUT} ({OUT.stat().st_size} bytes)")


if __name__ == "__main__":
    main()
