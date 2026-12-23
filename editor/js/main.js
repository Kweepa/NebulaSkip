import {
  KINDS,
  PALETTE_ORDER,
  KIND_ICON,
  ENEMY_TYPES,
  enemyTypesByHp,
  enemiesByHp,
  SKEL_MAX_VERTS,
  SKEL_MAX_LINES,
  cycleEnemyRot,
  clampEnemyRot,
  cycleSlopeOrient,
  SLOPE_FLAG_BOTTOM,
  SLOPE_FLAG_TOP,
  clampObject,
  clampTriggerText,
  clampName,
  clampVerb,
  clampTune,
  clampJumpSpeed,
  clampGravity,
  jumpArc,
  JUMP_SPEED_MAX,
  GRAVITY_MAX,
  DEFAULT_JUMP_SPEED,
  DEFAULT_GRAVITY,
  clampTag,
  elevHeightsAuto,
  clampElevHeights,
  elevStopBottoms,
  clampTriggerPurpose,
  TRIGGER_PURPOSES,
  TRIGGER_PURPOSE_LABELS,
  clampVertFor,
  fitBonesToStand,
  snapVertFor,
  standRefFrame,
  vertLimitFor,
  VERT_MIN,
  VERT_MAX,
  ROOM_BG_DEFAULT,
  a8Hex,
  MAX_TRIGGER_TEXT,
  MAX_NAME_LEN,
  MAX_VERB_LEN,
  MAX_TAG_LEN,
  MAX_BOUNTY_NAME_LEN,
  clampBounty,
  clampBountyName,
  clampPlacedEnemyHp,
  enemyHp,
  STAND_VAR_MAX,
  STAND_VAR_NAME_MAX,
  addStandVariantClip,
  renameStandVariant,
  standVarNameProblem,
  clampStandVarName,
  standVariantClips,
  doorTypes,
  placeableItemKeys,
  defaultItemMeta,
  DOOR_LOCKS,
  DOOR_LOCK_LABELS,
  DOOR_SCALES,
  DOOR_SCALE_LABELS,
  clampPickupType,
  clampDoorLock,
  clampDoorType,
  clampDoorScale,
  DOOR_MESH_KEYS,
  ITEM_MAX_UNIQUE,
  ITEM_MAX_SPHERES,
  ITEM_COORD_MIN,
  ITEM_COORD_MAX,
  ITEM_SPHERE_R_MIN,
  ITEM_SPHERE_R_MAX,
  parseItemSpheres,
  ENEMY_MAX_SPHERES,
  ENEMY_SPHERE_R_MIN,
  ENEMY_SPHERE_R_MAX,
  parseEnemySpheres,
  itemMeshStats,
  itemPagePlan,
  perMapKeys,
  mapPropKeys,
  ITEM_MAP_SLOTS,
  itemKeys,
  itemLabel,
  enemyGhostItemSegs,
  allMeshKeys,
  isCustomItem,
  setCustomItemNames,
  clampItemName,
  itemNameProblem,
  itemMeta,
  itemMeshFor,
  itemHoldsFacing,
  itemScaleFits,
  itemScaleMax,
  clampItemScale,
  ITEM_SCALES,
  setItemMeta,
  emptyItemIcon,
  C64_HEX,
  ITEM_ICON_SIZE,
  ITEM_NAME_MAX,
  ITEM_PAGES_MAX,
  createObject,
  createDefaultDocument,
  localFocusRoom,
  normalizeDocument,
  uid,
  LEVEL_NAMES,
  MAX_LEVELS,
  addLevel,
  activeMap,
  mapStats,
  formatMapStats,
  formatMapLoadTitle,
  mapKindStatRows,
  packedPoseBytes,
  ENEMY_POSE_MAX,
  ROOM_MAX,
  ROOM_MAX_TYPES,
  ENEMY_MAX,
  canAddEnemyType,
  clipForFrame,
  dummyFrameFor,
  enemyPlacementWorldVerts,
  enemyPreviewFrame,
  figureTemplateName,
  findEnemyTemplate,
  isFigureObject,
  enableSpawn,
  ensureSpawnExclusive,
  objectLabel,
  objectTree,
  outsideRoomBoxMap,
  layoutSearchTerms,
  objectMatchesLayoutSearch,
  mapMatchesLayoutSearch,
  roomUnderObject,
  roomById,
  roomsOf,
  WORLD_MIN,
  WORLD_MAX,
  assignDoorRooms,
  relinkDoor,
  doorDoublyConnected,
  snapDoorToFace,
  snapSwitchToFace,
  snapSwitchToRoom,
  usesLinkTag,
  doorUsesTag,
  triggerUsesTag,
  emptyMdlRig,
  DEFAULT_MDL_SCALE,
  clampMdlScale,
  clampEnemyHp,
  clampEnemyPainChance,
  clampEnemyBlockR,
  ENEMY_BLOCK_R_MAX,
  clampWeaponVert,
  WEAPON_VERT,
  ROOM_SHAPES,
  applyRoomShape,
  rotateRoom,
  rotateRoomY,
  rotateRoomsBlockY,
  roomFloorY,
  clampRoomShape,
  parseEditorState,
  gameDocument,
  withClipSound,
  clipIsAttackRole,
  attackFrameOrDefault,
  ENEMY_CUE_LABELS,
  ENEMY_ATTACK_CUES,
  enemyFileRecords,
  mapFileRecords,
  enemyHasSprites,
  DOOM_SPRITE_PREFIX,
  spritePrefixFor,
  SPRITE_MAX_VERTS,
  SPRITE_MAX_LINES,
} from "./model.js";
import { lookVectors, projectLine } from "./math3d.js";
import { TUNES, tuneByName, tuneBytes } from "./tunesData.js";
import { TunePreview } from "./tunePlayer.js";
import {
  DEFAULT_DOC_PATH,
  docFileName,
  getStoredProjectDir,
  hasDocFileHandle,
  loadProjectDoc,
  saveDocJSON,
  loadEditorSettings,
  saveEditorSettings,
  tryRestoreProjectDoc,
  allowStoredProjectDir,
  pickProjectDirectory,
  pickSharewareDirectory,
  tryRestoreSharewareDir,
  getStoredSharewareHandle,
  sharewareFolderName,
  loadSharewarePakBuffers,
  readEnemyFiles,
  writeEnemyFiles,
  readMapFiles,
  writeMapFiles,
  readFontFile,
  writeFontFile,
  readSpritesFile,
  writeSpritesFile,
  readProjectBytes,
  writeProjectBytes,
  listProjectFiles,
} from "./io.js";
import { parseFbx } from "./fbx.js";
import { showBuildView } from "./buildView.js";
import { parsePakBuffers } from "./pak.js";
import { loadDoomSprites, spriteHit, spriteLetters, spritePrefixes } from "./wadSprites.js";
import { StickOrtho } from "./stickOrtho.js";
import {
  loadEnemyMdls,
  mdlEditorVerts,
  parseMdl,
  averageJointPositions,
  filterMdlClips,
  buildStickFramesFromMdl,
} from "./mdl.js";
import { LayoutView } from "./layoutView.js";
import { OverheadView } from "./overheadView.js";
import { PreviewView } from "./previewView.js";
import { AnimView } from "./animView.js";
import { ItemView } from "./itemView.js";
import { FontView } from "./fontView.js";
import { SpriteView } from "./spriteView.js";
import { CutsceneView } from "./cutsceneView.js";
import { CutAudio } from "./cutAudio.js";
import {
  CUT_ACTOR_MAX,
  CUT_FLYBY_KINDS,
  FLYBY_HZ_MAX,
  FLYBY_HZ_MIN,
  FLYBY_POINT_MAX,
  bakeFlyby,
  flybyCurveAt,
  flybyHz,
  flybySampleAt,
  CUT_DATA_BUDGET,
  CUT_DUR_MAX,
  CUT_DUR_MIN,
  CUT_FACING_CAMERA,
  CUT_EASES,
  CUT_FACING_ITEM,
  CUT_PATH_MAX,
  CUT_STAR_SEED_DEFAULT,
  bakeCutscene,
  clampCutDuration,
  clampStarSeed,
  parseStarSeed,
  createCutActor,
  cutActorMoves,
  cutSampleAt,
  cutsceneBytes,
  cutsceneIssues,
  ensureCutscene,
  yawByteToRad,
} from "./cutsceneModel.js";
import {
  FONT_COUNT,
  FONT_FIRST,
  fontCharLabel,
  fontFromJson,
  fontGlyphStats,
  fontHex2,
  fontStats,
  fontToJson,
} from "./fontModel.js";
import { spriteDef, spriteInk, spritesFromJson, spritesToJson } from "./spriteModel.js";

const statusEl = document.getElementById("status");
const titleEl = document.querySelector(".toolbar h1");
const btnUndo = document.getElementById("btn-undo");
const btnRedo = document.getElementById("btn-redo");
const UNDO_LIMIT = 40;
const AUTOSAVE_MS = 8000;
const MDL_RIG_BACKUP_KEY = "nebulaskip-mdl-rigs";
/** Match Doom monster default: one MDL frame per 0.1s think. */
const ANIM_PLAY_MS = 100;

let doc = createDefaultDocument();
let editorMode = "layout";
// Ambient tune audition (map inspector). One instance: it keeps playing across inspector rebuilds.
const tunePreview = new TunePreview();
let localDraw = false;
let neighbourDraw = false;
let roomsOnlyDraw = false;
let selectedIds = [];
let pendingPlace = null;
let enemyIndex = 0;
let frameIndex = 0;
let selectedVerts = [];
let selectedLines = [];
let pendingBind = null;
let dirty = false;
let saving = false;
/** editor/font.json existed but would not parse: do not overwrite it. */
let fontFileBlocked = false;
/** editor/sprites.json existed but would not parse: do not overwrite it. */
let spritesFileBlocked = false;
let autosaveTimer = null;
let editorSaveRaf = 0;
let editorSettingsReady = false;
let applyingEditor = false;
let undoStack = [];
let redoStack = [];
let undoGesture = false;
let animPlaying = false;
let animPlayTimer = null;
let animLoop = false;
let sharewareModels = {};
/** Every lump of the opened shareware paks (lowercased path -> ArrayBuffer), for the mesh picker. */
let pakLumps = null;
/** Parsed reference meshes by pak path; null marks one that failed to parse. */
const meshCache = new Map();
/** Stick joint whose mesh verts are being picked in the perspective view, or -1. */
let bindJoint = -1;
let sharewareMissing = [];
let overlayOn = true;
let refSpriteOn = true;
/** Side stick pane shows the right view (mirrored left: Z axis and sprite flipped). */
let sideViewRight = true;
let collisionOn = true;
let stickWireOn = true;
let drawingOrtho = false;
let doomSprites = null;
let spriteSelClip = null;
let framePoseClip = null;
let clipIndex = 0;
let frameLocal = 0;
let mdlScale = DEFAULT_MDL_SCALE;
let itemMeshKey = "boost pack";
let itemSpinPreview = true;
let itemGhostOn = false;
let iconPaintColor = 1;
/** Collapsed room ids in the Objects tree. */
const collapsedRooms = new Set();
/** Maps-panel search. Session only; does not dirty the document. */
let layoutSearch = "";
/** Last room used for placement / parenting. */
let lastRoomId = null;
/** Cutscene tab: timeline cursor, playback, bake cache. Session only. */
let cutTimeMs = 0;
let cutPlaying = false;
let cutLoop = true;
let cutRaf = 0;
let cutLastTs = 0;
let cutBakeKey = "";
let cutBakeVal = null;
let cutSliderEl = null;
let cutReadoutEl = null;
let cutSound = true;
let cutScrubTimer = 0;
let cutFlyRedraw = null;
const cutAudio = new CutAudio();

const layoutView = new LayoutView(document.getElementById("view-canvas"), {
  stage: document.getElementById("map-stage"),
  getDoc: () => doc,
  getSelectedIds: () => selectedIds,
  getLocalMode: () => localDraw && editorMode === "layout",
  getNeighbourMode: () => neighbourDraw,
  getRoomsOnlyMode: () => roomsOnlyDraw,
  getFocusRoom: () => localFocusRoom(doc, selectedIds, lastRoomId),
  onSelectIds: (ids, additive) => {
    const added = [];
    if (additive) {
      for (const id of ids) {
        if (!selectedIds.includes(id)) {
          selectedIds.push(id);
          added.push(id);
        }
      }
    } else {
      selectedIds = [...ids];
      added.push(...ids);
    }
    rememberSelectedRoom();
    const linked = connectUnlinkedDoors(added);
    if (linked) markDirty();
    else markUi();
    refreshPanels();
  },
  onToggleSelect: (id) => {
    const i = selectedIds.indexOf(id);
    const added = [];
    if (i >= 0) selectedIds.splice(i, 1);
    else {
      selectedIds.push(id);
      added.push(id);
    }
    rememberSelectedRoom();
    const linked = connectUnlinkedDoors(added);
    if (linked) markDirty();
    else markUi();
    refreshPanels();
  },
  onChange: () => {
    markDirty();
    refreshPanels();
  },
  onViewChanged: () => {
    markUi();
  },
  onStatus: setStatus,
  beginUndo,
  endUndo,
  getLayoutSearch: () => layoutSearch,
  onTick: () => previewView.draw(),
});

document.getElementById("layout-search")?.addEventListener("input", (e) => {
  layoutSearch = e.target.value;
  renderLevelList();
  renderObjectList();
  if (editorMode === "layout") layoutView.draw();
});

const overheadView = new OverheadView(document.getElementById("overhead-canvas"), {
  getDoc: () => doc,
  getCamera: () => layoutView.camera,
  getSelectedId: () => (selectedIds.length ? selectedIds[selectedIds.length - 1] : null),
  getSelectedIds: () => selectedIds,
  getLocalMode: () => localDraw,
  getNeighbourMode: () => neighbourDraw,
  getRoomsOnlyMode: () => roomsOnlyDraw,
  getFocusRoom: () => localFocusRoom(doc, selectedIds, lastRoomId),
});

function selectedSpawn() {
  const objs = activeMap(doc).objects;
  for (let i = selectedIds.length - 1; i >= 0; i--) {
    const obj = objs.find((o) => o.id === selectedIds[i]);
    if (obj?.kind === "spawn") return obj;
  }
  return null;
}

function previewSpawn() {
  const selected = selectedSpawn();
  if (selected) return selected;
  const room = localFocusRoom(doc, selectedIds, lastRoomId);
  if (!room) return null;
  const spawns = activeMap(doc).objects.filter((o) => o.kind === "spawn" && o.roomId === room.id);
  if (!spawns.length) return null;
  return spawns.find((s) => s.enabled) || spawns[0];
}

function previewRoom() {
  const spawn = selectedSpawn();
  if (spawn) return roomById(doc, spawn.roomId) || localFocusRoom(doc, selectedIds, lastRoomId);
  return localFocusRoom(doc, selectedIds, lastRoomId);
}

const previewView = new PreviewView(document.getElementById("preview-canvas"), {
  getDoc: () => doc,
  getRoom: () => previewRoom(),
  getSpawn: () => previewSpawn(),
  getEditSpawn: () => selectedSpawn(),
  getCutscene: () => cutPreviewState(),
  getRoomsOnlyMode: () => roomsOnlyDraw,
  getSprites: () => doc.sprites || null,
  getSpriteSel: () => (editorMode === "sprites" ? spriteView.selId : null),
  onRotate: (yaw) => {
    const spawn = selectedSpawn();
    if (!spawn) return;
    spawn.rot = clampEnemyRot(Math.round(yaw / (Math.PI / 4)));
    markDirty();
  },
  onMove: (x, z) => {
    const spawn = selectedSpawn();
    if (!spawn) return;
    spawn.x = Math.max(WORLD_MIN, Math.min(WORLD_MAX, Math.round(x - 1)));
    spawn.z = Math.max(WORLD_MIN, Math.min(WORLD_MAX, Math.round(z - 1)));
    markDirty();
  },
  onEditStart: beginUndo,
  onEditEnd: () => {
    endUndo();
    refreshAll();
  },
  onChange: () => {
    layoutView.draw();
    overheadView.draw();
    renderInspector();
  },
});

/** Line pick shared by the perspective view and the Front/Right panes. */
function selectEnemyLine(i, additive) {
  if (i < 0) selectedLines = [];
  else if (additive) {
    if (!selectedLines.includes(i)) selectedLines.push(i);
  } else selectedLines = [i];
  selectedVerts = [];
  markUi();
  refreshPanels();
}

const animView = new AnimView(document.getElementById("view-canvas"), {
  stage: document.getElementById("map-stage"),
  showCollision: () => collisionOn,
  getGhostItem: () => enemyGhostItemSegs(doc, doc.enemies[enemyIndex]),
  getEnemy: () => doc.enemies[enemyIndex],
  getFrame: () => {
    const e = doc.enemies[enemyIndex];
    const stick = stickClipFor(e, activeTimelineClip());
    if (stick) {
      const fi = (stick.start | 0) + frameLocal;
      if (e.frames?.[fi]) return fi;
    }
    if (e?.customSkeleton || !e?.clips?.length) return 0;
    return frameIndex;
  },
  getLocalFrame: () => {
    const clip = activeTimelineClip();
    if (!clip) return null;
    return Math.max(0, Math.min(frameLocal, (clip.len | 0) - 1));
  },
  getClipName: () => activeTimelineClip()?.name ?? null,
  hasStickFrame: () => {
    const e = doc.enemies[enemyIndex];
    if (stickClipFor(e, activeTimelineClip())) return true;
    return !!e?.customSkeleton && Array.isArray(e.frames?.[0]);
  },
  getSelectedVerts: () => selectedVerts,
  getSelectedLines: () => selectedLines,
  onSelectVert: (i, additive) => {
    if (i < 0) selectedVerts = [];
    else if (additive) {
      if (!selectedVerts.includes(i)) selectedVerts.push(i);
    } else selectedVerts = [i];
    selectedLines = [];
    markUi();
    refreshPanels();
  },
  onSelectVerts: (indices, additive) => {
    if (additive) {
      for (const i of indices) {
        if (!selectedVerts.includes(i)) selectedVerts.push(i);
      }
    } else selectedVerts = [...indices];
    selectedLines = [];
    markUi();
    refreshPanels();
  },
  onSelectLine: selectEnemyLine,
  extrudeVerts: extrudeStickVerts,
  onChange: () => {
    markDirty();
    refreshPanels();
  },
  onViewChanged: () => {
    markUi();
  },
  onZoomSync: () => syncStickScale(),
  onDrawn: () => {
    if (drawingOrtho) return;
    syncStickScale();
    stickLeft?.draw();
    stickFront?.draw();
  },
  onStageResize: () => {
    stickLeft?.resize();
    stickFront?.resize();
  },
  beginUndo,
  endUndo,
  getMeshOverlay: () => {
    if (!overlayOn) return null;
    const e = doc.enemies[enemyIndex];
    if (e && enemyHasSprites(e)) return refMeshOverlay(e);
    if (!e) return null;
    const mdl = sharewareModels[e.name];
    if (!mdl) return null;
    const timeline = getTimeline(e);
    const clip = timeline[clipIndex] || timeline[0];
    if (!clip) return null;
    const local = Math.max(0, Math.min(frameLocal, clip.len - 1));
    const frameName = clip.frameNames?.[local] || `${clip.name}${local}`;
    const mdlFi = clip.mdlFrames[local]?.index ?? 0;
    const verts = mdlEditorVerts(mdl, mdlFi, mdlScale);
    const rig = e.mdlRig || emptyMdlRig();
    return {
      verts,
      edges: mdl.edges,
      binding: pendingBind != null,
      bindJoint: -1,
      meshSel: pendingBind || [],
      jointVerts: rig.jointVerts,
      ghost: averageJointPositions(verts, rig.jointVerts),
      lines: e.lines,
      frameName,
    };
  },
  onSelectMeshVert: (i, additive) => {
    if (bindJoint >= 0) bindJointVerts([i], additive);
    else if (pendingBind) stageMeshBind([i], additive);
  },
  onSelectMeshVerts: (indices, additive) => {
    if (bindJoint >= 0) bindJointVerts(indices, additive);
    else if (pendingBind) stageMeshBind(indices, additive);
  },
});

// ---- Reference source: a pak .mdl or a project FBX (ref/fbx/), picked per enemy ----

/** FBX files under ref/fbx in the open project (refreshed on project open and after an import). */
let fbxPaths = [];

async function refreshFbxList() {
  try {
    fbxPaths = await listProjectFiles("ref/fbx", ".fbx");
  } catch (err) {
    console.warn(err);
    fbxPaths = [];
  }
  for (const k of [...meshCache.keys()]) if (k.startsWith("ref/fbx/")) meshCache.delete(k);
}

function meshPaths() {
  if (!pakLumps) return [];
  return [...pakLumps.keys()].filter((k) => k.endsWith(".mdl")).sort();
}

/**
 * Common shape of a reference: count of pickable points, edges between them, named anims, and
 * pose(anim, u, scale) -> { verts, name } with u in 0..1 across the anim (editor quarter units).
 */
function mdlSource(mdl) {
  return {
    kind: "mdl",
    count: mdl.numVerts,
    edges: mdl.edges,
    anims: mdl.clips.map((c) => ({ name: c.name, frames: c.frames.length })),
    pose(anim, u, scale) {
      const c = anim ? mdl.clips.find((x) => x.name === anim) : null;
      if (!c?.frames.length) return { verts: mdlEditorVerts(mdl, 0, scale), name: mdl.frames[0]?.name || "frame 0" };
      const fr = c.frames[Math.min(c.frames.length - 1, Math.floor(u * c.frames.length))];
      return { verts: mdlEditorVerts(mdl, fr.index, scale), name: fr.name };
    },
  };
}

/** FBX bones as the pickable points; lifted so the lowest bone of the rest pose is on the floor. */
function fbxSource(fbx) {
  const rest = fbx.sample(null, 0);
  const floor = rest.length ? Math.min(...rest.map((p) => p.y)) : 0;
  const lift = Number.isFinite(floor) ? -floor : 0;
  const edges = [];
  fbx.bones.forEach((b, i) => {
    if (b.parent >= 0) edges.push([b.parent, i]);
  });
  return {
    kind: "fbx",
    count: fbx.bones.length,
    edges,
    boneNames: fbx.bones.map((b) => b.name),
    anims: fbx.takes.map((t) => ({ name: t.name, frames: Math.max(1, Math.round((t.t1 - t.t0) * t.fps) + 1) })),
    pose(anim, u, scale) {
      const t = anim ? fbx.takes.find((x) => x.name === anim) : null;
      const time = t ? t.t0 + u * (t.t1 - t.t0) : 0;
      const verts = fbx.sample(t, time).map((p) => ({ x: p.x * scale, y: (p.y + lift) * scale, z: p.z * scale }));
      return { verts, name: t ? `${t.name} ${Math.round((time - t.t0) * t.fps)}` : "rest pose" };
    },
  };
}

function loadFbxRef(path) {
  meshCache.set(path, "loading");
  readProjectBytes(path)
    .then((buf) => {
      if (!buf) throw new Error("not found (is the NebulaSkip folder open?)");
      return parseFbx(buf);
    })
    .then((fbx) => {
      meshCache.set(path, fbxSource(fbx));
      refreshPanels();
      animView.draw();
    })
    .catch((err) => {
      meshCache.set(path, null);
      setStatus(`${path}: ${err.message || err}`, true);
      refreshPanels();
    });
}

/** The enemy's reference source, or null (none picked, not loaded yet, or failed). FBX loads async. */
function refSourceFor(e) {
  const path = e?.meshRef;
  if (!path) return null;
  if (meshCache.has(path)) {
    const src = meshCache.get(path);
    return src && src !== "loading" ? src : null;
  }
  if (path.toLowerCase().endsWith(".fbx")) {
    loadFbxRef(path);
    return null;
  }
  if (!pakLumps) return null;
  const buf = pakLumps.get(path);
  let src = null;
  if (buf) {
    try {
      src = mdlSource(parseMdl(buf));
    } catch (err) {
      console.warn(`Failed to parse ${path}:`, err);
    }
  }
  meshCache.set(path, src);
  return src;
}

function meshScaleFor(e) {
  return clampMdlScale(e?.meshScale ?? DEFAULT_MDL_SCALE);
}

/** Reference pose for stick frame fi: the clip's mesh anim spread over the clip, else the rest pose. */
function meshVertsForFrame(e, fi) {
  const src = refSourceFor(e);
  if (!src) return null;
  const stick = clipForFrame(e.clips, fi);
  const u = stick ? (fi - (stick.start | 0)) / Math.max(1, stick.len | 0) : 0;
  return { ...src.pose(stick?.meshAnim || null, u, meshScaleFor(e)), src };
}

function refMeshOverlay(e) {
  const hit = meshVertsForFrame(e, animView.opts.getFrame());
  if (!hit) return null;
  const rig = e.mdlRig || emptyMdlRig();
  return {
    verts: hit.verts,
    edges: hit.src.edges,
    binding: false,
    bindJoint,
    meshSel: bindJoint >= 0 ? rig.jointVerts[bindJoint] || [] : [],
    jointVerts: rig.jointVerts,
    ghost: averageJointPositions(hit.verts, rig.jointVerts),
    lines: e.lines,
    frameName: hit.name,
  };
}

/** Bind mode: the picked reference points (mesh verts or FBX bones) become joint bindJoint's set (Shift adds). */
function bindJointVerts(indices, additive) {
  const e = activeEnemy();
  const src = refSourceFor(e);
  if (bindJoint < 0 || !e || !src) return;
  const rig = ensureEnemyRig(e);
  pushUndo();
  const set = new Set(additive ? rig.jointVerts[bindJoint] || [] : []);
  for (const i of indices) {
    const n = i | 0;
    if (n >= 0 && n < src.count) set.add(n);
  }
  rig.jointVerts[bindJoint] = [...set].sort((a, b) => a - b);
  markDirty();
  persistMdlRigBackup();
  refreshPanels();
  animView.draw();
}

function setBindJoint(j) {
  bindJoint = j;
  if (j >= 0) setOverlayOn(true);
  updateAnimHint();
  refreshPanels();
  animView.draw();
}

/**
 * Snap: each bound stick vert moves to the centre of its reference points in the frame's
 * reference pose (grid-rounded). Unbound verts stay. `all` = every frame of the current clip.
 */
function snapFramesToMesh(e, all) {
  const fi0 = animView.opts.getFrame();
  const stick = clipForFrame(e.clips, fi0);
  const list = all && stick ? Array.from({ length: stick.len | 0 }, (_, k) => (stick.start | 0) + k) : [fi0];
  const joints = e.mdlRig?.jointVerts || [];
  if (!refSourceFor(e)) {
    setStatus("Pick a reference mesh or FBX first", true);
    return;
  }
  if (!joints.some((l) => l?.length)) {
    setStatus("Bind some joints to the reference first", true);
    return;
  }
  pushUndo();
  const snap = snapVertFor(e);
  let moved = 0;
  for (const fi of list) {
    const fr = e.frames[fi];
    const hit = meshVertsForFrame(e, fi);
    if (!fr || !hit) continue;
    averageJointPositions(hit.verts, joints).forEach((p, i) => {
      if (!p || !fr[i]) return;
      const x = snap(p.x);
      const y = snap(p.y);
      const z = snap(p.z);
      if (x === fr[i].x && y === fr[i].y && z === fr[i].z) return;
      fr[i].x = x;
      fr[i].y = y;
      fr[i].z = z;
      moved++;
    });
  }
  markDirty();
  refreshAll();
  setStatus(`Snapped ${moved} vert${moved === 1 ? "" : "s"} to the reference in ${list.length} frame${list.length === 1 ? "" : "s"}`);
}

/** Scale that makes the reference rest pose as tall as stand frame 1. null when either is missing. */
function fitRefScale(e, src) {
  const ref = standRefFrame(e);
  if (!ref || !src) return null;
  const standH = Math.max(...ref.map((v) => v.y));
  const ys = src.pose(null, 0, 1).verts.map((v) => v.y);
  const h = Math.max(...ys) - Math.min(0, Math.min(...ys));
  return standH > 0 && h > 0 ? clampMdlScale(standH / h) : null;
}

/** Changing the reference: bindings are point numbers of the old one, so offer to clear them. */
function setEnemyRef(e, path, src) {
  const had = (e.mdlRig?.jointVerts || []).some((l) => l?.length);
  if (had && (e.meshRef || "") !== (path || "") &&
      !confirm("Joint bindings are point numbers of the old reference. Clear them?")) {
    return false;
  }
  pushUndo();
  if (path) e.meshRef = path;
  else delete e.meshRef;
  if (had) ensureEnemyRig(e).jointVerts = e.mdlRig.jointVerts.map(() => []);
  const fit = src ? fitRefScale(e, src) : null;
  if (fit) e.meshScale = fit;
  bindJoint = -1;
  markDirty();
  persistMdlRigBackup();
  refreshAll();
  return true;
}

/** Import FBX: copy the picked file into ref/fbx/, make it this enemy's reference, fit its height. */
async function importFbxRef(e) {
  const input = document.createElement("input");
  input.type = "file";
  input.accept = ".fbx";
  const file = await new Promise((resolve) => {
    input.addEventListener("change", () => resolve(input.files?.[0] || null), { once: true });
    input.click();
  });
  if (!file) return;
  try {
    const buf = await file.arrayBuffer();
    const fbx = await parseFbx(buf);
    if (!fbx.bones.length) throw new Error("no bones in this FBX");
    const name = file.name.replace(/[^A-Za-z0-9._@-]+/g, "_");
    const path = `ref/fbx/${name}`;
    if (fbxPaths.includes(path) && !confirm(`${path} exists. Replace it?`)) return;
    if (!(await writeProjectBytes(path, buf))) throw new Error("open the NebulaSkip folder first");
    await refreshFbxList();
    const src = fbxSource(fbx);
    meshCache.set(path, src);
    if (setEnemyRef(e, path, src)) {
      setStatus(`Imported ${path}: ${fbx.bones.length} bones, ${fbx.takes.length} take${fbx.takes.length === 1 ? "" : "s"}`);
    }
  } catch (err) {
    setStatus(`FBX import: ${err.message || err}`, true);
  }
}

