import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ASSET_IDS, useStore, type AssetId } from './store';
import { useCloud } from './cloud';
import { ICON, NAME, TITLE } from './icons';
import { RUN_CACHE, onCache, prefetchAll } from './prefetch';

const ids = ASSET_IDS as AssetId[]; const N = ids.length;
const col = (h: number) => (h >= 85 ? '#3ecf8e' : h >= 65 ? '#ffb020' : '#ff3b30');
const wrap = (x: number) => ((((x + N / 2) % N) + N) % N) - N / 2;
const mod = (x: number) => ((x % N) + N) % N;
const SHOW_ON = new Set(['dashboard', 'design', 'workspace', 'real', 'simulation', 'forecast', 'sensors', 'reports', 'history']);
const TABS = ['Models', '3D view', 'Risk', 'Alerts', 'Actions'];
const FORECAST_AT = 70; // a part is flagged when its forecast risk reaches this %

interface Alert { key: string; a: number; part: number; name: string; kind: 'sensor' | 'forecast'; risk: number; src: string }
interface Info { parts: { id: string; name: string; now: number; end: number }[]; alerts: Alert[] }
const last = (s: any) => (s?.risk_series?.length ? s.risk_series[s.risk_series.length - 1] : s?.risk ?? 0);

/** The four parts that matter most for one model, plus the alerts raised on them. */
function infoFor(i: number, r: any, open: any[]): Info {
  const segs: any[] = r?.segments ?? [];
  const hot = new Set(open.filter((x) => x.level === 'alarm' || x.level === 'warn').map((x) => x.segment));
  const rank = [...segs].sort((a, b) => (hot.has(b.id) ? 1e3 : 0) + last(b) - ((hot.has(a.id) ? 1e3 : 0) + last(a))).slice(0, 4);
  const parts = rank.map((s) => ({ id: s.id, name: s.name, now: s.risk ?? 0, end: last(s) }));
  const alerts: Alert[] = [];
  parts.forEach((p, k) => {
    const al = open.find((x) => x.segment === p.id && (x.level === 'alarm' || x.level === 'warn'));
    if (al) alerts.push({ key: `${i}:${p.id}:s`, a: i, part: k, name: p.name, kind: 'sensor', risk: Math.round(Math.max(p.now, al.level === 'alarm' ? 60 : 40)), src: `Sensor ${al.sensor_id}` });
    else if (p.end >= FORECAST_AT) alerts.push({ key: `${i}:${p.id}:f`, a: i, part: k, name: p.name, kind: 'forecast', risk: Math.round(p.end), src: `Forecast, ${Math.round(p.end)}% by the end of the horizon` });
  });
  return { parts, alerts };
}

