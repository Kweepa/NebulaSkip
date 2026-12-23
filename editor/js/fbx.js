/**
 * Minimal binary FBX reader for animation references: bone hierarchy + takes, no meshes or skinning.
 * parseFbx(buffer) -> { bones: [{ name, parent }], takes: [{ name, t0, t1, fps }], sample(take, t) }
 * sample returns each bone's world position in editor axes (+Y up, +Z forward), in file units.
 * Compressed arrays are inflated with the browser's DecompressionStream, so this is async.
 */

const KTIME_PER_SEC = 46186158000;
const MAGIC = "Kaydara FBX Binary  \0";

// ---- binary node tree ----

function readNodes(buf) {
  const dv = new DataView(buf);
  const u8 = new Uint8Array(buf);
  for (let i = 0; i < MAGIC.length; i++) {
    if (u8[i] !== MAGIC.charCodeAt(i)) {
      const head = new TextDecoder().decode(u8.subarray(0, 64));
      if (/FBX|Kaydara|FBXHeaderExtension/.test(head)) throw new Error("ASCII FBX is not supported; export as binary");
      throw new Error("Not an FBX file");
    }
  }
  const version = dv.getUint32(23, true);
  const wide = version >= 7500;
  const dec = new TextDecoder();

  function readProp(p) {
    const t = String.fromCharCode(u8[p]);
    p++;
    switch (t) {
      case "Y":
        return [dv.getInt16(p, true), p + 2];
      case "C":
        return [u8[p] !== 0, p + 1];
      case "I":
        return [dv.getInt32(p, true), p + 4];
      case "F":
        return [dv.getFloat32(p, true), p + 4];
      case "D":
        return [dv.getFloat64(p, true), p + 8];
      case "L":
        return [dv.getBigInt64(p, true), p + 8];
      case "S":
      case "R": {
        const len = dv.getUint32(p, true);
        const bytes = u8.subarray(p + 4, p + 4 + len);
        return [t === "S" ? dec.decode(bytes) : bytes, p + 4 + len];
      }
      case "f":
      case "d":
      case "l":
      case "i":
      case "b": {
        const count = dv.getUint32(p, true);
        const enc = dv.getUint32(p + 4, true);
        const clen = dv.getUint32(p + 8, true);
        const bytes = u8.subarray(p + 12, p + 12 + clen);
        return [{ array: t, count, enc, bytes }, p + 12 + clen];
      }
      default:
        throw new Error(`FBX: unknown property type ${t} at ${p - 1}`);
    }
  }

  function readNode(p) {
    const end = wide ? Number(dv.getBigUint64(p, true)) : dv.getUint32(p, true);
    const nprops = wide ? Number(dv.getBigUint64(p + 8, true)) : dv.getUint32(p + 4, true);
    const hdr = wide ? 24 : 12;
    const nameLen = u8[p + hdr];
    if (end === 0) return [null, p + hdr + 1];
    const name = dec.decode(u8.subarray(p + hdr + 1, p + hdr + 1 + nameLen));
    let q = p + hdr + 1 + nameLen;
    const props = [];
    for (let i = 0; i < nprops; i++) {
      const [v, nq] = readProp(q);
      props.push(v);
      q = nq;
    }
    const children = [];
    while (q < end) {
      const [child, nq] = readNode(q);
      q = nq;
      if (!child) break;
      children.push(child);
    }
    return [{ name, props, children }, end];
  }

  const top = [];
  let p = 27;
  while (p < buf.byteLength - 13) {
    const [node, np] = readNode(p);
    if (!node) break;
    top.push(node);
    p = np;
  }
  return top;
}

async function inflate(bytes) {
  const ds = new DecompressionStream("deflate");
  const stream = new Blob([bytes]).stream().pipeThrough(ds);
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

async function arrayValues(prop) {
  if (!prop?.array) return [];
  const raw = prop.enc === 1 ? await inflate(prop.bytes) : prop.bytes;
  const ab = raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength);
  switch (prop.array) {
    case "f":
      return Array.from(new Float32Array(ab, 0, prop.count));
    case "d":
      return Array.from(new Float64Array(ab, 0, prop.count));
    case "i":
      return Array.from(new Int32Array(ab, 0, prop.count));
    case "l":
      return Array.from(new BigInt64Array(ab, 0, prop.count), Number);
    case "b":
      return Array.from(new Uint8Array(ab, 0, prop.count), (b) => b !== 0);
    default:
      return [];
  }
}

const child = (node, name) => node?.children.find((c) => c.name === name) || null;
const kids = (node, name) => (node?.children || []).filter((c) => c.name === name);
const objName = (s) => String(s || "").split("\0\x01")[0].replace(/^.*::/, "");

/** Properties70 P records -> { name: [values...] } */
function props70(node) {
  const out = {};
  for (const p of kids(child(node, "Properties70"), "P")) out[p.props[0]] = p.props.slice(4);
  return out;
}

// ---- 4x4 column-major math ----