/** References panel: sprite set, mesh or FBX, its anim for the clip, joint binds, snap. */
function renderEnemyRefs(root, e) {
  const wrap = document.createElement("section");
  wrap.className = "doom-source";
  const h = document.createElement("h2");
  h.textContent = "References";
  wrap.appendChild(h);

  const spriteSel = document.createElement("select");
  spriteSel.title = "Doom sprite set drawn behind the ortho panes";
  const def = DOOM_SPRITE_PREFIX[e.name] || "";
  const prefixes = spritePrefixes(doomSprites);
  const optDef = document.createElement("option");
  optDef.value = "";
  optDef.textContent = def ? `Default (${def})` : "None";
  spriteSel.appendChild(optDef);
  for (const p of prefixes) {
    const o = document.createElement("option");
    o.value = p;
    o.textContent = p;
    spriteSel.appendChild(o);
  }
  if (e.spriteRef && !prefixes.includes(e.spriteRef)) {
    const o = document.createElement("option");
    o.value = e.spriteRef;
    o.textContent = `${e.spriteRef} (not in WAD)`;
    spriteSel.appendChild(o);
  }
  spriteSel.value = e.spriteRef || "";
  spriteSel.addEventListener("change", () => {
    pushUndo();
    if (spriteSel.value) e.spriteRef = spriteSel.value;
    else delete e.spriteRef;
    markDirty();
    refreshAll();
  });
  wrap.appendChild(field("Sprite", spriteSel));

  const meshSel = document.createElement("select");
  meshSel.title = "Quake mesh (from the shareware paks) or FBX skeleton (ref/fbx) drawn in the perspective view; joints bind to its points";
  const addOpt = (parent, value, text) => {
    const o = document.createElement("option");
    o.value = value;
    o.textContent = text;
    parent.appendChild(o);
  };
  addOpt(meshSel, "", "None");
  const paths = meshPaths();
  const groups = [
    ["FBX (ref/fbx)", fbxPaths, (p) => p.slice("ref/fbx/".length)],
    [pakLumps ? "Shareware paks" : "Shareware paks (not open)", paths, (p) => p.replace(/^progs\//, "")],
  ];
  for (const [label, list, short] of groups) {
    if (!list.length) continue;
    const g = document.createElement("optgroup");
    g.label = label;
    for (const p of list) addOpt(g, p, short(p));
    meshSel.appendChild(g);
  }
  if (e.meshRef && !paths.includes(e.meshRef) && !fbxPaths.includes(e.meshRef)) {
    addOpt(meshSel, e.meshRef, `${e.meshRef} (not found)`);
  }
  meshSel.value = e.meshRef || "";
  meshSel.addEventListener("change", () => {
    const path = meshSel.value;
    // An FBX not loaded yet has no source here; Fit sets its scale once it shows.
    const src = path ? refSourceFor({ meshRef: path }) : null;
    if (!setEnemyRef(e, path, src)) meshSel.value = e.meshRef || "";
  });
  wrap.appendChild(field("Reference", meshSel));

  const imp = document.createElement("button");
  imp.type = "button";
  imp.textContent = "Import FBX…";
  imp.title =
    "Copy an FBX (binary, with a skeleton and takes) into ref/fbx/ and use it as this enemy's reference. " +
    "Its bones are the points you bind to; its takes are the anims. The scale is fitted to stand frame 1.";
  imp.addEventListener("click", () => importFbxRef(e));

  const scale = document.createElement("input");
  scale.type = "number";
  scale.step = "any";
  scale.min = "0.001";
  scale.max = "50";
  scale.value = String(meshScaleFor(e));
  scale.title = "Reference units to stick quarter units (0.175 suits Quake meshes)";
  scale.addEventListener("change", () => {
    pushUndo();
    e.meshScale = clampMdlScale(scale.value);
    markDirty();
    refreshAll();
  });
  const src = refSourceFor(e);
  const fitBtn = document.createElement("button");
  fitBtn.type = "button";
  fitBtn.textContent = "Fit";
  fitBtn.title = "Scale the reference so its rest pose is as tall as stand frame 1";
  fitBtn.disabled = !src || !standRefFrame(e);
  fitBtn.addEventListener("click", () => {
    const fit = fitRefScale(e, src);
    if (!fit) return;
    pushUndo();
    e.meshScale = fit;
    markDirty();
    refreshAll();
  });
  const scaleRow = document.createElement("div");
  scaleRow.className = "btn-row";
  scaleRow.append(field("Scale", scale), fitBtn, imp);
  wrap.appendChild(scaleRow);

  if (e.meshRef && !src) {
    const note = document.createElement("p");
    note.className = "muted";
    note.textContent = meshCache.get(e.meshRef) === "loading"
      ? `Loading ${e.meshRef}…`
      : e.meshRef.toLowerCase().endsWith(".fbx")
        ? `${e.meshRef} could not be read`
        : "Open the shareware folder to load this mesh";
    wrap.appendChild(note);
  }

  const stick = clipForFrame(e.clips, animView.opts.getFrame());
  if (src && stick) {
    const animSel = document.createElement("select");
    animSel.title = `Reference animation spread over the ${stick.len} frames of "${stick.name}"`;
    addOpt(animSel, "", src.kind === "fbx" ? "None (rest pose)" : "None (mesh frame 0)");
    for (const a of src.anims) addOpt(animSel, a.name, `${a.name} · ${a.frames}`);
    animSel.value = stick.meshAnim && src.anims.some((a) => a.name === stick.meshAnim) ? stick.meshAnim : "";
    animSel.addEventListener("change", () => {
      pushUndo();
      if (animSel.value) stick.meshAnim = animSel.value;
      else delete stick.meshAnim;
      markDirty();
      refreshAll();
    });
    wrap.appendChild(field(`${src.kind === "fbx" ? "Take" : "Mesh anim"} (${stick.name})`, animSel));
  }

  if (src) {
    const rig = ensureEnemyRig(e);
    const what = src.kind === "fbx" ? "bones" : "mesh verts";
    const list = document.createElement("ul");
    list.className = "joint-list";
    const n = stickCount(e);
    for (let i = 0; i < n; i++) {
      const li = document.createElement("li");
      li.className = "joint-row" + (bindJoint === i ? " active" : "");
      const label = document.createElement("span");
      label.className = "joint-name";
      const bound = rig.jointVerts[i] || [];
      label.classList.toggle("unbound", !bound.length);
      const names = src.boneNames ? bound.map((k) => src.boneNames[k]).filter(Boolean) : [];
      label.textContent = !bound.length
        ? `Vertex ${i}`
        : names.length && names.length <= 2
          ? `Vertex ${i} · ${names.map((s) => s.replace(/^.*:/, "")).join(", ")}`
          : `Vertex ${i} · ${bound.length}`;
      if (names.length) label.title = names.join(", ");
      const btn = document.createElement("button");
      btn.type = "button";
      btn.textContent = bindJoint === i ? "Done" : "Bind";
      btn.title = `Pick ${what} in the perspective view (click or box, Shift adds). Esc or Done stops.`;
      if (bindJoint === i) btn.className = "active";
      btn.addEventListener("click", () => setBindJoint(bindJoint === i ? -1 : i));
      li.append(label, btn);
      list.appendChild(li);
    }
    wrap.appendChild(list);

    const row = document.createElement("div");
    row.className = "btn-row";
    const snapF = document.createElement("button");
    snapF.type = "button";
    snapF.textContent = "Snap frame";
    snapF.title = `Move each bound vertex in this frame to the centre of its ${what}, rounded to the grid. Unbound verts stay.`;
    snapF.addEventListener("click", () => snapFramesToMesh(e, false));
    const snapC = document.createElement("button");
    snapC.type = "button";
    snapC.textContent = "Snap clip";
    snapC.title = "Snap frame, for every frame of this clip (each against its own point in the reference anim).";
    snapC.addEventListener("click", () => snapFramesToMesh(e, true));
    row.append(snapF, snapC);
    wrap.appendChild(row);
  }
  root.appendChild(wrap);
}

function orthoSprite(rot) {
  const e = activeEnemy();
  if (!enemyHasSprites(e)) return null;
  const prefix = spritePrefixFor(e);
  const clip = clipForFrame(e.clips, frameIndex);
  const letter = clip?.sprites?.[frameIndex - clip.start];
  if (!prefix || !letter) return null;
  const hit = spriteHit(doomSprites, prefix, letter, rot);
  if (!hit) return null;
  // Side lumps are the left-side photo. Doom stores that view as the mirror.
  if (rot === 7) return { ...hit, flip: !hit.flip };
  return hit;
}

function refreshFromOrtho() {
  drawingOrtho = true;
  animView.draw();
  drawingOrtho = false;
  stickLeft.draw();
  stickFront.draw();
}

function syncVertXyz() {
  const row = document.querySelector("#right-editors .vert-xyz");
  if (!row) return;
  const e = activeEnemy();
  if (!e || selectedVerts.length !== 1) return;
  const v = e.frames[frameIndex]?.[selectedVerts[0]];
  if (!v) return;
  for (const axis of ["x", "y", "z"]) {
    const inp = row.querySelector(`input[data-axis="${axis}"]`);
    if (!inp || document.activeElement === inp) continue;
    const next = String(v[axis]);
    if (inp.value !== next) inp.value = next;
  }
}

/** Ortho pixels-per-unit matches the perspective view at the XZ origin. */
function syncStickScale() {
  const px = animView.pixelsAtOrigin();
  if (!(px > 0)) return;
  stickLeft?.setScale(px);
  stickFront?.setScale(px);
}

function makeStickOrtho(id, horiz, rot, mirror = null) {
  return new StickOrtho(document.getElementById(id), {
    horiz,
    mirror,
    getEnemy: () => activeEnemy(),
    getGhostItem: () => enemyGhostItemSegs(doc, activeEnemy()),
    getFrame: () => frameIndex,
    getSelected: () => selectedVerts,
    getSelectedLines: () => selectedLines,
    onSelectLine: selectEnemyLine,
    extrudeVerts: extrudeStickVerts,
    onSelect: (next) => {
      selectedVerts = next;
      selectedLines = [];
      markUi();
      refreshPanels();
    },
    beginUndo,
    endUndo,
    onPose: () => {
      markDirty();
      refreshFromOrtho();
      syncVertXyz();
    },
    onZoom: (factor) => animView.zoomBy(factor),
    getGroundPan: () => animView.groundPanY,
    setGroundPan: (y) => {
      animView.groundPanY = y;
      animView.draw();
    },
    showWire: () => stickWireOn,
    getSprite: () => {
      if (!refSpriteOn) return null;
      const s = orthoSprite(rot);
      return s && mirror?.() ? { ...s, flip: !s.flip } : s;
    },
    spriteScale: () => 0.35,
    vertLimit: () => vertLimitFor(activeEnemy()),
    clampVert: (n) => clampVertFor(activeEnemy())(n),
  });
}

const stickLeft = makeStickOrtho("stick-left-canvas", "z", 7, () => sideViewRight);
const stickFront = makeStickOrtho("stick-front-canvas", "x", 1);

const itemView = new ItemView(document.getElementById("view-canvas"), {
  stage: document.getElementById("map-stage"),
  ortho: {
    front: document.getElementById("item-front-canvas"),
    right: document.getElementById("item-right-canvas"),
    top: document.getElementById("item-top-canvas"),
  },
  getMesh: () => {
    if (!doc.items) doc.items = {};
    if (!doc.items[itemMeshKey]) doc.items[itemMeshKey] = { verts: [], lines: [] };
    return doc.items[itemMeshKey];
  },
  beginUndo,
  endUndo,
  getSpin: () => itemSpinPreview && itemMeta(doc, itemMeshKey).rotating,
  getGhost: itemGhostPlayer,
  onChange: () => {
    markDirty();
    renderInspector();
  },
  onSelect: () => renderInspector(),
  onStatus: (msg, isError) => setStatus(msg, isError),
  onViewChanged: () => markUi(),
});

const fontView = new FontView({
  left: document.getElementById("font-left"),
  panel: document.getElementById("font-panel"),
  getFont: () => doc.font,
  beginUndo,
  endUndo,
  markDirty: () => markDirty(),
  onChange: () => renderInspector(),
  onUiChange: () => markUi(),
  onStatus: (msg, isError) => setStatus(msg, isError),
});

const spriteView = new SpriteView({
  left: document.getElementById("sprites-left"),
  panel: document.getElementById("sprites-panel"),
  getSprites: () => doc.sprites,
  beginUndo,
  endUndo,
  markDirty: () => markDirty(),
  onChange: () => renderInspector(),
  onSelect: () => previewView.draw(),
  onStatus: (msg, isError) => setStatus(msg, isError),
});

/* ---------------- Cutscene tab ---------------- */

const cutView = new CutsceneView(document.getElementById("view-canvas"), {
  stage: document.getElementById("map-stage"),
  getDoc: () => doc,
  getCutscene: () => cutCurrent(),
  getRoom: () => cutRoom(),
  getBaked: () => cutBaked(),
  getTimeMs: () => cutTimeMs,
  beginUndo,
  endUndo,
  onChange: () => {
    markDirty();
    previewView.draw();
    renderInspector();
    renderCutsceneLeft();
  },
  onSelect: () => {
    renderInspector();
    renderCutsceneLeft();
  },
  onViewChanged: () => markUi(),
  onDelete: () => cutDeleteSelection(),
  onFocus: () => cutView.focus(cutRoom()),
});

function cutCurrent() {
  return activeMap(doc).cutscene || null;
}

function cutRoom() {
  const cut = cutCurrent();
  return cut?.roomId ? roomById(doc, cut.roomId) : null;
}

function cutBaked() {
  const cut = cutCurrent();
  if (!cut) return null;
  const key = JSON.stringify(cut);
  if (key !== cutBakeKey) {
    cutBakeKey = key;
    cutBakeVal = bakeCutscene(cut);
  }
  return cutBakeVal;
}

function cutDurMs() {
  const cut = cutCurrent();
  return cut ? Math.round(cut.duration * 1000) : 0;
}

function cutSelActor() {
  return cutCurrent()?.actors.find((a) => a.id === cutView.sel.actor) || null;
}

/** What the game camera sees at the timeline cursor, for the Preview panel. */
function cutPreviewState() {
  if (editorMode !== "cutscene") return null;
  const cut = cutCurrent();
  const baked = cutBaked();
  const out = { room: cutRoom(), cam: null, actors: [], starfield: !!cut?.starfield, starSky: !!cut?.starSky, starSeed: cut?.starSeed, hideRoom: !!cut?.hideRoom, yawByte: 0 };
  if (!cut || !baked) return out;
  for (const a of cut.actors) {
    const b = baked.actors.find((o) => o.id === a.id);
    if (!b) continue;
    const s = cutSampleAt(b, cutTimeMs);
    if (a.kind === "camera") {
      out.cam = { x: s.x, y: s.y, z: s.z, yaw: yawByteToRad(s.yaw), pitch: 0 };
      out.yawByte = s.yaw;
    }
    else out.actors.push({ obj: { x: s.x, y: s.y, z: s.z, scale: a.scale }, key: a.item, yaw: yawByteToRad(s.yaw) });
  }
  return out;
}

/** Mutate the cutscene with undo, then redraw everything. */
function cutApply(fn) {
  pushUndo();
  fn(ensureCutscene(activeMap(doc)));
  const cut = cutCurrent();
  if (cut) {
    for (const a of cut.actors) if (a.path.length) Object.assign(a, { x: a.path[0].x, y: a.path[0].y, z: a.path[0].z });
    cutTimeMs = Math.min(cutTimeMs, cutDurMs());
  }
  markDirty();
  refreshAll();
}

function cutSpawnPos(kind) {
  const room = cutRoom();
  if (!room) return { x: 128, y: kind === "camera" ? 4 : 64, z: 128 };
  return {
    x: Math.round(room.x + room.sx / 2),
    y: Math.round(room.y + (kind === "camera" ? Math.min(4, room.sy) : room.sy / 2)),
    z: Math.round(room.z + room.sz / 2),
  };
}

function cutAddActor(kind) {
  const cut = cutCurrent();
  if (cut && cut.actors.length >= CUT_ACTOR_MAX) return;
  if (kind === "camera" && cut?.actors.some((a) => a.kind === "camera")) return;
  const keys = placeableItemKeys();
  const item = keys.includes("sphere") ? "sphere" : keys[0];
  const actor = createCutActor(kind, { ...cutSpawnPos(kind), item });
  cutApply((c) => c.actors.push(actor));
  cutView.setSelection(actor.id, -1);
}

function cutDeleteSelection() {
  const cut = cutCurrent();
  const a = cutSelActor();
  if (!cut || !a) return;
  const pt = cutView.sel.point;
  if (pt >= 0 && a.path.length) {
    cutApply(() => {
      a.path.splice(pt, 1);
      if (a.path.length < 2) {
        if (a.path.length === 1) Object.assign(a, a.path[0]);
        a.path = [];
      }
    });
    cutView.setSelection(a.id, a.path.length ? Math.min(pt, a.path.length - 1) : -1);
    return;
  }
  cutApply((c) => {
    c.actors = c.actors.filter((o) => o.id !== a.id);
    for (const o of c.actors) if (o.target === a.id) o.target = null;
  });
  cutView.setSelection(null, -1);
}

/** Append a point (afterIndex < 0) or insert one after afterIndex. An empty path becomes start + one point. */
function cutAddPoint(a, afterIndex) {
  cutApply(() => {
    if (!a.path.length) {
      const start = { x: a.x, y: a.y, z: a.z };
      a.path = [start, { ...start, z: Math.min(255, start.z + 16) }];
      return;
    }
    if (a.path.length >= CUT_PATH_MAX) return;
    const i = afterIndex >= 0 ? afterIndex : a.path.length - 1;
    const p = a.path[i];
    const q = a.path[i + 1];
    const prev = a.path[i - 1];
    const base = q
      ? { x: (p.x + q.x) / 2, y: (p.y + q.y) / 2, z: (p.z + q.z) / 2 }
      : prev
        ? { x: 2 * p.x - prev.x, y: 2 * p.y - prev.y, z: 2 * p.z - prev.z }
        : { x: p.x, y: p.y, z: p.z + 16 };
    const clamp = (n) => Math.max(0, Math.min(255, Math.round(n)));
    a.path.splice(i + 1, 0, { x: clamp(base.x), y: clamp(base.y), z: clamp(base.z) });
  });
  const made = afterIndex >= 0 ? afterIndex + 1 : a.path.length - 1;
  cutView.setSelection(a.id, Math.max(0, Math.min(a.path.length - 1, made)));
}

/** Flyby voices at the timeline cursor. Sounds while playing, or briefly after a scrub. */
function cutAudioTick() {
  const cut = cutCurrent();
  const states = [];
  if (cut && cutSound) {
    const fly = bakeFlyby(cut);
    if (fly) {
      const smp = flybySampleAt(fly, cutTimeMs);
      states.push({ id: fly.id, kind: fly.dist === 0xa0 ? "tone" : "noise", gain: smp.vol / 15, pitch: smp.hz });
    }
  }
  cutAudio.update(states);
}

function cutSyncTimeUi() {
  if (cutPlaying) cutAudioTick();
  else if (cutSliderEl && cutSound) {
    cutAudioTick();
    clearTimeout(cutScrubTimer);
    cutScrubTimer = setTimeout(() => cutAudio.stop(), 150);
  }
  if (cutSliderEl) cutSliderEl.value = String(Math.round(cutTimeMs));
  if (cutReadoutEl) cutReadoutEl.textContent = `${(cutTimeMs / 1000).toFixed(2)} s`;
  cutFlyRedraw?.();
  cutView.draw();
  previewView.draw();
}

function stopCutPlay() {
  cutPlaying = false;
  clearTimeout(cutScrubTimer);
  cutAudio.stop();
  cancelAnimationFrame(cutRaf);
}

function cutPlayStep(now) {
  if (!cutPlaying) return;
  const dur = cutDurMs();
  cutTimeMs += now - cutLastTs;
  cutLastTs = now;
  if (cutTimeMs >= dur) {
    if (cutLoop && dur > 0) cutTimeMs %= dur;
    else {
      cutTimeMs = dur;
      cutPlaying = false;
    }
  }
  cutSyncTimeUi();
  if (cutPlaying) cutRaf = requestAnimationFrame(cutPlayStep);
  else renderCutsceneTransport();
}

function toggleCutPlay() {
  if (cutPlaying) {
    stopCutPlay();
    renderCutsceneTransport();
    return;
  }
  if (cutTimeMs >= cutDurMs()) cutTimeMs = 0;
  cutPlaying = true;
  cutLastTs = performance.now();
  cutRaf = requestAnimationFrame(cutPlayStep);
  renderCutsceneTransport();
}

function renderCutsceneTransport() {
  const root = document.getElementById("cut-transport");
  if (!root) return;
  root.replaceChildren();
  const dur = cutDurMs();
  const slider = document.createElement("input");
  slider.type = "range";
  slider.min = "0";
  slider.max = String(Math.max(1, dur));
  slider.step = "1";
  slider.value = String(Math.round(Math.min(cutTimeMs, dur)));
  slider.disabled = !dur;
  slider.addEventListener("input", () => {
    cutTimeMs = Number(slider.value);
    cutSyncTimeUi();
  });
  const out = document.createElement("span");
  out.className = "anim-frame-num";
  out.textContent = `${(cutTimeMs / 1000).toFixed(2)} s`;
  cutSliderEl = slider;
  cutReadoutEl = out;
  const play = document.createElement("button");
  play.type = "button";
  play.textContent = cutPlaying ? "Pause" : "Play";
  play.disabled = !dur;
  play.addEventListener("click", toggleCutPlay);
  const loop = document.createElement("button");
  loop.type = "button";
  loop.className = "toggle";
  loop.textContent = "Loop";
  loop.classList.toggle("active", cutLoop);
  loop.addEventListener("click", () => {
    cutLoop = !cutLoop;
    loop.classList.toggle("active", cutLoop);
  });
  const snd = document.createElement("button");
  snd.type = "button";
  snd.className = "toggle";
  snd.textContent = "Sound";
  snd.title = "Play item flyby sounds with the timeline";
  snd.classList.toggle("active", cutSound);
  snd.addEventListener("click", () => {
    cutSound = !cutSound;
    snd.classList.toggle("active", cutSound);
    if (!cutSound) cutAudio.stop();
  });
  const start = document.createElement("button");
  start.type = "button";
  start.textContent = "|<";
  start.title = "Jump to start";
  start.addEventListener("click", () => {
    cutTimeMs = 0;
    cutSyncTimeUi();
  });
  const row = document.createElement("div");
  row.className = "toolbar-actions anim-transport-btns";
  row.append(start, play, loop, snd, out);
  const wrap = document.createElement("div");
  wrap.className = "anim-transport";
  wrap.append(slider, row);
  root.appendChild(wrap);
}

function cutRoomLabel(r, i) {
  return r.name ? `${i + 1}. ${r.name}` : `Room ${i + 1}`;
}

function renderCutsceneLeft() {
  const root = document.getElementById("cut-left");
  if (!root) return;
  root.replaceChildren();
  const map = activeMap(doc);
  const cut = map.cutscene || null;

  const h = document.createElement("h2");
  h.textContent = "Cutscene";
  root.appendChild(h);

  const lvl = document.createElement("select");
  for (const name of LEVEL_NAMES) {
    const o = document.createElement("option");
    o.value = name;
    o.textContent = doc.maps[name]?.name ? `${name} ${doc.maps[name].name}` : name;
    lvl.appendChild(o);
  }
  lvl.value = doc.activeLevel;
  lvl.addEventListener("change", () => {
    stopCutPlay();
    cutTimeMs = 0;
    cutView.sel = { actor: null, point: -1 };
    switchLevel(lvl.value);
  });
  root.appendChild(field("Map", lvl));

  const rooms = roomsOf(doc);
  const roomSel = document.createElement("select");
  const none = document.createElement("option");
  none.value = "";
  none.textContent = "(no cutscene)";
  roomSel.appendChild(none);
  rooms.forEach((r, i) => {
    const o = document.createElement("option");
    o.value = r.id;
    o.textContent = cutRoomLabel(r, i);
    roomSel.appendChild(o);
  });
  roomSel.value = cut?.roomId && rooms.some((r) => r.id === cut.roomId) ? cut.roomId : "";
  roomSel.title = "The room set aside for the cutscene. Build it in the Maps tab; leave it unreachable.";
  roomSel.addEventListener("change", () => {
    cutApply((c) => {
      c.roomId = roomSel.value || null;
    });
    cutView.focus(cutRoom());
  });
  root.appendChild(field("Room", roomSel));

  const stars = toggleField("Starfield", !!cut?.starfield, () => cutApply((c) => (c.starfield = !c.starfield)));
  stars.title = "A scatter of stars behind the room, fixed in the sky so they pan with the camera yaw";
  root.appendChild(stars);

  if (cut?.starfield) {
    const sky = toggleField("Stars in upper half only", !!cut.starSky, () => cutApply((c) => (c.starSky = !c.starSky)));
    sky.title = "Draw the starfield only in the upper half of the screen, like a sky";
    root.appendChild(sky);

    const seedRow = document.createElement("div");
    seedRow.className = "btn-row";
    const seedIn = document.createElement("input");
    seedIn.type = "text";
    seedIn.maxLength = 6;
    seedIn.value = (cut.starSeed ?? CUT_STAR_SEED_DEFAULT).toString(16).toUpperCase().padStart(4, "0");
    seedIn.title = "Star scatter seed, 16-bit hex ($0001..$FFFF). Default ACE1.";
    seedIn.addEventListener("change", () => {
      const v = parseStarSeed(seedIn.value);
      if (v !== cut.starSeed) cutApply((c) => (c.starSeed = v));
      else seedIn.value = v.toString(16).toUpperCase().padStart(4, "0");
    });
    const roll = document.createElement("button");
    roll.type = "button";
    roll.textContent = "Roll";
    roll.title = "Pick a random seed";
    roll.addEventListener("click", () => cutApply((c) => (c.starSeed = clampStarSeed(1 + Math.floor(Math.random() * 65535)))));
    seedRow.append(seedIn, roll);
    root.appendChild(field("Star seed", seedRow));
  }

  const hide = toggleField("Hide room", !!cut?.hideRoom, () => cutApply((c) => (c.hideRoom = !c.hideRoom)));
  hide.title = "Skip the room box: the game does not transform or draw its vertices (the room still sets the colours)";
  root.appendChild(hide);

  root.appendChild(
    field(
      "Seconds",
      numInput(
        cut?.duration ?? 3,
        (v) => cutApply((c) => (c.duration = clampCutDuration(v))),
        CUT_DUR_MIN,
        CUT_DUR_MAX,
        0.125
      )
    )
  );

  const add = document.createElement("div");
  add.className = "btn-row";
  const hasCam = !!cut?.actors.some((a) => a.kind === "camera");
  const full = (cut?.actors.length ?? 0) >= CUT_ACTOR_MAX;
  const bItem = document.createElement("button");
  bItem.type = "button";
  bItem.textContent = "+ Item";
  bItem.disabled = full;
  bItem.addEventListener("click", () => cutAddActor("item"));
  const bCam = document.createElement("button");
  bCam.type = "button";
  bCam.textContent = "+ Camera";
  bCam.disabled = full || hasCam;
  bCam.addEventListener("click", () => cutAddActor("camera"));
  const bDel = document.createElement("button");
  bDel.type = "button";
  bDel.className = "danger";
  bDel.textContent = "Remove";
  bDel.disabled = !cutSelActor();
  bDel.addEventListener("click", () => {
    cutView.sel.point = -1;
    cutDeleteSelection();
  });
  add.append(bItem, bCam, bDel);
  root.appendChild(add);

  const h2 = document.createElement("h2");
  h2.textContent = "Actors";
  root.appendChild(h2);
  const ul = document.createElement("ul");
  ul.className = "object-list";
  for (const a of cut?.actors || []) {
    const li = document.createElement("li");
    const btn = document.createElement("button");
    btn.type = "button";
    btn.textContent = `${a.kind === "camera" ? "Camera" : itemLabel(a.item)}${cutActorMoves(a) ? "  (path)" : ""}`;
    if (a.id === cutView.sel.actor) btn.className = "active";
    btn.addEventListener("click", () => cutView.setSelection(a.id, -1));
    li.appendChild(btn);
    ul.appendChild(li);
  }
  root.appendChild(ul);

  const info = document.createElement("div");
  info.className = "cut-issues";
  if (cut) {
    const bytes = cutsceneBytes(cutBaked(), bakeFlyby(cut));
    const line = document.createElement("p");
    line.className = "muted";
    line.textContent = `Data ${bytes} B of about ${CUT_DATA_BUDGET} B`;
    info.appendChild(line);
    for (const msg of cutsceneIssues(doc, map)) {
      const p = document.createElement("p");
      p.className = "cut-issue";
      p.textContent = msg;
      info.appendChild(p);
    }
  }
  root.appendChild(info);
}

function cutSelectField(options, value, onPick, labelOf = (v) => v) {
  const sel = document.createElement("select");
  for (const v of options) {
    const o = document.createElement("option");
    o.value = String(v);
    o.textContent = labelOf(v);
    sel.appendChild(o);
  }
  sel.value = String(value);
  sel.addEventListener("change", () => onPick(sel.value));
  return sel;
}

function cutYawSlider(a) {
  return sliderField("Yaw", a.yaw, {
    min: 0,
    max: 255,
    step: 1,
    format: (v) => `${Math.round((v * 360) / 256)}°`,
    onInput: (v) => {
      a.yaw = v;
      cutView.draw();
      previewView.draw();
    },
    onChange: (v) => cutApply(() => (a.yaw = v)),
  });
}

/** Editable pitch / volume envelopes. Drag a point, click empty space to add one, double-click a point to remove it. */
function flybyGraph(a) {
  const fb = a.flyby;
  const W = 260;
  const H = 150;
  const PAD = 6;
  const canvas = document.createElement("canvas");
  canvas.className = "flyby-graph";
  canvas.width = W * 2;
  canvas.height = H * 2;
  canvas.style.width = `${W}px`;
  canvas.style.height = `${H}px`;
  const ctx = canvas.getContext("2d");
  let which = "vol";
  const colors = { vol: "#5fd0a0", pitch: "#e8b04a" };
  const px = (t) => PAD + t * (W - 2 * PAD);
  const py = (v) => H - PAD - v * (H - 2 * PAD);
  const readout = document.createElement("div");
  readout.className = "muted flyby-readout";
  const label = (key, pt) => (key === "vol" ? `vol ${Math.round(pt.v * 100)}%` : `${Math.round(flybyHz(pt.v))} Hz`);
  const draw = () => {
    ctx.setTransform(2, 0, 0, 2, 0, 0);
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = "rgba(128,128,128,0.12)";
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = "rgba(128,128,128,0.3)";
    ctx.lineWidth = 1;
    for (let i = 0; i <= 4; i++) {
      ctx.beginPath();
      ctx.moveTo(px(i / 4), PAD);
      ctx.lineTo(px(i / 4), H - PAD);
      ctx.moveTo(PAD, py(i / 4));
      ctx.lineTo(W - PAD, py(i / 4));
      ctx.stroke();
    }
    for (const key of ["vol", "pitch"]) {
      const pts = fb[key];
      const active = key === which;
      ctx.globalAlpha = active ? 1 : 0.35;
      ctx.strokeStyle = colors[key];
      ctx.lineWidth = active ? 2 : 1.5;
      ctx.beginPath();
      pts.forEach((p, i) => (i ? ctx.lineTo(px(p.t), py(p.v)) : ctx.moveTo(px(p.t), py(p.v))));
      ctx.stroke();
      if (active) {
        ctx.fillStyle = colors[key];
        for (const p of pts) {
          ctx.beginPath();
          ctx.arc(px(p.t), py(p.v), 4, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
    ctx.globalAlpha = 1;
    const dur = cutDurMs();
    if (dur > 0) {
      const x = px(Math.min(1, cutTimeMs / dur));
      ctx.strokeStyle = "#fff";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x, PAD);
      ctx.lineTo(x, H - PAD);
      ctx.stroke();
    }
  };
  cutFlyRedraw = draw;
  const pos = (e) => {
    const r = canvas.getBoundingClientRect();
    return {
      t: Math.min(1, Math.max(0, (((e.clientX - r.left) / r.width) * W - PAD) / (W - 2 * PAD))),
      v: Math.min(1, Math.max(0, 1 - (((e.clientY - r.top) / r.height) * H - PAD) / (H - 2 * PAD))),
    };
  };
  const hit = (e) => {
    const r = canvas.getBoundingClientRect();
    const mx = ((e.clientX - r.left) / r.width) * W;
    const my = ((e.clientY - r.top) / r.height) * H;
    return fb[which].findIndex((p) => Math.hypot(px(p.t) - mx, py(p.v) - my) <= 8);
  };
  let drag = -1;
  canvas.addEventListener("pointerdown", (e) => {
    let i = hit(e);
    if (i < 0 && fb[which].length < FLYBY_POINT_MAX) {
      pushUndo();
      const q = pos(e);
      const pts = fb[which];
      i = pts.findIndex((p) => p.t > q.t);
      if (i < 0) i = pts.length - 1;
      pts.splice(i, 0, q);
      markDirty();
    } else if (i >= 0) pushUndo();
    if (i < 0) return;
    drag = i;
    canvas.setPointerCapture(e.pointerId);
    draw();
  });
  canvas.addEventListener("pointermove", (e) => {
    if (drag < 0) {
      canvas.style.cursor = hit(e) >= 0 ? "grab" : "crosshair";
      return;
    }
    const pts = fb[which];
    const q = pos(e);
    const last = pts.length - 1;
    const lo = drag === 0 ? 0 : pts[drag - 1].t;
    const hi = drag === last ? 1 : pts[drag + 1].t;
    pts[drag].v = q.v;
    if (drag !== 0 && drag !== last) pts[drag].t = Math.min(hi, Math.max(lo, q.t));
    readout.textContent = `${label(which, pts[drag])}  @ ${((pts[drag].t * cutDurMs()) / 1000).toFixed(2)} s`;
    if (!cutPlaying) cutAudioTick();
    draw();
  });
  const end = () => {
    if (drag < 0) return;
    drag = -1;
    clearTimeout(cutScrubTimer);
    cutScrubTimer = setTimeout(() => cutAudio.stop(), 150);
    markDirty();
  };
  canvas.addEventListener("pointerup", end);
  canvas.addEventListener("pointercancel", end);
  canvas.addEventListener("dblclick", (e) => {
    const i = hit(e);
    const pts = fb[which];
    if (i <= 0 || i >= pts.length - 1) return;
    pushUndo();
    pts.splice(i, 1);
    markDirty();
    draw();
  });
  const tabs = document.createElement("div");
  tabs.className = "btn-row";
  for (const key of ["vol", "pitch"]) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "toggle";
    b.textContent = key === "vol" ? "Volume" : "Pitch";
    b.classList.toggle("active", key === which);
    b.addEventListener("click", () => {
      which = key;
      for (const o of tabs.children) o.classList.toggle("active", o === b);
      readout.textContent = "";
      draw();
    });
    tabs.appendChild(b);
  }
  const wrap = document.createElement("div");
  wrap.append(tabs, canvas, readout);
  draw();
  return wrap;
}

function renderFlybyControls(root, a) {
  const fb = a.flyby;
  cutFlyRedraw = null;
  const hf = document.createElement("h2");
  hf.textContent = "Flyby sound";
  root.appendChild(hf);
  root.appendChild(toggleField("Enabled", fb.on, () => cutApply(() => (fb.on = !fb.on))));
  if (!fb.on) return;
  root.appendChild(field("Sound", cutSelectField(CUT_FLYBY_KINDS, fb.kind, (v) => cutApply(() => (fb.kind = v)), (v) => (v === "tone" ? "buzz (square)" : "whoosh (noise)"))));
  root.appendChild(flybyGraph(a));
  const hint = document.createElement("p");
  hint.className = "muted";
  hint.textContent = `Time across; pitch is ${FLYBY_HZ_MIN}-${FLYBY_HZ_MAX} Hz (log). Drag points, click to add, double-click to remove.`;
  root.appendChild(hint);
  const test = document.createElement("button");
  test.type = "button";
  test.textContent = "Play from start";
  test.addEventListener("click", () => {
    stopCutPlay();
    cutSound = true;
    cutTimeMs = 0;
    toggleCutPlay();
    renderCutsceneTransport();
  });
  root.appendChild(test);
  const note = document.createElement("p");
  note.className = "muted";
  note.textContent = "Plays in the game on POKEY channel 4 (first flyby item only). This preview is an approximation of the POKEY voice.";
  root.appendChild(note);
}

function renderCutsceneInspector(root) {
  const h = document.createElement("h2");
  h.textContent = "Actor";
  root.appendChild(h);
  const cut = cutCurrent();
  const a = cutSelActor();
  if (!cut || !a) {
    const p = document.createElement("p");
    p.className = "muted";
    p.textContent = cut ? "Select an actor in the list or the view." : "Pick a cutscene room, then add a camera and items.";
    root.appendChild(p);
    return;
  }

  if (a.kind === "item") {
    root.appendChild(field("Item", cutSelectField(placeableItemKeys(), a.item, (v) => cutApply(() => (a.item = v)), itemLabel)));
    // Slider position 0..3 = 1x 2x 4x 8x, as for placed items.
    const scaleRow = sliderField("Scale", ITEM_SCALES.indexOf(clampItemScale(a.scale)), {
      min: 0,
      max: ITEM_SCALES.length - 1,
      step: 1,
      format: (i) => `${ITEM_SCALES[i]}x`,
      onInput: (i) => {
        a.scale = ITEM_SCALES[i];
        cutView.draw();
        previewView.draw();
      },
      onChange: (i) => cutApply(() => (a.scale = ITEM_SCALES[i])),
    });
    scaleRow.title = "Draw larger about the item origin";
    root.appendChild(scaleRow);
    root.appendChild(
      field(
        "Facing",
        cutSelectField(CUT_FACING_ITEM, a.facing, (v) => cutApply(() => (a.facing = v)), (v) => (v === "path" ? "along path" : "fixed"))
      )
    );
  } else {
    root.appendChild(
      field(
        "Facing",
        cutSelectField(
          CUT_FACING_CAMERA,
          a.facing,
          (v) => cutApply(() => (a.facing = v)),
          (v) => (v === "path" ? "along path" : v === "target" ? "face item" : "fixed")
        )
      )
    );
    if (a.facing === "target") {
      const items = cut.actors.filter((o) => o.kind === "item");
      const sel = document.createElement("select");
      const none = document.createElement("option");
      none.value = "";
      none.textContent = "(choose)";
      sel.appendChild(none);
      for (const o of items) {
        const op = document.createElement("option");
        op.value = o.id;
        op.textContent = itemLabel(o.item);
        sel.appendChild(op);
      }
      sel.value = items.some((o) => o.id === a.target) ? a.target : "";
      sel.addEventListener("change", () => cutApply(() => (a.target = sel.value || null)));
      root.appendChild(field("Look at", sel));
    }
  }
  if (a.facing === "fixed") root.appendChild(cutYawSlider(a));
  if (a.kind === "item") renderFlybyControls(root, a);

  if (a.path.length >= 2) {
    const easeLabel = { linear: "constant", out: "slow at end", in: "slow at start", inout: "slow at both ends" };
    root.appendChild(
      field(
        "Speed",
        cutSelectField(CUT_EASES, a.ease, (v) => cutApply(() => (a.ease = v)), (v) => easeLabel[v])
      )
    );
  }

  const pt = cutView.sel.point;
  const moves = a.path.length > 0;
  const hp = document.createElement("h2");
  hp.textContent = moves ? `Path (${a.path.length} points)` : "Path";
  root.appendChild(hp);
  const axes = (target) =>
    ["x", "y", "z"].map((k) => ({
      axis: k,
      value: target[k],
      min: 0,
      max: 255,
      step: 1,
      onChange: (v) => cutApply(() => (target[k] = Math.max(0, Math.min(255, Math.round(v))))),
    }));
  if (!moves) {
    const p = document.createElement("p");
    p.className = "muted";
    p.textContent = "Stationary.";
    root.appendChild(p);
    root.appendChild(vec3Field("x y z", axes(a)));
  } else {
    const list = document.createElement("ul");
    list.className = "object-list";
    a.path.forEach((p, i) => {
      const li = document.createElement("li");
      const btn = document.createElement("button");
      btn.type = "button";
      btn.textContent = `${i + 1}.  ${p.x}, ${p.y}, ${p.z}`;
      if (i === pt) btn.className = "active";
      btn.addEventListener("click", () => cutView.setSelection(a.id, i));
      li.appendChild(btn);
      list.appendChild(li);
    });
    root.appendChild(list);
    const p = a.path[pt];
    if (p) root.appendChild(vec3Field(`point ${pt + 1}`, axes(p)));
  }
  const row = document.createElement("div");
  row.className = "btn-row";
  const bAdd = document.createElement("button");
  bAdd.type = "button";
  bAdd.textContent = moves ? "Add point" : "Make path";
  bAdd.disabled = a.path.length >= CUT_PATH_MAX;
  bAdd.addEventListener("click", () => cutAddPoint(a, -1));
  row.appendChild(bAdd);
  if (moves) {
    const bIns = document.createElement("button");
    bIns.type = "button";
    bIns.textContent = "Insert after";
    bIns.disabled = pt < 0 || pt >= a.path.length - 1 || a.path.length >= CUT_PATH_MAX;
    bIns.addEventListener("click", () => cutAddPoint(a, pt));
    const bDel = document.createElement("button");
    bDel.type = "button";
    bDel.textContent = "Delete point";
    bDel.disabled = pt < 0;
    bDel.addEventListener("click", () => cutDeleteSelection());
    const bClr = document.createElement("button");
    bClr.type = "button";
    bClr.textContent = "Clear path";
    bClr.addEventListener("click", () => {
      cutApply(() => {
        a.path = [];
      });
      cutView.setSelection(a.id, -1);
    });
    row.append(bIns, bDel, bClr);
  }
  root.appendChild(row);
}

function setStatus(msg, isError = false) {
  statusEl.textContent = msg || "";
  statusEl.classList.toggle("error", isError);
}

function updateDirtyIndicator() {
  const star = dirty ? "*" : "";
  if (titleEl) titleEl.textContent = `Nebula Skip${star}`;
  document.title = dirty ? "Nebula Skip *" : "Nebula Skip Editor";
}

function markDirty() {
  if (!dirty) {
    dirty = true;
    updateDirtyIndicator();
  }
  scheduleAutosave();
}

function markClean() {
  dirty = false;
  updateDirtyIndicator();
  clearAutosaveTimer();
}

function mdlRigBackupRaw() {
  try {
    const raw = JSON.parse(localStorage.getItem(MDL_RIG_BACKUP_KEY) || "null");
    return raw && typeof raw === "object" ? raw : null;
  } catch {
    return null;
  }
}

function persistMdlRigBackup() {
  const out = { ...(mdlRigBackupRaw() || {}) };
  for (const e of doc.enemies || []) {
    const jv = e.mdlRig?.jointVerts;
    if (!Array.isArray(jv) || !jv.some((list) => list.length)) {
      delete out[e.name];
      continue;
    }
    out[e.name] = jv.map((list) => [...list]);
  }
  try {
    if (!Object.keys(out).length) localStorage.removeItem(MDL_RIG_BACKUP_KEY);
    else localStorage.setItem(MDL_RIG_BACKUP_KEY, JSON.stringify(out));
  } catch {
    /* private mode / quota */
  }
}

/** Fill empty in-memory rigs from localStorage (survives refresh without doc reload). */
function restoreMdlRigBackup() {
  const raw = mdlRigBackupRaw();
  if (!raw) return false;
  let changed = false;
  for (const e of doc.enemies || []) {
    const jv = e.mdlRig?.jointVerts;
    if (Array.isArray(jv) && jv.some((list) => list.length)) continue;
    const saved = raw[e.name];
    if (!Array.isArray(saved)) continue;
    e.mdlRig = normalizeMdlRig({ jointVerts: saved }, saved.length);
    changed = true;
  }
  return changed;
}

function clearAutosaveTimer() {
  if (autosaveTimer) {
    clearTimeout(autosaveTimer);
    autosaveTimer = null;
  }
}

function isEditingField(el = document.activeElement) {
  return (
    el instanceof HTMLInputElement ||
    el instanceof HTMLTextAreaElement ||
    el instanceof HTMLSelectElement ||
    !!el?.isContentEditable
  );
}

function scheduleAutosave() {
  clearAutosaveTimer();
  if (!dirty || isEditingField()) return;
  autosaveTimer = setTimeout(() => {
    autosaveTimer = null;
    void runAutosave();
  }, AUTOSAVE_MS);
}

async function runAutosave() {
  if (!dirty || saving || !hasDocFileHandle()) return;
  if (isEditingField()) {
    scheduleAutosave();
    return;
  }
  await saveNow("Autosaved");
}

document.addEventListener("focusin", (e) => {
  if (isEditingField(e.target)) clearAutosaveTimer();
});
document.addEventListener("focusout", () => {
  requestAnimationFrame(() => {
    if (dirty && !isEditingField()) scheduleAutosave();
  });
});

function markUi() {
  if (applyingEditor || !editorSettingsReady) return;
  schedulePersistEditor();
}

/** Per-map layout cameras (MAPA …). */
let layoutCamerasByLevel = {};

function snapshotLayoutCamera() {
  const cam = layoutView.camera;
  return {
    x: cam.x,
    y: cam.y,
    z: cam.z,
    yaw: cam.yaw,
    pitch: cam.pitch,
    speed: cam.speed,
  };
}

function applyLayoutCamera(cam) {
  const c = layoutView.camera;
  c.x = cam.x;
  c.y = cam.y;
  c.z = cam.z;
  c.yaw = cam.yaw;
  c.pitch = cam.pitch;
  c.speed = cam.speed;
}

function defaultLayoutCamera() {
  return parseEditorState(null).layoutCamera;
}

function mergeLayoutCamerasFromEditor(ed) {
  layoutCamerasByLevel = { ...(ed.layoutCameras || {}) };
  const level =
    ed.activeLevel && LEVEL_NAMES.includes(ed.activeLevel) ? ed.activeLevel : doc.activeLevel;
  if (ed.layoutCamera && !layoutCamerasByLevel[level]) {
    layoutCamerasByLevel[level] = { ...ed.layoutCamera };
  }
}

function restoreLayoutCameraForLevel(level) {
  applyLayoutCamera(layoutCamerasByLevel[level] || defaultLayoutCamera());
}

function collectEditorState() {
  layoutCamerasByLevel[doc.activeLevel] = snapshotLayoutCamera();
  const cam = layoutCamerasByLevel[doc.activeLevel];
  const orb = animView.orbit;
  const iorb = itemView.orbit;
  const enemy = doc.enemies[enemyIndex];
  return parseEditorState({
    mode: editorMode,
    localDraw,
    neighbourDraw,
    roomsOnlyDraw,
    selectedIds: [...selectedIds],
    enemy: enemy?.name || "Human",
    frameIndex,
    clipIndex,
    frameLocal,
    selectedVerts: [...selectedVerts],
    layoutCamera: { ...cam },
    layoutCameras: { ...layoutCamerasByLevel },
    animOrbit: { yaw: orb.yaw, pitch: orb.pitch, dist: orb.dist },
    mdlScale,
    overlayOn,
    orthoMode: overheadView.mode,
    collapsedRooms: [...collapsedRooms],
    activeLevel: doc.activeLevel,
    item: itemMeshKey,
    itemOrbit: {
      yaw: iorb.yaw,
      pitch: iorb.pitch,
      dist: iorb.dist,
      target: { x: iorb.target.x, y: iorb.target.y, z: iorb.target.z },
    },
    fontSlots: fontView.getState().slots,
    fontActive: fontView.getState().active,
    spriteSel: spriteView.getState().sel,
  });
}

function persistEditorSettings() {
  if (!editorSettingsReady) return;
  if (editorSaveRaf) {
    cancelAnimationFrame(editorSaveRaf);
    editorSaveRaf = 0;
  }
  saveEditorSettings(docFileName(), collectEditorState());
}

function schedulePersistEditor() {
  if (!editorSettingsReady || applyingEditor) return;
  if (editorSaveRaf) return;
  editorSaveRaf = requestAnimationFrame(() => {
    editorSaveRaf = 0;
    persistEditorSettings();
  });
}

function applyEditorState(ed) {
  ed = parseEditorState(ed);
  applyingEditor = true;
  try {
    mergeLayoutCamerasFromEditor(ed);
    if (ed.activeLevel && LEVEL_NAMES.includes(ed.activeLevel)) doc.activeLevel = ed.activeLevel;
    restoreLayoutCameraForLevel(doc.activeLevel);
    const orb = animView.orbit;
    orb.yaw = ed.animOrbit.yaw;
    orb.pitch = ed.animOrbit.pitch;
    orb.dist = ed.animOrbit.dist;
    syncStickScale();
    const ei = doc.enemies.findIndex((e) => e.name === ed.enemy);
    enemyIndex = ei >= 0 ? ei : 0;
    frameIndex = ed.frameIndex;
    clampFrameIndex(activeEnemy());
    syncClipFromFrameIndex(activeEnemy());
    const have = new Set(activeMap(doc).objects.map((o) => o.id));
    selectedIds = ed.selectedIds.filter((id) => have.has(id));
    rememberSelectedRoom();
    selectedVerts = [...ed.selectedVerts];
    setMdlScale(ed.mdlScale);
    setOverlayOn(ed.overlayOn);
    setOrthoMode(ed.orthoMode);
    collapsedRooms.clear();
    for (const id of ed.collapsedRooms) collapsedRooms.add(id);
    itemMeshKey = allMeshKeys().includes(ed.item) ? ed.item : "boost pack";
    const iorb = itemView.orbit;
    iorb.yaw = ed.itemOrbit.yaw;
    iorb.pitch = ed.itemOrbit.pitch;
    iorb.dist = ed.itemOrbit.dist;
    iorb.target.x = ed.itemOrbit.target.x;
    iorb.target.y = ed.itemOrbit.target.y;
    iorb.target.z = ed.itemOrbit.target.z;
    fontView.setState({ slots: ed.fontSlots, active: ed.fontActive });
    spriteView.setState({ sel: ed.spriteSel });
    setNeighbourDraw(ed.neighbourDraw, false);
    setRoomsOnlyDraw(ed.roomsOnlyDraw, false);
    setDrawMode(ed.localDraw);
    setMode(ed.mode);
  } finally {
    applyingEditor = false;
  }
}

async function saveNow(okMsg = "Saved") {
  if (saving) return;
  if (!hasDocFileHandle()) {
    showFileAccessGate(await getStoredProjectDir());
    setStatus("Open the NebulaSkip folder to save editor/nebula.json", true);
    return;
  }
  saving = true;
  try {
    persistEditorSettings();
    const payload = gameDocument(doc);
    const how = await saveDocJSON(payload);
    if (!how) {
      setStatus("Save cancelled", true);
      return;
    }
    await writeEnemyFiles(enemyFileRecords(doc));
    const mapRecords = mapFileRecords(doc);
    await writeMapFiles(mapRecords);
    if (!fontFileBlocked) await writeFontFile(fontToJson(doc.font));
    if (!spritesFileBlocked) await writeSpritesFile(spritesToJson(doc.sprites));
    markClean();
    persistMdlRigBackup();
    if (mapRecords.namesFilled) refreshAll();
    else if (mapRecords.tagsFilled) renderInspector();
    setStatus(`${okMsg} ${docFileName()}`);
  } catch (err) {
    setStatus(String(err.message || err), true);
    scheduleAutosave();
  } finally {
    saving = false;
  }
}

function snapshot() {
  return JSON.stringify({
    version: doc.version,
    activeLevel: doc.activeLevel,
    maps: doc.maps,
    enemies: doc.enemies,
    items: doc.items,
    customItems: doc.customItems,
    itemMeta: doc.itemMeta,
    font: doc.font,
    sprites: doc.sprites,
  });
}

function beginUndo() {
  if (undoGesture) return;
  undoStack.push(snapshot());
  if (undoStack.length > UNDO_LIMIT) undoStack.shift();
  redoStack.length = 0;
  undoGesture = true;
  updateUndoButtons();
}

function endUndo() {
  undoGesture = false;
}

function pushUndo() {
  beginUndo();
  endUndo();
}

function restore(json) {
  doc = normalizeDocument(JSON.parse(json));
  if (!allMeshKeys().includes(itemMeshKey)) itemMeshKey = "boost pack";
  deriveAllEnemyFrames();
  const have = new Set(activeMap(doc).objects.map((o) => o.id));
  selectedIds = selectedIds.filter((id) => have.has(id));
  selectedVerts = selectedVerts.filter((i) => i >= 0 && i < stickCount(activeEnemy()));
  selectedLines = selectedLines.filter((i) => i >= 0 && i < (activeEnemy()?.lines.length || 0));
  if (enemyIndex >= doc.enemies.length) enemyIndex = 0;
  clampFrameIndex(activeEnemy());
  syncClipFromFrameIndex(activeEnemy());
  markDirty();
  buildPalette();
  refreshAll();
}

function clearUndoHistory() {
  undoStack.length = 0;
  redoStack.length = 0;
  undoGesture = false;
  updateUndoButtons();
}

function undo() {
  if (!undoStack.length) return;
  endUndo();
  redoStack.push(snapshot());
  restore(undoStack.pop());
  updateUndoButtons();
}

function redo() {
  if (!redoStack.length) return;
  undoStack.push(snapshot());
  restore(redoStack.pop());
  updateUndoButtons();
}

function updateUndoButtons() {
  btnUndo.disabled = undoStack.length === 0;
  btnRedo.disabled = redoStack.length === 0;
}

function activeEnemy() {
  return doc.enemies[enemyIndex];
}

function stickClipFor(e, clip) {
  if (!clip || !e?.clips?.length || !e.frames?.length) return null;
  const stick = e.clips.find((c) => c.name === clip.name);
  if (!stick) return null;
  const start = stick.start | 0;
  const len = stick.len | 0;
  if (start < 0 || len < 1 || start + len > e.frames.length) return null;
  if (!e.frames[start]?.length) return null;
  return stick;
}

function attackCueLabel(cue) {
  return ENEMY_CUE_LABELS[cue];
}

function renderClipSoundFields(root, e, clip) {
  const stick = stickClipFor(e, clip);
  if (!stick) return;
  const sel = document.createElement("select");
  const none = document.createElement("option");
  none.value = "";
  none.textContent = "(none)";
  sel.appendChild(none);
  for (const cue of ENEMY_ATTACK_CUES) {
    const o = document.createElement("option");
    o.value = cue;
    o.textContent = attackCueLabel(cue);
    sel.appendChild(o);
  }
  sel.value = ENEMY_ATTACK_CUES.includes(stick.sound) ? stick.sound : "";
  sel.addEventListener("change", () => {
    pushUndo();
    const next = withClipSound({ name: stick.name, start: stick.start, len: stick.len }, {
      sound: sel.value,
      soundFrame: stick.soundFrame,
    });
    stick.sound = next.sound;
    stick.soundFrame = next.soundFrame;
    if (!next.sound) {
      delete stick.sound;
      delete stick.soundFrame;
    }
    markDirty();
    refreshAll();
  });
  root.appendChild(field("Attack cue", sel));
  const fr = document.createElement("input");
  fr.type = "number";
  fr.min = "0";
  fr.max = String(Math.max(0, stick.len - 1));
  fr.step = "1";
  fr.value = String(stick.sound ? stick.soundFrame | 0 : 0);
  fr.disabled = !stick.sound;
  fr.addEventListener("change", () => {
    if (!stick.sound) return;
    pushUndo();
    const next = withClipSound(stick, { sound: stick.sound, soundFrame: fr.value });
    stick.soundFrame = next.soundFrame;
    fr.value = String(stick.soundFrame);
    markDirty();
    refreshAll();
  });
  root.appendChild(field("Sound frame", fr));
  if (!clipIsAttackRole(e.name, stick.name)) return;
  const atk = document.createElement("input");
  atk.type = "number";
  atk.min = "0";
  atk.max = String(Math.max(0, stick.len - 1));
  atk.step = "1";
  atk.value = String(attackFrameOrDefault(stick.attackFrame, stick.len));
  atk.addEventListener("change", () => {
    pushUndo();
    const next = attackFrameOrDefault(atk.value, stick.len);
    stick.attackFrame = next;
    atk.value = String(next);
    markDirty();
    refreshAll();
  });
  root.appendChild(field("Attack frame", atk));
}

function addStandVariant(e) {
  pushUndo();
  const clip = addStandVariantClip(e);
  if (!clip) {
    setStatus("Can't add a stand animation (limit reached or no stand clip)", true);
    return;
  }
  clipIndex = e.clips.indexOf(clip);
  frameLocal = 0;
  applyFrameLocal();
  markDirty();
  markUi();
  refreshAll();
  setStatus(`Added stand animation "${clip.name}". Name it below, then add frames.`);
}

/** Name field for the selected clip when it is a stand variant. */
function renderStandVarName(root, e, clip) {
  const stick = stickClipFor(e, clip);
  if (!stick?.standVar) return;
  const inp = document.createElement("input");
  inp.type = "text";
  inp.maxLength = STAND_VAR_NAME_MAX;
  inp.value = stick.name;
  inp.addEventListener("change", () => {
    const before = stick.name;
    const name = clampStandVarName(inp.value);
    if (name === before) {
      inp.value = before;
      return;
    }
    const bad = standVarNameProblem(e, name, stick);
    if (bad) {
      inp.value = before;
      setStatus(bad, true);
      return;
    }
    pushUndo();
    renameStandVariant(doc, e, stick, name);
    markDirty();
    refreshAll();
    setStatus(`Renamed "${before}" to "${stick.name}"`);
  });
  root.appendChild(field("Stand animation name", inp));
}

function clipIsExported(e, name) {
  if (!Array.isArray(e?.exportClips)) return true;
  return e.exportClips.includes(name);
}

function setClipExported(e, name, on) {
  const all = (e.clips || []).map((c) => c.name);
  const have = new Set(Array.isArray(e.exportClips) ? e.exportClips : all);
  if (on) have.add(name);
  else have.delete(name);
  e.exportClips = all.filter((n) => have.has(n));
}

function exportClipNames(e, mdl) {
  const mdlNames = new Set((mdl?.clips || []).map((c) => c.name));
  if (Array.isArray(e?.exportClips)) {
    return e.exportClips.filter((n) => !mdlNames.size || mdlNames.has(n));
  }
  if (e?.clips?.length) {
    return e.clips.map((c) => c.name).filter((n) => !mdlNames.size || mdlNames.has(n));
  }
  return filterMdlClips(mdl?.clips).map((c) => c.name);
}

function formatPackedPoseMem(packed) {
  const { bytes, nLogical, nStored } = packed;
  const size =
    bytes >= 1024
      ? `${bytes / 1024 < 10 ? (bytes / 1024).toFixed(1) : Math.round(bytes / 1024)} KB`
      : `${bytes} bytes`;
  const over =
    bytes > ENEMY_POSE_MAX ? ` OVER ${bytes - ENEMY_POSE_MAX}` : "";
  return `≈ ${size} in-game (${nStored} stored / ${nLogical} logical)${over}`;
}

function getTimeline(e) {
  if (enemyHasSprites(e) && e?.clips?.length) {
    return e.clips.map((c) => ({
      name: c.name,
      len: c.len,
      start: c.start,
      frameNames: [],
      mdlFrames: [],
      hasStick: true,
      sprites: c.sprites,
    }));
  }
  const mdl = sharewareModels[e?.name];
  if (mdl?.clips?.length) {
    const byName = new Map((e.clips || []).map((c) => [c.name, c]));
    return mdl.clips.map((c) => {
      const stick = byName.get(c.name);
      return {
        name: c.name,
        len: c.frames.length,
        start: stick ? stick.start : 0,
        frameNames: c.frames.map((fr) => fr.name),
        mdlFrames: c.frames,
        hasStick: !!stick,
      };
    });
  }
  if (e?.clips?.length) {
    return e.clips.map((c) => ({
      name: c.name,
      len: c.len,
      start: c.start,
      frameNames: [],
      mdlFrames: [],
      hasStick: true,
    }));
  }
  return [];
}

function clampFrameIndex(e) {
  if (!e?.frames?.length) {
    frameIndex = 0;
    return;
  }
  if (e.clips?.length) {
    frameIndex = Math.max(0, Math.min(frameIndex, e.frames.length - 1));
  }
}

function syncClipFromFrameIndex(e) {
  const timeline = getTimeline(e);
  if (!timeline.length) {
    clipIndex = 0;
    frameLocal = 0;
    return;
  }
  const mdl = sharewareModels[e?.name];
  if (e?.clips?.length) {
    const stick = clipForFrame(e.clips, frameIndex);
    if (stick) {
      const idx = timeline.findIndex((c) => c.name === stick.name);
      if (idx >= 0) {
        clipIndex = idx;
        frameLocal = frameIndex - stick.start;
        return;
      }
      if (!mdl) {
        clipIndex = Math.max(0, e.clips.indexOf(stick));
        frameLocal = frameIndex - stick.start;
        return;
      }
    }
  }
  if (clipIndex >= timeline.length) clipIndex = 0;
  const clip = timeline[clipIndex];
  frameLocal = Math.max(0, Math.min(frameLocal, clip.len - 1));
}

function frameLabel(e, fi) {
  if (!e?.clips?.length) return "rest";
  const clip = clipForFrame(e.clips, fi);
  if (!clip) return `frame ${fi}`;
  return `${clip.name} ${fi - clip.start}`;
}

function activeTimelineClip() {
  const timeline = getTimeline(activeEnemy());
  if (!timeline.length) return null;
  if (clipIndex >= timeline.length) clipIndex = 0;
  return timeline[clipIndex];
}

function setMode(mode) {
  if (mode === "sounds") mode = "layout";
  editorMode = mode;
  document.getElementById("btn-mode-layout").classList.toggle("active", mode === "layout");
  document.getElementById("btn-mode-anim").classList.toggle("active", mode === "anim");
  document.getElementById("btn-mode-items")?.classList.toggle("active", mode === "items");
  document.getElementById("btn-mode-build")?.classList.toggle("active", mode === "build");
  document.getElementById("btn-mode-font")?.classList.toggle("active", mode === "font");
  document.getElementById("btn-mode-sprites")?.classList.toggle("active", mode === "sprites");
  document.getElementById("btn-mode-cutscene")?.classList.toggle("active", mode === "cutscene");
  document.querySelector(".layout")?.classList.toggle("layout-build", mode === "build");
  const leftAside = document.querySelector(".left");
  if (leftAside) leftAside.hidden = mode === "build";
  const rightAside = document.querySelector(".right");
  if (rightAside) rightAside.hidden = mode === "build";
  const buildPanel = document.getElementById("build-panel");
  if (buildPanel) buildPanel.hidden = mode !== "build";
  const centerHeading = document.querySelector(".center-heading");
  if (centerHeading) centerHeading.hidden = mode === "build";
  const mapStage = document.getElementById("map-stage");
  if (mapStage) mapStage.hidden = mode === "build" || mode === "font" || mode === "sprites";
  const fontPanel = document.getElementById("font-panel");
  if (fontPanel) fontPanel.hidden = mode !== "font";
  const spritesPanel = document.getElementById("sprites-panel");
  if (spritesPanel) spritesPanel.hidden = mode !== "sprites";
  const stick = mode === "anim";
  mapStage?.classList.toggle("stick-stage", stick);
  for (const id of ["stick-left", "stick-front"]) {
    const el = document.getElementById(id);
    if (el) el.hidden = !stick;
  }
  stickLeft.enabled = stick;
  stickFront.enabled = stick;
  // Items tab: 2x2 Front | Right / Top | Perspective (the perspective canvas is #view-canvas).
  mapStage?.classList.toggle("item-stage", mode === "items");
  for (const id of ["item-front", "item-right", "item-top"]) {
    const el = document.getElementById(id);
    if (el) el.hidden = mode !== "items";
  }
  const hintEl = document.getElementById("hint");
  if (hintEl) hintEl.hidden = mode === "build";
  const fontLeft = document.getElementById("font-left");
  if (fontLeft) fontLeft.hidden = mode !== "font";
  const spritesLeft = document.getElementById("sprites-left");
  if (spritesLeft) spritesLeft.hidden = mode !== "sprites";
  const cutLeft = document.getElementById("cut-left");
  if (cutLeft) cutLeft.hidden = mode !== "cutscene";
  const cutTransport = document.getElementById("cut-transport");
  if (cutTransport) cutTransport.hidden = mode !== "cutscene";
  document.getElementById("layout-left").hidden = mode !== "layout";
  document.querySelector(".left")?.classList.toggle("left-map", mode === "layout");
  document.getElementById("anim-left").hidden = mode !== "anim";
  const itemsLeft = document.getElementById("items-left");
  if (itemsLeft) itemsLeft.hidden = mode !== "items";
  document.getElementById("draw-mode-group").classList.toggle("inactive", mode !== "layout");
  for (const id of ["btn-draw-all", "btn-draw-local", "btn-draw-neighbours", "btn-draw-rooms-only"]) {
    const btn = document.getElementById(id);
    if (btn) btn.disabled = mode !== "layout";
  }
  document.getElementById("overhead-panel").hidden = mode !== "layout";
  document.getElementById("preview-panel").hidden = mode !== "layout" && mode !== "cutscene" && mode !== "sprites";
  if (mode !== "layout") clearPaletteDrag();
  updateCenterChrome();
  document.getElementById("hint").textContent =
    mode === "layout"
      ? "Drag palette to place · LMB box/click-select · Ctrl+LMB box-select points · Shift add · WASD/wheel fly · Q/E up · RMB look · Alt+LMB / Alt+MMB orbit · MMB pan · Alt+RMB zoom · F focus · G drop · Ctrl+D dup · gizmo moves selection · Del"
      : mode === "items"
          ? "LMB box-select verts · click vert/line to select · Shift add · gizmo moves · V add vert · L add line · Ctrl+C/V copy/paste · Del · F focus · MMB pan · Wheel / Alt+RMB zoom · Perspective: Alt+LMB / RMB orbit · Front/Right/Top: Alt+LMB / RMB pan · pan and zoom are shared by all views"
          : mode === "build"
              ? "Open the repo once · Reload after a build"
              : mode === "cutscene"
                ? "Click an actor or path point to select · gizmo moves it · Alt+LMB / RMB orbit · MMB pan · Wheel / Alt+RMB zoom · F frame room · Del removes the selected point or actor · scrub or Play the timeline; the Preview panel shows the camera"
              : mode === "sprites"
                ? "LMB paint · RMB erase · arrows shift · H/V flip · I invert · Del clear · Ctrl+arrows move the sprite in game (Shift = 4) · Ctrl+C/V copy/paste · sliders resize and keep the pixels centred · the viewport preview shows the sprite in place"
              : mode === "font"
                ? "LMB paint · RMB erase · drag a glyph into a grid · arrows shift · H/V flip · I invert · Del clear · 1-4 pick grid · Ctrl+C/V copy/paste glyph"
                : animHintText();
  fontView.enabled = mode === "font";
  spriteView.enabled = mode === "sprites";
  layoutView.enabled = mode === "layout";
  animView.enabled = mode === "anim";
  itemView.enabled = mode === "items";
  cutView.enabled = mode === "cutscene";
  if (mode !== "cutscene") stopCutPlay();
  if (mode === "cutscene") {
    renderCutsceneTransport();
    requestAnimationFrame(() => cutView.resize());
  }
  if (mode === "layout") layoutView.resize();
  else if (mode === "anim") {
    requestAnimationFrame(() => {
      animView.resize();
      stickLeft.resize();
      stickFront.resize();
    });
  } else if (mode === "items") itemView.resize();
  if (mode === "build") showBuildView();
  if (mode !== "anim") stopAnimPlay();
  refreshAll();
  markUi();
}

function setOrthoMode(mode) {
  overheadView.setMode(mode);
  document.getElementById("btn-ortho-top").classList.toggle("active", mode === "top");
  document.getElementById("btn-ortho-left").classList.toggle("active", mode === "left");
  document.getElementById("btn-ortho-forward").classList.toggle("active", mode === "forward");
  const hint = document.getElementById("ortho-hint");
  if (hint) hint.textContent = overheadView.hint();
  markUi();
}

function syncDrawButtons() {
  document.getElementById("btn-draw-all").classList.toggle("active", !localDraw);
  document.getElementById("btn-draw-local").classList.toggle("active", localDraw);
  document.getElementById("btn-draw-neighbours")?.classList.toggle("active", neighbourDraw);
  document.getElementById("btn-draw-rooms-only")?.classList.toggle("active", roomsOnlyDraw);
}

function drawModeStatus() {
  let msg;
  if (!localDraw) msg = "All rooms";
  else if (!localFocusRoom(doc, selectedIds, lastRoomId)) msg = "Local: no room selected";
  else msg = neighbourDraw ? "Local + neighbours" : "Local draw";
  if (roomsOnlyDraw) msg += " (rooms only)";
  return msg;
}

function setDrawMode(local) {
  localDraw = local;
  syncDrawButtons();
  const msg = drawModeStatus();
  setStatus(msg, local && msg.startsWith("Local: no"));
  refreshAll();
  markUi();
}

function setNeighbourDraw(on, redraw = true) {
  neighbourDraw = !!on;
  syncDrawButtons();
  if (redraw) {
    const msg = drawModeStatus();
    if (localDraw) setStatus(msg, msg.startsWith("Local: no"));
    refreshAll();
    markUi();
  }
}

function setRoomsOnlyDraw(on, redraw = true) {
  roomsOnlyDraw = !!on;
  syncDrawButtons();
  if (redraw) {
    const msg = drawModeStatus();
    setStatus(msg, msg.startsWith("Local: no"));
    refreshAll();
    markUi();
  }
}

function canvasClientToScreen(e) {
  const canvas = document.getElementById("view-canvas");
  const rect = canvas.getBoundingClientRect();
  const over =
    e.clientX >= rect.left &&
    e.clientX <= rect.right &&
    e.clientY >= rect.top &&
    e.clientY <= rect.bottom;
  return {
    over,
    mx: ((e.clientX - rect.left) / rect.width) * layoutView.cssW,
    my: ((e.clientY - rect.top) / rect.height) * layoutView.cssH,
  };
}

/** Owner room for palette drop: ray-hit room, miss → selected/last. */
function placeOwner(kind, hitRoom) {
  if (kind === "room") return null;
  return hitRoom || placementRoom();
}

function previewObjectAtScreen(place, mx, my) {
  const kind = place.kind;
  const p = layoutView.placeAtScreen(mx, my, kind);
  const owner = placeOwner(kind, p.room);
  const extra = {};
  if (place.enemy) extra.enemy = place.enemy;
  if (place.pickup) extra.pickup = place.pickup;
  if (place.doorType) extra.doorType = place.doorType;
  if (owner) extra.roomId = owner.id;
  if (kind === "spawn") {
    extra.enabled = !activeMap(doc).objects.some((o) => o.kind === "spawn");
  }
  const obj = createObject(kind, p.x, p.y, p.z, extra);
  if (kind === "doorway" && p.face) {
    snapDoorToFace(obj, p.face, p.hitY);
  } else if (kind === "switch" && p.face) {
    snapSwitchToFace(obj, p.face, p.hitY);
  } else if (owner && kind !== "room" && p.floorSnap !== false) {
    obj.y = roomFloorY(owner, obj.x + obj.sx / 2, obj.z + obj.sz / 2);
  }
  clampObject(obj);
  return obj;
}

function clearPaletteDrag() {
  document.body.classList.remove("palette-dragging");
  layoutView.clearPlacePreview();
  pendingPlace = null;
  if (editorMode === "layout") layoutView.draw();
}

function updatePaletteDrag(e) {
  if (!pendingPlace || pendingPlace.pointerId !== e.pointerId || editorMode !== "layout") return;
  const { over, mx, my } = canvasClientToScreen(e);
  if (over) layoutView.setPlacePreview(previewObjectAtScreen(pendingPlace, mx, my), true);
  else layoutView.setPlacePreview(null, false);
  layoutView.draw();
}

function buildPalette() {
  const root = document.getElementById("item-palette");
  root.innerHTML = "";
  for (const kind of PALETTE_ORDER) {
    root.appendChild(paletteButton(KINDS[kind].label, KINDS[kind].color, { kind }));
  }
  const thingsSep = document.createElement("div");
  thingsSep.className = "palette-sep";
  thingsSep.textContent = "Things";
  root.appendChild(thingsSep);
  const things = document.createElement("div");
  things.className = "palette-things";
  for (const t of placeableItemKeys()) {
    things.appendChild(paletteButton(itemLabel(t), KINDS.pickup.color, { kind: "pickup", pickup: t }));
  }
  root.appendChild(things);
  const doorsSep = document.createElement("div");
  doorsSep.className = "palette-sep";
  doorsSep.textContent = "Doors";
  root.appendChild(doorsSep);
  const doors = document.createElement("div");
  doors.className = "palette-things";
  for (const t of doorTypes()) {
    doors.appendChild(paletteButton(itemLabel(t), KINDS.doorway.color, { kind: "doorway", doorType: t }));
  }
  root.appendChild(doors);
  const sep = document.createElement("div");
  sep.className = "palette-sep";
  sep.textContent = "Enemies";
  root.appendChild(sep);
  const enemies = document.createElement("div");
  enemies.className = "palette-enemies";
  for (const t of enemyTypesByHp(doc.enemies)) {
    if (!DOOM_SPRITE_PREFIX[t.name]) continue;
    enemies.appendChild(paletteButton(t.name, KINDS.enemy.color, { kind: "enemy", enemy: t.name }));
  }
  root.appendChild(enemies);
  bindPaletteIconResize(root);
  paintEnemyPaletteIcons();
}

/** Front-3/4 of editor +Z, a little above — rest pose, not the layout walk cycle. */
const ENEMY_ICON_YAW = Math.PI - 0.45;
const ENEMY_ICON_PITCH = -0.3;

let paletteIconRo = null;

function bindPaletteIconResize(root) {
  paletteIconRo?.disconnect();
  paletteIconRo = new ResizeObserver(() => paintEnemyPaletteIcons());
  paletteIconRo.observe(root);
}

function paintEnemyPaletteIcons() {
  for (const canvas of document.querySelectorAll(".palette-enemy-icon")) {
    paintEnemyIcon(canvas, findEnemyTemplate(doc, canvas.dataset.enemy));
  }
}

function paintEnemyIcon(canvas, template) {
  const cssW = canvas.clientWidth >= 8 ? canvas.clientWidth : 96;
  const cssH = canvas.clientHeight >= 8 ? canvas.clientHeight : 36;
  const dpr = window.devicePixelRatio || 1;
  const w = Math.max(1, Math.round(cssW * dpr));
  const h = Math.max(1, Math.round(cssH * dpr));
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }
  const ctx = canvas.getContext("2d");
  ctx.clearRect(0, 0, w, h);
  const frame = enemyPreviewFrame(template);
  const lines = template?.lines;
  if (!frame?.length || !lines?.length) return;

  let minX = Infinity;
  let minY = Infinity;
  let minZ = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  let maxZ = -Infinity;
  for (const v of frame) {
    if (v.x < minX) minX = v.x;
    if (v.y < minY) minY = v.y;
    if (v.z < minZ) minZ = v.z;
    if (v.x > maxX) maxX = v.x;
    if (v.y > maxY) maxY = v.y;
    if (v.z > maxZ) maxZ = v.z;
  }
  const cx = (minX + maxX) / 2;
  const cy = (minY + maxY) / 2;
  const cz = (minZ + maxZ) / 2;
  const radius = Math.max(1, Math.hypot(maxX - minX, maxY - minY, maxZ - minZ) * 0.5);
  const { forward } = lookVectors(ENEMY_ICON_YAW, ENEMY_ICON_PITCH);
  const dist = radius * 3.2;
  const cam = {
    x: cx - forward.x * dist,
    y: cy - forward.y * dist,
    z: cz - forward.z * dist,
    yaw: ENEMY_ICON_YAW,
    pitch: ENEMY_ICON_PITCH,
  };
  const focal = Math.min(w, h) * 0.9;
  const segs = [];
  for (const [i, j] of lines) {
    const a = frame[i];
    const b = frame[j];
    if (!a || !b) continue;
    const seg = projectLine(a, b, cam, w, h, focal);
    if (seg) segs.push(seg);
  }
  if (!segs.length) return;

  let sx0 = Infinity;
  let sy0 = Infinity;
  let sx1 = -Infinity;
  let sy1 = -Infinity;
  for (const s of segs) {
    sx0 = Math.min(sx0, s.ax, s.bx);
    sy0 = Math.min(sy0, s.ay, s.by);
    sx1 = Math.max(sx1, s.ax, s.bx);
    sy1 = Math.max(sy1, s.ay, s.by);
  }
  const bw = Math.max(1, sx1 - sx0);
  const bh = Math.max(1, sy1 - sy0);
  const pad = Math.max(2 * dpr, Math.round(Math.min(w, h) * 0.08));
  const scale = Math.min((w - pad * 2) / bw, (h - pad * 2) / bh);
  const ox = (w - bw * scale) / 2 - sx0 * scale;
  const oy = (h - bh * scale) / 2 - sy0 * scale;

  ctx.strokeStyle = KINDS.enemy.color;
  ctx.lineWidth = Math.max(1, dpr);
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  ctx.beginPath();
  for (const s of segs) {
    ctx.moveTo(s.ax * scale + ox, s.ay * scale + oy);
    ctx.lineTo(s.bx * scale + ox, s.by * scale + oy);
  }
  ctx.stroke();
}

function paletteButton(label, color, payload) {
  const el = document.createElement("button");
  el.type = "button";
  el.className = "palette-item";
  el.style.borderColor = color;
  if (payload.enemy) {
    el.classList.add("palette-enemy");
    const icon = document.createElement("canvas");
    icon.className = "palette-enemy-icon";
    icon.dataset.enemy = payload.enemy;
    icon.setAttribute("aria-hidden", "true");
    const name = document.createElement("span");
    name.className = "palette-enemy-name";
    name.textContent = label;
    el.append(icon, name);
  } else if (payload.pickup || payload.doorType) {
    el.classList.add("palette-thing");
    const icon = document.createElement("img");
    icon.className = "palette-thing-icon";
    icon.alt = "";
    icon.draggable = false;
    icon.src = thingIconUrl(payload.pickup ?? payload.doorType);
    const name = document.createElement("span");
    name.className = "palette-thing-name";
    name.textContent = label;
    el.append(icon, name);
  } else if (KIND_ICON[payload.kind]) {
    const icon = document.createElement("img");
    icon.className = "palette-thing-icon";
    icon.alt = "";
    icon.draggable = false;
    icon.src = `thingicons/${KIND_ICON[payload.kind]}.png`;
    const name = document.createElement("span");
    name.className = "palette-thing-name";
    name.textContent = label;
    el.append(icon, name);
  } else {
    el.textContent = label;
  }
  el.title = payload.pickup || payload.doorType ? label : "Drag onto the map to place";
  el.addEventListener("pointerdown", (e) => {
    if (e.button !== 0) return;
    e.preventDefault();
    pendingPlace = { ...payload, pointerId: e.pointerId };
    el.setPointerCapture(e.pointerId);
    document.body.classList.add("palette-dragging");
    setStatus(`Drop ${label} on the map…`);
  });
  el.addEventListener("pointermove", (e) => {
    updatePaletteDrag(e);
  });
  el.addEventListener("pointerup", (e) => {
    if (!pendingPlace || pendingPlace.pointerId !== e.pointerId) return;
    finishPaletteDrop(e);
  });
  el.addEventListener("pointercancel", (e) => {
    if (pendingPlace?.pointerId === e.pointerId) clearPaletteDrag();
  });
  return el;
}

function finishPaletteDrop(e) {
  const place = pendingPlace;
  document.body.classList.remove("palette-dragging");
  layoutView.clearPlacePreview();
  pendingPlace = null;
  if (!place || editorMode !== "layout") return;
  const { over, mx, my } = canvasClientToScreen(e);
  if (!over) {
    layoutView.draw();
    setStatus("Place cancelled", true);
    return;
  }
  const kind = place.kind;
  const p = layoutView.placeAtScreen(mx, my, kind);
  const owner = placeOwner(kind, p.room);
  if (kind === "room" && roomsOf(doc).length >= ROOM_MAX) {
    layoutView.draw();
    setStatus(`Max ${ROOM_MAX} rooms`, true);
    return;
  }
  if (kind === "enemy" && activeMap(doc).objects.filter((o) => o.kind === "enemy").length >= ENEMY_MAX) {
    layoutView.draw();
    setStatus(`Max ${ENEMY_MAX} enemies`, true);
    return;
  }
  if (kind === "enemy" && !canAddEnemyType(activeMap(doc), place.enemy, owner?.id)) {
    layoutView.draw();
    setStatus(`Max ${ROOM_MAX_TYPES} enemy types per room`, true);
    return;
  }
  pushUndo();
  const obj = previewObjectAtScreen(place, mx, my);
  activeMap(doc).objects.push(obj);
  if (kind === "doorway") {
    assignDoorRooms(doc, obj, owner, false);
    clampObject(obj);
  }
  if (kind === "room") lastRoomId = obj.id;
  selectedIds = [obj.id];
  rememberSelectedRoom();
  markDirty();
  refreshAll();
  setStatus(place.enemy ? `Placed ${place.enemy}` : `Placed ${KINDS[kind].label}`);
}

function selectedObject() {
  if (selectedIds.length !== 1) return null;
  return activeMap(doc).objects.find((o) => o.id === selectedIds[0]) || null;
}

function selectedLayoutObjects() {
  const map = activeMap(doc);
  return selectedIds.map((id) => map.objects.find((o) => o.id === id)).filter(Boolean);
}

function unanimous(objs, get) {
  if (!objs.length) return undefined;
  const v0 = get(objs[0]);
  for (let i = 1; i < objs.length; i++) {
    if (get(objs[i]) !== v0) return undefined;
  }
  return v0;
}

function rememberSelectedRoom() {
  for (let i = selectedIds.length - 1; i >= 0; i--) {
    const obj = activeMap(doc).objects.find((o) => o.id === selectedIds[i]);
    if (!obj) continue;
    if (obj.kind === "room") {
      lastRoomId = obj.id;
      break;
    }
    if (obj.roomId) {
      lastRoomId = obj.roomId;
      break;
    }
  }
  if (localDraw && !applyingEditor) {
    const msg = drawModeStatus();
    setStatus(msg, msg.startsWith("Local: no"));
  }
}

function placementRoom() {
  const obj = selectedObject();
  if (obj?.kind === "room") return obj;
  if (obj?.roomId) {
    const r = roomById(doc, obj.roomId);
    if (r) return r;
  }
  return roomById(doc, lastRoomId);
}

function deleteSelected() {
  if (editorMode === "layout") {
    if (!selectedIds.length) return;
    pushUndo();
    const drop = new Set(selectedIds);
    for (const o of activeMap(doc).objects) {
      if (o.kind === "room") continue;
      if (o.roomId && drop.has(o.roomId)) o.roomId = null;
      if (o.otherRoomId && drop.has(o.otherRoomId)) o.otherRoomId = null;
    }
    activeMap(doc).objects = activeMap(doc).objects.filter((o) => !drop.has(o.id));
    ensureSpawnExclusive(activeMap(doc).objects);
    selectedIds = [];
    markDirty();
    refreshAll();
    return;
  }
}

function duplicateSelected() {
  if (!selectedIds.length || editorMode !== "layout") return;
  pushUndo();
  const created = [];
  let skipped = 0;
  let skipReason = "";
  for (const id of selectedIds) {
    const obj = activeMap(doc).objects.find((o) => o.id === id);
    if (!obj) continue;
    if (obj.kind === "room" && roomsOf(doc).length >= ROOM_MAX) {
      skipped++;
      skipReason = `Max ${ROOM_MAX} rooms`;
      continue;
    }
    if (obj.kind === "enemy" && activeMap(doc).objects.filter((o) => o.kind === "enemy").length >= ENEMY_MAX) {
      skipped++;
      skipReason = `Max ${ENEMY_MAX} enemies`;
      continue;
    }
    if (obj.kind === "enemy" && !canAddEnemyType(activeMap(doc), obj.enemy, obj.roomId)) {
      skipped++;
      skipReason = `Max ${ROOM_MAX_TYPES} enemy types per room`;
      continue;
    }
    const copy = clampObject({
      ...obj,
      id: uid(),
      x: obj.x + 2,
      z: obj.z + 2,
    });
    if (copy.kind === "spawn") copy.enabled = false;
    activeMap(doc).objects.push(copy);
    created.push(copy.id);
  }
  if (!created.length) {
    endUndo();
    undoStack.pop();
    updateUndoButtons();
    setStatus(skipped ? skipReason : "Nothing to duplicate", true);
    return;
  }
  selectedIds = created;
  markDirty();
  refreshAll();
  setStatus(skipped ? `Duplicated ${created.length} (${skipped} skipped)` : `Duplicated ${created.length}`);
}

function dropSelectedToFloor() {
  if (!selectedIds.length || editorMode !== "layout") return;
  pushUndo();
  let n = 0;
  for (const id of selectedIds) {
    const obj = activeMap(doc).objects.find((o) => o.id === id);
    if (!obj || obj.kind === "room" || obj.kind === "doorway") continue;
    const room = roomUnderObject(doc, obj);
    obj.y = room ? roomFloorY(room, obj.x + obj.sx / 2, obj.z + obj.sz / 2) : 0;
    clampObject(obj);
    n++;
  }
  if (!n) {
    endUndo();
    undoStack.pop();
    updateUndoButtons();
    setStatus("Nothing to drop", true);
    return;
  }
  markDirty();
  refreshAll();
  setStatus(`Dropped ${n} to floor`);
}

function switchLevel(name) {
  if (!LEVEL_NAMES.includes(name) || name === doc.activeLevel) return;
  layoutCamerasByLevel[doc.activeLevel] = snapshotLayoutCamera();
  doc.activeLevel = name;
  restoreLayoutCameraForLevel(name);
  selectedIds = [];
  lastRoomId = null;
  collapsedRooms.clear();
  markUi();
  refreshAll();
  setStatus(name);
}

function addLevelAndSwitch() {
  if (LEVEL_NAMES.length >= MAX_LEVELS) return;
  pushUndo();
  const name = addLevel(doc);
  if (!name) return;
  markDirty();
  switchLevel(name);
  setStatus(`Added ${name}`);
}

/** Status-bar warning when the open map goes over the per-map prop max (once per new set). */
let warnedMapProps = "";
function warnMapProps(level, name, stats) {
  const key = stats.overProps ? `${level}:${stats.props.join("|")}` : "";
  if (key && key !== warnedMapProps) {
    // After the caller's own "placed / pasted" message.
    queueMicrotask(() => setStatus(mapPropWarning(level, name, stats.props), true));
  }
  warnedMapProps = key;
}

function updateCenterChrome() {
  const titleEl = document.getElementById("center-title");
  const statsEl = document.getElementById("map-stats");
  if (editorMode === "layout") {
    const map = activeMap(doc);
    titleEl.textContent = map.name
      ? `Map ${doc.activeLevel} — ${map.name}`
      : `Map ${doc.activeLevel}`;
    if (statsEl) {
      const stats = mapStats(doc);
      statsEl.hidden = false;
      statsEl.replaceChildren();
      formatMapStats(stats).forEach((part, i) => {
        if (i) statsEl.append(" · ");
        if (part.over) {
          const span = document.createElement("span");
          span.className = "over";
          span.textContent = part.text;
          statsEl.append(span);
        } else {
          statsEl.append(part.text);
        }
      });
      statsEl.title = formatMapLoadTitle(stats);
      statsEl.classList.toggle("error", !!stats.overBudget);
      warnMapProps(doc.activeLevel, map.name || doc.activeLevel, stats);
    }
    return;
  }
  titleEl.textContent =
    editorMode === "items"
        ? itemMeshKey
        : editorMode === "build"
          ? "Build"
          : editorMode === "sprites"
            ? `Sprite — ${spriteDef(spriteView.selId)?.name ?? ""}`
          : editorMode === "font"
            ? "Font"
            : editorMode === "cutscene"
              ? `Cutscene — ${doc.activeLevel}`
              : "Enemy";
  if (statsEl) {
    statsEl.hidden = true;
    statsEl.textContent = "";
    statsEl.title = "";
    statsEl.classList.remove("error");
  }
}

function renderLevelList() {
  const root = document.getElementById("level-list");
  if (!root) return;
  root.classList.add("level-list");
  root.innerHTML = "";
  const title = document.createElement("h2");
  title.textContent = "Levels";
  root.appendChild(title);
  const ul = document.createElement("ul");
  const terms = layoutSearchTerms(layoutSearch);
  for (const name of LEVEL_NAMES) {
    const li = document.createElement("li");
    const btn = document.createElement("button");
    btn.type = "button";
    const map = doc.maps[name];
    const display = clampName(map?.name);
    btn.textContent = name;
    btn.title = display ? `${name} — ${display}` : name;
    if (name === doc.activeLevel) btn.classList.add("active");
    if (mapMatchesLayoutSearch(map, terms)) btn.classList.add("search-hit");
    btn.addEventListener("click", () => switchLevel(name));
    li.appendChild(btn);
    ul.appendChild(li);
  }
  if (LEVEL_NAMES.length < MAX_LEVELS) {
    const li = document.createElement("li");
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "level-add";
    btn.textContent = "+";
    btn.title = "Add a map";
    btn.addEventListener("click", addLevelAndSwitch);
    li.appendChild(btn);
    ul.appendChild(li);
  }
  root.appendChild(ul);
}

function selectObjectIds(ids, additive) {
  const added = [];
  if (additive) {
    for (const id of ids) {
      const i = selectedIds.indexOf(id);
      if (i >= 0) selectedIds.splice(i, 1);
      else {
        selectedIds.push(id);
        added.push(id);
      }
    }
  } else {
    selectedIds = [...ids];
    added.push(...ids);
  }
  rememberSelectedRoom();
  connectUnlinkedDoors(added);
  markDirty();
  refreshPanels();
}

/** Recompute room links of the given doors from touching geometry (never moves them). */
function connectUnlinkedDoors(ids) {
  const map = activeMap(doc);
  const stale = [];
  for (const id of ids) {
    const obj = map.objects.find((o) => o.id === id);
    if (obj?.kind !== "doorway") continue;
    if (relinkDoor(doc, { ...obj })) stale.push(obj);
  }
  if (!stale.length) return false;
  pushUndo();
  for (const door of stale) relinkDoor(doc, door);
  markDirty();
  setStatus(stale.length === 1 ? "Relinked doorway" : `Relinked ${stale.length} doorways`);
  return true;
}

function makeObjectListButton(obj, terms, outside) {
  const btn = document.createElement("button");
  btn.type = "button";
  btn.textContent = objectLabel(obj);
  btn.classList.add(obj.kind === "room" ? "tree-label-wrap" : "tree-label-elide");
  if (selectedIds.includes(obj.id)) btn.classList.add("active");
  if (objectMatchesLayoutSearch(obj, terms)) btn.classList.add("search-hit");
  if (obj.kind === "doorway" && !doorDoublyConnected(doc, obj)) {
    btn.classList.add("door-unlinked");
    btn.title = "Not connected to two rooms";
  }
  if (outside?.has(obj.id)) {
    btn.classList.add("outside-room");
    btn.title = "Geometry outside its room's bounding box";
  }
  btn.addEventListener("click", (e) => {
    selectObjectIds([obj.id], e.shiftKey);
  });
  return btn;
}

function renderObjectList() {
  const ul = document.getElementById("object-list");
  ul.innerHTML = "";
  ul.classList.add("object-tree");
  const { nodes, orphans } = objectTree(doc);
  const outside = outsideRoomBoxMap(doc);
  const terms = layoutSearchTerms(layoutSearch);
  const searching = terms.length > 0;

  for (const { room, children } of nodes) {
    const li = document.createElement("li");
    li.className = "tree-room";
    const row = document.createElement("div");
    row.className = "tree-row";
    const twist = document.createElement("button");
    twist.type = "button";
    twist.className = "tree-twist";
    const roomHit = objectMatchesLayoutSearch(room, terms);
    const childHit = children.some((obj) => objectMatchesLayoutSearch(obj, terms));
    const collapsed = !(searching && (roomHit || childHit)) && collapsedRooms.has(room.id);
    twist.textContent = collapsed ? "▸" : "▾";
    twist.title = collapsed ? "Expand" : "Collapse";
    twist.addEventListener("click", (e) => {
      e.stopPropagation();
      if (collapsedRooms.has(room.id)) collapsedRooms.delete(room.id);
      else collapsedRooms.add(room.id);
      markUi();
      renderObjectList();
    });
    const roomBtn = makeObjectListButton(room, terms, outside);
    roomBtn.classList.add("tree-room-btn");
    row.append(twist, roomBtn);
    li.appendChild(row);
    if (!collapsed) {
      const childUl = document.createElement("ul");
      childUl.className = "tree-children";
      if (!children.length) {
        const empty = document.createElement("li");
        empty.className = "tree-empty";
        empty.textContent = "(empty)";
        childUl.appendChild(empty);
      } else {
        for (const obj of children) {
          const cli = document.createElement("li");
          cli.appendChild(makeObjectListButton(obj, terms, outside));
          childUl.appendChild(cli);
        }
      }
      li.appendChild(childUl);
    }
    ul.appendChild(li);
  }

  if (orphans.length) {
    const li = document.createElement("li");
    li.className = "tree-orphans";
    const label = document.createElement("div");
    label.className = "tree-orphan-label";
    label.textContent = "Outside rooms";
    li.appendChild(label);
    const childUl = document.createElement("ul");
    childUl.className = "tree-children";
    for (const obj of orphans) {
      const cli = document.createElement("li");
      cli.appendChild(makeObjectListButton(obj, terms, outside));
      childUl.appendChild(cli);
    }
    li.appendChild(childUl);
    ul.appendChild(li);
  }
}

function renderEnemyList() {
  const ul = document.getElementById("enemy-list");
  ul.innerHTML = "";
  enemiesByHp(doc.enemies).forEach((e) => {
    const i = doc.enemies.indexOf(e);
    const li = document.createElement("li");
    const btn = document.createElement("button");
    btn.type = "button";
    btn.textContent = `${e.name}  ${e.hp}`;
    if (i === enemyIndex) btn.className = "active";
    btn.addEventListener("click", () => {
      const prevClip = activeTimelineClip()?.name;
      enemyIndex = i;
      selectedVerts = [];
      selectedLines = [];
      pendingBind = null;
      bindJoint = -1;
      clampFrameIndex(activeEnemy());
      const timeline = getTimeline(activeEnemy());
      if (prevClip) {
        const idx = timeline.findIndex((c) => c.name === prevClip);
        clipIndex = idx >= 0 ? idx : 0;
      } else clipIndex = 0;
      frameLocal = 0;
      applyFrameLocal();
      markUi();
      refreshAll();
    });
    li.appendChild(btn);
    ul.appendChild(li);
  });
}

/** Player spawn at game scale beside the 2x2 footprint (x centre +2.5), item-local coords. */
function itemGhostPlayer() {
  if (!itemGhostOn) return null;
  const box = { kind: "spawn", x: 1.5, y: 0, z: -1, sx: 2, sy: 4, sz: 2, rot: 0 };
  const tmpl = findEnemyTemplate(doc, figureTemplateName(box));
  return {
    box,
    verts: tmpl ? enemyPlacementWorldVerts(box, tmpl, 0) : [],
    lines: tmpl?.lines || [],
  };
}

function renderMeshKeyList(ul, keys, plan) {
  if (!ul) return;
  ul.innerHTML = "";
  if (!doc.items) doc.items = {};
  const multi = plan && plan.pages.length > 1;
  for (const key of keys) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "palette-item palette-thing";
    if (key === itemMeshKey) btn.classList.add("active");
    const icon = document.createElement("img");
    icon.className = "palette-thing-icon";
    icon.alt = "";
    icon.draggable = false;
    icon.src = thingIconUrl(key);
    const name = document.createElement("span");
    name.className = "palette-thing-name";
    name.textContent = itemLabel(key);
    btn.append(icon, name);
    btn.title = multi ? `${itemLabel(key)} (page ${plan.pageOf[key] ?? 0})` : itemLabel(key);
    btn.addEventListener("click", () => selectItemKey(key));
    ul.appendChild(btn);
  }
}

function selectItemKey(key) {
  itemMeshKey = key;
  if (!doc.items[key]) doc.items[key] = { verts: [], lines: [] };
  itemView.clearSelection();
  persistEditorSettings();
  refreshAll();
}

function renderItemBudget() {
  const body = document.getElementById("item-budget-body");
  if (!body) return;
  const plan = itemPagePlan(doc);
  const head = plan.pages.map((_, i) => `<th>p${i}</th>`).join("");
  const row = (label, k) =>
    `<tr><td>${label}</td>${plan.pages.map((pg) => `<td>${pg[k]}</td>`).join("")}</tr>`;
  const over = plan.pages.length > ITEM_PAGES_MAX;
  body.innerHTML =
    `<tr><th>page</th>${head}</tr>` +
    row("verts", "nv") +
    row("unique X", "nx") +
    row("unique Z", "nz") +
    row("lines", "ne") +
    `<tr><td>pages</td><td colspan="${plan.pages.length}" class="${over ? "error" : ""}">${plan.pages.length} / ${ITEM_PAGES_MAX}</td></tr>`;
}

/** Maps with anything in them, and the per-map props each one uses. */
function mapPropUse() {
  return LEVEL_NAMES.filter((n) => doc.maps?.[n]?.objects?.length).map((n) => {
    const props = mapPropKeys(doc, doc.maps[n]);
    return { level: n, name: doc.maps[n].name || n, props, over: props.length > ITEM_MAP_SLOTS };
  });
}

function mapPropWarning(level, name, props) {
  return `${level} ${name}: ${props.length} per-map props, max ${ITEM_MAP_SLOTS} (${props.map(itemLabel).join(", ")}). The build will refuse it.`;
}

/** Items tab, under the Per map heading: each map's count, and a warning for any over the max. */
function renderMapPropBudget() {
  const body = document.getElementById("map-prop-body");
  const warn = document.getElementById("map-prop-warn");
  if (!body || !warn) return;
  const use = mapPropUse();
  body.replaceChildren(
    ...use.map((u) => {
      const tr = document.createElement("tr");
      const a = document.createElement("td");
      const b = document.createElement("td");
      a.textContent = `${u.level} ${u.name}`;
      b.textContent = `${u.props.length} / ${ITEM_MAP_SLOTS}`;
      if (u.over) b.className = "error";
      tr.title = u.props.length ? u.props.map(itemLabel).join(", ") : "No per-map props";
      tr.append(a, b);
      return tr;
    })
  );
  const over = use.filter((u) => u.over);
  warn.hidden = !over.length;
  warn.textContent = over.map((u) => mapPropWarning(u.level, u.name, u.props)).join(" ");
}

function renderItemList() {
  renderItemBudget();
  renderMapPropBudget();
  const perMap = perMapKeys(doc);
  const common = allMeshKeys().filter((k) => !perMap.includes(k));
  renderMeshKeyList(document.getElementById("item-mesh-list"), common, itemPagePlan(doc));
  renderMeshKeyList(document.getElementById("item-mesh-list-map"), perMap, null);
  const rem = document.getElementById("btn-item-remove");
  if (rem) rem.disabled = !isCustomItem(itemMeshKey);
  document.getElementById("btn-item-spin")?.classList.toggle("active", itemSpinPreview);
  document.getElementById("btn-item-ghost")?.classList.toggle("active", itemGhostOn);
}

/** How many placed objects (all maps) use this item. */
function itemUseCount(name) {
  let n = 0;
  for (const m of Object.values(doc.maps || {})) {
    for (const o of m.objects || []) {
      if (o.kind === "pickup" && o.pickup === name) n++;
      if (o.kind === "doorway" && o.doorType === name) n++;
    }
    for (const a of m.cutscene?.actors || []) if (a.kind === "item" && a.item === name) n++;
  }
  return n;
}

function addCustomItem() {
  let name = "new item";
  for (let n = 2; itemNameProblem(name); n++) name = `new item ${n}`;
  pushUndo();
  if (!doc.customItems) doc.customItems = [];
  doc.customItems.push(name);
  setCustomItemNames(doc.customItems);
  if (!doc.items) doc.items = {};
  doc.items[name] = { verts: [], lines: [] };
  setItemMeta(doc, name, { rotating: true, pickup: false, icon: null });
  markDirty();
  buildPalette();
  selectItemKey(name);
  setStatus(`Added item "${name}". Name it in the inspector.`);
}

/**
 * Inspector name field, any item or door. Custom items are their own key (placed copies are
 * rewritten); everything else keeps its internal key and just gets a new display name.
 * Returns the name now in effect (the old one if refused).
 */
function renameItem(raw) {
  const old = itemMeshKey;
  const cur = itemLabel(old);
  const name = clampItemName(raw);
  if (name === cur) return cur;
  const bad = itemNameProblem(name, old);
  if (bad) {
    setStatus(bad, true);
    return cur;
  }
  pushUndo();
  if (!isCustomItem(old)) {
    setItemMeta(doc, old, { label: name });
    markDirty();
    buildPalette();
    refreshAll();
    setStatus(`Renamed "${cur}" to "${name}"`);
    return itemLabel(old);
  }
  doc.customItems[doc.customItems.indexOf(old)] = name;
  setCustomItemNames(doc.customItems);
  doc.items[name] = doc.items[old];
  delete doc.items[old];
  if (doc.itemMeta?.[old]) {
    doc.itemMeta[name] = doc.itemMeta[old];
    delete doc.itemMeta[old];
  }
  let moved = 0;
  for (const m of Object.values(doc.maps || {})) {
    for (const o of m.objects || []) {
      if (o.kind === "pickup" && o.pickup === old) {
        o.pickup = name;
        moved++;
      }
      if (o.kind === "doorway" && o.doorType === old) {
        o.doorType = name;
        moved++;
      }
    }
    for (const a of m.cutscene?.actors || []) {
      if (a.kind === "item" && a.item === old) {
        a.item = name;
        moved++;
      }
    }
  }
  itemMeshKey = name;
  markDirty();
  buildPalette();
  persistEditorSettings();
  refreshAll();
  setStatus(`Renamed "${old}" to "${name}"${moved ? ` (${moved} placed)` : ""}`);
  return name;
}

function removeCustomItem() {
  const old = itemMeshKey;
  if (!isCustomItem(old)) return;
  const n = itemUseCount(old);
  if (n) {
    setStatus(`"${old}" is placed ${n}× in maps. Remove those objects first.`, true);
    return;
  }
  if (!window.confirm(`Remove item "${old}"?`)) return;
  pushUndo();
  doc.customItems = doc.customItems.filter((k) => k !== old);
  setCustomItemNames(doc.customItems);
  delete doc.items[old];
  if (doc.itemMeta) delete doc.itemMeta[old];
  itemMeshKey = "boost pack";
  itemView.clearSelection();
  markDirty();
  buildPalette();
  persistEditorSettings();
  refreshAll();
  setStatus(`Removed item "${old}"`);
}

const iconUrlCache = new Map();

/** 8 rows of 0-f / . -> data URL (8×8 PNG). */
function iconRowsToUrl(rows) {
  const k = rows.join("|");
  const hit = iconUrlCache.get(k);
  if (hit) return hit;
  const c = document.createElement("canvas");
  c.width = ITEM_ICON_SIZE;
  c.height = ITEM_ICON_SIZE;
  const g = c.getContext("2d");
  paintIconRows(g, rows, 1);
  const url = c.toDataURL("image/png");
  iconUrlCache.set(k, url);
  return url;
}

function paintIconRows(g, rows, px) {
  for (let y = 0; y < ITEM_ICON_SIZE; y++) {
    for (let x = 0; x < ITEM_ICON_SIZE; x++) {
      const ch = rows[y][x];
      if (ch === ".") continue;
      g.fillStyle = C64_HEX[parseInt(ch, 16)];
      g.fillRect(x * px, y * px, px, px);
    }
  }
}

/** Palette icon for an item: its 8×8 icon (shipped default or edited), blank when none. */
function thingIconUrl(key) {
  return iconRowsToUrl(itemMeta(doc, key).icon ?? emptyItemIcon());
}

function setItemIcon(key, rows) {
  setItemMeta(doc, key, { icon: rows });
  markDirty();
}

/** Both left-hand lists show the icon: the Maps palette and the Items tab's mesh list. */
function refreshIconLists() {
  buildPalette();
  renderItemList();
}

function buildIconEditor(root, key) {
  const h = document.createElement("h2");
  h.textContent = "Icon";
  root.appendChild(h);
  const meta = itemMeta(doc, key);
  let rows = meta.icon ? [...meta.icon] : emptyItemIcon();
  const wrap = document.createElement("div");
  wrap.className = "icon-editor";
  const grid = document.createElement("canvas");
  const CELL = 16;
  grid.width = ITEM_ICON_SIZE * CELL;
  grid.height = ITEM_ICON_SIZE * CELL;
  grid.className = "icon-grid";
  grid.addEventListener("contextmenu", (e) => e.preventDefault());
  const prev = document.createElement("canvas");
  prev.width = ITEM_ICON_SIZE;
  prev.height = ITEM_ICON_SIZE;
  prev.className = "icon-preview";
  const sw = document.createElement("div");
  sw.className = "icon-swatches";
  const swBtns = [];

  const paint = () => {
    const g = grid.getContext("2d");
    for (let y = 0; y < ITEM_ICON_SIZE; y++) {
      for (let x = 0; x < ITEM_ICON_SIZE; x++) {
        g.fillStyle = (x + y) % 2 ? "#1c1f26" : "#242831";
        g.fillRect(x * CELL, y * CELL, CELL, CELL);
      }
    }
    paintIconRows(g, rows, CELL);
    g.strokeStyle = "rgba(255,255,255,0.12)";
    g.lineWidth = 1;
    for (let i = 0; i <= ITEM_ICON_SIZE; i++) {
      g.beginPath();
      g.moveTo(i * CELL + 0.5, 0);
      g.lineTo(i * CELL + 0.5, grid.height);
      g.moveTo(0, i * CELL + 0.5);
      g.lineTo(grid.width, i * CELL + 0.5);
      g.stroke();
    }
    const pg = prev.getContext("2d");
    pg.clearRect(0, 0, ITEM_ICON_SIZE, ITEM_ICON_SIZE);
    paintIconRows(pg, rows, 1);
  };
  const syncSwatches = () => swBtns.forEach((b, i) => b.classList.toggle("active", i === iconPaintColor));

  C64_HEX.forEach((hex, i) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "icon-swatch";
    b.style.background = hex;
    b.title = `C64 colour ${i}`;
    b.addEventListener("click", () => {
      iconPaintColor = i;
      syncSwatches();
    });
    swBtns.push(b);
    sw.appendChild(b);
  });
  syncSwatches();

  let painting = false;
  let eraseStroke = false;
  const applyAt = (e, erase) => {
    const r = grid.getBoundingClientRect();
    const x = Math.floor(((e.clientX - r.left) / r.width) * ITEM_ICON_SIZE);
    const y = Math.floor(((e.clientY - r.top) / r.height) * ITEM_ICON_SIZE);
    if (x < 0 || y < 0 || x >= ITEM_ICON_SIZE || y >= ITEM_ICON_SIZE) return;
    const ch = erase ? "." : iconPaintColor.toString(16);
    if (rows[y][x] === ch) return;
    rows[y] = rows[y].slice(0, x) + ch + rows[y].slice(x + 1);
    setItemIcon(key, rows);
    paint();
    refreshIconLists();
  };
  grid.addEventListener("pointerdown", (e) => {
    if (e.button !== 0 && e.button !== 2) return;
    e.preventDefault();
    beginUndo();
    painting = true;
    eraseStroke = e.button === 2;
    grid.setPointerCapture(e.pointerId);
    applyAt(e, eraseStroke);
  });
  grid.addEventListener("pointermove", (e) => {
    if (painting) applyAt(e, eraseStroke);
  });
  const endStroke = (e) => {
    if (!painting) return;
    painting = false;
    endUndo();
    try {
      grid.releasePointerCapture(e.pointerId);
    } catch {
      /* ignore */
    }
    refreshIconLists();
    renderInspector();
  };
  grid.addEventListener("pointerup", endStroke);
  grid.addEventListener("pointercancel", endStroke);

  const row = document.createElement("div");
  row.className = "btn-row";
  const mk = (label, title, fn) => {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = label;
    b.title = title;
    b.addEventListener("click", fn);
    return b;
  };
  const shipped = !isCustomItem(key);
  row.append(
    mk(
      shipped ? "Reset" : "Clear",
      shipped ? "Back to the shipped icon" : "Blank the icon",
      () => {
        pushUndo();
        setItemIcon(key, emptyItemIcon());
        refreshIconLists();
        renderInspector();
      }
    )
  );

  // Four-way shift, like the sprite editor's: pixels pushed off an edge are lost.
  const shiftIcon = (dx, dy) => {
    const N = ITEM_ICON_SIZE;
    const out = emptyItemIcon();
    for (let y = 0; y < N; y++) {
      const sy = y - dy;
      if (sy < 0 || sy >= N) continue;
      let s = "";
      for (let x = 0; x < N; x++) {
        const sx = x - dx;
        s += sx >= 0 && sx < N ? rows[sy][sx] : ".";
      }
      out[y] = s;
    }
    if (out.join("|") === rows.join("|")) return;
    pushUndo();
    rows = out;
    setItemIcon(key, rows);
    paint();
    refreshIconLists();
  };
  const cross = document.createElement("div");
  cross.className = "spr-cross";
  const blank = () => document.createElement("span");
  const mid = document.createElement("span");
  mid.className = "spr-cross-mid";
  mid.textContent = "shift";
  cross.append(
    blank(),
    mk("↑", "Shift up", () => shiftIcon(0, -1)),
    blank(),
    mk("←", "Shift left", () => shiftIcon(-1, 0)),
    mid,
    mk("→", "Shift right", () => shiftIcon(1, 0)),
    blank(),
    mk("↓", "Shift down", () => shiftIcon(0, 1)),
    blank()
  );

  const side = document.createElement("div");
  side.className = "icon-side";
  side.append(prev, row, cross);
  wrap.append(grid, side);
  root.appendChild(wrap);
  root.appendChild(sw);
  const hint = document.createElement("p");
  hint.className = "muted";
  hint.textContent = "Left paint · right erase · shown in the Maps placement picker.";
  root.appendChild(hint);
  paint();
}

/** Flip the door flag. Placed pickups of the item (or doorways of a un-doored type) block it. */
function toggleItemDoor(key) {
  const meta = itemMeta(doc, key);
  const want = !meta.door;
  const placed = itemUseCount(key);
  if (placed) {
    setStatus(
      want
        ? `"${itemLabel(key)}" is placed ${placed}× as a pickup/prop. Remove those first.`
        : `"${itemLabel(key)}" is used by ${placed} doorway(s). Retype or remove them first.`,
      true
    );
    return;
  }
  pushUndo();
  const base = defaultItemMeta(key);
  // perMap is kept: a door face can be a per-map prop too.
  setItemMeta(doc, key, want ? { door: true } : { door: false, rotating: base.rotating, pickup: base.pickup, rides: base.rides });
  markDirty();
  buildPalette();
  refreshAll();
  setStatus(want ? `"${itemLabel(key)}" is now a door type` : `"${itemLabel(key)}" is no longer a door type`);
}

function buildItemFlags(root, key) {
  const meta = itemMeta(doc, key);
  const custom = isCustomItem(key);
  const door = meta.door;
  const shippedDoor = DOOR_MESH_KEYS.includes(key);
  const bump = !door && shippedDoor;
  const row = document.createElement("div");
  row.className = "btn-row";
  const flag = (label, active, locked, title, onToggle) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "toggle";
    b.textContent = label;
    b.classList.toggle("active", !!active);
    b.disabled = locked;
    b.title = title;
    b.addEventListener("click", () => onToggle(b));
    row.appendChild(b);
  };
  flag(
    "Door",
    door,
    shippedDoor,
    bump
      ? "Not a door: the game's wall-hit crack (shipped mesh slot)"
      : shippedDoor
      ? "Shipped door style"
      : "Door type: appears under Doors in the Maps picker and in the doorway Type list. Mesh origin = bottom-centre of the face, X across, Z out.",
    () => toggleItemDoor(key)
  );
  const fixedSlot = !custom || meta.pickup;
  flag(
    "Per map",
    meta.perMap,
    fixedSlot,
    fixedSlot
      ? "Always loaded: built-ins, pickups and shipped doors have fixed slots in the game"
      : `On: the mesh is stored in each map that uses it, max ${ITEM_MAP_SLOTS} of these per map. Off: always loaded, on every map.`,
    () => {
      pushUndo();
      setItemMeta(doc, key, { perMap: !meta.perMap });
      markDirty();
      refreshAll();
      const over = mapPropUse().filter((u) => u.over);
      if (over.length) setStatus(over.map((u) => mapPropWarning(u.level, u.name, u.props)).join(" "), true);
      else setStatus(`"${itemLabel(key)}" is now ${meta.perMap ? "always loaded" : "per map"}`);
    }
  );
  if (!door && !bump) {
    flag("Rotating", meta.rotating, false, "Yaw-spins in the editor and in game", () => {
      pushUndo();
      setItemMeta(doc, key, { rotating: !meta.rotating });
      markDirty();
      renderInspector();
      itemView.draw();
    });
    flag(
      "Pickup",
      meta.pickup,
      !custom,
      custom
        ? "Pickup behaviour has to exist in the asm (grant tables); custom items cannot cook as pickups yet"
        : "Built-in: fixed by the game grant tables",
      () => {
        pushUndo();
        setItemMeta(doc, key, { pickup: !meta.pickup });
        markDirty();
        renderInspector();
      }
    );
    flag(
      "Rides lifts",
      meta.rides,
      false,
      "Moves with an elevator car it stands on top of. Off: the item stays at its height when the car leaves.",
      () => {
        pushUndo();
        setItemMeta(doc, key, { rides: !meta.rides });
        markDirty();
        renderInspector();
      }
    );
  }
  root.appendChild(row);
  if (door || bump) return;
  if (custom && meta.pickup) {
    const w = document.createElement("p");
    w.className = "error";
    w.textContent = "Flagged pickup: no grant behaviour in the asm, genitems.py will refuse to cook it.";
    root.appendChild(w);
  }
}

