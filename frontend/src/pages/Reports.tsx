import { Fragment } from 'react';
import { Download, Printer } from 'lucide-react';
import { Card, PageHead, Pill, download, fmt, tone } from '../ui';
import { YEARS, useStore } from '../store';
import { PlanFull } from './PlanView';
import FixPlanner from './FixPlanner';

export default function Reports() {
  const { result: r, meta, params, spec } = useStore();
  if (!r) return <div className="page"><PageHead title="Reports" /></div>;
  const k = r.kpis; const ranked = [...r.segments].sort((a: any, b: any) => b.risk - a.risk);
  const yrs = [0, 3, 5, 10, YEARS];
  const csv = () => download(`genesis-${meta.id}-report.csv`, ['year,mean_risk_pct,worst_risk_pct,best_risk_pct', ...r.timeline.map((t: any) => [t.year, t.network_risk, t.worst_risk, t.best_risk].join(','))].join('\n'));
  return <div className="page">
    <div className="printhead"><span>GENESIS · CONDITION REPORT</span><span>{meta.title} · {new Date().toLocaleDateString()}</span></div>
    <PageHead title="Condition report" sub={`${meta.title} · ${new Date().toLocaleDateString(undefined, { dateStyle: 'long' })}`}>
      <button className="btn" onClick={csv}><Download />Timeline CSV</button><button className="btn pri" onClick={() => window.print()}><Printer />Print / PDF</button></PageHead>
    <Card title="Summary" sub={`Overall state: ${k.state.toLowerCase()}`}>
      <div className="grid g3" style={{ gap: 26 }}>{r.tiles.map((t: any) => <div key={t.k}><div className="muted small">{t.k}</div><div className="num" style={{ fontSize: 30, fontWeight: 300, letterSpacing: '-.04em', color: t.risk != null ? tone(t.risk) : undefined }}>{t.v}<small className="muted" style={{ fontSize: 13, marginLeft: 4 }}>{t.unit}</small></div><div className="muted small">{t.d}</div></div>)}</div>
    </Card>
    <div style={{ height: 18 }} />
    <div style={{ height: 18 }} /><PlanFull plan={r.plan} nouns={meta.nouns} />
    <div style={{ height: 18 }} /><FixPlanner />
    <div style={{ height: 18 }} />
    <Card title="Risk over time" sub="Selected years">
      <table className="t"><thead><tr><th>Year</th><th>Average</th><th>Worst</th><th>Best</th></tr></thead><tbody>{yrs.map((y) => { const t = r.timeline[y]; return <tr key={y}><td>{y === 0 ? 'Today' : `+${y} years`}</td><td className="num" style={{ color: tone(t.network_risk) }}>{fmt(t.network_risk)}%</td><td className="num" style={{ color: tone(t.worst_risk) }}>{fmt(t.worst_risk)}%</td><td className="num">{fmt(t.best_risk)}%</td></tr>; })}</tbody></table>
    </Card>
    <div style={{ height: 18 }} />
    <Card title={`All ${meta.nouns}`} sub="Sorted by current risk">
      <table className="t"><thead><tr><th>ID</th><th>Name</th><th>Now</th><th>In {YEARS} yr</th><th>Time to 50 %</th><th>Governing</th></tr></thead><tbody>
        {ranked.map((s: any) => <tr key={s.id}><td className="mono muted">{s.id}</td><td>{s.name}</td><td className="num" style={{ color: tone(s.risk) }}>{fmt(s.risk)}%</td><td className="num" style={{ color: tone(s.risk_series[YEARS]) }}>{fmt(s.risk_series[YEARS])}%</td><td className="num">{s.rul_years >= 100 ? '>100' : fmt(s.rul_years, 0)} yr</td><td className="muted">{meta.limit_states?.[s.governing] ?? s.governing}</td></tr>)}</tbody></table>
    </Card>
    <div style={{ height: 18 }} />
    <Card title="Assumptions" sub="Inputs used for this report">
      <div className="kv" style={{ gridTemplateColumns: '1fr 1fr 1fr 1fr', rowGap: 12 }}>{spec?.selects.map((q) => <Fragment key={q.key}><span>{q.label}</span><span>{q.options.find((o) => o.id === params[q.key])?.label ?? params[q.key] ?? '—'}</span></Fragment>)}{spec?.parameters.map((p) => <Fragment key={p.key}><span>{p.label}</span><span className="num">{fmt(params[p.key] ?? p.default, p.step < 1 ? 2 : 0)} {p.unit}</span></Fragment>)}</div>
    </Card>
    <p className="muted small" style={{ marginTop: 24, maxWidth: 720 }}>{r.disclaimer}</p>
  </div>;
}
