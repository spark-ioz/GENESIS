import { useEffect, useState } from 'react';
import { Check, Play } from 'lucide-react';
import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { send } from '../api';
import { useStore, YEARS } from '../store';
import { ChartTip, Card, fmt, tone } from '../ui';
import { money } from '../insight';

/** "What if you fix it?" - every fix is run through the same physics and ranked by risk removed per dollar. */
export default function FixPlanner() {
  const { asset, params, setParams, result } = useStore();
  const [sel, setSel] = useState<string[]>([]); const [d, setD] = useState<any>(null); const [applied, setApplied] = useState(false);
  useEffect(() => { setSel([]); setApplied(false); }, [asset]);
  useEffect(() => {
    let dead = false; const t = setTimeout(() => { send('/api/v1/engine/fix', 'POST', { asset, parameters: params, fixes: sel }).then((r) => { if (!dead) setD(r); }).catch(() => {}); }, 200);
    return () => { dead = true; clearTimeout(t); };
  }, [asset, params, sel, result?.simulation_id]);
  if (!d) return <Card title="What if you fix it?" sub="Working out the effect of each fix…"><div className="skel" style={{ width: '60%' }} /></Card>;
  const c = d.combined; const toggle = (id: string) => { setApplied(false); setSel((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id])); };
  const chart = c ? c.mean_before.map((b: number, i: number) => ({ year: i, before: b, after: c.mean_after[i] })) : [];
  return <Card title="What if you fix it?" sub={`Each fix is tried on its own and ranked by risk removed per $100k. Tick one or more to see them combined. ${d.note}`}>
    <div className="fixlist">{d.fixes.length === 0 && <div className="muted small">Nothing here changes the risk much. The current design is already in good shape.</div>}
      {d.fixes.map((f: any, i: number) => <label key={f.id} className={`fixrow ${sel.includes(f.id) ? 'on' : ''}`}>
        <input type="checkbox" checked={sel.includes(f.id)} onChange={() => toggle(f.id)} /><span className="box">{sel.includes(f.id) && <Check size={13} />}</span>
        <div className="fx"><div><b>{f.label}</b>{i === 0 && <span className="best">Best value</span>}</div><div className="muted small">{f.desc}</div></div>
        <div className="fn"><span className="num">{money(f.cost)}</span><span className="muted small">cost</span></div>
        <div className="fn"><span className="num" style={{ color: tone(f.after.mean15) }}>{fmt(f.after.mean15)}%</span><span className="muted small">risk at {YEARS} yr</span></div>
        <div className="fn"><span className="num">−{fmt(f.gain)}</span><span className="muted small">{f.per_100k == null ? 'no direct cost' : `${fmt(f.per_100k)} per $100k`}</span></div>
      </label>)}</div>
    {c && <div className="fixsum">
      <div className="fixnums">
        <div><div className="muted small">Total cost</div><div className="num big">{money(c.cost)}</div></div>
        <div><div className="muted small">Average risk at {YEARS} yr</div><div className="num big"><span className="muted">{fmt(c.before.mean15)}%</span> → <span style={{ color: tone(c.after.mean15) }}>{fmt(c.after.mean15)}%</span></div></div>
        <div><div className="muted small">Worst part at {YEARS} yr</div><div className="num big"><span className="muted">{fmt(c.before.worst15, 0)}%</span> → <span style={{ color: tone(c.after.worst15) }}>{fmt(c.after.worst15, 0)}%</span></div></div>
        <div><div className="muted small">To rebuild</div><div className="num big"><span className="muted">{c.before.rebuild}</span> → <span style={{ color: c.after.rebuild ? 'var(--crit)' : 'var(--ok)' }}>{c.after.rebuild}</span></div></div>
      </div>
      <div style={{ height: 190 }}><ResponsiveContainer><LineChart data={chart} margin={{ left: -18, top: 8, right: 6 }}><CartesianGrid stroke="rgba(var(--t),.07)" vertical={false} /><XAxis dataKey="year" stroke="var(--mute)" fontSize={12} tickLine={false} axisLine={false} /><YAxis domain={[0, 100]} stroke="var(--mute)" fontSize={12} tickLine={false} axisLine={false} />
        <Tooltip content={<ChartTip unit="%" labelPrefix="Year " />} /><Legend iconType="plainline" wrapperStyle={{ fontSize: 12 }} />
        <Line type="monotone" dataKey="before" name="Today's plan" stroke="var(--mute)" strokeWidth={1.6} strokeDasharray="5 4" dot={false} />
        <Line type="monotone" dataKey="after" name="With these fixes" stroke="var(--or)" strokeWidth={2} dot={false} /></LineChart></ResponsiveContainer></div>
      <div className="row" style={{ flexWrap: 'wrap' }}>
        <button className="btn pri" onClick={() => { setParams(c.params); setApplied(true); }}>{applied ? <><Check />Applied to the simulation</> : <><Play />Apply these fixes to the simulation</>}</button>
        <button className="btn" onClick={() => { setSel([]); setApplied(false); }}>Clear</button>
        <span className="muted small">Applying changes your inputs (for example coating, pit depth), so every page updates. You can undo it with Reset in Settings.</span></div>
    </div>}
  </Card>;
}
