import * as THREE from 'three';
import { createKit, type SceneAsset } from './kit';
import type { ViewOptions } from './network';
import { concreteTexture, groundTexture } from './textures';

export interface DamDesign { dam_height_m?: number; base_width_m?: number; crest_width_m?: number; reservoir_pct?: number }

export function buildDam(d: DamDesign = {}) {
  const sc = 0.42, H = Math.max(10, (d.dam_height_m ?? 60) * sc), B = Math.max(8, Math.min((d.base_width_m ?? 48) * sc, H * 1.6)), b = Math.max(2, Math.min((d.crest_width_m ?? 8) * sc, B - 2));
  const level = Math.min(1.04, (d.reservoir_pct ?? 88) / 100) * H;
  const LEN = 66, light = document.documentElement.dataset.theme === 'light';
  const k = createKit(); const { root } = k; const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
  const conc = k.own(concreteTexture()); conc.repeat.set(2, 2); const grd = k.own(groundTexture()); grd.repeat.set(6, 6);
  const rock = k.mat(light ? '#cdbd9a' : '#3b382f', { map: grd, metalness: 0, roughness: 1 });
  // valley floor and banks
  const bed = k.mesh(new THREE.BoxGeometry(2 * B + 120, 3, LEN + 90), rock); bed.position.set(B / 2, -1.6, 0); root.add(bed);
  const cm = (c: string) => k.mat(c, { map: conc, metalness: 0.05, roughness: 0.9 });
  // section shape: vertical upstream face at x=0, downstream slope to base width
  const profile = () => { const s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(0, H); s.lineTo(b, H); s.lineTo(B, 0); s.closePath(); return s; };
  const block = (id: string, z0: number, z1: number, color: string, crestCut = 0) => {
    const g = new THREE.Group(); const m = cm(color);
    const s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(0, H - crestCut); s.lineTo(b + (B - b) * (crestCut / H), H - crestCut); s.lineTo(B, 0); s.closePath();
    const geo = new THREE.ExtrudeGeometry(s, { depth: z1 - z0, bevelEnabled: false }); const mesh = k.mesh(geo, m); mesh.position.z = z0; g.add(mesh);
    root.add(g); k.segment(id, g, m); return g;
  };
  void profile;
  block('D01', -LEN / 2, -LEN / 2 + 17, '#b2b3b5'); block('D04', -LEN / 2 + 17, -LEN / 2 + 33, '#aeb0b2', H * 0.14);
  block('D02', -LEN / 2 + 33, -LEN / 2 + 49, '#b5b6b8'); block('D03', -LEN / 2 + 49, LEN / 2, '#b2b3b5');
  // expansion joints
  for (const z of [-LEN / 2 + 17, -LEN / 2 + 33, -LEN / 2 + 49]) { const j = k.mesh(new THREE.BoxGeometry(B + 0.2, 0.06, 0.18), k.mat('#2a2c2e')); j.position.set(B / 2 + 0.05, H * 0.5, z); j.visible = false; }
  // crest roadway and parapet
  const cr = k.mesh(new THREE.BoxGeometry(b + 0.4, 0.3, LEN), cm('#8c8d8f')); cr.position.set(b / 2, H + 0.15, 0); root.add(cr);
  // upstream face slab
  const fG = new THREE.Group(); const fm = cm('#9fa1a3'); const face = k.mesh(new THREE.BoxGeometry(0.5, H, LEN), fm); face.position.set(-0.25, H / 2, 0); fG.add(face); root.add(fG); k.segment('D06', fG, fm);
  // gates on the spillway
  const gm = k.mat('#2f6fa3', { metalness: 0.8, roughness: 0.35 }); const gG = new THREE.Group();
  const gates: THREE.Mesh[] = [];
  for (let i = 0; i < 3; i++) {
    const z = -LEN / 2 + 17 + 2.7 + i * 5.3; const gate = k.mesh(new THREE.BoxGeometry(0.5, H * 0.17, 4.4), gm); gate.position.set(b + (B - b) * 0.14 + 0.2, H - H * 0.14 + H * 0.085, z); gG.add(gate); gates.push(gate);
    const pier = k.mesh(new THREE.BoxGeometry(1.4, H * 0.3, 0.8), cm('#9c9ea0')); pier.position.set(b + (B - b) * 0.14 + 0.4, H - H * 0.14 + H * 0.1, z + 2.65); gG.add(pier);
  }
  root.add(gG); k.segment('D05', gG, gm);
  const gc = new THREE.Group(); const gcm = k.mat('#ffb020', { metalness: 0.3, roughness: 0.5 });
  const lv = k.mesh(new THREE.BoxGeometry(0.4, 1.0, 0.4), gcm); lv.position.y = 0.5; gc.add(lv); gc.position.set(b / 2, H + 0.5, -LEN / 2 + 25); root.add(gc);
  k.device(gc, 'GT-01', 'GATES', 'gate', 'Spillway gates', gc.position, { operable: true, labelY: 2.2, wheel: lv });
  // abutments (rock)
  for (const [id, z] of [['D07', -LEN / 2 - 10], ['D08', LEN / 2 + 10]] as [string, number][]) {
    const g = new THREE.Group(); const m = k.mat(light ? '#c1b08c' : '#4a4639', { map: grd, metalness: 0, roughness: 1 });
    const a = k.mesh(new THREE.BoxGeometry(B + 40, H * 0.85, 22), m); a.position.set(B / 2 + 4, H * 0.3, z); g.add(a); root.add(g); k.segment(id, g, m);
  }
  // drainage gallery
  const dG = new THREE.Group(); const dm = k.mat('#4d5156', { metalness: 0.4, roughness: 0.6 });
  const gal = k.mesh(new THREE.CylinderGeometry(0.9, 0.9, LEN - 4, 20), dm); gal.rotation.x = Math.PI / 2; gal.position.set(B * 0.18, H * 0.12, 0); dG.add(gal);
  for (let i = 0; i < 9; i++) { const dr = k.mesh(new THREE.CylinderGeometry(0.13, 0.13, H * 0.14, 8), dm); dr.position.set(B * 0.18, H * 0.04, -LEN / 2 + 5 + i * 7); dG.add(dr); }
  root.add(dG); k.segment('D09', dG, dm);
  // toe and stilling basin
  const tG = new THREE.Group(); const tm = cm('#a8aaac'); const toe = k.mesh(new THREE.BoxGeometry(B * 0.5, 1.4, LEN - 4), tm); toe.position.set(B + B * 0.25, 0.1, 0); tG.add(toe);
  for (let i = 0; i < 6; i++) { const bl = k.mesh(new THREE.BoxGeometry(0.8, 1.2, 1.3), tm); bl.position.set(B + 1.5, 1.2, -LEN / 2 + 8 + i * 10); tG.add(bl); }
  root.add(tG); k.segment('D10', tG, tm);
  // reservoir water and tailwater
  const waterMat = k.own(new THREE.MeshPhysicalMaterial({ color: light ? '#3a8fb0' : '#173c4a', roughness: 0.2, metalness: 0.1, transparent: true, opacity: 0.8, bumpMap: k.bump, bumpScale: 1.0, clearcoat: 0.3 })); k.bump.wrapS = k.bump.wrapT = THREE.RepeatWrapping;
  const res = k.mesh(new THREE.BoxGeometry(110, 1, LEN + 40), waterMat, false, false); root.add(res);
  const tail = k.mesh(new THREE.BoxGeometry(80, 1, LEN + 10), waterMat, false, false); tail.position.set(B + 45, 0.5, 0); tail.scale.y = 1.2; root.add(tail);
  // overflow sheet from the spillway
  const sheetMat = k.own(new THREE.MeshPhysicalMaterial({ color: '#cfe6f0', roughness: 0.15, metalness: 0, transparent: true, opacity: 0.0, bumpMap: k.bump, bumpScale: 2.0 }));
  const sheetLen = Math.hypot(B - b, H) * 0.9;
  const ang = Math.atan2(H, B - b);
  // use a simple tilted box as sheet instead
  const sheet2 = k.mesh(new THREE.BoxGeometry(sheetLen, 0.25, 15.5), sheetMat, false, false); sheet2.rotation.z = -ang; sheet2.position.set(b + (B - b) / 2, H / 2 + H * 0.02, -LEN / 2 + 25); root.add(sheet2);
  const S: [string, string, THREE.Vector3][] = [
    ['PZ-01', 'D02', V(B * 0.2, H * 0.35, -LEN / 2 + 41)], ['WL-01', 'D02', V(-2.5, level + 1.0, -LEN / 2 + 41)], ['SP-01', 'D09', V(B * 0.18, H * 0.12, LEN / 2 - 4)], ['TL-01', 'D02', V(b / 2, H + 1.2, -LEN / 2 + 44)],
    ['JM-01', 'D01', V(B * 0.5, H * 0.5, -LEN / 2 + 17)], ['JM-02', 'D03', V(B * 0.5, H * 0.5, -LEN / 2 + 49)], ['SG-01', 'D10', V(B + 1.2, 1.4, 0)], ['TW-01', 'D10', V(B + B * 0.5, 2.2, 18)],
    ['GP-01', 'D05', V(b + (B - b) * 0.14, H + 0.8, -LEN / 2 + 28)], ['SM-01', 'D02', V(B * 0.25, 1.0, -LEN / 2 + 41)], ['TM-01', 'D06', V(-1.0, H * 0.7, 6)],
  ];
  S.forEach(([id, seg, p]) => k.sensorAt(id, seg, p, 2.2));
  let gateOpen = 0;
  const api: SceneAsset & { clip: THREE.Plane; groundTop: number; scale: number; frame: [number[], number[]]; dims: { height: number; base: number } } = {
    root, segments: k.segments, valves: k.valves, sensors: k.sensors, pickables: k.pickables, clip: k.clip, groundTop: 0, scale: Math.max(1, H / 25), frame: [[B + 44, H * 1.75, 70], [B * 0.3, H * 0.3, -2]], dims: { height: H, base: B },
    setRisks() {},
    setOptions(o: ViewOptions) { k.applyBase(o, [gm]); k.clip.constant = o.cut ? 0 : 100; k.sensors.forEach((s) => { (s.led.parent as THREE.Object3D).visible = o.sensors; }); waterMat.opacity = o.xray ? 0.35 : 0.8; },
    update(t, dt, flow, sensorStatus, risks) {
      k.common(t, sensorStatus, risks); (k.bump as THREE.Texture).offset.set(t * 0.01, t * 0.03);
      res.scale.y = level; res.position.set(-55, level / 2 - 0.5, 0); tail.position.y = 0.6;
      const open = k.valves.find((v) => v.id === 'GT-01')?.open !== false; gateOpen += ((open ? 1 : 0) - gateOpen) * Math.min(1, dt * 1.4);
      gates.forEach((g) => { g.position.y = H - H * 0.14 + H * 0.085 + gateOpen * H * 0.14; });
      sheetMat.opacity = gateOpen * Math.min(0.55, 0.2 + 0.25 * flow); sheet2.visible = gateOpen > 0.05;
      const lvr = k.valves.find((v) => v.id === 'GT-01'); if (lvr?.wheel) lvr.wheel.rotation.x += ((open ? -0.5 : 0.5) - lvr.wheel.rotation.x) * Math.min(1, dt * 6);
    },
    select: k.select, toggleValve: k.toggle, dispose: k.dispose,
  };
  return api;
}
