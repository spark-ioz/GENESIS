import * as THREE from 'three';
import { createKit, type SceneAsset } from './kit';
import type { ViewOptions } from './network';
import { groundTexture } from './textures';

export interface VesselDesign { diameter_mm?: number; length_m?: number; wall_mm?: number }

export function buildVessel(d: VesselDesign = {}) {
  const Rv = Math.max(2.2, Math.min(6, (d.diameter_mm ?? 1800) / 1000 * 1.4)), Lv = Math.max(8, Math.min(24, (d.length_m ?? 8) * 1.5)), wt = Math.max(0.12, (d.wall_mm ?? 28) / 160);
  const light = document.documentElement.dataset.theme === 'light';
  const k = createKit(); const { root } = k; const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
  const grd = k.own(groundTexture()); grd.repeat.set(5, 5);
  const floor = k.mesh(new THREE.BoxGeometry(90, 1, 60), k.mat(light ? '#e4dac2' : '#3b3d40', { map: grd, metalness: 0, roughness: 1 })); floor.position.set(0, -0.5, 0); root.add(floor);
  const skirtH = 3.4, y0 = skirtH;                                       // vertical vessel on a skirt
  const sm = (c: string) => k.mat(c, { metalness: 0.8, roughness: 0.38, side: THREE.DoubleSide });
  const hm = (a: number, b: number) => new THREE.SphereGeometry(a, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, b / a, 1);
  const half = Lv / 2;
  const mk = (id: string, g: THREE.BufferGeometry, m: THREE.MeshPhysicalMaterial, y: number, flip = false) => { const gr = new THREE.Group(); const o = k.mesh(g, m); o.position.y = y; if (flip) o.rotation.x = Math.PI; gr.add(o); root.add(gr); k.segment(id, gr, m); return gr; };
  const c1 = sm('#8c9299'), c2 = sm('#969da4');
  mk('V01', new THREE.CylinderGeometry(Rv, Rv, half, 56, 1, true), c1, y0 + half / 2);
  mk('V02', new THREE.CylinderGeometry(Rv, Rv, half, 56, 1, true), c2, y0 + half * 1.5);
  mk('V03', hm(Rv, Rv * 0.5), sm('#80878e'), y0 + Lv);
  mk('V04', hm(Rv, Rv * 0.5), sm('#80878e'), y0, true);
  const weld = new THREE.Group(); const wm = sm('#5f666c'); const wr = k.mesh(new THREE.TorusGeometry(Rv + 0.02, 0.1 + wt * 0.15, 8, 64), wm); wr.rotation.x = Math.PI / 2; wr.position.y = y0 + half; weld.add(wr); root.add(weld); k.segment('V10', weld, wm);
  // skirt
  const skG = new THREE.Group(); const skM = sm('#4f565c'); const sk = k.mesh(new THREE.CylinderGeometry(Rv * 0.92, Rv * 1.0, skirtH, 48, 1, true), skM); sk.position.y = skirtH / 2; skG.add(sk);
  const base = k.mesh(new THREE.CylinderGeometry(Rv * 1.15, Rv * 1.15, 0.4, 48), skM); base.position.y = 0.2; skG.add(base); root.add(skG); k.segment('V08', skG, skM);
  // nozzles N1 (inlet), N2 (outlet), manway
  const n1 = new THREE.Group(); const nm = sm('#6f757b');
  const mkNoz = (grp: THREE.Group, y: number, ang: number, len: number, r: number) => { const c = k.mesh(new THREE.CylinderGeometry(r, r, len, 20), nm); c.rotation.z = Math.PI / 2; c.position.set((Rv + len / 2) * Math.cos(ang), y, (Rv + len / 2) * Math.sin(ang)); c.rotation.set(0, -ang, Math.PI / 2); grp.add(c); const f = k.mesh(new THREE.CylinderGeometry(r * 1.4, r * 1.4, 0.2, 20), nm); f.rotation.set(0, -ang, Math.PI / 2); f.position.set((Rv + len) * Math.cos(ang), y, (Rv + len) * Math.sin(ang)); grp.add(f); };
  mkNoz(n1, y0 + Lv * 0.8, 0.3, 2.6, 0.45); root.add(n1); k.segment('V05', n1, nm);
  const n2 = new THREE.Group(); mkNoz(n2, y0 + Lv * 0.15, Math.PI + 0.3, 2.6, 0.45); root.add(n2); k.segment('V06', n2, nm);
  const mw = new THREE.Group(); mkNoz(mw, y0 + Lv * 0.5, -1.2, 1.1, 0.75); root.add(mw); k.segment('V07', mw, nm);
  // inlet/outlet piping with valves
  const pm = sm('#6b7178');
  const inP = k.mesh(new THREE.CylinderGeometry(0.4, 0.4, 7, 16), pm); inP.rotation.z = Math.PI / 2; inP.position.set(Rv + 2.6 + 3.5, y0 + Lv * 0.8, 0.8); root.add(inP);
  const outP = k.mesh(new THREE.CylinderGeometry(0.4, 0.4, 7, 16), pm); outP.rotation.z = Math.PI / 2; outP.position.set(-(Rv + 2.6 + 3.5), y0 + Lv * 0.15, -0.8); root.add(outP);
  const mkValve = (id: string, tag: string, name: string, x: number, y: number, z: number) => { const g = new THREE.Group(); g.add(k.mesh(new THREE.BoxGeometry(1.2, 1.2, 1.2), k.mat('#2a2e33'))); const wh = k.wheel(0.8, k.mat('#ff7a1a')); wh.position.y = 1.2; g.add(wh); g.position.set(x, y, z); root.add(g); k.device(g, id, tag, 'gate valve', name, g.position, { operable: true, labelY: 2.4, wheel: wh }); };
  mkValve('XV-01', 'IN', 'Inlet valve', Rv + 7, y0 + Lv * 0.8, 0.8); mkValve('XV-02', 'OUT', 'Outlet valve', -(Rv + 7), y0 + Lv * 0.15, -0.8);
  // relief valve on top
  const rv = new THREE.Group(); const rvm = k.mat('#c9372c', { metalness: 0.5, roughness: 0.4 });
  const rb = k.mesh(new THREE.CylinderGeometry(0.35, 0.5, 1.6, 18), rvm); rb.position.y = 0.8; rv.add(rb); const rt = k.mesh(new THREE.CylinderGeometry(0.22, 0.22, 1.2, 14), rvm); rt.position.y = 2.2; rv.add(rt);
  const rp = k.mesh(new THREE.CylinderGeometry(0.2, 0.2, 2.2, 12), pm); rp.position.set(0.8, 2.6, 0); rp.rotation.z = Math.PI / 2; rv.add(rp);
  rv.position.set(0, y0 + Lv + Rv * 0.5, 0); root.add(rv); k.segment('V09', rv, rvm);
  // ladder and platform
  const lad = new THREE.Group(); const lm = k.mat('#2d3136');
  for (const dz of [-0.35, 0.35]) { const rail = k.mesh(new THREE.BoxGeometry(0.1, y0 + Lv, 0.1), lm); rail.position.set(0, (y0 + Lv) / 2, dz); lad.add(rail); }
  for (let i = 0; i < Math.floor((y0 + Lv) / 0.8); i++) { const rg = k.mesh(new THREE.BoxGeometry(0.08, 0.08, 0.8), lm); rg.position.y = 0.6 + i * 0.8; lad.add(rg); }
  lad.position.set(0, 0, 0); lad.position.x = Rv + 0.9; lad.rotation.y = 0; root.add(lad);
  const S: [string, string, THREE.Vector3][] = [
    ['PT-01', 'V01', V(0.2, y0 + Lv * 0.35, Rv + 0.7)], ['TT-01', 'V01', V(-Rv - 0.7, y0 + Lv * 0.3, 0.8)], ['TT-02', 'V03', V(Rv * 0.7, y0 + Lv + Rv * 0.2, Rv * 0.5)], ['UT-01', 'V01', V(Rv * 0.6, y0 + Lv * 0.4, Rv * 0.8 + 0.4)],
    ['UT-02', 'V05', V(Rv + 1.8, y0 + Lv * 0.8 + 0.9, 1.5)], ['SG-01', 'V05', V(Rv + 1.8, y0 + Lv * 0.8 - 0.8, -0.7)], ['AE-01', 'V10', V(-Rv * 0.2, y0 + half + 0.8, Rv + 0.6)], ['VB-01', 'V08', V(0.2, 1.6, Rv + 0.6)],
    ['PSV-01', 'V09', V(0.4, y0 + Lv + Rv * 0.5 + 3.2, 0.6)], ['LV-01', 'V04', V(-Rv * 0.6, y0 + 0.9, Rv * 0.8)],
  ];
  S.forEach(([id, seg, p]) => k.sensorAt(id, seg, p, 1.6));
  const glowMat = k.own(new THREE.MeshBasicMaterial({ color: '#ff7a1a', transparent: true, opacity: 0.0, depthWrite: false }));
  const inner = k.mesh(new THREE.CylinderGeometry(Rv - 0.15, Rv - 0.15, Lv, 48), glowMat, false, false); inner.position.y = y0 + Lv / 2; root.add(inner);
  const api: SceneAsset & { clip: THREE.Plane; groundTop: number; scale: number; frame: [number[], number[]]; dims: { height: number; radius: number } } = {
    root, segments: k.segments, valves: k.valves, sensors: k.sensors, pickables: k.pickables, clip: k.clip, groundTop: 0, scale: Math.max(1, (y0 + Lv) / 20), frame: [[Rv * 9, (y0 + Lv) * 0.9, Rv * 11], [0, (y0 + Lv) * 0.46, 0]], dims: { height: y0 + Lv, radius: Rv },
    setRisks() {},
    setOptions(o: ViewOptions) { k.applyBase(o); k.clip.constant = o.cut ? 0 : 100; k.sensors.forEach((s) => { (s.led.parent as THREE.Object3D).visible = o.sensors; }); inner.visible = o.flow; },
    update(t, dt, flow, sensorStatus, risks) {
      k.common(t, sensorStatus, risks);
      const open = k.valves.every((v) => v.open); glowMat.opacity = open && flow > 0 ? 0.10 + 0.07 * Math.sin(t * 2.2 * flow) : 0.0;
      k.valves.forEach((v) => { if (v.wheel) v.wheel.rotation.y += ((v.open ? 0 : Math.PI / 2) - v.wheel.rotation.y) * Math.min(1, dt * 6); });
      rv.position.y = y0 + Lv + Rv * 0.5;
    },
    select: k.select, toggleValve: k.toggle, dispose: k.dispose,
  };
  return api;
}
