// @ts-nocheck
import { THREE, T, U, Ctx, rm, plain, mesh, box, cyl, boltRing, tube, terrain, lathe, tex, fbm } from './core';
const PI = Math.PI;
const rotZ = (o) => { o.rotation.z = PI / 2; return o; };
const rotX = (o) => { o.rotation.x = PI / 2; return o; };
const conc = (rx = 3, ry = 2, col = 0xbbb7ae) => plain({ color: col, map: tex(T.concrete, rx, ry), bumpMap: tex(T.concrete, rx, ry), bumpScale: 1.5, roughness: .93 });

export function pipeline() {
  const c = new Ctx(); c.cam = { p: [24, 27, 33], t: [0, -1.8, 0] }; c.shadow = 70; c.ground = 'none';
  [['Branch E-2', 1.1, 100], ['Branch C-2', .2, 27], ['Branch A-2', .3, 23], ['Branch F-2', .1, 15]].forEach((p, i) => c.part(i, ...p));
  const H = 2.1, PY = -1.7, X = [-21, -7, 7, 21], Z = [-12, 0, 12];
  const soil = plain({ map: tex(T.soil, 6, 1), bumpMap: tex(T.bump, 6, 1), bumpScale: 2 }), grass = plain({ map: tex(T.grass, 8, 8), bumpMap: tex(T.bump, 8, 8), bumpScale: 1.5, roughness: .95 });
  const sand = plain({ color: 0xd9c08a, map: tex(T.gravel, 20, 4), roughness: 1 });
  const bl = (col, o = {}) => rm(-1, { color: col, roughness: .38, metalness: .55, map: T.paint, ...o }), grey = rm(-1, { color: 0x6b7480, roughness: .45, metalness: .7 }), dark = rm(-1, { color: 0x2a2f33, roughness: .5 }), boltM = rm(-1, { color: 0x9aa1a8, roughness: .3, metalness: .9 }), redM = rm(-1, { color: 0xc4281c, roughness: .45 });
  const gp = (i, g) => { g.traverse((o) => { if (o.isMesh || o.isInstancedMesh) { o.castShadow = true; o.receiveShadow = true; if (i >= 0) c.parts[i].objs.push(o); } }); c.root.add(g); };
  const block = (x0, x1, z0, z1, depth = 3) => { const w = x1 - x0, d = z1 - z0; const g = new THREE.Group(); const b = box(w, depth, d, soil, (x0 + x1) / 2, -depth / 2, (z0 + z1) / 2); const t = box(w, .14, d, grass, (x0 + x1) / 2, .03, (z0 + z1) / 2); b.material = soil; g.add(b, t); gp(-1, g); };
  // ground blocks: the 6 city blocks inside the grid, plus the surrounding land
  for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) block(X[i] + H, X[i + 1] - H, Z[j] + H, Z[j + 1] - H);
  block(-90, X[0] - H - 1.4, H, 90); block(-90, X[0] - H - 1.4, -90, -H); block(X[3] + H + 1.4, 90, H, 90); block(X[3] + H + 1.4, 90, -90, -H);
  block(X[0] - H - 1.4, X[3] + H + 1.4, Z[2] + H, 90); block(X[0] - H - 1.4, X[3] + H + 1.4, -90, Z[0] - H);
  // trench ends that connect the grid to the inlet and outlet slots
  c.add(box(200, .5, 130, sand, 0, -2.78, 0)); c.add(box(220, .4, 220, plain({ color: 0x2a1c12, map: tex(T.soil, 8, 8) }), 0, -3.3, 0));
  // pipes
  const trunkR = .62, linkR = .46;
  const collar = (x, z, axis, R) => { const f = cyl(R * 1.38, R * 1.38, .14, grey, x, PY, z, 40); if (axis === 'x') f.rotation.z = PI / 2; else f.rotation.x = PI / 2; const b = boltRing(R * 1.2, 12, .04, boltM, .2); b.position.set(x, PY, z); if (axis === 'x') b.rotation.z = PI / 2; else b.rotation.x = PI / 2; const g = new THREE.Group(); g.add(f, b); return g; };
  const run = (axis, fixed, a, b, R, col, i = -1, mat = null) => {
    const s = Math.sign(b - a), L = Math.abs(b - a), n = Math.max(1, Math.round(L / 7)), d = L / n; const m = mat || bl(col);
    for (let k = 0; k < n; k++) { const p0 = a + s * k * d, p1 = p0 + s * d, mid = (p0 + p1) / 2; const len = d - .1; const p = cyl(R, R, len, m, 0, PY, 0, 44); if (axis === 'x') { p.rotation.z = PI / 2; p.position.set(mid, PY, fixed); } else { p.rotation.x = PI / 2; p.position.set(fixed, PY, mid); } gp(i, p); }
    const js = []; for (let k = 1; k < n; k++) js.push(a + s * k * d); js.push(a + s * R * 1.9, b - s * R * 1.9);
    js.forEach((q) => gp(-1, collar(axis === 'x' ? q : fixed, axis === 'x' ? fixed : q, axis, R)));
  };
  // trunk main and the two ring mains; links between them (the cycles)
  run('x', 0, -60, 60, trunkR, 0x2a6f9e); // note: split per node below for collars
  [-12, 12].forEach((z) => run('x', z, X[0], X[3], linkR, 0x2a6f9e));
  const links = []; X.forEach((x, xi) => [[Z[0], Z[1]], [Z[1], Z[2]]].forEach(([a, b], zi) => links.push({ x, a, b, key: `${xi}${zi}` })));
  const partLink = { '1-1': 0, '2-1': 1, '1-0': 2, '3-1': 3 };
  links.forEach((l) => { const xi = X.indexOf(l.x), zi = l.a === Z[0] ? 0 : 1; const pi = partLink[`${xi}-${zi}`]; const mat = pi !== undefined ? rm(pi, { color: 0x2a6f9e, roughness: .45, metalness: .5, map: T.paint, rustScale: 3 }) : null; run('z', l.x, l.a + (l.a === 0 ? trunkR * 0.0 : 0), l.b, linkR, 0x2a6f9e, pi ?? -1, mat); });
  // junction bodies
  X.forEach((x) => Z.forEach((z) => { const R = z === 0 ? trunkR : linkR; const s = new THREE.Mesh(new THREE.SphereGeometry(R * 1.12, 28, 20), bl(0x2a6f9e)); s.position.set(x, PY, z); gp(-1, s); }));
  // gate valve in a trench
  const valve = (x, z, axis, R, i = -1, col = 0x1f5a8a) => { const m = (cc) => (i >= 0 ? rm(i, { color: cc, roughness: .5, rustScale: 4 }) : bl(cc)); const g = new THREE.Group(); g.add(box(R * 1.7, R * 1.5, R * 1.7, m(col), x, PY + R * 1.0, z), cyl(R * .75, R * .75, .35, m(col), x, PY + R * 1.9, z, 28), cyl(.05, .05, 1.15, boltM, x, PY + R * 2.4, z, 10)); const hw = new THREE.Mesh(new THREE.TorusGeometry(.42, .05, 10, 32), m(0xc4281c)); hw.rotation.x = PI / 2; hw.position.set(x, PY + R * 2.4 + .55, z); g.add(hw); for (let k = 0; k < 4; k++) { const sp = cyl(.03, .03, .84, m(0xc4281c), x, hw.position.y, z, 6); sp.rotation.z = PI / 2; sp.rotation.y = k * PI / 4; g.add(sp); } for (const sgn of [-1, 1]) g.add(axis === 'x' ? cyl(R * 1.5, R * 1.5, .16, grey, x + sgn * R * 1.0, PY, z, 36).rotateZ(PI / 2) : cyl(R * 1.5, R * 1.5, .16, grey, x, PY, z + sgn * R * 1.0, 36).rotateX(PI / 2)); gp(i, g); };
  valve(-14, 0, 'x', trunkR); valve(14, 0, 'x', trunkR); valve(-35, 0, 'x', trunkR); valve(35, 0, 'x', trunkR);
  [-1, 1].forEach((sg) => { valve(-14, 12 * sg, 'x', linkR); valve(14, 12 * sg, 'x', linkR); });
  valve(X[1], 6, 'z', linkR, 0, 0xb3211a); valve(X[2], 6, 'z', linkR, 1); valve(X[1], -6, 'z', linkR, 2); valve(X[3], 6, 'z', linkR, 3);
  valve(X[0], 6, 'z', linkR); valve(X[0], -6, 'z', linkR); valve(X[2], -6, 'z', linkR); valve(X[3], -6, 'z', linkR);
  // surface fittings: hydrant, air valve, flushing outlet, meter box. Each rises from a lateral into the neighbouring block.
  const lateral = (xp, zp, xs, zs, mfn) => { const g = new THREE.Group(); const dx = xs - xp, dz = zs - zp; const len = Math.hypot(dx, dz); const h = cyl(.3, .3, len, mfn(0x2a6f9e), (xp + xs) / 2, PY, (zp + zs) / 2, 24); h.rotation.set(dz !== 0 ? PI / 2 : 0, 0, dx !== 0 ? PI / 2 : 0); g.add(h); const el = new THREE.Mesh(new THREE.SphereGeometry(.31, 18, 14), mfn(0x2a6f9e)); el.position.set(xs, PY, zs); g.add(el); g.add(cyl(.3, .3, -PY + .1, mfn(0x2a6f9e), xs, PY / 2 + .05, zs, 24)); return g; };
  const hydrant = (x, z, i, col = 0xb3211a) => { const m = (cc) => (i >= 0 ? rm(i, { color: cc, roughness: .5, rustScale: 4 }) : bl(cc, { roughness: .5 })); const g = new THREE.Group(); g.position.set(x, 0, z); g.add(cyl(.5, .5, .14, m(0x2a2f33), 0, .1, 0, 28), cyl(.27, .3, 1.5, m(col), 0, .85, 0, 28), cyl(.3, .3, .12, m(col), 0, 1.6, 0, 28), lathe([[0, 0], [.3, 0], [.31, .1], [.22, .3], [0, .34]], m(col)).translateY(1.65), cyl(.12, .12, .9, m(col), 0, 1.15, 0, 20).rotateZ(PI / 2), cyl(.15, .15, .16, m(0x888888), .5, 1.15, 0, 20).rotateZ(PI / 2), cyl(.15, .15, .16, m(0x888888), -.5, 1.15, 0, 20).rotateZ(PI / 2), cyl(.2, .2, .2, m(0x888888), 0, 1.15, .5, 20).rotateX(PI / 2), cyl(.09, .09, .15, m(0x888888), 0, 2.15, 0)); return g; };
  const airvalve = (x, z, i) => { const m = (cc) => rm(i, { color: cc, roughness: .5, rustScale: 4 }); const g = new THREE.Group(); g.position.set(x, 0, z); g.add(cyl(.34, .34, .8, m(0x2f6b3a), 0, .5, 0), new THREE.Mesh(new THREE.SphereGeometry(.52, 28, 18, 0, PI * 2, 0, PI / 2), m(0x2f6b3a)).translateY(.9), cyl(.12, .12, .5, m(0x888e96), 0, 1.65, 0, 14), new THREE.Mesh(new THREE.SphereGeometry(.15, 14, 10), m(0x555a60)).translateY(1.95), cyl(.55, .55, .14, m(0x2a2f33), 0, .1, 0, 28)); return g; };
  const flush = (x, z, i) => { const m = (cc) => rm(i, { color: cc, roughness: .5, rustScale: 4 }); const g = new THREE.Group(); g.position.set(x, 0, z); g.add(cyl(.3, .3, 1.5, m(0x2a6f9e), 0, .8, 0), new THREE.Mesh(new THREE.TorusGeometry(.5, .3, 16, 24, PI / 2), m(0x2a6f9e)).translateX(.5).translateY(1.55).rotateZ(PI / 2), cyl(.3, .3, 1.2, m(0x2a6f9e), 1.1, 2.05, 0).rotateZ(PI / 2), cyl(.52, .52, .16, m(0x2a2f33), 1.78, 2.05, 0).rotateZ(PI / 2), cyl(.5, .5, .14, m(0x2a2f33), 0, .1, 0, 28)); return g; };
  const meter = (x, z, i) => { const m = (cc) => rm(i, { color: cc, roughness: .55, rustScale: 4, metalness: .4 }); const g = new THREE.Group(); g.position.set(x, 0, z); g.add(box(1.7, .5, 1.7, conc(1, 1, 0xb9b5ab), 0, .22, 0), box(1.2, .12, 1.2, m(0x23262a), 0, .52, 0), cyl(.25, .25, .1, m(0xb8bec6), 0, .62, 0, 24), cyl(.08, .08, 1.0, m(0x1f5a8a), .4, 1.0, .0, 12), cyl(.2, .2, .08, plain({ color: 0xf2f2f2 }), .4, 1.55, 0, 24).rotateX(PI / 2)); return g; };
  const latFor = (i, x, z, side, fn) => { const m = (cc) => (i >= 0 ? rm(i, { color: cc, roughness: .5, rustScale: 4 }) : bl(cc)); const xs = x + side * 3.5; gp(i, lateral(x, z, xs, z, m)); gp(i, fn(xs, z, i)); };
  latFor(0, X[1], 6, 1, hydrant); latFor(1, X[2], 6, -1, airvalve); latFor(2, X[1], -6, -1, flush); latFor(3, X[3], 6, -1, meter);
  [[-14, 0, 1, 1], [14, 0, -1, -1], [X[0], -6, 1, 1], [X[2], -6, 1, 1]].forEach(([x, z, sd, zz], k) => { const zp = z === 0 ? zz * 4.6 : z; if (z === 0) { const g = new THREE.Group(); const m = (cc) => bl(cc, { roughness: .5 }); const xs = x; const zs = zz * 4.6; const h = cyl(.3, .3, 4.6, m(0x2a6f9e), x, PY, zz * 2.3, 24); h.rotation.x = PI / 2; g.add(h); const el = new THREE.Mesh(new THREE.SphereGeometry(.31, 18, 14), m(0x2a6f9e)); el.position.set(x, PY, zs); g.add(el); g.add(cyl(.3, .3, -PY + .1, m(0x2a6f9e), x, PY / 2 + .05, zs, 24)); gp(-1, g); gp(-1, hydrant(x, zs, -1, k % 2 ? 0xd8a418 : 0xb3211a)); } else { const xs = x + sd * 3.5; gp(-1, lateral(x, z, xs, z, (cc) => bl(cc))); gp(-1, hydrant(xs, z, -1)); } });
  // pump house on the inlet side and a storage tank on the outlet side
  { const ph = new THREE.Group(); ph.add(box(9, 4.4, 6, conc(3, 2, 0xcfc9bd), -42, 2.2, -8), box(9.6, .5, 6.6, rm(-1, { color: 0x6b4a2a, roughness: .7, metalness: .2 }), -42, 4.65, -8), box(1.6, 2.6, .12, rm(-1, { color: 0x2b6e8e, roughness: .5, metalness: .4 }), -42, 1.3, -4.95)); for (let k = 0; k < 4; k++) ph.add(box(.9, 1.2, .1, dark, -45 + k * 2, 3.1, -4.95)); ph.add(cyl(.35, .35, 3, grey, -39.5, 5.9, -9, 16)); gp(-1, ph);
    const lat = new THREE.Group(); const t = cyl(.5, .5, 7.4, bl(0x2a6f9e), -42, PY, -4.0, 30); t.rotation.x = PI / 2; lat.add(t); gp(-1, lat); }
  { const tk = new THREE.Group(); const sm = rm(-1, { color: 0xd8dde1, roughness: .5, metalness: .4, map: T.paint }); tk.add(cyl(3.6, 3.6, 7, sm, 48, 3.5, -9, 56), new THREE.Mesh(new THREE.ConeGeometry(3.7, 1.0, 56), sm).translateX(48).translateY(7.5).translateZ(-9), cyl(3.9, 3.9, .4, conc(3, 1), 48, .2, -9, 56)); for (let k = 0; k < 18; k++) tk.add(box(.5, .04, .04, rm(-1, { color: 0xd8a418 }), 51.6, .6 + k * .38, -9)); const pp = cyl(.5, .5, 6.6, bl(0x2a6f9e), 48, PY, -5.4, 28); pp.rotation.x = PI / 2; tk.add(pp); tk.add(cyl(.5, .5, 4.4, bl(0x2a6f9e), 48, PY / 2 + 0.4, -9, 28)); gp(-1, tk); }
  // road, trees, cones, tape
  const roadM = plain({ map: tex(T.road, 1, 1), roughness: .95 }); roadM.map.repeat.set(24, 1);
  c.add(box(200, .06, 8, roadM, 0, .1, 27)); c.add(box(200, .22, .35, conc(40, 1), 0, .15, 22.8)); c.add(box(200, .22, .35, conc(40, 1), 0, .15, 31.2));
  for (let x = -60; x <= 60; x += 6) c.add(box(2.6, .01, .2, plain({ color: 0xf2f2f2 }), x, .13, 27));
  const bark = plain({ color: 0x4a3626, map: tex(T.rock, 1, 3), roughness: 1 });
  const tree = (x, z, s) => { const g = new THREE.Group(); g.add(cyl(.18 * s, .28 * s, 3 * s, bark, 0, 1.5 * s, 0, 8)); for (let k = 0; k < 4; k++) { const f = new THREE.Mesh(new THREE.IcosahedronGeometry((1.7 - k * .22) * s, 2), plain({ color: new THREE.Color().setHSL(.27 + k * .008, .5, .22 + k * .035), roughness: .95 })); f.position.set((Math.sin(k * 2) * .5) * s, (3.4 + k * .9) * s, Math.cos(k * 2) * .5 * s); g.add(f); } g.position.set(x, 0, z); gp(-1, g); };
  [[-30, -22, 1.4], [-18, -26, 1.7], [-4, -24, 1.3], [10, -28, 1.8], [24, -23, 1.4], [36, -26, 1.6], [-50, -20, 1.5], [60, -22, 1.3], [-56, 14, 1.5], [58, 12, 1.4], [-34, 36, 1.5], [0, 38, 1.7], [30, 36, 1.4]].forEach(([x, z, s]) => tree(x, z, s));
  const cone = (x, z) => { const g = new THREE.Group(); g.add(cyl(.12, .3, .7, plain({ color: 0xff6a10, roughness: .6 }), 0, .35, 0, 20), cyl(.17, .17, .05, plain({ color: 0xffffff }), 0, .5, 0, 20), box(.6, .04, .6, plain({ color: 0x222222 }), 0, .02, 0)); g.position.set(x, 0, z); gp(-1, g); };
  [[-23.5, -13.5], [-23.5, 13.5], [23.5, -13.5], [23.5, 13.5], [-3, 14.8], [3, -14.8], [-24, 2.2], [24, -2.2]].forEach(([x, z]) => cone(x, z));
  c.add(box(120, .02, .05, plain({ color: 0xffd400 }), 0, .9, 14.5)); c.add(box(120, .02, .05, plain({ color: 0xffd400 }), 0, .9, -14.5));

  // engineering details: thrust blocks, dismantling joints, CP test posts, flow arrows, tags
  [[-1, -1], [-1, 1], [1, -1], [1, 1]].forEach(([sx, sz]) => c.add(box(1.9, 1.5, 1.9, conc(1, 1, 0xb3afa5), X[sx < 0 ? 0 : 3] + sx * 1.45, -2.0, sz * 12.8)));
  [-28, 28].forEach((x) => { const r0 = trunkR * 1.14; c.add(rotZ(cyl(r0, r0, .9, rm(-1, { color: 0x1a1d20, roughness: .85, metalness: .1 }), x, PY, 0, 36))); for (let k = 0; k < 4; k++) { const a = k * PI / 2 + PI / 4; c.add(rotZ(cyl(.035, .035, 1.5, boltM, x, PY + Math.cos(a) * r0 * 1.35, Math.sin(a) * r0 * 1.35, 8))); } c.add(rotZ(cyl(trunkR * 1.4, trunkR * 1.4, .14, grey, x - .5, PY, 0, 40))); c.add(rotZ(cyl(trunkR * 1.4, trunkR * 1.4, .14, grey, x + .5, PY, 0, 40))); });
  [-14, 0, 14].forEach((x, k) => { const g = new THREE.Group(); g.add(cyl(.05, .05, 1.3, grey, 0, .65, 0, 8), box(.34, .22, .12, plain({ color: 0xffc400, roughness: .5 }), 0, 1.3, 0)); g.position.set(x, 0, -15.6); gp(-1, g); c.tag2('CP-' + (k + 1), x, 2.1, -15.6, .55); });
  // moving flow arrows on the trunk and the ring mains
  const arrowM = plain({ color: 0xf5f1e4, emissive: 0xf5f1e4, emissiveIntensity: .25, roughness: .5 }); const arrows = [];
  const mkArrows = (z, x0, x1, R, step) => { for (let x = x0; x < x1; x += step) { const a = new THREE.Mesh(new THREE.ConeGeometry(R * .38, R * .9, 4), arrowM); a.rotation.z = -PI / 2; a.position.set(x, PY + R + .04, z); a.scale.set(1, 1, .45); a.userData = { x0, x1, z }; c.root.add(a); arrows.push(a); } };
  mkArrows(0, -58, 58, trunkR, 8); mkArrows(12, -21, 21, linkR, 7); mkArrows(-12, -21, 21, linkR, 7);
  c.anim.push((t, dt) => { arrows.forEach((a) => { a.position.x += dt * 2.6; if (a.position.x > a.userData.x1) a.position.x = a.userData.x0; }); });
  c.tag2('DN600 trunk main', -33, 1.6, 0, .75); c.tag2('DN400 ring main', -9.5, 1.2, 12, .7); c.tag2('DN400 ring main', 9.5, 1.2, -12, .7);
  c.tag2('PS-1 pump house', -42, 6.4, -8, .8); c.tag2('ST-1 storage tank 500 m3', 48, 9.6, -9, .8);
  [[-14, 0, 'V-101'], [14, 0, 'V-102'], [-35, 0, 'V-103'], [35, 0, 'V-104']].forEach(([x, z, n]) => c.tag2(n, x, 1.4, z, .5));
  c.tag2('Dismantling joint DJ-1', -28, 1.5, 0, .5); c.tag2('Dismantling joint DJ-2', 28, 1.5, 0, .5);
  c.tag2('Branch E-2 isolation valve', X[1], 1.2, 6, .55, 1); c.tag2('Branch C-2', X[2], 1.2, 6, .5); c.tag2('Branch A-2', X[1], 1.2, -6, .5); c.tag2('Branch F-2', X[3], 1.2, 6, .5);
  c.tag2('Hydrant H-1', X[1] + 3.5, 2.7, 6, .55); c.tag2('Air valve AV-1', X[2] - 3.5, 2.7, 6, .55); c.tag2('Flushing outlet FO-1', X[1] - 3.5, 3.2, -6, .55); c.tag2('Meter box MB-1', X[3] - 3.5, 2.0, 6, .55);
  c.tag2('Thrust block', X[0] - 1.45, 0.9, -12.8, .45);
  return c;
}

