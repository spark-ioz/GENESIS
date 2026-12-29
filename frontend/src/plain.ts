/** Turns a model run into a short note in easy English, and finds the dangerous situations worth an email. */
export interface Plain { level: 'ok' | 'warning' | 'critical'; title: string; lines: string[] }
export interface Danger { key: string; headline: string; lines: string[] }

const nice = (k: string, names: Record<string, string>) => (names[k] ?? k.replace(/_/g, ' ')).toLowerCase();
const yrs = (n: number) => (n < 1 ? 'less than a year' : `about ${Math.round(n)} year${Math.round(n) === 1 ? '' : 's'}`);

export function plainSummary(r: any, meta: any, label: string): Plain | null {
  const k = r?.kpis; if (!k) return null; const names = meta?.limit_states ?? {}; const noun = (meta?.noun ?? 'part');
  const sf: Record<string, number> = k.safety_factors ?? {}; const sfs = Object.entries(sf).map(([key, v]) => [key, Number(v)] as const).sort((a, b) => a[1] - b[1]);
  const failing = sfs.filter(([, v]) => v < 1), low = sfs.filter(([, v]) => v >= 1 && v < 1.5);
  const worst = k.worst_risk ?? 0; const soon = !k.rul_capped && k.rul_years != null && k.rul_years <= 10;
  const level: Plain['level'] = failing.length || worst >= 50 ? 'critical' : low.length || worst >= 25 || soon ? 'warning' : 'ok';
  const lines: string[] = [];
  lines.push(level === 'critical' ? `The ${label.toLowerCase()} is in a dangerous state. Its health score is ${Math.round(k.health_index)} out of 100.`
    : level === 'warning' ? `The ${label.toLowerCase()} works, but some parts are getting weak. Its health score is ${Math.round(k.health_index)} out of 100.`
    : `The ${label.toLowerCase()} looks healthy. Its health score is ${Math.round(k.health_index)} out of 100.`);
  const seg = r.segments?.find((s: any) => s.id === k.worst_segment) ?? [...(r.segments ?? [])].sort((a: any, b: any) => b.risk - a.risk)[0];
  if (seg) lines.push(`The weakest ${noun} is ${seg.name}, with a ${Math.round(seg.risk)}% chance of trouble.`);
  if (failing.length) lines.push(`These checks fail: ${failing.map(([key]) => nice(key, names)).join(', ')}.`);
  else if (low.length) lines.push(`These checks have little spare margin: ${low.slice(0, 3).map(([key]) => nice(key, names)).join(', ')}.`);
  else if (k.governing_limit_state) lines.push(`The main thing to watch is ${nice(k.governing_limit_state, names)}, and it is still safe.`);
  if (k.rul_years != null) lines.push(k.rul_capped ? 'The risk should stay below 50% for the whole forecast.' : `The risk may pass 50% in ${yrs(k.rul_years)} if nothing changes.`);
  const item = r.plan?.items?.[0]; if (item && item.status !== 'ok' && item.when) lines.push(`Suggested step: ${item.name}. ${item.when}.`);
  else if (level === 'ok') lines.push('No repair is needed now. Keep inspecting as planned.');
  const title = level === 'critical' ? 'Act soon' : level === 'warning' ? 'Keep an eye on it' : 'All good';
  return { level, title, lines: lines.slice(0, 5) };
}

/** Only the most dangerous situations: a failing safety check, very high risk, or a sensor alarm. */
export function dangers(r: any, meta: any, alarms: any[]): Danger[] {
  const out: Danger[] = []; const k = r?.kpis; if (!k) return out; const names = meta?.limit_states ?? {};
  Object.entries(k.safety_factors ?? {}).forEach(([key, v]) => { if (Number(v) < 1) out.push({ key: `sf:${key}`, headline: `${nice(key, names)} check fails`, lines: [`Safety factor is ${Number(v).toFixed(2)} (below 1 means it fails).`, `Weakest part: ${k.worst_segment ?? 'see the app'}.`] }); });
  if ((k.worst_risk ?? 0) >= 50) out.push({ key: 'risk50', headline: `Very high risk: ${Math.round(k.worst_risk)}%`, lines: [`Weakest part: ${r.segments?.find((s: any) => s.id === k.worst_segment)?.name ?? k.worst_segment}.`, 'Risk above 50% means trouble is more likely than not over the forecast.'] });
  alarms.filter((a) => a.status === 'open' && a.level === 'alarm').slice(0, 2).forEach((a) => out.push({ key: `alarm:${a.sensor_id}`, headline: `Sensor alarm ${a.sensor_id}`, lines: [String(a.message ?? 'A sensor is outside its safe range.').slice(0, 180)] }));
  return out.slice(0, 4);
}
