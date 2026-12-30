// @ts-nocheck
import { THREE, T, U, makeTextures } from './core';
import { pipeline, bridge, engine } from './m1';
import { tank, turbine, dam, vessel } from './m2';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { Sky } from 'three/examples/jsm/objects/Sky.js';
import { Water } from 'three/examples/jsm/objects/Water.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { BokehPass } from 'three/examples/jsm/postprocessing/BokehPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

const BUILD = { pipeline, bridge, engine, tank, turbine, dam, vessel };
export function start(canvas, ui) {
  const st = { labels: true, id: 'pipeline', years: 10, dof: true, shadows: true, auto: false, quality: 'high', model: null, water: null, sel: -1, rustOn: true };
  Object.assign(st, ui.init || {});
  const r = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = .85; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene(); const cam = new THREE.PerspectiveCamera(40, 1, .1, 3000); const ctl = new OrbitControls(cam, canvas); ctl.enableDamping = true; ctl.dampingFactor = .07; ctl.maxPolarAngle = 1.52;
  const pm = new THREE.PMREMGenerator(r); const sunDir = new THREE.Vector3().setFromSphericalCoords(1, THREE.MathUtils.degToRad(90 - 34), THREE.MathUtils.degToRad(150));
  const mkSky = () => { const s = new Sky(); s.scale.setScalar(1500); const u = s.material.uniforms; u.turbidity.value = 4; u.rayleigh.value = 1.6; u.mieCoefficient.value = .004; u.mieDirectionalG.value = .85; u.sunPosition.value.copy(sunDir); return s; };
  const sky = mkSky(); const skyScene = new THREE.Scene(); skyScene.add(mkSky()); const envSky = pm.fromScene(skyScene, 0, .1, 2000).texture; const envRoom = pm.fromScene(new RoomEnvironment(), .04).texture;
  const sun = new THREE.DirectionalLight(0xfff1dc, 3.2); sun.castShadow = true; scene.add(sun, sun.target); const hemi = new THREE.HemisphereLight(0xbcd2ee, 0x3a3020, .35); scene.add(hemi);
  const fill = new THREE.DirectionalLight(0x9bb7e0, .5); fill.position.set(-30, 20, -20); scene.add(fill);
  let composer = null, bokeh = null;
  function size() { const w = canvas.clientWidth, h = canvas.clientHeight; r.setPixelRatio(st.quality === 'high' ? Math.min(devicePixelRatio, 2) : 1); r.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); if (composer) { composer.setPixelRatio(r.getPixelRatio()); composer.setSize(w, h); } }
  function makeComposer() { const w = canvas.clientWidth, h = canvas.clientHeight; const rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: 4 }); composer = new EffectComposer(r, rt); composer.addPass(new RenderPass(scene, cam)); bokeh = new BokehPass(scene, cam, { focus: 20, aperture: .00006, maxblur: .012 }); composer.addPass(bokeh); composer.addPass(new OutputPass()); size(); }
  function shadowCfg(sz) { sun.shadow.mapSize.set(st.quality === 'high' ? 4096 : 1536, st.quality === 'high' ? 4096 : 1536); const c = sun.shadow.camera; c.left = -sz; c.right = sz; c.top = sz; c.bottom = -sz; c.near = 1; c.far = 400; c.updateProjectionMatrix(); sun.shadow.bias = -.0004; sun.shadow.normalBias = .04; if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } }
  function freeTree(root) { root.traverse((o) => { o.geometry?.dispose?.(); const ms = Array.isArray(o.material) ? o.material : o.material ? [o.material] : []; ms.forEach((m) => m.dispose?.()); }); }   // textures are shared, so only geometry and materials are freed
  function clear() { if (st.model) { scene.remove(st.model.root); freeTree(st.model.root); } if (st.water) { scene.remove(st.water); freeTree(st.water); st.water = null; } }
  function select(id) {
    clear(); st.id = id; const m = BUILD[id](); st.model = m; scene.add(m.root);
    const indoor = !!m.indoor; scene.environment = indoor ? envRoom : envSky; scene.environmentIntensity = indoor ? .9 : .55;
    sky.visible = !indoor; if (!indoor) scene.add(sky); else scene.remove(sky); scene.background = indoor ? new THREE.Color(0x15181c) : null;
    scene.fog = indoor ? new THREE.Fog(0x15181c, 25, 70) : new THREE.FogExp2(0xb9c9da, id === 'dam' || id === 'turbine' ? .0042 : id === 'pipeline' ? .0028 : .0075);
    hemi.intensity = indoor ? .1 : .35; sun.intensity = indoor ? 2.2 : 3.2; sun.color.set(indoor ? 0xffe6c8 : 0xfff1dc);
    sun.position.copy(sunDir).multiplyScalar(120); if (indoor) sun.position.set(12, 22, 14); sun.target.position.set(0, 0, 0); shadowCfg(m.shadow);
    if (m.water) { const w = m.water; const g = new THREE.PlaneGeometry(w.size, w.only ? w.size / 2 : w.size); const wt = new Water(g, { textureWidth: 512, textureHeight: 512, waterNormals: T.water, sunDirection: sunDir.clone(), sunColor: 0xfff1dc, waterColor: id === 'dam' ? 0x0f3b4a : 0x274a3c, distortionScale: 2.2, fog: true, alpha: .96 }); wt.rotation.x = -Math.PI / 2; wt.position.set(0, w.y, w.only ? -w.size / 4 - 6 : 0); wt.material.uniforms.size.value = 6; scene.add(wt); st.water = wt; }
    cam.position.set(...m.cam.p); ctl.target.set(...m.cam.t); ctl.minDistance = 3; ctl.maxDistance = id === 'dam' || id === 'turbine' || id === 'bridge' ? 160 : 70; ctl.update(); st.sel = -1; ui.onModel(m, id); apply();
  }
  function riskAt(p) { if (p.series && p.series.length > 1) { const f = Math.min(p.series.length - 1, st.years / 15 * (p.series.length - 1)), a = Math.floor(f), b = Math.min(p.series.length - 1, a + 1); return p.series[a] + (p.series[b] - p.series[a]) * (f - a); } return p.risk0 + (p.risk15 - p.risk0) * (st.years / 15); }
  function apply() { if (!st.model) return; st.model.parts.forEach((p, i) => { U[i].value = st.rustOn ? Math.min(1, Math.pow(riskAt(p) / 100, .85) * 1.05) : 0; }); r.shadowMap.enabled = st.shadows; st.model.labels.visible = st.labels; ui.onRisk(st.model.parts.map((p, i) => ({ name: p.name, risk: riskAt(p), rust: U[i].value }))); }
  function center(i) { const b = new THREE.Box3(); st.model.parts[i].objs.forEach((o) => b.expandByObject(o)); const c = b.getCenter(new THREE.Vector3()), s = b.getSize(new THREE.Vector3()); return { c, d: Math.max(5, s.length() * 1.5) }; }
  function setParts(list) { if (!st.model) return; list.slice(0, 4).forEach((p, i) => { Object.assign(st.model.parts[i], p); }); ui.onModel(st.model, st.id); apply(); }
  let tween = null; function focus(i) { st.sel = i; const { c, d } = center(i); const dir = cam.position.clone().sub(ctl.target).normalize(); tween = { t: 0, p0: cam.position.clone(), t0: ctl.target.clone(), p1: c.clone().add(dir.multiplyScalar(d)), t1: c }; }
  function home() { const m = st.model; tween = { t: 0, p0: cam.position.clone(), t0: ctl.target.clone(), p1: new THREE.Vector3(...m.cam.p), t1: new THREE.Vector3(...m.cam.t) }; st.sel = -1; }
  let last = performance.now(), fps = 0, fc = 0, ft = 0, lastDraw = 0;
  function frame(now) {
    if (!alive) return; requestAnimationFrame(frame); const dt = Math.min(.05, (now - last) / 1000); last = now;
    // hold: 1 = a side panel is sliding (skip drawing so the slide gets the whole GPU), 2 = pointer is on a panel (draw only ~6 times a second)
    if (st.hold === 1 || (st.hold === 2 && now - lastDraw < 160)) return;
    lastDraw = now;
    if (tween) { tween.t = Math.min(1, tween.t + dt / .9); const e = 1 - Math.pow(1 - tween.t, 3); cam.position.lerpVectors(tween.p0, tween.p1, e); ctl.target.lerpVectors(tween.t0, tween.t1, e); if (tween.t >= 1) tween = null; }
    ctl.autoRotate = st.auto; ctl.autoRotateSpeed = .6; ctl.update(); if (st.model) st.model.anim.forEach((f) => f(now / 1000, dt)); if (st.water) st.water.material.uniforms.time.value += dt * .35;
    const useDof = st.dof && st.quality === 'high';
    if (useDof) { if (!composer) makeComposer(); bokeh.uniforms.focus.value = cam.position.distanceTo(ctl.target); const d = bokeh.uniforms.focus.value; bokeh.uniforms.aperture.value = .0011 / Math.max(6, d); composer.render(); } else r.render(scene, cam);
    fc++; ft += dt; if (ft > .5) { fps = Math.round(fc / ft); fc = 0; ft = 0; ui.onFps(fps); }
  }
  let alive = true; const onResize = () => size(); addEventListener('resize', onResize); const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => size()) : null; ro?.observe(canvas); size(); requestAnimationFrame(frame);
  function dispose() { alive = false; removeEventListener('resize', onResize); ro?.disconnect(); ctl.dispose(); clear(); try { envSky.dispose(); envRoom.dispose(); pm.dispose(); composer?.dispose?.(); bokeh?.dispose?.(); } catch { /* already gone */ } r.dispose(); }
  return { select, setParts, dispose, set(k, v) { st[k] = v; if (k === 'hold') return; if (k === 'quality') { shadowCfg(st.model.shadow); if (composer) { composer.dispose?.(); composer = null; } size(); } apply(); }, focus, home, state: st, shot: () => { r.render(scene, cam); return canvas.toDataURL('image/png'); } };
}
export { makeTextures };