/** Dynamic island: model switcher that also shows damage alerts, a 3D view, risk and quick actions. */
export default function Island({ page }: { page: string }) {
  const { asset, setAsset, result, settings, alerts: stored, run, params } = useStore();
  const cloud = useCloud();
  const style = settings.switcher; const idx = Math.max(0, ids.indexOf(asset));
  const [open, setOpen] = useState(false); const [pane, setPane] = useState(0); const [focus, setFocus] = useState(idx); const [, tick] = useState(0);
  const [peek, setPeek] = useState<Alert | null>(null); const [toast, setToast] = useState('');
  const rot = useRef(idx); const nodes = useRef<(HTMLDivElement | null)[]>([]); const stage = useRef<HTMLDivElement>(null); const box = useRef<HTMLDivElement>(null);
  const vp = useRef<HTMLDivElement>(null); const cv = useRef<HTMLCanvasElement>(null); const chips = useRef<HTMLDivElement>(null);
  const show = SHOW_ON.has(page);
  const mini = useRef<any>(null); const raf = useRef(0); const idle = useRef(0); const closeT = useRef(0); const peekT = useRef(0);
  const [miniReady, setMiniReady] = useState(0);
  const drag = useRef<{ x: number; r: number; moved: number; t: number; v: number } | null>(null);
  const vdrag = useRef<{ x: number; y: number; done: boolean } | null>(null);
  const openRef = useRef(false); openRef.current = open; const paneRef = useRef(0); paneRef.current = pane; const styleRef = useRef(style); styleRef.current = style;
  const seen = useRef<Set<string> | null>(null);

  useEffect(() => { prefetchAll(ids); return onCache(() => tick((n) => n + 1)); }, []);
  const health = (i: number) => (ids[i] === asset && result?.kpis ? result.kpis.health_index : RUN_CACHE[ids[i]]?.kpis?.health_index);

  // alerts for every model: sensor alarms (current model) and forecast risks
  const openStored = useMemo(() => (stored ?? []).filter((x: any) => x.status === 'open' && String(x.sensor_id ?? '').startsWith(`${asset}:`)), [stored, asset]);
  const infos = ids.map((id, i) => { const r = id === asset ? (result ?? RUN_CACHE[id]) : RUN_CACHE[id]; return infoFor(i, r, id === asset ? openStored : []); });
  const all = infos.flatMap((x) => x.alerts).sort((a, b) => (b.kind === 'sensor' ? 1 : 0) - (a.kind === 'sensor' ? 1 : 0) || b.risk - a.risk);
  const allKey = all.map((x) => x.key).join('|');
  const cur = infos[idx]; const mine = cur.alerts;

  useEffect(() => { seen.current = null; }, [asset]);
  // auto-peek for an alert that has just appeared on the model you are looking at
  useEffect(() => {
    const keys = new Set(all.map((x) => x.key));
    if (seen.current === null) { if (result) seen.current = keys; return; }
    const fresh = all.filter((x) => !seen.current!.has(x.key)); seen.current = keys;
    const hit = fresh.find((x) => x.a === idx); if (!hit || openRef.current) return;
    setPeek(hit); clearTimeout(peekT.current); peekT.current = window.setTimeout(() => setPeek(null), 2000);
  }, [allKey, asset]); // eslint-disable-line react-hooks/exhaustive-deps

  const layout = useCallback(() => {
    const carousel = styleRef.current === 'carousel'; const w = Math.min(680, innerWidth * 0.94) - 40; const sp = Math.min(130, w / 5);
    for (let i = 0; i < N; i++) {
      const el = nodes.current[i]; if (!el) continue; const o = wrap(i - rot.current); const ab = Math.abs(o);
      if (carousel) {
        el.style.transform = `translate3d(${o * sp}px,0,${-ab * 90}px) rotateY(${-o * 24}deg) scale(${1 - ab * 0.07})`;
        el.style.opacity = String(Math.max(0, 1 - ab * 0.3)); el.style.zIndex = String(10 - Math.round(ab * 2)); el.style.pointerEvents = ab > 2.6 ? 'none' : 'auto';
      } else {
        const th = Math.sign(o) * Math.PI * Math.pow(ab / (N / 2), 1.25), c = Math.cos(th), d = (1 + c) / 2; const rx = Math.min(w * 0.36, 225);
        el.style.transform = `translate3d(${Math.sin(th) * rx}px,${52 - (1 - c) * 58}px,0) scale(${0.5 + 0.5 * d})`;
        el.style.opacity = String(0.25 + 0.75 * d); el.style.zIndex = String(Math.round(c * 10) + 10); el.style.pointerEvents = 'auto';
      }
    }
    const f = mod(Math.round(rot.current)); setFocus((o) => (o === f ? o : f));
  }, []);
  useLayoutEffect(() => { layout(); }, [layout, style, open, pane]);
  const sched = useCallback(() => { if (!raf.current) raf.current = requestAnimationFrame(() => { raf.current = 0; layout(); }); }, [layout]);

  const commit = useCallback((k: number) => { const a = ids[mod(k)]; if (a !== asset) setAsset(a); }, [asset, setAsset]);
  const settle = useCallback((target: number, then?: () => void) => {
    cancelAnimationFrame(raf.current); raf.current = 0;
    const step = () => { const d = target - rot.current; if (Math.abs(d) < 0.003) { rot.current = target; layout(); then?.(); return; } rot.current += d * 0.34; layout(); raf.current = requestAnimationFrame(step); };
    raf.current = requestAnimationFrame(step);
  }, [layout]);
  const snapAndPick = useCallback(() => { const t = Math.round(rot.current); settle(t, () => commit(t)); }, [settle, commit]);
  useEffect(() => { if (!drag.current) { const t = rot.current + wrap(idx - rot.current); settle(t); } }, [idx]); // eslint-disable-line react-hooks/exhaustive-deps

  const go = useCallback((p: number) => setPane(Math.max(0, Math.min(4, p))), []);
  const doOpen = useCallback((v: boolean) => {
    if (v === openRef.current) return; setOpen(v);
    if (v) { clearTimeout(peekT.current); setPeek(null); setPane(0); } else window.setTimeout(() => { if (!openRef.current) setPane(0); }, 350);
  }, []);

  // 3D view (created the first time the island opens)
  useEffect(() => {
    if (!show) { mini.current?.dispose?.(); mini.current = null; return undefined; }  // the canvas is removed on other pages: drop the old renderer
    if (!open || !cv.current) return undefined;
    let dead = false;
    if (!mini.current) import('./three/mini').then(({ mount }) => {  // the 3D library is fetched only when the island's 3D view is first needed
      if (dead || mini.current || !cv.current) return;
      try { const m = mount(cv.current); mini.current = m; m.setTheme(settings.theme === 'light'); m.setAsset(asset); setMiniReady((n) => n + 1); } catch { mini.current?.dispose?.(); mini.current = null; }
    }).catch(() => {});
    const c = cv.current; let ro: ResizeObserver | undefined; if (typeof ResizeObserver !== 'undefined') { ro = new ResizeObserver(() => mini.current?.resize()); ro.observe(c); }
    return () => { dead = true; ro?.disconnect(); }; // eslint-disable-next-line
  }, [open, show]);
  useEffect(() => () => mini.current?.dispose?.(), []);
  useEffect(() => { mini.current?.setAsset(asset); }, [asset, miniReady]);
  useEffect(() => { mini.current?.setTheme(settings.theme === 'light'); }, [settings.theme, miniReady]);
  useEffect(() => { mini.current?.pause(!(open && pane === 1)); if (open && pane === 1) setTimeout(() => mini.current?.resize(), 80); if (!(open && pane === 1)) mini.current?.focus(-1); }, [open, pane, show, miniReady]);
  useEffect(() => { mini.current?.setState(cur.parts.map((_, k) => { const m = mine.find((x) => x.part === k); return m ? (m.kind === 'sensor' ? 2 : 1) : 0; })); }, [asset, allKey, result, open, show, miniReady]); // eslint-disable-line
  useEffect(() => {
    if (!open || pane !== 1) return; const t = window.setInterval(() => {
      chips.current?.querySelectorAll<HTMLElement>('.ichip').forEach((c) => { const s = mini.current?.screen(+(c.dataset.c ?? 0)); if (!s) return; c.style.left = `${s.x}px`; c.style.top = `${s.y}px`; c.style.opacity = s.front ? '1' : '0.35'; });
    }, 50); return () => clearInterval(t);
  }, [open, pane]);

  // open near the top centre (pointer), tap on touch, close when you move away
  useEffect(() => {
    const move = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return; const r = box.current?.getBoundingClientRect(); const cx = innerWidth / 2;
      const near = e.clientY < 56 && Math.abs(e.clientX - cx) < 230;
      const inside = !!r && e.clientX > r.left - 24 && e.clientX < r.right + 24 && e.clientY < r.bottom + 28;
      if (near || (openRef.current && inside)) { clearTimeout(closeT.current); closeT.current = 0; if (!openRef.current) doOpen(true); }
      else if (openRef.current && !drag.current && !closeT.current) closeT.current = window.setTimeout(() => { closeT.current = 0; doOpen(false); }, 280);
    };
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') doOpen(false); if (!openRef.current) return;
      if (e.key === 'ArrowDown') go(paneRef.current + 1); if (e.key === 'ArrowUp') go(paneRef.current - 1);
      if (paneRef.current === 0 && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) { const t = Math.round(rot.current) + (e.key === 'ArrowRight' ? 1 : -1); settle(t, () => commit(t)); }
    };
    const outside = (e: PointerEvent) => { if (openRef.current && box.current && !box.current.contains(e.target as Node)) doOpen(false); };
    addEventListener('pointerdown', outside); addEventListener('pointermove', move, { passive: true }); addEventListener('keydown', key);
    return () => { removeEventListener('pointermove', move); removeEventListener('pointerdown', outside); removeEventListener('keydown', key); };
  }, [settle, commit, doOpen, go]);

  // two-finger swipe: left/right turns the model ring, up/down changes page
  useEffect(() => {
    if (!show) return undefined;
    // One swipe = one page. A touchpad keeps sending small "momentum" events after the fingers lift, so the lock must not wait for
    // silence: a new swipe is told apart by a pause, a change of direction, or the strength rising again after it had died down.
    let acc = 0, locked = false, peak = 0, valley = 0, lastDir = 0, lastT = 0;
    const wheel = (e: WheelEvent) => {
      if (!openRef.current) return;  // closed pill: let the page scroll normally
      const r = box.current?.getBoundingClientRect(); if (!r) return;
      const onIsland = e.clientX > r.left - 24 && e.clientX < r.right + 24 && e.clientY > r.top - 8 && e.clientY < r.bottom + 24;
      const inTopZone = e.clientY < 56 && Math.abs(e.clientX - innerWidth / 2) < 230;
      if (!onIsland && !inTopZone) return;
      e.preventDefault(); const u = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 400 : 1; const dX = e.deltaX * u, dY = e.deltaY * u; const ax = Math.abs(dX), ay = Math.abs(dY);
      if (paneRef.current === 0 && ax > ay) { cancelAnimationFrame(raf.current); raf.current = 0; rot.current += dX / 75; sched(); clearTimeout(idle.current); idle.current = window.setTimeout(snapAndPick, 110); return; }
      if (ay <= ax) return;
      const now = performance.now(), dir = Math.sign(dY);
      if (locked) {
        peak = Math.max(peak, ay); valley = Math.min(valley, ay);
        const pause = now - lastT > 140, flipped = dir !== lastDir, risen = valley < peak * .5 && ay > valley * 2 + 6;
        if (pause || flipped || risen) { locked = false; acc = 0; }
        else { valley = Math.min(valley, ay); lastT = now; lastDir = dir; return; }
      }
      if (now - lastT > 200 || dir !== lastDir) acc = 0;
      lastT = now; lastDir = dir; acc += dY;
      if (Math.abs(acc) > 40) { go(paneRef.current + (acc > 0 ? 1 : -1)); acc = 0; locked = true; peak = ay; valley = ay; }
    };
    addEventListener('wheel', wheel, { passive: false, capture: true }); return () => removeEventListener('wheel', wheel, { capture: true } as any);
  }, [sched, snapAndPick, go, show]);

  const down = (e: React.PointerEvent) => { cancelAnimationFrame(raf.current); raf.current = 0; drag.current = { x: e.clientX, r: rot.current, moved: 0, t: performance.now(), v: 0 }; };
  const moveP = (e: React.PointerEvent) => {
    const d = drag.current; if (!d || e.buttons === 0 && e.pointerType === 'mouse') return; const dx = e.clientX - d.x; d.moved = Math.max(d.moved, Math.abs(dx));
    if (d.moved > 6 && !(e.currentTarget as HTMLElement).hasPointerCapture(e.pointerId)) (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    const now = performance.now(); const nr = d.r - dx / 75; d.v = (nr - rot.current) / Math.max(1, now - d.t) * 16; d.t = now; rot.current = nr; sched();
  };
  const up = () => { const d = drag.current; if (!d) return; drag.current = null; if (d.moved > 6) { const t = Math.round(rot.current + d.v * 5); settle(t, () => commit(t)); } };
  const clickNode = (i: number) => { if ((drag.current?.moved ?? 0) > 6) return; const t = rot.current + wrap(i - rot.current); settle(t, () => commit(t)); };
  // vertical drag (touch or mouse) changes page
  const vDown = (e: React.PointerEvent) => { if ((e.target as HTMLElement).closest('button')) return; vdrag.current = { x: e.clientX, y: e.clientY, done: false }; };
  const vMove = (e: React.PointerEvent) => {
    const v = vdrag.current; if (!v || v.done) return; const dy = e.clientY - v.y;
    if (Math.abs(dy) > 46 && Math.abs(dy) > Math.abs(e.clientX - v.x) && (e.pointerType === 'touch' || e.buttons)) { v.done = true; drag.current = null; go(paneRef.current + (dy < 0 ? 1 : -1)); }
  };

  const note = (t: string) => { setToast(t); setTimeout(() => setToast(''), 1700); };
  const showIn3D = (x: Alert) => { if (x.a !== idx) { setAsset(ids[x.a]); } go(1); setTimeout(() => mini.current?.focus(x.part), 160); };
  const act = async (k: string) => {
    if (k === 'run') { run(params, { notify: true }); note('Simulation running'); }
    if (k === 'ws') { location.hash = '#/workspace'; doOpen(false); }
    if (k === 'save') {
      if (!cloud.user) { cloud.setLoginOpen(true); doOpen(false); return; }
      try { await cloud.saveProject(`${NAME[asset]} ${new Date().toLocaleDateString()}`, asset, params, result?.kpis?.network_risk ?? null); note('Project saved'); } catch { note('Could not save'); }
    }
  };

  if (!SHOW_ON.has(page)) return null;
  const sh = health(focus); const ch = health(idx);
  const ring = (v: number | undefined, cls: string) => <svg viewBox="0 0 100 100"><circle className="t" cx="50" cy="50" r="42" /><circle className="f" cx="50" cy="50" r="42" style={{ stroke: v != null ? col(v) : 'transparent', strokeDasharray: `${((v ?? 0) / 100) * 263.9} 263.9` }} /></svg>;
  const top = [...cur.parts].sort((a, b) => b.end - a.end);
  const ico = (p: string) => <svg viewBox="0 0 24 24"><path d={p} /></svg>;
  return <>
    <div ref={box} className={`island ${style} ${open ? 'open' : ''} ${peek && !open ? 'peek' : ''}`} onPointerEnter={(e) => { if (e.pointerType !== 'touch') { clearTimeout(closeT.current); closeT.current = 0; } }}>
      <button className="ilayer ipill" onClick={() => doOpen(!open)} aria-label="Open the island" aria-expanded={open}>
        <svg viewBox="0 0 120 90" dangerouslySetInnerHTML={{ __html: ICON[asset] }} /><b>{NAME[asset]}</b>
        {ch != null && <span className="ih" style={{ color: col(ch) }}><i style={{ background: col(ch) }} />{Math.round(ch)}</span>}
      </button>
      <button className="ilayer ipeek" onClick={() => doOpen(true)} tabIndex={-1}><span className="bd" /><span className="tx"><b>{peek?.name}</b><span>{peek?.src}</span></span><span className="rk">{peek ? `${peek.risk}% ↑` : ''}</span></button>
      <div className="ibody" aria-hidden={!open}>
        <div className="ivp" ref={vp} onPointerDown={vDown} onPointerMove={vMove} onPointerUp={() => { vdrag.current = null; }} onPointerCancel={() => { vdrag.current = null; }}>
          <div className="itrack" style={{ transform: `translateY(${-pane * 20}%)` }}>
            <div className="ipane">
              <div className="istage" ref={stage} onPointerDown={down} onPointerMove={moveP} onPointerUp={up} onPointerCancel={up}>
                {ids.map((id, i) => { const h = health(i); return <div key={id} ref={(el) => { nodes.current[i] = el; }} className={`inode ${i === idx ? 'cur' : ''}`} onClick={() => clickNode(i)}>
                  <svg viewBox="0 0 120 90" dangerouslySetInnerHTML={{ __html: ICON[id] }} /><span>{NAME[id]}</span>{h != null && <em style={{ color: col(h) }}>{Math.round(h)}</em>}
                  {infos[i].alerts.length > 0 && <i className="ad" />}
                </div>; })}
                {style === 'orbit' && <div className="ihub"><div className="iring">{ring(sh, '')}<b>{sh != null ? Math.round(sh) : '–'}</b></div></div>}
              </div>
              <div className="iinfo"><b>{NAME[ids[focus]]}</b><span>{TITLE[ids[focus]]}</span></div>
              <button className="iarr l" aria-label="Previous model" onClick={() => { const t = Math.round(rot.current) - 1; settle(t, () => commit(t)); }}>&#8249;</button>
              <button className="iarr r" aria-label="Next model" onClick={() => { const t = Math.round(rot.current) + 1; settle(t, () => commit(t)); }}>&#8250;</button>
            </div>
            <div className="ipane i3d"><canvas ref={cv} /><div className="lt"><b>{NAME[asset]}</b><span>{TITLE[asset]}{ch != null ? ` · health ${Math.round(ch)}` : ''}</span></div>
              <div ref={chips}>{mine.slice(0, 3).map((x) => <div key={x.key} data-c={x.part} className={`ichip ${x.kind === 'sensor' ? '' : 'amb'}`}><i />{x.name} · {x.risk}%</div>)}</div></div>
            <div className="ipane"><div className="irisk">
              <div><div className="ibig">{ring(ch, '')}<b>{ch != null ? Math.round(ch) : '–'}</b><small>HEALTH</small></div></div>
              <div><div className="ikp">
                <div><small>Worst part now</small><b>{cur.parts.length ? Math.round(Math.max(...cur.parts.map((p) => p.now))) : 0}%</b></div>
                <div><small>Worst at the end</small><b>{cur.parts.length ? Math.round(Math.max(...cur.parts.map((p) => p.end))) : 0}%</b></div>
                <div><small>Open alerts</small><b style={{ color: mine.length ? '#ff3b30' : 'var(--ok)' }}>{mine.length}</b></div></div>
                {top.map((p) => <div className="ibar" key={p.id}><span>{p.name}</span><span className="b"><i style={{ width: `${Math.min(100, p.end)}%`, background: col(100 - p.end) }} /></span><em>{Math.round(p.end)}%</em></div>)}</div>
            </div></div>
            <div className="ipane"><div className="ilist">
              {all.length === 0 ? <div className="iclear"><div><b>All clear</b>No part needs attention right now.</div></div> :
                all.map((x) => <div className="irow" key={x.key}><span className={`d ${x.kind === 'sensor' ? 's' : 'f'}`} /><div className="nm"><b>{x.name}</b><span>{NAME[ids[x.a]]} · {x.src}</span></div>
                  <span className="rk" style={{ color: x.kind === 'sensor' ? '#ff3b30' : '#ffb020' }}>{x.risk}%</span><button className="ibtn" onClick={() => showIn3D(x)}>Show in 3D</button></div>)}
            </div></div>
            <div className="ipane"><div className="iacts">
              <button className="iact" onClick={() => act('run')}>{ico('M7 4l13 8-13 8z')}Run simulation</button>
              <button className="iact" onClick={() => act('ws')}><svg viewBox="0 0 24 24"><path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z" /><path d="M12 12l8-4.5M12 12v9M12 12L4 7.5" /></svg>Open 3D Workspace</button>
              <button className="iact" onClick={() => act('save')}><svg viewBox="0 0 24 24"><path d="M5 4h11l3 3v13H5z" /><path d="M8 4v5h7V4M8 20v-6h8v6" /></svg>Save project</button>
            </div></div>
          </div>
        </div>
        <div className="itabs">{TABS.map((t, i) => <button key={t} className={i === pane ? 'on' : ''} onClick={() => go(i)}>{t}{i === 3 && all.length > 0 && <span className="n">{all.length}</span>}</button>)}</div>
      </div>
    </div>
    {toast && <div className="itoast">{toast}</div>}
  </>;
}
