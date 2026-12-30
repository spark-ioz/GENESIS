import { useEffect, useState } from 'react';
import { Area, AreaChart, Bar as RBar, BarChart, CartesianGrid, ComposedChart, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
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
    let alive = true; setBusy(true);
    const t = setTimeout(() => send('/api/v1/engine/surrogate', 'POST', { asset, parameters: params }).then((d) => { if (alive) setSur(d); }).catch(() => { if (alive) setSur(null); }).finally(() => { if (alive) setBusy(false); }), 600);
    return () => { alive = false; clearTimeout(t); };
  }, [params, asset]);
  if (!r) return <div className="page"><PageHead title="Forecast" /></div>;
  const [label, color] = METRICS[metric]; const years = Array.from({ length: YEARS + 1 }, (_, i) => i);
  const key = metric === 'worst_risk' ? 'worst' : 'mean';
  const fdata = u ? r.timeline.map((t: any, i: number) => ({ ...t, band: [(u as any)[key].p10[i], (u as any)[key].p90[i]] })) : r.timeline;
  const cmp = sur && sur.asset === asset ? sur.years.map((y: number, i: number) => ({ year: y, physics: sur.physics[i], ml: sur.ml[i], band: [sur.ml_low[i], sur.ml_high[i]] })) : [];
  const ok = sur && sur.asset === asset ? sur : null;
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
    <div className="grid g2" style={{ marginTop: 18 }}>
      <Card title="Machine-learning check" sub={ok ? `Gradient boosting (HistGradientBoostingRegressor) trained on ${ok.metrics.samples.toLocaleString()} samples from this asset's physics engine` : busy ? 'Training the model for this asset (the first visit takes a few seconds)…' : 'Unavailable'}>
        <div style={{ height: 240 }}><ResponsiveContainer><ComposedChart data={cmp} margin={{ left: -18, top: 8 }}><CartesianGrid stroke="rgba(var(--t),.07)" vertical={false} /><XAxis dataKey="year" stroke="var(--mute)" fontSize={12} tickLine={false} axisLine={false} /><YAxis domain={[0, (m: number) => Math.min(100, Math.max(10, Math.ceil(m / 10) * 10))]} stroke="var(--mute)" fontSize={12} tickLine={false} axisLine={false} /><Tooltip content={<ChartTip unit="%" labelPrefix="Year " />} />
          <Area type="monotone" dataKey="band" name="ML likely range" stroke="none" fill="var(--ink)" fillOpacity={0.12} isAnimationActive={false} />
          <Line type="monotone" dataKey="physics" name="Physics engine" stroke="var(--or)" strokeWidth={1.8} dot={{ r: 2.5 }} /><Line type="monotone" dataKey="ml" name="ML model" stroke="var(--ink)" strokeWidth={1.3} strokeDasharray="5 4" dot={false} /></ComposedChart></ResponsiveContainer></div>
        <div className="muted small" style={{ display: 'flex', gap: 16, marginTop: 6 }}><span><b style={{ color: 'var(--or)' }}>●</b> Physics engine</span><span><b>- -</b> ML model</span><span>▒ ML likely range</span></div>
        {ok && <div className="grid g3" style={{ marginTop: 10, gap: 10 }}>
          <div><div className="muted small">Fit on test data (R²)</div><div className="num" style={{ fontSize: 22 }}>{ok.metrics.r2}</div></div>
          <div><div className="muted small">Typical error near normal settings</div><div className="num" style={{ fontSize: 22 }}>±{ok.metrics.near_mae}<small style={{ fontSize: 13 }}> pts</small></div></div>
          <div><div className="muted small">Within 5 points there</div><div className="num" style={{ fontSize: 22 }}>{Math.round(ok.metrics.near_within5 * 100)}<small style={{ fontSize: 13 }}> %</small></div></div></div>}
        <p className="muted small" style={{ margin: '8px 0 0' }}>The model learns from the physics engine, so agreement shows how well a learned model can copy it. The grey band is its own 10–90 % range (it holds about {ok ? Math.round(ok.metrics.band_coverage * 100) : 60} % of test cases, so treat it as a rough guide). It is not trained on field data.{ok && asset === 'pipeline' ? ' Trained on metal pipes; use the physics engine for polymer pipes.' : ''}</p>
      </Card>
      <Card title="What the model says matters most" sub="Factor importance across the whole input space">
        <div style={{ height: 260 }}>{ok && <ResponsiveContainer><BarChart data={ok.factors.slice(0, 7).map((f: any) => ({ ...f, pct: +(f.weight * 100).toFixed(1) }))} layout="vertical" margin={{ left: 30, right: 10 }}><XAxis type="number" hide /><YAxis type="category" dataKey="label" stroke="var(--ink2)" fontSize={12} tickLine={false} axisLine={false} width={130} /><Tooltip content={<ChartTip unit="%" />} cursor={{ fill: 'rgba(var(--t),.05)' }} /><RBar dataKey="pct" name="Importance" fill="#d8d3cc" radius={6} barSize={12} /></BarChart></ResponsiveContainer>}</div>
      </Card>
    </div>
  </div>;
}
