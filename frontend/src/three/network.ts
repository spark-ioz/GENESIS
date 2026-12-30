import * as THREE from 'three';
import { CSS2DObject } from 'three/examples/jsm/renderers/CSS2DRenderer.js';
import { concreteTexture, glowSprite, groundTexture, noiseBump, sandTexture, soilStrataTexture, steelTextures, tapeTexture } from './textures';

export const RT = 1.3;      // trunk radius
export const RB = 0.8;      // branch radius
export const GROUND = 4.9;  // ground surface height (pipe axis is y = 0)
const JX = (k: number) => -36 + 6 * k;

export interface ViewOptions {
  cut: boolean; xray: boolean; heat: boolean; soil: number; strata: boolean;
  chambers: boolean; labels: boolean; sensors: boolean; flow: boolean;
}
export interface SegMeta {
  id: string; index: number; role: 'trunk' | 'branch'; mesh: THREE.Mesh; mat: THREE.MeshPhysicalMaterial; inner: THREE.Mesh; water: THREE.Mesh;
  radius: number; length: number; center: THREE.Vector3; risk: number; rust: number; parentValveIds: string[];
}
export interface ValveMeta {
  id: string; tag: string; type: string; name: string; group: THREE.Object3D; wheel?: THREE.Object3D; position: THREE.Vector3;
  open: boolean; turn: number; label: CSS2DObject; operable: boolean;
}
export interface SensorMeta { id: string; led: THREE.Mesh; mat: THREE.MeshStandardMaterial; position: THREE.Vector3; segment: string; label: CSS2DObject }
export interface Pick { kind: 'segment' | 'valve' | 'sensor' | 'station'; id: string }
interface FlowPath { pts: THREE.Vector3[]; len: number; gate: string[]; count: number; offset: number[]; radius: number }

export const SENSOR_DEFS: [string, string, string][] = [
  ['P-01', 'S01', 'Pump discharge'], ['P-02', 'S06', 'Trunk mid'], ['P-03', 'S12', 'Trunk end'], ['P-04', 'S14', 'Branch A'], ['P-05', 'S20', 'Branch D'],
  ['F-01', 'S02', 'Inlet flow'], ['F-02', 'S11', 'Outlet flow'], ['T-01', 'S03', 'Temperature'], ['A-01', 'S05', 'Acoustic'], ['A-02', 'S15', 'Acoustic'],
  ['A-03', 'S22', 'Acoustic'], ['V-01', 'S01', 'Vibration'], ['C-01', 'S09', 'CP potential'], ['M-01', 'S16', 'Soil moisture'],
];

export const riskColor = (r: number) => (r < 20 ? '#3ecf8e' : r < 45 ? '#ffb020' : r < 70 ? '#ff7a1a' : '#ff3b30');
const rustLevel = (r: number) => (r < 8 ? 0 : r < 30 ? 1 : r < 60 ? 2 : 3);

