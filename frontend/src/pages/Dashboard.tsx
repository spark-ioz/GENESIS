import { Area, AreaChart, CartesianGrid, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Play } from 'lucide-react';
import { Bar, Card, ChartTip, Count, CountStr, fmt, tone } from '../ui';
import { PRESETS, YEARS, useStore } from '../store';
import { PlanSummary } from './PlanView';
import { useUncertainty } from '../insight';

export default function Dashboard() {
  const { result: r, running, run, params, setParams, alerts, asset, meta } = useStore();
  const u = useUncertainty();
  if (!r) return <div className="page"><div className="skel" style={{ width: 220, height: 16 }} /><div className="skel" style={{ width: '60%', height: 56, marginTop: 18 }} /><div className="grid g6" style={{ marginTop: 50 }}>{Array.from({ length: 6 }, (_, i) => <div key={i} className="panel stat"><div className="skel" style={{ width: '50%' }} /><div className="skel" style={{ height: 38, marginTop: 14 }} /></div>)}</div></div>;
  const rdata = u ? r.timeline.map((t: any, i: number) => ({ ...t, band: [u.mean.p10[i], u.mean.p90[i]] })) : r.timeline;
  const k = r.kpis; const nouns = meta.nouns ?? 'sections';
  const ranked = [...r.segments].sort((a: any, b: any) => b.risk - a.risk);
  const now = r.segments.filter((s: any) => s.risk >= 45).length;
  const later = r.segments.filter((s: any) => s.risk_series[YEARS] >= 45).length;
  const head = now > 0 ? <>{now} {now === 1 ? meta.noun : nouns} need attention <em>right now.</em></>
    : later > 0 ? <>In good shape today. <em>{later} {later === 1 ? meta.noun : nouns} will need attention within {YEARS} years.</em></>
    : <>In good shape. <em>Nothing needs attention within {YEARS} years.</em></>;
  const open = alerts.filter((a) => a.status === 'open');
  const sfs = Object.entries(k.safety_factors) as [string, number][];
  const top = r.sensitivity.slice(0, 5);
  return <div className="page">
    <div className="hero">
      <div><div className="kick">{meta.title} · {r.segments.length} {nouns} · {YEARS}-year outlook</div><h1>{head}</h1>
        <div className="row" style={{ marginTop: 26, flexWrap: 'wrap' }}>
          <button className="btn pri" onClick={() => run(params, { notify: true })} disabled={running}><Play />{running ? 'Computing…' : 'Run simulation'}</button>
          <select className="sel" value="" onChange={(e) => e.target.value && setParams(PRESETS[asset][e.target.value].p)}><option value="">Try a scenario…</option>{Object.entries(PRESETS[asset]).map(([id, p]) => <option key={id} value={id}>{p.label} · {p.note}</option>)}</select>
        </div></div>
      <div className="score ringbox"><svg viewBox="0 0 160 160" className="ring" aria-hidden><circle cx="80" cy="80" r="66" className="rtrack" /><circle cx="80" cy="80" r="66" className="rfill" style={{ stroke: k.tint, strokeDasharray: `${(Math.max(0, Math.min(100, k.health_index)) / 100) * 414.7} 414.7` }} /></svg>
        <div className="rin"><b className="num" style={{ color: k.tint }}><Count to={k.health_index} /></b><span>Health index · {k.state.toLowerCase()}</span></div></div>

    </div>
    <div className="grid g6">
      {r.tiles.map((t: any) => <div key={t.k} className="panel stat"><div className="k">{t.k}</div><div className="v num" style={t.risk != null ? { color: tone(t.risk) } : undefined}><CountStr s={t.v} />{t.unit && <small>{t.unit}</small>}</div><div className="d">{t.d}</div></div>)}
    </div>
    <div className="grid g21" style={{ marginTop: 18 }}>
      <Card title="Risk over the next 15 years" sub={u ? `Mean risk across all components. The shaded band is the likely range (${fmt(u.at_year.low)}–${fmt(u.at_year.high)} % at year 15).` : "Mean risk across all components, with the best and worst for comparison."}>
        <div style={{ height: 300 }}><ResponsiveContainer><AreaChart data={rdata} margin={{ left: -18, right: 6, top: 8 }}>
          <defs><linearGradient id="gw" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="var(--or)" stopOpacity=".28" /><stop offset="100%" stopColor="var(--or)" stopOpacity="0" /></linearGradient></defs>
          <CartesianGrid stroke="rgba(var(--t),.07)" vertical={false} /><XAxis dataKey="year" tickLine={false} axisLine={false} stroke="var(--mute)" fontSize={12} tickMargin={8} /><YAxis domain={[0, 100]} tickLine={false} axisLine={false} stroke="var(--mute)" fontSize={12} />
          <Tooltip content={<ChartTip unit="%" labelPrefix="Year " />} /><ReferenceLine y={50} stroke="var(--ink)" strokeDasharray="3 5" strokeOpacity={.22} />
          {u && <Area type="monotone" dataKey="band" name="Likely range" stroke="none" fill="var(--or)" fillOpacity={0.2} isAnimationActive={false} />}
          <Area type="monotone" dataKey="worst_risk" name="Worst" stroke="var(--crit)" strokeWidth={1.2} fill="none" />
          <Area type="monotone" dataKey="network_risk" name="Average" stroke="var(--or)" strokeWidth={1.8} fill="url(#gw)" />
          <Area type="monotone" dataKey="best_risk" name="Best" stroke="var(--mute)" strokeWidth={1} fill="none" />
        </AreaChart></ResponsiveContainer></div>
      </Card>
      <Card title="Needs attention first" sub={`Top 5 ${nouns} by current risk`}>
        <div className="list">{ranked.slice(0, 5).map((s: any) => <div className="li" key={s.id}><span className="mono muted">{s.id}</span><div><div className="small" style={{ marginBottom: 6 }}>{s.name}</div><Bar value={s.risk} color={tone(s.risk)} /></div><span className="num" style={{ textAlign: 'right', color: tone(s.risk) }}>{fmt(s.risk)}%</span></div>)}</div>
      </Card>
    </div>
    <div style={{ marginTop: 18 }}><PlanSummary plan={r.plan} noun={nouns} /></div>
    <div className="grid g3" style={{ marginTop: 18 }}>
      <Card title="Biggest drivers" sub="What moves the result most">
        <div className="list" style={{ gap: 14 }}>{top.map((s: any) => <div key={s.key}><div className="row sb small" style={{ marginBottom: 6 }}><span>{s.label}</span><span className="num muted">{(s.share * 100).toFixed(0)}%</span></div><Bar value={s.share * 100} max={Math.max(30, top[0].share * 100)} color="#d8d3cc" /></div>)}</div>
      </Card>
      <Card title="Safety margins" sub="Governing component. Below 1.0 means a limit is exceeded.">
        <div className="list" style={{ gap: 14 }}>{sfs.map(([n, v]) => <div key={n}><div className="row sb small" style={{ marginBottom: 6 }}><span>{meta.limit_states?.[n] ?? n}{n === k.governing_limit_state && <span className="muted"> · governing</span>}</span><span className="num" style={{ color: v < 1.5 ? 'var(--crit)' : v < 2.5 ? 'var(--warn)' : 'var(--ink)' }}>{v > 99 ? '>99' : fmt(v, 2)}</span></div><Bar value={Math.min(v, 6)} max={6} color={v < 1.5 ? 'var(--crit)' : v < 2.5 ? 'var(--warn)' : '#8fd6b5'} /></div>)}</div>
      </Card>
      <Card title="Notes" sub={`${open.length} open alert${open.length === 1 ? '' : 's'}`}>
        <div className="list" style={{ gap: 12 }}>{r.diagnostics.slice(0, 4).map((d: string, i: number) => <div key={i} className="note">{d}</div>)}
          {open.slice(0, 2).map((a) => <div key={a.id} className="note" style={{ borderColor: a.level === 'alarm' ? 'var(--crit)' : 'var(--warn)' }}>{a.message}</div>)}</div>
      </Card>
    </div>
    <p className="muted small" style={{ marginTop: 28, maxWidth: 720 }}>{r.disclaimer}</p>
  </div>;
}