/**
 * Items tab: up to ITEM_MAX_SPHERES screen circles per item type (origin + radius, units).
 * The game draws each as a screen circle (item_spheres, src/item_xf.asm). An origin that is
 * not on an existing vertex costs one vertex of the item's 16.
 */
function buildItemSpheres(root, key) {
  if (itemMeta(doc, key).door || DOOR_MESH_KEYS.includes(key)) return;
  const mesh = doc.items[key];
  const list = mesh.spheres || [];
  const h = document.createElement("h3");
  h.textContent = "Spheres";
  root.appendChild(h);
  const edit = (fn) => {
    pushUndo();
    const next = (mesh.spheres || []).map((s) => ({ ...s }));
    fn(next);
    const clean = parseItemSpheres(next);
    if (clean.length) mesh.spheres = clean;
    else delete mesh.spheres;
    markDirty();
    renderInspector();
    itemView.draw();
  };
  list.forEach((s, i) => {
    const spec = (axis) => ({
      axis,
      value: s[axis],
      min: ITEM_COORD_MIN,
      max: ITEM_COORD_MAX,
      step: 0.25,
      onChange: (v) => edit((a) => (a[i][axis] = v)),
    });
    root.appendChild(vec3Field(`Origin ${i + 1}`, [spec("x"), spec("y"), spec("z")]));
    root.appendChild(
      field(`Radius ${i + 1}`, numInput(s.r, (v) => edit((a) => (a[i].r = v)), ITEM_SPHERE_R_MIN, ITEM_SPHERE_R_MAX, 0.25))
    );
    const rm = document.createElement("button");
    rm.type = "button";
    rm.className = "danger";
    rm.textContent = `Remove sphere ${i + 1}`;
    rm.addEventListener("click", () => {
      itemView.selectedSpheres = [];
      edit((a) => a.splice(i, 1));
    });
    root.appendChild(rm);
  });
  const add = document.createElement("button");
  add.type = "button";
  add.textContent = "Add Sphere";
  add.disabled = list.length >= ITEM_MAX_SPHERES;
  add.title = `Up to ${ITEM_MAX_SPHERES}; starts 1 unit above the origin`;
  add.addEventListener("click", () => edit((a) => a.push({ x: 0, y: 1, z: 0, r: 1 })));
  root.appendChild(add);
  const hint = document.createElement("p");
  hint.className = "muted";
  hint.textContent =
    "Drawn as a circle facing the camera. Origin and radius are in units, 0.25 steps; the radius scales with the placed item. In the viewport, click the diamond to select the origin (move it with the gizmo like a vertex) and drag the circle to change the radius.";
  root.appendChild(hint);
}