export function bridge() {
  const c = new Ctx(); c.cam = { p: [26, 12, 30], t: [0, 3, 0] }; c.shadow = 36; c.ground = 'none'; c.water = { y: -5.2, size: 400 };
  [['Arch rib · left springing', 3.9, 19], ['Arch rib · right springing', 3.9, 19], ['Arch rib · right quarter', 3.1, 17], ['Left abutment', 2.3, 17]].forEach((p, i) => c.part(i, ...p));
  const conc = (i, rx = 3, ry = 2) => (i >= 0 ? rm(i, { color: 0xbbb7ae, map: tex(T.concrete, rx, ry), bumpMap: tex(T.concrete, rx, ry), bumpScale: 1.5, roughness: .93, metalness: 0, rustScale: 2 }) : plain({ color: 0xbbb7ae, map: tex(T.concrete, rx, ry), bumpMap: tex(T.concrete, rx, ry), bumpScale: 1.5, roughness: .93 }));
  const rockM = plain({ map: tex(T.rock, 6, 3), bumpMap: tex(T.rock, 6, 3), bumpScale: 3, roughness: 1 }), grassM = plain({ map: tex(T.grass, 14, 14), roughness: 1 });
  // river banks: one terrain, river in the middle
  const bankH = (x, z) => { const ax = Math.abs(x); const t = Math.min(1, Math.max(0, (ax - 17) / 11)); const sm = t * t * (3 - 2 * t); return -6.2 + sm * 9.4 + (ax > 22 ? fbm(x * .05 + 4, z * .05 + 4, 8, 4) * 2.4 * Math.min(1, (ax - 22) / 20) : 0); };
  c.root.add(terrain(320, 200, 180, bankH, grassM));
  // deck
  const L = 44; const steel = (i, col = 0x1c4f6e) => rm(i, { color: col, roughness: .45, metalness: .55, rustScale: 3 });
  const asph = plain({ map: tex(T.road, 1, 6), roughness: .95 }); asph.map.repeat.set(1, 8);
  c.add(box(L, .35, 8.2, asph, 0, 3, 0));
  for (const s of [-1, 1]) { c.add(box(L, 1.2, .5, steel(-1, 0x2b3138), 0, 2.2, s * 3.6)); c.add(box(L, .5, .9, conc(-1, 10, 1), 0, 3.25, s * 4)); c.add(box(L, .08, .2, steel(-1, 0xa4abb3), 0, 3.95, s * 4)); for (let x = -L / 2 + 1; x < L / 2; x += 2) c.add(cyl(.045, .045, .75, steel(-1, 0x8e959c), x, 3.6, s * 4, 8)); }
  for (let x = -L / 2 + 1.5; x < L / 2; x += 3) c.add(box(.25, .5, 7.4, steel(-1, 0x2b3138), x, 2.5, 0));
  // arch ribs: 4 segments, parts on springings and right quarter
  const H = 11, span = L - 4; const arc = (u) => [(-span / 2 + span * u), 3 + H * 4 * u * (1 - u), 0];
  const segs = [[0, .13, 0], [.13, .62, -1], [.62, .88, 2], [.88, 1, 1]];
  for (const s of [-1, 1]) for (const [a, b, pi] of segs) { const pts = []; for (let k = 0; k <= 16; k++) { const u = a + (b - a) * k / 16, p = arc(u); pts.push([p[0], p[1], s * 3.7]); } const m = pi >= 0 ? steel(pi, pi === 2 ? 0x1c4f6e : 0x1c4f6e) : steel(-1); const t = tube(pts, .42, m, 24, 12); t.castShadow = true; t.receiveShadow = true; c.root.add(t); if (pi >= 0) c.parts[pi].objs.push(t); }
  for (let u = .06; u < .95; u += .06) for (const s of [-1, 1]) { const p = arc(u); c.add(cyl(.05, .05, p[1] - 3.1, steel(-1, 0x9aa1a8), p[0], (p[1] + 3.1) / 2, s * 3.7, 8)); }
  for (let u = .15; u < .9; u += .15) { const p = arc(u); c.add(box(.28, .28, 7.4, steel(-1), p[0], p[1], 0)); }
  // end springing blocks + bearings
  for (const s of [-1, 1]) { const x = s * span / 2; for (const z of [-3.7, 3.7]) { c.add(box(1.8, 1.0, 1.6, steel(-1, 0x394048), x, 2.3, z)); } }
  // abutments (left = part 3) and wing walls
  const abut = (side, pi) => { const x = side * (L / 2 + 2.4); const g = [box(5.5, 9.5, 10, conc(pi, 3, 2), x, -1.9, 0), box(5, 1.4, 10.6, conc(pi, 3, 1), x, 3.2 - .3, 0), box(2.6, 1.4, 11, conc(pi, 2, 1), x - side * 1.5, -6.4, 0)]; g.forEach((o) => { c.add(o, pi); }); for (const z of [-5.2, 5.2]) c.add(box(5.5, 7, .7, conc(-1, 2, 2), x + side * 2.2, -2, z * 1.15), -1); };
  abut(-1, 3); abut(1, -1);
  // piers under approach
  for (const s of [-1, 1]) { c.add(cyl(.9, 1.2, 8.8, conc(-1, 2, 3), s * (L / 2 - 3), -2.4 - 0, 0)); }
  // approach roads
  for (const s of [-1, 1]) c.add(box(30, .35, 8.2, asph, s * (L / 2 + 17), 3, 0));
  const g = new THREE.Group(); c.root.add(g); return c;
}

