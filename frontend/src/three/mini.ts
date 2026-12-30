// @ts-nocheck
import * as THREE from 'three';
const GOLD = 0xd4af37, RED = 0xff3b30, AMB = 0xffb020;
const mk = (g, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(g); m.position.set(x, y, z); return m; };
const cyl = (r, h, s = 28) => new THREE.CylinderGeometry(r, r, h, s);
// each asset: body meshes (context) and 4 part meshes (the four most-at-risk parts, same order as the data)
const BUILD = {
  pipeline: () => { const b = [mk(cyl(.45, 7), 0, 0, 0)]; b[0].rotation.z = Math.PI / 2; const p = [[-2.2, 1], [-.7, -1], [.8, 1], [2.3, -1]].map(([x, s]) => { const m = mk(cyl(.3, 2.2), x, s * 1.5, 0); return m; }); return { body: b, parts: p }; },
  bridge: () => { const deck = mk(new THREE.BoxGeometry(8, .35, 1.6), 0, 0, 0); const arch = mk(new THREE.TorusGeometry(3.6, .18, 10, 40, Math.PI), 0, 0, 0); arch.rotation.z = 0;
    const hang = [-2.4, -1.2, 0, 1.2, 2.4].map((x) => { const h = Math.sqrt(Math.max(0, 3.6 * 3.6 - x * x)); const m = mk(cyl(.04, h), x, h / 2, 0); return m; });
    const p = [mk(new THREE.SphereGeometry(.38, 14, 10), -3.6, 0, 0), mk(new THREE.SphereGeometry(.38, 14, 10), 3.6, 0, 0), mk(new THREE.SphereGeometry(.34, 14, 10), 2.55, 2.55, 0), mk(new THREE.BoxGeometry(1, 1.3, 1.8), -4.2, -.6, 0)]; return { body: [deck, arch, ...hang], parts: p }; },
  engine: () => { const b = [mk(new THREE.BoxGeometry(5, 1.8, 2.4), 0, 0, 0), mk(cyl(.5, 2.6), 3.2, .2, 0)]; b[1].rotation.z = Math.PI / 2; const p = [mk(cyl(.4, 1.4), -1.2, -1.5, 1.1), mk(cyl(.22, 4.6), 0, -.9, 0), mk(cyl(.5, 1.3), .9, 1.5, 0), mk(cyl(.5, 1.3), -.9, 1.5, 0)]; p[1].rotation.z = Math.PI / 2; p[0].rotation.x = Math.PI / 2; return { body: b, parts: p }; },
  tank: () => { const b = [mk(cyl(2.3, 4.6, 40), 0, 0, 0)]; const p = [mk(cyl(2.36, .9, 40), 0, -1.85, 0), mk(cyl(.4, .8), 2.4, -.2, 0), mk(new THREE.ConeGeometry(2.4, .9, 40), 0, 2.75, 0), mk(cyl(2.36, .9, 40), 0, 1.4, 0)]; p[1].rotation.z = Math.PI / 2; return { body: b, parts: p }; },
  turbine: () => { const t = mk(new THREE.CylinderGeometry(.18, .32, 5.4, 20), 0, -.4, 0); const nac = mk(new THREE.BoxGeometry(.9, .5, .5), 0, 2.45, 0); const blade = (a) => { const m = mk(new THREE.BoxGeometry(.2, 2.8, .06), 0, 0, .35); m.geometry.translate(0, 1.5, 0); m.position.set(0, 2.45, .45); m.rotation.z = a; return m; };
    const p = [blade(0), blade(2.094), mk(new THREE.BoxGeometry(.6, .32, .4), 0, 2.2, -.1), mk(new THREE.SphereGeometry(.26, 16, 12), 0, 2.45, .45)]; return { body: [t, nac, blade(4.188)], parts: p }; },
  dam: () => { const s = new THREE.Shape(); s.moveTo(-2.4, -2); s.lineTo(2.4, -2); s.lineTo(.6, 2); s.lineTo(-.2, 2); s.closePath(); const body = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 6, bevelEnabled: false })); body.position.z = -3; body.rotation.y = Math.PI / 2; body.position.x = 0;
    const p = [mk(new THREE.BoxGeometry(2.4, .4, 6.4), 2.9, -1.8, 0), mk(new THREE.BoxGeometry(.6, .5, 1.8), .2, 2.25, 0), mk(new THREE.BoxGeometry(1.2, .9, 1.8), 0, 2.1, 2.1), mk(new THREE.BoxGeometry(1.2, .9, 1.8), 0, 2.1, -2.1)]; return { body: [body], parts: p }; },
  vessel: () => { const b = [mk(cyl(1.4, 5, 36), 0, 0, 0), mk(new THREE.SphereGeometry(1.4, 24, 14), 2.5, 0, 0), mk(new THREE.SphereGeometry(1.4, 24, 14), -2.5, 0, 0), mk(new THREE.BoxGeometry(.5, .9, 2), 1.4, -1.8, 0), mk(new THREE.BoxGeometry(.5, .9, 2), -1.4, -1.8, 0)]; b[0].rotation.z = Math.PI / 2;
    const p = [mk(cyl(.4, .9), 0, 1.6, 0), mk(cyl(.3, 1.2), 1.9, .8, .9), mk(cyl(.3, 1.2), -1.9, .8, -.9), mk(cyl(1.43, .9, 36), -.6, 0, 0)]; p[3].rotation.z = Math.PI / 2; p[1].rotation.x = Math.PI / 6; p[2].rotation.x = -Math.PI / 6; return { body: b, parts: p }; },
};
export function mount(canvas) {
  const r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true }); r.setPixelRatio(Math.min(devicePixelRatio, 2));
  const scene = new THREE.Scene(); const cam = new THREE.PerspectiveCamera(38, 2, .1, 100); cam.position.set(0, 3.2, 11); cam.lookAt(0, 0, 0);
  const root = new THREE.Group(); scene.add(root);
  let cur = null, parts = [], state = [], focus = -1, ang = .5, t0 = performance.now(), run = true, raf = 0, lineCol = GOLD, fillCol = 0x15130f;
  const edge = (m, col) => { const l = new THREE.LineSegments(new THREE.EdgesGeometry(m.geometry, 28), new THREE.LineBasicMaterial({ color: col, transparent: true, opacity: .9 })); m.add(l); return l; };
  function setAsset(id) {
    if (cur) { root.remove(cur); }
    cur = new THREE.Group(); const o = BUILD[id](); parts = [];
    o.body.forEach((m) => { m.material = new THREE.MeshBasicMaterial({ color: fillCol, transparent: true, opacity: .55, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 }); m.userData.edge = edge(m, lineCol); cur.add(m); });
    o.parts.forEach((m, i) => { m.material = new THREE.MeshBasicMaterial({ color: fillCol, transparent: true, opacity: .8, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 }); m.userData.edge = edge(m, lineCol); cur.add(m); parts.push(m); });
    root.add(cur); const bb = new THREE.Box3().setFromObject(cur), sz = bb.getSize(new THREE.Vector3()); const k = 7.2 / Math.max(sz.x, sz.y * 1.4, sz.z); cur.scale.setScalar(k); const c = bb.getCenter(new THREE.Vector3()); cur.position.set(-c.x * k, -c.y * k, -c.z * k);
    root.position.y = id === 'turbine' ? 0 : -.2; state = parts.map(() => 0);
  }
  const col = (s) => (s === 2 ? RED : s === 1 ? AMB : lineCol);
  function setState(arr) { state = arr; }
  function setTheme(light) { lineCol = light ? 0x9a6a35 : GOLD; fillCol = light ? 0xfffdf8 : 0x15130f; if (cur) cur.traverse((o) => { if (o.isMesh && !parts.includes(o)) o.material.color.setHex(fillCol); if (o.isLineSegments && !(o.parent && parts.includes(o.parent))) o.material.color.setHex(lineCol); }); }
  function frame(now) {
    raf = requestAnimationFrame(frame); if (!run) return; const dt = Math.min(.05, (now - t0) / 1000); t0 = now; ang += dt * (focus >= 0 ? 0 : .35);
    if (focus >= 0 && parts[focus]) { const p = parts[focus].getWorldPosition(new THREE.Vector3()); const want = Math.atan2(p.x, p.z); let d = ((want - (root.rotation.y % (Math.PI * 2)) + Math.PI * 3) % (Math.PI * 2)) - Math.PI; root.rotation.y += d * Math.min(1, dt * 5); }
    else root.rotation.y = ang;
    const pulse = .5 + .5 * Math.sin(now / 260);
    parts.forEach((m, i) => { const s = state[i] || 0; const c = col(s); m.userData.edge.material.color.setHex(c); m.material.color.setHex(s ? new THREE.Color(c).multiplyScalar(.28 + .35 * pulse).getHex() : fillCol); m.material.opacity = s ? .9 : .8; m.userData.edge.material.opacity = s ? .7 + .3 * pulse : .9; });
    r.render(scene, cam);
  }
  function resize() { const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return; r.setSize(w, h, false); cam.aspect = w / h; cam.position.set(0, 3.2, w / h < 1.4 ? 13 : 11); cam.lookAt(0, 0, 0); cam.updateProjectionMatrix(); }
  function screen(i) { const m = parts[i]; if (!m) return null; const v = m.getWorldPosition(new THREE.Vector3()).project(cam); return { x: (v.x * .5 + .5) * canvas.clientWidth, y: (-v.y * .5 + .5) * canvas.clientHeight, front: v.z < 1 }; }
  raf = requestAnimationFrame(frame);
  return { setAsset, setState, resize, screen, setTheme, focus: (i) => { focus = i; }, pause: (v) => { run = !v; }, dispose: () => { cancelAnimationFrame(raf); scene.traverse((o) => { o.geometry?.dispose?.(); const ms = Array.isArray(o.material) ? o.material : o.material ? [o.material] : []; ms.forEach((x) => x.dispose?.()); }); r.dispose(); } };
}
