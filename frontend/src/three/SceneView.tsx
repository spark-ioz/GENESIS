import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { CSS2DObject, CSS2DRenderer } from 'three/examples/jsm/renderers/CSS2DRenderer.js';
import { buildTank } from './tank';
import { buildTurbine } from './turbine';
import { buildDam } from './dam';
import { buildVessel } from './vessel';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { buildNetwork, GROUND, type Network, type Pick, type ValveMeta, type ViewOptions } from './network';
import { buildBridge } from './bridge';
import { buildEngine } from './engine';
import { buildPipeSection } from './pipesection';

export type AssetId = 'pipeline' | 'bridge' | 'engine' | 'tank' | 'turbine' | 'dam' | 'vessel';
type Net = Network | ReturnType<typeof buildBridge> | ReturnType<typeof buildEngine> | ReturnType<typeof buildTank> | ReturnType<typeof buildTurbine> | ReturnType<typeof buildDam> | ReturnType<typeof buildVessel>;

export interface Marker { id: string; text: string; tone: 'rebuild' | 'repair' | 'monitor' }
export type Quality = 'low' | 'medium' | 'high';
export interface SceneApi {
  valves: ValveMeta[];
  toggleValve(id: string): boolean;
  focus(pick: Pick): void;
  preset(name: string): void;
  snapshot(): string | null;
}
interface Props {
  asset?: AssetId;
  mode?: 'workspace' | 'design';
  design?: Record<string, any>;
  risks: number[];
  options: ViewOptions;
  flowSpeed: number;
  sensorStatus: Record<string, string>;
  selected: Pick | null;
  onSelect(p: Pick | null): void;
  onValves?(v: ValveMeta[]): void;
  onValveToggle?(id: string, open: boolean): void;
  quality: Quality;
  theme?: 'dark' | 'light';
  markers?: Marker[];
  autoRotate: boolean;
  assetUrl: string | null;
  partRisk?: Record<string, number>;   // imported model: part name -> risk %
  partSel?: string | null;
  onPart?(name: string | null): void;
  onParts?(names: string[]): void;
}

const ASSET_PRESETS: Record<string, Record<string, [number[], number[]]>> = {
  tank: { overview: [[-46, 26, 54], [0, 6, 0]], side: [[0, 10, 70], [0, 8, 0]], top: [[0, 80, 0.01], [0, 0, 0]], shell: [[-14, 10, 24], [0, 9, 0]], roof: [[-18, 26, 20], [0, 14, 0]], floor: [[-10, 2, 22], [0, 1, 0]] },
  turbine: { overview: [[-52, 34, 68], [2, 22, 0]], side: [[0, 28, 80], [0, 26, 0]], top: [[0, 90, 0.01], [0, 0, 0]], nacelle: [[-14, 34, 16], [1, 29, 0]], rotor: [[-10, 28, 34], [4, 28, 0]], tower: [[-20, 8, 22], [0, 12, 0]] },
  dam: { overview: [[62, 46, 66], [6, 8, -2]], side: [[14, 14, 96], [14, 10, 0]], top: [[14, 110, 0.01], [14, 0, 0]], crest: [[0, 32, 28], [8, 25, 0]], spillway: [[44, 12, 20], [18, 9, -8]], toe: [[44, 8, 34], [22, 2, 0]] },
  vessel: { overview: [[34, 24, 50], [0, 11, 0]], side: [[0, 12, 64], [0, 11, 0]], top: [[0, 70, 0.01], [0, 0, 0]], head: [[10, 22, 16], [0, 17, 0]], nozzle: [[16, 14, 14], [6, 12, 0]], skirt: [[12, 4, 18], [0, 3, 0]] },
  bridge: { overview: [[-52, 26, 70], [0, 5, 0]], side: [[0, 10, 80], [0, 7, 0]], top: [[0, 90, 0.01], [0, 8, 0]], crown: [[-16, 9, 34], [0, 10, 0]], abutment: [[-46, 10, 18], [-26, 4, 0]], under: [[-18, -1, 36], [0, 8, 0]] },
  engine: { overview: [[19, 13, 30], [-1.5, 4.5, 0]], side: [[0, 6, 30], [0, 3.5, 0]], top: [[0, 42, 0.01], [-1, 2, 0]], block: [[8, 10, 17], [0, 3.5, 0]], turbo: [[-17, 12, 12], [-8, 6, -2]], radiator: [[-24, 7, 10], [-12, 3, 0]] },
};
const PRESETS: Record<string, [number[], number[]]> = {
  overview: [[-10, 30, 50], [-4, 1, 0]],
  top: [[-4, 104, 0.01], [-4, 0, 0]],
  section: [[-4, 3, 74], [-4, 0, 0]],
  pump: [[-62, 16, 28], [-44, 4, -1]],
  branch: [[26, 17, 30], [12, 0, 4]],
  valves: [[-6, 11, 16], [0, 0, 1]],
};

