import { useMemo } from 'react';
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Download, Play, RotateCcw, Trash2 } from 'lucide-react';
import { Card, ChartTip, PageHead, Pill, Slider, Stat, download, fmt, tone } from '../ui';
import { PRESETS, YEARS, useStore } from '../store';

export default function Simulation() {
  const { asset, meta, spec, params, setParam, setParams, resetParams, result: r, run, running, history, deleteRun, settings } = useStore();
  const groups = useMemo(() => { const g: Record<string, any[]> = {}; spec?.parameters.forEach((p) => (g[p.group] ??= []).push(p)); return g; }, [spec]);
  if (!spec) return <div className="page"><PageHead title="Simulation" /></div>;
  const exportCsv = () => {
    if (!r) return; const cols = r.segments[0].metrics.map((m: any) => m.label);
    const rows = [['id', 'name', 'zone', 'risk_pct', ...cols, 'governing', 'time_to_50pct_yr'].join(','), ...r.segments.map((s: any) => [s.id, `"${s.name}"`, `"${s.zone}"`, s.risk, ...s.metrics.map((m: any) => m.value), s.governing, s.rul_years].join(','))];
    download(`genesis-${asset}.csv`, rows.join('\n'));
  };
  const overlay = useMemo(() => {
    const runs = history.slice(0, 4); if (!runs.length) return [];
    return Array.from({ length: YEARS + 1 }, (_, y) => Object.fromEntries([['year', y], ...runs.map((h, i) => [`r${i}`, h.timeline?.[y]?.network_risk])]));
  }, [history]);
  const t = r?.tiles ?? [];
  return <div className="page">
    <PageHead title="Simulation" sub={`${spec.parameters.length + spec.selects.length} input factors. ${settings.live ? 'Results update as you edit.' : 'Press Run to update.'}`}>
      <button className="btn" onClick={resetParams}><RotateCcw />Reset</button><button className="btn" onClick={exportCsv} disabled={!r}><Download />Export</button>
      <button className="btn pri" onClick={() => run(params)} disabled={running}><Play />{running ? 'Computing…' : 'Run'}</button>
    </PageHead>
    <div className="row" style={{ flexWrap: 'wrap', marginBottom: 22 }}>{Object.entries(PRESETS[asset]).map(([id, p]) => <button key={id} className="chip" title={p.note} onClick={() => setParams(p.p)}>{p.label}</button>)}</div>
    <div className="grid" style={{ gridTemplateColumns: 'minmax(320px,1fr) minmax(0,1.3fr)', alignItems: 'start' }}>
      <div className="grid" style={{ gap: 18 }}>
        {Object.entries(groups).map(([g, ps], gi) => <Card key={g} title={g}>
          {gi === 0 && spec.selects.map((s) => <div className="fld" key={s.key}><label>{s.label}</label><select className="sel" value={params[s.key] ?? ''} onChange={(e) => setParam(s.key, e.target.value)}>{s.options.map((m) => <option key={m.id} value={m.id}>{m.label}</option>)}</select></div>)}
          {ps.map((p) => <Slider key={p.key} label={p.label} unit={p.unit} min={p.min} max={p.max} step={p.step} value={params[p.key] ?? p.default} onChange={(v) => setParam(p.key, v)} />)}
        </Card>)}
      </div>
      <div className="grid" style={{ gap: 18, position: 'sticky', top: 84 }}>
        {t.length > 0 && <div className="grid g3">{t.slice(0, 3).map((x: any) => <Stat key={x.k} k={x.k} v={x.v} unit={x.unit} d={x.d} color={x.risk != null ? tone(x.risk) : undefined} />)}</div>}
        {r && <Card title="Worst component, short term" sub="Over days. Corrosion works over years, so see Forecast for the long view.">
          <table className="t"><thead><tr><th>Horizon</th><th>Risk</th>{r.horizons[0].cols.map((c: any) => <th key={c.label}>{c.label}</th>)}<th>State</th></tr></thead><tbody>
            {r.horizons.map((h: any) => <tr key={h.day}><td>{h.day} d</td><td className="num" style={{ color: tone(h.failure_risk_pct) }}>{fmt(h.failure_risk_pct, 2)}%</td>{h.cols.map((c: any) => <td key={c.label} className="num">{c.value}</td>)}<td><Pill color={h.corrosion_tint_hex}>{h.state.toLowerCase()}</Pill></td></tr>)}</tbody></table></Card>}
        <Card title="Saved runs" sub={`Average ${meta.noun} risk over ${YEARS} years, latest run first`}>
          <div style={{ height: 200 }}><ResponsiveContainer><LineChart data={overlay} margin={{ left: -18, top: 6 }}><CartesianGrid stroke="rgba(var(--t),.07)" vertical={false} /><XAxis dataKey="year" stroke="var(--mute)" fontSize={12} tickLine={false} axisLine={false} /><YAxis domain={[0, 100]} stroke="var(--mute)" fontSize={12} tickLine={false} axisLine={false} /><Tooltip content={<ChartTip unit="%" labelPrefix="Year " />} />
            {['var(--or)', '#e9d6c2', '#8c8f95', '#5b5e63'].map((c, i) => <Line key={i} type="monotone" dataKey={`r${i}`} name={`Run ${i + 1}`} stroke={c} strokeWidth={i === 0 ? 1.9 : 1.1} dot={false} />)}</LineChart></ResponsiveContainer></div>
          <div className="list" style={{ gap: 6, marginTop: 10 }}>{history.slice(0, 5).map((h, i) => <div key={h.simulation_id} className="row sb small"><span className="muted">Run {i + 1} · {new Date(h.created_at).toLocaleTimeString()}</span><span className="num" style={{ color: tone(h.kpis.network_risk) }}>{fmt(h.kpis.network_risk)}%</span>
            <button className="btn sm danger" onClick={() => deleteRun(h.simulation_id)} aria-label="Delete run"><Trash2 /></button></div>)}</div>
        </Card>
      </div>
    </div>
  </div>;
}
