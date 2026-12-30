import { useEffect, useRef, useState } from 'react';
import { useStore } from '../store';
import { Slider } from '../ui';
import { ListChecks, Pin, PinOff, Play, ShieldAlert, SlidersHorizontal } from 'lucide-react';
import { NAME } from '../icons';

const col = (v: number) => (v < 25 ? '#3ecf8e' : v < 55 ? '#ffb020' : '#ff3b30');
const last = (s: any) => (s?.risk_series?.length ? s.risk_series[s.risk_series.length - 1] : s?.risk ?? 0);
let texReady = false;

/** Realistic 3D view: detailed scene, sky, shadows and weathering that follows the forecast risk. */
export default function Realistic() {
  const { asset, result, meta, spec, params, setParam, resetParams, run, running } = useStore();
  const cv = useRef<HTMLCanvasElement>(null); const app = useRef<any>(null);
  const [parts, setParts] = useState<{ name: string; risk: number }[]>([]); const [sel, setSel] = useState(-1);
  const [years, setYears] = useState(10); const [opt, setOpt] = useState({ rust: true, dof: false, shadows: true, auto: false, labels: true, quality: 'low' });
  const [pin, setPin] = useState<{ l: boolean; r: boolean }>(() => { try { return { l: false, r: false, ...JSON.parse(localStorage.getItem('genesis-real-pins') || '{}') }; } catch { return { l: false, r: false }; } });
  const [open, setOpen] = useState({ l: false, r: false });
  const [hov, setHov] = useState({ l: false, r: false }); const hovT = useRef<{ l?: number; r?: number }>({});
  // hover intent: a short pause before a panel slides in (and never while dragging the scene), a longer grace before it leaves
  const hover = (k: 'l' | 'r', on: boolean, e?: React.PointerEvent) => {
    if (on && e && (e.buttons > 0 || e.pointerType === 'touch')) return;
    window.clearTimeout(hovT.current[k]); hovT.current[k] = window.setTimeout(() => setHov((h) => ({ ...h, [k]: on })), on ? 90 : 380);
  };
  // while a panel slides, or the pointer is on one, the scene is drawn rarely so the panel keeps a full 60 fps
  useEffect(() => { app.current?.set('hold', 1); const t = window.setTimeout(() => app.current?.set('hold', hov.l || hov.r || open.l || open.r ? 2 : 0), 650); return () => window.clearTimeout(t); }, [hov, open, pin]);
  const setPinned = (k: 'l' | 'r') => setPin((p) => { const n = { ...p, [k]: !p[k] }; try { localStorage.setItem('genesis-real-pins', JSON.stringify(n)); } catch { /* ignore */ } return n; });
  useEffect(() => { const k = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen({ l: false, r: false }); }; addEventListener('keydown', k); return () => removeEventListener('keydown', k); }, []);
  const [busy, setBusy] = useState(true); const [fps, setFps] = useState(0); const [err, setErr] = useState('');
  const resRef = useRef<any>(null); resRef.current = result;

  const feed = () => {
    const a = app.current; const segs: any[] = resRef.current?.segments; if (!a || !segs) return;
    const m = a.state.model; if (!m) return;
    a.setParts(m.parts.map((p: any) => { const s = segs.find((x) => x.name === p.name); return s ? { series: s.risk_series, risk0: s.risk ?? 0, risk15: last(s) } : {}; }));
  };
  useEffect(() => {
    let dead = false; setBusy(true);
    (async () => {
      try {
        const [core, main] = await Promise.all([import('../three/real/core'), import('../three/real/main')]);
        if (dead || !cv.current) return; if (!texReady) { core.makeTextures(512); texReady = true; }
        app.current = main.start(cv.current, {
          init: { quality: 'low', dof: false }, onModel: () => {}, onFps: (f: number) => setFps(f),
          onRisk: (l: any[]) => setParts(l.map((x) => ({ name: x.name, risk: x.risk }))),
        });
        app.current.select(asset); feed(); setBusy(false);
      } catch (e: any) { setErr('Realistic view needs WebGL, which this browser does not offer.'); setBusy(false); }
    })();
    return () => { dead = true; app.current?.dispose(); app.current = null; };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { const a = app.current; if (!a) return; if (a.state.id !== asset) { a.select(asset); setSel(-1); } feed(); }, [asset, result]); // eslint-disable-line
  const tog = (k: string, v: any) => { setOpt((o) => ({ ...o, [k]: v })); app.current?.set(k === 'rust' ? 'rustOn' : k, v); };
  const sf: Record<string, number> = result?.kpis?.safety_factors ?? {}; const names: Record<string, string> = meta?.limit_states ?? {};
  const checks = Object.entries(sf).map(([k, v]) => ({ k, label: names[k] ?? k.replace(/_/g, ' '), v: Number(v) })).sort((a, b) => a.v - b.v);
  const level = (v: number) => (v < 1 ? ['Fails', 'var(--pn-bad)'] : v < 1.5 ? ['Low margin', 'var(--pn-warn)'] : ['OK', 'var(--pn-ok)']);
  const failing = checks.filter((c) => c.v < 1).length, low = checks.filter((c) => c.v >= 1 && c.v < 1.5).length;

  const state = failing ? 'bad' : low ? 'warn' : checks.length ? 'ok' : 'none';
  const dock = (k: 'l' | 'r') => `rdock ${k === 'l' ? 'left' : 'right'} ${pin[k] ? 'pin' : ''} ${open[k] ? 'open' : ''} ${hov[k] ? 'hov' : ''}`;
  const pinBtn = (k: 'l' | 'r') => <button className="rpin" onClick={() => setPinned(k)} aria-pressed={pin[k]} title={pin[k] ? 'Unpin: hide automatically' : 'Pin: keep open'}>{pin[k] ? <PinOff /> : <Pin />}<span>{pin[k] ? 'Unpin' : 'Pin'}</span></button>;
  const edge = (k: 'l' | 'r') => <button className="redge" aria-label={k === 'l' ? 'Show simulation controls' : 'Show results'} onClick={() => setOpen((o) => ({ ...o, [k]: !o[k] }))}>
    {k === 'l' ? <SlidersHorizontal /> : <ListChecks />}<span>{k === 'l' ? 'Controls' : 'Results'}</span>{k === 'r' && state !== 'none' && <i className={`rdot ${state}`} />}</button>;

  return <div className="page real">
    <div className="realhead"><h1>Realistic 3D</h1><span>{NAME[asset]}: wear follows the forecast risk. Drag to orbit, scroll to zoom. Move to the left or right edge for the panels.</span></div>
    <div className="rcenter">
      <div className="rstage">
        <div className={dock('l')} onPointerEnter={(e) => hover('l', true, e)} onPointerLeave={() => hover('l', false)}>
          {edge('l')}
          <aside className="rcol realsim">
            <div className="rhead"><div><b>Run simulation</b><span>Change a value, then press Run.</span></div>{pinBtn('l')}</div>
            <div className="rsact"><button className="btn pri sm" disabled={running} onClick={() => run(params, { notify: true })}><Play />{running ? 'Computing…' : 'Run'}</button><button className="btn sm" onClick={resetParams}>Reset</button></div>
            <div className="rsinputs">
              {spec?.selects.map((q) => <div className="fld" key={q.key}><label>{q.label}</label><select className="sel" value={params[q.key] ?? ''} onChange={(e) => setParam(q.key, e.target.value)}>{q.options.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}</select></div>)}
              {spec?.parameters.map((q) => <Slider key={q.key} label={q.label} unit={q.unit} min={q.min} max={q.max} step={q.step} value={params[q.key] ?? q.default} onChange={(v) => setParam(q.key, v)} />)}
            </div>
          </aside>
        </div>

        <div className="realwrap" onPointerDown={() => setOpen({ l: false, r: false })}>
          <canvas ref={cv} className="realcv" />
          <div className="realgrain" /><div className="realvig" />
          {busy && <div className="realload">Preparing the scene…</div>}{err && <div className="realload">{err}</div>}
        </div>

        <div className={dock('r')} onPointerEnter={(e) => hover('r', true, e)} onPointerLeave={() => hover('r', false)}>
          {edge('r')}
          <aside className="rcol realright">
            <section className="realparts">
              <div className="rhead"><div><b>Parts at risk</b><span>Tap a part to fly the camera to it.</span></div>{pinBtn('r')}</div>
              {parts.map((p, i) => <button key={p.name} className={`rp ${sel === i ? 'sel' : ''}`} onClick={() => { setSel(i); app.current?.focus(i); }}>
                <span className="nm">{p.name}</span><span className="bar"><i style={{ width: `${Math.min(100, p.risk)}%`, background: col(p.risk) }} /></span><em>{Math.round(p.risk)}%</em></button>)}
              <button className="btn sm" style={{ marginTop: 8 }} onClick={() => { setSel(-1); app.current?.home(); }}>Reset view</button>
            </section>
            <section className="rschk">
              <div className="rhead"><div><b><ShieldAlert />Error check</b></div>{checks.length ? (failing ? <em style={{ color: 'var(--pn-bad)' }}>{failing} failing</em> : low ? <em style={{ color: 'var(--pn-warn)' }}>{low} low margin</em> : <em style={{ color: 'var(--pn-ok)' }}>all pass</em>) : <span className="hint">Press Run to check.</span>}</div>
              {checks.map((c) => { const [tx, colr] = level(c.v); return <div className="rchk" key={c.k}><span>{c.label}</span><b style={{ color: colr }}>{tx}</b><em>SF {c.v >= 100 ? '>100' : c.v.toFixed(2)}</em></div>; })}
              {result?.diagnostics?.slice(0, 4).map((d: string, i: number) => <p className="dg" key={i}>{d}</p>)}
              <p className="dg faint">Screening check of the physics model. Not a design-code check.</p>
            </section>
          </aside>
        </div>
      </div>

      <div className="realbar">
        <button className="btn pri sm" disabled={running} onClick={() => run(params, { notify: true })}><Play />{running ? 'Computing…' : 'Run'}</button>
        <div className="sl"><span>Years ahead</span><input type="range" min={0} max={15} step={0.5} value={years} style={{ ['--p' as string]: `${(years / 15) * 100}%` }} onChange={(e) => { setYears(+e.target.value); app.current?.set('years', +e.target.value); }} /><b>{years} yr</b></div>
        <div className="rtog">
          <label><input type="checkbox" checked={opt.rust} onChange={(e) => tog('rust', e.target.checked)} />Weathering</label>
          <label><input type="checkbox" checked={opt.dof} onChange={(e) => tog('dof', e.target.checked)} />Depth of field</label>
          <label><input type="checkbox" checked={opt.shadows} onChange={(e) => tog('shadows', e.target.checked)} />Shadows</label>
          <label><input type="checkbox" checked={opt.labels} onChange={(e) => tog('labels', e.target.checked)} />Labels</label>
          <label><input type="checkbox" checked={opt.auto} onChange={(e) => tog('auto', e.target.checked)} />Auto-rotate</label>
        </div>
        <div className="rq"><select value={opt.quality} onChange={(e) => tog('quality', e.target.value)}><option value="high">High quality</option><option value="low">Low (phones)</option></select><span>{fps ? `${fps} fps` : ''}</span></div>
      </div>
    </div>
  </div>;
}
