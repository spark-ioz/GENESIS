// @ts-nocheck
import { THREE, T, U, Ctx, rm, plain, mesh, box, cyl, boltRing, tube, terrain, lathe, tex, fbm } from './core';
const PI = Math.PI;
const rotZ = (o) => { o.rotation.z = PI / 2; return o; };
const rotX = (o) => { o.rotation.x = PI / 2; return o; };
const gp = (c, i, g) => { g.traverse((o) => { if (o.isMesh || o.isInstancedMesh) { o.castShadow = true; o.receiveShadow = true; if (i >= 0) c.parts[i].objs.push(o); } }); c.root.add(g); };
const conc = (rx = 3, ry = 2, col = 0xbbb7ae) => plain({ color: col, map: tex(T.concrete, rx, ry), bumpMap: tex(T.concrete, rx, ry), bumpScale: 1.5, roughness: .93 });

export function tank() {
  const c = new Ctx(); c.cam = { p: [19, 12, 21], t: [0, 4.5, 0] }; c.shadow = 26; c.ground = 'none';
  [['Shell course 1 (bottom)', 20.2, 45], ['Nozzles and manway', 24.6, 44], ['Roof', 9.2, 40], ['Shell course 3', 3.4, 26]].forEach((p, i) => c.part(i, ...p));
  const R = 6, CH = 2.2; const shellCol = 0xd9dcdf;
  const sh = (i) => rm(i, { color: shellCol, roughness: .5, metalness: .35, map: tex(T.paint, 6, 1), bumpMap: tex(T.bump, 6, 1), bumpScale: 1, rustScale: 4 });
  const weld = rm(-1, { color: 0x8d9298, roughness: .45, metalness: .7 });
  // ground, bund and gravel
  c.add(cyl(19, 19, .4, plain({ map: tex(T.gravel, 10, 10), roughness: 1 }), 0, -.2, 0, 64)); c.add(box(600, .2, 600, plain({ map: tex(T.grass, 220, 220), roughness: 1 }), 0, -.5, 0));
  const bund = new THREE.Mesh(new THREE.RingGeometry(17, 18.6, 96).rotateX(-PI / 2), plain({ color: 0 })); bund.visible = false;
  const wall = new THREE.Mesh(new THREE.CylinderGeometry(18.6, 18.6, 1.6, 96, 1, true), conc(14, 1)); wall.material.side = THREE.DoubleSide; wall.position.y = .6; c.add(wall); c.add(new THREE.Mesh(new THREE.RingGeometry(17, 18.6, 96).rotateX(-PI / 2), conc(12, 1)).translateY(1.4));
  c.add(cyl(R + .6, R + .6, .5, conc(4, 1), 0, .05, 0, 64));
  // five shell courses
  const par = [0, -1, 3, -1, -1];
  for (let k = 0; k < 5; k++) {
    const pi = k === 0 ? 0 : k === 2 ? 3 : -1; const y = .3 + CH * k + CH / 2; c.add(cyl(R, R, CH, sh(pi), 0, y, 0, 96), pi);
    if (k > 0) { const t = new THREE.Mesh(new THREE.TorusGeometry(R + .02, .05, 6, 96), weld); t.rotation.x = PI / 2; t.position.y = .3 + CH * k; c.add(t); }
    for (let a = 0; a < 12; a++) { const ang = a / 12 * PI * 2 + k * .4; c.add(box(.07, CH, .07, weld, Math.cos(ang) * (R + .02), y, Math.sin(ang) * (R + .02)).rotateY(-ang)); }
  }
  const top = .3 + CH * 5;
  const wg = new THREE.Mesh(new THREE.TorusGeometry(R + .45, .13, 8, 96), rm(-1, { color: 0x6c747c, roughness: .5, metalness: .7 })); wg.rotation.x = PI / 2; wg.position.y = top - .4; c.add(wg);
  for (let a = 0; a < 24; a++) { const ang = a / 24 * PI * 2; c.add(box(.3, .1, .5, weld, Math.cos(ang) * (R + .25), top - .5, Math.sin(ang) * (R + .25)).rotateY(-ang)); }
  // cone roof with rafters, centre vent, handrail
  const roof = lathe([[R + .1, 0], [R * .75, .55], [R * .45, 1.0], [R * .15, 1.35], [.0, 1.45]], rm(2, { color: 0xc3c7cb, roughness: .55, metalness: .4, map: tex(T.paint, 8, 2), rustScale: 3, side: THREE.DoubleSide }), 96); roof.position.y = top; c.add(roof, 2);
  c.add(cyl(.5, .5, .5, rm(2, { color: 0x9aa1a8 }), 0, top + 1.6, 0, 24), 2); c.add(new THREE.Mesh(new THREE.SphereGeometry(.55, 24, 12, 0, PI * 2, 0, PI / 2), rm(2, { color: 0x9aa1a8 })).translateY(top + 1.85), 2);
  for (let a = 0; a < 6; a++) { const ang = a / 6 * PI * 2; const o = c.add(cyl(.25, .25, .5, rm(2, { color: 0x9aa1a8 }), Math.cos(ang) * R * .55, top + .85, Math.sin(ang) * R * .55, 16), 2); }
  const rail = new THREE.Mesh(new THREE.TorusGeometry(R + .85, .04, 6, 96), rm(-1, { color: 0xd8a418 })); rail.rotation.x = PI / 2; rail.position.y = top + .5; c.add(rail);
  const rail2 = rail.clone(); rail2.position.y = top - .05; c.add(rail2); c.add(new THREE.Mesh(new THREE.RingGeometry(R + .08, R + .85, 96).rotateX(-PI / 2), plain({ map: tex(T.checker, 18, 1), color: 0x8f959c, metalness: .6, roughness: .5, side: THREE.DoubleSide })).translateY(top - .45));
  for (let a = 0; a < 32; a++) { const ang = a / 32 * PI * 2; c.add(cyl(.04, .04, 1.0, rm(-1, { color: 0xd8a418 }), Math.cos(ang) * (R + .85), top, Math.sin(ang) * (R + .85), 6)); }
  // spiral staircase
  const stairM = rm(-1, { color: 0x8f959c, roughness: .5, metalness: .7 }), stepG = new THREE.BoxGeometry(.95, .06, .34); const n = 110, st = new THREE.InstancedMesh(stepG, stairM, n), d = new THREE.Object3D();
  for (let k = 0; k < n; k++) { const f = k / n, ang = -1.1 + f * PI * 2 * 1.05, rr = R + .75, y = .5 + f * (top - 1); d.position.set(Math.cos(ang) * rr, y, Math.sin(ang) * rr); d.rotation.set(0, -ang, 0); d.updateMatrix(); st.setMatrixAt(k, d.matrix); }
  st.castShadow = true; c.root.add(st);
  for (let k = 0; k < 44; k++) { const f = k / 44, ang = -1.1 + f * PI * 2 * 1.05, rr = R + 1.2, y = .5 + f * (top - 1); c.add(cyl(.03, .03, 1.0, rm(-1, { color: 0xd8a418 }), Math.cos(ang) * rr, y + .5, Math.sin(ang) * rr, 6)); }
  // nozzles and manway on course 1 (part 1)
  const g = new THREE.Group(); const fm = rm(1, { color: 0x6c747c, roughness: .5, metalness: .7, rustScale: 4 }), bolt = rm(-1, { color: 0x9aa1a8, metalness: .9, roughness: .3 });
  const nozzle = (ang, y, r, len) => { const gg = new THREE.Group(); gg.add(rotZ(cyl(r, r, len, fm, len / 2, 0, 0, 32)), rotZ(cyl(r * 1.55, r * 1.55, .16, fm, len, 0, 0, 40))); const b = boltRing(r * 1.28, 12, .045, bolt, .22); b.rotation.z = PI / 2; b.position.x = len; gg.add(b); gg.position.set(Math.cos(ang) * R, y, Math.sin(ang) * R); gg.rotation.y = -ang; g.add(gg); return gg; };
  nozzle(.9, 1.3, .38, 1.4); nozzle(1.3, 2.6, .3, 1.2); nozzle(-.5, 1.0, .28, 1.2);
  const mw = nozzle(2.3, 1.4, .62, .55); const lid = cyl(.95, .95, .14, fm, .6, 0, 0, 40); lid.rotation.z = PI / 2; mw.add(lid);
  g.add(tube([[Math.cos(.9) * (R + 1.4), 1.3, Math.sin(.9) * (R + 1.4)], [Math.cos(.9) * (R + 2.5), .8, Math.sin(.9) * (R + 2.5)], [Math.cos(.9) * (R + 5), .8, Math.sin(.9) * (R + 5)]], .38, fm, 20, 16));
  const vp = Math.cos(.9) * (R + 3.6), vz = Math.sin(.9) * (R + 3.6); g.add(box(.6, .9, .9, fm, vp, 1.2, vz).rotateY(-.9)); g.add(new THREE.Mesh(new THREE.TorusGeometry(.35, .04, 8, 24), rm(1, { color: 0xc4281c })).translateX(vp).translateY(1.9).translateZ(vz).rotateX(PI / 2));
  gp(c, 1, g);
  // pipe rack and level gauge
  for (const x of [R + 3, R + 6.5]) { c.add(box(.25, 1.6, .25, rm(-1, { color: 0x4a5560 }), Math.cos(.9) * x, .8, Math.sin(.9) * x)); }
  c.add(cyl(.03, .03, 8, plain({ color: 0xffffff }), R + .3, 5.1, 0, 8).translateZ(-.35));
  const ladder = new THREE.Group(); for (let k = 0; k < 20; k++) ladder.add(box(.5, .04, .04, rm(-1, { color: 0xd8a418 }), 0, k * .42, 0)); ladder.position.set(0, .4, -R - .1); gp(c, -1, ladder);
  return c;
}