const SceneView = forwardRef<SceneApi, Props>(function SceneView(props, ref) {
  const host = useRef<HTMLDivElement>(null);
  const live = useRef(props); live.current = props;
  const state = useRef<{ net: Net | null; fly: (pos: THREE.Vector3, tgt: THREE.Vector3, d?: number) => void; snapshot: () => string | null; setAsset: (u: string | null) => void; paintParts: () => void; rebuild: (d: any) => void; setMarkers: (m: Marker[]) => void }>({
    net: null, fly: () => {}, snapshot: () => null, setAsset: () => {}, paintParts: () => {}, rebuild: () => {}, setMarkers: () => {},
  });

  useImperativeHandle(ref, () => ({
    get valves() { return state.current.net?.valves ?? []; },
    toggleValve(id: string) { const open = state.current.net?.toggleValve(id) ?? true; live.current.onValveToggle?.(id, open); return open; },
    focus(p: Pick) {
      const net = state.current.net; if (!net) return;
      const box = new THREE.Box3();
      if (p.kind === 'segment') { const s = net.segments.find((x) => x.id === p.id); if (!s) return; box.setFromObject(s.mesh); }
      else { const v = net.valves.find((x) => x.id === p.id); const sn = net.sensors.find((x) => x.id === p.id); const o = v?.group ?? sn?.led.parent; if (!o) return; box.setFromObject(o); }
      const c = box.getCenter(new THREE.Vector3()); const size = box.getSize(new THREE.Vector3()).length();
      const dist = Math.max(9, size * 1.6);
      state.current.fly(c.clone().add(new THREE.Vector3(dist * 0.45, dist * 0.6, dist * 0.8)), c);
    },
    preset(name) { const set = ASSET_PRESETS[live.current.asset ?? 'pipeline'] ?? PRESETS; const [p, t] = set[name] ?? set.overview; const sc = (state.current.net as any)?.scale ?? 1; state.current.fly(new THREE.Vector3().fromArray(p).multiplyScalar(sc), new THREE.Vector3().fromArray(t).multiplyScalar(sc)); },
    snapshot() { return state.current.snapshot(); },
  }));

  useEffect(() => {
    const el = host.current!;
    const light = live.current.theme === 'light'; const q = live.current.quality; const assetId = live.current.asset ?? 'pipeline';
    const renderer = new THREE.WebGLRenderer({ antialias: q !== 'low', powerPreference: 'high-performance', preserveDrawingBuffer: false });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, q === 'high' ? 1.75 : q === 'medium' ? 1.25 : 1));
    renderer.shadowMap.enabled = q === 'high'; renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = light ? 0.95 : 1.05;
    renderer.localClippingEnabled = true;
    renderer.domElement.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;outline:none;animation:canvasIn .8s ease both';
    el.appendChild(renderer.domElement);
    const labels = new CSS2DRenderer(); labels.domElement.style.cssText = 'position:absolute;inset:0;pointer-events:none;overflow:hidden'; el.appendChild(labels.domElement);

    const scene = new THREE.Scene();
    const BG = light ? '#efe7d8' : '#0c0c0d';
    scene.background = new THREE.Color(BG);
    scene.fog = new THREE.Fog(BG, 110, 300);
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture; scene.environment = envTex; scene.environmentIntensity = light ? 0.95 : 0.5;

    const camera = new THREE.PerspectiveCamera(38, 1, 0.5, 600);
    const P0 = (ASSET_PRESETS[assetId] ?? PRESETS).overview; camera.position.fromArray(P0[0]);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.fromArray(P0[1]); controls.enableDamping = true; controls.dampingFactor = 0.07; controls.minDistance = 5; controls.maxDistance = 170; controls.maxPolarAngle = Math.PI * 0.499;
    controls.autoRotateSpeed = 0.5;

    // lights
    scene.add(new THREE.HemisphereLight(light ? '#ffffff' : '#aab2c0', light ? '#d6c9b0' : '#2a1c10', light ? 0.9 : 0.45));
    const sun = new THREE.DirectionalLight(light ? '#fff3dc' : '#ffe9d2', light ? 2.2 : 2.6); sun.position.set(-30, 62, 40);
    sun.castShadow = q !== 'low'; sun.shadow.mapSize.set(q === 'high' ? 4096 : 2048, q === 'high' ? 4096 : 2048);
    Object.assign(sun.shadow.camera, { left: -75, right: 75, top: 60, bottom: -60, near: 10, far: 180 }); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.06; sun.shadow.radius = 3;
    scene.add(sun);
    const fill = new THREE.DirectionalLight(light ? '#e4dccb' : '#7f96c8', light ? 0.6 : 0.55); fill.position.set(40, 20, -40); scene.add(fill);
    const warm = new THREE.PointLight('#d8b24a', light ? 0 : 90, 55, 1.8); warm.position.set(-30, 6, 12); scene.add(warm);
    const warm2 = new THREE.PointLight('#e6c862', light ? 0 : 70, 50, 1.8); warm2.position.set(22, 7, -12); scene.add(warm2);

    // display plinth under the soil block
    const [pc, pg] = [document.createElement('canvas'), null as CanvasRenderingContext2D | null];
    pc.width = pc.height = 512; const ctx = pc.getContext('2d')!; const grd = ctx.createRadialGradient(256, 256, 0, 256, 256, 256);
    grd.addColorStop(0, light ? 'rgba(255,253,248,1)' : 'rgba(52,50,46,1)'); grd.addColorStop(0.6, light ? 'rgba(234,225,207,0.9)' : 'rgba(26,25,23,0.9)'); grd.addColorStop(1, light ? 'rgba(239,231,216,0)' : 'rgba(12,12,13,0)'); ctx.fillStyle = grd; ctx.fillRect(0, 0, 512, 512); void pg;
    const plinthTex = new THREE.CanvasTexture(pc); plinthTex.colorSpace = THREE.SRGBColorSpace;
    const plinth = new THREE.Mesh(new THREE.PlaneGeometry(330, 330), new THREE.MeshStandardMaterial({ map: plinthTex, transparent: true, roughness: 0.4, metalness: 0.5 }));
    plinth.rotation.x = -Math.PI / 2; plinth.position.set(-8, assetId === 'pipeline' ? -7.0 : assetId === 'bridge' ? -9.5 : assetId === 'dam' ? -3.5 : -1.2, 0); plinth.receiveShadow = true; scene.add(plinth);

    const mode = live.current.mode ?? 'workspace';
    const mk = (d: any): Net => (mode === 'design' && assetId === 'pipeline' ? (buildPipeSection(d) as unknown as Net) : assetId === 'bridge' ? buildBridge(d) : assetId === 'engine' ? buildEngine(d) : assetId === 'tank' ? buildTank(d) : assetId === 'turbine' ? buildTurbine(d) : assetId === 'dam' ? buildDam(d) : assetId === 'vessel' ? buildVessel(d) : buildNetwork(d));
    let net: Net = mk(live.current.design); state.current.net = net; scene.add(net.root);
    const frameOf = (n: Net) => (n as any).frame as [number[], number[]] | undefined;
    { const fr = frameOf(net); if (fr) { camera.position.fromArray(fr[0]); controls.target.fromArray(fr[1]); } }
    let markerObjs: THREE.Object3D[] = [];
    const clearMarkers = () => { markerObjs.forEach((o) => { (o as any).element?.remove(); o.parent?.remove(o); }); markerObjs = []; };
    state.current.setMarkers = (ms) => {
      clearMarkers();
      for (const m of ms) {
        const sg = net.segments.find((x: any) => x.id === m.id); if (!sg) continue;
        const box = new THREE.Box3().setFromObject(sg.mesh); if (box.isEmpty()) continue;
        const c = box.getCenter(new THREE.Vector3()); c.y = box.max.y + (assetId === 'pipeline' ? 2.2 : 1.6);
        const div = document.createElement('div'); div.className = `dmg ${m.tone}`; const dot = document.createElement('i'); const tx = document.createElement('b'); tx.textContent = m.text; div.append(dot, tx);
        const o = new CSS2DObject(div); o.position.copy(c); scene.add(o); markerObjs.push(o);
      }
    };
    state.current.rebuild = (d) => {
      net.root.traverse((o) => { const el = (o as any).element as HTMLElement | undefined; if (el && (o as any).isCSS2DObject) el.remove(); });
      scene.remove(net.root); net.dispose(); net = mk(d); state.current.net = net; scene.add(net.root);
      net.root.traverse((o) => { if ((o as THREE.Mesh).isMesh && q === 'low') o.castShadow = false; });
      net.setOptions(live.current.options); net.setRisks(live.current.risks); live.current.onValves?.(net.valves); state.current.setMarkers(live.current.markers ?? []);
      const fr = frameOf(net); if (fr) state.current.fly(new THREE.Vector3().fromArray(fr[0]), new THREE.Vector3().fromArray(fr[1]), 0.9);
    };
    net.root.traverse((o) => { if ((o as THREE.Mesh).isMesh && q === 'low') { o.castShadow = false; } });
    live.current.onValves?.(net.valves);
    net.setOptions(live.current.options); net.setRisks(live.current.risks);

    // halo for selection
    const halo = new THREE.Box3Helper(new THREE.Box3(), new THREE.Color(light ? '#a8740a' : '#e6c862')); halo.visible = false; scene.add(halo);
    const haloBox = new THREE.Box3();

    // custom asset slot
    const assetRoot = new THREE.Group(); scene.add(assetRoot);
    let assetKey: string | null = null;
    state.current.setAsset = (url) => {
      if (url === assetKey) return; assetKey = url;
      assetRoot.traverse((o) => { const m = o as THREE.Mesh; m.geometry?.dispose?.(); });
      assetRoot.clear(); net.root.visible = !url;
      if (!url) return;
      new GLTFLoader().load(url, (g) => {
        if (assetKey !== url) return;
        const b = new THREE.Box3().setFromObject(g.scene); const sz = b.getSize(new THREE.Vector3()); const sc = 40 / Math.max(sz.x, sz.y, sz.z, 0.001);
        g.scene.scale.setScalar(sc); const b2 = new THREE.Box3().setFromObject(g.scene); const c = b2.getCenter(new THREE.Vector3());
        g.scene.position.set(-c.x, -b2.min.y + 0.1, -c.z); g.scene.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
        assetRoot.add(g.scene);
        const seen = new Map<string, number>();
        g.scene.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh) return; let n = (m.name || m.parent?.name || 'Part').trim() || 'Part'; const k = seen.get(n) ?? 0; seen.set(n, k + 1); if (k) n = `${n} ${k + 1}`; m.userData.partName = n; m.material = Array.isArray(m.material) ? m.material.map((x) => x.clone()) : (m.material as THREE.Material).clone(); m.userData.baseEm = ((m.material as any).emissive as THREE.Color | undefined)?.clone(); });
        live.current.onParts?.([...new Set([...seen.keys()].flatMap((n, i) => { const c = seen.get(n)!; return c > 1 ? Array.from({ length: c }, (_, j) => (j ? `${n} ${j + 1}` : n)) : [n]; }))]);
        state.current.paintParts();
      }, undefined, () => { net.root.visible = true; });
    };
    const warnC = new THREE.Color('#ffb020'), critC = new THREE.Color('#ff3b30'), okC = new THREE.Color('#3ecf8e');
    state.current.paintParts = () => {
      const risk = live.current.partRisk ?? {}, sel = live.current.partSel;
      assetRoot.traverse((o) => {
        const m = o as THREE.Mesh; if (!m.isMesh) return; const mat = m.material as THREE.MeshStandardMaterial; if (!mat?.emissive) return;
        const n = m.userData.partName as string, r = risk[n];
        if (r == null) { mat.emissive.copy(m.userData.baseEm ?? new THREE.Color(0)); mat.emissiveIntensity = n === sel ? 0.5 : 1; if (n === sel) mat.emissive.set('#c9a227'); return; }
        mat.emissive.copy(r >= 70 ? critC : r >= 45 ? warnC : okC); mat.emissiveIntensity = (n === sel ? 0.9 : 0.35) + Math.min(r, 100) / 250;
      });
    };
    state.current.setAsset(live.current.assetUrl);

    // post
    let composer: EffectComposer | null = null; let bloom: UnrealBloomPass | null = null;
    const setSize = () => {
      const w = el.clientWidth || 800, h = el.clientHeight || 600;
      renderer.setSize(w, h, false); labels.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix(); composer?.setSize(w, h);
    };
    if (q !== 'low' && !light) {
      const rt = new THREE.WebGLRenderTarget(10, 10, { type: THREE.HalfFloatType, samples: q === 'high' ? 4 : 0 });
      composer = new EffectComposer(renderer, rt); composer.addPass(new RenderPass(scene, camera));
      bloom = new UnrealBloomPass(new THREE.Vector2(512, 512), q === 'high' ? 0.42 : 0.3, 0.7, 0.9); bloom.enabled = !light; composer.addPass(bloom); composer.addPass(new OutputPass());
    }
    setSize(); const ro = new ResizeObserver(setSize); ro.observe(el);

    // camera tween
    let tween: { p0: THREE.Vector3; t0: THREE.Vector3; p1: THREE.Vector3; t1: THREE.Vector3; k: number; d: number } | null = null;
    state.current.fly = (pos, tgt, d = 1.3) => { tween = { p0: camera.position.clone(), t0: controls.target.clone(), p1: pos, t1: tgt, k: 0, d }; };
    const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

    // picking
    const ray = new THREE.Raycaster(); const ndc = new THREE.Vector2(); let down: [number, number] | null = null; let hover: string | null = null;
    const findPick = (e: PointerEvent): Pick | null => {
      const r = renderer.domElement.getBoundingClientRect(); ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
      ray.setFromCamera(ndc, camera);
      const hits = ray.intersectObjects(net.pickables.filter((o) => o.visible), true);
      for (const h of hits) { let o: THREE.Object3D | null = h.object; while (o) { if (o.userData.pick) return o.userData.pick as Pick; o = o.parent; } }
      return null;
    };
    const onDown = (e: PointerEvent) => { down = [e.clientX, e.clientY]; };
    const onUp = (e: PointerEvent) => {
      if (!down) return; const moved = Math.hypot(e.clientX - down[0], e.clientY - down[1]); down = null;
      if (moved > 5) return;
      if (assetRoot.children.length && live.current.onPart) {
        const r = renderer.domElement.getBoundingClientRect(); ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); ray.setFromCamera(ndc, camera);
        const h = ray.intersectObject(assetRoot, true).find((x) => x.object.userData.partName); live.current.onPart(h ? (h.object.userData.partName as string) : null); return;
      }
      live.current.onSelect(findPick(e));
    };
    const onMove = (e: PointerEvent) => { const p = findPick(e); const k = p ? p.kind + p.id : null; if (k !== hover) { hover = k; renderer.domElement.style.cursor = p ? 'pointer' : 'grab'; } };
    const onDbl = (e: PointerEvent) => { const p = findPick(e); if (p && p.kind === 'valve') { const open = net.toggleValve(p.id); live.current.onValveToggle?.(p.id, open); } };
    renderer.domElement.addEventListener('pointerdown', onDown); renderer.domElement.addEventListener('pointerup', onUp);
    renderer.domElement.addEventListener('pointermove', onMove); renderer.domElement.addEventListener('dblclick', onDbl as unknown as EventListener);

    state.current.snapshot = () => { (composer ?? { render: () => renderer.render(scene, camera) }).render(0.016); labels.render(scene, camera); return renderer.domElement.toDataURL('image/png'); };

    let raf = 0; const clock = new THREE.Clock(); let t = 0; let visible = true;
    const io = new IntersectionObserver(([en]) => { visible = en.isIntersecting; }); io.observe(el);
    const loop = () => {
      raf = requestAnimationFrame(loop);
      if (!visible || document.hidden) return;
      const dt = Math.min(clock.getDelta(), 0.1); t += dt; const p = live.current;
      if (tween) { tween.k += dt / tween.d; const k = ease(Math.min(1, tween.k)); camera.position.lerpVectors(tween.p0, tween.p1, k); controls.target.lerpVectors(tween.t0, tween.t1, k); if (tween.k >= 1) tween = null; }
      controls.autoRotate = p.autoRotate && !tween; controls.update();
      net.update(t, dt, p.flowSpeed, p.sensorStatus, p.risks);
      if (p.selected) {
        const s = p.selected; let obj: THREE.Object3D | undefined;
        if (s.kind === 'segment') obj = net.segments.find((x) => x.id === s.id)?.mesh;
        else if (s.kind === 'sensor') obj = net.sensors.find((x) => x.id === s.id)?.led.parent ?? undefined;
        else obj = net.valves.find((x) => x.id === s.id)?.group;
        if (obj) { haloBox.setFromObject(obj); haloBox.expandByScalar(0.18); (halo as unknown as { box: THREE.Box3 }).box.copy(haloBox); halo.visible = true; } else halo.visible = false;
        net.select(s.kind === 'segment' ? s.id : null);
      } else { halo.visible = false; net.select(null); }
      warm.intensity = 90 + Math.sin(t * 1.3) * 8;
      (composer ?? { render: () => renderer.render(scene, camera) }).render(dt);
      labels.render(scene, camera);
    };
    loop();

    return () => {
      cancelAnimationFrame(raf); ro.disconnect(); io.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onDown); renderer.domElement.removeEventListener('pointerup', onUp);
      renderer.domElement.removeEventListener('pointermove', onMove); renderer.domElement.removeEventListener('dblclick', onDbl as unknown as EventListener);
      clearMarkers(); controls.dispose(); net.dispose(); envTex.dispose(); pmrem.dispose(); plinthTex.dispose(); composer?.dispose(); bloom?.dispose(); renderer.dispose();
      el.removeChild(renderer.domElement); el.removeChild(labels.domElement); state.current.net = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [props.quality, props.asset, props.mode, props.theme]);

  const dKey = JSON.stringify(props.design ?? {}); const lastKey = useRef(dKey);
  useEffect(() => { if (lastKey.current === dKey) return; lastKey.current = dKey; state.current.rebuild(props.design); }, [dKey]); // eslint-disable-line react-hooks/exhaustive-deps
  const mKey = JSON.stringify(props.markers ?? []);
  useEffect(() => { const t = window.setTimeout(() => state.current.setMarkers(props.markers ?? []), 60); return () => clearTimeout(t); }, [mKey, props.asset, props.mode, props.theme, props.quality]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { lastKey.current = dKey; }, [props.asset, props.mode]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { state.current.net?.setOptions(props.options); }, [props.options]);
  useEffect(() => { state.current.net?.setRisks(props.risks); }, [props.risks]);
  useEffect(() => { state.current.setAsset(props.assetUrl); }, [props.assetUrl]);
  const prKey = JSON.stringify(props.partRisk ?? {}) + (props.partSel ?? '');
  useEffect(() => { state.current.paintParts(); }, [prKey]);
  void GROUND;
  return <div ref={host} className="scene-host" />;
});
export default SceneView;
