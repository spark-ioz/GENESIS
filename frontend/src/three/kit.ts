import * as THREE from 'three';
import { CSS2DObject } from 'three/examples/jsm/renderers/CSS2DRenderer.js';
import type { Pick, SensorMeta, ValveMeta, ViewOptions } from './network';
import { glowSprite, noiseBump } from './textures';

export interface AssetSeg { id: string; mesh: THREE.Object3D; mat: THREE.MeshPhysicalMaterial; base: THREE.Color; risk: number }
export interface SceneAsset {
  root: THREE.Group; segments: AssetSeg[]; valves: ValveMeta[]; sensors: SensorMeta[]; pickables: THREE.Object3D[];
  setRisks(r: number[]): void; setOptions(o: ViewOptions): void; update(t: number, dt: number, flow: number, sensorStatus: Record<string, string>, risks: number[]): void;
  select(id: string | null): void; toggleValve(id: string): boolean; dispose(): void;
}
export const riskTint = (r: number) => (r < 20 ? '#3ecf8e' : r < 45 ? '#ffb020' : r < 70 ? '#ff7a1a' : '#ff3b30');

export function createKit() {
  const root = new THREE.Group();
  const disposables: { dispose(): void }[] = [];
  const own = <T extends { dispose(): void }>(x: T) => (disposables.push(x), x);
  const valves: ValveMeta[] = []; const sensors: SensorMeta[] = []; const pickables: THREE.Object3D[] = []; const segments: AssetSeg[] = [];
  const clip = new THREE.Plane(new THREE.Vector3(0, 0, -1), 100);
  const bump = own(noiseBump());
  const glow = own(glowSprite('255,150,50'));
  const stain = new THREE.Color('#6b3a1c');
  let selected: string | null = null; let opts: ViewOptions | null = null;

  const mesh = (g: THREE.BufferGeometry, m: THREE.Material, cast = true, recv = true) => { own(g); const o = new THREE.Mesh(g, m); o.castShadow = cast; o.receiveShadow = recv; return o; };
  const mat = (color: string, o: Partial<THREE.MeshPhysicalMaterialParameters> = {}) => own(new THREE.MeshPhysicalMaterial({ color, metalness: 0.6, roughness: 0.5, bumpMap: bump, bumpScale: 0.5, clippingPlanes: [clip], ...o }));
  const label = (text: string) => { const d = document.createElement('div'); d.className = 'tag3d'; d.textContent = text; return new CSS2DObject(d); };
  const beam = (a: THREE.Vector3, b: THREE.Vector3, w: number, h: number, m: THREE.Material) => {
    const len = a.distanceTo(b); const o = mesh(new THREE.BoxGeometry(len, h, w), m);
    o.position.copy(a).add(b).multiplyScalar(0.5); o.quaternion.setFromUnitVectors(new THREE.Vector3(1, 0, 0), b.clone().sub(a).normalize()); return o;
  };
  /** register a pickable component group tinted by risk */
  const segment = (id: string, group: THREE.Object3D, m: THREE.MeshPhysicalMaterial) => {
    group.userData.pick = { kind: 'segment', id } as Pick; pickables.push(group);
    segments.push({ id, mesh: group, mat: m, base: m.color.clone(), risk: 0 });
  };
  const device = (group: THREE.Object3D, id: string, tag: string, type: string, name: string, pos: THREE.Vector3, o: { operable?: boolean; labelY?: number; wheel?: THREE.Object3D } = {}) => {
    const lb = label(tag); lb.position.set(0, o.labelY ?? 2, 0); group.add(lb);
    group.userData.pick = { kind: 'valve', id } as Pick; pickables.push(group);
    valves.push({ id, tag, type, name, group, wheel: o.wheel, position: pos.clone(), open: true, turn: 0, label: lb, operable: !!o.operable });
  };
  const sensorAt = (id: string, segId: string, pos: THREE.Vector3, size = 1) => {
    const g = new THREE.Group(); g.position.copy(pos);
    const body = mesh(new THREE.BoxGeometry(0.5 * size, 0.3 * size, 0.4 * size), mat('#2a2e33', { metalness: 0.8 })); g.add(body);
    const lm = own(new THREE.MeshStandardMaterial({ color: '#111', emissive: '#3ecf8e', emissiveIntensity: 2.2 }));
    const led = mesh(new THREE.SphereGeometry(0.09 * size, 12, 8), lm, false, false); led.position.set(0, 0.22 * size, 0); g.add(led);
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.2 })); sp.scale.set(0.95 * size, 0.95 * size, 1); sp.position.set(0, 0.22 * size, 0); g.add(sp);
    g.userData.pick = { kind: 'sensor', id } as Pick; pickables.push(g);
    const lb = label(id); lb.position.set(0, 0.9 * size, 0); lb.visible = false; g.add(lb);
    root.add(g); sensors.push({ id, led, mat: lm, position: pos.clone(), segment: segId, label: lb });
    return g;
  };
  const wheel = (R: number, m: THREE.Material) => {
    const g = new THREE.Group();
    const rim = mesh(new THREE.TorusGeometry(R, R * 0.09, 12, 32), m); rim.rotation.x = Math.PI / 2; g.add(rim);
    for (let i = 0; i < 4; i++) { const sp = mesh(new THREE.BoxGeometry(R * 2, R * 0.09, R * 0.09), m); sp.rotation.y = (i * Math.PI) / 4; g.add(sp); }
    return g;
  };
  const common = (t: number, sensorStatus: Record<string, string>, risks: number[]) => {
    segments.forEach((s, i) => {
      const r = risks[i] ?? s.risk; s.risk = r;
      s.mat.color.copy(s.base).lerp(stain, Math.min(0.75, (r / 100) * 1.1));
      if (opts?.heat) { s.mat.emissive.set(riskTint(r)); s.mat.emissiveIntensity = 0.5 + (r >= 70 ? 0.25 * Math.sin(t * 5) : 0); }
      else if (r >= 70) { s.mat.emissive.set('#ff2a1a'); s.mat.emissiveIntensity = 0.12 + 0.1 * Math.sin(t * 4); }
      else s.mat.emissiveIntensity = 0;
      if (selected === s.id) { s.mat.emissive.set('#ff7a1a'); s.mat.emissiveIntensity = 0.28 + 0.1 * Math.sin(t * 6); }
    });
    sensors.forEach((s) => {
      const st = sensorStatus[s.id] ?? 'ok';
      s.mat.emissive.set(st === 'alarm' ? '#ff3b30' : st === 'warn' ? '#ffb020' : '#3ecf8e');
      s.mat.emissiveIntensity = 1.6 + 0.9 * Math.sin(t * (st === 'alarm' ? 9 : 3) + s.position.x);
    });
  };
  const applyBase = (o: ViewOptions, extraMats: THREE.Material[] = []) => {
    opts = o;
    segments.forEach((s) => { s.mat.transparent = o.xray; s.mat.opacity = o.xray ? 0.22 : 1; s.mat.depthWrite = !o.xray; s.mat.needsUpdate = true; });
    extraMats.forEach((m) => { m.transparent = o.xray; m.opacity = o.xray ? 0.22 : 1; m.depthWrite = !o.xray; m.needsUpdate = true; });
    valves.forEach((v) => { v.label.visible = o.labels; });
  };
  const toggle = (id: string) => { const v = valves.find((x) => x.id === id); if (!v || !v.operable) return false; v.open = !v.open; return v.open; };
  const dispose = () => { disposables.forEach((d) => { try { d.dispose(); } catch { /* ignore */ } }); root.traverse((o) => { (o as THREE.Mesh).geometry?.dispose?.(); }); };
  return { root, own, clip, valves, sensors, pickables, segments, mesh, mat, label, beam, segment, device, sensorAt, wheel, common, applyBase, toggle, dispose, bump, glow,
    select: (id: string | null) => { selected = id; }, get opts() { return opts; } };
}
export type Kit = ReturnType<typeof createKit>;