export function buildNetwork(design?: Record<string, any>) {
  const COATTINT: Record<string, string> = { none: '#d9b9a0', coal_tar: '#9a8472', fbe: '#c9e0d6', '3lpe': '#b9bcc2', cement_mortar: '#c4c2ba' };
  const coatTint = new THREE.Color(COATTINT[String(design?.coating ?? '')] ?? '#ffffff');
  const dk = design?.outer_diameter_mm ? Math.min(1.35, Math.max(0.7, Math.sqrt(Number(design.outer_diameter_mm) / 900))) : 1;
  const root = new THREE.Group();
  root.name = 'network';
  const segments: SegMeta[] = [];
  const valves: ValveMeta[] = [];
  const sensors: SensorMeta[] = [];
  const pickables: THREE.Object3D[] = [];
  const flowPaths: FlowPath[] = [];
  const disposables: { dispose(): void }[] = [];
  const clip = new THREE.Plane(new THREE.Vector3(0, -1, 0), 100);
  const surfaceObjs: THREE.Object3D[] = [];
  const chamberObjs: THREE.Object3D[] = [];
  const strataObjs: THREE.Object3D[] = [];
  const sensorObjs: THREE.Object3D[] = [];
  const own = <T extends { dispose(): void }>(x: T) => (disposables.push(x), x);

  // ------------------------------------------------------------------ materials
  const bump = own(noiseBump());
  const concrete = own(concreteTexture());
  const rustTex: Record<string, ReturnType<typeof steelTextures>> = {};
  const steelSet = [0, 1, 2, 3].map((l) => (rustTex[l] = steelTextures(l)));
  const cloneTex = (t: THREE.Texture, rx: number, ry: number) => { const c = t.clone(); c.repeat.set(rx, ry); c.needsUpdate = true; return c; };

  const mFlange = new THREE.MeshPhysicalMaterial({ color: '#262a2f', metalness: 0.9, roughness: 0.38, bumpMap: bump, bumpScale: 0.6, clearcoat: 0.2 });
  const mBody = new THREE.MeshPhysicalMaterial({ color: '#2d3339', metalness: 0.82, roughness: 0.42, clearcoat: 0.45, clearcoatRoughness: 0.3, bumpMap: bump, bumpScale: 0.8 });
  const mBodyWarm = new THREE.MeshPhysicalMaterial({ color: '#3a2e29', metalness: 0.8, roughness: 0.45, clearcoat: 0.4, bumpMap: bump, bumpScale: 0.8 });
  const mOrange = new THREE.MeshPhysicalMaterial({ color: '#ff7a1a', metalness: 0.25, roughness: 0.32, clearcoat: 0.7, clearcoatRoughness: 0.2 });
  const mHydrant = new THREE.MeshPhysicalMaterial({ color: '#d9480f', metalness: 0.3, roughness: 0.35, clearcoat: 0.8, clearcoatRoughness: 0.15 });
  const mSteel = new THREE.MeshStandardMaterial({ color: '#c3c7cd', metalness: 1, roughness: 0.26 });
  const mDark = new THREE.MeshStandardMaterial({ color: '#15171a', metalness: 0.6, roughness: 0.6 });
  const mConcrete = new THREE.MeshStandardMaterial({ map: concrete, color: '#a9a9a6', roughness: 0.95, metalness: 0 });
  const mScreen = new THREE.MeshStandardMaterial({ color: '#111', emissive: '#ff8a2b', emissiveIntensity: 1.4 });
  const mChamber = new THREE.MeshPhysicalMaterial({ color: '#9aa0a6', transparent: true, opacity: 0.09, roughness: 0.4, side: THREE.DoubleSide, depthWrite: false });
  const mEdge = new THREE.LineBasicMaterial({ color: '#d9dde2', transparent: true, opacity: 0.38 });
  [mFlange, mBody, mBodyWarm, mOrange, mHydrant, mSteel, mDark, mConcrete, mScreen, mChamber, mEdge].forEach(own);

  const mWater = own(new THREE.MeshPhysicalMaterial({ color: '#1f6f8f', roughness: 0.08, metalness: 0, transparent: true, opacity: 0.55, emissive: '#0c3447', emissiveIntensity: 0.6, clippingPlanes: [clip], side: THREE.DoubleSide, depthWrite: false }));
  const mInner = own(new THREE.MeshStandardMaterial({ color: '#23262b', roughness: 0.85, metalness: 0.2, side: THREE.BackSide, clippingPlanes: [clip] }));

  // ------------------------------------------------------------------ helpers
  const axisVec = (a: 'x' | 'z') => (a === 'x' ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 0, 1));
  const along = (g: THREE.BufferGeometry, a: 'x' | 'z') => { a === 'x' ? g.rotateZ(Math.PI / 2) : g.rotateX(Math.PI / 2); return g; };
  const mesh = (g: THREE.BufferGeometry, m: THREE.Material, cast = true, receive = true) => {
    own(g); const o = new THREE.Mesh(g, m); o.castShadow = cast; o.receiveShadow = receive; return o;
  };
  const add = (parent: THREE.Object3D, o: THREE.Object3D, x = 0, y = 0, z = 0) => { o.position.set(x, y, z); parent.add(o); return o; };
  const cyl = (r1: number, r2: number, h: number, seg = 32) => new THREE.CylinderGeometry(r1, r2, h, seg);
  const box = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d);

  const flangeGeo = (R: number, Rf: number, w: number, a: 'x' | 'z') => {
    const pts = [[R * 0.97, -w / 2], [Rf - 0.04, -w / 2], [Rf, -w / 2 + 0.035], [Rf, w / 2 - 0.035], [Rf - 0.04, w / 2], [R * 0.97, w / 2]].map(([x, y]) => new THREE.Vector2(x, y));
    return along(new THREE.LatheGeometry(pts, 64), a);
  };

  // bolt jobs are instanced at the end
  const boltJobs: { c: THREE.Vector3; a: 'x' | 'z'; Rb: number; n: number; len: number; s: number }[] = [];
  const bolts = (c: THREE.Vector3, a: 'x' | 'z', R: number, Rf: number, len: number) => {
    const n = R > 0.8 ? 20 : 12; boltJobs.push({ c: c.clone(), a, Rb: (R + Rf) / 2 + 0.04, n, len, s: R > 0.8 ? 1 : 0.75 });
  };
  const flange = (parent: THREE.Object3D, at: THREE.Vector3, a: 'x' | 'z', R: number, w = 0.18) => {
    const Rf = R * 1.34;
    const f = mesh(flangeGeo(R, Rf, w, a), mFlange); f.position.copy(at); parent.add(f); return f;
  };

  // ------------------------------------------------------------------ ground, soil and bedding
  const strataTex = own(soilStrataTexture());
  const soilBox = new THREE.Group(); root.add(soilBox);
  {
    const W = 104, D = 62, H = 11.6, y0 = -6.7;
    const wallMat = new THREE.MeshStandardMaterial({ map: strataTex, color: '#8d8782', roughness: 1, side: THREE.BackSide }); own(wallMat);
    const walls = mesh(box(W, H, D), wallMat, false, true); walls.position.set(-8, y0 + H / 2, 0);
    const tint = own(new THREE.MeshStandardMaterial({ color: '#4a3a2c', transparent: true, opacity: 0.1, depthWrite: false, side: THREE.DoubleSide, roughness: 1 }));
    const vol = mesh(box(W - 0.2, H - 0.2, D - 0.2), tint, false, false); vol.position.copy(walls.position); vol.renderOrder = 1;
    soilBox.add(walls, vol); strataObjs.push(walls, vol);
    // pebbles & roots of detail: instanced rocks distributed in soil
    const rockG = own(new THREE.DodecahedronGeometry(0.16, 0));
    const rockM = own(new THREE.MeshStandardMaterial({ color: '#4d4740', roughness: 0.95, bumpMap: bump, bumpScale: 2 }));
    const N = 380; const rocks = new THREE.InstancedMesh(rockG, rockM, N); rocks.castShadow = false; rocks.receiveShadow = true;
    const d = new THREE.Object3D(); let s = 3;
    const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < N; i++) {
      const x = -58 + rnd() * 100, z = (rnd() - 0.5) * 58, y = -6.2 + rnd() * 9.0;
      if (Math.abs(z) < 2.2 && Math.abs(y) < 2) { d.position.set(x, -5 + rnd(), z); } else d.position.set(x, y, z);
      d.rotation.set(rnd() * 6, rnd() * 6, rnd() * 6); const sc = 0.4 + rnd() * 1.6; d.scale.set(sc, sc * (0.6 + rnd() * 0.5), sc); d.updateMatrix(); rocks.setMatrixAt(i, d.matrix);
    }
    soilBox.add(rocks); strataObjs.push(rocks);
    // bedding sand and warning tape along every run
    const sandM = own(new THREE.MeshStandardMaterial({ map: own(sandTexture()), color: '#8a8070', roughness: 1 }));
    const tapeM = own(new THREE.MeshBasicMaterial({ map: own(tapeTexture()), side: THREE.DoubleSide }));
    const bed = (x: number, z: number, len: number, R: number, axis: 'x' | 'z') => {
      const sz = (l: number, wd: number, h: number) => (axis === 'x' ? box(l, h, wd) : box(wd, h, l));
      const under = mesh(sz(len, R * 2 + 1.2, 0.6), sandM, false, true); under.position.set(x, -R - 0.31, z); soilBox.add(under); strataObjs.push(under);
      [-1, 1].forEach((sd) => {
        const h = mesh(sz(len, 0.5, R * 0.8), sandM, false, true);
        const off = sd * (R + 0.28); h.position.set(axis === 'x' ? x : x + off, -R * 0.6, axis === 'x' ? z + off : z); soilBox.add(h); strataObjs.push(h);
      });
      const t = new THREE.Mesh(own(axis === 'x' ? new THREE.PlaneGeometry(len, 0.7) : new THREE.PlaneGeometry(0.7, len)), tapeM); t.rotation.x = -Math.PI / 2; t.position.set(x, R + 1.05, z); if (axis === 'z') t.rotation.z = Math.PI / 2 * 0; soilBox.add(t); strataObjs.push(t);
    };
    bed(0, 0, 78, RT, 'x');
    [-18, 0, 18].forEach((x) => { bed(x, 7, 13, RB, 'z'); bed(x, -7, 13, RB, 'z'); });
  }
  const groundTex = own(groundTexture());
  const groundMat = own(new THREE.MeshStandardMaterial({ map: groundTex, roughness: 1, transparent: true, opacity: 0.12, depthWrite: true }));
  const ground = mesh(box(104, 0.3, 62), groundMat, false, true); ground.position.set(-8, GROUND - 0.15, 0); ground.renderOrder = 0; root.add(ground);
  // ground texture is mapped on the top face only; sides get the same (hidden by strata walls)

  // ------------------------------------------------------------------ pipes
  const pipeSpec: { id: string; axis: 'x' | 'z'; a: number; b: number; fixed: number; role: 'trunk' | 'branch' }[] = [];
  const gh = (k: number) => ([1, 4, 5, 8, 10, 11].includes(k) ? 0.85 * RT : 0);
  for (let i = 0; i < 12; i++) pipeSpec.push({ id: `S${String(i + 1).padStart(2, '0')}`, axis: 'x', a: JX(i) + gh(i), b: JX(i + 1) - gh(i + 1), fixed: 0, role: 'trunk' });
  const branches: [number, number][] = [[3, 1], [6, -1], [9, 1], [6, 1], [3, -1], [9, -1]]; // [joint k, direction]
  branches.forEach(([k, dir], bi) => {
    const s1 = 13 + bi * 2, g = 0.85 * RB;
    pipeSpec.push({ id: `S${s1}`, axis: 'z', a: dir * (RT * 0.9), b: dir * (6 - g), fixed: JX(k), role: 'branch' });
    pipeSpec.push({ id: `S${s1 + 1}`, axis: 'z', a: dir * (6 + g), b: dir * 12, fixed: JX(k), role: 'branch' });
  });

  const pipeTexSets = new Map<string, { map: THREE.Texture; bump: THREE.Texture; rough: THREE.Texture }[]>();
  const pipeTex = (len: number, R: number) => {
    const key = `${len.toFixed(2)}-${R}`; if (pipeTexSets.has(key)) return pipeTexSets.get(key)!;
    const rx = 4, ry = len / ((2 * Math.PI * R) / 4);
    const set = steelSet.map((t) => ({ map: cloneTex(t.map, rx, ry), bump: cloneTex(t.bump, rx, ry), rough: cloneTex(t.rough, rx, ry) }));
    set.forEach((s) => { own(s.map); own(s.bump); own(s.rough); }); pipeTexSets.set(key, set); return set;
  };

  const joints: Record<string, boolean> = {};
  pipeSpec.forEach((p, idx) => {
    const R = (p.role === 'trunk' ? RT : RB) * dk;
    const len = Math.abs(p.b - p.a);
    const mid = (p.a + p.b) / 2;
    const set = pipeTex(len, R);
    const mat = new THREE.MeshPhysicalMaterial({
      map: set[0].map, bumpMap: set[0].bump, bumpScale: 1.4, roughnessMap: set[0].rough, roughness: 0.9, metalness: 0.62, clearcoat: 0.3, clearcoatRoughness: 0.4,
      emissive: new THREE.Color('#000'), emissiveIntensity: 0, clippingPlanes: [clip], side: THREE.FrontSide, transparent: false, color: coatTint,
    }); own(mat);
    const m = mesh(along(new THREE.CylinderGeometry(R, R, len, 56, 1, true), p.axis), mat);
    const center = p.axis === 'x' ? new THREE.Vector3(mid, 0, 0) : new THREE.Vector3(p.fixed, 0, mid);
    m.position.copy(center);
    root.add(m);
    const inner = mesh(along(new THREE.CylinderGeometry(R * 0.955, R * 0.955, len, 40, 1, true), p.axis), mInner, false, true); inner.position.copy(center); inner.visible = false; root.add(inner);
    const water = mesh(along(new THREE.CylinderGeometry(R * 0.93, R * 0.93, len, 40, 1, true), p.axis), mWater, false, false); water.position.copy(center); water.visible = false; water.renderOrder = 2; root.add(water);
    m.userData.pick = { kind: 'segment', id: p.id } as Pick;
    pickables.push(m);
    segments.push({ id: p.id, index: idx, role: p.role, mesh: m, mat, inner, water, radius: R, length: len, center, risk: 0, rust: 0, parentValveIds: [] });

    // end flanges + bolts
    const w = p.role === 'trunk' ? 0.18 : 0.13;
    const sgn = Math.sign(p.b - p.a);
    const ends: [number, number][] = [[p.a, sgn], [p.b, -sgn]];
    ends.forEach(([pos, inward]) => {
      const jid = `${p.axis}${p.fixed}${pos.toFixed(2)}`;
      if (p.role === 'branch' && Math.abs(pos) < RT) return; // tee end buried in trunk
      const at = p.axis === 'x' ? new THREE.Vector3(pos + inward * (w / 2), 0, 0) : new THREE.Vector3(p.fixed, 0, pos + inward * (w / 2));
      flange(root, at, p.axis, R, w);
      joints[jid] = true;
      // bolts span pair of flanges (this one and its mate); drawn once per flange end with short length
      bolts(at, p.axis, R, R * 1.34, w * 2 + 0.1);
    });
    // weld seam rings
    [0.28, 0.72].forEach((u) => {
      const weld = mesh(new THREE.TorusGeometry(R * 1.005, R * 0.022, 8, 56), mFlange, false, false);
      if (p.axis === 'x') weld.rotation.y = Math.PI / 2;
      const pos = p.a + (p.b - p.a) * u;
      weld.position.set(p.axis === 'x' ? pos : p.fixed, 0, p.axis === 'x' ? 0 : pos);
      root.add(weld);
    });
    // mid-section stencil plate with id (small data plate)
    const plate = mesh(box(0.5, 0.02, 0.28), mSteel, false, false);
    plate.position.set(p.axis === 'x' ? mid : p.fixed, R + 0.005, p.axis === 'x' ? 0 : mid); root.add(plate);
  });
  const seg = (id: string) => segments.find((s) => s.id === id)!;

  // thrust blocks, saddles, tee collars
  const saddleG = box(1.5, 0.45, 2.4), blockG = box(4.6, 1.3, 3.4);
  segments.filter((s) => s.role === 'trunk' && s.index % 2 === 0).forEach((s) => { const sd = mesh(saddleG, mConcrete); sd.position.set(s.center.x, -RT - 0.22, 0); root.add(sd); });
  branches.forEach(([k, dir]) => {
    const tb = mesh(blockG, mConcrete); tb.position.set(JX(k), -RT - 0.65, dir * 2.4); root.add(tb);
    const collar = mesh(along(new THREE.CylinderGeometry(RB * 1.24, RB * 1.24, 1.0, 40), 'z'), mBody); collar.position.set(JX(k), 0, dir * (RT + 0.35)); root.add(collar);
    flange(root, new THREE.Vector3(JX(k), 0, dir * (RT + 0.95)), 'z', RB, 0.13);
    bolts(new THREE.Vector3(JX(k), 0, dir * (RT + 0.95)), 'z', RB, RB * 1.34, 0.36);
  });

  // ------------------------------------------------------------------ valve builders
  const labelDiv = (text: string) => { const d = document.createElement('div'); d.className = 'tag3d'; d.textContent = text; return new CSS2DObject(d); };
  const handwheel = (R: number, size = 0.85, mat: THREE.Material = mOrange) => {
    const g = new THREE.Group();
    const rim = mesh(new THREE.TorusGeometry(R * size, R * 0.07, 14, 40), mat); rim.rotation.x = Math.PI / 2; g.add(rim);
    const hub = mesh(cyl(R * 0.16, R * 0.16, R * 0.22, 20), mat); g.add(hub);
    for (let i = 0; i < 4; i++) { const sp = mesh(box(R * size * 2, R * 0.07, R * 0.07), mat); sp.rotation.y = (i * Math.PI) / 4; g.add(sp); }
    return g;
  };
  const registerValve = (g: THREE.Object3D, id: string, tag: string, type: string, name: string, pos: THREE.Vector3, wheel?: THREE.Object3D, operable = true, labelY = 4.3) => {
    const label = labelDiv(tag); label.position.set(0, labelY, 0); g.add(label);
    g.userData.pick = { kind: 'valve', id } as Pick; pickables.push(g);
    valves.push({ id, tag, type, name, group: g, wheel, position: pos.clone(), open: true, turn: 0, label, operable });
  };
  const bodyEnds = (g: THREE.Group, a: 'x' | 'z', R: number, L: number) => {
    const dv = axisVec(a);
    [1, -1].forEach((s) => { const f = mesh(flangeGeo(R * 1.02, R * 1.34, 0.18 * R, a), mFlange); f.position.copy(dv.clone().multiplyScalar((s * (L - 0.18 * R)) / 2)); g.add(f); });
  };

  const gateValve = (a: 'x' | 'z', R: number, motor = false) => {
    const g = new THREE.Group(); const L = R * 1.7;
    g.add(mesh(along(cyl(R * 1.14, R * 1.14, L - 0.36 * R, 40), a), mBody));
    bodyEnds(g, a, R, L);
    const neck = mesh(cyl(R * 0.66, R * 0.78, R * 1.0, 32), mBody); neck.position.y = R * 0.95; g.add(neck);
    const bf = mesh(cyl(R * 0.86, R * 0.86, 0.12 * R, 32), mFlange); bf.position.y = R * 1.5; g.add(bf);
    const perp = a === 'x' ? 'z' : 'x';
    [-1, 1].forEach((s) => { const arm = mesh(box(R * 0.09, R * 1.45, R * 0.09), mBody); arm.position.set(perp === 'x' ? s * R * 0.55 : 0, R * 2.25, perp === 'z' ? s * R * 0.55 : 0); g.add(arm); });
    const cross = mesh(box(perp === 'x' ? R * 1.3 : R * 0.16, R * 0.16, perp === 'z' ? R * 1.3 : R * 0.16), mBody); cross.position.y = R * 2.98; g.add(cross);
    const stem = mesh(cyl(R * 0.055, R * 0.055, R * 1.8, 12), mSteel); stem.position.y = R * 2.4; g.add(stem);
    const wheel = handwheel(R, motor ? 0.55 : 0.85); wheel.position.y = R * 3.2; g.add(wheel);
    if (motor) {
      const mt = mesh(cyl(R * 0.3, R * 0.3, R * 0.9, 24), mOrange); mt.rotation.z = Math.PI / 2; mt.position.set(R * 0.62, R * 3.2, 0); g.add(mt);
      const gb = mesh(box(R * 0.7, R * 0.45, R * 0.55), mBody); gb.position.set(0, R * 3.2, 0); g.add(gb);
    }
    return { g, wheel };
  };
  const butterfly = (a: 'x' | 'z', R: number) => {
    const g = new THREE.Group(); const L = R * 1.7;
    g.add(mesh(along(cyl(R * 1.12, R * 1.12, L - 0.36 * R, 48), a), mBody));
    bodyEnds(g, a, R, L);
    const nk = mesh(cyl(R * 0.3, R * 0.3, R * 1.5, 20), mBody); nk.position.y = R * 1.1; g.add(nk);
    const gb = mesh(cyl(R * 0.62, R * 0.62, R * 0.85, 32), mBody); gb.position.y = R * 2.0; g.add(gb);
    const cap = mesh(new THREE.SphereGeometry(R * 0.62, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), mBody); cap.position.y = R * 2.42; g.add(cap);
    const wheel = handwheel(R, 0.5); wheel.rotation.z = Math.PI / 2; wheel.position.set(R * 0.75, R * 2.0, 0); g.add(wheel);
    const ind = mesh(box(R * 0.5, R * 0.1, R * 0.1), mOrange); ind.position.y = R * 2.62; g.add(ind);
    return { g, wheel };
  };
  const checkValve = (a: 'x' | 'z', R: number) => {
    const g = new THREE.Group(); const L = R * 1.7;
    g.add(mesh(along(cyl(R * 1.1, R * 1.1, L - 0.36 * R, 40), a), mBodyWarm));
    bodyEnds(g, a, R, L);
    const bulge = mesh(new THREE.SphereGeometry(R * 1.0, 40, 24), mBodyWarm); bulge.scale.set(1.0, 0.85, 1.0); bulge.position.y = R * 0.55; g.add(bulge);
    const cover = mesh(cyl(R * 0.62, R * 0.62, R * 0.16, 36), mFlange); cover.position.y = R * 1.4; g.add(cover);
    for (let i = 0; i < 8; i++) { const b = mesh(cyl(R * 0.04, R * 0.04, R * 0.1, 6), mSteel); const ang = (i / 8) * Math.PI * 2; b.position.set(Math.cos(ang) * R * 0.5, R * 1.5, Math.sin(ang) * R * 0.5); g.add(b); }
    const perp = a === 'x' ? 'z' : 'x'; const sgn = 1;
    const shaft = mesh(cyl(R * 0.07, R * 0.07, R * 2.6, 12), mSteel); shaft.rotation.x = perp === 'z' ? Math.PI / 2 : 0; shaft.rotation.z = perp === 'x' ? Math.PI / 2 : 0; shaft.position.y = R * 0.9; g.add(shaft);
    const arm = mesh(box(R * 0.12, R * 1.5, R * 0.12), mOrange); arm.position.set(perp === 'x' ? sgn * R * 1.25 : 0, R * 0.2, perp === 'z' ? sgn * R * 1.25 : 0); arm.rotation.z = perp === 'z' ? 0.25 : 0; g.add(arm);
    const wt = mesh(cyl(R * 0.3, R * 0.3, R * 0.3, 24), mOrange); wt.position.set(perp === 'x' ? sgn * R * 1.25 : 0, -R * 0.55, perp === 'z' ? sgn * R * 1.25 : 0); g.add(wt);
    return { g };
  };
  const flowmeter = (a: 'x' | 'z', R: number) => {
    const g = new THREE.Group(); const L = R * 1.7;
    g.add(mesh(along(cyl(R * 1.18, R * 1.18, L - 0.36 * R, 48), a), mBody));
    bodyEnds(g, a, R, L);
    const nk = mesh(cyl(R * 0.2, R * 0.2, R * 1.0, 16), mBody); nk.position.y = R * 1.4; g.add(nk);
    const tx = mesh(box(R * 0.9, R * 0.62, R * 0.5), mBody); tx.position.y = R * 2.1; g.add(tx);
    const sc = mesh(box(R * 0.62, R * 0.28, R * 0.02), mScreen, false, false); sc.position.set(0, R * 2.14, R * 0.26); g.add(sc);
    return { g };
  };

  const placeInline = (g: THREE.Group, a: 'x' | 'z', pos: THREE.Vector3) => { g.position.copy(pos); root.add(g); };

  // ---- chambers (translucent glass boxes with a manhole lid at the surface)
  const lidG = new THREE.CylinderGeometry(0.62, 0.62, 0.1, 40); own(lidG);
  const manhole = (x: number, z: number) => {
    const lid = mesh(lidG, mDark); lid.position.set(x, GROUND + 0.05, z); root.add(lid); surfaceObjs.push(lid);
    const ring = mesh(new THREE.TorusGeometry(0.62, 0.05, 8, 36), mFlange); ring.rotation.x = Math.PI / 2; ring.position.set(x, GROUND + 0.09, z); root.add(ring); surfaceObjs.push(ring);
    for (let i = 0; i < 2; i++) { const bar = mesh(box(1.0, 0.03, 0.08), mFlange, false, false); bar.position.set(x, GROUND + 0.11, z); bar.rotation.y = i * Math.PI / 2 + 0.4; root.add(bar); surfaceObjs.push(bar); }
  };
  const chamber = (x: number, z: number, w: number, d: number, R: number) => {
    const bottom = -R - 0.9, h = GROUND - bottom;
    const c = mesh(box(w, h, d), mChamber, false, false); c.position.set(x, bottom + h / 2, z); c.renderOrder = 3; root.add(c); chamberObjs.push(c);
    const e = new THREE.LineSegments(own(new THREE.EdgesGeometry(box(w, h, d))), mEdge); e.position.copy(c.position); root.add(e); chamberObjs.push(e);
    const floor = mesh(box(w, 0.25, d), mConcrete, false, true); floor.position.set(x, bottom, z); root.add(floor); chamberObjs.push(floor);
    manhole(x, z + d * 0.28);
  };

  // ---- trunk valves
  const mkInline = (k: number, type: 'gate' | 'butterfly' | 'check' | 'meter', id: string, tag: string, name: string, motor = false) => {
    const R = RT; const pos = new THREE.Vector3(JX(k), 0, 0);
    let res: { g: THREE.Group; wheel?: THREE.Object3D };
    if (type === 'gate') res = gateValve('x', R, motor); else if (type === 'butterfly') res = butterfly('x', R); else if (type === 'check') res = checkValve('x', R); else res = flowmeter('x', R);
    placeInline(res.g, 'x', pos); registerValve(res.g, id, tag, type === 'meter' ? 'Flow meter' : type === 'gate' ? (motor ? 'Motorised gate valve' : 'Gate valve') : type === 'butterfly' ? 'Butterfly valve' : 'Swing check valve', name, pos, res.wheel, type !== 'check' && type !== 'meter', 4.6);
    chamber(pos.x, 0, 5.6, 5.0, RT);
    return res;
  };
  mkInline(1, 'butterfly', 'BV-01', 'BV-01', 'Trunk isolation butterfly');
  mkInline(4, 'gate', 'GV-01', 'GV-01', 'Trunk sectional gate valve');
  mkInline(5, 'meter', 'FM-01', 'FM-01', 'Electromagnetic flow meter');
  mkInline(8, 'check', 'CV-01', 'CV-01', 'Surge check valve');
  mkInline(10, 'gate', 'GV-02', 'GV-02', 'Motorised sectional gate valve', true);
  mkInline(11, 'butterfly', 'BV-02', 'BV-02', 'Downstream butterfly');

  // ---- air release valves on trunk crown
  const airValve = (k: number, id: string, tag: string) => {
    const x = JX(k); const g = new THREE.Group(); g.position.set(x, 0, 0);
    const riser = mesh(cyl(0.2, 0.2, 2.3, 24), mBody); riser.position.y = RT + 1.0; g.add(riser);
    const f1 = mesh(new THREE.LatheGeometry([[0.19, -0.05], [0.36, -0.05], [0.36, 0.05], [0.19, 0.05]].map(([a, b]) => new THREE.Vector2(a, b)), 32), mFlange); f1.position.y = RT + 0.2; g.add(f1);
    const iso = mesh(box(0.45, 0.45, 0.45), mBody); iso.position.y = RT + 1.0; g.add(iso);
    const wh = handwheel(0.45, 0.8); wh.position.y = RT + 1.55; g.add(wh);
    const body = mesh(cyl(0.42, 0.42, 1.0, 28), mBody); body.position.y = RT + 2.5; g.add(body);
    const dome = mesh(new THREE.SphereGeometry(0.42, 28, 16, 0, Math.PI * 2, 0, Math.PI / 2), mOrange); dome.position.y = RT + 3.0; g.add(dome);
    root.add(g);
    registerValve(g, id, tag, 'Air release valve', 'Combination air valve', new THREE.Vector3(x, RT + 2, 0), wh, true, 4.2 - 0.6);
    chamber(x, 0, 2.6, 2.6, RT);
  };
  airValve(2, 'AV-01', 'AV-01'); airValve(7, 'AV-02', 'AV-02');

  // ---- branch valves + hydrants
  const hydrantAssembly = (x: number, z: number, idx: number) => {
    const g = new THREE.Group(); g.position.set(x, 0, z);
    const riser = mesh(cyl(0.22, 0.22, GROUND - RB, 24), mBody); riser.position.y = RB + (GROUND - RB) / 2 - 0.1; g.add(riser);
    const rfm = mesh(new THREE.LatheGeometry([[0.2, -0.05], [0.4, -0.05], [0.4, 0.05], [0.2, 0.05]].map(([a, b]) => new THREE.Vector2(a, b)), 32), mFlange); rfm.position.y = RB + 0.15; g.add(rfm);
    const iso = mesh(box(0.5, 0.5, 0.5), mBody); iso.position.y = RB + 1.0; g.add(iso);
    const wh = handwheel(0.5, 0.75); wh.position.y = RB + 1.7; g.add(wh);
    const barrel = mesh(cyl(0.24, 0.27, 1.4, 28), mHydrant); barrel.position.y = GROUND + 0.7; g.add(barrel);
    const base = mesh(cyl(0.34, 0.34, 0.14, 28), mHydrant); base.position.y = GROUND + 0.1; g.add(base);
    const bonnet = mesh(new THREE.SphereGeometry(0.28, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2), mHydrant); bonnet.position.y = GROUND + 1.4; g.add(bonnet);
    const nut = mesh(cyl(0.08, 0.08, 0.14, 5), mSteel); nut.position.y = GROUND + 1.72; g.add(nut);
    [-1, 1].forEach((s) => { const n = mesh(along(cyl(0.12, 0.12, 0.3, 20), 'x'), mHydrant); n.position.set(s * 0.32, GROUND + 0.95, 0); g.add(n); const cap = mesh(along(cyl(0.14, 0.14, 0.08, 20), 'x'), mSteel); cap.position.set(s * 0.5, GROUND + 0.95, 0); g.add(cap); });
    const pn = mesh(along(cyl(0.16, 0.16, 0.3, 20), 'z'), mHydrant); pn.position.set(0, GROUND + 0.7, 0.3); g.add(pn);
    root.add(g); surfaceObjs.push(barrel, base, bonnet, nut);
    const id = `HY-0${idx + 1}`;
    registerValve(g, id, id, 'Fire hydrant', 'Hydrant with isolation valve', new THREE.Vector3(x, GROUND + 0.7, z), wh, true, GROUND + 2.4);
    // blind flange on branch end
    const endZ = z > 0 ? 12.12 : -12.12;
    const cap = mesh(cyl(RB * 1.34, RB * 1.34, 0.14, 40), mFlange); cap.rotation.x = Math.PI / 2; cap.position.set(x, 0, endZ + (z > 0 ? 0.0 : 0.0)); root.add(cap);
  };
  branches.forEach(([k, dir], bi) => {
    const x = JX(k);
    const pos = new THREE.Vector3(x, 0, dir * 6);
    const { g, wheel } = gateValve('z', RB);
    placeInline(g, 'z', pos);
    const letter = String.fromCharCode(65 + bi);
    registerValve(g, `GV-B${letter}`, `GV-B${letter}`, 'Gate valve', `Branch ${letter} isolation valve`, pos, wheel, true, 2.9);
    chamber(x, dir * 6, 3.4, 3.8, RB);
    hydrantAssembly(x, dir * 11.1, bi);
    // thrust anchor at end
    const blk = mesh(box(1.8, 1.0, 1.4), mConcrete); blk.position.set(x, -RB - 0.5, dir * 12.2); root.add(blk);
  });

  // ---- blow-off at the trunk terminus
  {
    const x = JX(12) + 0.12; const g = new THREE.Group();
    const cap = mesh(cyl(RT * 1.34, RT * 1.34, 0.2, 56), mFlange); cap.rotation.z = Math.PI / 2; cap.position.set(x, 0, 0); g.add(cap);
    const drain = mesh(cyl(0.28, 0.28, 2.4, 24), mBody); drain.position.set(x - 0.4, RT + 1.0, 0.0); g.add(drain);
    const bv = mesh(box(0.7, 0.7, 0.7), mBody); bv.position.set(x - 0.4, RT + 1.2, 0); g.add(bv);
    const wh = handwheel(0.7, 0.75); wh.position.set(x - 0.4, RT + 2.2, 0); g.add(wh);
    root.add(g); registerValve(g, 'BO-01', 'BO-01', 'Blow-off valve', 'Terminal blow-off / drain', new THREE.Vector3(x, RT + 1.5, 0), wh, true, 3.4);
    chamber(x - 0.6, 0, 3.4, 3.4, RT);
  }

  // ---- pump station + surge vessel (above ground, x < -36)
  {
    const g = new THREE.Group(); g.userData.pick = { kind: 'station', id: 'PUMP' } as Pick;
    const stub = mesh(along(new THREE.CylinderGeometry(RT, RT, 6.4, 56, 1, false), 'x'), mBody); stub.position.set(-39.2, 0, 0); root.add(stub);
    flange(root, new THREE.Vector3(JX(0) - 0.09, 0, 0), 'x', RT);
    bolts(new THREE.Vector3(JX(0) - 0.09, 0, 0), 'x', RT, RT * 1.34, 0.4);
    const riser = mesh(cyl(RT * 0.8, RT * 0.8, GROUND + 1.2, 40), mBody); riser.position.set(-42, (GROUND + 0.4) / 2, 0); root.add(riser);
    const elbow = mesh(new THREE.SphereGeometry(RT * 0.8, 40, 24), mBody); elbow.position.set(-42, 0, 0); root.add(elbow);
    // building
    const wallM = own(new THREE.MeshStandardMaterial({ color: '#2a2d31', roughness: 0.7, metalness: 0.2, bumpMap: bump, bumpScale: 0.6 }));
    const roofM = own(new THREE.MeshStandardMaterial({ color: '#1b1d20', roughness: 0.6, metalness: 0.5 }));
    const house = mesh(box(11, 5, 8), wallM); house.position.set(-47, GROUND + 2.5, -1); g.add(house);
    const roof = mesh(box(11.8, 0.4, 8.8), roofM); roof.position.set(-47, GROUND + 5.2, -1); g.add(roof);
    const stripe = mesh(box(11.05, 0.35, 8.05), mOrange); stripe.position.set(-47, GROUND + 4.55, -1); g.add(stripe);
    for (let i = 0; i < 3; i++) { const win = mesh(box(1.4, 1.5, 0.1), new THREE.MeshStandardMaterial({ color: '#111', emissive: '#ff9a3c', emissiveIntensity: 1.2 }), false, false); win.position.set(-50 + i * 3, GROUND + 2.6, 3.06); g.add(win); }
    const door = mesh(box(1.9, 3.2, 0.12), mDark); door.position.set(-44.2, GROUND + 1.6, 3.06); g.add(door);
    const vessel = mesh(new THREE.CapsuleGeometry(1.5, 4.0, 12, 32), mBody); vessel.position.set(-42, GROUND + 3.4, -7); g.add(vessel);
    const band = mesh(new THREE.TorusGeometry(1.52, 0.06, 8, 40), mOrange); band.rotation.x = Math.PI / 2; band.position.set(-42, GROUND + 3.4, -7); g.add(band);
    [-0.85, 0.85].forEach((s) => { const leg = mesh(cyl(0.12, 0.12, 2.0, 10), mFlange); leg.position.set(-42 + s, GROUND + 0.9, -7 + 0.4); g.add(leg); });
    const pipe2 = mesh(cyl(0.3, 0.3, 7, 20), mBody); pipe2.rotation.x = Math.PI / 2; pipe2.position.set(-42, GROUND + 0.5, -3.5); g.add(pipe2);
    root.add(g); surfaceObjs.push(g); pickables.push(g);
    const label = labelDiv('PS-01'); label.position.set(-47, GROUND + 7.2, -1); g.add(label);
    valves.push({ id: 'PUMP', tag: 'PS-01', type: 'Pump station', name: 'Booster pump station + surge vessel', group: g, position: new THREE.Vector3(-47, GROUND + 2, -1), open: true, turn: 0, label, operable: false });
  }

  // ------------------------------------------------------------------ bolts (instanced)
  {
    const shank = own(new THREE.CylinderGeometry(0.04, 0.04, 1, 8)), nutG = own(new THREE.CylinderGeometry(0.085, 0.085, 0.07, 6));
    const total = boltJobs.reduce((a, j) => a + j.n, 0);
    const shanks = new THREE.InstancedMesh(shank, mSteel, total), nuts = new THREE.InstancedMesh(nutG, mSteel, total * 2);
    shanks.castShadow = nuts.castShadow = true;
    const d = new THREE.Object3D(); let si = 0, ni = 0; const up = new THREE.Vector3(0, 1, 0);
    boltJobs.forEach((j) => {
      const av = axisVec(j.a); const q = new THREE.Quaternion().setFromUnitVectors(up, av);
      const u = new THREE.Vector3(0, 1, 0), v = j.a === 'x' ? new THREE.Vector3(0, 0, 1) : new THREE.Vector3(1, 0, 0);
      for (let i = 0; i < j.n; i++) {
        const ang = (i / j.n) * Math.PI * 2; const p = j.c.clone().addScaledVector(u, Math.cos(ang) * j.Rb).addScaledVector(v, Math.sin(ang) * j.Rb);
        d.position.copy(p); d.quaternion.copy(q); d.scale.set(j.s, j.len, j.s); d.updateMatrix(); shanks.setMatrixAt(si++, d.matrix);
        [-1, 1].forEach((sg) => { d.position.copy(p).addScaledVector(av, (sg * j.len) / 2); d.scale.set(j.s, 1, j.s); d.updateMatrix(); nuts.setMatrixAt(ni++, d.matrix); });
      }
    });
    root.add(shanks, nuts);
  }

  // ------------------------------------------------------------------ sensors
  const glow = own(glowSprite('255,150,50'));
  SENSOR_DEFS.forEach(([id, segId, name]) => {
    const s = seg(segId); if (!s) return;
    const g = new THREE.Group(); const R = s.radius;
    const off = (['V-01', 'F-02', 'P-05', 'A-02'].includes(id) ? -1 : 1) * 0.35;
    const x = s.role === 'trunk' ? s.center.x + off * 4 : s.center.x; const z = s.role === 'trunk' ? 0 : s.center.z + off * 2;
    const clamp = mesh(new THREE.TorusGeometry(R * 1.04, 0.07, 10, 40), mFlange); if (s.role === 'trunk') clamp.rotation.y = Math.PI / 2; clamp.position.set(x, 0, z); g.add(clamp);
    const bx = mesh(box(0.5, 0.3, 0.4), mBody); bx.position.set(x, R + 0.2, z); g.add(bx);
    const lm = new THREE.MeshStandardMaterial({ color: '#111', emissive: '#3ecf8e', emissiveIntensity: 2.2 }); own(lm);
    const led = mesh(new THREE.SphereGeometry(0.09, 12, 8), lm, false, false); led.position.set(x, R + 0.42, z); g.add(led);
    const cable = mesh(cyl(0.03, 0.03, GROUND - R - 0.4, 6), mDark, false, false); cable.position.set(x, R + 0.4 + (GROUND - R - 0.4) / 2, z); g.add(cable);
    const post = mesh(box(0.34, 0.9, 0.3), mBody); post.position.set(x, GROUND + 0.45, z); g.add(post);
    const pled = mesh(new THREE.SphereGeometry(0.06, 8, 6), lm, false, false); pled.position.set(x, GROUND + 0.95, z); g.add(pled);
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color: '#ffffff', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.8 })); sp.scale.set(1.2, 1.2, 1); sp.position.set(x, GROUND + 0.95, z); g.add(sp);
    g.userData.pick = { kind: 'sensor', id } as Pick; pickables.push(g);
    const label = labelDiv(id); label.position.set(x, GROUND + 1.6, z); g.add(label);
    root.add(g); sensorObjs.push(g);
    sensors.push({ id, led, mat: lm, position: new THREE.Vector3(x, R + 0.4, z), segment: segId, label });
    void name;
  });

  // ------------------------------------------------------------------ flow paths for tracer particles
  const P = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
  const gatingK = [1, 4, 8, 10, 11];
  const gateId: Record<number, string> = { 1: 'BV-01', 4: 'GV-01', 8: 'CV-01', 10: 'GV-02', 11: 'BV-02' };
  const stops = [JX(0), ...gatingK.map(JX), JX(12)];
  for (let i = 0; i < stops.length - 1; i++) {
    const len = stops[i + 1] - stops[i];
    const gate = gatingK.slice(0, i).map((k) => gateId[k]);
    flowPaths.push({ pts: [P(stops[i], 0, 0), P(stops[i + 1], 0, 0)], len, gate, count: Math.max(8, Math.round(len * 2.4)), offset: [], radius: RT * 0.55 });
  }
  branches.forEach(([k, dir], bi) => {
    const letter = String.fromCharCode(65 + bi);
    const gate = gatingK.filter((g) => g < k).map((g) => gateId[g]);
    flowPaths.push({ pts: [P(JX(k), 0, 0), P(JX(k), 0, dir * 12)], len: 12, gate: [...gate, `GV-B${letter}`], count: 26, offset: [], radius: RB * 0.5 });
  });
  flowPaths.forEach((fp) => { for (let i = 0; i < fp.count; i++) fp.offset.push(Math.random()); });
  const totalParticles = flowPaths.reduce((a, f) => a + f.count, 0);
  const partGeo = own(new THREE.BufferGeometry()); partGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(totalParticles * 3), 3));
  const partMat = own(new THREE.PointsMaterial({ map: glow, size: 0.55, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, color: '#ffa040', clippingPlanes: [clip] }));
  const particles = new THREE.Points(partGeo, partMat); particles.frustumCulled = false; particles.visible = true; root.add(particles);

  // ------------------------------------------------------------------ leak jets for critical sections
  const leakMat = own(new THREE.PointsMaterial({ map: glow, size: 0.5, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, color: '#8fd3ff' }));
  const leaks: { seg: SegMeta; pts: THREE.Points; seeds: Float32Array }[] = [];
  segments.forEach((s) => {
    const g = own(new THREE.BufferGeometry()); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(48 * 3), 3));
    const pts = new THREE.Points(g, leakMat); pts.frustumCulled = false; pts.visible = false; root.add(pts);
    leaks.push({ seg: s, pts, seeds: Float32Array.from({ length: 48 }, () => Math.random()) });
  });
  const wetMat = own(new THREE.MeshBasicMaterial({ map: glow, color: '#0a0805', transparent: true, opacity: 0.7, depthWrite: false }));
  const wet = new Map<string, THREE.Mesh>();
  segments.forEach((s) => { const w = new THREE.Mesh(own(new THREE.PlaneGeometry(5, 5)), wetMat); w.rotation.x = -Math.PI / 2; w.position.set(s.center.x, GROUND + 0.18, s.center.z); w.visible = false; root.add(w); wet.set(s.id, w); });

  // ------------------------------------------------------------------ state application
  const tmp = new THREE.Color();
  function setRisks(risks: number[]) {
    segments.forEach((s, i) => {
      const r = risks[i] ?? 0; s.risk = r;
      const lvl = rustLevel(r); s.rust = lvl;
      const set = pipeTex(s.length, s.radius)[lvl];
      s.mat.map = set.map; s.mat.bumpMap = set.bump; s.mat.roughnessMap = set.rough; s.mat.bumpScale = 1.0 + lvl * 1.2; s.mat.needsUpdate = false;
    });
  }
  let options: ViewOptions = { cut: false, xray: false, heat: false, soil: 0.12, strata: true, chambers: true, labels: true, sensors: true, flow: true };
  let selectedSeg: string | null = null;
  function setOptions(o: ViewOptions) {
    options = o;
    clip.constant = o.cut ? 0.06 : 100;
    segments.forEach((s) => {
      s.inner.visible = o.cut || o.xray; s.water.visible = o.cut || o.xray;
      s.mat.transparent = o.xray; s.mat.opacity = o.xray ? 0.2 : 1; s.mat.depthWrite = !o.xray;
      s.mat.needsUpdate = true;
    });
    groundMat.opacity = Math.max(0.02, o.soil); groundMat.transparent = o.soil < 0.99; groundMat.needsUpdate = true;
    strataObjs.forEach((x) => (x.visible = o.strata));
    chamberObjs.forEach((x) => (x.visible = o.chambers));
    sensorObjs.forEach((x) => (x.visible = o.sensors));
    valves.forEach((v) => (v.label.visible = o.labels && !v.id.startsWith('HY')));
    sensors.forEach((s) => (s.label.visible = false));
    particles.visible = o.flow;
  }
  function select(id: string | null) { selectedSeg = id; }
  const closedIds = () => new Set(valves.filter((v) => !v.open).map((v) => v.id));
  function toggleValve(id: string) {
    const v = valves.find((x) => x.id === id); if (!v || !v.operable) return false; v.open = !v.open; return v.open;
  }
  const risky = new Map<string, number>();

  // per-frame
  const pos = partGeo.getAttribute('position') as THREE.BufferAttribute;
  function update(t: number, dt: number, flowSpeed: number, sensorStatus: Record<string, string>, risks: number[]) {
    const closed = closedIds();
    let n = 0;
    flowPaths.forEach((fp) => {
      const active = !fp.gate.some((g) => closed.has(g));
      for (let i = 0; i < fp.count; i++) {
        if (!active) { pos.setXYZ(n++, 0, -999, 0); continue; }
        const u = (fp.offset[i] + t * 0.045 * flowSpeed * (6 / Math.max(fp.len, 6))) % 1;
        const a = fp.pts[0], b = fp.pts[1];
        const ang = fp.offset[i] * 97.3 + i * 2.4, rr = fp.radius * (0.2 + 0.8 * ((i * 0.618) % 1));
        const px = a.x + (b.x - a.x) * u, pz = a.z + (b.z - a.z) * u;
        const alongX = Math.abs(b.x - a.x) > 0.01;
        pos.setXYZ(n++, alongX ? px : px + Math.cos(ang) * rr, Math.sin(ang) * rr, alongX ? pz + Math.cos(ang) * rr : pz);
      }
    });
    pos.needsUpdate = true;

    // handwheel animation
    valves.forEach((v) => {
      const target = v.open ? 0 : Math.PI * 3;
      v.turn += (target - v.turn) * Math.min(1, dt * 4);
      if (v.wheel) v.wheel.rotation.y = v.turn;
    });

    // risk visual, pulsing for critical
    segments.forEach((s, i) => {
      const r = risks[i] ?? s.risk;
      if (options.heat) { tmp.set(riskColor(r)); s.mat.emissive.copy(tmp); s.mat.emissiveIntensity = 0.5 + (r >= 70 ? 0.25 * Math.sin(t * 5) : 0); }
      else if (r >= 70) { s.mat.emissive.set('#ff2a1a'); s.mat.emissiveIntensity = 0.12 + 0.1 * Math.sin(t * 4); }
      else { s.mat.emissiveIntensity = 0; }
      if (selectedSeg === s.id) { s.mat.emissive.set('#ff7a1a'); s.mat.emissiveIntensity = 0.28 + 0.1 * Math.sin(t * 6); }
      risky.set(s.id, r);
    });
    // leaks
    leaks.forEach((l, i) => {
      const r = risks[i] ?? 0; const on = r >= 70;
      l.pts.visible = on; wet.get(l.seg.id)!.visible = on;
      if (!on) return;
      const p = l.pts.geometry.getAttribute('position') as THREE.BufferAttribute;
      for (let k = 0; k < 48; k++) {
        const u = (l.seeds[k] + t * 0.8) % 1; const ang = l.seeds[k] * 40;
        const vy = 5.2 * u - 6.5 * u * u; const spread = 0.9 * u;
        p.setXYZ(k, l.seg.center.x + Math.cos(ang) * spread, l.seg.radius + vy * 1.2, l.seg.center.z + Math.sin(ang) * spread);
      }
      p.needsUpdate = true;
    });
    // sensor LEDs
    sensors.forEach((s) => {
      const st = sensorStatus[s.id] ?? 'ok';
      s.mat.emissive.set(st === 'alarm' ? '#ff3b30' : st === 'warn' ? '#ffb020' : '#3ecf8e');
      s.mat.emissiveIntensity = 1.6 + 0.9 * Math.sin(t * (st === 'alarm' ? 9 : 3) + s.position.x);
    });
  }

  function dispose() { disposables.forEach((d) => { try { d.dispose(); } catch { /* ignore */ } }); root.traverse((o) => { const m = o as THREE.Mesh; if (m.geometry) m.geometry.dispose(); }); }

  setRisks(new Array(24).fill(0)); setOptions(options);
  return { root, segments, valves, sensors, pickables, clip, setRisks, setOptions, update, select, toggleValve, dispose, groundTop: ground };
}
export type Network = ReturnType<typeof buildNetwork>;