function syncSharewareFolderButtons() {
  const folder = sharewareFolderName();
  const label = folder ? "Change folder…" : "Open shareware folder";
  const animBtn = document.getElementById("btn-anim-folder");
  if (animBtn) animBtn.textContent = label;
}

function fontBtn(label, title, onClick, cls = "") {
  const b = document.createElement("button");
  b.type = "button";
  b.textContent = label;
  if (title) b.title = title;
  if (cls) b.className = cls;
  b.addEventListener("click", onClick);
  return b;
}

function fontStatRow(label, value) {
  const row = document.createElement("div");
  row.className = "field level-stat font-stat";
  const a = document.createElement("span");
  a.textContent = label;
  const b = document.createElement("span");
  b.textContent = value;
  row.append(a, b);
  return row;
}

function renderSpritesInspector(root) {
  const h = document.createElement("h2");
  h.textContent = "Sprites";
  root.appendChild(h);
  const sp = spriteView.selected();
  const def = spriteDef(spriteView.selId);
  if (sp && def) {
    const ink = spriteInk(sp);
    const rows = [
      ["Sprite", def.name],
      ["Size", `${sp.w}x${sp.h} px · ${sp.w * 2}x${sp.h} hires`],
      ["Set pixels", String(ink ? ink.count : 0)],
      ["Ink box", ink ? `${ink.maxX - ink.minX + 1}x${ink.maxY - ink.minY + 1} at ${ink.minX},${ink.minY}` : "blank"],
      ["Game offset", `${sp.ox}, ${sp.oy} hires`],
    ];
    for (const [k, v] of rows) root.appendChild(fontStatRow(k, v));
  }
  const file = document.createElement("p");
  file.className = spritesFileBlocked ? "error" : "muted";
  file.textContent = spritesFileBlocked
    ? "editor/sprites.json failed to parse: saving disabled until reload"
    : "Autosaves to editor/sprites.json · run build to repack (genweapons / gensplat / genenemymuzzle)";
  root.appendChild(file);
}

