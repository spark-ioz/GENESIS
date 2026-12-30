import * as THREE from 'three';
import { createKit, type SceneAsset } from './kit';
import type { ViewOptions } from './network';
import { groundTexture } from './textures';

export interface PipeDesign { outer_diameter_mm?: number; wall_thickness_mm?: number; burial_depth_m?: number; coating?: string }
const COAT: Record<string, [string, string]> = { none: ['#7a6a5a', 'Bare steel'], coal_tar: ['#1a1a1c', 'Coal tar'], fbe: ['#5e8f5a', 'FBE'], '3lpe': ['#c9a227', '3LPE'], cement_mortar: ['#9c9a93', 'Cement mortar'] };

/** Cross-section of one buried pipe length, used by the Design Studio preview. */
export function buildPipeSection(d: PipeDesign = {}) {
  const U = 5; const D = d.outer_diameter_mm ?? 900, T = d.wall_thickness_mm ?? 11, cover = d.burial_depth_m ?? 1.8;
  const R = (D / 2000) * U, wall = Math.max(0.1, (T / 1000) * U * 4), L = 18, top = R + cover * U * 0.6;
  const k = createKit(); const { root } = k; const grd = k.own(groundTexture());
  const [coat, coatName] = COAT[d.coating ?? 'fbe'] ?? COAT.fbe;
  const steel = k.mat('#8a9097', { metalness: 0.9, roughness: 0.35 });
  const tube = (ro: number, ri: number, m: THREE.Material) => { const s = new THREE.Shape(); s.absarc(0, 0, ro, 0, Math.PI * 2, false); const h = new THREE.Path(); h.absarc(0, 0, ri, 0, Math.PI * 2, true); s.holes.push(h);
    const g = k.own(new THREE.ExtrudeGeometry(s, { depth: L, bevelEnabled: false, curveSegments: 48 })); g.rotateY(Math.PI / 2); g.translate(-L / 2, 0, 0); const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; return o; };
  root.add(tube(R, R - wall, steel));
  root.add(tube(R + 0.07, R, k.mat(coat, { metalness: 0.2, roughness: 0.5, clearcoat: 0.6 })));
  const water = k.mesh(new THREE.CylinderGeometry(R - wall, R - wall, L - 0.1, 48), k.mat('#2d6f8f', { metalness: 0, roughness: 0.2, transparent: true, opacity: 0.55 }), false, false); water.rotation.z = Math.PI / 2; root.add(water);
  const soilH = top + R + 3;
  const soil = k.mesh(new THREE.BoxGeometry(L + 2, soilH, 14), k.mat(document.documentElement.dataset.theme === 'light' ? '#cdbb96' : '#4a4033', { map: grd, metalness: 0, roughness: 1, transparent: true, opacity: document.documentElement.dataset.theme === 'light' ? 0.28 : 0.4, depthWrite: false }), false, true); soil.position.set(0, top - soilH / 2, 0); root.add(soil);
  const surf = k.mesh(new THREE.BoxGeometry(L + 2, 0.12, 14), k.mat(document.documentElement.dataset.theme === 'light' ? '#b3a283' : '#5a5040', { map: grd, metalness: 0, roughness: 1 })); surf.position.set(0, top, 0); root.add(surf);
  const bed = k.mesh(new THREE.BoxGeometry(L + 2, 0.5, 5 + R * 2), k.mat('#8a7a5e', { metalness: 0, roughness: 1 })); bed.position.set(0, -R - 0.25, 0); root.add(bed);
  const lab = (t: string, p: THREE.Vector3) => { const l = k.label(t); l.position.copy(p); root.add(l); };
  lab(`Ø ${D} mm`, new THREE.Vector3(L / 2 + 0.2, R + 0.2, 0)); lab(`Wall ${T} mm`, new THREE.Vector3(L / 2 + 0.2, 0, R - wall / 2)); lab(`Cover ${cover.toFixed(1)} m`, new THREE.Vector3(L / 2 + 0.2, top + 0.4, 0)); lab(coatName, new THREE.Vector3(L / 2 + 0.2, -R - 0.1, 0));
  const api: SceneAsset & { clip: THREE.Plane; groundTop: number; scale: number; frame: [number[], number[]] } = {
    root, segments: [], valves: [], sensors: [], pickables: [], clip: k.clip, groundTop: top, scale: 1, frame: [[L * 0.95 + R, R * 1.1 + 4, L * 0.55 + R * 1.3], [0, top * 0.25, 0]],
    setRisks() {}, setOptions(o: ViewOptions) { soil.visible = o.strata; }, update() {}, select() {}, toggleValve: () => false, dispose: k.dispose,
  };
  return api;
}