function mat() {
  return [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
}

function mul(a, b) {
  const o = new Array(16);
  for (let c = 0; c < 4; c++) {
    for (let r = 0; r < 4; r++) {
      o[c * 4 + r] =
        a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
    }
  }
  return o;
}

function trans(v) {
  const m = mat();
  m[12] = v[0];
  m[13] = v[1];
  m[14] = v[2];
  return m;
}

function scaleM(v) {
  const m = mat();
  m[0] = v[0];
  m[5] = v[1];
  m[10] = v[2];
  return m;
}

function rotAxis(axis, deg) {
  const r = (deg * Math.PI) / 180;
  const c = Math.cos(r);
  const s = Math.sin(r);
  const m = mat();
  if (axis === 0) {
    m[5] = c;
    m[6] = s;
    m[9] = -s;
    m[10] = c;
  } else if (axis === 1) {
    m[0] = c;
    m[2] = -s;
    m[8] = s;
    m[10] = c;
  } else {
    m[0] = c;
    m[1] = s;
    m[4] = -s;
    m[5] = c;
  }
  return m;
}

// FBX RotationOrder 0..5 = XYZ XZY YZX YXZ ZXY ZYX; "XYZ" applies X first, so M = Rz*Ry*Rx.
const ORDERS = [
  [0, 1, 2],
  [0, 2, 1],
  [1, 2, 0],
  [1, 0, 2],
  [2, 0, 1],
  [2, 1, 0],
];

function euler(v, order = 0) {
  let m = mat();
  for (const a of ORDERS[order] || ORDERS[0]) m = mul(rotAxis(a, v[a]), m);
  return m;
}

function inv3(v) {
  return [-v[0], -v[1], -v[2]];
}

/** Inverse of a pure rotation matrix (transpose of the 3x3). */
function rotInv(m) {
  return [m[0], m[4], m[8], 0, m[1], m[5], m[9], 0, m[2], m[6], m[10], 0, 0, 0, 0, 1];
}

// ---- curves ----

function evalCurve(curve, kt) {
  const { times, values } = curve;
  if (!times.length) return curve.def;
  if (kt <= times[0]) return values[0];
  const n = times.length - 1;
  if (kt >= times[n]) return values[n];
  let lo = 0;
  let hi = n;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (times[mid] <= kt) lo = mid;
    else hi = mid;
  }
  const u = (kt - times[lo]) / (times[hi] - times[lo] || 1);
  return values[lo] + (values[hi] - values[lo]) * u;
}

const TIME_MODE_FPS = { 1: 120, 2: 100, 3: 60, 4: 50, 5: 48, 6: 30, 7: 30, 8: 30, 9: 29.97, 10: 25, 11: 24, 13: 96, 14: 72, 15: 59.94 };