function renderFontInspector(root) {
  const h = document.createElement("h2");
  h.textContent = "Font";
  root.appendChild(h);

  const st = fontStats(doc.font);
  root.append(
    fontStatRow("Glyphs drawn", `${st.nonEmpty} / ${FONT_COUNT}`),
    fontStatRow("Set pixels", String(st.pixels)),
    fontStatRow("Widest glyph", `${st.widest} px`),
    fontStatRow("Touch col 0 / col 7", `${st.touchLeft} / ${st.touchRight}`),
  );
  const file = document.createElement("p");
  file.className = fontFileBlocked ? "error" : "muted";
  file.textContent = fontFileBlocked
    ? "editor/font.json failed to parse: saving disabled until reload"
    : "Autosaves to editor/font.json";
  root.appendChild(file);

  const gh = document.createElement("h2");
  gh.textContent = "Glyph";
  root.appendChild(gh);
  const code = fontView.activeCode();
  if (code == null) {
    const p = document.createElement("p");
    p.className = "muted";
    p.textContent = "Drag a glyph into a grid to edit it.";
    root.appendChild(p);
  } else {
    const rows = doc.font[code - FONT_FIRST];
    const gs = fontGlyphStats(rows);
    root.append(
      fontStatRow("Char", `${fontCharLabel(code)} · ${code} · 0x${fontHex2(code)}`),
      fontStatRow("Pixels", String(gs.pixels)),
      fontStatRow("Lead / width", gs.empty ? "empty (space)" : `${gs.lead} / ${gs.width}`),
    );
    const hex = document.createElement("p");
    hex.className = "muted font-inspector-hex";
    hex.textContent = rows.map(fontHex2).join(" ");
    root.appendChild(hex);

    const edit = document.createElement("div");
    edit.className = "btn-row";
    edit.append(
      fontBtn("Clear", "Del", () => fontView.clearActive(), "danger"),
      fontBtn("Invert", "I", () => fontView.invertActive()),
      fontBtn("Flip H", "H", () => fontView.flipHActive()),
      fontBtn("Flip V", "V", () => fontView.flipVActive()),
    );
    root.appendChild(edit);
    const shift = document.createElement("div");
    shift.className = "btn-row";
    shift.append(
      fontBtn("←", "Shift left (arrow)", () => fontView.shiftActive(-1, 0)),
      fontBtn("→", "Shift right (arrow)", () => fontView.shiftActive(1, 0)),
      fontBtn("↑", "Shift up (arrow)", () => fontView.shiftActive(0, -1)),
      fontBtn("↓", "Shift down (arrow)", () => fontView.shiftActive(0, 1)),
    );
    root.appendChild(shift);
    const clip = document.createElement("div");
    clip.className = "btn-row";
    const paste = fontBtn("Paste", "Ctrl+V", () => fontView.pasteActive());
    paste.disabled = !fontView.hasClip();
    clip.append(fontBtn("Copy", "Ctrl+C", () => fontView.copyActive()), paste);
    root.appendChild(clip);
  }

  const sh = document.createElement("h2");
  sh.textContent = "PNG sheet";
  root.appendChild(sh);
  const note = document.createElement("p");
  note.className = "muted";
  note.textContent = "8x8 cells, row-major, first cell = ASCII 32. Ink = bright pixels.";
  root.appendChild(note);
  const input = document.createElement("input");
  input.type = "file";
  input.accept = "image/*";
  input.hidden = true;
  const invert = document.createElement("input");
  invert.type = "checkbox";
  const invertLabel = document.createElement("label");
  invertLabel.className = "font-invert";
  invertLabel.append(invert, " Dark ink on light");
  input.addEventListener("change", () => {
    const f = input.files?.[0];
    input.value = "";
    if (f) void fontView.importSheet(f, invert.checked);
  });
  const sheet = document.createElement("div");
  sheet.className = "btn-row";
  sheet.append(
    fontBtn("Import PNG…", "Overwrites the glyphs the sheet covers (undoable)", () => input.click()),
    fontBtn("Export PNG", "64x96, white on black", () => fontView.exportSheet()),
    input,
  );
  root.append(sheet, invertLabel);
}

const JUMP_GRAPH_W = 560; // canvas px (CSS scales to the panel, aspect kept)
const JUMP_GRAPH_H = 320;

/**
 * Side view of the jump: x = distance along the takeoff heading, y = height,
 * 1:1 unit grid (heavy line every 4 = player height). Returns the arc.
 */
function drawJumpGraph(canvas, jumpSpeed, gravity) {
  const arc = jumpArc(jumpSpeed, gravity);
  const ctx = canvas.getContext("2d");
  const W = canvas.width;
  const H = canvas.height;
  const L = 44;
  const R = 14;
  const T = 14;
  const B = 28;
  const pw = W - L - R;
  const ph = H - T - B;
  const PLAYER_W = 2; // PLAYER_R = 1 each side
  const PLAYER_H = 4;
  const xMin = -PLAYER_W / 2 - 0.5;
  const xMax = Math.max(arc.range + PLAYER_W / 2 + 1, 10);
  const yMax = Math.max(arc.apex + 1.5, PLAYER_H + 2);
  const s = Math.min(pw / (xMax - xMin), ph / yMax);
  const ox = L - xMin * s;
  const oy = T + ph;
  const px = (d) => ox + d * s;
  const py = (y) => oy - y * s;
  const x1 = px(xMax);

  ctx.fillStyle = "#0a0a0c";
  ctx.fillRect(0, 0, W, H);
  ctx.save();
  ctx.beginPath();
  ctx.rect(L, T, pw, ph);
  ctx.clip();

  // Grid: 1 unit, thinning out when it would be denser than ~10 px.
  const minor = s >= 10 ? 1 : s >= 5 ? 2 : s >= 2.5 ? 4 : 8;
  ctx.lineWidth = 1;
  for (let u = Math.ceil(xMin / minor) * minor; u <= xMax; u += minor) {
    ctx.strokeStyle = u % 4 === 0 ? "#444d63" : "#252b3a";
    ctx.beginPath();
    ctx.moveTo(Math.round(px(u)) + 0.5, T);
    ctx.lineTo(Math.round(px(u)) + 0.5, oy);
    ctx.stroke();
  }
  for (let u = 0; u <= yMax; u += minor) {
    ctx.strokeStyle = u % 4 === 0 ? "#444d63" : "#252b3a";
    ctx.beginPath();
    ctx.moveTo(L, Math.round(py(u)) + 0.5);
    ctx.lineTo(x1, Math.round(py(u)) + 0.5);
    ctx.stroke();
  }
  ctx.strokeStyle = "#9aa3b5"; // floor
  ctx.beginPath();
  ctx.moveTo(L, Math.round(oy) + 0.5);
  ctx.lineTo(x1, Math.round(oy) + 0.5);
  ctx.stroke();

  // Player at takeoff (solid) and landing (dashed).
  ctx.strokeStyle = "#6a7388";
  ctx.strokeRect(px(-PLAYER_W / 2), py(PLAYER_H), PLAYER_W * s, PLAYER_H * s);
  ctx.setLineDash([5, 4]);
  ctx.strokeRect(px(arc.range - PLAYER_W / 2), py(PLAYER_H), PLAYER_W * s, PLAYER_H * s);
  ctx.setLineDash([]);

  // Apex guide.
  ctx.strokeStyle = "#5ad0ff";
  ctx.globalAlpha = 0.45;
  ctx.setLineDash([3, 4]);
  ctx.beginPath();
  ctx.moveTo(L, py(arc.apex));
  ctx.lineTo(x1, py(arc.apex));
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.globalAlpha = 1;

  // Arc, one point per physics tick.
  ctx.strokeStyle = "#f2d36b";
  ctx.lineWidth = 2;
  ctx.beginPath();
  arc.pts.forEach((p, i) => (i ? ctx.lineTo(px(p.d), py(p.y)) : ctx.moveTo(px(p.d), py(p.y))));
  ctx.stroke();
  ctx.fillStyle = "#f2d36b";
  for (const p of arc.pts) ctx.fillRect(px(p.d) - 1.5, py(p.y) - 1.5, 3, 3);
  ctx.restore();

  // Axis labels (units).
  ctx.fillStyle = "#8b91a0";
  ctx.font = "16px Segoe UI, sans-serif";
  const step = s >= 14 ? 4 : 8;
  ctx.textAlign = "right";
  ctx.textBaseline = "middle";
  for (let u = 0; u <= yMax; u += step) ctx.fillText(String(u), L - 6, py(u));
  ctx.textAlign = "center";
  ctx.textBaseline = "top";
  for (let u = 0; u <= xMax; u += step) ctx.fillText(String(u), px(u), oy + 6);
  return arc;
}

function field(label, input) {
  const row = document.createElement("label");
  row.className = "field";
  const span = document.createElement("span");
  span.textContent = label;
  row.append(span, input);
  return row;
}

function toggleField(label, active, onToggle) {
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "toggle";
  btn.textContent = label;
  btn.classList.toggle("active", !!active);
  btn.addEventListener("click", () => onToggle(btn));
  return field(label, btn);
}

// Readout follows the drag and onInput fires continuously (callers redraw the views
// only); onChange fires on release / key step only, because the inspector callers
// rebuild the panel on every commit.
function sliderField(label, current, { min, max, step, unit = "", format, onInput, onChange }) {
  const wrap = document.createElement("div");
  wrap.className = "slider-row";
  const slider = document.createElement("input");
  slider.type = "range";
  slider.min = String(min);
  slider.max = String(max);
  slider.step = String(step);
  slider.value = String(current === undefined ? min : current);
  const out = document.createElement("output");
  const show = () => {
    out.textContent = current === undefined && !slider.dataset.touched
        ? "Mixed"
        : format
          ? format(Number(slider.value))
          : `${slider.value}${unit}`;
  };
  slider.addEventListener("input", () => {
    slider.dataset.touched = "1";
    show();
    if (onInput) onInput(Number(slider.value));
  });
  slider.addEventListener("change", () => onChange(Number(slider.value)));
  show();
  wrap.append(slider, out);
  return field(label, wrap);
}

function rotateRow(onClick) {
  const btn = document.createElement("button");
  btn.type = "button";
  btn.textContent = "Rotate";
  btn.addEventListener("click", onClick);
  return field("Rotate", btn);
}

function vec3Field(label, specs) {
  const row = document.createElement("label");
  row.className = "field vec3";
  const span = document.createElement("span");
  span.textContent = label;
  const wrap = document.createElement("div");
  wrap.className = "vec3-inputs";
  for (const s of specs) {
    const inp = numInput(s.value, s.onChange, s.min, s.max, s.step);
    if (s.axis) inp.dataset.axis = s.axis;
    wrap.appendChild(inp);
  }
  row.append(span, wrap);
  return row;
}

function numInput(value, onChange, min, max, step) {
  const inp = document.createElement("input");
  inp.type = "number";
  inp.value = String(value);
  if (min != null) inp.min = String(min);
  if (max != null) inp.max = String(max);
  if (step != null) inp.step = String(step);
  inp.addEventListener("change", () => onChange(Number(inp.value)));
  return inp;
}

function textInputMixed(current, { maxLength, placeholder, onChange }) {
  const inp = document.createElement("input");
  inp.type = "text";
  if (maxLength != null) inp.maxLength = maxLength;
  if (current === undefined) {
    inp.value = "";
    inp.placeholder = "Mixed";
  } else {
    inp.value = current;
    if (placeholder) inp.placeholder = placeholder;
  }
  inp.addEventListener("change", () => onChange(inp.value));
  return inp;
}