export function engine() {
  const c = new Ctx(); c.cam = { p: [12, 7.2, 13.5], t: [-.5, 1.6, 0] }; c.shadow = 11; c.ground = 'none'; c.indoor = true;
  [['Lube oil system', 9.7, 92], ['Main bearings', 17.1, 86], ['Cylinder 2', 6.4, 83], ['Cylinder 1', 3.5, 79]].forEach((p, i) => c.part(i, ...p));
  const green = (i) => rm(i, { color: 0x2d6a55, roughness: .42, metalness: .5 }), grey = (i, col = 0x6e7780) => rm(i, { color: col, roughness: .4, metalness: .75 }), black = (i) => rm(i, { color: 0x15171a, roughness: .55, metalness: .6 }), lag = rm(-1, { color: 0xbfc5cc, roughness: .35, metalness: .9 }), brass = rm(-1, { color: 0xb08a3c, roughness: .35, metalness: .9 }), hose = rm(-1, { color: 0x101214, roughness: .7, metalness: .1 });
  // floor and baseframe
  c.add(box(15, .2, 9, plain({ map: tex(T.checker, 22, 13), color: 0xaeb3ba, roughness: .45, metalness: .7 }), 0, -.1, 0)); c.add(box(80, .2, 60, plain({ map: tex(T.concrete, 20, 15), color: 0x7a7c80, roughness: .75 }), 0, -.25, 0)); c.add(box(80, 18, .6, plain({ map: tex(T.concrete, 14, 3), color: 0x6f7378, roughness: .9 }), 0, 9, -9)); c.add(box(.6, 18, 60, plain({ map: tex(T.concrete, 14, 3), color: 0x6f7378, roughness: .9 }), -14, 9, 0)); for (const x of [-10, 0, 10]) c.add(box(.6, 5, .9, plain({ color: 0xffffff, emissive: 0xfff3dd, emissiveIntensity: 2.2 }), x, 13, -8.5)); c.add(box(14, .2, 3, plain({ color: 0xffffff, emissive: 0xfff3dd, emissiveIntensity: 1.6 }), 0, 15, 0));
  c.add(box(13.4, .5, 4.6, rm(-1, { color: 0x1d2024, roughness: .5 }), 0, .25, 0));
  for (const z of [-2.2, 2.2]) c.add(box(13.4, .3, .35, rm(-1, { color: 0xd8a418, roughness: .5 }), 0, .6, z));
  for (let x = -6; x <= 6; x += 1.5) for (const z of [-2.2, 2.2]) c.add(cyl(.12, .12, .16, rm(-1, { color: 0x9aa1a8 }), x, .78, z, 6));
  // crankcase block
  c.add(box(7.4, 1.5, 2.2, green(-1), -.4, 1.5, 0));
  c.add(box(7.4, .35, 2.4, grey(-1, 0x4a525a), -.4, .8, 0));
  // oil sump + lube system (part 0)
  c.add(box(7.0, .8, 2.0, grey(0, 0x3b4148), -.4, .38 + .1, 0), 0);
  for (let k = 0; k < 2; k++) { c.add(cyl(.38, .38, 1.5, grey(0, 0x2b6e8e), 4.6, 1.1, -1.5 + k * 1.0), 0); c.add(cyl(.42, .42, .12, grey(0, 0x20262c), 4.6, 1.9, -1.5 + k * 1.0), 0); }
  c.add(cyl(.34, .34, 1.9, grey(0, 0x8d8f95), 4.6, 1.15, 1.6), 0); c.add(rotZ(cyl(.3, .3, 1.6, grey(0, 0x8d8f95), 5.0, 1.0, 1.6)), 0);
  c.add(tube([[4.6, 1.9, -1.5], [4.6, 2.4, -1.0], [2.5, 2.3, -1.15], [1.5, 2.0, -1.15]], .09, brass, 20, 8), 0); c.add(tube([[4.6, .5, 1.0], [4.0, .45, 1.8], [2.0, .5, 1.5], [-0.2, .55, 1.15]], .1, brass, 24, 8), 0);
  c.add(tube([[-3.5, .95, -1.1], [-1, .8, -1.5], [3, .7, -1.7], [4.6, 1.0, -1.5]], .11, black(0), 24, 8), 0);
  // main bearings: caps along the lower crankcase (part 1)
  for (let k = 0; k < 5; k++) { const x = -3.2 + k * 1.7; c.add(box(.9, .6, 2.45, grey(1, 0x5a6169), x, 1.0, 0), 1); for (const z of [-1.0, 1.0]) for (const dx of [-.3, .3]) c.add(cyl(.05, .05, .5, brass, x + dx, 1.15, z * 1.25, 8)); c.add(rotX(cyl(.18, .18, 2.6, grey(1, 0xb8bec6), x, 1.0, 0, 20)), 1); }
  // cylinders (inline 4): 1 and 2 are parts, 3 and 4 plain
  for (let k = 0; k < 4; k++) {
    const pi = k === 0 ? 3 : k === 1 ? 2 : -1; const x = -3.0 + k * 1.8; const g = new THREE.Group(); g.position.set(x, 0, 0);
    const add = (o) => { g.add(o); }; add(cyl(.62, .66, .9, green(pi), 0, 2.7, 0, 32)); add(cyl(.72, .72, .28, grey(pi, 0x5c646c), 0, 3.28, 0, 32)); add(box(1.2, .5, 1.4, green(pi), 0, 3.7, 0)); add(box(1.0, .18, 1.2, grey(pi, 0x3f464d), 0, 4.05, 0));
    for (const dx of [-.4, .4]) { add(cyl(.05, .05, .9, grey(pi, 0xb8bec6), dx, 4.45, .2, 8)); add(cyl(.12, .12, .1, brass, dx, 4.95, .2, 12)); }
    add(rotZ(cyl(.07, .07, 1.3, grey(pi, 0xb8bec6), 0, 4.0, -.5, 10)));
    add(rotX(cyl(.16, .16, .8, black(pi), 0, 3.5, 1.0, 14))); add(cyl(.12, .12, .4, grey(pi, 0xb8bec6), 0, 3.5, 1.5, 14).rotateX(PI / 2));
    g.add(boltRing(.62, 10, .04, brass, .12).translateY(3.4));
    g.traverse((o) => { if (o.isMesh || o.isInstancedMesh) { o.castShadow = true; o.receiveShadow = true; if (pi >= 0) c.parts[pi].objs.push(o); } }); c.root.add(g);
  }
  // exhaust manifold with lagging, turbocharger
  c.add(rotZ(cyl(.3, .3, 6.8, lag, -.4, 3.0, -1.4)));
  for (let k = 0; k < 4; k++) c.add(cyl(.17, .17, .8, lag, -3.0 + k * 1.8, 2.7, -1.35));
  c.add(rotZ(cyl(.42, .42, 1.1, grey(-1, 0x8a9199), 4.3, 3.2, -1.4))); const volute = new THREE.Mesh(new THREE.TorusGeometry(.55, .38, 20, 36), grey(-1, 0x6b4a2a)); volute.position.set(3.4, 3.2, -1.4); volute.rotation.y = PI / 2; c.add(volute);
  c.add(rotZ(cyl(.5, .5, .9, lag, 2.6, 3.2, -1.4)));
  c.add(tube([[4.3, 3.2, -1.4], [5.2, 3.2, -1.4], [5.9, 4.0, -1.4], [5.9, 5.6, -1.4]], .34, lag, 24, 14));
  c.add(tube([[3.4, 3.7, -1.4], [3.4, 4.5, -.5], [1.5, 4.8, .6], [-1.5, 4.8, 1.1]], .28, grey(-1, 0x4a525a), 28, 12)); // intake
  c.add(box(6.2, .7, 1.1, grey(-1, 0x4a525a), -.4, 4.7, 1.4));
  // flywheel, coupling, alternator
  c.add(rotZ(cyl(1.55, 1.55, .55, grey(-1, 0x2a2e33), -4.5, 1.7, 0, 64)));
  const teeth = new THREE.Mesh(new THREE.TorusGeometry(1.52, .07, 6, 80), grey(-1, 0x8d949b)); teeth.rotation.y = PI / 2; teeth.position.set(-4.5, 1.7, 0); c.add(teeth);
  c.add(rotZ(cyl(.26, .26, 1.0, grey(-1, 0xb8bec6), -5.3, 1.7, 0)));
  const alt = rotZ(cyl(1.25, 1.25, 3.0, rm(-1, { color: 0x2d4f7a, roughness: .4, metalness: .55 }), -7.0, 1.55, 0, 48)); alt.position.set(-6.3, 1.55, 0); c.add(alt);
  for (let k = 0; k < 14; k++) c.add(rotZ(cyl(1.3, 1.3, .06, rm(-1, { color: 0x2d4f7a, roughness: .4, metalness: .55 }), -7.6 + k * .2, 1.55, 0, 48)));
  c.add(box(1.0, .9, 1.4, rm(-1, { color: 0x20262c, roughness: .5 }), -6.3, 3.1, 0));
  // pipes and gauges
  c.add(tube([[-3, 1.0, 2.1], [-1, 1.6, 2.6], [2, 1.2, 2.6], [5.8, 1.0, 2.0]], .17, rm(-1, { color: 0xc4281c, roughness: .5 }), 24, 10));
  c.add(tube([[-3, 1.3, -2.1], [0, 1.2, -2.5], [4, 1.1, -2.3]], .17, rm(-1, { color: 0x2f6bb0, roughness: .5 }), 24, 10));
  for (const x of [-2.5, 2.5]) { const gg = rotX(cyl(.3, .3, .1, plain({ color: 0xf2f2f2, roughness: .3 }), x, 2.1, 2.4, 32)); c.add(gg); c.add(rotX(cyl(.33, .33, .08, brass, x, 2.1, 2.36, 32))); }
  c.add(box(1.4, 2.3, .8, rm(-1, { color: 0x6b7078, roughness: .5 }), 3.4, 1.35, 3.6)); c.add(rotX(cyl(.24, .24, .06, plain({ color: 0x5ee6a0, emissive: 0x2fbf72, emissiveIntensity: .8 }), 3.4, 2.1, 4.03)));

  // engineering details: injection lines, coolant header tank, crankcase doors, mounts, bedplate bolts, tags
  c.add(rotZ(cyl(.09, .09, 7.0, brass, -.4, 4.75, -.35, 14)));
  for (let k = 0; k < 4; k++) { const x = -3.0 + k * 1.8; for (const dx of [-.4, .4]) c.add(tube([[x + dx * .5, 4.75, -.35], [x + dx * .5, 5.15, -.1], [x + dx, 5.1, .2]], .035, brass, 10, 6)); }
  c.add(rotZ(cyl(.3, .3, 1.0, grey(-1, 0x4a525a), 4.2, 4.6, -.3))); c.add(tube([[3.7, 4.6, -.3], [3.0, 4.75, -.35]], .09, brass, 8, 8));
  c.add(rotZ(cyl(.42, .42, 2.4, rm(-1, { color: 0x2f6bb0, roughness: .45, metalness: .5 }), -1.8, 5.5, -.9, 36))); c.add(box(.1, .8, .12, plain({ color: 0xcdeeff, emissive: 0x88c8ff, emissiveIntensity: .5 }), -2.4, 5.5, -.5));
  c.add(tube([[-1.8, 5.1, -.9], [-1.8, 4.5, -1.0], [-1.4, 3.6, -1.1]], .13, rm(-1, { color: 0x2f6bb0, roughness: .5 }), 14, 10));
  for (const x of [-2.6, -.8, 1.0, 2.8]) { c.add(box(1.15, .85, .06, rm(-1, { color: 0x3b7f68, roughness: .4, metalness: .5 }), x, 1.55, 1.13)); for (const [dx, dy] of [[-.5, -.35], [.5, -.35], [-.5, .35], [.5, .35]]) c.add(rotX(cyl(.045, .045, .06, brass, x + dx, 1.55 + dy, 1.17, 8))); }
  for (const x of [-5.5, -2, 1.5, 5]) for (const z of [-2.2, 2.2]) c.add(cyl(.28, .3, .22, plain({ color: 0x151515, roughness: .9 }), x, .1, z, 20));
  for (let x = -3.6; x <= 3.2; x += .9) for (const z of [-1.2, 1.2]) c.add(cyl(.07, .07, .14, brass, x, 2.28, z, 6));
  c.tag('Cylinder head 1', -3.0, 5.6, .2, .6, 1); c.tag('Cylinder head 2', -1.2, 5.6, .2, .6, 1); c.tag('Cylinder head 3', .6, 5.6, .2, .6); c.tag('Cylinder head 4', 2.4, 5.6, .2, .6);
  c.tag('Turbocharger', 3.4, 4.7, -1.4, .6); c.tag('Flywheel', -4.5, 3.6, 0, .6); c.tag('Alternator', -6.3, 3.7, 0, .6); c.tag('Lube oil filters', 4.6, 2.7, -1.5, .6, 1); c.tag('Oil sump', -.4, -.2, 1.2, .55, 1); c.tag('Main bearing caps', 0, .55, 1.5, .55, 1);
  c.tag('Fuel injection rail', -.4, 5.4, -.35, .5); c.tag('Coolant header tank', -1.8, 6.3, -.9, .55); c.tag('Exhaust manifold (lagged)', -.4, 3.7, -1.9, .55); c.tag('Crankcase inspection door', .3, 1.6, 1.8, .5);
  return c;
}
