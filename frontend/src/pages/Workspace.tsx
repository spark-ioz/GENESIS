import { useEffect, useMemo, useRef, useState } from 'react';
import { AlertTriangle, Camera, ChevronLeft, Layers, Pause, Pin, PinOff, Play, RotateCcw, Scan, Waves } from 'lucide-react';
import SceneView, { type Marker, type SceneApi } from '../three/SceneView';
import type { Pick, ValveMeta, ViewOptions } from '../three/network';
import { Glass, Bar, Pill, Toggle, fmt, tone, stateLabel } from '../ui';
import { PRESETS, YEARS, useStore, type AssetId } from '../store';
import { useCloud } from '../cloud';
import { designOf } from '../design';

const PRESET_BTNS: Record<AssetId, [string, string][]> = {
  pipeline: [['overview', 'Overview'], ['top', 'Plan'], ['section', 'Section'], ['valves', 'Valves'], ['branch', 'Branches'], ['pump', 'Pump']],
  bridge: [['overview', 'Overview'], ['side', 'Side'], ['top', 'Plan'], ['crown', 'Crown'], ['abutment', 'Abutment'], ['under', 'Underneath']],
  engine: [['overview', 'Overview'], ['side', 'Side'], ['top', 'Plan'], ['block', 'Block'], ['turbo', 'Turbo'], ['radiator', 'Cooling']],
  tank: [['overview', 'Overview'], ['side', 'Side'], ['top', 'Plan'], ['shell', 'Shell'], ['roof', 'Roof'], ['floor', 'Floor']],
  turbine: [['overview', 'Overview'], ['side', 'Side'], ['top', 'Plan'], ['nacelle', 'Nacelle'], ['rotor', 'Rotor'], ['tower', 'Tower']],
  dam: [['overview', 'Overview'], ['side', 'Side'], ['top', 'Plan'], ['crest', 'Crest'], ['spillway', 'Spillway'], ['toe', 'Toe']],
  vessel: [['overview', 'Overview'], ['side', 'Side'], ['top', 'Plan'], ['head', 'Head'], ['nozzle', 'Nozzles'], ['skirt', 'Skirt']],
};
const QUICK: Record<AssetId, { key: string; label: string; min: number; max: number; step: number; unit: string }> = {
  pipeline: { key: 'pressure_psi', label: 'Operating pressure', min: 0, max: 1500, step: 10, unit: 'psi' },
  bridge: { key: 'adt', label: 'Traffic per day', min: 500, max: 100000, step: 500, unit: 'veh' },
  engine: { key: 'load_pct', label: 'Engine load', min: 10, max: 120, step: 1, unit: '%' },
  tank: { key: 'fill_pct', label: 'Fill level', min: 10, max: 100, step: 1, unit: '%' },
  turbine: { key: 'mean_wind_m_s', label: 'Mean wind speed', min: 4, max: 12, step: 0.1, unit: 'm/s' },
  dam: { key: 'reservoir_pct', label: 'Reservoir level', min: 30, max: 105, step: 1, unit: '%' },
  vessel: { key: 'operating_pressure_bar', label: 'Operating pressure', min: 1, max: 120, step: 1, unit: 'bar' },
};
const LIVE_KEYS: Record<AssetId, string[]> = {
  pipeline: ['pressure_psi', 'pipe_age_years', 'soil_ph', 'chloride_ppm', 'cp_effectiveness_pct', 'pit_depth_mm'],
  bridge: ['bridge_age_years', 'chloride_ppm', 'adt', 'river_velocity_m_s', 'scour_depth_m', 'cover_mm'],
  engine: ['load_pct', 'running_hours', 'oil_hours', 'ambient_temp_c', 'cooling_eff_pct', 'vibration_mm_s'],
  tank: ['fill_pct', 'tank_age_years', 'coating_loss_pct', 'water_bottom_mm', 'settlement_mm', 'wind_speed_m_s'],
  turbine: ['mean_wind_m_s', 'turbulence_pct', 'blade_erosion_pct', 'oil_iso_code', 'gearbox_oil_temp_c', 'vibration_mm_s'],
  dam: ['reservoir_pct', 'flood_surge_m', 'drain_eff_pct', 'seepage_lps', 'gate_condition_pct', 'seismic_pga_g'],
  vessel: ['operating_pressure_bar', 'operating_temp_c', 'corr_rate_mm_yr', 'cycles_per_day', 'weld_flaw_mm', 'psv_test_age_years'],
};
const DEVICE_NOTE: Record<AssetId, string> = {
  pipeline: 'Closing a valve isolates everything downstream of it. The flow tracers in the pipe stop in isolated runs.',
  bridge: 'Passive fitting. It has no operating state.',
  engine: 'Closing a shut-off or stopping the engine halts the pistons, fan and exhaust.',
  tank: 'Closing the outlet valve stops product leaving the tank.',
  turbine: 'The brake stops the rotor, which lets you inspect the blades.',
  dam: 'Closing the gates stops water flowing over the spillway.',
  vessel: 'Closing the inlet or outlet valve isolates the vessel and stops the flow glow inside.',
};
export default function Workspace() {
  const { asset, meta, result, sensors, settings, models, activeModel, params, setParam, setParams, spec, running, run, resetParams } = useStore();
  const api = useRef<SceneApi>(null);
  const [opts, setOpts] = useState<ViewOptions>({ cut: false, xray: false, heat: false, soil: 0.12, strata: asset !== 'bridge', chambers: true, labels: true, sensors: true, flow: true });
  const [tab, setTab] = useState<'live' | 'inspect' | 'assets' | 'view'>('live');
  const [open, setOpen] = useState(false); const [pinned, setPinned] = useState(false); const [nearR, setNearR] = useState(false);
  const openRef = useRef(false); const pinRef = useRef(false); const hideT = useRef(0); pinRef.current = pinned;
  const reveal = (v: boolean) => { if (openRef.current !== v) { openRef.current = v; setOpen(v); } };
  const base0 = useRef<number | null>(null);
  const meanNow = result?.kpis?.network_risk ?? null;
  useEffect(() => { if (base0.current === null && meanNow !== null) base0.current = meanNow; }, [meanNow]);
  useEffect(() => {
    const mv = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return; const W = window.innerWidth; setNearR(e.clientX > W - 110);
      if (e.clientX > W - 22) { clearTimeout(hideT.current); hideT.current = 0; reveal(true); }
      else if (openRef.current && !pinRef.current && e.buttons === 0) {
        if (e.clientX < W - 380) { if (!hideT.current) hideT.current = window.setTimeout(() => { hideT.current = 0; if (!pinRef.current) reveal(false); }, 420); }
        else { clearTimeout(hideT.current); hideT.current = 0; }
      }
    };
    const key = (e: KeyboardEvent) => { if (e.key.toLowerCase() === 'l' && !(e.target as HTMLElement)?.matches?.('input,textarea,select')) reveal(!openRef.current); };
    window.addEventListener('pointermove', mv); window.addEventListener('keydown', key);
    return () => { window.removeEventListener('pointermove', mv); window.removeEventListener('keydown', key); clearTimeout(hideT.current); };
  }, []);
  const [sel, setSel] = useState<Pick | null>(null);
  const [year, setYear] = useState(0); const [play, setPlay] = useState(false);
  const [valves, setValves] = useState<ValveMeta[]>([]); const [, force] = useState(0);
  const [preset, setPreset] = useState('overview'); const [dmg, setDmg] = useState(false);
  useEffect(() => { setDmg(false); }, [asset]);
  const items: any[] = result?.plan?.items ?? [];
  const markers = useMemo<Marker[]>(() => (dmg ? items.map((x) => ({ id: x.id, text: `${x.id} · ${x.status === 'rebuild' ? 'Rebuild' : x.status === 'repair' ? 'Repair' : 'Monitor'}`, tone: x.status })) : []), [dmg, result]); // eslint-disable-line react-hooks/exhaustive-deps
  const showDamage = () => { if (dmg) { setDmg(false); setYear(0); return; } setDmg(true); setYear(YEARS); setPlay(false); setOpts((p) => ({ ...p, heat: true, labels: true })); setTimeout(() => api.current?.preset('overview'), 100); };
  const custom = asset === 'pipeline' ? models.find((m) => m.id === activeModel && !m.built_in)?.asset_url ?? null : null;
  const Q = QUICK[asset];
  const [parts, setParts] = useState<string[]>([]); const [partSel, setPartSel] = useState<string | null>(null); const [partsOpen, setPartsOpen] = useState(true);
  const mapKey = `genesis-parts-${activeModel}`; const cloud = useCloud(); const cloudId = models.find((m) => m.id === activeModel)?.cloud as string | undefined;
  const [pmap, setPmap] = useState<Record<string, string>>({});
  useEffect(() => { try { const cm = cloudId ? cloud.userModels.find((m) => m.id === cloudId)?.parts : null; setPmap(cm && Object.keys(cm).length ? cm : JSON.parse(localStorage.getItem(mapKey) || '{}')); } catch { setPmap({}); } setPartSel(null); }, [mapKey, cloudId]); // eslint-disable-line react-hooks/exhaustive-deps
  const linkPart = (name: string, id: string) => setPmap((m) => { const n = { ...m }; if (id) n[name] = id; else delete n[name]; try { localStorage.setItem(mapKey, JSON.stringify(n)); } catch { /* ignore */ } if (cloudId) cloud.saveParts(cloudId, n).catch(() => {}); return n; });

  useEffect(() => { if (!play) return; const t = setInterval(() => setYear((y) => (y >= YEARS ? 0 : y + 1)), 800); return () => clearInterval(t); }, [play]);
  useEffect(() => { const t = setTimeout(() => setValves(api.current?.valves ?? []), 400); return () => clearTimeout(t); }, [settings.quality, asset]);

  const risks = useMemo<number[]>(() => (result?.segments ?? []).map((s: any) => s.risk_series[Math.min(year, s.risk_series.length - 1)]), [result, year]);
  const partRisk = useMemo(() => { const o2: Record<string, number> = {}; Object.entries(pmap).forEach(([n, id]) => { const i = (result?.segments ?? []).findIndex((s: any) => s.id === id); if (i >= 0) o2[n] = risks[i]; }); return o2; }, [pmap, risks, result]);
  const sensorStatus = useMemo(() => Object.fromEntries((sensors?.sensors ?? []).map((s: any) => [s.id, s.status])), [sensors]);
  const seg = sel?.kind === 'segment' ? result?.segments.find((s: any) => s.id === sel.id) : null;
  const valve = sel && sel.kind !== 'segment' && sel.kind !== 'sensor' ? valves.find((v) => v.id === sel.id) : null;
  const sensor = sel?.kind === 'sensor' ? sensors?.sensors.find((s: any) => s.id === sel.id) : null;
  const o = (k: keyof ViewOptions) => (v: any) => setOpts((p) => ({ ...p, [k]: v }));
  const closed = valves.filter((v) => !v.open && v.operable).length;
  const netRisk = risks.length ? risks.reduce((a, b) => a + b, 0) / risks.length : 0;
  const goPreset = (n: string) => { setPreset(n); api.current?.preset(n); };
  const qv = params[Q.key] ?? 0;
  const flow = asset === 'pipeline' ? Math.max(0.2, (params.flow_velocity_m_s ?? 2) / 2) : asset === 'bridge' ? Math.max(0.3, Math.min(2.5, (params.adt ?? 20000) / 20000)) : asset === 'engine' ? Math.max(0.3, (params.load_pct ?? 75) / 75) : asset === 'tank' ? 1 : asset === 'turbine' ? Math.max(0.25, Math.min(2, (params.mean_wind_m_s ?? 7.5) / 7.5)) : asset === 'dam' ? Math.max(0.4, (params.reservoir_pct ?? 88) / 88) : Math.max(0.4, (params.operating_pressure_bar ?? 19) / 19);
  const nounCap = meta.noun[0].toUpperCase() + meta.noun.slice(1);
  const noteName = asset === 'pipeline' ? 'valve' : 'device';

  return <div className="ws">
    <SceneView theme={settings.theme} markers={markers} ref={api} asset={asset} design={designOf(asset, params)} risks={risks} options={opts} flowSpeed={flow} sensorStatus={sensorStatus} selected={sel} onSelect={(p) => { setSel(p); if (p) { setTab('inspect'); reveal(true); } }}
      onValveToggle={() => force((n) => n + 1)} quality={settings.quality} autoRotate={settings.autoRotate} assetUrl={custom}
      partRisk={partRisk} partSel={partSel} onPart={(n) => { setPartSel(n); if (n) setPartsOpen(true); }} onParts={setParts} />
    {custom && parts.length > 0 && <div className="partsbox glass">
      <div className="row sb"><b>Your model's parts</b><button className="btn sm" onClick={() => setPartsOpen((v) => !v)}>{partsOpen ? 'Hide' : 'Show'}</button></div>
      {partsOpen && <><div className="muted small" style={{ margin: '4px 0 8px' }}>Click a part in 3D, then link it to a {meta.noun}. Linked parts take its risk colour.</div>
        <div className="partslist">{parts.map((n) => <div key={n} className={`prt ${partSel === n ? 'on' : ''}`} onClick={() => setPartSel(n)}>
          <span className="pn">{n}</span>
          <select className="sel" value={pmap[n] ?? ''} onClick={(e) => e.stopPropagation()} onChange={(e) => linkPart(n, e.target.value)}><option value="">Not linked</option>{(result?.segments ?? []).map((sg: any) => <option key={sg.id} value={sg.id}>{sg.id} · {sg.name}</option>)}</select>
        </div>)}</div></>}
    </div>}
    <div className="ovl wstop">
      <Glass className="dock">{PRESET_BTNS[asset].map(([k, l]) => <button key={k} className={preset === k ? 'on' : ''} onClick={() => goPreset(k)}>{l}</button>)}</Glass>
      <Glass className="dock"><button className={opts.cut ? 'on' : ''} onClick={() => o('cut')(!opts.cut)}><Scan />Cutaway</button><button className={opts.heat ? 'on' : ''} onClick={() => o('heat')(!opts.heat)}><Layers />Risk map</button><button className={opts.xray ? 'on' : ''} onClick={() => o('xray')(!opts.xray)}><Waves />X-ray</button>
        <button className={dmg ? 'on' : ''} onClick={showDamage}><AlertTriangle />Damage at {YEARS} yr</button>
        <button onClick={() => { const d = api.current?.snapshot(); if (d) { const a = document.createElement('a'); a.href = d; a.download = `genesis-${asset}.png`; a.click(); } }}><Camera />Snapshot</button></Glass>
    </div>

    {dmg && <Glass className="ovl dmgbox"><div className="row sb"><b>After {YEARS} years</b><button className="iconbtn" style={{ width: 26, height: 26 }} onClick={showDamage} aria-label="Close">×</button></div>
      <div className="muted small" style={{ margin: '2px 0 10px' }}>{items.length ? 'Click a part to fly to it.' : `Nothing needs action in ${YEARS} years.`}</div>
      <div className="dmglist">{items.map((x) => <div key={x.id} className="item" onClick={() => api.current?.focus({ kind: 'segment', id: x.id })}><span className="tg">{x.id}</span><div style={{ flex: 1, minWidth: 0 }}><div className="small" style={{ fontWeight: 500 }}>{x.name}</div><div className="muted small">{x.cause}</div></div><span className={`dmgtag ${x.status}`}>{x.status}</span></div>)}</div>
      <a className="btn sm" style={{ marginTop: 10, justifyContent: 'center' }} href="#/reports">Open the action plan</a></Glass>}
    <div className={`rtab ${open ? 'hide' : ''} ${nearR ? 'near' : ''}`} onClick={() => reveal(true)}><ChevronLeft size={16} /></div>
    <Glass className={`ovl insp auto ${open ? 'show' : ''}`}>
      <div className="seg" style={{ alignSelf: 'stretch' }}>{(['live', 'inspect', 'assets', 'view'] as const).map((t) => <button key={t} style={{ flex: 1, padding: '0 8px' }} className={tab === t ? 'on' : ''} onClick={() => setTab(t)}>{t === 'live' ? 'Live' : t === 'inspect' ? 'Inspect' : t === 'assets' ? 'Parts' : 'View'}</button>)}<button className={`iconbtn ${pinned ? 'on' : ''}`} style={{ width: 30, height: 30, margin: '0 2px 0 4px', alignSelf: 'center' }} onClick={() => setPinned((p) => !p)} aria-label={pinned ? 'Unpin panel' : 'Keep panel open'}>{pinned ? <PinOff size={13} /> : <Pin size={13} />}</button></div>
      <div className="body" key={tab}>
        {tab === 'live' && <div>
          <div className="sel-head" style={{ paddingBottom: 12 }}><b>Live controls</b><div className="muted small" style={{ marginTop: 3 }}>Drag a slider and the model updates here.</div></div>
          <div className="row" style={{ flexWrap: 'wrap', gap: 6, marginBottom: 6 }}>{Object.entries(PRESETS[asset]).slice(0, 5).map(([id, p]) => <button key={id} className="chip" style={{ padding: '5px 12px', fontSize: 12 }} title={p.note} onClick={() => setParams(p.p)}>{p.label}</button>)}</div>
          {LIVE_KEYS[asset].map((k) => spec?.parameters.find((p) => p.key === k)).filter(Boolean).map((p: any) => { const v = params[p.key] ?? p.default; const d = v - p.default; const dp = p.step < 1 ? 2 : 0;
            return <div className="fld" key={p.key} style={{ padding: '7px 0' }}><label>{p.label}</label><span className="val num small"><b style={{ fontWeight: 500 }}>{fmt(v, dp)} {p.unit}</b>{Math.abs(d) > p.step / 2 && <span style={{ color: 'var(--or)', fontSize: 11.5, marginLeft: 4 }}>{d > 0 ? '+' : ''}{fmt(d, dp)}</span>}</span>
              <input type="range" min={p.min} max={p.max} step={p.step} value={v} style={{ ['--p' as string]: `${((v - p.min) / (p.max - p.min)) * 100}%` }} onChange={(e) => setParam(p.key, +e.target.value)} /></div>; })}
          <div className="panel" style={{ marginTop: 14, padding: '14px 16px', borderRadius: 20 }}>
            <div className="muted small">Average risk today</div>
            <div className="num" style={{ fontSize: 32, fontWeight: 300, letterSpacing: '-.04em', color: meanNow != null ? tone(meanNow) : undefined }}>{base0.current != null && meanNow != null && Math.abs(meanNow - base0.current) > 0.05 && <span className="muted" style={{ fontSize: 18 }}>{fmt(base0.current)}% → </span>}{meanNow != null ? fmt(meanNow) : '–'}%</div>
            <div className="muted small">Worst: {result?.kpis?.worst_segment ?? '–'}{running ? ' · updating…' : ''}</div></div>
          <div className="row" style={{ marginTop: 12 }}><button className="btn sm" onClick={() => { resetParams(); }}><RotateCcw />Reset</button>{!settings.live && <button className="btn sm pri" onClick={() => run(params, { notify: true })}>Run</button>}</div>
        </div>}
        {tab === 'inspect' && (seg ? <>
          <div className="sel-head"><div className="kick">{nounCap} · {seg.zone}</div><b>{seg.id} <span className="muted" style={{ fontWeight: 400, fontSize: 15 }}>{seg.name}</span></b><div style={{ marginTop: 10 }}><Pill color={tone(risks[seg.index])}>{stateLabel(risks[seg.index]).toLowerCase()} · {fmt(risks[seg.index])}%</Pill></div></div>
          <div className="kv">{seg.metrics.map((m: any) => <><span key={m.label + 'l'}>{m.label}</span><span key={m.label} className="num">{fmt(m.value, Math.abs(m.value) < 10 ? 2 : 0)} {m.unit}</span></>)}
            <span>Governing</span><span>{meta.limit_states?.[seg.governing] ?? seg.governing}</span><span>Time to 50 %</span><span className="num">{seg.rul_years >= 100 ? '>100' : fmt(seg.rul_years, 0)} yr</span></div>
          <div className="row" style={{ marginTop: 18 }}><button className="btn sm" onClick={() => api.current?.focus(sel!)}>Fly to it</button><button className="btn sm" onClick={() => setSel(null)}>Clear</button></div>
        </> : valve ? <>
          <div className="sel-head"><div className="kick">{valve.type}</div><b>{valve.tag}</b><div className="muted small" style={{ marginTop: 4 }}>{valve.name}</div></div>
          {valve.operable ? <div className="row sb" style={{ marginBottom: 14 }}><Pill color={valve.open ? 'var(--ok)' : 'var(--crit)'}>{valve.open ? 'open' : 'closed'}</Pill><button className="btn sm pri" onClick={() => api.current?.toggleValve(valve.id)}>{valve.open ? (asset === 'engine' && valve.id === 'ENG-01' ? 'Stop engine' : `Close ${noteName}`) : (asset === 'engine' && valve.id === 'ENG-01' ? 'Start engine' : `Open ${noteName}`)}</button></div> : <p className="muted small">Passive device. It has no operating state.</p>}
          <p className="muted small" style={{ lineHeight: 1.6 }}>{valve.operable ? DEVICE_NOTE[asset] : ''}</p>
          <div className="row" style={{ marginTop: 10 }}><button className="btn sm" onClick={() => api.current?.focus(sel!)}>Fly to it</button><button className="btn sm" onClick={() => setSel(null)}>Clear</button></div>
        </> : sensor ? <>
          <div className="sel-head"><div className="kick">Sensor · simulated</div><b>{sensor.id}</b><div className="muted small">{sensor.name} · {sensor.segment}</div></div>
          <div className="kv"><span>Reading</span><span className="num">{sensor.value} {sensor.unit}</span><span>Status</span><span style={{ color: sensor.status === 'ok' ? 'var(--ok)' : sensor.status === 'warn' ? 'var(--warn)' : 'var(--crit)' }}>{sensor.status === 'ok' ? 'normal' : sensor.status}</span><span>Warn / alarm</span><span className="num">{sensor.warn} / {sensor.alarm}</span></div>
        </> : <>
          <div className="sel-head"><div className="kick">{meta.title}</div><b style={{ textTransform: 'capitalize' }}>{stateLabel(netRisk).toLowerCase()}</b><div className="muted small" style={{ marginTop: 4 }}>Average risk {fmt(netRisk)}% at year {year}. Click a part to inspect it.</div></div>
          <div className="kv"><span>Devices switched off</span><span className="num">{closed}</span><span>Critical {meta.nouns}</span><span className="num">{risks.filter((r) => r >= 70).length}</span><span>Warning {meta.nouns}</span><span className="num">{risks.filter((r) => r >= 45 && r < 70).length}</span><span>Sensors in alarm</span><span className="num">{(sensors?.sensors ?? []).filter((s: any) => s.status === 'alarm').length}</span></div>
          <div style={{ marginTop: 22 }} className="eyebrow">{Q.label}</div>
          <input type="range" min={Q.min} max={Q.max} step={Q.step} value={qv} style={{ ['--p' as string]: `${((qv - Q.min) / (Q.max - Q.min)) * 100}%`, width: '100%' }} onChange={(e) => setParam(Q.key, +e.target.value)} />
          <div className="row sb small"><span className="muted">{Q.min}</span><b className="num">{Math.round(qv).toLocaleString()} {Q.unit}</b><span className="muted">{Q.max.toLocaleString()}</span></div>
        </>)}
        {tab === 'assets' && <div className="list" style={{ gap: 2 }}>
          {valves.length > 0 && <div className="eyebrow">Devices</div>}
          {valves.map((v) => <div key={v.id} className={`item ${sel?.id === v.id ? 'on' : ''}`} onClick={() => { setSel({ kind: v.id === 'PUMP' ? 'station' : 'valve', id: v.id }); api.current?.focus({ kind: 'valve', id: v.id }); setTab('inspect'); }}>
            <span className="tg">{v.tag}</span><span style={{ flex: 1 }}>{v.type}</span>{v.operable && <span style={{ color: v.open ? 'var(--ok)' : 'var(--crit)', fontSize: 12 }}>{v.open ? 'on' : 'off'}</span>}</div>)}
          <div className="eyebrow" style={{ marginTop: 12 }}>{nounCap}s by risk</div>
          {[...(result?.segments ?? [])].sort((a: any, b: any) => risks[b.index] - risks[a.index]).map((s: any) => <div key={s.id} className={`item ${sel?.id === s.id ? 'on' : ''}`} onClick={() => { setSel({ kind: 'segment', id: s.id }); api.current?.focus({ kind: 'segment', id: s.id }); setTab('inspect'); }}>
            <span className="tg">{s.id}</span><div style={{ flex: 1 }}><Bar value={risks[s.index]} color={tone(risks[s.index])} /></div><span className="num" style={{ color: tone(risks[s.index]), minWidth: 44, textAlign: 'right' }}>{fmt(risks[s.index])}%</span></div>)}
        </div>}
        {tab === 'view' && <div>
          <Toggle label="Cutaway (half section)" on={opts.cut} onChange={o('cut')} /><Toggle label="Risk heat map" on={opts.heat} onChange={o('heat')} /><Toggle label="X-ray" on={opts.xray} onChange={o('xray')} />
          <Toggle label={asset === 'pipeline' ? 'Flow tracers' : asset === 'bridge' ? 'Moving traffic' : asset === 'turbine' ? 'Rotating' : asset === 'dam' ? 'Water flow' : asset === 'tank' ? 'Product level' : asset === 'vessel' ? 'Process glow' : 'Running'} on={opts.flow} onChange={o('flow')} />
          {asset === 'pipeline' && <><Toggle label="Soil strata" on={opts.strata} onChange={o('strata')} /><Toggle label="Valve chambers" on={opts.chambers} onChange={o('chambers')} /></>}
          {asset === 'bridge' && <Toggle label="Foundation piles" on={opts.strata} onChange={o('strata')} />}
          <Toggle label="Sensors" on={opts.sensors} onChange={o('sensors')} /><Toggle label="Labels" on={opts.labels} onChange={o('labels')} />
          {asset === 'pipeline' && <div className="fld" style={{ marginTop: 6 }}><label>Ground cover opacity</label><span className="u num">{Math.round(opts.soil * 100)}%</span>
            <input type="range" min={0.02} max={1} step={0.02} value={opts.soil} style={{ ['--p' as string]: `${opts.soil * 100}%` }} onChange={(e) => o('soil')(+e.target.value)} /></div>}
          {valves.some((v) => v.operable) && <button className="btn sm" style={{ marginTop: 12 }} onClick={() => { valves.forEach((v) => { if (!v.open && v.operable) api.current?.toggleValve(v.id); }); }}>Switch everything on</button>}
        </div>}
      </div>
    </Glass>

    <Glass className="ovl wsbot">
      <button className="iconbtn" onClick={() => setPlay((p) => !p)} aria-label={play ? 'Pause' : 'Play'}>{play ? <Pause size={16} /> : <Play size={16} />}</button>
      <div className="yr num">+{year}<small>years</small></div>
      <input className="scr" type="range" min={0} max={YEARS} step={1} value={year} style={{ ['--p' as string]: `${(year / YEARS) * 100}%` }} onChange={(e) => setYear(+e.target.value)} />
      <div className="legend"><span><i style={{ background: 'var(--ok)' }} />ok</span><span><i style={{ background: 'var(--warn)' }} />watch</span><span><i style={{ background: 'var(--hot)' }} />warning</span><span><i style={{ background: 'var(--crit)' }} />critical</span></div>
    </Glass>
  </div>;
}
