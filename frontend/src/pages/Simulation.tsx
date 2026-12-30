import { useMemo, useRef, useState } from 'react';
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Download, FileUp, Play, RotateCcw, Trash2 } from 'lucide-react';
import { Card, ChartTip, PageHead, Pill, Slider, Stat, download, fmt, tone } from '../ui';
import { PRESETS, YEARS, useStore } from '../store';

export default function Simulation() {
  const { asset, meta, spec, params, setParam, setParams, resetParams, result: r, run, running, history, deleteRun, settings } = useStore();
  const groups = useMemo(() => { const g: Record<string, any[]> = {}; spec?.parameters.forEach((p) => (g[p.group] ??= []).push(p)); return g; }, [spec]);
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
  const fileRef = useRef<HTMLInputElement>(null); const [imp, setImp] = useState<string>('');
  if (!spec) return <div className="page"><PageHead title="Simulation" /></div>;
  const importCsv = async (f: File) => {
    const rows = (await f.text()).split(/\r?\n/).map((l) => l.split(',').map((x) => x.trim().replace(/^"|"$/g, ''))).filter((r2) => r2.length >= 2 && r2[0]);
    const next: Record<string, any> = { ...params }; let ok = 0; const bad: string[] = [];
    rows.forEach(([k, v]) => {
      const key = k.toLowerCase().replace(/[^a-z0-9]+/g, '_'); if (key === 'parameter' || key === 'name') return;
      const num = spec.parameters.find((q) => q.key === key || q.label.toLowerCase().replace(/[^a-z0-9]+/g, '_') === key);
      const sel = spec.selects.find((q) => q.key === key || q.label.toLowerCase().replace(/[^a-z0-9]+/g, '_') === key);
      if (num) { const x = parseFloat(v); if (Number.isFinite(x)) { next[num.key] = Math.min(num.max, Math.max(num.min, x)); ok++; } else bad.push(k); }
      else if (sel) { const o = sel.options.find((q) => q.id.toLowerCase() === v.toLowerCase() || q.label.toLowerCase() === v.toLowerCase()); if (o) { next[sel.key] = o.id; ok++; } else bad.push(k); }
      else bad.push(k);
    });
    if (ok) { if ('inspection_age_years' in next && !rows.some((r2) => r2[0].toLowerCase().includes('inspection_age'))) next.inspection_age_years = 0; setParams(next); if (!settings.live) run(next, { save: true }); }
    setImp(ok ? `Loaded ${ok} reading${ok > 1 ? 's' : ''} from ${f.name} and updated the forecast.${bad.length ? ` Skipped: ${bad.slice(0, 5).join(', ')}${bad.length > 5 ? '…' : ''}.` : ''}` : `No readings matched. Use rows like  pit_depth_mm,3.2  (download the template).`);
  };
  const template = () => download(`genesis-${asset}-readings.csv`, ['parameter,value', ...spec.parameters.map((q) => `${q.key},${params[q.key] ?? q.default}`), ...spec.selects.map((q) => `${q.key},${params[q.key] ?? ''}`)].join('\n'));
  return <div className="page">
    <PageHead title="Simulation" sub={`${spec.parameters.length + spec.selects.length} input factors. ${settings.live ? 'Results update as you edit.' : 'Press Run to update.'}`}>
      <button className="btn" onClick={resetParams}><RotateCcw />Reset</button><button className="btn" onClick={exportCsv} disabled={!r}><Download />Export</button>
      <button className="btn pri" onClick={() => run(params, { notify: true })} disabled={running}><Play />{running ? 'Computing…' : 'Run'}</button>
    </PageHead>
    <div className="row" style={{ flexWrap: 'wrap', marginBottom: 22 }}>{Object.entries(PRESETS[asset]).map(([id, p]) => <button key={id} className="chip" title={p.note} onClick={() => setParams(p.p)}>{p.label}</button>)}</div>
    <div className="row" style={{ flexWrap: 'wrap', marginBottom: 18, gap: 10 }}>
      <input ref={fileRef} type="file" accept=".csv,text/csv" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) importCsv(f); e.target.value = ''; }} />
      <button className="btn sm" onClick={() => fileRef.current?.click()}><FileUp />Load inspection data (CSV)</button>
      <button className="btn sm" onClick={template}><Download />CSV template</button>
      {imp && <span className="muted small">{imp}</span>}
    </div>
    <div className="grid simcols">
      <div className="grid" style={{ gap: 18 }}>
        {Object.entries(groups).map(([g, ps], gi) => <Card key={g} title={g}>
          {gi === 0 && spec.selects.map((s) => <div className="fld" key={s.key}><label>{s.label}</label><select className="sel" value={params[s.key] ?? ''} onChange={(e) => setParam(s.key, e.target.value)}>{s.options.map((m) => <option key={m.id} value={m.id}>{m.label}</option>)}</select></div>)}
          {ps.map((p) => <Slider key={p.key} label={p.label} unit={p.unit} min={p.min} max={p.max} step={p.step} value={params[p.key] ?? p.default} onChange={(v) => setParam(p.key, v)} />)}
        </Card>)}
      </div>
      <div className="grid simright">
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