function textareaMixed(current, { rows, maxLength, placeholder, onChange }) {
  const ta = document.createElement("textarea");
  ta.rows = rows;
  if (maxLength != null) ta.maxLength = maxLength;
  if (current === undefined) {
    ta.value = "";
    ta.placeholder = "Mixed";
  } else {
    ta.value = current;
    if (placeholder) ta.placeholder = placeholder;
  }
  ta.addEventListener("change", () => onChange(ta.value));
  return ta;
}

function numberInputMixed(current, onChange) {
  const inp = document.createElement("input");
  inp.type = "number";
  inp.step = "1";
  if (current === undefined) {
    inp.value = "";
    inp.placeholder = "Mixed";
  } else {
    inp.value = String(current);
  }
  inp.addEventListener("change", () => onChange(inp.value | 0));
  return inp;
}

function selectMixed(current, items, onChange) {
  const sel = document.createElement("select");
  if (current === undefined) {
    const mixed = document.createElement("option");
    mixed.value = "__mixed";
    mixed.textContent = "Mixed";
    mixed.selected = true;
    sel.appendChild(mixed);
  }
  for (const it of items) {
    const opt = document.createElement("option");
    opt.value = it.value;
    opt.textContent = it.text;
    if (current !== undefined && String(current) === String(it.value)) opt.selected = true;
    sel.appendChild(opt);
  }
  sel.addEventListener("change", () => {
    if (sel.value === "__mixed") return;
    onChange(sel.value);
  });
  return sel;
}

function layoutInspectorTitle(objs) {
  const kind = objs[0].kind;
  let label;
  if (kind === "enemy") {
    const name = unanimous(objs, (o) => o.enemy || "Enemy");
    label = name === undefined ? "Enemy" : name;
  } else if (kind === "pickup") {
    const name = unanimous(objs, (o) => clampPickupType(o.pickup));
    label = name === undefined ? "Pickup" : itemLabel(name);
  } else {
    label = KINDS[kind].label;
  }
  return objs.length > 1 ? `${label} (${objs.length})` : label;
}

function roomItems() {
  return [
    { value: "", text: "(none)" },
    ...roomsOf(doc).map((r) => ({ value: r.id, text: r.name || "Room" })),
  ];
}

function a8ByteText(byte) {
  return "$" + byte.toString(16).padStart(2, "0");
}

function roomPaletteEditor(objs, apply) {
  const wrap = document.createElement("div");
  wrap.className = "field color-field room-palette";
  const span = document.createElement("span");
  const cur = unanimous(objs, (o) => o.a8Bg ?? ROOM_BG_DEFAULT);
  span.textContent = cur === undefined ? "Background" : `Background ${a8ByteText(cur)}`;

  const hues = document.createElement("div");
  hues.className = "hue-digits";
  for (let hue = 0; hue < 16; hue++) {
    const digit = document.createElement("span");
    digit.textContent = hue.toString(16).toUpperCase();
    hues.appendChild(digit);
  }

  const row = document.createElement("div");
  row.className = "color-swatches";
  for (const lum of [0x08, 0x06, 0x04]) {
    for (let hue = 0; hue < 16; hue++) {
      const byte = (hue << 4) | lum;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "swatch" + (byte === cur ? " selected" : "");
      btn.title = a8ByteText(byte);
      btn.style.background = a8Hex(byte);
      btn.addEventListener("click", () => apply((obj) => (obj.a8Bg = byte)));
      row.appendChild(btn);
    }
  }
  wrap.append(span, hues, row);
  return wrap;
}

function appendMixedKindStub(root, objs) {
  const p = document.createElement("p");
  p.className = "muted";
  p.textContent = `${objs.length} selected`;
  root.appendChild(p);
  const selectedRooms = objs.filter((o) => o.kind === "room");
  if (selectedRooms.length < 2) return;
  const row = document.createElement("div");
  row.className = "btn-row";
  const rotY = document.createElement("button");
  rotY.type = "button";
  rotY.textContent = "Rotate Y";
  rotY.addEventListener("click", () => {
    pushUndo();
    rotateRoomsBlockY(
      doc,
      selectedRooms.map((r) => r.id),
      1
    );
    markDirty();
    refreshAll();
  });
  row.append(rotY);
  root.appendChild(row);
}

/** Placed-enemy stand animation: one toggle per shipped stand variant of the enemy's type. */
function renderStandPicker(root, objs, apply) {
  const types = new Set(objs.map((o) => o.enemy));
  const tmpl = types.size === 1 ? findEnemyTemplate(doc, objs[0].enemy) : null;
  const variants = standVariantClips(tmpl);
  if (!variants.length) return;
  const wrap = document.createElement("div");
  wrap.className = "stand-pick";
  const label = document.createElement("span");
  label.className = "stand-pick-label";
  label.textContent = "Stand animation";
  wrap.appendChild(label);
  const grid = document.createElement("div");
  grid.className = "stand-grid";
  const cur = unanimous(objs, (o) => o.stand || "");
  const anyNoCombat = objs.some((o) => roomUnderObject(doc, o)?.noCombat);
  grid.classList.toggle("inactive", !anyNoCombat);
  for (const c of variants) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "toggle";
    btn.textContent = c.name;
    btn.title = c.name;
    btn.classList.toggle("active", cur === c.name);
    btn.addEventListener("click", () =>
      apply((obj) => {
        if (cur === c.name) delete obj.stand;
        else obj.stand = c.name;
      })
    );
    grid.appendChild(btn);
  }
  wrap.appendChild(grid);
  const hint = document.createElement("p");
  hint.className = "muted";
  hint.textContent = anyNoCombat
    ? "Plays instead of the normal stand. Click again for the normal stand."
    : "Only used in no-combat rooms; ignored here.";
  wrap.appendChild(hint);
  root.appendChild(wrap);
}

function renderLayoutObjectFields(root, objs) {
  const kind = objs[0].kind;
  const apply = (fn) => {
    pushUndo();
    for (const obj of objs) {
      fn(obj);
      clampObject(obj);
    }
    markDirty();
    refreshAll();
  };

  if (kind === "room") {
    const nameCur = unanimous(objs, (o) => o.name || "");
    root.appendChild(
      field(
        "Name",
        textInputMixed(nameCur, {
          maxLength: MAX_NAME_LEN,
          placeholder: "Display name",
          onChange: (v) => apply((obj) => (obj.name = clampName(v))),
        })
      )
    );
    root.appendChild(roomPaletteEditor(objs, apply));
    const allNoCombat = objs.every((o) => !!o.noCombat);
    root.appendChild(
      toggleField("No combat", allNoCombat, () =>
        apply((obj) => {
          if (allNoCombat) delete obj.noCombat;
          else obj.noCombat = true;
        })
      )
    );
    const allOpenSky = objs.every((o) => !!o.openSky);
    root.appendChild(
      toggleField("Open to sky (no ceiling)", allOpenSky, () =>
        apply((obj) => {
          if (allOpenSky) delete obj.openSky;
          else obj.openSky = true;
        })
      )
    );

    const shapeRow = document.createElement("div");
    shapeRow.className = "btn-row shape-picker";
    const curShape = unanimous(objs, (o) => clampRoomShape(o.shape));
    for (const s of ROOM_SHAPES) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.textContent = s === "box" ? "Box" : s;
      btn.classList.toggle("active", curShape === s);
      btn.addEventListener("click", () => {
        if (curShape === s) return;
        apply((obj) => {
          if (clampRoomShape(obj.shape) === s) return;
          applyRoomShape(obj, s);
        });
      });
      shapeRow.append(btn);
    }
    root.appendChild(field("Shape", shapeRow));

    const allNonBox = objs.every((o) => clampRoomShape(o.shape) !== "box");
    const anyPit = objs.some((o) => clampRoomShape(o.shape) === "Pit");
    const rotAxes = allNonBox && !anyPit ? ["x", "y", "z"] : ["y"];
    const rotRow = document.createElement("div");
    rotRow.className = "btn-row rot-axes";
    for (const axis of rotAxes) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.textContent = axis.toUpperCase();
      btn.addEventListener("click", () => {
        if (axis === "y" && objs.length >= 2) {
          pushUndo();
          rotateRoomsBlockY(
            doc,
            objs.map((o) => o.id),
            1
          );
          markDirty();
          refreshAll();
          return;
        }
        apply((obj) => {
          if (axis === "y") rotateRoomY(doc, obj, 1);
          else rotateRoom(obj, axis, 1);
        });
      });
      rotRow.append(btn);
    }
    root.appendChild(field("Rotate", rotRow));
  }

  if (kind === "spawn") {
    const allOn = objs.every((o) => !!o.enabled);
    root.appendChild(
      toggleField("Enabled", allOn, () => {
        pushUndo();
        enableSpawn(activeMap(doc).objects, objs[0].id);
        markDirty();
        refreshAll();
      })
    );
    const jumpChk = document.createElement("input");
    jumpChk.type = "checkbox";
    jumpChk.checked = objs.every((o) => !!o.showJump);
    jumpChk.indeterminate = !jumpChk.checked && objs.some((o) => !!o.showJump);
    jumpChk.title = "Draw the jump arc from this spawn along its heading (map jump speed and gravity)";
    jumpChk.addEventListener("change", () =>
      apply((obj) => {
        obj.showJump = jumpChk.checked;
      })
    );
    root.appendChild(field("Show jump", jumpChk));
  }

  if (isFigureObject(objs[0])) {
    root.appendChild(rotateRow(() => apply((obj) => (obj.rot = cycleEnemyRot(obj.rot ?? 0)))));
  }

  if (kind === "pickup") {
    const holds = objs.filter((o) => itemHoldsFacing(doc, o.pickup));
    // Live: mutate in place so the views show the change while dragging; the undo snapshot
    // is taken before the first mutation and the release commits without a second one.
    const liveSlider = (label, targets, current, spec, set) => {
      let live = false;
      return sliderField(label, current, {
        ...spec,
        onInput: (v) => {
          if (!live) {
            pushUndo();
            live = true;
          }
          for (const obj of targets) set(obj, v);
          markDirty();
          overheadView.draw();
          previewView.draw();
          layoutView.draw();
        },
        onChange: (v) => {
          if (!live) pushUndo();
          live = false;
          for (const obj of targets) {
            set(obj, v);
            clampObject(obj);
          }
          markDirty();
          refreshAll();
        },
      });
    };
    if (holds.length) {
      // Only non-rotating items hold a facing; rotating ones ignore it, so leave them alone.
      const facing = unanimous(holds, (o) => clampEnemyRot(o.rot ?? 0));
      root.appendChild(
        liveSlider(
          "Facing",
          holds,
          facing === undefined ? undefined : facing * 45,
          { min: 0, max: 315, step: 45, unit: "°" },
          (obj, deg) => (obj.rot = clampEnemyRot(Math.round(deg / 45)))
        )
      );
    }
    // Slider position 0..3 = 1x 2x 4x 8x (evenly spaced, not linear in the scale).
    const scaleIdx = (o) => ITEM_SCALES.indexOf(clampItemScale(o.scale ?? (o.big ? 8 : 1)));
    const scaleCur = unanimous(objs, scaleIdx);
    const scaleRow = liveSlider(
      "Scale",
      objs,
      scaleCur,
      { min: 0, max: ITEM_SCALES.length - 1, step: 1, format: (i) => `${ITEM_SCALES[i]}x` },
      (obj, i) => {
        delete obj.big;
        obj.scale = ITEM_SCALES[i];
      }
    );
    scaleRow.title = "Draw larger about the item origin (pickup box is unchanged)";
    root.appendChild(scaleRow);
    const badScale = objs.find((o) => {
      const k = clampItemScale(o.scale ?? (o.big ? 8 : 1));
      return k > 1 && !itemScaleFits(itemMeshFor(doc, o.pickup), k);
    });
    // Props only (a pickup vanishes when taken; a barrel when it blows up). The cooker boxes the
    // placed mesh verts, so scale and facing are included.
    const solidable = objs.filter((o) => !itemMeta(doc, o.pickup).pickup && o.pickup !== "barrel");
    if (solidable.length) {
      const allOn = solidable.every((o) => o.collide === true);
      const f = toggleField("Collide", allOn, () =>
        apply((obj) => {
          if (!solidable.includes(obj)) return;
          if (allOn) delete obj.collide;
          else obj.collide = true;
        })
      );
      f.title = "Block the player and enemies with the bounding box of the item's verts";
      root.appendChild(f);
    }
    if (badScale) {
      const k = clampItemScale(badScale.scale ?? (badScale.big ? 8 : 1));
      const warn = document.createElement("p");
      warn.className = "muted";
      warn.textContent = `Mesh reaches past ${itemScaleMax(k).toFixed(1)} units from its origin: ${k}x overflows the game's 8.8 range and wraps.`;
      root.appendChild(warn);
    }
  }

  if (kind === "enemy") {
    const enTag = unanimous(objs, (o) => o.tag || "");
    root.appendChild(
      field(
        "Tag",
        textInputMixed(enTag, {
          maxLength: MAX_TAG_LEN,
          placeholder: "starts hidden until a Spawn trigger fires",
          onChange: (v) => apply((obj) => (obj.tag = clampTag(v))),
        })
      )
    );
    const btyName = unanimous(objs, (o) => o.bountyName || "");
    root.appendChild(
      field(
        "Bounty name",
        textInputMixed(btyName, {
          maxLength: MAX_BOUNTY_NAME_LEN,
          placeholder: "shown on the DNA rig scan",
          onChange: (v) => apply((obj) => (obj.bountyName = clampBountyName(v))),
        })
      )
    );
    const btyBits = unanimous(objs, (o) => o.bounty | 0);
    const btyRow = field(
      "Bounty (bits)",
      numberInputMixed(btyBits, (n) => apply((obj) => (obj.bounty = clampBounty(n))))
    );
    btyRow.title = "0 = not a bounty. Snaps to 3, 7, 11 ... 1019 (one byte). Scannable with the DNA rig once dead.";
    root.appendChild(btyRow);
    // Per placed enemy. Blank = the enemy type's hp (set on the type in the Enemies tab).
    const hpCur = unanimous(objs, (o) => clampPlacedEnemyHp(o.hp));
    const hpType = unanimous(objs, (o) => o.enemy);
    const hpInp = numberInputMixed(hpCur, (n) => apply((obj) => (obj.hp = clampPlacedEnemyHp(n))));
    hpInp.min = "0";
    hpInp.max = "255";
    if (hpCur === 0) {
      hpInp.value = "";
      hpInp.placeholder = hpType ? String(enemyHp(hpType, doc.enemies)) : "type default";
    }
    const hpRow = field("HP", hpInp);
    hpRow.title = "Game byte 1..255. Blank = the enemy type's hp.";
    root.appendChild(hpRow);
    renderStandPicker(root, objs, apply);
  }

  if (kind === "trigger") {
    const purpose =unanimous(objs, (o) => clampTriggerPurpose(o.purpose));
    root.appendChild(
      field(
        "Purpose",
        selectMixed(
          purpose,
          TRIGGER_PURPOSES.map((p) => ({ value: p, text: TRIGGER_PURPOSE_LABELS[p] })),
          (v) => apply((obj) => (obj.purpose = v))
        )
      )
    );
    if (purpose === "message" || purpose === "terminal" || purpose === "ship") {
      const textCur = unanimous(objs, (o) => o.text || "");
      const row = field(
        "Text",
        textareaMixed(textCur, {
          rows: 3,
          maxLength: MAX_TRIGGER_TEXT,
          placeholder: "Shown while inside",
          onChange: (v) => apply((obj) => (obj.text = clampTriggerText(v))),
        })
      );
      row.classList.add("block");
      root.appendChild(row);
    }
    if (purpose !== undefined && triggerUsesTag(purpose)) {
      const tagCur = unanimous(objs, (o) => o.tag || "");
      root.appendChild(
        field(
          "Tag",
          textInputMixed(tagCur, {
            maxLength: MAX_TAG_LEN,
            placeholder:
              purpose === "elevator"
                ? "every elevator with this tag, or blank for nearest"
                : purpose === "summon"
                  ? "destination tag, or blank for nearest"
                  : purpose === "unhide"
                    ? "hidden door tag"
                    : purpose === "spawn"
                      ? "enemy tag to spawn"
                      : "destination tag",
            onChange: (v) => apply((obj) => (obj.tag = clampTag(v))),
          })
        )
      );
    }
    const enableCur = unanimous(objs, (o) => o.enableTag || "");
    root.appendChild(
      field(
        "Armed by",
        textInputMixed(enableCur, {
          maxLength: MAX_TAG_LEN,
          placeholder: "switch tag (optional)",
          onChange: (v) => apply((obj) => (obj.enableTag = clampTag(v))),
        })
      )
    );
  }

  const switchEnds = kind === "switch" && objs.every((o) => !!o.endLevel);
  if (usesLinkTag(kind) && !switchEnds) {
    const tagCur = unanimous(objs, (o) => o.tag || "");
    root.appendChild(
      field(
        "Tag",
        textInputMixed(tagCur, {
          maxLength: MAX_TAG_LEN,
          placeholder:
            kind === "elevator"
              ? "elevator link"
              : kind === "switch"
                ? "elevator, door, or trigger"
                : "destination tag",
          onChange: (v) => apply((obj) => (obj.tag = clampTag(v))),
        })
      )
    );
  }

  if (kind === "switch") {
    const allOn = objs.every((o) => !!o.shootable);
    root.appendChild(
      toggleField("Shootable", allOn, () => apply((obj) => (obj.shootable = !allOn)))
    );
    const allEnd = objs.every((o) => !!o.endLevel);
    root.appendChild(
      toggleField("End of level", allEnd, () =>
        apply((obj) => {
          if (allEnd) delete obj.endLevel;
          else obj.endLevel = true;
        })
      )
    );
  }

  if (kind === "elevator") {
    const allAuto = objs.every((o) => elevHeightsAuto(o));
    root.appendChild(
      toggleField("Auto heights", allAuto, () =>
        apply((obj) => {
          obj.elevAuto = !allAuto;
          if (!obj.elevAuto) {
            const room = roomById(doc, obj.roomId);
            const floorY = room ? room.y | 0 : 0;
            const stops = elevStopBottoms(doc, { ...obj, elevAuto: true });
            obj.elevLow = stops.dest - floorY;
            obj.elevHigh = stops.home - floorY;
            clampElevHeights(obj);
          }
        })
      )
    );
    const auto = unanimous(objs, (o) => elevHeightsAuto(o));
    if (auto === false) {
      for (const obj of objs) clampElevHeights(obj);
      const lowCur = unanimous(objs, (o) => o.elevLow | 0);
      const highCur = unanimous(objs, (o) => o.elevHigh | 0);
      root.appendChild(
        field(
          "Low (vs room)",
          numberInputMixed(lowCur, (n) =>
            apply((obj) => {
              obj.elevLow = n;
              clampElevHeights(obj);
            })
          )
        )
      );
      root.appendChild(
        field(
          "High (vs room)",
          numberInputMixed(highCur, (n) =>
            apply((obj) => {
              obj.elevHigh = n;
              clampElevHeights(obj);
            })
          )
        )
      );
    }
    const allSlow = objs.every((o) => !!o.elevSlow);
    root.appendChild(
      toggleField("Quarter speed", allSlow, () =>
        apply((obj) => {
          if (allSlow) delete obj.elevSlow;
          else obj.elevSlow = true;
        })
      )
    );
  }

  if (kind === "platform") {
    const allOn = objs.every((o) => o.collide !== false);
    root.appendChild(
      toggleField("Collide", allOn, () => apply((obj) => (obj.collide = !allOn)))
    );
  }

  if (kind !== "room") {
    const roomCur = unanimous(objs, (o) => o.roomId || "");
    const roomSel = selectMixed(roomCur, roomItems(), (v) =>
      apply((obj) => {
        obj.roomId = v || null;
        if (obj.kind === "switch") snapSwitchToRoom(obj, roomById(doc, obj.roomId));
      })
    );
    // Door links are derived from touching geometry; display only.
    if (kind === "doorway") roomSel.disabled = true;
    root.appendChild(field("Room", roomSel));
  }

  if (kind === "doorway") {
    const otherCur = unanimous(objs, (o) => o.otherRoomId || "");
    const otherSel = selectMixed(otherCur, roomItems(), () => {});
    otherSel.disabled = true;
    root.appendChild(field("Other room", otherSel));
    const lockCur = unanimous(objs, (o) => clampDoorLock(o.lockKey));
    root.appendChild(
      field(
        "Lock",
        selectMixed(
          lockCur,
          DOOR_LOCKS.map((t) => ({ value: t, text: DOOR_LOCK_LABELS[t] })),
          (v) => apply((obj) => (obj.lockKey = v))
        )
      )
    );
    const tagForRemote = lockCur !== undefined && doorUsesTag(lockCur);
    const tagForHidden = objs.some((o) => o.hidden);
    if (tagForRemote || tagForHidden) {
      const tagCur = unanimous(objs, (o) => o.tag || "");
      root.appendChild(
        field(
          "Tag",
          textInputMixed(tagCur, {
            maxLength: MAX_TAG_LEN,
            placeholder: tagForRemote ? "destination tag" : "unhide trigger tag",
            onChange: (v) => apply((obj) => (obj.tag = clampTag(v))),
          })
        )
      );
    }
    const typeCur = unanimous(objs, (o) => clampDoorType(o.doorType));
    root.appendChild(
      field(
        "Type",
        selectMixed(
          typeCur,
          doorTypes().map((t) => ({ value: t, text: itemLabel(t) })),
          (v) => apply((obj) => (obj.doorType = v))
        )
      )
    );
    const allHidden = objs.every((o) => !!o.hidden);
    root.appendChild(
      toggleField("Hidden", allHidden, () =>
        apply((obj) => {
          if (allHidden) delete obj.hidden;
          else obj.hidden = true;
        })
      )
    );
    const scaleCur = unanimous(objs, (o) => clampDoorScale(o.doorScale));
    root.appendChild(
      field(
        "Scale",
        selectMixed(
          scaleCur,
          DOOR_SCALES.map((t) => ({ value: String(t), text: DOOR_SCALE_LABELS[t] })),
          (v) =>
            apply((obj) => {
              const floorY = obj.y | 0;
              obj.doorScale = clampDoorScale(v);
              assignDoorRooms(doc, obj, roomById(doc, obj.roomId));
              obj.y = floorY;
            })
        )
      )
    );
  }

  const sizeP = document.createElement("p");
  sizeP.className = "muted";
  const sizeStr = unanimous(objs, (o) => `${o.sx}×${o.sy}×${o.sz}`);
  if (sizeStr === undefined) {
    sizeP.textContent = "Size mixed";
  } else {
    sizeP.textContent = KINDS[kind].fixed ? `Fixed size ${sizeStr}` : `Size ${sizeStr}`;
  }
  root.appendChild(sizeP);

  if (kind === "crate") {
    const allEdges = objs.every((o) => !!o.allEdges);
    root.appendChild(
      toggleField("All edges", allEdges, () =>
        apply((obj) => {
          if (allEdges) delete obj.allEdges;
          else obj.allEdges = true;
        })
      )
    );
    const allPlayerOnly = objs.every((o) => !!o.playerOnly);
    const po = toggleField("Player only", allPlayerOnly, () =>
      apply((obj) => {
        if (allPlayerOnly) delete obj.playerOnly;
        else obj.playerOnly = true;
      })
    );
    po.title = "Not drawn in the game; blocks and carries the player and enemies, but not shots or sight";
    root.appendChild(po);
  }

  if (kind === "slope") {
    root.appendChild(rotateRow(() => apply((obj) => cycleSlopeOrient(obj))));
    const allBottom = objs.every((o) => !!((o.flags | 0) & SLOPE_FLAG_BOTTOM));
    const allTop = objs.every((o) => !!((o.flags | 0) & SLOPE_FLAG_TOP));
    root.appendChild(
      toggleField("Bottom", allBottom, () =>
        apply((obj) => {
          if (allBottom) obj.flags = (obj.flags | 0) & ~SLOPE_FLAG_BOTTOM;
          else obj.flags = (obj.flags | 0) | SLOPE_FLAG_BOTTOM;
        })
      )
    );
    root.appendChild(
      toggleField("Top", allTop, () =>
        apply((obj) => {
          if (allTop) obj.flags = (obj.flags | 0) & ~SLOPE_FLAG_TOP;
          else obj.flags = (obj.flags | 0) | SLOPE_FLAG_TOP;
        })
      )
    );
  }
}

