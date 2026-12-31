// @ts-nocheck
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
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
  r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.25;
  const scene = new THREE.Scene(); const cam = new THREE.PerspectiveCamera(38, 2, .1, 100); cam.position.set(0, 3.2, 11); cam.lookAt(0, 0, 0);
  // soft studio light: an environment for reflections plus a key light, a rim light and a gentle sky/ground fill
  const pm = new THREE.PMREMGenerator(r); const envTex = pm.fromScene(new RoomEnvironment(), 0.04).texture; scene.environment = envTex; pm.dispose();
  const hemi = new THREE.HemisphereLight(0xfff2d6, 0x1a1712, .55); scene.add(hemi);
  const key = new THREE.DirectionalLight(0xfff1d0, 2.1); key.position.set(5, 8, 6); scene.add(key);
  const rim = new THREE.DirectionalLight(0xd4af37, 1.4); rim.position.set(-6, 3, -5); scene.add(rim);
  const root = new THREE.Group(); scene.add(root);
  // soft contact shadow + a thin ring on the "floor", so the model sits on something
  const shadowTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(0,0,0,.55)'); gr.addColorStop(.55, 'rgba(0,0,0,.2)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); })();
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false })); shadow.rotation.x = -Math.PI / 2; scene.add(shadow);
  const ring = new THREE.Mesh(new THREE.RingGeometry(.97, 1, 72), new THREE.MeshBasicMaterial({ color: GOLD, transparent: true, opacity: .28, side: THREE.DoubleSide, depthWrite: false })); ring.rotation.x = -Math.PI / 2; scene.add(ring);
  let cur = null, parts = [], state = [], focus = -1, ang = .5, pitch = .1, vyaw = 0, vpit = 0, idleAt = 0, dragging = false, t0 = performance.now(), run = true, raf = 0, lineCol = GOLD, bodyCol = 0x34302a, partCol = 0x54492f;
  const edge = (m, col, op) => { const l = new THREE.LineSegments(new THREE.EdgesGeometry(m.geometry, 28), new THREE.LineBasicMaterial({ color: col, transparent: true, opacity: op })); m.add(l); return l; };
  const metal = (c, rough) => new THREE.MeshStandardMaterial({ color: c, metalness: .62, roughness: rough, envMapIntensity: 1.05, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
  function setAsset(id) {
    if (cur) { root.remove(cur); cur.traverse((o) => { o.geometry?.dispose?.(); o.material?.dispose?.(); }); }
    cur = new THREE.Group(); const o = BUILD[id](); parts = [];
    o.body.forEach((m) => { m.material = metal(bodyCol, .38); m.userData.edge = edge(m, lineCol, .4); cur.add(m); });
    o.parts.forEach((m) => { m.material = metal(partCol, .3); m.userData.edge = edge(m, lineCol, .6); cur.add(m); parts.push(m); });
    root.add(cur); const bb = new THREE.Box3().setFromObject(cur), sz = bb.getSize(new THREE.Vector3()); const k = 7.2 / Math.max(sz.x, sz.y * 1.4, sz.z); cur.scale.setScalar(k); const c = bb.getCenter(new THREE.Vector3()); cur.position.set(-c.x * k, -c.y * k, -c.z * k);
    root.position.y = id === 'turbine' ? 0 : -.2; state = parts.map(() => 0);
    const floor = root.position.y - (sz.y * k) / 2 - .12, span = Math.max(sz.x, sz.z) * k;
    shadow.position.y = floor; shadow.scale.setScalar(span * 1.15); ring.position.y = floor + .01; ring.scale.setScalar(span * .56);
  }
  const col = (s) => (s === 2 ? RED : s === 1 ? AMB : lineCol);
  function setState(arr) { state = arr; }
  function setTheme(light) {
    lineCol = light ? 0x9a6a35 : GOLD; bodyCol = light ? 0xe8dfcc : 0x34302a; partCol = light ? 0xd6c6a2 : 0x54492f;
    hemi.color.setHex(light ? 0xffffff : 0xfff2d6); hemi.groundColor.setHex(light ? 0xc9b99a : 0x1a1712); hemi.intensity = light ? .8 : .55; key.intensity = light ? 1.7 : 2.1; rim.color.setHex(light ? 0x9a6a35 : 0xd4af37); rim.intensity = light ? .9 : 1.4;
    ring.material.color.setHex(lineCol); shadow.material.opacity = light ? .55 : 1; r.toneMappingExposure = light ? 1 : 1.25;
    if (cur) cur.traverse((o) => { if (o.isMesh && !parts.includes(o)) o.material.color.setHex(bodyCol); if (o.isLineSegments && !(o.parent && parts.includes(o.parent))) o.material.color.setHex(lineCol); });
  }
  function frame(now) {
    raf = requestAnimationFrame(frame); if (!run) return; const dt = Math.min(.05, (now - t0) / 1000); t0 = now;
    const idle = !dragging && now - idleAt > 2500;   // after you let go, it keeps coasting, then drifts again by itself
    if (!dragging) { ang += vyaw * dt; pitch += vpit * dt; const f = Math.pow(.04, dt); vyaw *= f; vpit *= f; if (Math.abs(vyaw) < .02) vyaw = 0; if (Math.abs(vpit) < .02) vpit = 0; }
    if (idle) { pitch += (.1 - pitch) * Math.min(1, dt * 1.6); if (focus < 0) ang += dt * .35; }
    pitch = Math.max(-.12, Math.min(.5, pitch)); root.rotation.x = pitch;
    if (focus >= 0 && parts[focus] && idle) { const p = parts[focus].getWorldPosition(new THREE.Vector3()); const want = Math.atan2(p.x, p.z); let d = ((want - (root.rotation.y % (Math.PI * 2)) + Math.PI * 3) % (Math.PI * 2)) - Math.PI; root.rotation.y += d * Math.min(1, dt * 5); ang = root.rotation.y; }
    else root.rotation.y = ang;
    const pulse = .5 + .5 * Math.sin(now / 260);
    parts.forEach((m, i) => { const s = state[i] || 0; const c = col(s); m.userData.edge.material.color.setHex(c); m.material.color.setHex(partCol); m.material.emissive.setHex(s ? c : 0x000000); m.material.emissiveIntensity = s ? .3 + .5 * pulse : 0; m.userData.edge.material.opacity = s ? .7 + .3 * pulse : .6; });
    r.render(scene, cam);
  }
  // drag to turn the model (mouse: turn and tilt; touch: sideways only, so a vertical swipe still changes the island pane)
  let lx = 0, ly = 0, lt = 0, touch = false;
  const down = (e) => { touch = e.pointerType === 'touch'; if (!touch) e.stopPropagation(); dragging = true; lx = e.clientX; ly = e.clientY; lt = performance.now(); vyaw = vpit = 0; ang = root.rotation.y; try { canvas.setPointerCapture(e.pointerId); } catch {} canvas.style.cursor = 'grabbing'; };
  const move = (e) => { if (!dragging) return; const dx = e.clientX - lx, dy = e.clientY - ly, now = performance.now(), dt = Math.max(8, now - lt) / 1000;
    if (touch && Math.abs(dy) > Math.abs(dx) * 1.2) { lx = e.clientX; ly = e.clientY; lt = now; return; }
    ang += dx * .011; if (!touch) pitch += dy * .006; vyaw = (dx * .011) / dt * .6; vpit = touch ? 0 : (dy * .006) / dt * .6; lx = e.clientX; ly = e.clientY; lt = now; idleAt = now; };
  const up = (e) => { if (!dragging) return; dragging = false; idleAt = performance.now(); try { canvas.releasePointerCapture(e.pointerId); } catch {} canvas.style.cursor = 'grab'; };
  canvas.style.cursor = 'grab'; canvas.style.touchAction = 'pan-y';
  canvas.addEventListener('pointerdown', down); canvas.addEventListener('pointermove', move); canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  function resize() { const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return; r.setSize(w, h, false); cam.aspect = w / h; cam.position.set(0, 3.2, w / h < 1.4 ? 13 : 11); cam.lookAt(0, 0, 0); cam.updateProjectionMatrix(); }
  function screen(i) { const m = parts[i]; if (!m) return null; const v = m.getWorldPosition(new THREE.Vector3()).project(cam); return { x: (v.x * .5 + .5) * canvas.clientWidth, y: (-v.y * .5 + .5) * canvas.clientHeight, front: v.z < 1 }; }
  raf = requestAnimationFrame(frame);
  return { setAsset, setState, resize, screen, setTheme, focus: (i) => { focus = i; }, pause: (v) => { run = !v; }, dispose: () => { cancelAnimationFrame(raf); canvas.removeEventListener('pointerdown', down); canvas.removeEventListener('pointermove', move); canvas.removeEventListener('pointerup', up); canvas.removeEventListener('pointercancel', up); envTex.dispose(); shadowTex.dispose(); scene.traverse((o) => { o.geometry?.dispose?.(); const ms = Array.isArray(o.material) ? o.material : o.material ? [o.material] : []; ms.forEach((x) => x.dispose?.()); }); r.dispose(); } };
}
