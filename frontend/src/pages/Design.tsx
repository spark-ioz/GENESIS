import { useEffect, useMemo, useRef, useState } from 'react';
import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { ArrowRight, Check, Pin, PinOff, RotateCcw } from 'lucide-react';
import SceneView from '../three/SceneView';
import type { ViewOptions } from '../three/network';
import { Glass, Slider, fmt, tone } from '../ui';
import { send } from '../api';
import { useStore } from '../store';
import { STRUCT, checks, designOf, summary } from '../design';

const OPTS: ViewOptions = { cut: false, xray: false, heat: false, soil: 0.12, strata: true, chambers: true, labels: true, sensors: false, flow: true };
const TITLE: Record<string, string> = { pipeline: 'Pipe cross-section', bridge: 'Arch bridge', engine: 'Generator set', tank: 'Storage tank', turbine: 'Wind turbine', dam: 'Gravity dam', vessel: 'Pressure vessel' };

export default function Design() {
  const { asset, spec, params } = useStore();
  const ready = !!spec && spec.parameters.some((p) => p.key === STRUCT[asset].nums[0]) && Object.keys(params).length > 0;
  return ready ? <DesignInner key={asset} /> : <div className="page" />;
}
function DesignInner() {
  const { asset, meta, spec, params, setParams, result, settings } = useStore();
  const keys = STRUCT[asset];
  const [draft, setDraft] = useState<Record<string, any>>(() => designOf(asset, params));
  const [design, setDesign] = useState(draft);
  const [pv, setPv] = useState<any>(null); const [applied, setApplied] = useState(false);
  const seq = useRef(0);
  const [pinA, setPinA] = useState<{ draft: Record<string, any>; m: any } | null>(null);
  useEffect(() => { const t = setTimeout(() => setDesign(draft), 220); return () => clearTimeout(t); }, [draft]);
  useEffect(() => {
    const id = ++seq.current; const t = setTimeout(() => {
      send('/api/v1/engine/run', 'POST', { asset, parameters: { ...params, ...draft }, horizons_days: [2], save: false }).then((r) => { if (id === seq.current) setPv(r); }).catch(() => {});
    }, 500); return () => clearTimeout(t);
  }, [draft, asset]); // eslint-disable-line react-hooks/exhaustive-deps
  const dirty = useMemo(() => JSON.stringify(draft) !== JSON.stringify(designOf(asset, params)), [draft, params, asset]);
  useEffect(() => { if (dirty) setApplied(false); }, [dirty]);
  const cs = checks(asset, draft, params.rpm ?? 1500);
  const sel = spec?.selects.find((s) => s.key === keys.select);
  const apply = (go: boolean) => { setParams({ ...params, ...draft }); setApplied(true); if (go) location.hash = '#/workspace'; };
  const base = result?.kpis.network_risk, now = pv?.kpis.network_risk;
  const delta = base != null && now != null ? now - base : 0;
  const metrics = (r: any) => r ? ({ now: r.kpis.network_risk, y15: r.timeline[r.timeline.length - 1].network_risk, worst15: r.timeline[r.timeline.length - 1].worst_risk, rebuild: r.plan?.counts?.rebuild ?? 0, cost: (r.plan?.total_cost ?? 0) / 1000, series: r.timeline.map((t: any) => t.network_risk) }) : null;
  const mB = metrics(pv); const mA = pinA?.m;
  const rowsC: [string, string, (m: any) => number, number][] = [['Average risk today', '%', (m) => m.now, 1], [`Average risk at 15 yr`, '%', (m) => m.y15, 1], ['Worst part at 15 yr', '%', (m) => m.worst15, 0], ['Parts to rebuild', '', (m) => m.rebuild, 0], ['Action cost over 15 yr (USD thousand)', 'k', (m) => m.cost, 0]];
  const dimRows = keys.nums.map((k) => spec?.parameters.find((x) => x.key === k)).filter(Boolean) as any[];
  if (!spec) return <div className="page" />;
  return <div className="page wide">
    <div className="ph"><div><h1>Design Studio</h1><p>Shape the {meta.title?.toLowerCase()} and watch it change. When you are happy, apply it and run the live simulation.</p></div></div>
    <div className="dsg">
      <div className="panel card dsg-ctl">
        <h3>Structure</h3><div className="sub">Changes show on the right straight away</div>
        {sel && <div className="fld"><label>{sel.label}</label><select className="sel" value={draft[sel.key] ?? ''} onChange={(e) => setDraft((d) => ({ ...d, [sel.key]: e.target.value }))}>{sel.options.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}</select></div>}
        {keys.nums.map((k) => { const p = spec.parameters.find((x) => x.key === k); if (!p) return null; return <Slider key={k} label={p.label} unit={p.unit} min={p.min} max={p.max} step={p.step} value={draft[k] ?? p.default} onChange={(v) => setDraft((d) => ({ ...d, [k]: v }))} />; })}
        <div className="row" style={{ marginTop: 14 }}><button className="btn sm" onClick={() => setDraft(designOf(asset, spec.defaults))}><RotateCcw />Defaults</button></div>
        <div className="dsg-checks">{cs.map((c, i) => <div key={i} className={`chk ${c.level}`}>{c.text}</div>)}</div>
      </div>
      <div className="dsg-view">
        <div className="dsg-scene panel"><SceneView theme={settings.theme} asset={asset} mode="design" design={design} risks={[]} options={OPTS} flowSpeed={1} sensorStatus={{}} selected={null} onSelect={() => {}} quality={settings.quality} autoRotate={true} assetUrl={null} />
          <Glass className="dsg-cap"><b>{TITLE[asset]}</b><span className="muted"> · live preview, drag to rotate</span></Glass>
          <Glass className="dsg-dims">{summary(asset, design).map(([a, b]) => <div key={a}><span className="muted">{a}</span><b className="num">{b}</b></div>)}</Glass>
        </div>
        <div className="dsg-bar panel">
          <div><div className="muted small">Average risk with this design</div>
            <div className="num" style={{ fontSize: 30, fontWeight: 300, letterSpacing: '-.04em', color: now != null ? tone(now) : undefined }}>{base != null && now != null && Math.abs(delta) > 0.05 && <span className="muted" style={{ fontSize: 17 }}>{fmt(base)}% → </span>}{now != null ? fmt(now) : '–'}%</div>
            {pv && <div className="muted small">Worst: {pv.kpis.worst_segment}{Math.abs(delta) > 0.05 ? ` · ${delta < 0 ? 'safer' : 'riskier'} than your current design` : ''}</div>}</div>
          <div className="sp" />
          <button className="btn" onClick={() => apply(false)} disabled={!dirty && !applied}>{applied ? <><Check />Applied</> : 'Apply to simulation'}</button>
          <button className="btn pri" onClick={() => apply(true)}>Apply and open in 3D<ArrowRight /></button>
        </div>
        <div className="panel card cmp">
          <div className="row sb" style={{ flexWrap: 'wrap', gap: 10 }}>
            <div><h3>Compare designs</h3><div className="sub" style={{ margin: '3px 0 0' }}>{pinA ? 'Design A is pinned. Keep editing on the left to see how Design B differs.' : 'Pin this design as A, then change it to see the two side by side.'}</div></div>
            <div className="row">{pinA && <button className="btn sm" onClick={() => { setDraft(pinA.draft); }}><RotateCcw />Go back to A</button>}
              <button className="btn sm" disabled={!mB} onClick={() => (pinA ? setPinA(null) : setPinA({ draft: { ...draft }, m: mB }))}>{pinA ? <><PinOff />Unpin A</> : <><Pin />Pin as Design A</>}</button></div></div>
          {pinA && mA && mB && <table className="t cmp-t" style={{ marginTop: 14 }}><thead><tr><th /><th>Design A (pinned)</th><th>Design B (now)</th><th>Change</th></tr></thead><tbody>
            {dimRows.map((p) => { const a = pinA.draft[p.key] ?? p.default, b = draft[p.key] ?? p.default; return <tr key={p.key}><td className="muted">{p.label}</td><td className="num">{fmt(a, 2)} {p.unit}</td><td className="num" style={b !== a ? { fontWeight: 600 } : undefined}>{fmt(b, 2)} {p.unit}</td><td className="num muted">{b === a ? '—' : `${b > a ? '+' : ''}${fmt(b - a, 2)}`}</td></tr>; })}
            {sel && <tr><td className="muted">{sel.label}</td><td>{sel.options.find((o) => o.id === pinA.draft[sel.key])?.label}</td><td style={draft[sel.key] !== pinA.draft[sel.key] ? { fontWeight: 600 } : undefined}>{sel.options.find((o) => o.id === draft[sel.key])?.label}</td><td className="muted">{draft[sel.key] === pinA.draft[sel.key] ? '—' : 'changed'}</td></tr>}
            {rowsC.map(([label, unit, f, dec]) => { const a = f(mA), b = f(mB), d = b - a; const good = d < -0.05, bad = d > 0.05; return <tr key={label} className="cmp-m"><td>{label}</td><td className="num">{fmt(a, dec)}{unit}</td><td className="num" style={{ color: tone(unit ? b : b * 40) }}>{fmt(b, dec)}{unit}</td><td className="num" style={{ color: good ? 'var(--ok)' : bad ? 'var(--crit)' : undefined, fontWeight: 600 }}>{Math.abs(d) < 0.05 ? 'same' : `${d > 0 ? '+' : ''}${fmt(d, dec)}${unit}`}</td></tr>; })}
          </tbody></table>}
          {pinA && mA && mB && <div style={{ height: 230, marginTop: 16 }}><ResponsiveContainer><LineChart data={mA.series.map((a: number, i: number) => ({ year: i, A: +a.toFixed(1), B: +(mB.series[i] ?? 0).toFixed(1) }))} margin={{ top: 6, right: 12, left: -14, bottom: 0 }}>
            <CartesianGrid stroke="var(--line)" vertical={false} /><XAxis dataKey="year" tick={{ fontSize: 11, fill: 'var(--mute)' }} unit=" y" /><YAxis tick={{ fontSize: 11, fill: 'var(--mute)' }} unit="%" /><Tooltip contentStyle={{ background: 'var(--bg)', border: '1px solid var(--line)', borderRadius: 10 }} labelStyle={{ color: 'var(--ink)' }} /><Legend />
            <Line type="monotone" dataKey="A" name="Design A" stroke="var(--mute)" strokeWidth={2} dot={false} strokeDasharray="5 4" isAnimationActive={false} /><Line type="monotone" dataKey="B" name="Design B (now)" stroke="var(--or)" strokeWidth={2.4} dot={false} isAnimationActive={false} /></LineChart></ResponsiveContainer></div>}
        </div>
      </div>
    </div>
  </div>;
}