function renderInspector() {
  const root = document.getElementById("right-editors");
  root.innerHTML = "";
  if (editorMode === "items") {
    const h = document.createElement("h2");
    h.textContent = "Item";
    root.appendChild(h);
    if (!doc.items) doc.items = {};
    if (!doc.items[itemMeshKey]) doc.items[itemMeshKey] = { verts: [], lines: [] };
    const nameInp = document.createElement("input");
    nameInp.type = "text";
    nameInp.maxLength = ITEM_NAME_MAX;
    nameInp.value = itemLabel(itemMeshKey);
    nameInp.spellcheck = false;
    nameInp.title = DOOR_MESH_KEYS.includes(itemMeshKey)
      ? "Editor name"
      : "Name shown here and in game (\"You got the ...\")";
    nameInp.addEventListener("change", () => {
      nameInp.value = renameItem(nameInp.value);
    });
    root.appendChild(field("Name", nameInp));
    const stats = itemMeshStats(doc.items[itemMeshKey]);
    const p = document.createElement("p");
    p.className = stats.over ? "error" : "muted";
    p.textContent = `${stats.nv} verts · ${stats.ne} lines · unique X ${stats.nx}/${ITEM_MAX_UNIQUE} · unique Z ${stats.nz}/${ITEM_MAX_UNIQUE} · ~${stats.bytes} B · ${itemMeta(doc, itemMeshKey).perMap ? "per map" : `page ${itemPagePlan(doc).pageOf[itemMeshKey] ?? 0}`}`;
    root.appendChild(p);
    if (itemMeshKey !== "boost pack" && !doc.items[itemMeshKey].verts.length && !doc.items[itemMeshKey].spheres?.length) {
      const f = document.createElement("p");
      f.className = "muted";
      f.textContent = DOOR_MESH_KEYS.includes(itemMeshKey)
        ? "Empty — falls back to Tech."
        : "Empty — falls back to boost pack.";
      root.appendChild(f);
    }
    const sel = itemView.selection();
    const row = document.createElement("div");
    row.className = "btn-row";
    const addV = document.createElement("button");
    addV.type = "button";
    addV.textContent = "Add Vert";
    addV.title = "V";
    addV.addEventListener("click", () => itemView.addVertAtOrigin());
    const addL = document.createElement("button");
    addL.type = "button";
    addL.textContent = "Add Line";
    addL.title = "L";
    addL.disabled = sel.verts.length !== 2;
    addL.addEventListener("click", () => itemView.addLineFromSelection());
    const copy = document.createElement("button");
    copy.type = "button";
    copy.textContent = "Copy";
    copy.title = "Ctrl+C — verts plus connected edges";
    copy.disabled = !sel.verts.length && !sel.lines.length;
    copy.addEventListener("click", () => itemView.copySelection());
    const paste = document.createElement("button");
    paste.type = "button";
    paste.textContent = "Paste";
    paste.title = "Ctrl+V — skipped if it would exceed counts";
    paste.disabled = !itemView.hasClipboard();
    paste.addEventListener("click", () => itemView.pasteSelection());
    const del = document.createElement("button");
    del.type = "button";
    del.className = "danger";
    del.textContent = "Delete";
    del.disabled = !sel.verts.length && !sel.lines.length;
    del.addEventListener("click", () => itemView.deleteSelection());
    row.append(addV, addL, copy, paste, del);
    root.appendChild(row);
    const hint = document.createElement("p");
    hint.className = "muted";
    hint.textContent = "Grid −4…4 · origin at 0,0,0 · Add Vert places at origin · Ctrl-drag a vertex to extrude a copy with a line · drop a vertex on another to merge · M merges the selected verts at their centre.";
    root.appendChild(hint);
    buildItemFlags(root, itemMeshKey);
    buildItemSpheres(root, itemMeshKey);
    buildIconEditor(root, itemMeshKey);
    return;
  }
  if (editorMode === "font") {
    renderFontInspector(root);
    return;
  }
  if (editorMode === "sprites") {
    renderSpritesInspector(root);
    return;
  }
  if (editorMode === "cutscene") {
    renderCutsceneInspector(root);
    return;
  }
  if (editorMode === "layout") {
    const objs = selectedLayoutObjects();
    const h = document.createElement("h2");
    const kind = objs.length ? unanimous(objs, (o) => o.kind) : undefined;
    if (objs.length > 1 && kind === undefined) {
      h.textContent = "Inspector";
      root.appendChild(h);
      appendMixedKindStub(root, objs);
      return;
    }
    if (!objs.length) {
      h.textContent = "Inspector";
      root.appendChild(h);
      const map = activeMap(doc);
      const p = document.createElement("p");
      p.className = "muted";
      p.textContent = `Map ${doc.activeLevel}. Select an object or drag one from the palette.`;
      root.appendChild(p);
      const nameInp = document.createElement("input");
      nameInp.type = "text";
      nameInp.maxLength = MAX_NAME_LEN;
      nameInp.value = map.name || "";
      nameInp.placeholder = "Display name";
      nameInp.addEventListener("change", () => {
        pushUndo();
        map.name = clampName(nameInp.value);
        markDirty();
        refreshAll();
      });
      root.appendChild(field("Name", nameInp));
      const verbInp = document.createElement("input");
      verbInp.type = "text";
      verbInp.maxLength = MAX_VERB_LEN;
      verbInp.value = map.enterVerb || "";
      verbInp.placeholder = "entering";
      verbInp.title = 'Printed above the map name on the enter card instead of "entering" (e.g. "docking at", "landing on").';
      verbInp.addEventListener("change", () => {
        pushUndo();
        map.enterVerb = clampVerb(verbInp.value);
        markDirty();
        refreshAll();
      });
      root.appendChild(field("Enter text", verbInp));
      // Ambient tune: packed into this map by tools/genmap.py, played on POKEY channel 4.
      const tuneSel = document.createElement("select");
      const tuneNone = document.createElement("option");
      tuneNone.value = "";
      tuneNone.textContent = "(none)";
      tuneSel.appendChild(tuneNone);
      for (const t of TUNES) {
        const opt = document.createElement("option");
        opt.value = t.name;
        opt.textContent = t.name;
        opt.title = t.about;
        tuneSel.appendChild(opt);
      }
      tuneSel.value = clampTune(map.tune);
      tuneSel.title = "Ambient tune for this map. Library: tools/genambient.py.";
      const tunePlay = document.createElement("button");
      tunePlay.type = "button";
      tunePlay.className = "toggle";
      const tuneNote = document.createElement("p");
      tuneNote.className = "muted tune-note";
      const syncTune = () => {
        const t = tuneByName(tuneSel.value);
        const on = tunePreview.playing && !!t && tunePreview.name === t.name;
        tunePlay.textContent = on ? "Stop" : "Play";
        tunePlay.classList.toggle("active", on);
        tunePlay.disabled = !t;
        tuneNote.textContent = t
          ? `${t.about} · ${t.secs} s loop · ${tuneBytes(t.name)} bytes of map`
          : "No tune: channel 4 stays silent on this map.";
      };
      tuneSel.addEventListener("change", () => {
        pushUndo();
        map.tune = clampTune(tuneSel.value);
        markDirty();
        // Auditioning: a new pick replaces the one that is playing.
        if (tunePreview.playing) {
          if (map.tune) tunePreview.play(map.tune);
          else tunePreview.stop();
        }
        refreshAll();
      });
      tunePlay.addEventListener("click", () => {
        const t = tuneByName(tuneSel.value);
        if (tunePreview.playing && t && tunePreview.name === t.name) tunePreview.stop();
        else if (t) tunePreview.play(t.name);
        syncTune();
      });
      syncTune();
      const tuneRow = document.createElement("div");
      tuneRow.className = "tune-row";
      tuneRow.append(tuneSel, tunePlay);
      root.appendChild(field("Tune", tuneRow));
      root.appendChild(tuneNote);
      const physField =(label, key, clamp, min, max, def, step, title) => {
        const inp = document.createElement("input");
        inp.type = "number";
        inp.min = String(min);
        inp.max = String(max);
        inp.step = String(step);
        inp.value = String(map[key]);
        inp.title = `${title} Default ${def}.`;
        inp.addEventListener("change", () => {
          pushUndo();
          map[key] = clamp(inp.value);
          inp.value = String(map[key]);
          markDirty();
          redrawJump();
          layoutView.draw();
        });
        inp.addEventListener("input", () => redrawJump());
        root.appendChild(field(label, inp));
        return inp;
      };
      let redrawJump = () => {};
      const jumpInp = physField(
        "Jump (u/s)",
        "jumpSpeed",
        clampJumpSpeed,
        0,
        JUMP_SPEED_MAX,
        DEFAULT_JUMP_SPEED,
        0.5,
        "Upward speed at takeoff, units/s (player is 4 high)."
      );
      const gravInp = physField(
        "Gravity (u/s²)",
        "gravity",
        clampGravity,
        1,
        GRAVITY_MAX,
        DEFAULT_GRAVITY,
        1,
        "Downward acceleration, units/s². Jumps and ledge falls."
      );
      const jumpCanvas = document.createElement("canvas");
      jumpCanvas.className = "jump-graph";
      jumpCanvas.width = JUMP_GRAPH_W;
      jumpCanvas.height = JUMP_GRAPH_H;
      const jumpStats = document.createElement("p");
      jumpStats.className = "muted jump-stats";
      root.append(jumpCanvas, jumpStats);
      redrawJump = () => {
        const arc = drawJumpGraph(jumpCanvas, jumpInp.value, gravInp.value);
        jumpStats.textContent =
          `apex ${arc.apex.toFixed(1)} · range ${arc.range.toFixed(1)} · air ${arc.time.toFixed(2)} s` +
          ` · flat ground, walking speed`;
      };
      redrawJump();
      const openStats = mapStats(doc);
      const propLine = document.createElement("p");
      propLine.className = openStats.overProps ? "error" : "muted";
      propLine.textContent = openStats.overProps
        ? mapPropWarning(doc.activeLevel, activeMap(doc).name || doc.activeLevel, openStats.props)
        : `Map props ${openStats.props.length}/${ITEM_MAP_SLOTS}${openStats.props.length ? `: ${openStats.props.map(itemLabel).join(", ")}` : ""}`;
      root.appendChild(propLine);
      for (const row of mapKindStatRows(openStats)) {
        const line = document.createElement("div");
        line.className = "field level-stat";
        const label = document.createElement("span");
        label.textContent = row.label;
        const val = document.createElement("span");
        val.textContent = String(row.n);
        line.append(label, val);
        root.appendChild(line);
      }
      return;
    }
    h.textContent = layoutInspectorTitle(objs);
    root.appendChild(h);
    renderLayoutObjectFields(root, objs);
    return;
  }

  const e = activeEnemy();
  const h = document.createElement("h2");
  h.textContent = e.name;
  root.appendChild(h);

  const hpInp = document.createElement("input");
  hpInp.type = "number";
  hpInp.min = "1";
  hpInp.max = "255";
  hpInp.step = "1";
  hpInp.value = String(clampEnemyHp(e.hp, e.name));
  hpInp.title = "Hit points loaded for this type";
  hpInp.addEventListener("change", () => {
    pushUndo();
    e.hp = clampEnemyHp(hpInp.value, e.name);
    hpInp.value = String(e.hp);
    markDirty();
    buildPalette();
    refreshAll();
  });
  const painInp = document.createElement("input");
  painInp.type = "number";
  painInp.min = "0";
  painInp.max = "255";
  painInp.step = "1";
  painInp.value = String(clampEnemyPainChance(e.painChance, e.name));
  painInp.title = "Flinch when the roll is below this";
  painInp.addEventListener("change", () => {
    pushUndo();
    e.painChance = clampEnemyPainChance(painInp.value, e.name);
    painInp.value = String(e.painChance);
    markDirty();
    refreshAll();
  });
  const blockInp = document.createElement("input");
  blockInp.type = "number";
  blockInp.min = "0";
  blockInp.max = String(ENEMY_BLOCK_R_MAX);
  blockInp.step = "1";
  blockInp.value = String(clampEnemyBlockR(e.blockR));
  blockInp.title = "Player collision radius in cells: blocks a (2R+1)-cell square";
  blockInp.addEventListener("change", () => {
    pushUndo();
    e.blockR = clampEnemyBlockR(blockInp.value);
    blockInp.value = String(e.blockR);
    markDirty();
    refreshAll();
  });
  const statRow = document.createElement("div");
  statRow.className = "field-pair";
  statRow.append(field("Hit points", hpInp), field("Pain chance", painInp));
  root.appendChild(statRow);
  const blockRow = document.createElement("div");
  blockRow.className = "field-pair";
  blockRow.append(field("Block radius", blockInp));
  root.appendChild(blockRow);

  const ghostSel = document.createElement("select");
  ghostSel.title = "Editor-only reference prop drawn at the root. Not exported.";
  const ghostNone = document.createElement("option");
  ghostNone.value = "";
  ghostNone.textContent = "None";
  ghostSel.appendChild(ghostNone);
  for (const key of itemKeys()) {
    const o = document.createElement("option");
    o.value = key;
    o.textContent = itemLabel(key);
    ghostSel.appendChild(o);
  }
  ghostSel.value = itemKeys().includes(e.ghostItem) ? e.ghostItem : "";
  ghostSel.addEventListener("change", () => {
    pushUndo();
    if (ghostSel.value) e.ghostItem = ghostSel.value;
    else delete e.ghostItem;
    markDirty();
    refreshAll();
  });
  const ghostRow = document.createElement("div");
  ghostRow.className = "field-pair";
  ghostRow.append(field("Ghost item", ghostSel));
  root.appendChild(ghostRow);

  const timeline = getTimeline(e);
  const spriteEnemy = enemyHasSprites(e);
  const hasStick = !!stickClipFor(e, activeTimelineClip());
  if (timeline.length) {
    if (clipIndex >= timeline.length) clipIndex = 0;
    const clip = activeTimelineClip() || timeline[0];
    frameLocal = Math.max(0, Math.min(frameLocal, clip.len - 1));
  }

  const listLbl = document.createElement("h2");
  listLbl.textContent = "CLIPS";
  root.appendChild(listLbl);
  if (timeline.length) {
    const ul = document.createElement("ul");
    ul.className = "export-clip-list";
    timeline.forEach((c, i) => {
      const li = document.createElement("li");
      const box = document.createElement("input");
      box.type = "checkbox";
      box.checked = clipIsExported(e, c.name);
      box.title = "Export this clip";
      box.addEventListener("change", () => {
        pushUndo();
        setClipExported(e, c.name, box.checked);
        markDirty();
        refreshAll();
      });
      const nameBtn = document.createElement("button");
      nameBtn.type = "button";
      nameBtn.className = "frame-name" + (i === clipIndex ? " current" : "");
      nameBtn.textContent = c.name;
      nameBtn.addEventListener("click", () => {
        clipIndex = i;
        frameLocal = 0;
        applyFrameLocal();
        markUi();
        refreshAll();
      });
      const len = document.createElement("span");
      len.className = "export-clip-len";
      len.textContent = String(c.len);
      li.append(box, nameBtn, len);
      ul.appendChild(li);
    });
    if (spriteEnemy) {
      const li = document.createElement("li");
      const add = document.createElement("button");
      add.type = "button";
      add.className = "frame-name clip-add";
      add.textContent = "+";
      const full = e.clips.filter((c) => c.standVar).length >= STAND_VAR_MAX;
      add.disabled = full;
      add.title = full
        ? `At most ${STAND_VAR_MAX} stand animations`
        : "Add a stand animation (picked per placed enemy, used in no-combat rooms)";
      add.addEventListener("click", () => addStandVariant(e));
      li.appendChild(add);
      ul.appendChild(li);
    }
    root.appendChild(ul);
  }
  const packed = packedPoseBytes(e);
  const mem = document.createElement("p");
  mem.className = "muted anim-mem";
  mem.classList.toggle("error", packed.bytes > ENEMY_POSE_MAX);
  mem.title = "Packed pose PRG: 2 + logical map + stored gx/gy/gz. Clip tables are in GAME.";
  mem.textContent = formatPackedPoseMem(packed);
  root.appendChild(mem);

  if (timeline.length) {
    const clip = activeTimelineClip() || timeline[0];

    const transport = document.createElement("div");
    transport.className = "anim-transport";
    const slider = document.createElement("input");
    slider.id = "anim-frame-slider";
    slider.type = "range";
    slider.min = "0";
    slider.max = String(Math.max(0, clip.len - 1));
    slider.value = String(frameLocal);
    slider.addEventListener("input", () => {
      frameLocal = Number(slider.value) | 0;
      applyFrameLocal();
      markUi();
      syncPlayUi();
    });
    transport.appendChild(slider);

    const playRow = document.createElement("div");
    playRow.className = "btn-row anim-transport-btns";
    const playBtn = document.createElement("button");
    playBtn.id = "btn-anim-play";
    playBtn.type = "button";
    playBtn.textContent = animPlaying ? "Pause" : "Play";
    if (animPlaying) playBtn.className = "active";
    playBtn.addEventListener("click", toggleAnimPlay);
    const loopBtn = document.createElement("button");
    loopBtn.id = "btn-anim-loop";
    loopBtn.type = "button";
    loopBtn.className = "toggle";
    loopBtn.textContent = "Loop";
    if (animLoop) loopBtn.classList.add("active");
    loopBtn.addEventListener("click", () => {
      animLoop = !animLoop;
      updateLoopButton();
    });
    const frameNum = document.createElement("span");
    frameNum.id = "anim-frame-num";
    frameNum.className = "anim-frame-num";
    frameNum.textContent = String(frameLocal);
    playRow.append(playBtn, loopBtn, frameNum);
    if (spriteEnemy) {
      const spriteSel = document.createElement("select");
      spriteSel.title = "Backing sprite";
      const choices = spriteChoices(e);
      const current = frameSpriteLetter(e) || choices[0] || "A";
      if (!choices.includes(current)) choices.unshift(current);
      for (const letter of choices) {
        const opt = document.createElement("option");
        opt.value = letter;
        opt.textContent = letter;
        if (letter === current) opt.selected = true;
        spriteSel.appendChild(opt);
      }
      spriteSel.addEventListener("change", () => setFrameSprite(e, spriteSel.value));
      playRow.append(spriteSel);
    }
    transport.appendChild(playRow);
    if (spriteEnemy) {
      const editRow = document.createElement("div");
      editRow.className = "btn-row anim-transport-btns";
      const addBtn = document.createElement("button");
      addBtn.type = "button";
      addBtn.textContent = "Add";
      addBtn.addEventListener("click", () => addSpriteFrame(e));
      const remBtn = document.createElement("button");
      remBtn.type = "button";
      remBtn.textContent = "Remove";
      remBtn.addEventListener("click", () => removeSpriteFrame(e));
      const copyBtn = document.createElement("button");
      copyBtn.type = "button";
      copyBtn.textContent = "Copy";
      copyBtn.addEventListener("click", () => copyFramePose(e));
      const pasteBtn = document.createElement("button");
      pasteBtn.type = "button";
      pasteBtn.textContent = "Paste";
      pasteBtn.addEventListener("click", () => pasteFramePose(e));
      const avgBtn = document.createElement("button");
      avgBtn.type = "button";
      avgBtn.textContent = "Average";
      avgBtn.title = "Write the midpoint of the frames on either side into this frame";
      avgBtn.addEventListener("click", () => averageNeighborFrames(e));
      editRow.append(addBtn, remBtn, copyBtn, pasteBtn, avgBtn);
      transport.appendChild(editRow);
    }
    const fitRow = document.createElement("div");
    fitRow.className = "btn-row anim-transport-btns";
    const fitBtn = document.createElement("button");
    fitBtn.type = "button";
    fitBtn.textContent = "Fit";
    fitBtn.title =
      "Resize every bone in this frame to its length in stand frame 1, rounded to the grid. " +
      "Bone directions are kept; each limb moves with the bone it hangs from. " +
      "Shift+drag and Alt+drag a vertex hold that length while posing.";
    fitBtn.disabled = !standRefFrame(e);
    fitBtn.addEventListener("click", () => fitFrameBones(e));
    fitRow.append(fitBtn);
    transport.appendChild(fitRow);
    root.appendChild(transport);
    renderStandVarName(root, e, clip);
    renderClipSoundFields(root, e, clip);
  }

  const counts = document.createElement("p");
  counts.className = "muted";
  const clip = activeTimelineClip() || (e.clips?.length ? clipForFrame(e.clips, frameIndex) : null);
  const stick = stickClipFor(e, clip);
  const stickFrame = stick ? stick.start + frameLocal : 0;
  const height = frameHeight(e.frames[stickFrame] || e.frames[0]);
  const nvShow = stickCount(e);
  const weapon = clampWeaponVert(e.weaponVert ?? WEAPON_VERT, nvShow);
  counts.textContent = `${nvShow} verts · ${e.lines.length} lines · height ${height} · weapon ${weapon}`;
  root.appendChild(counts);

  if (hasStick && selectedVerts.length === 1) {
    const vi = selectedVerts[0];
    const v = e.frames[stickFrame][vi];
    const clamp = clampVertFor(e);
    const lim = vertLimitFor(e);
    const lo = VERT_MIN / 4;
    const setC = (k, val) => {
      pushUndo();
      v[k] = clamp(val);
      markDirty();
      refreshAll();
    };
    const xyz = vec3Field(`Vertex ${vi}`, [
      { axis: "x", value: v.x, onChange: (n) => setC("x", n), min: lo, max: lim, step: 0.25 },
      { axis: "y", value: v.y, onChange: (n) => setC("y", n), min: lo, max: lim, step: 0.25 },
      { axis: "z", value: v.z, onChange: (n) => setC("z", n), min: lo, max: lim, step: 0.25 },
    ]);
    xyz.classList.add("vert-xyz");
    root.appendChild(xyz);
    const wbtn = document.createElement("button");
    wbtn.type = "button";
    wbtn.textContent = "Weapon tip";
    wbtn.title = "Muzzle sprite tracks this vertex";
    wbtn.classList.toggle("active", weapon === vi);
    wbtn.addEventListener("click", () => {
      if ((e.weaponVert | 0) === vi) return;
      pushUndo();
      e.weaponVert = vi;
      markDirty();
      refreshAll();
    });
    root.appendChild(wbtn);
  }

  if (hasStick) buildEnemySpheres(root, e, nvShow);

  if (enemyHasSprites(e)) renderEnemyRefs(root, e);
  else renderDoomSource(root, e);
}

/**
 * Anim tab: up to ENEMY_MAX_SPHERES screen circles per enemy type, each centred on a vertex so
 * it follows every frame. Drawn by enemy_spheres (src/item_xf.asm).
 */
function buildEnemySpheres(root, e, nv) {
  const list = e.spheres || [];
  const h = document.createElement("h3");
  h.textContent = "Spheres";
  root.appendChild(h);
  const edit = (fn) => {
    pushUndo();
    const next = (e.spheres || []).map((s) => ({ ...s }));
    fn(next);
    const clean = parseEnemySpheres(next, nv);
    if (clean.length) e.spheres = clean;
    else delete e.spheres;
    markDirty();
    refreshAll();
  };
  list.forEach((s, i) => {
    const sel = document.createElement("select");
    for (let vi = 0; vi < nv; vi++) {
      const opt = document.createElement("option");
      opt.value = String(vi);
      opt.textContent = `v${vi}`;
      sel.appendChild(opt);
    }
    sel.value = String(s.vert);
    sel.addEventListener("change", () => edit((a) => (a[i].vert = Number(sel.value))));
    root.appendChild(field(`Vertex ${i + 1}`, sel));
    root.appendChild(
      field(`Radius ${i + 1}`, numInput(s.r, (v) => edit((a) => (a[i].r = v)), ENEMY_SPHERE_R_MIN, ENEMY_SPHERE_R_MAX, 0.25))
    );
    const rm = document.createElement("button");
    rm.type = "button";
    rm.className = "danger";
    rm.textContent = `Remove sphere ${i + 1}`;
    rm.addEventListener("click", () => edit((a) => a.splice(i, 1)));
    root.appendChild(rm);
  });
  const add = document.createElement("button");
  add.type = "button";
  add.textContent = "Add Sphere";
  add.disabled = list.length >= ENEMY_MAX_SPHERES || nv <= 0;
  add.title = `Up to ${ENEMY_MAX_SPHERES}; follows the selected vertex across every frame`;
  add.addEventListener("click", () =>
    edit((a) => a.push({ vert: selectedVerts.length ? selectedVerts[0] : 0, r: 2 }))
  );
  root.appendChild(add);
  const hint = document.createElement("p");
  hint.className = "muted";
  hint.textContent =
    "Drawn as a circle facing the camera centred on its vertex across all frames. Radius is in anim units, 0.25 steps; drag the circle edge in the 3D view to resize.";
  root.appendChild(hint);
}

function poseVertCount(e) {
  let n = 0;
  const frames = e?.frames;
  if (!Array.isArray(frames)) return 0;
  for (const fr of frames) {
    if (Array.isArray(fr) && fr.length > n) n = fr.length;
  }
  return n;
}

function spriteChoices(e) {
  const prefix = spritePrefixFor(e);
  const fromWad = spriteLetters(doomSprites, prefix);
  if (fromWad.length) return fromWad;
  const set = [];
  for (const c of e?.clips || []) {
    for (const s of c.sprites || []) if (!set.includes(s)) set.push(s);
  }
  set.sort();
  return set.length ? set : ["A"];
}

function frameSpriteLetter(e) {
  const clip = clipForFrame(e?.clips, frameIndex);
  if (!clip?.sprites) return null;
  return clip.sprites[frameIndex - clip.start] || null;
}

function currentSpriteClip(e) {
  const clip = clipForFrame(e?.clips, frameIndex);
  if (!clip?.sprites) return null;
  return { clip, local: frameIndex - clip.start };
}

function addSpriteFrame(e) {
  const hit = currentSpriteClip(e);
  if (!hit || !e.frames?.[frameIndex]) return;
  pushUndo();
  const pose = e.frames[frameIndex].map((v) => ({ x: v.x, y: v.y, z: v.z }));
  const letter = hit.clip.sprites[hit.local] || "A";
  e.frames.splice(frameIndex + 1, 0, pose);
  hit.clip.sprites.splice(hit.local + 1, 0, letter);
  hit.clip.len = (hit.clip.len | 0) + 1;
  for (const c of e.clips) if ((c.start | 0) > (hit.clip.start | 0)) c.start = (c.start | 0) + 1;
  frameLocal = hit.local + 1;
  applyFrameLocal();
  markDirty();
  refreshAll();
}

function removeSpriteFrame(e) {
  const hit = currentSpriteClip(e);
  if (!hit || (hit.clip.len | 0) <= 1) return;
  pushUndo();
  e.frames.splice(frameIndex, 1);
  hit.clip.sprites.splice(hit.local, 1);
  hit.clip.len = (hit.clip.len | 0) - 1;
  for (const c of e.clips) if ((c.start | 0) > (hit.clip.start | 0)) c.start = (c.start | 0) - 1;
  if (frameLocal >= hit.clip.len) frameLocal = hit.clip.len - 1;
  applyFrameLocal();
  markDirty();
  refreshAll();
}

function copyFramePose(e) {
  const fr = e?.frames?.[frameIndex];
  if (!fr) return;
  framePoseClip = fr.map((v) => ({ x: v.x, y: v.y, z: v.z }));
  setStatus(`Copied frame ${frameLocal}`);
}

function pasteFramePose(e) {
  const fr = e?.frames?.[frameIndex];
  if (!fr || !framePoseClip) {
    setStatus("Nothing to paste", true);
    return;
  }
  pushUndo();
  const n = Math.min(fr.length, framePoseClip.length);
  for (let i = 0; i < n; i++) {
    fr[i].x = framePoseClip[i].x;
    fr[i].y = framePoseClip[i].y;
    fr[i].z = framePoseClip[i].z;
  }
  markDirty();
  refreshAll();
}

function setFrameSprite(e, letter) {
  const hit = currentSpriteClip(e);
  if (!hit) return;
  pushUndo();
  hit.clip.sprites[hit.local] = String(letter || "A").slice(0, 1);
  markDirty();
  refreshAll();
}

function fitFrameBones(e) {
  const fi = animView.opts.getFrame();
  // Dry run on a copy so a no-op Fit leaves no undo step.
  const frames = (e.frames || []).map((f, i) => (i === fi && Array.isArray(f) ? structuredClone(f) : f));
  const moved = fitBonesToStand({ ...e, frames }, fi);
  if (moved < 0) {
    setStatus("Fit needs a stand clip", true);
    return;
  }
  if (!moved) {
    setStatus("Bones already match stand frame 1");
    return;
  }
  pushUndo();
  fitBonesToStand(e, fi);
  markDirty();
  refreshAll();
  setStatus(`Fit: ${moved} vert${moved === 1 ? "" : "s"} moved to stand frame 1 bone lengths`);
}

function averageNeighborFrames(e) {
  const hit = currentSpriteClip(e);
  const len = hit?.clip.len | 0;
  if (!hit || len < 1) return;
  const start = hit.clip.start | 0;
  const prev = e.frames[start + ((hit.local - 1 + len) % len)];
  const next = e.frames[start + ((hit.local + 1) % len)];
  const cur = e.frames[frameIndex];
  if (!prev || !next || !cur) return;
  pushUndo();
  const n = Math.min(cur.length, prev.length, next.length);
  for (let i = 0; i < n; i++) {
    const clamp = clampVertFor(e);
    cur[i].x = clamp((prev[i].x + next[i].x) / 2);
    cur[i].y = clamp((prev[i].y + next[i].y) / 2);
    cur[i].z = clamp((prev[i].z + next[i].z) / 2);
  }
  markDirty();
  refreshAll();
}

function padSpriteJoints(e) {
  if (!e.mdlRig) e.mdlRig = { jointVerts: [] };
  if (!Array.isArray(e.mdlRig.jointVerts)) e.mdlRig.jointVerts = [];
  const nv = e.frames[0]?.length || 0;
  while (e.mdlRig.jointVerts.length < nv) e.mdlRig.jointVerts.push([]);
  e.verts = nv;
}

function addSpriteVert(e) {
  const nv = stickCount(e);
  if (nv >= SPRITE_MAX_VERTS) {
    setStatus(`Vertex cap (${SPRITE_MAX_VERTS})`, true);
    return;
  }
  pushUndo();
  for (const fr of e.frames) fr.push({ x: 0, y: 0, z: 0 });
  padSpriteJoints(e);
  selectedVerts = [nv];
  selectedLines = [];
  markDirty();
  refreshAll();
}

/**
 * Ctrl-drag extrude in the stick views: for each index, a new vertex at its position in every
 * frame, joined to it by a line. The copies become the selection. Opens an undo gesture the
 * caller's drag closes. Returns the new indices (same order), or null when not allowed.
 */
function extrudeStickVerts(indices) {
  const e = activeEnemy();
  if (!enemyHasSprites(e)) {
    setStatus("Ctrl-drag extrude is for sprite enemies; use V to bind a vertex", true);
    return null;
  }
  const nv = stickCount(e);
  const src = [...new Set(indices)].filter((i) => i >= 0 && i < nv);
  if (!src.length) return null;
  if (nv + src.length > SPRITE_MAX_VERTS) {
    setStatus(`Vertex cap (${SPRITE_MAX_VERTS})`, true);
    return null;
  }
  if (e.lines.length + src.length > SPRITE_MAX_LINES) {
    setStatus(`Line cap (${SPRITE_MAX_LINES})`, true);
    return null;
  }
  beginUndo();
  for (const fr of e.frames) {
    for (const i of src) {
      const v = fr[i] || { x: 0, y: 0, z: 0 };
      fr.push({ x: v.x, y: v.y, z: v.z });
    }
  }
  const made = src.map((i, k) => {
    e.lines.push([i, nv + k]);
    return nv + k;
  });
  padSpriteJoints(e);
  selectedVerts = made.slice();
  selectedLines = [];
  markDirty();
  markUi();
  refreshPanels();
  return indices.map((i) => made[src.indexOf(i)] ?? -1);
}

function copySpriteSelection() {
  const e = activeEnemy();
  const nv = stickCount(e);
  const idxs = selectedVerts.filter((i) => i >= 0 && i < nv);
  if (!idxs.length) {
    setStatus("Nothing selected", true);
    return;
  }
  const map = new Map(idxs.map((i, n) => [i, n]));
  const fr = e.frames[frameIndex];
  const verts = idxs.map((i) => ({ x: fr[i].x, y: fr[i].y, z: fr[i].z }));
  const lines = [];
  for (const [a, b] of e.lines) {
    if (map.has(a) && map.has(b)) lines.push([map.get(a), map.get(b)]);
  }
  spriteSelClip = { verts, lines };
  setStatus(`Copied ${verts.length} vert${verts.length === 1 ? "" : "s"}`);
}

function pasteSpriteSelection() {
  const e = activeEnemy();
  if (!spriteSelClip?.verts.length) {
    setStatus("Nothing to paste", true);
    return;
  }
  const nv = stickCount(e);
  if (nv + spriteSelClip.verts.length > SPRITE_MAX_VERTS) {
    setStatus(`Vertex cap (${SPRITE_MAX_VERTS})`, true);
    return;
  }
  if (e.lines.length + spriteSelClip.lines.length > SPRITE_MAX_LINES) {
    setStatus(`Line cap (${SPRITE_MAX_LINES})`, true);
    return;
  }
  pushUndo();
  for (const fr of e.frames) {
    for (const v of spriteSelClip.verts) fr.push({ x: v.x + 2, y: v.y, z: v.z });
  }
  for (const [a, b] of spriteSelClip.lines) e.lines.push([nv + a, nv + b]);
  padSpriteJoints(e);
  selectedVerts = spriteSelClip.verts.map((_, i) => nv + i);
  selectedLines = [];
  markDirty();
  refreshAll();
}

function stickCount(e) {
  if (enemyHasSprites(e)) return poseVertCount(e) || (e?.verts | 0);
  const joints = e.mdlRig?.jointVerts;
  if (Array.isArray(joints)) return joints.length;
  return poseVertCount(e);
}

function animHintText() {
  const e = activeEnemy();
  if (enemyHasSprites(e) && bindJoint >= 0) {
    return `Binding vertex ${bindJoint}: click or box-select mesh verts · Shift add · Esc / Done stops · F focus · RMB orbit`;
  }
  if (enemyHasSprites(e)) {
    const wire = stickWireOn ? "Space hide wireframe" : "Space show wireframe";
    return `Left/front drag the on-screen axes · Ctrl+drag a vert or the axes extrudes new verts + lines · Shift/Alt+drag vert keeps stand bone length (Shift slides, Alt swings) · ${wire} · perspective orbits · V add vert · L add line · M merge to centre · Del delete · Ctrl+C/V selection · Add/Remove frames · [ ] frames`;
  }
  if (pendingBind) {
    return "Box-select mesh verts · Shift add · V done · Esc cancels · F focus · RMB orbit";
  }
  return "LMB select verts or a line · Shift add · Shift/Alt+drag vert keeps stand bone length (Shift slides, Alt swings) · V bind · L add line · M merge to centre · Del delete · [ ] frames · F focus · MMB pan · Alt+LMB (off a vert) / RMB orbit · Alt+RMB zoom";
}

function updateAnimHint() {
  if (editorMode !== "anim") return;
  const hint = document.getElementById("hint");
  if (!hint) return;
  hint.textContent = animHintText();
}

function stageMeshBind(indices, additive) {
  if (!pendingBind) return;
  const mdl = activeMdl();
  const max = mdl ? mdl.numVerts : Infinity;
  const set = new Set(additive ? pendingBind : []);
  for (const i of indices) {
    const n = i | 0;
    if (n >= 0 && n < max) set.add(n);
  }
  pendingBind = [...set].sort((a, b) => a - b);
  animView.draw();
  refreshPanels();
}

function averageMeshBind(e, indices) {
  const mdl = sharewareModels[e.name];
  if (!mdl || !indices.length) return { x: 0, y: 0, z: 0 };
  const timeline = getTimeline(e);
  const clip = timeline[clipIndex] || timeline[0];
  let mdlFi = 0;
  if (clip) {
    const local = Math.max(0, Math.min(frameLocal, (clip.len | 0) - 1));
    mdlFi = clip.mdlFrames?.[local]?.index ?? 0;
  }
  const avg = averageJointPositions(mdlEditorVerts(mdl, mdlFi, DEFAULT_MDL_SCALE), [indices])[0];
  if (!avg) return { x: 0, y: 0, z: 0 };
  const clamp = clampVertFor(e);
  return {
    x: clamp(Math.round(avg.x)),
    y: clamp(Math.round(avg.y)),
    z: clamp(Math.round(avg.z)),
  };
}

function commitCustomVert(e) {
  const picked = pendingBind ? [...pendingBind] : [];
  pendingBind = null;
  if (!picked.length) {
    updateAnimHint();
    refreshPanels();
    animView.draw();
    return;
  }
  ensureEnemyRig(e);
  const nv = stickCount(e);
  if (nv >= SKEL_MAX_VERTS) {
    setStatus(`Vertex cap (${SKEL_MAX_VERTS})`, true);
    updateAnimHint();
    refreshPanels();
    animView.draw();
    return;
  }
  pushUndo();
  const pos = averageMeshBind(e, picked);
  for (const fr of e.frames) fr.push({ ...pos });
  e.mdlRig.jointVerts.push(picked);
  e.verts = nv + 1;
  selectedVerts = [nv];
  selectedLines = [];
  updateAnimHint();
  markDirty();
  persistMdlRigBackup();
  retargetMdlFrames({ status: true });
  refreshPanels();
  animView.draw();
}

function toggleCustomBind(e) {
  if (pendingBind) {
    commitCustomVert(e);
    return;
  }
  pendingBind = [];
  selectedVerts = [];
  selectedLines = [];
  setOverlayOn(true);
  updateAnimHint();
  refreshPanels();
  animView.draw();
}

function addCustomLine(e) {
  if (selectedVerts.length !== 2) {
    setStatus("Select two vertices", true);
    return;
  }
  const cap = enemyHasSprites(e) ? SPRITE_MAX_LINES : SKEL_MAX_LINES;
  if (e.lines.length >= cap) {
    setStatus(`Line cap (${cap})`, true);
    return;
  }
  let a = selectedVerts[0] | 0;
  let b = selectedVerts[1] | 0;
  if (a === b) return;
  if (a > b) {
    const t = a;
    a = b;
    b = t;
  }
  if (e.lines.some(([x, y]) => x === a && y === b)) {
    setStatus("Line already exists", true);
    return;
  }
  pushUndo();
  e.lines.push([a, b]);
  markDirty();
  refreshPanels();
  animView.draw();
}

/**
 * `want`, or when another vertex of frame `fr` (outside `skip`) sits there, the nearest grid spot
 * within 4 steps that none does.
 */
function freeStickSpot(fr, skip, want, snap, step) {
  const taken = new Set();
  fr.forEach((v, i) => {
    if (!skip.includes(i)) taken.add(`${v.x},${v.y},${v.z}`);
  });
  const key = (p) => `${p.x},${p.y},${p.z}`;
  if (!taken.has(key(want))) return want;
  let best = null;
  let bestD = Infinity;
  for (let dx = -4; dx <= 4; dx++) {
    for (let dy = -4; dy <= 4; dy++) {
      for (let dz = -4; dz <= 4; dz++) {
        const d = dx * dx + dy * dy + dz * dz;
        if (!d || d >= bestD) continue;
        const p = { x: snap(want.x + dx * step), y: snap(want.y + dy * step), z: snap(want.z + dz * step) };
        if (taken.has(key(p))) continue;
        best = p;
        bestD = d;
      }
    }
  }
  return best || want;
}

/**
 * M: weld the selected stick verts (2+) into one at their centre in every frame, grid-rounded.
 * In a frame where the centre is on another vertex, it steps to the nearest free grid spot.
 */
