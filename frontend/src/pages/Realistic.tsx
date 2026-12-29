import { useEffect, useRef, useState } from 'react';
import { useStore } from '../store';
import { PageHead, Slider } from '../ui';
import { Play, ShieldAlert } from 'lucide-react';
import { NAME } from '../icons';

const col = (v: number) => (v < 25 ? '#3ecf8e' : v < 55 ? '#ffb020' : '#ff3b30');
const last = (s: any) => (s?.risk_series?.length ? s.risk_series[s.risk_series.length - 1] : s?.risk ?? 0);
let texReady = false;

/** Realistic 3D view: detailed scene, sky, shadows and weathering that follows the forecast risk. */
export default function Realistic() {
  const { asset, result, meta, spec, params, setParam, resetParams, run, running } = useStore();
  const cv = useRef<HTMLCanvasElement>(null); const app = useRef<any>(null);
  const [parts, setParts] = useState<{ name: string; risk: number }[]>([]); const [sel, setSel] = useState(-1);
  const [years, setYears] = useState(10); const [opt, setOpt] = useState({ rust: true, dof: false, shadows: true, auto: false, labels: true, quality: 'low' }); const [simOpen, setSimOpen] = useState(true);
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
  const level = (v: number) => (v < 1 ? ['Fails', '#c4281c'] : v < 1.5 ? ['Low margin', '#b36b00'] : ['OK', '#1f7a4d']);
  const failing = checks.filter((c) => c.v < 1).length, low = checks.filter((c) => c.v >= 1 && c.v < 1.5).length;

  return <div className="page real">
    <PageHead title="Realistic 3D" sub={`${NAME[asset]}: surface wear follows the forecast risk of each part. Drag to orbit, scroll to zoom. Switch model from the island at the top.`} />
    <div className="realwrap">
      <canvas ref={cv} className="realcv" />
      <div className="realgrain" /><div className="realvig" />
      {busy && <div className="realload">Preparing the scene…</div>}{err && <div className="realload">{err}</div>}
      <div className="realparts panel">
        <h4>Parts at risk</h4>
        {parts.map((p, i) => <button key={p.name} className={`rp ${sel === i ? 'sel' : ''}`} onClick={() => { setSel(i); app.current?.focus(i); }}>
          <span className="nm">{p.name}</span><span className="bar"><i style={{ width: `${Math.min(100, p.risk)}%`, background: col(p.risk) }} /></span><em>{Math.round(p.risk)}%</em></button>)}
        <button className="btn sm" style={{ marginTop: 8 }} onClick={() => { setSel(-1); app.current?.home(); }}>Reset view</button>
      </div>
      <div className={`realsim panel ${simOpen ? '' : 'shut'}`}>
        <div className="rshead"><b>Run simulation</b><button className="btn sm" onClick={() => setSimOpen((v) => !v)}>{simOpen ? 'Hide' : 'Show'}</button></div>
        {simOpen && <>
          <div className="rsact"><button className="btn pri sm" disabled={running} onClick={() => run(params, { notify: true })}><Play />{running ? 'Computing…' : 'Run'}</button><button className="btn sm" onClick={resetParams}>Reset</button></div>
          <div className="rsinputs">
            {spec?.selects.map((q) => <div className="fld" key={q.key}><label>{q.label}</label><select className="sel" value={params[q.key] ?? ''} onChange={(e) => setParam(q.key, e.target.value)}>{q.options.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}</select></div>)}
            {spec?.parameters.map((q) => <Slider key={q.key} label={q.label} unit={q.unit} min={q.min} max={q.max} step={q.step} value={params[q.key] ?? q.default} onChange={(v) => setParam(q.key, v)} />)}
          </div>
          <div className="rschk">
            <h5><ShieldAlert />Error check {checks.length ? (failing ? <em style={{ color: '#c4281c' }}>{failing} failing</em> : low ? <em style={{ color: '#b36b00' }}>{low} low margin</em> : <em style={{ color: '#1f7a4d' }}>all pass</em>) : ''}</h5>
            {checks.map((c) => { const [t, colr] = level(c.v); return <div className="chk" key={c.k}><span>{c.label}</span><b style={{ color: colr }}>{t}</b><em>SF {c.v >= 100 ? '>100' : c.v.toFixed(2)}</em></div>; })}
            {result?.diagnostics?.slice(0, 4).map((d: string, i: number) => <p className="dg" key={i}>{d}</p>)}
            <p className="dg faint">Screening check of the physics model. Not a design-code check.</p>
          </div>
        </>}
      </div>
      <div className="realbar panel">
        <div className="sl"><span>Years ahead</span><input type="range" min={0} max={15} step={0.5} value={years} onChange={(e) => { setYears(+e.target.value); app.current?.set('years', +e.target.value); }} /><b>{years} yr</b></div>
        <label><input type="checkbox" checked={opt.rust} onChange={(e) => tog('rust', e.target.checked)} />Weathering from risk</label>
        <label><input type="checkbox" checked={opt.dof} onChange={(e) => tog('dof', e.target.checked)} />Depth of field</label>
        <label><input type="checkbox" checked={opt.shadows} onChange={(e) => tog('shadows', e.target.checked)} />Shadows</label>
        <label><input type="checkbox" checked={opt.labels} onChange={(e) => tog('labels', e.target.checked)} />Labels</label>
        <label><input type="checkbox" checked={opt.auto} onChange={(e) => tog('auto', e.target.checked)} />Auto-rotate</label>
        <select value={opt.quality} onChange={(e) => tog('quality', e.target.value)}><option value="high">High quality</option><option value="low">Low (phones)</option></select>
        <span className="muted small">{fps ? `${fps} fps` : ''}</span>
      </div>
    </div>
  </div>;
}
