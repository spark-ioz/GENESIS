import * as THREE from 'three';
import { createKit, type SceneAsset } from './kit';
import type { ViewOptions } from './network';
import { groundTexture } from './textures';

export interface TankDesign { diameter_m?: number; height_m?: number; roof?: string; product?: string; fill_pct?: number }

export function buildTank(d: TankDesign = {}) {
  const Dm = d.diameter_m ?? 30, Hm = d.height_m ?? 14, floating = d.roof === 'floating';
  const R = Math.max(7, Math.min(22, Dm * 0.5 * (24 / 45) + 6)), H = Math.max(8, Math.min(24, Hm * 1.15));
  const CH = H / 5;
  const light = document.documentElement.dataset.theme === 'light';
  const k = createKit(); const { root } = k; const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
  const grd = k.own(groundTexture()); grd.repeat.set(5, 5);
  const floor = k.mesh(new THREE.BoxGeometry(110, 1, 80), k.mat(light ? '#e6dcc4' : '#3b3d40', { map: grd, metalness: 0, roughness: 1 })); floor.position.set(0, -0.5, 0); root.add(floor);
  // bund wall
  const bundMat = k.mat(light ? '#cfc2a6' : '#4a4c4f', { metalness: 0.05, roughness: 0.95 });
  const BR = R + 9;
  for (const [w, dd, x, z] of [[2 * BR + 2, 1.2, 0, -BR], [2 * BR + 2, 1.2, 0, BR], [1.2, 2 * BR, -BR, 0], [1.2, 2 * BR, BR, 0]] as number[][]) { const b = k.mesh(new THREE.BoxGeometry(w, 2.2, dd), bundMat); b.position.set(x, 1.1, z); root.add(b); }
  // foundation ring
  const found = new THREE.Group(); const fm = k.mat('#9a9b9d', { metalness: 0.05, roughness: 0.9 });
  const ring = k.mesh(new THREE.TorusGeometry(R + 0.2, 0.55, 12, 64), fm); ring.rotation.x = Math.PI / 2; ring.position.y = 0.55; found.add(ring);
  const pad = k.mesh(new THREE.CylinderGeometry(R + 0.8, R + 1.2, 0.7, 64), fm); pad.position.y = 0.35; found.add(pad); root.add(found); k.segment('T09', found, fm);
  const steel = (c: string) => k.mat(c, { metalness: 0.75, roughness: 0.42, side: THREE.DoubleSide });
  const courses: THREE.MeshPhysicalMaterial[] = [];
  for (let i = 0; i < 5; i++) {
    const g = new THREE.Group(); const m = steel(i % 2 ? '#9aa1a8' : '#a5acb3'); courses.push(m);
    const shell = k.mesh(new THREE.CylinderGeometry(R, R, CH - 0.05, 72, 1, true), m); shell.position.y = 0.7 + CH * i + CH / 2; g.add(shell);
    const seam = k.mesh(new THREE.TorusGeometry(R + 0.02, 0.07, 6, 72), steel('#6c737a')); seam.rotation.x = Math.PI / 2; seam.position.y = 0.7 + CH * (i + 1); g.add(seam);
    root.add(g); k.segment(`T0${i + 1}`, g, m);
  }
  // wind girder
  const girder = k.mesh(new THREE.TorusGeometry(R + 0.5, 0.18, 8, 72), steel('#7f868c')); girder.rotation.x = Math.PI / 2; girder.position.y = 0.7 + H - 0.4; root.add(girder);
  // floor plates (annular + bottom) as a visible disc under cut and x-ray
  const bot = new THREE.Group(); const bm = steel('#6b6f73');
  const annular = k.mesh(new THREE.RingGeometry(R - 2.2, R, 64), bm); annular.rotation.x = -Math.PI / 2; annular.position.y = 0.72; bot.add(annular); root.add(bot); k.segment('T06', bot, bm);
  const bot2 = new THREE.Group(); const bm2 = steel('#585c60');
  const plate = k.mesh(new THREE.CircleGeometry(R - 2.2, 64), bm2); plate.rotation.x = -Math.PI / 2; plate.position.y = 0.73; bot2.add(plate); root.add(bot2); k.segment('T07', bot2, bm2);
  // roof
  const roofG = new THREE.Group(); const rm = steel('#8d949b');
  if (floating) { const rr = k.mesh(new THREE.CylinderGeometry(R - 0.3, R - 0.3, 0.5, 72), rm); rr.position.y = 0.7 + H * 0.82; roofG.add(rr); const rim = k.mesh(new THREE.TorusGeometry(R - 0.3, 0.3, 8, 72), rm); rim.rotation.x = Math.PI / 2; rim.position.y = 0.7 + H * 0.82; roofG.add(rim); }
  else { const cone = k.mesh(new THREE.ConeGeometry(R + 0.3, H * 0.14, 72, 1, true), rm); cone.position.y = 0.7 + H + H * 0.07; roofG.add(cone); const vent = k.mesh(new THREE.CylinderGeometry(0.5, 0.5, 1.0, 16), rm); vent.position.y = 0.7 + H + H * 0.14 + 0.4; roofG.add(vent); }
  root.add(roofG); k.segment('T08', roofG, rm);
  // product inside (visible in cut/x-ray)
  const liq = k.own(new THREE.MeshPhysicalMaterial({ color: '#7a4a18', transparent: true, opacity: 0.55, roughness: 0.2, metalness: 0.0, side: THREE.DoubleSide }));
  const lv = k.mesh(new THREE.CylinderGeometry(R - 0.1, R - 0.1, 1, 64), liq, false, false); root.add(lv);
  // nozzles, manway, stairs, valve
  const nz = new THREE.Group(); const nm = steel('#6f757b');
  const man = k.mesh(new THREE.CylinderGeometry(0.9, 0.9, 0.9, 20), nm); man.rotation.z = Math.PI / 2; man.position.set(R + 0.4, 2.4, 3); nz.add(man);
  const pipeOut = k.mesh(new THREE.CylinderGeometry(0.55, 0.55, 9, 18), nm); pipeOut.rotation.z = Math.PI / 2; pipeOut.position.set(R + 4.4, 1.4, -4); nz.add(pipeOut);
  const pipeDown = k.mesh(new THREE.CylinderGeometry(0.55, 0.55, 3, 18), nm); pipeDown.position.set(R + 8.8, 0, -4); nz.add(pipeDown);
  root.add(nz); k.segment('T10', nz, nm);
  const vg = new THREE.Group(); const vb = k.mesh(new THREE.BoxGeometry(1.2, 1.4, 1.0), k.mat('#2a2e33')); vg.add(vb);
  const wh = k.wheel(0.8, k.mat('#ff7a1a')); wh.position.y = 1.2; vg.add(wh); vg.position.set(R + 6, 1.4, -4); root.add(vg);
  k.device(vg, 'TV-01', 'OUT', 'gate valve', 'Outlet valve', vg.position, { operable: true, labelY: 2.4, wheel: wh });
  // stairs
  const st = new THREE.Group(); const sm = k.mat('#33373b');
  for (let i = 0; i < 28; i++) { const a = -0.9 + i * 0.075; const stp = k.mesh(new THREE.BoxGeometry(0.8, 0.12, 1.5), sm); stp.position.set(Math.cos(a) * (R + 1.3), 0.7 + (i / 28) * H, Math.sin(a) * (R + 1.3)); stp.rotation.y = -a; st.add(stp); }
  root.add(st);
  const S: [string, string, THREE.Vector3][] = [
    ['LV-01', 'T01', V(-R - 0.6, 2.0, 2.4)], ['UT-01', 'T01', V(R * 0.7, 1.6, R * 0.7 + 0.6)], ['UT-02', 'T05', V(R * 0.7, 0.7 + H - 1.1, R * 0.7 + 0.6)], ['AE-01', 'T07', V(0, 1.0, R * 0.5)],
    ['SM-01', 'T09', V(-R - 0.8, 0.9, -R * 0.4)], ['WS-01', 'T05', V(0, 0.7 + H * 1.14 + 1.8, 0)], ['PV-01', 'T08', V(0.9, 0.7 + H * 1.14 + 1.0, 0)], ['TP-01', 'T02', V(-R * 0.7, 0.7 + CH * 1.5, -R * 0.7)],
    ['LD-01', 'T09', V(R * 0.2, 0.7, -R - 0.9)], ['CP-01', 'T06', V(-R * 0.3, 0.9, R - 0.6)],
  ];
  S.forEach(([id, seg, p]) => k.sensorAt(id, seg, p, 1.6));
  let fillLevel = (d.fill_pct != null ? Math.min(100, Math.max(10, d.fill_pct)) / 100 : 0.8) * H;  // follows the "Average fill level" input
  const api: SceneAsset & { clip: THREE.Plane; groundTop: number; scale: number; frame: [number[], number[]]; dims: { height: number; radius: number }; setFill(p: number): void } = {
    root, segments: k.segments, valves: k.valves, sensors: k.sensors, pickables: k.pickables, clip: k.clip, groundTop: 0, scale: R / 15, frame: [[-R * 3.2, H * 1.6, R * 3.6], [0, H * 0.4, 0]], dims: { height: H, radius: R },
    setFill(p: number) { fillLevel = (p / 100) * H; },
    setRisks() {},
    setOptions(o: ViewOptions) { k.applyBase(o, [liq]); k.clip.constant = o.cut ? 0 : 100; k.sensors.forEach((s) => { (s.led.parent as THREE.Object3D).visible = o.sensors; }); liq.opacity = o.xray || o.cut ? 0.7 : 0.0; lv.visible = o.xray || o.cut; },
    update(t, dt, flow, sensorStatus, risks) {
      k.common(t, sensorStatus, risks);
      lv.scale.y = Math.max(0.1, fillLevel); lv.position.y = 0.75 + fillLevel / 2;
      const v = k.valves.find((x) => x.id === 'TV-01'); if (v?.wheel) v.wheel.rotation.y += ((v.open ? 0 : Math.PI / 2) - v.wheel.rotation.y) * Math.min(1, dt * 6);
      pipeOut.rotation.z = Math.PI / 2; void flow; void t;
    },
    select: k.select, toggleValve: k.toggle, dispose: k.dispose,
  };
  return api;
}
