import { Card, Pill, fmt } from '../ui';
import { YEARS } from '../store';

const COL: Record<string, string> = { rebuild: 'var(--crit)', repair: 'var(--hot)', monitor: 'var(--warn)' };
const LBL: Record<string, string> = { rebuild: 'Rebuild', repair: 'Repair', monitor: 'Monitor' };
const EFF: Record<string, string> = { high: 'high effort', medium: 'medium effort', low: 'low effort' };

export function PlanSummary({ plan, noun }: { plan: any; noun: string }) {
  const c = plan.counts; const top = plan.items.slice(0, 4);
  return <Card title={`After ${YEARS} years`} sub={top.length ? `${c.rebuild} to rebuild · ${c.repair} to repair · ${c.monitor} to monitor${plan.total_cost ? ` · about $${Math.round(plan.total_cost / 1000).toLocaleString()}k` : ''}` : `No ${noun} needs action within ${YEARS} years.`}>
    <div className="list" style={{ gap: 14 }}>{top.map((x: any) => <div key={x.id} className="plan-row">
      <span className="mono muted">{x.id}</span><div><div className="small">{x.name} <span className="muted">· {x.cause}</span></div><div className="muted small">{x.when}</div></div><Pill color={COL[x.status]}>{LBL[x.status].toLowerCase()}</Pill></div>)}</div>
    {top.length > 0 && <div className="row" style={{ marginTop: 18, flexWrap: 'wrap' }}><a className="btn sm" href="#/reports">Full action plan</a><a className="btn sm" href="#/reports">What if I fix it?</a></div>}
  </Card>;
}

export function PlanFull({ plan, nouns }: { plan: any; nouns: string }) {
  if (!plan.items.length) return <Card title="Damage and action plan" sub={`All ${nouns} stay healthy over ${YEARS} years. Keep inspecting on the normal schedule.`}><span /></Card>;
  const c = plan.counts;
  return <div>
    <div className="ph" style={{ marginBottom: 16 }}><div><h1 style={{ fontSize: 30 }}>Damage and action plan</h1><p style={{ fontSize: 14.5 }}>Where damage is expected by year {YEARS}, why it happens, and what to do. {c.rebuild} to rebuild, {c.repair} to repair, {c.monitor} to monitor, {c.ok} healthy.</p></div></div>
    <div className="list" style={{ gap: 14 }}>{plan.items.map((x: any) => <div key={x.id} className="panel card plan-card">
      <div className="row sb" style={{ flexWrap: 'wrap' }}>
        <div><span className="mono muted">{x.id}</span> <b style={{ fontSize: 17, fontWeight: 600, letterSpacing: '-.02em' }}>{x.name}</b> <span className="muted small">· {x.zone}</span></div>
        <div className="row"><span className="num small muted">{fmt(x.risk_now)}% now → {fmt(x.risk_15)}% in {YEARS} yr</span><Pill color={COL[x.status]}>{LBL[x.status].toLowerCase()} · {EFF[x.effort]}</Pill></div></div>
      <div className="small" style={{ margin: '10px 0 2px' }}><b>{x.cause}.</b> <span className="muted">{x.damage}</span></div>
      <div className="small" style={{ color: COL[x.status], marginBottom: 14 }}>{x.when}</div>
      <div className="plan-cols">
        <div><div className="eyebrow">How to prevent it</div><ul>{x.prevent.map((t: string) => <li key={t}>{t}</li>)}</ul></div>
        <div><div className="eyebrow">How to repair it</div><ul>{x.repair.map((t: string) => <li key={t}>{t}</li>)}</ul></div>
        {x.rebuild.length > 0 && <div><div className="eyebrow">How to rebuild it</div><ul>{x.rebuild.map((t: string) => <li key={t}>{t}</li>)}</ul></div>}
      </div></div>)}</div>
  </div>;
}
