import { useEffect, useState } from 'react';
import { Area, AreaChart, Bar as RBar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { send } from '../api';
import { Card, ChartTip, PageHead, Seg, Stat, fmt, tone } from '../ui';
import { YEARS, useStore } from '../store';
import { useUncertainty } from '../insight';

const METRICS: Record<string, [string, string]> = { network_risk: ['Average risk', 'var(--or)'], worst_risk: ['Worst component risk', 'var(--crit)'] };
export default function Forecast() {
  const { result: r, params, asset, meta } = useStore();
  const u = useUncertainty();
  const [metric, setMetric] = useState<keyof typeof METRICS>('network_risk');
  const [sur, setSur] = useState<any>(null); const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (asset !== 'pipeline') { setSur(null); return; }
    setBusy(true); const t = setTimeout(() => send('/api/v1/engine/surrogate', 'POST', { parameters: params }).then(setSur).catch(() => setSur(null)).finally(() => setBusy(false)), 600); return () => clearTimeout(t);
  }, [params, asset]);
  if (!r) return <div className="page"><PageHead title="Forecast" /></div>;
  const [label, color] = METRICS[metric]; const years = Array.from({ length: YEARS + 1 }, (_, i) => i);
  const key = metric === 'worst_risk' ? 'worst' : 'mean';
  const fdata = u ? r.timeline.map((t: any, i: number) => ({ ...t, band: [(u as any)[key].p10[i], (u as any)[key].p90[i]] })) : r.timeline;
  const cmp = sur ? sur.years.map((y: number, i: number) => ({ year: y, physics: sur.physics[i], ml: sur.ml[i] })) : [];
  return <div className="page">
    <PageHead title="Forecast" sub={`How the ${meta.title?.toLowerCase() ?? 'asset'} ages over the next ${YEARS} years, ${meta.noun} by ${meta.noun}.`}><Seg value={metric} onChange={setMetric} options={[['network_risk', 'Average'], ['worst_risk', 'Worst']]} /></PageHead>
    <div className="grid g3" style={{ marginBottom: 18 }}>
      <Stat k="Time to 50 % risk" v={r.kpis.rul_capped ? `>${Math.round(r.kpis.rul_years)}` : fmt(r.kpis.rul_years, 0)} unit="yr" d="First component to cross" color={tone(r.kpis.rul_years < 8 ? 80 : r.kpis.rul_years < 15 ? 50 : 10)} />
      <Stat k="Average risk in 5 years" v={fmt(r.timeline[5].network_risk)} unit="%" d={`worst ${fmt(r.timeline[5].worst_risk)} %`} color={tone(r.timeline[5].network_risk)} />
      <Stat k={`Average risk in ${YEARS} years`} v={fmt(r.timeline[YEARS].network_risk)} unit="%" d={u ? `likely ${fmt(u.at_year.low)}–${fmt(u.at_year.high)} % · worst ${fmt(r.timeline[YEARS].worst_risk)} %` : `worst ${fmt(r.timeline[YEARS].worst_risk)} %`} color={tone(r.timeline[YEARS].network_risk)} />
    </div>
    <Card title={label} sub={u ? `Years from today. The shaded band is the likely range when uncertain inputs vary (${u.samples} trials).` : "Years from today"}><div style={{ height: 290 }}><ResponsiveContainer><AreaChart data={fdata} margin={{ left: -18, top: 8 }}>
      <defs><linearGradient id="fa" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={color} stopOpacity=".28" /><stop offset="100%" stopColor={color} stopOpacity="0" /></linearGradient></defs>
      <CartesianGrid stroke="rgba(var(--t),.07)" vertical={false} /><XAxis dataKey="year" stroke="var(--mute)" fontSize={12} tickLine={false} axisLine={false} tickMargin={8} /><YAxis stroke="var(--mute)" fontSize={12} tickLine={false} axisLine={false} domain={[0, 100]} />
      <Tooltip content={<ChartTip unit="%" labelPrefix="Year " />} />{u && <Area type="monotone" dataKey="band" name="Likely range" stroke="none" fill={color} fillOpacity={0.2} isAnimationActive={false} />}<Area type="monotone" dataKey={metric} name={label} stroke={color} strokeWidth={1.8} fill="url(#fa)" /></AreaChart></ResponsiveContainer></div></Card>
    {u && <div className="grid g2" style={{ marginTop: 18, marginBottom: 18 }}>
      <Card title="How sure are we?" sub="Chance that at least one part needs a rebuild by year 15, when the uncertain inputs vary.">
        <div className="num" style={{ fontSize: 46, fontWeight: 300, letterSpacing: '-.04em', color: tone(u.prob_any_rebuild) }}>{u.prob_any_rebuild.toFixed(0)}<small style={{ fontSize: 18, marginLeft: 4 }}>%</small></div>
        <div className="muted small">Average risk at year {YEARS} is most likely between {fmt(u.at_year.low)} % and {fmt(u.at_year.high)} %.</div></Card>
      <Card title="What the range depends on" sub="Inputs that move the year-15 result the most. Measure these more carefully first.">
        <div className="list" style={{ gap: 12 }}>{u.drivers.map((d) => <div key={d.key} className="li" style={{ gridTemplateColumns: '1fr 120px 52px' }}><span className="small">{d.label}</span><div className="bar"><i style={{ width: `${Math.abs(d.corr) * 100}%`, background: 'var(--or)' }} /></div><span className="num small muted">{d.corr > 0 ? 'higher ↑' : 'lower ↑'}</span></div>)}</div></Card></div>}
    <Card title={`Every ${meta.noun}, year by year`} className="" sub="Green is healthy, red is critical. Hover a cell for the exact value.">
      <div style={{ overflowX: 'auto' }}><div style={{ minWidth: 620 }}>
        <div className="heat" style={{ gridTemplateColumns: `64px repeat(${years.length},1fr)`, marginBottom: 6 }}><div />{years.map((c) => <span key={c} className="muted" style={{ fontSize: 11, textAlign: 'center' }}>{c % 3 === 0 ? c : ''}</span>)}</div>
        {r.segments.map((s: any) => <div key={s.id} className="heat" style={{ gridTemplateColumns: `64px repeat(${years.length},1fr)`, marginBottom: 3 }}><span className="mono muted" style={{ fontSize: 11.5, lineHeight: '22px' }}>{s.id}</span>
          {years.map((c) => { const v = s.risk_series[c]; return <div key={c} title={`${s.id} · year ${c} · ${v}%`} style={{ background: tone(v), opacity: 0.22 + Math.min(1, v / 55) * 0.78 }} />; })}</div>)}
      </div></div></Card>
    {asset === 'pipeline' && <div className="grid g2" style={{ marginTop: 18 }}>
      <Card title="Machine-learning check" sub={sur ? `Gradient boosting on ${sur.metrics.samples.toLocaleString()} engine samples · R² ${sur.metrics.r2}` : busy ? 'Training the surrogate (first call takes a few seconds)…' : 'Unavailable'}>
        <div style={{ height: 240 }}><ResponsiveContainer><LineChart data={cmp} margin={{ left: -18, top: 8 }}><CartesianGrid stroke="rgba(var(--t),.07)" vertical={false} /><XAxis dataKey="year" stroke="var(--mute)" fontSize={12} tickLine={false} axisLine={false} /><YAxis domain={[0, 100]} stroke="var(--mute)" fontSize={12} tickLine={false} axisLine={false} /><Tooltip content={<ChartTip unit="%" labelPrefix="Year " />} />
          <Line type="monotone" dataKey="physics" name="Physics engine" stroke="var(--or)" strokeWidth={1.8} dot={{ r: 2.5 }} /><Line type="monotone" dataKey="ml" name="ML surrogate" stroke="var(--ink)" strokeWidth={1.3} strokeDasharray="5 4" dot={false} /></LineChart></ResponsiveContainer></div>
        <p className="muted small" style={{ margin: '8px 0 0' }}>The surrogate learns from the engine, so agreement shows how well a learned model can copy the physics. It is not trained on field data.</p>
      </Card>
      <Card title="Factor importance" sub="Across the whole input space">
        <div style={{ height: 260 }}>{sur && <ResponsiveContainer><BarChart data={sur.factors.slice(0, 7).map((f: any) => ({ ...f, pct: +(f.weight * 100).toFixed(1) }))} layout="vertical" margin={{ left: 30, right: 10 }}><XAxis type="number" hide /><YAxis type="category" dataKey="label" stroke="var(--ink2)" fontSize={12} tickLine={false} axisLine={false} width={130} /><Tooltip content={<ChartTip unit="%" />} cursor={{ fill: 'rgba(var(--t),.05)' }} /><RBar dataKey="pct" name="Importance" fill="#d8d3cc" radius={6} barSize={12} /></BarChart></ResponsiveContainer>}</div>
      </Card>
    </div>}
  </div>;
}
