import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ASSET_IDS, useStore, type AssetId } from './store';
import { ICON, NAME, TITLE } from './icons';
import { RUN_CACHE, onCache, prefetchAll } from './prefetch';

const ids = ASSET_IDS as AssetId[]; const N = ids.length;
const col = (h: number) => (h >= 85 ? '#3ecf8e' : h >= 65 ? '#ffb020' : '#ff3b30');
const wrap = (x: number) => ((((x + N / 2) % N) + N) % N) - N / 2;
const mod = (x: number) => ((x % N) + N) % N;
const SHOW_ON = new Set(['dashboard', 'design', 'workspace', 'simulation', 'forecast', 'sensors', 'reports', 'history']);

/** Dynamic-island model switcher: a small pill at the top that opens when you go near it. */
export default function Island({ page }: { page: string }) {
  const { asset, setAsset, result, settings } = useStore();
  const style = settings.switcher; const idx = Math.max(0, ids.indexOf(asset));
  const [open, setOpen] = useState(false); const [focus, setFocus] = useState(idx); const [prev, setPrev] = useState<number | null>(null); const [, tick] = useState(0);
  const rot = useRef(idx); const nodes = useRef<(HTMLDivElement | null)[]>([]); const stage = useRef<HTMLDivElement>(null); const box = useRef<HTMLDivElement>(null);
  const raf = useRef(0); const idle = useRef<number>(0); const closeT = useRef<number>(0); const drag = useRef<{ x: number; r: number; moved: number; t: number; v: number } | null>(null);
  const openRef = useRef(false); openRef.current = open; const styleRef = useRef(style); styleRef.current = style;

  useEffect(() => { prefetchAll(ids); return onCache(() => tick((n) => n + 1)); }, []);
  const health = (i: number) => (ids[i] === asset && result?.kpis ? result.kpis.health_index : RUN_CACHE[ids[i]]?.kpis?.health_index);

  const layout = useCallback(() => {
    const carousel = styleRef.current === 'carousel'; const w = Math.min(660, innerWidth * 0.94); const sp = Math.min(130, w / 5);
    for (let i = 0; i < N; i++) {
      const el = nodes.current[i]; if (!el) continue; const o = wrap(i - rot.current); const ab = Math.abs(o);
      if (carousel) {
        el.style.transform = `translate3d(${o * sp}px,0,${-ab * 90}px) rotateY(${-o * 24}deg) scale(${1 - ab * 0.07})`;
        el.style.opacity = String(Math.max(0, 1 - ab * 0.3)); el.style.zIndex = String(10 - Math.round(ab * 2)); el.style.pointerEvents = ab > 2.6 ? 'none' : 'auto';
      } else {
        // ring with the front neighbours pulled in close to the selected model
        const th = Math.sign(o) * Math.PI * Math.pow(ab / (N / 2), 1.25), c = Math.cos(th), d = (1 + c) / 2; const rx = Math.min(w * 0.36, 225);
        el.style.transform = `translate3d(${Math.sin(th) * rx}px,${58 - (1 - c) * 62}px,0) scale(${0.5 + 0.5 * d})`;
        el.style.opacity = String(0.25 + 0.75 * d); el.style.zIndex = String(Math.round(c * 10) + 10); el.style.pointerEvents = 'auto';
      }
    }
    const f = mod(Math.round(rot.current)); setFocus((o) => { if (o !== f) setPrev(null); return o === f ? o : f; });
  }, []);
  useLayoutEffect(() => { layout(); }, [layout, style, open]);
  useEffect(() => { const el = stage.current; if (!el || typeof ResizeObserver === 'undefined') return; const ro = new ResizeObserver(() => layout()); ro.observe(el); return () => ro.disconnect(); }, [layout]);
  const frame = useCallback(() => { raf.current = 0; layout(); }, [layout]);
  const sched = useCallback(() => { if (!raf.current) raf.current = requestAnimationFrame(frame); }, [frame]);

  const commit = useCallback((k: number) => { const a = ids[mod(k)]; if (a !== asset) setAsset(a); }, [asset, setAsset]);
  const settle = useCallback((target: number, then?: () => void) => {
    cancelAnimationFrame(raf.current); raf.current = 0;
    const step = () => { const d = target - rot.current; if (Math.abs(d) < 0.003) { rot.current = target; layout(); then?.(); return; } rot.current += d * 0.34; layout(); raf.current = requestAnimationFrame(step); };
    raf.current = requestAnimationFrame(step);
  }, [layout]);
  const snapAndPick = useCallback(() => { const t = Math.round(rot.current); settle(t, () => commit(t)); }, [settle, commit]);

  // follow the app's current model when it changes elsewhere
  useEffect(() => { if (!drag.current) { const t = rot.current + wrap(idx - rot.current); settle(t); } }, [idx]); // eslint-disable-line react-hooks/exhaustive-deps

  // open when the pointer goes near the top centre
  useEffect(() => {
    const move = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return; const r = box.current?.getBoundingClientRect(); const cx = innerWidth / 2;
      const near = e.clientY < 56 && Math.abs(e.clientX - cx) < 230;
      const inside = !!r && e.clientX > r.left - 24 && e.clientX < r.right + 24 && e.clientY < r.bottom + 28;
      if (near || (openRef.current && inside)) { clearTimeout(closeT.current); closeT.current = 0; if (!openRef.current) setOpen(true); }
      else if (openRef.current && !drag.current && !closeT.current) closeT.current = window.setTimeout(() => { closeT.current = 0; setOpen(false); setPrev(null); }, 260);
    };
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); if (openRef.current && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) { const t = Math.round(rot.current) + (e.key === 'ArrowRight' ? 1 : -1); settle(t, () => commit(t)); } };
    const outside = (e: PointerEvent) => { if (openRef.current && box.current && !box.current.contains(e.target as Node)) { setOpen(false); setPrev(null); } };
    addEventListener('pointerdown', outside);
    addEventListener('pointermove', move, { passive: true }); addEventListener('keydown', key);
    return () => { removeEventListener('pointermove', move); removeEventListener('pointerdown', outside); removeEventListener('keydown', key); };
  }, [settle, commit]);

  // two-finger trackpad / mouse wheel swipe
  useEffect(() => {
    const el = stage.current; if (!el) return;
    const wheel = (e: WheelEvent) => {
      e.preventDefault(); cancelAnimationFrame(raf.current); raf.current = 0;
      const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY * 0.7; rot.current += d / 75; sched();
      clearTimeout(idle.current); idle.current = window.setTimeout(snapAndPick, 110);
    };
    el.addEventListener('wheel', wheel, { passive: false }); return () => el.removeEventListener('wheel', wheel);
  }, [open, sched, snapAndPick]);

  const down = (e: React.PointerEvent) => { cancelAnimationFrame(raf.current); raf.current = 0; drag.current = { x: e.clientX, r: rot.current, moved: 0, t: performance.now(), v: 0 }; };
  const moveP = (e: React.PointerEvent) => {
    const d = drag.current; if (!d || e.buttons === 0 && e.pointerType === 'mouse') return; const dx = e.clientX - d.x; d.moved = Math.max(d.moved, Math.abs(dx));
    if (d.moved > 6 && !(e.currentTarget as HTMLElement).hasPointerCapture(e.pointerId)) (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    const now = performance.now(); const nr = d.r - dx / 75; d.v = (nr - rot.current) / Math.max(1, now - d.t) * 16; d.t = now; rot.current = nr; sched();
  };
  const up = () => { const d = drag.current; if (!d) return; drag.current = null; if (d.moved > 6) { const t = Math.round(rot.current + d.v * 5); settle(t, () => commit(t)); } };
  const clickNode = (i: number) => { if ((drag.current?.moved ?? 0) > 6) return; const t = rot.current + wrap(i - rot.current); settle(t, () => commit(t)); };

  if (!SHOW_ON.has(page)) return null;
  const shown = prev ?? focus; const sr = RUN_CACHE[ids[shown]]; const sh = health(shown);
  const worst = sr?.segments ? [...sr.segments].sort((a: any, b: any) => b.risk_series[b.risk_series.length - 1] - a.risk_series[a.risk_series.length - 1])[0] : null;
  const ch = health(idx);
  return <div ref={box} className={`island ${open ? 'open' : ''} ${style}`} onPointerEnter={(e) => { if (e.pointerType !== 'touch') { clearTimeout(closeT.current); closeT.current = 0; } }}>
    <button className="ipill" onClick={() => setOpen((v) => !v)} aria-label="Switch model" aria-expanded={open}>
      <svg viewBox="0 0 120 90" dangerouslySetInnerHTML={{ __html: ICON[asset] }} /><b>{NAME[asset]}</b>
      {ch != null && <span className="ih" style={{ color: col(ch) }}><i style={{ background: col(ch) }} />{Math.round(ch)}</span>}
    </button>
    <div className="ibody" aria-hidden={!open}>
      <div className="istage" ref={stage} onPointerDown={down} onPointerMove={moveP} onPointerUp={up} onPointerCancel={up}>
        {ids.map((id, i) => { const h = health(i); return <div key={id} ref={(el) => { nodes.current[i] = el; }} className={`inode ${i === idx ? 'cur' : ''}`} onClick={() => clickNode(i)} onPointerEnter={(e) => { if (e.pointerType === 'mouse') setPrev(i); }} onPointerLeave={() => setPrev(null)}>
          <svg viewBox="0 0 120 90" dangerouslySetInnerHTML={{ __html: ICON[id] }} /><span>{NAME[id]}</span>{h != null && <em style={{ color: col(h) }}>{Math.round(h)}</em>}
        </div>; })}
        {style === 'orbit' && <div className="ihub"><div className="iring"><svg viewBox="0 0 100 100"><circle className="t" cx="50" cy="50" r="42" /><circle className="f" cx="50" cy="50" r="42" style={{ stroke: sh != null ? col(sh) : 'transparent', strokeDasharray: `${((sh ?? 0) / 100) * 263.9} 263.9` }} /></svg><b>{sh != null ? Math.round(sh) : '–'}</b></div></div>}
      </div>
      <div className="iinfo"><b>{NAME[ids[shown]]}</b><span>{TITLE[ids[shown]]}{worst ? ` · most at risk: ${worst.name}` : ''}</span></div>
    </div>
  </div>;
}