export async function parseFbx(buffer) {
  const top = readNodes(buffer);
  const objects = top.find((n) => n.name === "Objects");
  const conns = top.find((n) => n.name === "Connections");
  if (!objects) throw new Error("FBX has no Objects");
  const gs = props70(top.find((n) => n.name === "GlobalSettings"));
  const upAxis = gs.UpAxis?.[0] ?? 1;
  const upSign = gs.UpAxisSign?.[0] ?? 1;
  const fps = gs.TimeMode?.[0] === 14 && gs.CustomFrameRate?.[0] > 0 ? gs.CustomFrameRate[0] : TIME_MODE_FPS[gs.TimeMode?.[0]] || 30;

  const byId = new Map();
  for (const o of objects.children) {
    const id = o.props[0];
    if (typeof id === "bigint") byId.set(id.toString(), o);
  }
  const parentOf = new Map(); // child id -> [{ parent, prop }]
  const childrenOf = new Map(); // parent id -> [{ child, prop }]
  for (const c of kids(conns, "C")) {
    const ch = String(c.props[1]);
    const pa = String(c.props[2]);
    const prop = c.props[3] || null;
    if (!parentOf.has(ch)) parentOf.set(ch, []);
    parentOf.get(ch).push({ parent: pa, prop });
    if (!childrenOf.has(pa)) childrenOf.set(pa, []);
    childrenOf.get(pa).push({ child: ch, prop });
  }

  // Bones: every Model that is not a mesh/camera/light.
  const SKIP = new Set(["Mesh", "Camera", "Light", "CameraSwitcher"]);
  const models = [];
  for (const [id, o] of byId) {
    if (o.name !== "Model") continue;
    if (SKIP.has(o.props[2])) continue;
    models.push(id);
  }
  const modelSet = new Set(models);
  const parentModel = (id) => {
    for (const { parent, prop } of parentOf.get(id) || []) if (!prop && modelSet.has(parent)) return parent;
    return null;
  };
  // Root-first order so a parent's world matrix exists before its children.
  const order = [];
  const seen = new Set();
  const visit = (id) => {
    if (seen.has(id)) return;
    const p = parentModel(id);
    if (p) visit(p);
    seen.add(id);
    order.push(id);
  };
  models.forEach(visit);
  const index = new Map(order.map((id, i) => [id, i]));
  const bones = order.map((id) => {
    const p = parentModel(id);
    return { name: objName(byId.get(id).props[1]), parent: p ? index.get(p) : -1 };
  });

  const base = order.map((id) => {
    const p = props70(byId.get(id));
    const v3 = (k, d = [0, 0, 0]) => (p[k] ? [Number(p[k][0]), Number(p[k][1]), Number(p[k][2])] : d);
    return {
      T: v3("Lcl Translation"),
      R: v3("Lcl Rotation"),
      S: v3("Lcl Scaling", [1, 1, 1]),
      pre: v3("PreRotation"),
      post: v3("PostRotation"),
      roff: v3("RotationOffset"),
      rp: v3("RotationPivot"),
      soff: v3("ScalingOffset"),
      sp: v3("ScalingPivot"),
      order: Number(p.RotationOrder?.[0] ?? 0),
    };
  });

  // Takes: stack -> layers -> curve nodes -> (model, channel) + curves.
  const takes = [];
  for (const [sid, st] of byId) {
    if (st.name !== "AnimationStack") continue;
    const sp = props70(st);
    const channels = []; // { bone, kind: "T"|"R"|"S", curves: [x,y,z] }
    let tMin = Infinity;
    let tMax = -Infinity;
    for (const { child: lid } of childrenOf.get(sid) || []) {
      if (byId.get(lid)?.name !== "AnimationLayer") continue;
      for (const { child: cnid } of childrenOf.get(lid) || []) {
        const cn = byId.get(cnid);
        if (cn?.name !== "AnimationCurveNode") continue;
        const target = (parentOf.get(cnid) || []).find((c) => c.prop && index.has(c.parent));
        if (!target) continue;
        const kind = { "Lcl Translation": "T", "Lcl Rotation": "R", "Lcl Scaling": "S" }[target.prop];
        if (!kind) continue;
        const defs = props70(cn);
        const curves = [null, null, null];
        for (const { child: cid, prop } of childrenOf.get(cnid) || []) {
          const axis = { "d|X": 0, "d|Y": 1, "d|Z": 2 }[prop];
          const cv = byId.get(cid);
          if (axis == null || cv?.name !== "AnimationCurve") continue;
          const times = await arrayValues(child(cv, "KeyTime")?.props[0]);
          const values = await arrayValues(child(cv, "KeyValueFloat")?.props[0]);
          if (times.length) {
            tMin = Math.min(tMin, times[0]);
            tMax = Math.max(tMax, times[times.length - 1]);
          }
          curves[axis] = { times, values, def: Number(defs[prop]?.[0] ?? 0) };
        }
        channels.push({ bone: index.get(target.parent), kind, curves });
      }
    }
    const t0s = sp.LocalStart?.[0] != null ? Number(sp.LocalStart[0]) : tMin;
    const t1s = sp.LocalStop?.[0] != null ? Number(sp.LocalStop[0]) : tMax;
    const t0 = Number.isFinite(t0s) ? t0s / KTIME_PER_SEC : 0;
    const t1 = Number.isFinite(t1s) ? t1s / KTIME_PER_SEC : 0;
    takes.push({ name: objName(st.props[1]) || `Take ${takes.length + 1}`, t0, t1: Math.max(t0, t1), fps, channels });
  }

  /** File axes -> editor axes (+Y up). Z-up files rotate -90 deg about X. */
  const toEditor = (x, y, z) => {
    if (upAxis === 2) return upSign < 0 ? { x, y: -z, z: y } : { x, y: z, z: -y };
    if (upAxis === 0) return { x: -y, y: x * upSign, z };
    return upSign < 0 ? { x, y: -y, z: -z } : { x, y, z };
  };

  function sample(take, t) {
    const local = base.map((b) => ({ ...b, T: [...b.T], R: [...b.R], S: [...b.S] }));
    if (take) {
      const kt = t * KTIME_PER_SEC;
      for (const ch of take.channels) {
        const dst = local[ch.bone][ch.kind];
        ch.curves.forEach((c, a) => {
          if (c) dst[a] = evalCurve(c, kt);
        });
      }
    }
    const world = new Array(order.length);
    const out = new Array(order.length);
    for (let i = 0; i < order.length; i++) {
      const b = local[i];
      const Rpre = euler(b.pre);
      const Rpost = euler(b.post);
      let m = trans(b.T);
      m = mul(m, trans(b.roff));
      m = mul(m, trans(b.rp));
      m = mul(m, Rpre);
      m = mul(m, euler(b.R, b.order));
      m = mul(m, rotInv(Rpost));
      m = mul(m, trans(inv3(b.rp)));
      m = mul(m, trans(b.soff));
      m = mul(m, trans(b.sp));
      m = mul(m, scaleM(b.S));
      m = mul(m, trans(inv3(b.sp)));
      const p = bones[i].parent;
      world[i] = p >= 0 ? mul(world[p], m) : m;
      out[i] = toEditor(world[i][12], world[i][13], world[i][14]);
    }
    return out;
  }

  return { bones, takes: takes.map(({ channels, ...t }) => ({ ...t, channels })), sample, fps };
}
