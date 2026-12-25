import * as THREE from 'three';
import { createKit, type SceneAsset } from './kit';
import type { ViewOptions } from './network';
import { concreteTexture, groundTexture } from './textures';

export const BRIDGE_GROUND = 0;
export interface BridgeDesign { span_m?: number; rise_ratio?: number; deck_width_m?: number; rib_area_m2?: number; n_arches?: number; material?: string }

export function buildBridge(d: BridgeDesign = {}) {
  const span = d.span_m ?? 180, rise = d.rise_ratio ?? 0.15, deckW = (d.deck_width_m ?? 14) * 0.67, area = d.rib_area_m2 ?? 6, N = Math.max(1, Math.round(d.n_arches ?? 1));
  const steel = d.material === 'steel';
  const H = span * (24 / 180);                       // half span in scene units
  const W = (2 * H) / N, A = W / 2;                  // one arch: width and half width
  const RISE = Math.max(2.5, rise * W);
  const DECK_Y = RISE + 4.2, ZR = Math.min(0.36 * deckW, deckW / 2 - 0.9), sz = Math.sqrt(area / 6);
  const archX = (k: number) => -H + W * (k + 0.5);
  const archY = (x: number) => { const k = Math.min(N - 1, Math.max(0, Math.floor((x + H) / W))); const u = (x - archX(k)) / A; return RISE * (1 - u * u); };
  const frac = (x: number) => Math.min(0.999, Math.max(0, (x + H) / (2 * H)));
  const k = createKit(); const { root } = k;
  const concTex = k.own(concreteTexture()); const grdTex = k.own(groundTexture()); concTex.repeat.set(2, 2);
  const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
  const body = (c: string) => (steel ? k.mat('#7d858f', { metalness: 0.85, roughness: 0.38, bumpMap: k.bump }) : k.mat(c, { map: concTex, metalness: 0.05, roughness: 0.88 }));

  const bed = k.mesh(new THREE.BoxGeometry(Math.max(220, 2 * H + 170), 3, 90), k.mat(document.documentElement.dataset.theme === 'light' ? '#e4d8bf' : '#3a3328', { map: grdTex, metalness: 0, roughness: 1 })); bed.position.set(0, -7.5, 0); root.add(bed);
  for (const s of [-1, 1]) {
    const cx = s * (H + 4 + 40);
    const bank = k.mesh(new THREE.BoxGeometry(80, 9, 90), k.mat(document.documentElement.dataset.theme === 'light' ? '#d3c29c' : '#3a362e', { map: grdTex, metalness: 0, roughness: 1 })); bank.position.set(cx, -2.5, 0); root.add(bank);
    const top = k.mesh(new THREE.BoxGeometry(80, 0.4, 90), k.mat(document.documentElement.dataset.theme === 'light' ? '#cdbb94' : '#3f3b32', { metalness: 0, roughness: 1 })); top.position.set(cx, 2.2, 0); root.add(top);
  }
  const waterMat = k.own(new THREE.MeshPhysicalMaterial({ color: '#173c4a', metalness: 0.1, roughness: 0.55, transparent: true, opacity: 0.82, bumpMap: k.bump, bumpScale: 1.2, clearcoat: 0.25, envMapIntensity: 0.6 }));
  const water = new THREE.Mesh(k.own(new THREE.PlaneGeometry(2 * H + 8, 90)), waterMat); water.rotation.x = -Math.PI / 2; water.position.set(0, -2.8, 0); root.add(water);
  k.bump.wrapS = k.bump.wrapT = THREE.RepeatWrapping;

  // groups per component, created on demand
  const grp = new Map<string, { g: THREE.Group; m: THREE.MeshPhysicalMaterial }>();
  const part = (id: string, c: string) => { let e = grp.get(id); if (!e) { e = { g: new THREE.Group(), m: body(c) }; grp.set(id, e); root.add(e.g); k.segment(id, e.g, e.m); } return e; };
  const pick = (f: number, ids: string[]) => ids[Math.min(ids.length - 1, Math.floor(f * ids.length))];
  const aboveH = DECK_Y - 1.0 + 7;                    // abutment body from y=-7 up to deck underside
  // abutments B01 / B02
  ([['B01', -1], ['B02', 1]] as [string, number][]).forEach(([id, s]) => {
    const { g, m } = part(id, '#a3a5a8');
    const b = k.mesh(new THREE.BoxGeometry(9, aboveH, 11), m); b.position.set(s * (H + 3.6), -7 + aboveH / 2, 0); g.add(b);
    const cap = k.mesh(new THREE.BoxGeometry(10, 0.8, 12), m); cap.position.set(s * (H + 3.6), DECK_Y - 1.4, 0); g.add(cap);
    for (const z of [-5.5, 5.5]) { const w = k.mesh(new THREE.BoxGeometry(7, DECK_Y - 3, 1), m); w.position.set(s * (H + 9), 2.2 + (DECK_Y - 3) / 2, z); g.add(w); }
    const f = k.mesh(new THREE.BoxGeometry(12, 3, 14), m); f.position.set(s * (H + 3), -6.6, 0); g.add(f);
  });
  // piers between arches belong to the nearer abutment
  for (let i = 1; i < N; i++) {
    const x = -H + W * i; const { g, m } = part(x < 0 ? 'B01' : 'B02', '#a3a5a8');
    const p = k.mesh(new THREE.BoxGeometry(2.6, DECK_Y - 1.2 + 7, deckW * 0.7), m); p.position.set(x, -7 + (DECK_Y - 1.2 + 7) / 2, 0); g.add(p);
    const foot = k.mesh(new THREE.BoxGeometry(4.6, 2.4, deckW * 0.8), m); foot.position.set(x, -6.2, 0); g.add(foot);
  }
  // ribs: B03..B07 by position across the whole bridge
  const RIBS = ['B03', 'B04', 'B05', 'B06', 'B07'];
  for (let ai = 0; ai < N; ai++) for (const z of [-ZR, ZR]) {
    const n = Math.max(6, Math.round((2 * A) / 1.4));
    for (let i = 0; i < n; i++) {
      const x0 = archX(ai) - A + ((2 * A) * i) / n, x1 = archX(ai) - A + ((2 * A) * (i + 1)) / n;
      const { g, m } = part(pick(frac((x0 + x1) / 2), RIBS), '#b4b6b8');
      const bw = 1.4 * sz, bh = (1.35 + 0.35 * Math.abs(((x0 + x1) / 2 - archX(ai)) / A)) * sz;
      const seg = k.beam(V(x0, archY(x0 + 1e-3), z), V(x1, archY(x1 - 1e-3), z), bw, bh, m); seg.scale.x *= 1.04; g.add(seg);
    }
  }
  const brace = k.mat('#9d9fa2', { map: concTex, metalness: 0.05, roughness: 0.9 });
  for (let ai = 0; ai < N; ai++) for (const u of [-0.75, -0.5, -0.25, 0, 0.25, 0.5, 0.75]) { const x = archX(ai) + u * A; const b = k.mesh(new THREE.BoxGeometry(0.8, 0.8, 2 * ZR), brace); b.position.set(x, archY(x) + 0.3, 0); root.add(b); }
  // spandrel columns B08..B11 (four per arch)
  const COLS = ['B08', 'B09', 'B10', 'B11'];
  for (let ai = 0; ai < N; ai++) for (const u of [-0.62, -0.2, 0.2, 0.62]) {
    const x = archX(ai) + u * A; const { g, m } = part(pick(frac(x), COLS), '#a8aaad');
    for (const z of [-ZR, ZR]) {
      const h = DECK_Y - 1.2 - archY(x); if (h < 0.5) continue;
      const col = k.mesh(new THREE.BoxGeometry(1.1, h, 1.1), m); col.position.set(x, archY(x) + h / 2 + 0.2, z); g.add(col);
      const cap = k.mesh(new THREE.BoxGeometry(1.7, 0.5, 1.7), m); cap.position.set(x, DECK_Y - 1.2, z); g.add(cap);
    }
    const cb = k.mesh(new THREE.BoxGeometry(1.4, 0.9, 2 * ZR + 1), m); cb.position.set(x, DECK_Y - 1.3, 0); g.add(cb);
  }
  // deck B12..B14
  const asphalt = k.mat('#25272a', { metalness: 0.1, roughness: 0.85, bumpMap: k.bump });
  const lineMat = k.own(new THREE.MeshBasicMaterial({ color: '#e8e4d8' }));
  const E = H + 6; const edges = [-E, -E / 3, E / 3, E];
  ['B12', 'B13', 'B14'].forEach((id, i) => {
    const { g, m } = part(id, '#c0c2c4'); const A0 = edges[i], B0 = edges[i + 1], L = B0 - A0, cx = (A0 + B0) / 2;
    const slab = k.mesh(new THREE.BoxGeometry(L - 0.06, 1.0, deckW), m); slab.position.set(cx, DECK_Y - 0.5, 0); g.add(slab);
    const road = k.mesh(new THREE.BoxGeometry(L - 0.06, 0.12, deckW - 2.4), asphalt); road.position.set(cx, DECK_Y + 0.06, 0); g.add(road);
    for (const z of [-deckW / 2 + 0.55, deckW / 2 - 0.55]) { const kb = k.mesh(new THREE.BoxGeometry(L - 0.06, 0.3, 1.1), m); kb.position.set(cx, DECK_Y + 0.15, z); g.add(kb); }
    for (let x = A0 + 1; x < B0 - 0.5; x += 3) { const dash = k.mesh(new THREE.BoxGeometry(1.4, 0.02, 0.12), lineMat, false, false); dash.position.set(x, DECK_Y + 0.14, 0); g.add(dash); }
    const rail = k.mat('#4b4f55', { metalness: 0.85, roughness: 0.35 });
    for (const z of [-deckW / 2 + 0.2, deckW / 2 - 0.2]) {
      const top = k.mesh(new THREE.BoxGeometry(L - 0.06, 0.1, 0.12), rail); top.position.set(cx, DECK_Y + 1.5, z); g.add(top);
      const mid = k.mesh(new THREE.BoxGeometry(L - 0.06, 0.07, 0.07), rail); mid.position.set(cx, DECK_Y + 0.95, z); g.add(mid);
      for (let x = A0 + 0.5; x < B0; x += 2) { const p = k.mesh(new THREE.BoxGeometry(0.1, 1.35, 0.1), rail); p.position.set(x, DECK_Y + 0.85, z); g.add(p); }
    }
  });
  // make sure every component exists (stable ids for the model)
  ['B01', 'B02', ...RIBS, ...COLS, 'B12', 'B13', 'B14'].forEach((id) => part(id, '#b0b2b5'));
  const lampMat = k.mat('#2b2e33', { metalness: 0.8 });
  const lampGlow = k.own(new THREE.MeshStandardMaterial({ color: '#fff4de', emissive: '#ffcf8a', emissiveIntensity: 2.2 }));
  const lamps = Math.max(4, Math.round(E / 5));
  for (let i = 0; i <= lamps; i++) for (const z of [-deckW / 2 + 0.2, deckW / 2 - 0.2]) {
    const x = -E + 6 + ((2 * E - 12) * i) / lamps;
    const post = k.mesh(new THREE.CylinderGeometry(0.07, 0.1, 4.2, 8), lampMat); post.position.set(x, DECK_Y + 2.1, z); root.add(post);
    const head = k.mesh(new THREE.SphereGeometry(0.2, 12, 8), lampGlow, false, false); head.position.set(x, DECK_Y + 4.3, z); root.add(head);
  }
  const cars: { m: THREE.Group; dir: number; sp: number; x: number }[] = [];
  const carCols = ['#c9c9cc', '#ff7a1a', '#2e3236', '#d7d2c4', '#6b7a8a', '#1e5a8a'];
  const ncars = Math.max(6, Math.round(E / 6));
  for (let i = 0; i < ncars; i++) {
    const g = new THREE.Group(); const truck = i % 4 === 3; const len = truck ? 4.6 : 2.4;
    const b = k.mesh(new THREE.BoxGeometry(len, truck ? 1.7 : 0.7, 1.15), k.mat(carCols[i % carCols.length], { metalness: 0.5, roughness: 0.35, clearcoat: 1 })); b.position.y = truck ? 1.1 : 0.55; g.add(b);
    if (!truck) { const cab = k.mesh(new THREE.BoxGeometry(1.2, 0.5, 1.0), k.mat('#15181c', { metalness: 0.9, roughness: 0.15 })); cab.position.set(-0.1, 1.1, 0); g.add(cab); }
    const lane = i % 2 ? 1 : -1; g.position.set(0, DECK_Y + 0.12, lane * Math.min(1.7, deckW * 0.18)); root.add(g);
    cars.push({ m: g, dir: -lane, sp: 3.2 + (i % 3) * 1.2, x: -E + (i * 53) % (2 * E) });
  }
  const cx0 = archX(Math.floor(N / 2)) + (N % 2 === 0 ? -A : 0);
  const S: [string, string, THREE.Vector3][] = [
    ['SG-01', 'B05', V(0, archY(cx0 + 0.001) - 1.3 * sz, ZR + 0.9)], ['SG-02', 'B03', V(-H * 0.88, archY(-H * 0.88) - 0.5, ZR + 0.9)], ['SG-03', 'B07', V(H * 0.88, archY(H * 0.88) - 0.5, ZR + 0.9)],
    ['AC-01', 'B13', V(2, DECK_Y - 1.4, deckW / 2 - 0.4)], ['TL-01', 'B01', V(-H - 3.6, DECK_Y - 2.6, 5.9)], ['TL-02', 'B02', V(H + 3.6, DECK_Y - 2.6, 5.9)],
    ['SC-01', 'B01', V(-H + 0.5, -2.4, 6.2)], ['WS-01', 'B09', V(-H * 0.2, DECK_Y + 5.2, 0)], ['TP-01', 'B05', V(2.5, archY(2.5) + 0.9, -ZR - 0.9)],
    ['CK-01', 'B12', V(-E * 0.55, DECK_Y - 1.1, deckW / 2 + 0.1)], ['LC-01', 'B09', V(-H * 0.2, archY(-H * 0.2) + 3, ZR + 0.8)], ['HM-01', 'B14', V(E * 0.55, DECK_Y - 1.1, deckW / 2 + 0.1)],
  ];
  S.forEach(([id, seg, p]) => k.sensorAt(id, seg, p, 1.5));
  const piles = new THREE.Group();
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) { const p = k.mesh(new THREE.CylinderGeometry(0.4, 0.4, 9, 10), body('#8d8f92')); p.position.set(s * (H + 1.6 + i * 1.5), -10.5, -3.2 + j * 6.4); piles.add(p); }
  piles.visible = false; root.add(piles);
  const base = k.applyBase;
  const api: SceneAsset & { clip: THREE.Plane; groundTop: number; scale: number; frame: [number[], number[]]; dims: { height: number; archSpan: number } } = {
    root, segments: k.segments, valves: k.valves, sensors: k.sensors, pickables: k.pickables, clip: k.clip, groundTop: 2.4,
    scale: H / 24, frame: [[-2.17 * H, 1.1 * H + 3, 2.92 * H], [0, DECK_Y * 0.45, 0]], dims: { height: DECK_Y, archSpan: W },
    setRisks() {},
    setOptions(o: ViewOptions) { base(o); k.clip.constant = o.cut ? 0 : 100; piles.visible = o.strata; k.sensors.forEach((s) => { (s.led.parent as THREE.Object3D).visible = o.sensors; }); waterMat.opacity = o.xray ? 0.5 : 0.82; },
    update(t, dt, flow, sensorStatus, risks) {
      k.common(t, sensorStatus, risks); (k.bump as THREE.Texture).offset.set(t * 0.01, t * 0.02);
      cars.forEach((c) => { if (flow > 0) { c.x += c.dir * c.sp * dt * flow; if (c.x > E + 8) c.x = -E - 8; if (c.x < -E - 8) c.x = E + 8; } c.m.position.x = c.x; c.m.rotation.y = c.dir > 0 ? 0 : Math.PI; });
    },
    select: k.select, toggleValve: k.toggle, dispose: k.dispose,
  };
  return api;
}