function mergeCustomVerts(e) {
  ensureEnemyRig(e);
  const nv = stickCount(e);
  const sel = [...new Set(selectedVerts.map((i) => i | 0))].filter((i) => i >= 0 && i < nv);
  if (sel.length < 2) {
    setStatus("Select two or more vertices", true);
    return;
  }
  pushUndo();
  const keep = Math.min(...sel);
  const drop = new Set(sel.filter((i) => i !== keep));
  const snap = snapVertFor(e);
  const step = 1 / 4;
  for (const fr of e.frames) {
    const pts = sel.map((i) => fr[i]).filter(Boolean);
    if (!pts.length || !fr[keep]) continue;
    const avg = (k) => snap(pts.reduce((t, v) => t + v[k], 0) / pts.length);
    const spot = freeStickSpot(fr, sel, { x: avg("x"), y: avg("y"), z: avg("z") }, snap, step);
    fr[keep] = { ...fr[keep], ...spot };
  }
  const joints = e.mdlRig.jointVerts;
  joints[keep] = [...new Set(sel.flatMap((i) => joints[i] || []))].sort((a, b) => a - b);
  const newIdx = [];
  let n = 0;
  for (let i = 0; i < nv; i++) newIdx[i] = drop.has(i) ? -1 : n++;
  const remap = (i) => (i >= 0 && i < nv ? newIdx[drop.has(i) ? keep : i] : i);
  for (let k = 0; k < e.frames.length; k++) e.frames[k] = e.frames[k].filter((_, i) => !drop.has(i));
  e.mdlRig.jointVerts = joints.filter((_, i) => !drop.has(i));
  const seen = new Set();
  const lines = [];
  for (const [a, b] of e.lines) {
    const x = Math.min(remap(a), remap(b));
    const y = Math.max(remap(a), remap(b));
    if (x === y) continue;
    const key = x + "," + y;
    if (seen.has(key)) continue;
    seen.add(key);
    lines.push([x, y]);
  }
  e.lines = lines;
  e.verts = nv - drop.size;
  e.weaponVert = remap(e.weaponVert ?? WEAPON_VERT);
  if (e.spheres?.length) {
    const next = parseEnemySpheres(e.spheres.map((s) => ({ vert: remap(s.vert), r: s.r })), e.verts);
    if (next.length) e.spheres = next;
    else delete e.spheres;
  }
  selectedVerts = [newIdx[keep]];
  selectedLines = [];
  markDirty();
  persistMdlRigBackup();
  retargetMdlFrames({ status: true });
  setStatus(`Merged ${sel.length} vertices at their centre`);
  refreshPanels();
  animView.draw();
}

function deleteCustomVerts(e) {
  ensureEnemyRig(e);
  const nv = stickCount(e);
  const drop = new Set(selectedVerts.filter((i) => i >= 0 && i < nv));
  if (!drop.size) return;
  pushUndo();
  const map = [];
  let n = 0;
  for (let i = 0; i < nv; i++) map[i] = drop.has(i) ? -1 : n++;
  for (const fr of e.frames) {
    const next = fr.filter((_, i) => !drop.has(i));
    fr.length = 0;
    fr.push(...next);
  }
  e.mdlRig.jointVerts = e.mdlRig.jointVerts.filter((_, i) => !drop.has(i));
  e.lines = e.lines
    .map(([a, b]) => [map[a], map[b]])
    .filter(([a, b]) => a >= 0 && b >= 0 && a !== b)
    .map(([a, b]) => (a < b ? [a, b] : [b, a]));
  e.verts = n;
  const mappedWeapon = map[e.weaponVert ?? WEAPON_VERT];
  e.weaponVert = mappedWeapon == null || mappedWeapon < 0 ? 0 : mappedWeapon;
  if (e.spheres?.length) {
    const next = parseEnemySpheres(
      e.spheres.map((s) => ({ vert: map[s.vert], r: s.r })).filter((s) => s.vert != null && s.vert >= 0),
      e.verts
    );
    if (next.length) e.spheres = next;
    else delete e.spheres;
  }
  selectedVerts = [];
  selectedLines = [];
  markDirty();
  persistMdlRigBackup();
  retargetMdlFrames({ status: true });
  refreshPanels();
  animView.draw();
}

function deleteCustomSelection(e) {
  const lines = [...selectedLines].filter((i) => i >= 0 && i < e.lines.length).sort((a, b) => b - a);
  if (lines.length) {
    pushUndo();
    for (const i of lines) e.lines.splice(i, 1);
    selectedLines = [];
    markDirty();
    refreshPanels();
    animView.draw();
    return;
  }
  deleteCustomVerts(e);
}

function ensureEnemyRig(e) {
  if (!e.mdlRig || !Array.isArray(e.mdlRig.jointVerts)) {
    e.mdlRig = { jointVerts: [] };
  }
  const joints = e.mdlRig.jointVerts;
  let donor = null;
  if (Array.isArray(e.frames)) {
    for (const fr of e.frames) {
      if (Array.isArray(fr) && (!donor || fr.length > donor.length)) donor = fr;
    }
    for (const fr of e.frames) {
      if (!Array.isArray(fr)) continue;
      while (fr.length < joints.length) {
        const src = donor && donor.length > fr.length ? donor[fr.length] : null;
        fr.push(src ? { x: src.x, y: src.y, z: src.z } : { x: 0, y: 0, z: 0 });
      }
    }
  }
  e.verts = joints.length;
  return e.mdlRig;
}

function activeMdl() {
  return sharewareModels[activeEnemy()?.name] || null;
}

async function loadSharewareFromHandle(handle) {
  try {
    const buffers = await loadSharewarePakBuffers(handle);
    if (!buffers.length) {
      sharewareModels = {};
      pakLumps = null;
      meshCache.clear();
      sharewareMissing = ENEMY_TYPES.map((t) => t.name);
      setStatus("No pak0.pak / pak1.pak in that folder", true);
      refreshPanels();
      return;
    }
    const lumps = parsePakBuffers(buffers);
    pakLumps = lumps;
    meshCache.clear();
    const { models, missing } = loadEnemyMdls(lumps);
    sharewareModels = models;
    sharewareMissing = missing;
    const n = Object.keys(models).length;
    const miss = missing.length ? ` · missing ${missing.join(", ")}` : "";
    setStatus(`Loaded ${n} enemy model${n === 1 ? "" : "s"} from ${sharewareFolderName()}${miss}`);
  } catch (err) {
    sharewareModels = {};
    pakLumps = null;
    meshCache.clear();
    sharewareMissing = ENEMY_TYPES.map((t) => t.name);
    setStatus(String(err.message || err), true);
  }
  if (restoreMdlRigBackup()) markDirty();
  deriveAllEnemyFrames();
  refreshPanels();
  if (editorMode === "anim") {
    animView.draw();
    refreshPanels();
  }
}

function adoptDoomSprites(buf) {
  if (!buf) return false;
  doomSprites = loadDoomSprites(buf);
  if (editorMode === "anim") {
    stickLeft.draw();
    stickFront.draw();
  }
  return true;
}

async function loadProjectSprites() {
  try {
    const buf = await readProjectBytes("ref/DOOM.WAD");
    if (buf) adoptDoomSprites(buf);
  } catch (err) {
    console.warn(err);
  }
  await refreshFbxList();
}

async function openSharewareFolder() {
  let handle;
  try {
    handle = await pickSharewareDirectory();
  } catch (err) {
    setStatus(String(err.message || err), true);
    return;
  }
  if (!handle) {
    setStatus("Open cancelled", true);
    return;
  }
  try {
    await loadSharewareFromHandle(handle);
    await loadProjectSprites();
  } catch (err) {
    setStatus(String(err.message || err), true);
  }
}

function rigBindingComplete(rig) {
  return rig.jointVerts.every((list) => list.length > 0);
}

/** Fill in-memory stick poses from the binding. Does not touch the saved document. */
function deriveEnemyFrames(e) {
  if (!e || enemyHasSprites(e)) return false;
  const mdl = sharewareModels[e.name];
  if (!mdl) return false;
  const rig = ensureEnemyRig(e);
  if (!rigBindingComplete(rig)) return false;
  const names = exportClipNames(e, mdl);
  if (!names.length) return false;
  const rest = e.frames?.[0] || dummyFrameFor(e.name);
  const { frames, clips } = buildStickFramesFromMdl(
    mdl,
    rig,
    DEFAULT_MDL_SCALE,
    rest,
    clampVertFor(e),
    names
  );
  if (!frames.length) return false;
  const prevByName = new Map((e.clips || []).map((c) => [c.name, c]));
  e.frames = frames;
  e.clips = clips.map((c) => withClipSound(c, prevByName.get(c.name)));
  e.exportClips = clips.map((c) => c.name);
  return true;
}

function deriveAllEnemyFrames() {
  const active = activeEnemy();
  const keepName = active ? activeTimelineClip()?.name : null;
  const keepLocal = frameLocal;
  for (const e of doc.enemies || []) deriveEnemyFrames(e);
  paintEnemyPaletteIcons();
  if (!active || !keepName) return;
  const timeline = getTimeline(active);
  const idx = timeline.findIndex((c) => c.name === keepName);
  clipIndex = idx >= 0 ? idx : 0;
  const clip = timeline[clipIndex];
  frameLocal = clip ? Math.max(0, Math.min(keepLocal, (clip.len | 0) - 1)) : 0;
  applyFrameLocal();
}

/** Retarget checked MDL clips onto stick frames when all joints are bound. */
function retargetMdlFrames(options = {}) {
  const { status = false, dirty = true } = options;
  const e = activeEnemy();
  const keepName = e ? activeTimelineClip()?.name : null;
  if (!deriveEnemyFrames(e)) return false;
  frameLocal = 0;
  if (keepName) {
    const timeline = getTimeline(e);
    const idx = timeline.findIndex((c) => c.name === keepName);
    clipIndex = idx >= 0 ? idx : 0;
  } else {
    clipIndex = 0;
  }
  applyFrameLocal();
  if (dirty) markDirty();
  if (status) setStatus(`Retargeted ${e.frames.length} frames`);
  paintEnemyPaletteIcons();
  return true;
}

function renderDoomSource(root, e) {
  const wrap = document.createElement("section");
  wrap.className = "doom-source";
  const h = document.createElement("h2");
  h.textContent = "Doom source";
  wrap.appendChild(h);

  const status = document.createElement("p");
  status.className = "muted";
  const mdl = sharewareModels[e.name];
  const folder = sharewareFolderName();
  const names = mdl ? exportClipNames(e, mdl) : [];
  const selCount = names.length;
  const totalClips = mdl?.clips?.length || 0;
  const selFrames = names.reduce((n, name) => {
    const c = mdl?.clips?.find((cl) => cl.name === name);
    return n + (c?.frames.length || 0);
  }, 0);
  if (mdl) {
    status.textContent = folder
      ? `${folder} · ${mdl.numVerts} mesh verts · ${selCount}/${totalClips} clips · ${selFrames} frames`
      : `${mdl.numVerts} mesh verts · ${selCount}/${totalClips} clips · ${selFrames} frames`;
  } else if (sharewareMissing.includes(e.name)) {
    status.textContent = folder
      ? `${e.name} is not in ${folder}`
      : `${e.name} model not in the opened PAK`;
  } else {
    status.textContent = folder
      ? `Opened ${folder}. Open again if models did not load.`
      : "Open a folder that contains pak0.pak or id1/pak0.pak";
  }
  wrap.appendChild(status);

  ensureEnemyRig(e);
  const row = document.createElement("div");
  row.className = "btn-row";
  const bindBtn = document.createElement("button");
  bindBtn.type = "button";
  bindBtn.textContent = pendingBind ? "Done" : "Bind";
  bindBtn.title = "V";
  if (pendingBind) bindBtn.className = "active";
  bindBtn.addEventListener("click", () => toggleCustomBind(e));
  row.append(bindBtn);
  wrap.appendChild(row);
  root.appendChild(wrap);
}

function frameHeight(verts) {
  let maxY = -Infinity;
  for (const v of verts) {
    if (v.y > maxY) maxY = v.y;
  }
  return Number.isFinite(maxY) ? maxY : 0;
}

function applyFrameLocal() {
  const e = activeEnemy();
  const stick = stickClipFor(e, activeTimelineClip());
  if (stick) frameIndex = stick.start + frameLocal;
}

function advanceFrame(d) {
  const timeline = getTimeline(activeEnemy());
  if (!timeline.length) return false;
  const clip = timeline[clipIndex] || timeline[0];
  const len = Math.max(1, clip.len);
  frameLocal = (frameLocal + d + len) % len;
  applyFrameLocal();
  return true;
}

function syncPlayUi() {
  const slider = document.getElementById("anim-frame-slider");
  if (slider) slider.value = String(frameLocal);
  const num = document.getElementById("anim-frame-num");
  if (num) num.textContent = String(frameLocal);
  if (editorMode === "anim") animView.draw();
}

function stepFrame(d) {
  if (!advanceFrame(d)) return;
  markUi();
  refreshAll();
}

function stopAnimPlay() {
  animPlaying = false;
  if (animPlayTimer) {
    clearInterval(animPlayTimer);
    animPlayTimer = null;
  }
}

function updateLoopButton() {
  const loopBtn = document.getElementById("btn-anim-loop");
  if (!loopBtn) return;
  loopBtn.classList.toggle("active", animLoop);
}

function updatePlayButton() {
  const playBtn = document.getElementById("btn-anim-play");
  if (!playBtn) return;
  playBtn.textContent = animPlaying ? "Pause" : "Play";
  playBtn.classList.toggle("active", animPlaying);
}

function toggleAnimPlay() {
  if (animPlaying) {
    stopAnimPlay();
    updatePlayButton();
    setStatus("Paused");
    return;
  }
  const clip = activeTimelineClip();
  if (!clip) {
    setStatus("No clip to play", true);
    return;
  }
  frameLocal = 0;
  applyFrameLocal();
  syncPlayUi();
  animPlaying = true;
  animPlayTimer = setInterval(tickAnimPlay, ANIM_PLAY_MS);
  updatePlayButton();
  setStatus(`Playing ${clip.name}`);
}

function tickAnimPlay() {
  if (editorMode !== "anim") {
    stopAnimPlay();
    updatePlayButton();
    return;
  }
  const clip = activeTimelineClip();
  if (!clip) {
    stopAnimPlay();
    updatePlayButton();
    return;
  }
  if (frameLocal >= clip.len - 1) {
    if (!animLoop) {
      stopAnimPlay();
      updatePlayButton();
      setStatus("Paused");
      return;
    }
    frameLocal = 0;
  } else {
    frameLocal++;
  }
  applyFrameLocal();
  syncPlayUi();
}

function setOverlayOn(on) {
  overlayOn = !!on;
  document.getElementById("btn-mesh-overlay")?.classList.toggle("active", overlayOn);
  if (!overlayOn && bindJoint >= 0) {
    bindJoint = -1;
    updateAnimHint();
    refreshPanels();
  }
  if (editorMode === "anim") animView.draw();
  markUi();
}

function setRefSpriteOn(on) {
  refSpriteOn = !!on;
  document.getElementById("btn-mdl-overlay")?.classList.toggle("active", refSpriteOn);
  if (editorMode === "anim") {
    stickLeft.draw();
    stickFront.draw();
  }
  markUi();
}

function setSideViewRight(on) {
  sideViewRight = !!on;
  document.getElementById("btn-side-right")?.classList.toggle("active", sideViewRight);
  const label = document.getElementById("stick-side-label");
  if (label) label.textContent = sideViewRight ? "Right" : "Left";
  if (editorMode === "anim") stickLeft.draw();
  markUi();
}

function setMdlScale(value) {
  mdlScale = clampMdlScale(value);
  const range = document.getElementById("mdl-scale");
  const numInp = document.getElementById("mdl-scale-num");
  const shown = String(mdlScale);
  if (range && range.value !== shown) range.value = shown;
  if (numInp && numInp.value !== shown) numInp.value = shown;
  if (editorMode === "anim") animView.draw();
  markUi();
}

function nudgeVert(axis, delta) {
  const e = activeEnemy();
  if (!e.clips?.length) {
    setStatus("Bind all joints to retarget from MDL first", true);
    return;
  }
  const idxs = selectedVerts.length ? selectedVerts : [];
  if (!idxs.length) {
    setStatus("Select a vertex first", true);
    return;
  }
  pushUndo();
  for (const i of idxs) {
    const v = e.frames[frameIndex][i];
    v[axis] = clampVertFor(e)(v[axis] + delta);
  }
  markDirty();
  refreshAll();
}

function refreshPanels() {
  renderLevelList();
  renderObjectList();
  renderEnemyList();
  renderItemList();
  renderInspector();
  if (editorMode === "cutscene") {
    renderCutsceneLeft();
    renderCutsceneTransport();
  }
  syncSharewareFolderButtons();
  if (editorMode !== "build") overheadView.draw();
  if (editorMode === "layout" || editorMode === "cutscene" || editorMode === "sprites") previewView.draw();
  if (editorMode === "cutscene") cutView.draw();
  if (editorMode === "layout") layoutView.draw();
  if (editorMode === "anim") animView.draw();
  if (editorMode === "items") itemView.draw();
  if (editorMode === "font") fontView.refresh();
  if (editorMode === "sprites") spriteView.refresh();
}

function refreshAll() {
  updateCenterChrome();
  refreshPanels();
  if (editorMode === "layout") layoutView.draw();
  else if (editorMode === "items") itemView.draw();
  else if (editorMode === "cutscene") cutView.draw();
  else if (editorMode !== "build" && editorMode !== "font" && editorMode !== "sprites") animView.draw();
}

document.getElementById("btn-item-add")?.addEventListener("click", addCustomItem);
document.getElementById("btn-item-spin")?.addEventListener("click", (e) => {
  itemSpinPreview = !itemSpinPreview;
  e.currentTarget.classList.toggle("active", itemSpinPreview);
  itemView.draw();
});
document.getElementById("btn-item-ghost")?.addEventListener("click", (e) => {
  itemGhostOn = !itemGhostOn;
  e.currentTarget.classList.toggle("active", itemGhostOn);
  itemView.draw();
});
document.getElementById("btn-item-remove")?.addEventListener("click", removeCustomItem);

document.getElementById("btn-mode-layout").addEventListener("click", () => {
  setMode("layout");
});
document.getElementById("btn-mode-anim").addEventListener("click", () => {
  setMode("anim");
});
document.getElementById("btn-mode-items")?.addEventListener("click", () => {
  setMode("items");
});
document.getElementById("btn-mode-build")?.addEventListener("click", () => {
  setMode("build");
});
document.getElementById("btn-mode-font")?.addEventListener("click", () => {
  setMode("font");
});
document.getElementById("btn-mode-sprites")?.addEventListener("click", () => {
  setMode("sprites");
});
document.getElementById("btn-mode-cutscene")?.addEventListener("click", () => {
  setMode("cutscene");
});
document.getElementById("btn-mdl-overlay").addEventListener("click", () => {
  setRefSpriteOn(!refSpriteOn);
});
document.getElementById("btn-mesh-overlay")?.addEventListener("click", () => {
  setOverlayOn(!overlayOn);
});
document.getElementById("btn-side-right")?.addEventListener("click", () => {
  setSideViewRight(!sideViewRight);
});
document.getElementById("btn-collision-overlay")?.addEventListener("click", (e) => {
  collisionOn = !collisionOn;
  e.currentTarget.classList.toggle("active", collisionOn);
  animView.draw();
});
document.getElementById("btn-anim-folder")?.addEventListener("click", () => void openSharewareFolder());
document.getElementById("btn-draw-all").addEventListener("click", () => {
  setDrawMode(false);
});
document.getElementById("btn-draw-local").addEventListener("click", () => {
  setDrawMode(true);
});
document.getElementById("btn-draw-neighbours")?.addEventListener("click", () => {
  setNeighbourDraw(!neighbourDraw);
});
document.getElementById("btn-draw-rooms-only")?.addEventListener("click", () => {
  setRoomsOnlyDraw(!roomsOnlyDraw);
});
document.getElementById("btn-ortho-top").addEventListener("click", () => setOrthoMode("top"));
document.getElementById("btn-ortho-left").addEventListener("click", () => setOrthoMode("left"));
document.getElementById("btn-ortho-forward").addEventListener("click", () => setOrthoMode("forward"));
document.getElementById("btn-undo").addEventListener("click", undo);
document.getElementById("btn-redo").addEventListener("click", redo);
document.getElementById("btn-save").addEventListener("click", async () => {
  await saveNow("Saved");
});

window.addEventListener("pagehide", () => persistEditorSettings());
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "hidden") persistEditorSettings();
});

async function applyLoadedDoc(loaded) {
  const side = await readEnemyFiles();
  if (side?.length) loaded = { ...loaded, enemies: side };
  const sideMaps = await readMapFiles();
  if (sideMaps) loaded = { ...loaded, maps: { ...(loaded.maps || {}), ...sideMaps } };
  const fontText = await readFontFile();
  let fontNote = "";
  fontFileBlocked = false;
  if (fontText == null) {
    fontNote = "editor/font.json not found: font starts blank and is created on save";
  } else {
    try {
      loaded = { ...loaded, font: fontFromJson(fontText) };
    } catch (err) {
      // Never overwrite a file we could not parse.
      fontFileBlocked = true;
      fontNote = `editor/font.json is not valid JSON (${err.message || err}); font saving is disabled until reload`;
    }
  }
  const spritesText = await readSpritesFile();
  spritesFileBlocked = false;
  if (spritesText == null) {
    fontNote += `${fontNote ? " · " : ""}editor/sprites.json not found: sprites start blank and it is created on save`;
  } else {
    try {
      loaded = { ...loaded, sprites: spritesFromJson(spritesText) };
    } catch (err) {
      // Never overwrite a file we could not parse.
      spritesFileBlocked = true;
      fontNote += `${fontNote ? " · " : ""}editor/sprites.json is not valid JSON (${err.message || err}); sprite saving is disabled until reload`;
    }
  }
  doc = normalizeDocument(loaded);
  deriveAllEnemyFrames();
  persistMdlRigBackup();
  const stored = loadEditorSettings(docFileName());
  applyEditorState(stored || loaded.editor || doc.editor);
  if (doc.editor) delete doc.editor;
  editorSettingsReady = true;
  persistEditorSettings();
  clearUndoHistory();
  markClean();
  await loadProjectSprites();
  buildPalette();
  refreshAll();
  if (fontNote) setStatus(`Loaded ${docFileName()} · ${fontNote}`, true);
  else setStatus(`Loaded ${docFileName()}`);
}

function showFileAccessGate(storedDir) {
  if (document.querySelector(".file-gate")) return;
  const overlay = document.createElement("div");
  overlay.className = "file-gate";
  overlay.innerHTML = `
    <div class="file-gate-card" role="dialog" aria-modal="true" aria-labelledby="file-gate-title">
      <h2 id="file-gate-title">Open NebulaSkip folder</h2>
      <p class="muted">
        ${
          storedDir
            ? `Browser needs permission to read and write <strong>${storedDir.name}</strong>. The map file is editor/${DEFAULT_DOC_PATH}.`
            : `Choose the NebulaSkip folder (the one that contains <strong>build-a8.bat</strong>). The map file is editor/${DEFAULT_DOC_PATH}.`
        }
      </p>
      <div class="btn-row">
        <button type="button" class="file-gate-primary" id="file-gate-ok">
          ${storedDir ? `Allow ${storedDir.name}` : "Open NebulaSkip folder…"}
        </button>
      </div>
    </div>
  `;
  document.body.appendChild(overlay);
  const ok = overlay.querySelector("#file-gate-ok");
  ok.focus();

  const finish = async (loader) => {
    ok.disabled = true;
    try {
      const loaded = await loader();
      if (!loaded) {
        ok.disabled = false;
        setStatus("Open cancelled", true);
        return;
      }
      overlay.remove();
      await applyLoadedDoc(loaded);
      await restoreSharewareQuietly();
    } catch (err) {
      ok.disabled = false;
      setStatus(String(err.message || err), true);
    }
  };

  ok.addEventListener("click", () => {
    void finish(async () => {
      if (!storedDir) return pickProjectDirectory();
      try {
        return await allowStoredProjectDir(storedDir);
      } catch (err) {
        if (err?.name === "AbortError") return null;
        const msg = String(err?.message || err);
        const wrongFolder = msg.includes("build-a8.bat") || msg.includes("editor/nebula.json");
        if (!wrongFolder) throw err;
        const picked = await pickProjectDirectory();
        if (picked) return picked;
        throw err;
      }
    });
  });
}

document.getElementById("btn-load").addEventListener("click", async () => {
  try {
    const loaded = await loadProjectDoc();
    if (loaded) {
      await applyLoadedDoc(loaded);
      return;
    }
    showFileAccessGate(await getStoredProjectDir());
  } catch (err) {
    setStatus(String(err.message || err), true);
  }
});

window.addEventListener("keydown", (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
    e.preventDefault();
    void saveNow("Saved");
    return;
  }
  if (e.target.matches("input, select, textarea")) return;
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") {
    e.preventDefault();
    if (e.shiftKey) redo();
    else undo();
    return;
  }
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "y") {
    e.preventDefault();
    redo();
    return;
  }
  if (editorMode === "font" && fontView.handleKey(e)) {
    e.preventDefault();
    return;
  }
  if (editorMode === "sprites" && spriteView.handleKey(e)) {
    e.preventDefault();
    return;
  }
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "d" && editorMode === "layout") {
    e.preventDefault();
    duplicateSelected();
    return;
  }
  if (editorMode === "items" && (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "c") {
    e.preventDefault();
    itemView.copySelection();
    return;
  }
  if (editorMode === "items" && (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "v") {
    e.preventDefault();
    itemView.pasteSelection();
    return;
  }
  if (editorMode === "anim" && enemyHasSprites(activeEnemy()) && (e.ctrlKey || e.metaKey)) {
    const k = e.key.toLowerCase();
    if (k === "c") {
      e.preventDefault();
      copySpriteSelection();
      return;
    }
    if (k === "v") {
      e.preventDefault();
      pasteSpriteSelection();
      return;
    }
  }
  if (e.key === "Delete" || e.key === "Backspace") {
    if (editorMode === "layout") {
      e.preventDefault();
      deleteSelected();
    }
    if (editorMode === "items") {
      e.preventDefault();
      itemView.deleteSelection();
      return;
    }
    if (editorMode === "anim" && activeEnemy()?.customSkeleton && !pendingBind) {
      e.preventDefault();
      deleteCustomSelection(activeEnemy());
      return;
    }
  }
  if (editorMode === "items" && !e.ctrlKey && !e.metaKey && !e.altKey) {
    const k = e.key.toLowerCase();
    if (k === "v") {
      e.preventDefault();
      itemView.addVertAtOrigin();
      return;
    }
    if (k === "l") {
      e.preventDefault();
      itemView.addLineFromSelection();
      return;
    }
    if (k === "m") {
      e.preventDefault();
      itemView.mergeSelection();
      return;
    }
  }
  if (e.key.toLowerCase() === "g" && editorMode === "layout" && !e.ctrlKey && !e.metaKey && !e.altKey) {
    if (selectedIds.length) {
      e.preventDefault();
      dropSelectedToFloor();
      return;
    }
  }
  if (e.key.toLowerCase() === "f" && !e.ctrlKey && !e.metaKey && !e.altKey) {
    if (editorMode === "layout") {
      if (selectedIds.length) {
        e.preventDefault();
        if (layoutView.focusSelection()) setStatus("Focused selection");
      }
      return;
    }
    if (editorMode === "anim") {
      e.preventDefault();
      animView.focusObject();
      setStatus("Focused object");
      return;
    }
    if (editorMode === "items") {
      e.preventDefault();
      itemView.focusObject();
      setStatus("Focused object");
      return;
    }
  }
  if (e.key.toLowerCase() === "r" && editorMode === "layout") {
    const objs = selectedLayoutObjects();
    const kind = objs.length ? unanimous(objs, (o) => o.kind) : undefined;
    if (kind && isFigureObject(objs[0])) {
      e.preventDefault();
      pushUndo();
      for (const obj of objs) {
        obj.rot = cycleEnemyRot(obj.rot ?? 0);
        clampObject(obj);
      }
      markDirty();
      refreshAll();
    }
    if (kind === "pickup") {
      const holds = objs.filter((o) => itemHoldsFacing(doc, o.pickup));
      if (holds.length) {
        e.preventDefault();
        pushUndo();
        for (const obj of holds) {
          obj.rot = cycleEnemyRot(obj.rot ?? 0);
          clampObject(obj);
        }
        markDirty();
        refreshAll();
      }
    }
    if (kind === "slope") {
      e.preventDefault();
      pushUndo();
      for (const obj of objs) {
        cycleSlopeOrient(obj);
        clampObject(obj);
      }
      markDirty();
      refreshAll();
    }
  }
  if (e.key === "Escape" && editorMode === "layout" && layoutView.clearPointSelection()) {
    e.preventDefault();
    return;
  }
  if (editorMode === "anim") {
    if (e.code === "Space" && !e.ctrlKey && !e.metaKey && !e.altKey) {
      e.preventDefault();
      if (!e.repeat) {
        stickWireOn = !stickWireOn;
        stickLeft.draw();
        stickFront.draw();
        updateAnimHint();
      }
      return;
    }
    if (e.key === "Escape") {
      if (bindJoint >= 0) {
        e.preventDefault();
        setBindJoint(-1);
        return;
      }
      if (pendingBind) {
        e.preventDefault();
        pendingBind = null;
        updateAnimHint();
        refreshPanels();
        animView.draw();
        return;
      }
    }
    if (!e.ctrlKey && !e.metaKey && !e.altKey && e.key.toLowerCase() === "v") {
      const en = activeEnemy();
      if (enemyHasSprites(en)) {
        e.preventDefault();
        addSpriteVert(en);
        return;
      }
      if (en?.customSkeleton) {
        e.preventDefault();
        toggleCustomBind(en);
        return;
      }
    }
    if (!e.ctrlKey && !e.metaKey && !e.altKey && e.key.toLowerCase() === "l") {
      const en = activeEnemy();
      if (en?.customSkeleton && !pendingBind) {
        e.preventDefault();
        addCustomLine(en);
        return;
      }
    }
    if (!e.ctrlKey && !e.metaKey && !e.altKey && e.key.toLowerCase() === "m") {
      const en = activeEnemy();
      if (en?.customSkeleton && !pendingBind) {
        e.preventDefault();
        mergeCustomVerts(en);
        return;
      }
    }
    if (e.key === "[" || e.key === "," || e.key === "ArrowLeft") {
      e.preventDefault();
      stepFrame(-1);
      return;
    }
    if (e.key === "]" || e.key === "." || e.key === "ArrowRight") {
      e.preventDefault();
      stepFrame(1);
      return;
    }
    const k = e.key.toLowerCase();
    if (k === "x" || k === "y" || k === "z") {
      e.preventDefault();
      nudgeVert(k, e.shiftKey ? -1 : 1);
      return;
    }
  }
});

buildPalette();
setMode("layout");
updateUndoButtons();

async function restoreSharewareQuietly() {
  try {
    const dir = await tryRestoreSharewareDir();
    if (dir) {
      await loadSharewareFromHandle(dir);
      return;
    }
    const stored = await getStoredSharewareHandle();
    if (stored && !pakLumps) {
      const name = sharewareFolderName();
      setStatus(
        name
          ? `${name} saved — click Change folder… to reload MDL data`
          : "Click Open shareware folder to load MDL data"
      );
    }
  } catch {
    /* folder optional */
  }
}

async function boot() {
  updateDirtyIndicator();
  refreshAll();
  try {
    const loaded = await tryRestoreProjectDoc();
    if (loaded) {
      await applyLoadedDoc(loaded);
      await restoreSharewareQuietly();
      return;
    }
    const stored = await getStoredProjectDir();
    if (restoreMdlRigBackup()) {
      markDirty();
      refreshAll();
    }
    showFileAccessGate(stored);
    setStatus(
      stored
        ? "Click Allow to open the NebulaSkip folder"
        : "Open the NebulaSkip folder to edit the project map",
      false
    );
    await restoreSharewareQuietly();
  } catch (err) {
    setStatus(String(err.message || err), true);
  }
}

void boot();

setInterval(() => {
  if (editorMode === "layout") overheadView.draw();
}, 80);
