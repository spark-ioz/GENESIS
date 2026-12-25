import type { AssetId } from './store';
export const STRUCT: Record<AssetId, { nums: string[]; select?: string }> = {
  pipeline: { nums: ['outer_diameter_mm', 'wall_thickness_mm', 'burial_depth_m'], select: 'coating' },
  bridge: { nums: ['n_arches', 'span_m', 'rise_ratio', 'deck_width_m', 'rib_area_m2'], select: 'material' },
  engine: { nums: ['cylinders', 'bore_mm', 'stroke_mm', 'rated_power_kw'], select: 'fuel' },
};
export const designOf = (asset: AssetId, p: Record<string, any>) => { const o: Record<string, any> = {}; const s = STRUCT[asset]; s.nums.forEach((k) => { if (p[k] != null) o[k] = p[k]; }); if (s.select && p[s.select] != null) o[s.select] = p[s.select]; return o; };
export interface Check { level: 'ok' | 'warn' | 'bad'; text: string }
export function checks(asset: AssetId, d: Record<string, any>, rpm = 1500): Check[] {
  const c: Check[] = [];
  if (asset === 'bridge') {
    const n = d.n_arches ?? 1, w = (d.span_m ?? 180) / n;
    if (w > 250) c.push({ level: 'bad', text: `Each arch spans ${w.toFixed(0)} m. That is beyond typical concrete arches. Add arches or shorten the span.` });
    else if (w > 160) c.push({ level: 'warn', text: `Each arch spans ${w.toFixed(0)} m. Long arches need a stiff rib.` });
    if ((d.rise_ratio ?? 0.15) < 0.1) c.push({ level: 'warn', text: 'A flat arch (rise below 10 % of span) pushes very hard on the abutments.' });
    if ((d.rib_area_m2 ?? 6) / Math.max(w, 1) < 0.02) c.push({ level: 'warn', text: 'The rib looks thin for this span. Increase the rib section area.' });
    if ((d.deck_width_m ?? 14) > 28) c.push({ level: 'warn', text: 'A very wide deck adds heavy load on the ribs.' });
    if (n >= 4) c.push({ level: 'warn', text: 'Many arches mean more piers in the river, so scour risk grows.' });
  } else if (asset === 'engine') {
    const sp = (2 * (d.stroke_mm ?? 215) * rpm) / 60000;
    if (sp > 10.5) c.push({ level: 'bad', text: `Mean piston speed is ${sp.toFixed(1)} m/s. Above about 10 m/s wear rises fast. Shorten the stroke or lower the speed.` });
    else if (sp > 9) c.push({ level: 'warn', text: `Mean piston speed is ${sp.toFixed(1)} m/s, near the upper limit.` });
    const kwl = (d.rated_power_kw ?? 1500) / (d.cylinders ?? 6) / (((Math.PI / 4) * (d.bore_mm ?? 170) ** 2 * (d.stroke_mm ?? 215)) / 1e6);
    if (kwl > 150) c.push({ level: 'warn', text: 'High power for the displacement. Expect hotter, harder-working cylinders.' });
    if ((d.stroke_mm ?? 215) / (d.bore_mm ?? 170) > 1.7) c.push({ level: 'warn', text: 'Very long stroke compared with the bore.' });
  } else {
    const dt = (d.outer_diameter_mm ?? 900) / Math.max(d.wall_thickness_mm ?? 11, 1);
    if (dt > 120) c.push({ level: 'bad', text: `Diameter-to-wall ratio is ${dt.toFixed(0)}. The pipe is very thin for its size.` });
    else if (dt > 90) c.push({ level: 'warn', text: `Diameter-to-wall ratio is ${dt.toFixed(0)}. Check pressure and buckling margins.` });
    if ((d.burial_depth_m ?? 1.8) < 0.9) c.push({ level: 'warn', text: 'Shallow cover. Traffic loads reach the pipe.' });
  }
  if (!c.length) c.push({ level: 'ok', text: 'No obvious problems with this design.' });
  return c;
}
export const summary = (asset: AssetId, d: Record<string, any>): [string, string][] => {
  if (asset === 'bridge') { const n = d.n_arches ?? 1, L = d.span_m ?? 180; return [['Total length', `${L} m`], ['Arches', `${n} × ${(L / n).toFixed(0)} m`], ['Rise', `${((L / n) * (d.rise_ratio ?? 0.15)).toFixed(1)} m`], ['Deck width', `${d.deck_width_m ?? 14} m`]]; }
  if (asset === 'engine') { const v = ((Math.PI / 4) * (d.bore_mm ?? 170) ** 2 * (d.stroke_mm ?? 215) * (d.cylinders ?? 6)) / 1e6; return [['Cylinders', `${d.cylinders ?? 6}`], ['Displacement', `${v.toFixed(1)} L`], ['Power', `${((d.rated_power_kw ?? 1500) / 1000).toFixed(2)} MW`], ['Per cylinder', `${((d.rated_power_kw ?? 1500) / (d.cylinders ?? 6)).toFixed(0)} kW`]]; }
  return [['Outer diameter', `${d.outer_diameter_mm ?? 900} mm`], ['Wall', `${d.wall_thickness_mm ?? 11} mm`], ['D / t', ((d.outer_diameter_mm ?? 900) / (d.wall_thickness_mm ?? 11)).toFixed(0)], ['Cover', `${d.burial_depth_m ?? 1.8} m`]];
};
