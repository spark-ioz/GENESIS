import type { AssetId } from './store';
export const STRUCT: Record<AssetId, { nums: string[]; select?: string }> = {
  pipeline: { nums: ['outer_diameter_mm', 'wall_thickness_mm', 'burial_depth_m'], select: 'coating' },
  bridge: { nums: ['n_arches', 'span_m', 'rise_ratio', 'deck_width_m', 'rib_area_m2'], select: 'material' },
  engine: { nums: ['cylinders', 'bore_mm', 'stroke_mm', 'rated_power_kw'], select: 'fuel' },
  tank: { nums: ['diameter_m', 'height_m', 'shell_t_bottom_mm', 'shell_t_top_mm'], select: 'roof' },
  turbine: { nums: ['rotor_diameter_m', 'hub_height_m', 'tower_diameter_m', 'tower_wall_mm'], select: 'site' },
  dam: { nums: ['dam_height_m', 'base_width_m', 'crest_width_m', 'reservoir_pct'], select: 'rock' },
  vessel: { nums: ['diameter_mm', 'length_m', 'wall_mm', 'design_pressure_bar'], select: 'material' },
};
export const designOf = (asset: AssetId, p: Record<string, any>) => { const o: Record<string, any> = {}; const s = STRUCT[asset]; s.nums.forEach((k) => { if (p[k] != null) o[k] = p[k]; }); if (s.select && p[s.select] != null) o[s.select] = p[s.select]; if (asset === 'tank' && p.fill_pct != null) o.fill_pct = p.fill_pct; return o; };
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
  } else if (asset === 'tank') {
    const hd = (d.height_m ?? 14) / (d.diameter_m ?? 30);
    if (hd > 0.9) c.push({ level: 'warn', text: 'A tall, narrow tank has high wall stress and weaker wind stability. Widen the tank or thicken the bottom courses.' });
    if ((d.shell_t_top_mm ?? 7) < 5.5) c.push({ level: 'warn', text: 'The top course is very thin. It may buckle under wind or vacuum.' });
    if ((d.shell_t_bottom_mm ?? 14) < (d.shell_t_top_mm ?? 7)) c.push({ level: 'bad', text: 'The bottom courses should be at least as thick as the top ones.' });
    if ((d.diameter_m ?? 30) > 60 && d.roof !== 'floating') c.push({ level: 'warn', text: 'Very wide tanks usually have a floating roof to cut vapour loss.' });
  } else if (asset === 'turbine') {
    const slender = (d.hub_height_m ?? 90) / (d.tower_diameter_m ?? 4.6);
    if (slender > 24) c.push({ level: 'warn', text: `The tower is slender (${slender.toFixed(0)} times its diameter). Expect large sway and fatigue.` });
    if ((d.tower_wall_mm ?? 30) < 20) c.push({ level: 'warn', text: 'A thin tower wall has low buckling and fatigue margin.' });
    if ((d.rotor_diameter_m ?? 120) / 2 > (d.hub_height_m ?? 90) * 0.8) c.push({ level: 'bad', text: 'The blade tip would come too close to the ground. Raise the hub or shorten the blades.' });
  } else if (asset === 'dam') {
    const bh = (d.base_width_m ?? 48) / (d.dam_height_m ?? 60);
    if (bh < 0.7) c.push({ level: 'bad', text: `The base is only ${(bh * 100).toFixed(0)} % of the height. A gravity dam usually needs about 80 % or more.` });
    else if (bh < 0.8) c.push({ level: 'warn', text: 'The base is narrow for this height. Sliding and overturning margins will be thin.' });
    if ((d.crest_width_m ?? 8) < 5) c.push({ level: 'warn', text: 'A narrow crest gives little room for roads and offers weak impact resistance.' });
    if ((d.reservoir_pct ?? 88) > 95) c.push({ level: 'warn', text: 'The reservoir level leaves very little freeboard for floods.' });
  } else if (asset === 'vessel') {
    const rt = ((d.diameter_mm ?? 1800) / 2) / Math.max(d.wall_mm ?? 28, 1);
    const need = ((d.design_pressure_bar ?? 25) / 10 * ((d.diameter_mm ?? 1800) / 2)) / (138 * 0.85 - 0.6 * (d.design_pressure_bar ?? 25) / 10);
    if ((d.wall_mm ?? 28) < need) c.push({ level: 'bad', text: `The wall is thinner than the ${need.toFixed(0)} mm needed for the design pressure.` });
    else if ((d.wall_mm ?? 28) < need * 1.25) c.push({ level: 'warn', text: `The wall has little corrosion allowance over the ${need.toFixed(0)} mm required.` });
    if (rt > 80) c.push({ level: 'warn', text: 'The shell is thin for its radius. Check external pressure and buckling.' });
    if ((d.length_m ?? 8) * 1000 / (d.diameter_mm ?? 1800) > 8) c.push({ level: 'warn', text: 'A very long, narrow vessel is hard to support. Check the skirt and saddles.' });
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
  if (asset === 'tank') { const D = d.diameter_m ?? 30, H = d.height_m ?? 14; return [['Diameter', `${D} m`], ['Height', `${H} m`], ['Capacity', `${((Math.PI / 4) * D * D * H * 0.85 / 1000).toFixed(1)} ML`], ['Bottom wall', `${d.shell_t_bottom_mm ?? 14} mm`]]; }
  if (asset === 'turbine') { const R = (d.rotor_diameter_m ?? 120) / 2; return [['Rotor', `${d.rotor_diameter_m ?? 120} m`], ['Hub height', `${d.hub_height_m ?? 90} m`], ['Swept area', `${(Math.PI * R * R / 1000).toFixed(1)} k m²`], ['Tower wall', `${d.tower_wall_mm ?? 30} mm`]]; }
  if (asset === 'dam') { const H = d.dam_height_m ?? 60, B = d.base_width_m ?? 48; return [['Height', `${H} m`], ['Base', `${B} m`], ['Base / height', `${((B / H) * 100).toFixed(0)} %`], ['Crest', `${d.crest_width_m ?? 8} m`]]; }
  if (asset === 'vessel') { const D = (d.diameter_mm ?? 1800) / 1000, L = d.length_m ?? 8; return [['Diameter', `${D.toFixed(1)} m`], ['Length', `${L} m`], ['Volume', `${((Math.PI / 4) * D * D * L).toFixed(0)} m³`], ['Wall', `${d.wall_mm ?? 28} mm`]]; }
  return [['Outer diameter', `${d.outer_diameter_mm ?? 900} mm`], ['Wall', `${d.wall_thickness_mm ?? 11} mm`], ['D / t', ((d.outer_diameter_mm ?? 900) / (d.wall_thickness_mm ?? 11)).toFixed(0)], ['Cover', `${d.burial_depth_m ?? 1.8} m`]];
};
