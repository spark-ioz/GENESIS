import * as THREE from 'three';

/** Deterministic PRNG so textures are identical on every load. */
function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function canvas(w: number, h: number) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')!] as const;
}

function tex(c: HTMLCanvasElement, srgb = true, wrap = true) {
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  if (wrap) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}

function blob(g: CanvasRenderingContext2D, x: number, y: number, r: number, color: string, a: number, w: number, h: number) {
  // draw wrapped so the texture tiles seamlessly
  for (const ox of [-w, 0, w]) for (const oy of [-h, 0, h]) {
    const grd = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, r);
    grd.addColorStop(0, color.replace('A', String(a)));
    grd.addColorStop(1, color.replace('A', '0'));
    g.fillStyle = grd;
    g.fillRect(x + ox - r, y + oy - r, r * 2, r * 2);
  }
}

/** Painted steel / ductile iron with progressive rust. level 0 (new) … 3 (severe). */
export function steelTextures(level: number) {
  const W = 512;
  const r = rng(11 + level * 7);
  const [c, g] = canvas(W, W);
  const [b, bg] = canvas(W, W);
  const [rc, rg] = canvas(W, W);
  g.fillStyle = '#6a7078'; g.fillRect(0, 0, W, W);
  bg.fillStyle = '#808080'; bg.fillRect(0, 0, W, W);
  rg.fillStyle = '#888'; rg.fillRect(0, 0, W, W);
  // fine paint mottling + brushed grain
  for (let i = 0; i < 5000; i++) {
    const x = r() * W, y = r() * W, v = 52 + r() * 34;
    g.fillStyle = `rgba(${v},${v + 2},${v + 6},0.35)`;
    g.fillRect(x, y, 1 + r() * 2, 1 + r() * 8);
  }
  for (let i = 0; i < 40; i++) blob(g, r() * W, r() * W, 40 + r() * 90, 'rgba(20,22,26,A)', 0.2, W, W);
  const patches = [0, 40, 150, 380][level];
  const palette = ['rgba(122,52,16,A)', 'rgba(168,84,30,A)', 'rgba(92,40,14,A)', 'rgba(206,120,44,A)', 'rgba(52,26,12,A)'];
  for (let i = 0; i < patches; i++) {
    const rad = (level === 1 ? 4 : level === 2 ? 8 : 12) + r() * (level === 3 ? 38 : 18);
    const x = r() * W, y = r() * W;
    blob(g, x, y, rad, palette[Math.floor(r() * palette.length)], 0.55 + r() * 0.4, W, W);
    blob(bg, x, y, rad, 'rgba(255,255,255,A)', 0.5, W, W);   // rust is rougher/bumpier
    blob(rg, x, y, rad, 'rgba(255,255,255,A)', 0.9, W, W);
  }
  if (level >= 2) {  // tubercles / pitting
    for (let i = 0; i < level * 90; i++) {
      const x = r() * W, y = r() * W, rad = 1.5 + r() * 4;
      blob(g, x, y, rad, 'rgba(34,18,8,A)', 0.9, W, W);
      blob(bg, x, y, rad, 'rgba(0,0,0,A)', 0.9, W, W);
    }
  }
  for (let i = 0; i < 6000; i++) {
    const v = Math.floor(r() * 255);
    bg.fillStyle = `rgba(${v},${v},${v},0.12)`;
    bg.fillRect(r() * W, r() * W, 1, 1 + r() * 3);
  }
  return { map: tex(c), bump: tex(b, false), rough: tex(rc, false) };
}

export function soilStrataTexture() {
  const W = 1024, H = 512;
  const r = rng(5);
  const [c, g] = canvas(W, H);
  const bands: [number, string][] = [[0.0, '#3a2a1e'], [0.16, '#4a3627'], [0.36, '#5b4430'], [0.58, '#6e5a42'], [0.78, '#4d4a45'], [1, '#34322f']];
  const grd = g.createLinearGradient(0, 0, 0, H);
  bands.forEach(([p, col]) => grd.addColorStop(p, col));
  g.fillStyle = grd; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 26; i++) { // wavy strata lines
    const y0 = r() * H, amp = 3 + r() * 10, f = 0.004 + r() * 0.008, ph = r() * 6;
    g.strokeStyle = `rgba(${r() > 0.5 ? '20,16,12' : '120,96,70'},${0.1 + r() * 0.15})`;
    g.lineWidth = 1 + r() * 3; g.beginPath();
    for (let x = 0; x <= W; x += 8) { const y = y0 + Math.sin(x * f + ph) * amp; x ? g.lineTo(x, y) : g.moveTo(x, y); }
    g.stroke();
  }
  for (let i = 0; i < 9000; i++) {
    const v = 30 + r() * 90;
    g.fillStyle = `rgba(${v + 14},${v + 6},${v - 6},${0.1 + r() * 0.2})`;
    g.fillRect(r() * W, r() * H, 1 + r() * 3, 1 + r() * 2);
  }
  for (let i = 0; i < 160; i++) { // stones
    const x = r() * W, y = r() * H * 0.9 + H * 0.1, rad = 2 + r() * 8, v = 70 + r() * 70;
    g.fillStyle = `rgba(${v},${v - 6},${v - 14},0.8)`;
    g.beginPath(); g.ellipse(x, y, rad, rad * 0.7, r() * 3, 0, 6.3); g.fill();
  }
  const t = tex(c); t.wrapT = THREE.ClampToEdgeWrapping; return t;
}

