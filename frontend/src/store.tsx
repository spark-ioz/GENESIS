import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { get, send } from './api';

export type AssetId = 'pipeline' | 'bridge' | 'engine';
export const YEARS = 15;
export interface Param { key: string; label: string; unit: string; min: number; max: number; default: number; step: number; group: string }
export interface Spec { asset: any; parameters: Param[]; selects: { key: string; label: string; options: { id: string; label: string }[] }[]; defaults: Record<string, any> }
export interface Settings { quality: 'low' | 'medium' | 'high'; autoRotate: boolean; live: boolean; theme: 'dark' | 'light' }
type Preset = { label: string; note: string; p: Record<string, any> };
export const PRESETS: Record<AssetId, Record<string, Preset>> = {
  pipeline: {
    baseline: { label: 'Baseline', note: 'Mid-life coal-tar steel main', p: {} },
    healthy: { label: 'New build', note: '3LPE coating with cathodic protection', p: { pipe_age_years: 2, coating: '3lpe', cp_effectiveness_pct: 90, pit_depth_mm: 0, inspection_age_years: 0, wall_thickness_mm: 12 } },
    aging: { label: 'Ageing network', note: '45-year-old bare steel, wet clay', p: { pipe_age_years: 45, coating: 'none', soil_humidity_pct: 75, resistivity_ohm_cm: 1400, pit_depth_mm: 3, inspection_age_years: 12, soil_ph: 5.8, chloride_ppm: 400 } },
    surge: { label: 'Surge event', note: 'High pressure, fast valve closure', p: { pressure_psi: 450, flow_velocity_m_s: 3, closure_time_s: 3, cycles_per_day: 200 } },
    seismic: { label: 'Seismic zone', note: 'PGA 0.5 g with shallow cover', p: { seismic_pga_g: 0.5, burial_depth_m: 1.0, traffic_load_kn: 300 } },
    corrosive: { label: 'Corrosive soil', note: 'Low pH, high chloride, no protection', p: { soil_ph: 4.2, chloride_ppm: 2500, sulfate_ppm: 1500, resistivity_ohm_cm: 900, cp_effectiveness_pct: 0, pipe_age_years: 30 } },
  },
  bridge: {
    baseline: { label: 'Baseline', note: '32-year-old concrete arch', p: {} },
    healthy: { label: 'New build', note: 'Good cover, clean air, no cracks', p: { bridge_age_years: 2, cover_mm: 60, chloride_ppm: 20, crack_width_mm: 0, scour_depth_m: 0, inspection_age_years: 0 } },
    coastal: { label: 'Coastal ageing', note: '70 years in salt air, thin cover', p: { bridge_age_years: 70, chloride_ppm: 1500, cover_mm: 28, crack_width_mm: 0.5, humidity_pct: 85, inspection_age_years: 10 } },
    flood: { label: 'Flood scour', note: 'Fast river and a deep scour hole', p: { river_velocity_m_s: 5, scour_depth_m: 3.5, foundation_embed_m: 5 } },
    traffic: { label: 'Heavy traffic', note: '40 000 vehicles a day, many trucks', p: { adt: 40000, heavy_pct: 35, traffic_load_kn_m: 80 } },
    quake: { label: 'Earthquake', note: 'Strong ground motion and gale', p: { seismic_pga_g: 0.5, wind_speed_m_s: 45 } },
  },
  engine: {
    baseline: { label: 'Baseline', note: '1.5 MW genset, 22 000 h', p: {} },
    healthy: { label: 'Fresh overhaul', note: 'Low hours, clean oil, healthy cooling', p: { running_hours: 1500, oil_hours: 50, soot_pct: 0.4, inspection_age_years: 0.5, cooling_eff_pct: 98, vibration_mm_s: 1.8, filter_dp_kpa: 1 } },
    overload: { label: 'Overloaded', note: '110 % load, hot exhaust, high boost', p: { load_pct: 110, exhaust_temp_c: 640, boost_bar: 3.2, coolant_temp_c: 98, oil_temp_c: 112 } },
    neglect: { label: 'Neglected', note: 'Old oil, dirty filter, worn engine', p: { running_hours: 70000, oil_hours: 1400, soot_pct: 4.5, filter_dp_kpa: 7, vibration_mm_s: 14, inspection_age_years: 10 } },
    hot: { label: 'Hot climate', note: '48 °C ambient and weak cooling', p: { ambient_temp_c: 48, cooling_eff_pct: 70, coolant_temp_c: 96 } },
    cycling: { label: 'Standby cycling', note: 'Frequent starts and stops', p: { start_stop_per_year: 2500, hours_per_year: 600 } },
  },
};
interface Store {
  asset: AssetId; setAsset(a: AssetId): void; assets: any[]; meta: any;
  spec: Spec | null; params: Record<string, any>; setParam(k: string, v: any): void; setParams(p: Record<string, any>): void; resetParams(): void;
  result: any; run(p?: Record<string, any>): Promise<any>; running: boolean; error: string | null; online: boolean;
  history: any[]; refreshHistory(): void; deleteRun(id: string): void;
  sensors: any | null; alerts: any[]; refreshAlerts(): void; sensorHistory: Record<string, number[]>;
  models: any[]; refreshModels(): void; activeModel: string; setActiveModel(id: string): void;
  settings: Settings; setSettings(s: Partial<Settings>): void;
}
const Ctx = createContext<Store>(null as unknown as Store);
export const useStore = () => useContext(Ctx);
const ls = <T,>(k: string, d: T): T => { try { const v = localStorage.getItem(k); return v ? { ...(d as any), ...JSON.parse(v) } : d; } catch { return d; } };
const save = (k: string, v: unknown) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* ignore */ } };
const HOR = [2, 5, 10, 30, 90, 365];

