import * as THREE from 'three';
import { createKit, type SceneAsset } from './kit';
import type { ViewOptions } from './network';
import { groundTexture } from './textures';

export interface TurbineDesign { rotor_diameter_m?: number; hub_height_m?: number; tower_diameter_m?: number; site?: string }

export function buildTurbine(d: TurbineDesign = {}) {
  const RR = (d.rotor_diameter_m ?? 120) * 0.15, HH = (d.hub_height_m ?? 90) * 0.3, TD = Math.max(1.2, (d.tower_diameter_m ?? 4.6) * 0.42), off = d.site === 'offshore';
  const light = document.documentElement.dataset.theme === 'light';
  const k = createKit(); const { root } = k; const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
  const grd = k.own(groundTexture()); grd.repeat.set(5, 5);
  if (off) {
    const sea = k.mesh(new THREE.BoxGeometry(260, 1, 200), k.own(new THREE.MeshPhysicalMaterial({ color: light ? '#4a7f99' : '#10303c', roughness: 0.25, metalness: 0.1, transparent: true, opacity: 0.9 })), false, true); sea.position.set(0, -2.3, 0); root.add(sea);
  } else {
    const field = k.mesh(new THREE.BoxGeometry(260, 1, 200), k.mat(light ? '#d8d0aa' : '#34382c', { map: grd, metalness: 0, roughness: 1 })); field.position.set(0, -0.5, 0); root.add(field);
  }
  const white = (c = '#e8ebee') => k.mat(c, { metalness: 0.25, roughness: 0.4, clearcoat: 0.6, side: THREE.DoubleSide });
  // foundation
  const fG = new THREE.Group(); const fm = k.mat('#9b9c9e', { metalness: 0.05, roughness: 0.9 });
  const fb = off ? k.mesh(new THREE.CylinderGeometry(TD * 0.75, TD * 1.15, 8, 40), fm) : k.mesh(new THREE.CylinderGeometry(TD * 2.4, TD * 2.6, 1.8, 48), fm);
  fb.position.y = off ? -1.2 : 0.4; fG.add(fb); if (!off) { const pd = k.mesh(new THREE.CylinderGeometry(TD * 0.95, TD * 1.4, 1.2, 40), fm); pd.position.y = 1.8; fG.add(pd); } root.add(fG); k.segment('W10', fG, fm);
  // tower in two sections
  const tl = new THREE.Group(), tu = new THREE.Group(); const tm1 = white('#dfe3e6'), tm2 = white('#e9ecee');
  const y1 = off ? 4 : 2.4, mid = y1 + (HH - y1) * 0.5;
  const t1 = k.mesh(new THREE.CylinderGeometry(TD * 0.78, TD * 1.0, mid - y1, 40, 1, true), tm1); t1.position.y = (y1 + mid) / 2; tl.add(t1);
  const t2 = k.mesh(new THREE.CylinderGeometry(TD * 0.56, TD * 0.78, HH - mid, 40, 1, true), tm2); t2.position.y = (mid + HH) / 2; tu.add(t2);
  const fl = k.mesh(new THREE.TorusGeometry(TD * 0.78, 0.12, 8, 40), k.mat('#6c737a')); fl.rotation.x = Math.PI / 2; fl.position.y = mid; tl.add(fl);
  const door = k.mesh(new THREE.BoxGeometry(0.1, 1.6, 0.9), k.mat('#3a4046')); door.position.set(TD * 0.95, y1 + 1, 0); tl.add(door);
  root.add(tl, tu); k.segment('W08', tl, tm1); k.segment('W09', tu, tm2);
  // nacelle with transparent cover so components inside can be picked
  const nac = new THREE.Group(); nac.position.y = HH + 1.4;
  const cover = k.own(new THREE.MeshPhysicalMaterial({ color: '#f1f3f5', metalness: 0.2, roughness: 0.3, transparent: true, opacity: 0.26, side: THREE.DoubleSide, depthWrite: false }));
  const nBox = k.mesh(new THREE.BoxGeometry(11, 3.6, 3.8), cover, false, false); nBox.position.set(-1.5, 0, 0); nac.add(nBox);
  const frameM = k.mat('#4b5157', { metalness: 0.7, roughness: 0.5 });
  const bed = k.mesh(new THREE.BoxGeometry(10.4, 0.3, 2.6), frameM); bed.position.set(-1.5, -1.5, 0); nac.add(bed);
  const yawG = new THREE.Group(); const ym = k.mat('#656c73', { metalness: 0.7, roughness: 0.45 });
  const yr = k.mesh(new THREE.CylinderGeometry(TD * 0.62, TD * 0.62, 0.5, 36), ym); yr.position.y = -1.9; yawG.add(yr);
  for (let i = 0; i < 4; i++) { const m = k.mesh(new THREE.BoxGeometry(0.5, 0.6, 0.5), k.mat('#c9372c')); const a = (i / 4) * Math.PI * 2; m.position.set(Math.cos(a) * TD * 0.62, -1.5, Math.sin(a) * TD * 0.62); yawG.add(m); }
  nac.add(yawG); k.segment('W11', yawG, ym);
  const bearG = new THREE.Group(); const bm = k.mat('#8b9298', { metalness: 0.85, roughness: 0.3 });
  const bs = k.mesh(new THREE.CylinderGeometry(0.55, 0.55, 2.6, 24), bm); bs.rotation.z = Math.PI / 2; bs.position.set(3.0, 0.2, 0); bearG.add(bs); const bh = k.mesh(new THREE.CylinderGeometry(0.9, 0.9, 0.9, 24), bm); bh.rotation.z = Math.PI / 2; bh.position.set(3.2, 0.2, 0); bearG.add(bh);
  nac.add(bearG); k.segment('W05', bearG, bm);
  const gbG = new THREE.Group(); const gm = k.mat('#c98a2b', { metalness: 0.55, roughness: 0.45 });
  const gb = k.mesh(new THREE.BoxGeometry(2.6, 2.2, 2.2), gm); gb.position.set(0.8, 0.1, 0); gbG.add(gb); const gcap = k.mesh(new THREE.CylinderGeometry(0.8, 0.8, 0.5, 20), gm); gcap.rotation.z = Math.PI / 2; gcap.position.set(2.3, 0.1, 0); gbG.add(gcap);
  nac.add(gbG); k.segment('W06', gbG, gm);
  const geG = new THREE.Group(); const gem = k.mat('#2f6fa3', { metalness: 0.5, roughness: 0.4 });
  const ge = k.mesh(new THREE.CylinderGeometry(1.05, 1.05, 3.6, 32), gem); ge.rotation.z = Math.PI / 2; ge.position.set(-2.6, 0.1, 0); geG.add(ge); nac.add(geG); k.segment('W07', geG, gem);
  root.add(nac);
  // rotor
  const rotor = new THREE.Group(); rotor.position.set(4.4, HH + 1.5, 0);
  const hubG = new THREE.Group(); const hm = white('#d6dadd');
  const hub = k.mesh(new THREE.SphereGeometry(1.35, 32, 20), hm); hub.scale.set(1.3, 1, 1); hubG.add(hub); const nose = k.mesh(new THREE.ConeGeometry(0.9, 1.6, 24), hm); nose.rotation.z = -Math.PI / 2; nose.position.x = 1.6; hubG.add(nose);
  rotor.add(hubG); k.segment('W04', hubG, hm);
  const bladeShape = (len: number) => { const sh = new THREE.Shape(); sh.moveTo(-0.7, 0); sh.bezierCurveTo(-0.6, len * 0.12, -0.3, len * 0.55, -0.05, len); sh.lineTo(0.06, len); sh.bezierCurveTo(0.4, len * 0.6, 1.2, len * 0.2, 1.15, 0); sh.closePath(); return new THREE.ExtrudeGeometry(sh, { depth: 0.2, bevelEnabled: true, bevelThickness: 0.07, bevelSize: 0.07, bevelSegments: 2 }); };
  const bladeIds = ['W01', 'W02', 'W03'];
  bladeIds.forEach((id, i) => {
    const g = new THREE.Group(); const m = white('#f2f4f5');
    const b = k.mesh(bladeShape(RR), m); b.rotation.y = -Math.PI / 2; b.position.set(0.1, 1.0, 0); g.add(b);   // blade along +y, chord along z, thickness along x
    g.rotation.x = (i * Math.PI * 2) / 3; rotor.add(g); k.segment(id, g, m);
  });
  root.add(rotor);
  // other turbines in the background (decor)
  const decoM = white('#cfd3d6');
  for (const [x, z] of [[-60, -50], [-70, 30], [-120, -10]]) {
    const g = new THREE.Group(); const t = k.mesh(new THREE.CylinderGeometry(TD * 0.3, TD * 0.55, HH, 12), decoM, false, false); t.position.y = HH / 2; g.add(t); const hubd = k.mesh(new THREE.SphereGeometry(0.8, 12, 8), decoM, false, false); hubd.position.set(1.5, HH + 0.5, 0); g.add(hubd);
    for (let i = 0; i < 3; i++) { const bl = k.mesh(new THREE.BoxGeometry(0.15, RR * 0.95, 0.5), decoM, false, false); const gg = new THREE.Group(); bl.position.y = RR * 0.5; gg.add(bl); gg.rotation.x = (i * Math.PI * 2) / 3; gg.position.set(1.5, HH + 0.5, 0); gg.userData.deco = true; g.add(gg); }
    g.position.set(x, off ? -2 : 0, z); root.add(g);
  }
  const S: [string, string, THREE.Vector3][] = [
    ['WS-01', 'W04', V(-3.5, HH + 3.6, 1.2)], ['RP-01', 'W04', V(5.6, HH + 2.6, 1.6)], ['PW-01', 'W07', V(-4.0, HH + 1.6, 1.3)], ['GT-01', 'W06', V(0.8, HH + 2.8, 0)], ['GV-01', 'W06', V(0.8, HH + 0.6, 1.3)],
    ['MB-01', 'W05', V(3.2, HH + 2.0, 0.9)], ['WT-01', 'W07', V(-2.6, HH + 2.6, 0)], ['BL-01', 'W01', V(5.2, HH + 1.5 + RR * 0.18, 0.1)], ['TW-01', 'W09', V(TD * 0.6, HH - 3, 0.5)],
    ['OC-01', 'W06', V(-0.5, HH + 0.8, 1.4)], ['IC-01', 'W02', V(5.0, HH + 1.5 - RR * 0.1, -0.5)],
  ];
  S.forEach(([id, seg, p]) => k.sensorAt(id, seg, p, 1.5));
  let spin = 0, speed = 1;
  const decos: THREE.Object3D[] = []; root.traverse((o) => { if (o.userData.deco) decos.push(o); });
  const api: SceneAsset & { clip: THREE.Plane; groundTop: number; scale: number; frame: [number[], number[]]; dims: { height: number; rotor: number } } = {
    root, segments: k.segments, valves: k.valves, sensors: k.sensors, pickables: k.pickables, clip: k.clip, groundTop: 0, scale: Math.max(1, HH / 26), frame: [[-RR * 3.4, HH * 1.0, RR * 4.6], [2, HH * 0.6, 0]], dims: { height: HH, rotor: RR },
    setRisks() {},
    setOptions(o: ViewOptions) { k.applyBase(o, [cover]); k.clip.constant = o.cut ? 0 : 100; k.sensors.forEach((s) => { (s.led.parent as THREE.Object3D).visible = o.sensors; }); cover.opacity = o.xray ? 0.12 : 0.26; },
    update(t, dt, flow, sensorStatus, risks) {
      k.common(t, sensorStatus, risks);
      const braked = k.valves.find((v) => v.id === 'BR-01')?.open === false; const target = braked ? 0 : flow;
      speed += (target - speed) * Math.min(1, dt * 0.9); spin += speed * dt * 1.35; rotor.rotation.x = spin;
      decos.forEach((o, i) => { o.rotation.x += dt * (braked ? 0 : 0.6 * flow) + i * 0; });
    },
    select: k.select, toggleValve: k.toggle, dispose: k.dispose,
  };
  // brake switch: stops the rotor
  const bg = new THREE.Group(); const lever = k.mesh(new THREE.BoxGeometry(0.22, 0.8, 0.22), k.mat('#ff7a1a')); lever.position.y = 0.4; bg.add(lever); const plate = k.mesh(new THREE.BoxGeometry(0.9, 0.12, 0.7), k.mat('#15171a')); bg.add(plate);
  bg.position.set(TD * 1.25, 1.8, 2.2); root.add(bg); k.device(bg, 'BR-01', 'BRAKE', 'switch', 'Rotor brake', bg.position, { operable: true, labelY: 1.6, wheel: lever });
  return api;
}