function bladeGeo(len = 9, root = .75) {
  const secs = 22, np = 14; const pos = [], idx = []; const af = [];
  for (let k = 0; k < np; k++) { const t = k / np * PI * 2; af.push([Math.cos(t) * .5 + .5, Math.sin(t) * (1 - ((Math.cos(t) * .5 + .5) - .3) ** 2 * 0.0) * .12 * (Math.cos(t) > -0.2 ? 1 : .6) + .02 * Math.cos(t * 1)]); }
  for (let s = 0; s <= secs; s++) { const f = s / secs; const chord = (f < .08 ? root * (.55 + f / .08 * .45) : root * (1 - .62 * Math.pow((f - .08) / .92, .8))) , tw = (1 - f) * .45; const th = f < .1 ? 1.6 : 1.0; for (const [x, y] of af) { const px = (x - .3) * chord, py = y * chord * th; const rx = px * Math.cos(tw) - py * Math.sin(tw), ry = px * Math.sin(tw) + py * Math.cos(tw); pos.push(rx, 1.0 + f * len, ry); } }
  for (let s = 0; s < secs; s++) for (let k = 0; k < np; k++) { const a = s * np + k, b = s * np + (k + 1) % np, c2 = (s + 1) * np + k, d = (s + 1) * np + (k + 1) % np; idx.push(a, c2, b, b, c2, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); const uv = []; for (let s = 0; s <= secs; s++) for (let k = 0; k < np; k++) uv.push(s / secs * 3, k / np); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
export function turbine() {
  const c = new Ctx(); c.cam = { p: [52, 30, 70], t: [0, 21, 0] }; c.shadow = 42; c.ground = 'none';
  [['Blade 2', .7, 64], ['Blade 3', .6, 61], ['Yaw drive', .2, 55], ['Hub and pitch system', .2, 54]].forEach((p, i) => c.part(i, ...p));
  const grass = plain({ map: tex(T.grass, 40, 40), bumpMap: tex(T.bump, 40, 40), bumpScale: 2, roughness: 1 });
  c.root.add(terrain(260, 260, 120, (x, z) => { const d = Math.hypot(x, z); return Math.max(0, d - 20) * 0.0 + fbm(x * .012 + 3, z * .012 + 3, 6, 4) * 9 * Math.min(1, Math.max(0, (d - 14) / 40)) - 3; }, grass).translateY(-0));
  const H = 32; const tw = (i) => rm(i, { color: 0xe6e8ea, roughness: .5, metalness: .3, map: tex(T.paint, 1, 6), rustScale: 3 });
  const segs = [[0, 10.7], [10.7, 21.4], [21.4, H]]; segs.forEach(([a, b], k) => { const r0 = 2.0 - a / H * .85, r1 = 2.0 - b / H * .85; c.add(cyl(r1, r0, b - a, tw(-1), 0, (a + b) / 2, 0, 64)); if (k) { c.add(cyl(r0 + .12, r0 + .12, .3, rm(-1, { color: 0xb0b6bc, roughness: .5, metalness: .7 }), 0, a, 0, 64)); const bb = boltRing(r0 + .05, 36, .05, rm(-1, { color: 0x888e96, metalness: .9 }), .25); bb.position.y = a + .25; c.add(bb); } });
  c.add(cyl(2.4, 2.6, .5, conc(4, 1), 0, .25, 0, 48)); c.add(cyl(1.0, 1.0, 2.6, plain({ color: 0x2a2f33, roughness: .6, metalness: .6 }), 1.9, 1.3, 0, 12).rotateY(0)); c.root.children.at(-1).visible = false;
  const door = box(.1, 1.8, .9, rm(-1, { color: 0x4a5560 }), 1.95, 1.2, 0); c.add(door);
  // yaw system (part 2)
  const y = new THREE.Group(); y.position.y = H; const ym = rm(2, { color: 0x2b3138, roughness: .5, metalness: .7 }); y.add(cyl(1.5, 1.5, .5, ym, 0, .25, 0, 64)); const bb = boltRing(1.35, 40, .05, rm(-1, { color: 0x9aa1a8, metalness: .9 }), .3); bb.position.y = .5; y.add(bb);
  for (let k = 0; k < 6; k++) { const a = k / 6 * PI * 2; y.add(cyl(.2, .2, .7, rm(2, { color: 0x20589a, roughness: .45 }), Math.cos(a) * 1.25, .85, Math.sin(a) * 1.25, 20)); y.add(cyl(.12, .12, .3, ym, Math.cos(a) * 1.25, .35, Math.sin(a) * 1.25, 12)); }
  gp(c, 2, y);
  // nacelle
  const nac = new THREE.Group(); nac.position.set(0, H + 1.5, 0);
  const nm = rm(-1, { color: 0xe9ebed, roughness: .42, metalness: .25, map: tex(T.paint, 2, 1) }); const body = new THREE.Mesh(new THREE.CapsuleGeometry(1.45, 4.4, 14, 32), nm); body.rotation.z = PI / 2; body.scale.set(1, 1, .9); body.position.set(1.6, .2, 0); nac.add(body);
  nac.add(box(2.6, .3, 1.6, rm(-1, { color: 0x3a4148 }), 2.6, 1.55, 0)); const anem = cyl(.03, .03, 1.2, rm(-1, { color: 0x888e96 }), 3.2, 2.2, .4, 8); nac.add(anem); nac.add(cyl(.2, .2, .04, plain({ color: 0x222 }), 3.2, 2.85, .4, 12));
  gp(c, -1, nac);
  // rotor
  const rotor = new THREE.Group(); rotor.position.set(-2.55, H + 1.7, 0);
  const hubm = (i) => rm(i, { color: 0xf0f1f2, roughness: .4, metalness: .3, map: tex(T.paint, 2, 2), rustScale: 3 });
  const hub = new THREE.Group(); hub.add(new THREE.Mesh(new THREE.SphereGeometry(1.35, 40, 28), hubm(3)).scale.set(1.1, 1, 1) && new THREE.Mesh(new THREE.SphereGeometry(1.35, 40, 28), hubm(3)));
  const nose = new THREE.Mesh(new THREE.SphereGeometry(1.2, 36, 24, 0, PI * 2, 0, PI / 2), hubm(3)); nose.rotation.z = PI / 2; nose.position.x = -.9; nose.scale.set(1.3, 1, 1); hub.add(nose); gp(c, 3, hub); rotor.add(hub);
  const bg = bladeGeo(); const bm = (i) => rm(i, { color: 0xeceeef, roughness: .38, metalness: .1, map: tex(T.paint, 1, 1), dirt: true, rustScale: 2.5 });
  const pitch = new THREE.Group();
  for (let k = 0; k < 3; k++) { const pi = k === 0 ? -1 : k === 1 ? 0 : 1; const bl = new THREE.Group(); const mm = new THREE.Mesh(bg, bm(pi)); mm.castShadow = true; mm.receiveShadow = true; bl.add(mm); if (pi >= 0) c.parts[pi].objs.push(mm);
    const root = cyl(.62, .62, 1.2, hubm(3), 0, .9, 0, 32); root.castShadow = true; bl.add(root); c.parts[3].objs.push(root); const rb = boltRing(.5, 18, .04, rm(-1, { color: 0x9aa1a8, metalness: .9 }), .2); rb.position.y = 1.5; bl.add(rb);
    bl.rotation.x = k * PI * 2 / 3; rotor.add(bl); }
  rotor.rotation.order = 'XYZ'; c.root.add(rotor); c.anim.push((t, dt) => { rotor.rotation.x += dt * .35; });
  return c;
}

export function dam() {
  const c = new Ctx(); c.cam = { p: [50, 40, 100], t: [0, 10, 0] }; c.shadow = 70; c.ground = 'none'; c.water = { y: 19.5, size: 360, only: 'up' };
  [['Toe and stilling basin', 8.2, 30], ['Spillway', 6.8, 25], ['Right monolith', 5.6, 21], ['Left monolith', 5.0, 20]].forEach((p, i) => c.part(i, ...p));
  const cm = (i) => (i >= 0 ? rm(i, { color: 0xb9b5ab, map: tex(T.concrete, 2, 2), bumpMap: tex(T.concrete, 2, 2), bumpScale: 2, roughness: .94, metalness: 0, rustScale: 2.2, dirt: true }) : conc(2, 2, 0xb9b5ab));
  const rockM = plain({ color: 0xd2c8b8, map: tex(T.rock, 10, 6), bumpMap: tex(T.rock, 10, 6), bumpScale: 5, roughness: 1 }), valleyH = (x, z) => { const w = Math.abs(x); const slope = Math.max(0, w - 24) * .3; const ridge = fbm(x * .03 + 5, z * .03 + 5, 8, 5) * 8; return slope + ridge * Math.min(1, w / 60) - 2 + (z < -10 ? (z + 10) * -.0 : 0); };
  const t = terrain(240, 300, 140, (x, z) => { let h = valleyH(x, z) ; return h; }, rockM); c.root.add(t);
  const prof = new THREE.Shape(); prof.moveTo(-8, 0); prof.lineTo(8, 0); prof.lineTo(1.5, 22); prof.lineTo(-1.5, 22); prof.closePath();
  // monoliths (6 blocks of 10 m) with joints; part 3 = left end, part 2 = right end; spillway in the middle two
  const N = 8, W = 9.6; for (let k = 0; k < N; k++) {
    const x = (k - (N - 1) / 2) * 10; const sp = k === 3 || k === 4; const pi = k === 0 ? 3 : k === N - 1 ? 2 : sp ? 1 : -1;
    const g = new THREE.ExtrudeGeometry(prof, { depth: W, bevelEnabled: false }); g.translate(0, 0, -W / 2); g.rotateY(-PI / 2);
    const m = new THREE.Mesh(g, cm(pi)); m.position.set(x, 0, 0); c.add(m, pi);
    // crest road and parapet
    if (!sp) { c.add(box(W, .3, 4.0, plain({ map: tex(T.road, 1, 2), roughness: .95 }), x, 22.15, -.0), pi); c.add(box(W, .9, .3, cm(pi), x, 22.7, 1.8), pi); c.add(box(W, .9, .3, cm(pi), x, 22.7, -1.8), pi); }
    else { // ogee crest, piers, radial gates
      c.add(box(W, 2.0, 4.2, cm(1), x, 21, 0), 1); for (const s of [-1, 1]) c.add(box(1.2, 6, 4.2, cm(1), x + s * W / 2 - s * .6, 25, 0), 1);
      const arc = new THREE.Mesh(new THREE.CylinderGeometry(6.5, 6.5, W - 2.4, 28, 1, true, PI * .72, PI * .5), rm(1, { color: 0x5a6a52, roughness: .5, metalness: .6, side: THREE.DoubleSide, rustScale: 3 })); arc.rotation.z = PI / 2; arc.position.set(x, 24.6, -.2); c.add(arc, 1);
      for (const s of [-1, 1]) c.add(tube([[x + s * 3.9, 20.5, 1.8], [x + s * 3.9, 24.6, 4.8]], .12, rm(1, { color: 0x3a4148 }), 6, 8), 1);
      c.add(box(W - 1.8, .7, 1.2, rm(1, { color: 0x3a4148 }), x, 28.6, 1.2), 1);
    }
    // vertical joint grooves
    c.add(box(.08, 22, .02, plain({ color: 0x2a2a28 }), x + W / 2 + .1, 11, 0));
  }
  // downstream stilling basin and training walls (part 0)
  c.add(box(84, 1.2, 24, cm(0), 0, .6 + .1, 14), 0); for (let i = -4; i <= 4; i++) c.add(box(1.4, 1.6, 1.4, cm(0), i * 7.5, 1.6, 20), 0);
  c.add(box(84, .5, 1.5, cm(0), 0, 1.5, 27), 0); for (const s of [-1, 1]) c.add(box(1.4, 6, 24, cm(0), s * 42.8, 3, 14), 0);
  // reservoir
  c.add(box(300, .2, 160, plain({ color: 0 }), 0, -3, 0)).visible = false;
  // access road and lamp posts
  for (let k = 0; k < 8; k++) c.add(cyl(.08, .08, 3.6, rm(-1, { color: 0x555a60 }), (k - 3.5) * 10, 24, 1.9, 8));
  // intake tower
  c.add(box(4, 12, 4, cm(-1), -30, 24, -6)); c.add(box(5, .6, 5, cm(-1), -30, 30.2, -6)); c.add(box(2, 6, 2, cm(-1), -30, 28, -6)); const br = box(1.2, .3, 12, rm(-1, { color: 0x6b7078 }), -30, 30, 0); c.add(br);
  return c;
}

export function vessel() {
  const c = new Ctx(); c.cam = { p: [14, 8, 15], t: [0, 6.2, 0] }; c.shadow = 20; c.ground = 'none'; c.indoor = false;
  [['Manway', 16.7, 69], ['Inlet nozzle N1', 16.1, 60], ['Outlet nozzle N2', 16.1, 60], ['Shell course 2', 14.8, 38]].forEach((p, i) => c.part(i, ...p));
  const R = 1.9, CH = 3.0; const vm = (i, col = 0x9aa4ad) => rm(i, { color: col, roughness: .38, metalness: .75, rustScale: 3 });
  c.add(box(24, .6, 24, conc(8, 8, 0xa8a49a), 0, -.3, 0)); c.add(box(600, .2, 600, plain({ map: tex(T.gravel, 260, 260), roughness: 1 }), 0, -.65, 0)); c.add(box(7, .8, 7, conc(2, 2), 0, .4, 0)); c.add(box(2, 0.0001, 2, plain({}), 0, 0, 0)).visible = false;
  // skirt, shell (3 courses), heads
  c.add(cyl(R * .92, R * .92, 2.0, vm(-1, 0x5a626a), 0, 1.8, 0, 64)); c.add(cyl(R * 1.25, R * 1.25, .2, vm(-1, 0x3a4148), 0, .9, 0, 64)); c.add(boltRing(R * 1.1, 24, .06, vm(-1, 0xb0b6bc), .3).translateY(1.05));
  const y0 = 2.8; for (let k = 0; k < 3; k++) { const pi = k === 1 ? 3 : -1; const yy = y0 + CH * k + CH / 2; c.add(cyl(R, R, CH, vm(pi), 0, yy, 0, 80), pi); if (k) { const tr = new THREE.Mesh(new THREE.TorusGeometry(R + .01, .05, 6, 80), vm(-1, 0x6c747c)); tr.rotation.x = PI / 2; tr.position.y = y0 + CH * k; c.add(tr); } }
  const top = y0 + CH * 3; const head = (up) => { const pts = []; for (let k = 0; k <= 16; k++) { const a = k / 16 * PI / 2; pts.push([Math.cos(a) * R, Math.sin(a) * R * .5]); } return lathe(pts, vm(-1), 64); };
  const hd = head(); hd.position.y = top; c.add(hd); const hb = head(); hb.rotation.x = PI; hb.position.y = y0; c.add(hb);
  // insulation band with metal cladding on top course
  c.add(cyl(R + .18, R + .18, CH * .98, rm(-1, { color: 0xc8cdd2, roughness: .35, metalness: .9, map: tex(T.paint, 8, 1) }), 0, y0 + CH * 2.5, 0, 80)); for (let k = 0; k < 8; k++) { const t = new THREE.Mesh(new THREE.TorusGeometry(R + .19, .03, 6, 80), rm(-1, { color: 0x8d949b, metalness: .9, roughness: .4 })); t.rotation.x = PI / 2; t.position.y = y0 + CH * 2 + k * .37 + .15; c.add(t); }
  // nozzle builder
  const bolt = rm(-1, { color: 0xb0b6bc, metalness: .9, roughness: .3 });
  const nozz = (pi, ang, y, r, len, col = 0x9aa4ad) => { const g = new THREE.Group(); g.add(rotZ(cyl(r, r, len, vm(pi, col), len / 2, 0, 0, 32)), rotZ(cyl(r * 1.6, r * 1.6, .16, vm(pi, col), len, 0, 0, 40)), rotZ(cyl(r * 1.3, r * 1.3, .2, vm(pi, col), .1, 0, 0, 32))); const b = boltRing(r * 1.3, 12, .045, bolt, .24); b.rotation.z = PI / 2; b.position.x = len + .02; g.add(b); g.position.set(Math.cos(ang) * R, y, Math.sin(ang) * R); g.rotation.y = -ang; return g; };
  const n1 = nozz(1, .6, y0 + CH * 2.5, .34, 1.4); const n2 = nozz(2, 2.5, y0 + CH * .45, .34, 1.4); gp(c, 1, n1); gp(c, 2, n2);
  const mwG = nozz(0, -1.3, y0 + CH * 1.4, .6, .55); const lid = cyl(.95, .95, .16, vm(0), .62, 0, 0, 40); lid.rotation.z = PI / 2; mwG.add(lid); const davit = tube([[.7, 0, 0], [.7, .9, 0], [.7, 1.2, .5], [.3, 1.2, 1.0]], .05, vm(0, 0x4a525a), 12, 8); mwG.add(davit); gp(c, 0, mwG);
  // piping from nozzles
  const pm = rm(-1, { color: 0x8b929a, roughness: .4, metalness: .8 });
  c.add(tube([[Math.cos(.6) * (R + 1.45), y0 + CH * 2.5, Math.sin(.6) * (R + 1.45)], [Math.cos(.6) * (R + 2.4), y0 + CH * 2.5, Math.sin(.6) * (R + 2.4)], [Math.cos(.6) * (R + 3.0), y0 + CH * 2.5 - 1.2, Math.sin(.6) * (R + 3.0)], [Math.cos(.6) * (R + 3.0), .6, Math.sin(.6) * (R + 3.0)]], .34, pm, 24, 16));
  c.add(tube([[Math.cos(2.5) * (R + 1.45), y0 + CH * .45, Math.sin(2.5) * (R + 1.45)], [Math.cos(2.5) * (R + 2.4), y0 + CH * .45, Math.sin(2.5) * (R + 2.4)], [Math.cos(2.5) * (R + 3.0), y0 + CH * .45 - .8, Math.sin(2.5) * (R + 3.0)], [Math.cos(2.5) * (R + 3.0), .6, Math.sin(2.5) * (R + 3.0)]], .34, pm, 24, 16));
  // top relief valve + pipe, platform, ladder with cage
  c.add(cyl(.22, .22, 1.0, vm(-1, 0xc4281c), 0, top + 1.3, 0, 24)); c.add(cyl(.34, .34, .12, vm(-1, 0x4a525a), 0, top + .78, 0, 24)); c.add(tube([[0, top + 1.8, 0], [0, top + 2.4, 0], [.9, top + 2.7, 0], [1.6, top + 2.7, 0]], .15, pm, 20, 10));
  const plat = new THREE.Mesh(new THREE.RingGeometry(R + .02, R + 1.0, 64, 1, 0, PI * 1.3).rotateX(-PI / 2), plain({ map: tex(T.checker, 4, 1), color: 0x8f959c, metalness: .6, side: THREE.DoubleSide })); plat.position.y = y0 + CH * 2; plat.rotation.y = 1.3; c.add(plat);
  for (let k = 0; k < 14; k++) { const a = 1.3 - 0 + k / 13 * PI * 1.3; c.add(cyl(.035, .035, 1.0, rm(-1, { color: 0xd8a418 }), Math.cos(-a) * (R + 1.0), y0 + CH * 2 + .5, Math.sin(-a) * (R + 1.0), 6)); }
  const lad = new THREE.Group(); const lm = rm(-1, { color: 0x8f959c, metalness: .7, roughness: .5 }); for (let k = 0; k < 34; k++) lad.add(cyl(.03, .03, .55, lm, 0, k * .3, 0, 6).rotateZ(PI / 2)); for (const s of [-.27, .27]) lad.add(cyl(.035, .035, 10.2, lm, s, 5.1, 0, 6)); for (let k = 0; k < 8; k++) { const t = new THREE.Mesh(new THREE.TorusGeometry(.5, .02, 6, 24, PI * 1.5), lm); t.position.set(0, 3 + k * 1.0, .0); t.rotation.set(0, 0, PI * .75 + PI); t.rotation.x = PI / 2; t.position.z = 0; lad.add(t); }
  lad.position.set(R * Math.cos(-2.2), 1.0, R * Math.sin(-2.2) + .0); lad.position.x += Math.cos(-2.2) * .4; lad.position.z += Math.sin(-2.2) * .4; lad.rotation.y = 2.2 + PI / 2 * 0; lad.rotation.y = 2.2 + PI; gp(c, -1, lad);
  // pipe rack, steam trace and instrument
  for (const k of [-1, 1]) c.add(box(.25, 3.6, .25, rm(-1, { color: 0x3a4148 }), Math.cos(.6) * (R + 3.4) + k * .0 + 0, 1.8, Math.sin(.6) * (R + 3.4) + k * 1.0));
  c.add(cyl(.22, .22, 1.4, rm(-1, { color: 0x2f6bb0 }), -4, .7, 3, 20)); c.add(rm(-1, {}) && box(1.2, 1.5, .6, rm(-1, { color: 0x6b7078 }), -4.4, .75, -3));
  return c;
}
