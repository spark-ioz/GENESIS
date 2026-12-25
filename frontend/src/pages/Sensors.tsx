import { Check, Trash2 } from 'lucide-react';
import { send } from '../api';
import { Card, PageHead, Pill, Spark, fmt } from '../ui';
import { useStore } from '../store';

const C: Record<string, string> = { ok: 'var(--ok)', warn: 'var(--warn)', alarm: 'var(--crit)' };
export default function Sensors() {
  const { sensors, sensorHistory, alerts, refreshAlerts } = useStore();
  const list = sensors?.sensors ?? [];
  return <div className="page">
    <PageHead title="Sensors & alerts" sub="Simulated telemetry that responds to your scenario. No real hardware is connected.">
      <Pill color="var(--ok)">LIVE · 2.5 s</Pill></PageHead>
    <div className="grid g3" style={{ gridTemplateColumns: 'repeat(auto-fill,minmax(260px,1fr))' }}>
      {list.map((s: any) => <div key={s.id} className="panel sens" style={s.status !== 'ok' ? { borderColor: `color-mix(in srgb, ${C[s.status]} 55%, transparent)` } : undefined}>
        <div className="top"><span className="mono" style={{ color: 'var(--mute)', fontSize: 12.5 }}>{s.id} · {s.segment}</span><Pill color={C[s.status]}>{s.status === 'ok' ? 'normal' : s.status}</Pill></div>
        <div className="nm">{s.name}</div><div className="big num" style={{ color: s.status === 'ok' ? 'var(--ink)' : C[s.status] }}>{fmt(s.value, s.type === 'flow' || s.type === 'vibration' ? 2 : 1)}<small>{s.unit}</small></div>
        <Spark data={sensorHistory[s.id] ?? []} color={C[s.status]} w={220} h={38} /><div className="muted small" style={{ marginTop: 6 }}>warn {s.warn} · alarm {s.alarm}</div>
      </div>)}
    </div>
    <div style={{ height: 18 }} /><Card title="Alert log" className="" sub="Raised automatically when a reading crosses its limit." right={<button className="btn sm danger" onClick={async () => { await send('/api/v1/alerts', 'DELETE'); refreshAlerts(); }}><Trash2 />Clear</button>}>
      {alerts.length === 0 ? <p className="muted small">No alerts yet. Try a harsher scenario from the Dashboard.</p> :
        <table className="t"><thead><tr><th>Time</th><th>Level</th><th>Sensor</th><th>Message</th><th>Status</th><th /></tr></thead><tbody>
          {alerts.slice(0, 30).map((a) => <tr key={a.id}><td className="mono muted">{new Date(a.created_at).toLocaleTimeString()}</td><td style={{ color: C[a.level] }}>{a.level.toUpperCase()}</td><td className="mono">{a.sensor_id}</td><td>{a.message}</td><td className="muted">{a.status}</td>
            <td>{a.status === 'open' && <button className="btn sm" onClick={async () => { await send(`/api/v1/alerts/${a.id}/ack`, 'POST'); refreshAlerts(); }}><Check />Acknowledge</button>}</td></tr>)}</tbody></table>}
    </Card>
  </div>;
}
