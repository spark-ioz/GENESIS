import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { createKit, type SceneAsset } from './kit';
import type { ViewOptions } from './network';
import { groundTexture } from './textures';

export const ENGINE_GROUND = 0;
export interface EngineDesign { cylinders?: number; bore_mm?: number; stroke_mm?: number }

export function buildEngine(d: EngineDesign = {}) {
  const NCYL = Math.max(6, Math.min(12, Math.round(d.cylinders ?? 6))); const bs = (d.bore_mm ?? 170) / 170, ss = (d.stroke_mm ?? 215) / 215;
  const PITCH = 1.9 * bs, PR = 0.72 * bs, CRANK_Y = 2.4, CR = 0.55 * ss, CL = 1.9 * ss * 0.8 + 0.38;
  const DECK = CRANK_Y + CR + CL + 0.15, BZ = 2 * PR + 1.76, HL = (NCYL * PITCH + 0.8) / 2, dx = HL - 6.1, ZM = BZ / 2 + 0.3;
  const xi = (i: number) => -((NCYL - 1) * PITCH) / 2 + i * PITCH;
  const compOf = (i: number) => Math.floor((i * 6) / NCYL);
  const k = createKit(); const { root } = k;
  const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
  const grd = k.own(groundTexture()); grd.repeat.set(6, 6);
  const rb = (w: number, h: number, dd: number, r = 0.12) => k.own(new RoundedBoxGeometry(w, h, dd, 3, r));
  const cyl = (rt: number, rb2: number, h: number, seg = 24) => k.own(new THREE.CylinderGeometry(rt, rb2, h, seg));
  const floor = k.mesh(new THREE.BoxGeometry(100, 1, 60), k.mat(document.documentElement.dataset.theme === 'light' ? '#ece4d4' : '#3c3f43', { map: grd, metalness: 0.05, roughness: 0.92 })); floor.position.y = -0.55; root.add(floor);
  const skidMat = k.mat('#23262a', { metalness: 0.7, roughness: 0.5 }); const SL = 2 * HL + 10.8;
  for (const z of [-2.9 - (BZ - 3.2) / 2, 2.9 + (BZ - 3.2) / 2]) { const rail = k.mesh(rb(SL, 0.5, 0.7, 0.05), skidMat); rail.position.set(0.8, 0.15, z); root.add(rail); }
  for (let x = -HL - 2.9; x <= HL + 4.9; x += 2.5) { const c = k.mesh(rb(0.5, 0.35, BZ + 3.2, 0.04), skidMat); c.position.set(x, 0.2, 0); root.add(c); }
  const deckPlate = k.mesh(rb(SL, 0.18, BZ + 3.2, 0.04), k.mat('#34373c', { metalness: 0.7, roughness: 0.45 })); deckPlate.position.set(0.8, 0.4, 0); root.add(deckPlate);
  const blockMat = k.mat('#3b4046', { metalness: 0.75, roughness: 0.42, side: THREE.DoubleSide });
  const bh = DECK - 1.4; const block = k.mesh(rb(2 * HL, bh, BZ, 0.2), blockMat); block.position.set(0, 1.4 + bh / 2, 0); root.add(block);
  const ribMat = k.mat('#2e3237', { metalness: 0.8, roughness: 0.5 });
  for (let i = 0; i <= NCYL; i++) { const r = k.mesh(rb(0.18, bh - 0.2, BZ + 0.15, 0.03), ribMat); r.position.set(-(NCYL * PITCH) / 2 + i * PITCH, 1.4 + bh / 2, 0); root.add(r); }
  const extra: THREE.Material[] = [blockMat, ribMat];

  // component groups E01..E12 (E01-E06 hold all the cylinders mapped to them)
  const G: Record<string, { g: THREE.Group; m: THREE.MeshPhysicalMaterial }> = {};
  const mk = (id: string, color: string, o: Partial<THREE.MeshPhysicalMaterialParameters> = {}) => { const g = new THREE.Group(); const m = k.mat(color, o); G[id] = { g, m }; root.add(g); k.segment(id, g, m); return G[id]; };
  for (let c = 0; c < 6; c++) mk(`E0${c + 1}`, '#e8761a', { metalness: 0.25, roughness: 0.38, clearcoat: 0.8, clearcoatRoughness: 0.35 });
  const crank = new THREE.Group(); crank.position.set(0, CRANK_Y, 0);
  { // E12 oil
    const { g, m } = mk('E12', '#2b2f34', { metalness: 0.8, roughness: 0.4 });
    const sump = k.mesh(rb(2 * HL - 1.8, 1.1, BZ - 0.2, 0.15), m); sump.position.set(0, 0.95, 0); g.add(sump);
    const drain = k.mesh(cyl(0.18, 0.18, 0.3, 12), m); drain.position.set(2, 0.35, 0); g.add(drain);
    for (let i = 0; i < 2; i++) { const f = k.mesh(cyl(0.38, 0.38, 1.5, 20), k.mat('#ff7a1a', { metalness: 0.4, roughness: 0.45 })); f.position.set(1.2 + i * 1.2, 2.1, ZM + 0.05 + BZ / 2 - 1.6); g.add(f); }
    const cooler = k.mesh(rb(3, 0.9, 0.6, 0.05), m); cooler.position.set(-2.4, 2.1, BZ / 2 + 0.3); g.add(cooler);
  }
  { // E08 main bearings
    const { g, m } = mk('E08', '#1b1d20', { metalness: 0.9, roughness: 0.35 });
    for (let i = 0; i <= NCYL; i++) { const x = -(NCYL * PITCH) / 2 + i * PITCH; const c = k.mesh(rb(0.55, 0.5, BZ + 0.15, 0.05), m); c.position.set(x, 1.5, 0); g.add(c);
      for (const z of [-BZ * 0.44, BZ * 0.44]) { const b = k.mesh(cyl(0.09, 0.09, 0.3, 8), k.mat('#8a8d92')); b.position.set(x, 1.15, z); g.add(b); } }
  }
  const crankMat = k.mat('#9aa0a8', { metalness: 0.95, roughness: 0.22 });
  { // E07 crank + alternator
    const { g, m } = mk('E07', '#c9c9cc', { metalness: 0.3, roughness: 0.4, clearcoat: 0.6 });
    const shaft = k.mesh(cyl(0.3, 0.3, 2 * HL + 2.3, 18), crankMat); shaft.rotation.z = Math.PI / 2; shaft.position.x = 1.2; crank.add(shaft);
    for (let i = 0; i < NCYL; i++) { const web = k.mesh(rb(0.25, 1.6 * ss + 0.2, 0.9, 0.04), crankMat); web.position.set(xi(i) + 0.3, 0, 0); crank.add(web); }
    const fw = k.mesh(cyl(1.5, 1.5, 0.55, 40), k.mat('#6a6e74', { metalness: 0.95, roughness: 0.3 })); fw.rotation.z = Math.PI / 2; fw.position.set(HL + 0.5, 0, 0); crank.add(fw);
    const pulley = k.mesh(cyl(0.9, 0.9, 0.5, 28), k.mat('#ff7a1a', { metalness: 0.6, roughness: 0.35 })); pulley.rotation.z = Math.PI / 2; pulley.position.set(-HL - 0.3, 0, 0); crank.add(pulley);
    const bell = k.mesh(cyl(2.0, 2.0, 0.9, 40), k.mat('#34383d', { metalness: 0.8, roughness: 0.4 })); bell.rotation.z = Math.PI / 2; bell.position.set(HL + 0.4, CRANK_Y, 0); g.add(bell);
    const alt = k.mesh(cyl(1.85, 1.85, 4.4, 44), m); alt.rotation.z = Math.PI / 2; alt.position.set(HL + 3.1, CRANK_Y, 0); g.add(alt);
    for (let i = 0; i < 6; i++) { const ring = k.mesh(new THREE.TorusGeometry(1.87, 0.05, 8, 40), k.mat('#8d9096')); ring.rotation.y = Math.PI / 2; ring.position.set(HL + 1.3 + i * 0.7, CRANK_Y, 0); g.add(ring); }
    const jb = k.mesh(rb(2, 0.9, 1.6, 0.08), k.mat('#ff7a1a', { metalness: 0.3, roughness: 0.4 })); jb.position.set(HL + 3.5, CRANK_Y + 2.2, 0); g.add(jb);
    g.add(crank);
  }
  // cylinders: pistons, rods, heads
  const pistonMat = k.mat('#c5c8cc', { metalness: 0.95, roughness: 0.25 }); const rodMat = k.mat('#8d9299', { metalness: 0.95, roughness: 0.3 });
  const pistons: { p: THREE.Mesh; rod: THREE.Mesh; x: number; ph: number }[] = [];
  const order = Array.from({ length: NCYL }, (_, i) => (i * 5) % NCYL === 0 && i ? i : i); void order;
  for (let i = 0; i < NCYL; i++) {
    const x = xi(i); const { g, m } = G[`E0${compOf(i) + 1}`];
    const p = k.mesh(cyl(PR, PR, 0.9, 24), pistonMat); root.add(p); const rod = k.mesh(new THREE.BoxGeometry(0.22, 1, 0.3), rodMat); root.add(rod);
    pistons.push({ p, rod, x, ph: (i % 2) * Math.PI + Math.floor(i / 2) * ((Math.PI * 2) / (NCYL / 2)) * 0.97 });
    const head = k.mesh(rb(PITCH * 0.92, 0.6, BZ - 0.2, 0.12), k.mat('#3b4046', { metalness: 0.8 })); head.position.set(x, DECK + 0.3, 0); g.add(head);
    const cover = k.mesh(rb(PITCH * 0.76, 0.75, BZ * 0.69, 0.2), m); cover.position.set(x, DECK + 0.95, 0); g.add(cover);
    for (const [ox, oz] of [[-0.5, -0.8], [0.5, -0.8], [-0.5, 0.8], [0.5, 0.8]]) { const b = k.mesh(cyl(0.09, 0.09, 0.12, 8), k.mat('#bfc2c6')); b.position.set(x + ox * bs, DECK + 1.36, oz * BZ / 3.2); g.add(b); }
    const label = k.mesh(rb(0.8 * bs, 0.02, 0.5, 0.01), k.mat('#15171a', { metalness: 0.1, roughness: 0.6 })); label.position.set(x, DECK + 1.34, 0); g.add(label);
    const inj = k.mesh(cyl(0.12, 0.12, 0.8, 10), k.mat('#caa24a', { metalness: 0.9, roughness: 0.3 })); inj.position.set(x, DECK + 1.5, 0.7); g.add(inj);
  }
  { // E11 fuel
    const { g, m } = mk('E11', '#caa24a', { metalness: 0.9, roughness: 0.3 });
    const rail = k.mesh(cyl(0.18, 0.18, 2 * HL - 0.8, 14), m); rail.rotation.z = Math.PI / 2; rail.position.set(0, DECK + 2.0, 0.7); g.add(rail);
    for (let i = 0; i < NCYL; i++) { const l = k.mesh(cyl(0.06, 0.06, 0.5, 8), m); l.position.set(xi(i), DECK + 1.8, 0.7); g.add(l); }
    const pump = k.mesh(rb(1.1, 1.1, 1.3, 0.1), k.mat('#2a2d31', { metalness: 0.8 })); pump.position.set(-HL - 0.1, DECK - 1.0, ZM + 0.3); g.add(pump);
    const supply = k.mesh(cyl(0.12, 0.12, 5, 8), m); supply.rotation.x = Math.PI / 2; supply.position.set(-HL - 0.1, DECK - 1.0, ZM + 3.3); g.add(supply);
    const vg = new THREE.Group(); vg.position.set(-HL - 0.1, DECK - 1.0, ZM + 2.7); vg.add(k.mesh(new THREE.SphereGeometry(0.34, 16, 12), k.mat('#c13b2a', { metalness: 0.6, roughness: 0.35 })));
    const hd = k.mesh(new THREE.BoxGeometry(1.0, 0.1, 0.16), k.mat('#ff3b30')); hd.position.y = 0.45; vg.add(hd); root.add(vg);
    k.device(vg, 'FV-01', 'FV-01', 'valve', 'Fuel shut-off valve', vg.position, { operable: true, labelY: 1.1, wheel: hd });
  }
  const smoke = (() => { const n = 60; const geo = k.own(new THREE.BufferGeometry()); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    const pts = new THREE.Points(geo, k.own(new THREE.PointsMaterial({ color: '#8d9298', size: 0.55, transparent: true, opacity: 0.22, depthWrite: false, map: k.glow }))); pts.frustumCulled = false; root.add(pts);
    return { pts, seeds: Float32Array.from({ length: n }, () => Math.random()) }; })();
  const TX = -HL - 1.2, MY = DECK + 0.9;
  { // E09 turbo + manifolds
    const { g, m } = mk('E09', '#6b4a36', { metalness: 0.85, roughness: 0.55 }); const st = k.mat('#9a9ea4', { metalness: 0.9, roughness: 0.3 });
    const man = k.mesh(cyl(0.34, 0.34, 2 * HL - 0.8, 16), m); man.rotation.z = Math.PI / 2; man.position.set(0, MY, -ZM); g.add(man);
    for (let i = 0; i < NCYL; i++) { const r = k.mesh(cyl(0.2, 0.2, 1.1, 10), m); r.rotation.x = Math.PI / 4; r.position.set(xi(i), DECK + 0.8, -ZM + 0.55); g.add(r); }
    const turbine = k.mesh(cyl(0.95, 0.95, 1.3, 28), m); turbine.rotation.z = Math.PI / 2; turbine.position.set(TX, MY, -ZM); g.add(turbine);
    const comp = k.mesh(cyl(0.8, 0.8, 1.0, 28), st); comp.rotation.z = Math.PI / 2; comp.position.set(TX - 1.4, MY, -ZM); g.add(comp);
    const exh = k.mesh(cyl(0.45, 0.45, 8.2, 16), st); exh.position.set(TX, DECK + 5.2, -ZM); g.add(exh);
    const sil = k.mesh(cyl(0.9, 0.9, 3.0, 24), k.mat('#4a4e54', { metalness: 0.8, roughness: 0.45 })); sil.position.set(TX, DECK + 7.4, -ZM); g.add(sil);
    const cap = k.mesh(cyl(0.55, 0.9, 0.5, 20), st); cap.position.set(TX, DECK + 9.1, -ZM); g.add(cap);
    const filt = k.mesh(cyl(0.9, 0.9, 1.6, 24), k.mat('#e8e0cf', { metalness: 0.1, roughness: 0.8 })); filt.rotation.z = Math.PI / 2; filt.position.set(TX - 2.9, MY, -ZM); g.add(filt);
    const duct = k.mesh(cyl(0.3, 0.3, 4.6, 14), st); duct.position.set(TX - 1.4, DECK - 2.0 + 5.0, -ZM); g.add(duct);
    const cac = k.mesh(rb(4.0, 1.2, 1.2, 0.1), k.mat('#8a8e94', { metalness: 0.9, roughness: 0.35 })); cac.position.set(-2.4, DECK + 3.4, 1.0); g.add(cac);
    const plenum = k.mesh(cyl(0.38, 0.38, 2 * HL - 0.8, 16), st); plenum.rotation.z = Math.PI / 2; plenum.position.set(0, MY, ZM); g.add(plenum);
  }
  const fan = new THREE.Group(); const RX = -HL - 6.1;
  { // E10 cooling
    const { g, m } = mk('E10', '#1f2226', { metalness: 0.6, roughness: 0.5 });
    const core = k.mesh(rb(0.9, 4.6, 5.0 + (BZ - 3.2), 0.08), k.mat('#2a2d31', { metalness: 0.7, roughness: 0.5, bumpMap: k.bump, bumpScale: 2 })); core.position.set(RX, 2.9, 0); g.add(core);
    for (let i = 0; i < 12; i++) { const fin = k.mesh(new THREE.BoxGeometry(0.1, 4.4, 0.05), k.mat('#9a8e7a', { metalness: 0.9, roughness: 0.4 })); fin.position.set(RX - 0.5, 2.9, -2.3 + i * 0.42); g.add(fin); }
    const tank = k.mesh(rb(1.2, 0.8, 5.1 + (BZ - 3.2), 0.1), m); tank.position.set(RX, 5.5, 0); g.add(tank);
    const shroud = k.mesh(new THREE.TorusGeometry(2.0, 0.14, 10, 40), k.mat('#ff7a1a', { metalness: 0.4, roughness: 0.4 })); shroud.rotation.y = Math.PI / 2; shroud.position.set(RX - 1.3, 2.9, 0); g.add(shroud);
    fan.add(k.mesh(cyl(0.35, 0.35, 0.4, 16), k.mat('#444')));
    for (let i = 0; i < 7; i++) { const bl = k.mesh(new THREE.BoxGeometry(0.06, 1.7, 0.5), k.mat('#262a2e', { metalness: 0.3, roughness: 0.5 })); bl.position.set(0, 1.0, 0); bl.rotation.x = 0.35; const piv = new THREE.Group(); piv.rotation.x = (i * Math.PI * 2) / 7; piv.add(bl); fan.add(piv); }
    fan.position.set(RX - 1.3, 2.9, 0); g.add(fan);
    const hose = k.mesh(cyl(0.3, 0.3, 4.5, 14), k.mat('#15171a', { metalness: 0.1, roughness: 0.8 })); hose.rotation.z = Math.PI / 2; hose.position.set(RX + 2.6, 5.5, 0.3); g.add(hose);
    const hose2 = k.mesh(cyl(0.3, 0.3, 3, 14), k.mat('#15171a', { metalness: 0.1, roughness: 0.8 })); hose2.rotation.z = Math.PI / 2; hose2.position.set(RX + 2.4, 1.8, 0.3); g.add(hose2);
    const vg = new THREE.Group(); vg.position.set(RX + 2.5, 3.7, 0.3); vg.add(k.mesh(new THREE.SphereGeometry(0.4, 16, 12), k.mat('#2a6fb0', { metalness: 0.6, roughness: 0.35 })));
    const hd = k.mesh(new THREE.BoxGeometry(1.0, 0.1, 0.16), k.mat('#4aa3ff')); hd.position.y = 0.5; vg.add(hd); root.add(vg);
    k.device(vg, 'CV-01', 'CV-01', 'valve', 'Coolant isolation valve', vg.position, { operable: true, labelY: 1.1, wheel: hd });
  }
  { // control panel + run switch
    const g = new THREE.Group(); const m = k.mat('#2c3036', { metalness: 0.6, roughness: 0.45 }); const CZ = BZ / 2 + 2.0;
    const cab = k.mesh(rb(2.2, 4.0, 1.2, 0.1), m); cab.position.set(2.5, 2.4, CZ); g.add(cab);
    const scr = k.mesh(new THREE.BoxGeometry(1.5, 0.9, 0.05), k.own(new THREE.MeshStandardMaterial({ color: '#0e1a14', emissive: '#3ecf8e', emissiveIntensity: 0.9 }))); scr.position.set(2.5, 3.4, CZ + 0.63); g.add(scr);
    const sw = new THREE.Group(); const lever = k.mesh(cyl(0.07, 0.07, 0.7, 10), k.mat('#ff7a1a')); lever.position.y = 0.35; sw.add(lever); const knob = k.mesh(new THREE.SphereGeometry(0.17, 14, 10), k.mat('#ff7a1a')); knob.position.y = 0.7; sw.add(knob);
    sw.rotation.x = Math.PI / 2.4; const swg = new THREE.Group(); swg.position.set(2.5, 1.9, CZ + 0.6); swg.add(sw);
    const plate = k.mesh(cyl(0.28, 0.28, 0.08, 18), k.mat('#15171a')); plate.rotation.x = Math.PI / 2; swg.add(plate);
    root.add(g); root.add(swg); k.device(swg, 'ENG-01', 'RUN', 'switch', 'Run / stop switch', swg.position, { operable: true, labelY: 1.3, wheel: sw });
  }
  const c3 = Array.from({ length: NCYL }, (_, i) => i).find((i) => compOf(i) === 2) ?? 2;
  const S: [string, string, THREE.Vector3][] = [
    ['OP-01', 'E12', V(2.4, 1.5, BZ / 2 + 1.0)], ['OT-01', 'E12', V(-2.4, 3.0, BZ / 2 + 1.1)], ['CT-01', 'E10', V(RX + 2.5, 3.3, 1.2)], ['ET-01', 'E09', V(TX, DECK + 3.0, -ZM + 0.9)],
    ['BP-01', 'E09', V(-2.4, DECK + 4.3, 1.0)], ['VB-01', 'E07', V(HL - 0.9, DECK - 0.1, BZ / 2 + 0.2)], ['RP-01', 'E07', V(HL + 0.4, DECK - 0.7, 0)], ['KW-01', 'E07', V(HL + 3.1, DECK - 0.1, 1.6)],
    ['BT-01', 'E08', V(0, 1.9, BZ / 2 + 0.3)], ['CP-03', 'E03', V(xi(c3), DECK + 2.0, -0.6)], ['FP-01', 'E11', V(3.0, DECK + 2.6, 0.7)], ['AF-01', 'E09', V(TX - 2.9, DECK + 2.3, -ZM)],
  ];
  S.forEach(([id, seg, p]) => k.sensorAt(id, seg, p, 1.4));
  const lamp = new THREE.PointLight('#ffd7a8', 60, 40, 1.8); lamp.position.set(0, 14, 8); root.add(lamp);
  let running = true; let crankA = 0; let rpm = 1500; const sc = Math.max(1, (HL + 8) / 14.1);
  const api: SceneAsset & { clip: THREE.Plane; groundTop: number; scale: number; frame: [number[], number[]]; dims: { length: number } } = {
    root, segments: k.segments, valves: k.valves, sensors: k.sensors, pickables: k.pickables, clip: k.clip, groundTop: 0, scale: sc, frame: [[19 * sc, 13 * sc, 30 * sc], [-1.5, 4.5, 0]], dims: { length: 2 * HL },
    setRisks() {},
    setOptions(o: ViewOptions) { k.applyBase(o, extra); k.clip.constant = o.cut ? 0 : 100; k.sensors.forEach((s) => { (s.led.parent as THREE.Object3D).visible = o.sensors; }); },
    update(t, dt, flow, sensorStatus, risks) {
      k.common(t, sensorStatus, risks);
      const on = k.valves.find((v) => v.id === 'ENG-01')?.open !== false && k.valves.find((v) => v.id === 'FV-01')?.open !== false;
      running = on && flow > 0; const target = running ? 1500 * flow : 0; rpm += (target - rpm) * Math.min(1, dt * 1.6);
      crankA += ((rpm / 60) * Math.PI * 2 * 0.06) * dt * 6; crank.rotation.x = crankA;
      pistons.forEach(({ p, rod, x, ph }) => {
        const th = crankA + ph; const py = CRANK_Y + CR * Math.cos(th); const pz = CR * Math.sin(th); const top = py + Math.sqrt(CL * CL - pz * pz);
        p.position.set(x, top + 0.15, 0); const a = V(x, py, pz), b = V(x, top, 0); rod.position.copy(a).add(b).multiplyScalar(0.5); rod.scale.set(1, a.distanceTo(b), 1);
        rod.quaternion.setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize());
      });
      if (k.valves.find((v) => v.id === 'CV-01')?.open !== false) fan.rotation.x += (rpm / 60) * dt * 0.9;
      const sw = k.valves.find((v) => v.id === 'ENG-01'); if (sw?.wheel) sw.wheel.rotation.x += ((sw.open ? Math.PI / 2.4 : -Math.PI / 2.4) - sw.wheel.rotation.x) * Math.min(1, dt * 8);
      const pos = smoke.pts.geometry.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < pos.count; i++) { const s = (smoke.seeds[i] * 8 + t * (running ? 0.35 : 0)) % 1; pos.setXYZ(i, TX + Math.sin(i * 12.3 + t * 0.4) * s * 1.1, running ? DECK + 9.4 + s * 9 : -50, -ZM + Math.cos(i * 7.7) * s * 0.8); }
      pos.needsUpdate = true;
    },
    select: k.select, toggleValve: k.toggle, dispose: k.dispose,
  };
  void running; void dx;
  return api;
}