export function groundTexture() {
  const W = 1024, H = 1024;
  const r = rng(21);
  const [c, g] = canvas(W, H);
  g.fillStyle = '#2b2e27'; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 70; i++) blob(g, r() * W, r() * H, 60 + r() * 140, r() > 0.5 ? 'rgba(52,60,40,A)' : 'rgba(40,34,28,A)', 0.5, W, H);
  for (let i = 0; i < 14000; i++) {
    const v = 40 + r() * 50;
    g.fillStyle = `rgba(${v},${v + 8},${v - 6},${0.15 + r() * 0.25})`;
    g.fillRect(r() * W, r() * H, 1, 1 + r() * 5);
  }
  // road along the vertical axis of the texture
  const rw = 70, rx = W * 0.663 - rw / 2;
  g.fillStyle = '#1b1c1e'; g.fillRect(rx, 0, rw, H);
  for (let i = 0; i < 9000; i++) { const v = 20 + r() * 40; g.fillStyle = `rgba(${v},${v},${v + 2},0.5)`; g.fillRect(rx + r() * rw, r() * H, 1 + r() * 2, 1 + r() * 2); }
  g.fillStyle = '#c9b38a'; for (let y = 0; y < H; y += 80) g.fillRect(rx + rw / 2 - 3, y, 6, 40);
  g.fillStyle = 'rgba(210,205,195,0.7)'; g.fillRect(rx + 8, 0, 3, H); g.fillRect(rx + rw - 11, 0, 3, H);
  if (document.documentElement.dataset.theme === 'light') { g.globalCompositeOperation = 'screen'; g.fillStyle = 'rgba(205,190,160,0.88)'; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over'; }
  const t = tex(c); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t;
}

export function concreteTexture() {
  const W = 256, r = rng(31);
  const [c, g] = canvas(W, W);
  g.fillStyle = '#6a6b6a'; g.fillRect(0, 0, W, W);
  for (let i = 0; i < 6000; i++) { const v = 80 + r() * 70; g.fillStyle = `rgba(${v},${v},${v - 4},0.35)`; g.fillRect(r() * W, r() * W, 1 + r() * 2, 1 + r() * 2); }
  for (let i = 0; i < 50; i++) blob(g, r() * W, r() * W, 10 + r() * 30, 'rgba(30,30,28,A)', 0.2, W, W);
  return tex(c);
}

export function tapeTexture() {
  const [c, g] = canvas(256, 64);
  g.fillStyle = '#ff8a1f'; g.fillRect(0, 0, 256, 64);
  g.fillStyle = '#1a1a1a';
  for (let x = -64; x < 300; x += 40) { g.beginPath(); g.moveTo(x, 64); g.lineTo(x + 20, 64); g.lineTo(x + 52, 0); g.lineTo(x + 32, 0); g.fill(); }
  return tex(c);
}

export function sandTexture() {
  const W = 256, r = rng(77);
  const [c, g] = canvas(W, W);
  g.fillStyle = '#8c7a5c'; g.fillRect(0, 0, W, W);
  for (let i = 0; i < 9000; i++) { const v = 110 + r() * 90; g.fillStyle = `rgba(${v + 10},${v},${v - 30},0.5)`; g.fillRect(r() * W, r() * W, 1 + r() * 2, 1 + r() * 2); }
  return tex(c);
}

export function noiseBump() {
  const W = 256, r = rng(9);
  const [c, g] = canvas(W, W);
  g.fillStyle = '#808080'; g.fillRect(0, 0, W, W);
  for (let i = 0; i < 6000; i++) { const v = Math.floor(r() * 255); g.fillStyle = `rgba(${v},${v},${v},0.25)`; g.fillRect(r() * W, r() * W, 1 + r() * 3, 1 + r() * 3); }
  return tex(c, false);
}

export function glowSprite(color = '255,140,40') {
  const [c, g] = canvas(64, 64);
  const grd = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grd.addColorStop(0, `rgba(${color},1)`); grd.addColorStop(0.35, `rgba(${color},0.45)`); grd.addColorStop(1, `rgba(${color},0)`);
  g.fillStyle = grd; g.fillRect(0, 0, 64, 64);
  return tex(c, true, false);
}
