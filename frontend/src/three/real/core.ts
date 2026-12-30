// @ts-nocheck
import * as THREE from 'three';
export { THREE };
/* ---------- procedural textures ---------- */
const hash = (x, y) => { let h = (x * 374761393 + y * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967295; };
const sm = (t) => t * t * (3 - 2 * t);
function vn(x, y, p) { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = sm(xf), v = sm(yf); const w = (a) => ((a % p) + p) % p; const a = hash(w(xi), w(yi)), b = hash(w(xi + 1), w(yi)), c = hash(w(xi), w(yi + 1)), d = hash(w(xi + 1), w(yi + 1)); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; }
export function fbm(x, y, per = 4, oct = 5) { let s = 0, a = .5, f = 1, p = per; for (let i = 0; i < oct; i++) { s += a * vn(x * f, y * f, p * f / 1); f *= 2; a *= .5; } return s; }
export function ctex(size, fn, srgb = true, rep = 1) {
  const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d'), im = g.createImageData(size, size);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { const [r, gg, b] = fn(x / size, y / size); const i = (y * size + x) * 4; im.data[i] = r * 255; im.data[i + 1] = gg * 255; im.data[i + 2] = b * 255; im.data[i + 3] = 255; }
  g.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, rep); t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t;
}
const g1 = (v) => [v, v, v];
export const T = {};
export function makeTextures(size = 512) {
  T.rust = ctex(size, (u, v) => g1(Math.min(1, fbm(u * 8, v * 8, 8, 6) * 1.5)), false);
  T.paint = ctex(256, (u, v) => g1(.86 + .14 * fbm(u * 6, v * 6, 6, 5) + (hash((u * 256) | 0, (v * 256) | 0) - .5) * .03));
  T.concrete = ctex(size, (u, v) => { const n = fbm(u * 6, v * 6, 6, 6), p = hash((u * size) | 0, (v * size) | 0); const st = Math.max(0, fbm(u * 3 + 9, v * 9, 3, 4) - .55) * 1.6; const k = .58 + .3 * n + (p - .5) * .09 - st * .35; return [k, k * .985, k * .95]; });
  T.soil = ctex(size, (u, v) => { const n = fbm(u * 10, v * 10, 10, 6), p = hash((u * size) | 0, (v * size) | 0); const k = .5 + .5 * n + (p - .5) * .15; return [.34 * k * 1.5, .24 * k * 1.5, .15 * k * 1.5]; });
  T.grass = ctex(size, (u, v) => { const n = fbm(u * 14, v * 14, 14, 6), p = hash((u * size) | 0, (v * size) | 0), d = fbm(u * 3, v * 3, 3, 3); const k = .55 + .55 * n + (p - .5) * .25; return [.2 * k + .12 * d, .36 * k + .05 * d, .12 * k]; });
  T.rock = ctex(size, (u, v) => { const n = fbm(u * 5, v * 5, 5, 7), r = Math.abs(fbm(u * 9, v * 9, 9, 4) - .5) * 2; const k = .32 + .55 * n - .25 * (1 - r) * .6; return [k * 1.0, k * .95, k * .88]; });
  T.asphalt = ctex(size, (u, v) => { const p = hash((u * size) | 0, (v * size) | 0), n = fbm(u * 8, v * 8, 8, 5); const k = .16 + .1 * n + (p > .93 ? .16 : 0) * p; return g1(k); });
  T.gravel = ctex(size, (u, v) => { const p = hash((u * size / 2) | 0, (v * size / 2) | 0), q = hash((u * size) | 0, (v * size) | 0); const k = .34 + .4 * p * q + .15 * fbm(u * 10, v * 10, 10, 3); return [k, k * .97, k * .92]; });
  T.checker = ctex(size, (u, v) => { const x = (u * 6) % 1, y = (v * 6) % 1; const a = (Math.abs(x - .5) < .08 && Math.abs(y - .5) < .36) || (Math.abs(y - .5) < .08 && Math.abs(x - .5) < .36); const k = a ? .74 : .5; return g1(k + (fbm(u * 12, v * 12, 12, 3) - .5) * .12); });
  T.road = ctex(512, (u, v) => { const p = hash((u * 512) | 0, (v * 512) | 0), n = fbm(u * 8, v * 8, 8, 5); let k = .14 + .09 * n + (p > .94 ? .15 : 0); if (Math.abs(u - .5) < .008 && ((v * 8) % 1) < .55) k = .85; if (u < .03 || u > .97) k = .78; return g1(k); });
  T.bump = ctex(size, (u, v) => g1(fbm(u * 10, v * 10, 10, 6)), false);
  T.water = (() => { const s = 256, h = new Float32Array(s * s); for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) h[y * s + x] = fbm(x / s * 8, y / s * 8, 8, 5); return ctex(s, (u, v) => { const x = (u * s) | 0, y = (v * s) | 0, w = (a) => (a + s) % s; const dx = h[y * s + w(x + 1)] - h[y * s + w(x - 1)], dy = h[w(y + 1) * s + x] - h[w(y - 1) * s + x]; const nx = -dx * 6, ny = -dy * 6, l = Math.hypot(nx, ny, 1); return [nx / l * .5 + .5, ny / l * .5 + .5, 1 / l * .5 + .5]; }, false); })();
}
/* ---------- rust-aware material ---------- */
export const U = []; for (let i = 0; i < 8; i++) U.push({ value: 0 });
export const RUSTCOL = new THREE.Color(.085, .028, .011);
export function rm(i, o) {
  const { rustScale: _rs, dirt: _dt, ...mo } = o || {};   // our own options must not be passed to Three.js (it warns about unknown properties)
  const m = new THREE.MeshStandardMaterial({ map: T.paint, bumpMap: T.bump, bumpScale: .4, roughness: .6, metalness: .6, ...mo }); if (i < 0) return m;
  const dirt = !!(o && o.dirt); const un = U[i];
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uRust = un; sh.uniforms.uRustMap = { value: T.rust }; sh.uniforms.uRustCol = { value: dirt ? new THREE.Color(.22, .17, .12) : RUSTCOL }; sh.uniforms.uRustScale = { value: o.rustScale || 3 };
    sh.fragmentShader = 'uniform float uRust;uniform sampler2D uRustMap;uniform vec3 uRustCol;uniform float uRustScale;float gRm;\n' + sh.fragmentShader
      .replace('#include <map_fragment>', `#include <map_fragment>
        { float rn = texture2D(uRustMap, vMapUv * uRustScale).r; float rn2 = texture2D(uRustMap, vMapUv * uRustScale * 2.7 + 0.37).r;
          float th = 0.95 - uRust * 0.92; gRm = smoothstep(th, th + 0.3, rn * 0.7 + rn2 * 0.3) * step(0.002, uRust) * 0.94;
          vec3 rc = mix(uRustCol * 0.45, uRustCol * 1.5, rn2); rc = mix(rc, vec3(0.2,0.07,0.018), smoothstep(0.55,0.95,rn) * 0.55); rc *= 0.7 + 0.3 * smoothstep(0.0, 0.9, gRm);
          diffuseColor.rgb = mix(diffuseColor.rgb, rc, gRm); }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = mix(roughnessFactor, 0.96, gRm);')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n metalnessFactor *= (1.0 - gRm);');
  };
  m.customProgramCacheKey = () => 'rust' + (dirt ? 'd' : '');
  return m;
}
export const plain = (o) => new THREE.MeshStandardMaterial({ roughness: .8, metalness: 0, ...o });
/* ---------- build helpers ---------- */
export class Ctx {
  constructor() { this.root = new THREE.Group(); this.parts = []; this.anim = []; this.shadowSize = 14; this.labels = new THREE.Group(); this.root.add(this.labels); }
  tag2(text, x, y, z, s = 1, tone = 0) { return this.tag(text, x, y, z, s * 2.3, tone); }
  tag(text, x, y, z, s = 1, tone = 0) {
    const f = 46, cv = document.createElement('canvas'), g = cv.getContext('2d'); g.font = `600 ${f}px system-ui,Segoe UI,sans-serif`; const w = Math.ceil(g.measureText(text).width) + 44; cv.width = w; cv.height = 84; g.font = `600 ${f}px system-ui,Segoe UI,sans-serif`;
    g.fillStyle = tone === 1 ? 'rgba(255,226,222,.97)' : 'rgba(250,245,232,.97)'; g.strokeStyle = tone === 1 ? '#c4281c' : '#6a5a38'; g.lineWidth = 5; const r = 24; g.beginPath(); g.moveTo(r, 4); g.arcTo(w - 4, 4, w - 4, 80, r); g.arcTo(w - 4, 80, 4, 80, r); g.arcTo(4, 80, 4, 4, r); g.arcTo(4, 4, w - 4, 4, r); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = '#1c1812'; g.textBaseline = 'middle'; g.fillText(text, 22, 44);
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true, fog: false })); sp.scale.set(w / 84 * .62 * s, .62 * s, 1); sp.position.set(x, y, z); sp.renderOrder = 20; this.labels.add(sp); return sp;
  }
  part(i, name, risk0, risk15) { this.parts[i] = { name, risk0, risk15, objs: [] }; }
  M(i, o) { return rm(i, o); }
  add(mesh, i = -1, parent = this.root) { mesh.castShadow = true; mesh.receiveShadow = true; parent.add(mesh); if (i >= 0) this.parts[i].objs.push(mesh); return mesh; }
}
export const mesh = (g, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); return o; };
export const box = (w, h, d, m, x, y, z) => mesh(new THREE.BoxGeometry(w, h, d), m, x, y, z);
export const cyl = (rt, rb, h, m, x, y, z, s = 40) => mesh(new THREE.CylinderGeometry(rt, rb, h, s), m, x, y, z);
export function boltRing(r, n, size, m, h = size * 1.2) { const g = new THREE.CylinderGeometry(size, size, h, 6); const im = new THREE.InstancedMesh(g, m, n); const d = new THREE.Object3D(); for (let k = 0; k < n; k++) { const a = k / n * Math.PI * 2; d.position.set(Math.cos(a) * r, 0, Math.sin(a) * r); d.updateMatrix(); im.setMatrixAt(k, d.matrix); } im.castShadow = true; return im; }
export function tube(pts, r, m, seg = 64, rs = 14) { return new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), seg, r, rs, false), m); }
export function terrain(w, d, seg, hf, m) { const g = new THREE.PlaneGeometry(w, d, seg, seg); g.rotateX(-Math.PI / 2); const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, hf(p.getX(i), p.getZ(i))); g.computeVertexNormals(); const o = new THREE.Mesh(g, m); o.receiveShadow = true; return o; }
export function lathe(pts, m, seg = 48) { return new THREE.Mesh(new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg), m); }
export function tex(t, rx, ry) { const c = t.clone(); c.needsUpdate = true; c.repeat.set(rx, ry); return c; }