export function StoreProvider({ children }: { children: ReactNode }) {
  const [asset, setAssetState] = useState<AssetId>(() => { try { const a = localStorage.getItem('genesis-asset'); return a === 'bridge' || a === 'engine' ? a : 'pipeline'; } catch { return 'pipeline'; } });
  const [assets, setAssets] = useState<any[]>([]);
  const [spec, setSpec] = useState<Spec | null>(null);
  const [params, setParamsState] = useState<Record<string, any>>({});
  const [result, setResult] = useState<any>(null);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [online, setOnline] = useState(true);
  const [history, setHistory] = useState<any[]>([]);
  const [sensors, setSensors] = useState<any>(null);
  const [alerts, setAlerts] = useState<any[]>([]);
  const [sensorHistory, setSensorHistory] = useState<Record<string, number[]>>({});
  const [models, setModels] = useState<any[]>([]);
  const [activeModel, setActive] = useState('underground-pipeline-demo');
  const [settings, setSettingsState] = useState<Settings>(() => ({ quality: 'medium', autoRotate: false, live: true, theme: 'dark' as const, ...ls<Partial<Settings>>('genesis-settings', {}) }));
  const seq = useRef(0); const ready = useRef<AssetId | null>(null);

  const refreshHistory = useCallback(() => { get(`/api/v1/simulations?limit=12&asset=${asset}`).then((d) => setHistory(d.items)).catch(() => {}); }, [asset]);
  const refreshAlerts = useCallback(() => { get('/api/v1/alerts').then((d) => setAlerts(d.items)).catch(() => {}); }, []);
  const refreshModels = useCallback(() => { get('/api/v1/models').then((d) => setModels(d.items)).catch(() => {}); }, []);

  const run = useCallback(async (p?: Record<string, any>) => {
    const id = ++seq.current; setRunning(true); setError(null);
    try {
      const r = await send('/api/v1/engine/run', 'POST', { asset, parameters: p ?? params, horizons_days: HOR });
      if (id === seq.current) { setResult(r); setOnline(true); refreshHistory(); }
      return r;
    } catch (e: any) { if (id === seq.current) { setError(e.message); setOnline(false); } return null; }
    finally { if (id === seq.current) setRunning(false); }
  }, [asset, params, refreshHistory]);

  useEffect(() => { get('/api/v1/assets').then((d) => setAssets(d.items ?? d)).catch(() => setOnline(false)); refreshModels(); refreshAlerts(); }, [refreshModels, refreshAlerts]);

  // load spec + first run whenever the asset changes
  useEffect(() => {
    ready.current = null; setSpec(null); setResult(null); setSensors(null); setSensorHistory({}); setHistory([]);
    let alive = true;
    get<Spec>(`/api/v1/assets/${asset}/spec`).then((s) => {
      if (!alive) return; const p = { ...s.defaults, ...ls<Record<string, any>>(`genesis-params-${asset}`, {}) };
      setSpec(s); setParamsState(p); ready.current = asset;
      const id = ++seq.current;
      send('/api/v1/engine/run', 'POST', { asset, parameters: p, horizons_days: HOR }).then((r) => { if (alive && id === seq.current) { setResult(r); setOnline(true); } }).catch((e) => setError(e.message));
    }).catch(() => setOnline(false));
    refreshHistory();
    return () => { alive = false; };
  }, [asset]); // eslint-disable-line react-hooks/exhaustive-deps

  // live re-run when parameters change
  const skip = useRef(true);
  useEffect(() => { skip.current = true; }, [asset]);
  useEffect(() => {
    if (!spec || ready.current !== asset || !Object.keys(params).length) return;
    save(`genesis-params-${asset}`, params);
    if (skip.current) { skip.current = false; return; }
    if (!settings.live) return;
    const t = setTimeout(() => { run(params); }, 450); return () => clearTimeout(t);
  }, [params, spec, settings.live]); // eslint-disable-line react-hooks/exhaustive-deps

  // sensor polling
  useEffect(() => {
    let alive = true;
    const tick = () => get(`/api/v1/sensors?asset=${asset}`).then((d) => {
      if (!alive) return; setSensors(d); setOnline(true);
      setSensorHistory((h) => { const n = { ...h }; d.sensors.forEach((s: any) => { n[s.id] = [...(n[s.id] ?? []).slice(-59), s.value]; }); return n; });
      refreshAlerts();
    }).catch(() => alive && setOnline(false));
    tick(); const id = setInterval(tick, 2500); return () => { alive = false; clearInterval(id); };
  }, [refreshAlerts, asset]);

  const setAsset = useCallback((a: AssetId) => { try { localStorage.setItem('genesis-asset', a); } catch { /* ignore */ } setAssetState(a); }, []);
  const setParam = useCallback((k: string, v: any) => setParamsState((p) => ({ ...p, [k]: v })), []);
  const setParams = useCallback((p: Record<string, any>) => setParamsState(() => ({ ...(spec?.defaults ?? {}), ...p })), [spec]);
  const resetParams = useCallback(() => spec && setParamsState({ ...spec.defaults }), [spec]);
  const deleteRun = useCallback((id: string) => { send(`/api/v1/simulations/${id}`, 'DELETE').then(refreshHistory).catch(() => {}); }, [refreshHistory]);
  const setSettings = useCallback((s: Partial<Settings>) => setSettingsState((o) => { const n = { ...o, ...s }; save('genesis-settings', n); return n; }), []);
  const meta = result?.asset ?? assets.find((a) => a.id === asset) ?? spec?.asset ?? { id: asset, label: asset, noun: 'section', nouns: 'sections', limit_states: {} };

  const value = useMemo<Store>(() => ({
    asset, setAsset, assets, meta, spec, params, setParam, setParams, resetParams, result, run, running, error, online, history, refreshHistory, deleteRun, sensors, alerts, refreshAlerts, sensorHistory,
    models, refreshModels, activeModel, setActiveModel: setActive, settings, setSettings,
  }), [asset, setAsset, assets, meta, spec, params, setParam, setParams, resetParams, result, run, running, error, online, history, refreshHistory, deleteRun, sensors, alerts, refreshAlerts, sensorHistory, models, refreshModels, activeModel, settings, setSettings]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
