import { Suspense, lazy, startTransition, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { FolderOpen, Cylinder, Dam, Fan, Gauge, Activity, Bot, Boxes, ChevronDown, Moon, Search, Sun, AlertTriangle, RotateCcw, ChevronLeft, Cog, Cuboid, FileText, Landmark, Layers, LayoutDashboard, LineChart, Menu, PenTool, Pin, PinOff, Play, Settings as SettingsIcon, SlidersHorizontal, Waypoints, Sparkles } from 'lucide-react';
import { Glass } from './ui';
import Palette, { type Cmd } from './Palette';
import { useStore, type AssetId } from './store';
import Dashboard from './pages/Dashboard';
import Notice from './Notice';
import { MailWatcher } from './mail';
import Tour from './Tour';
import Island from './Island';
import { AccountButton, LoginModal } from './Account';

// pages load when first opened (and are fetched in the background once the first screen is ready)
const loaders = {
  Design: () => import('./pages/Design'),
  Workspace: () => import('./pages/Workspace'),
  Realistic: () => import('./pages/Realistic'),
  Simulation: () => import('./pages/Simulation'),
  Forecast: () => import('./pages/Forecast'),
  Sensors: () => import('./pages/Sensors'),
  Library: () => import('./pages/Library'),
  Assistant: () => import('./pages/Assistant'),
  Reports: () => import('./pages/Reports'),
  Projects: () => import('./pages/Projects'),
  Settings: () => import('./pages/Settings'),
};
const Design = lazy(loaders.Design);
const Workspace = lazy(loaders.Workspace);
const Realistic = lazy(loaders.Realistic);
const Simulation = lazy(loaders.Simulation);
const Forecast = lazy(loaders.Forecast);
const Sensors = lazy(loaders.Sensors);
const Library = lazy(loaders.Library);
const Assistant = lazy(loaders.Assistant);
const Reports = lazy(loaders.Reports);
const Projects = lazy(loaders.Projects);
const SettingsPage = lazy(loaders.Settings);

const NAV: { group: string; items: { id: string; label: string; icon: any; children?: boolean; toggle?: boolean }[] }[] = [
  { group: 'Overview', items: [{ id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard }, { id: 'design', label: 'Design Studio', icon: PenTool }, { id: 'workspace', label: '3D Workspace', icon: Cuboid }, { id: 'real', label: 'Realistic 3D', icon: Sparkles }, { id: 'assets', label: 'Assets', icon: Layers, children: true }] },
  { group: 'Analysis', items: [{ id: 'simulation', label: 'Simulation', icon: SlidersHorizontal }, { id: 'forecast', label: 'Forecast', icon: LineChart }, { id: 'sensors', label: 'Sensors & Alerts', icon: Activity }, { id: 'reports', label: 'Reports', icon: FileText }] },
  { group: 'Tools', items: [{ id: 'projects', label: 'Projects', icon: FolderOpen }, { id: 'library', label: 'Model Library', icon: Boxes }, { id: 'assistant', label: 'Assistant', icon: Bot }, { id: 'theme', label: 'Light mode', icon: Moon, toggle: true }, { id: 'settings', label: 'Settings', icon: SettingsIcon }] },
];
const FLAT_ITEMS = NAV.flatMap((g) => g.items).filter((i) => !i.children && !i.toggle);
const FLAT = NAV.flatMap((g) => g.items).filter((i) => !i.children && !i.toggle);
const ASSETS: [AssetId, string, any][] = [['pipeline', 'Pipeline', Waypoints], ['bridge', 'Bridge', Landmark], ['engine', 'Engine', Cog], ['tank', 'Tank', Cylinder], ['turbine', 'Wind turbine', Fan], ['dam', 'Dam', Dam], ['vessel', 'Pressure vessel', Gauge]];
const route = () => { const h = location.hash.replace('#/', ''); return FLAT.some((i) => i.id === h) ? h : 'dashboard'; };
const SIDE_W = 290, RAIL_W = 100;
const lsGet = (k: string, d: boolean) => { try { const v = localStorage.getItem(k); return v === null ? d : v === '1'; } catch { return d; } };
const lsSet = (k: string, v: boolean) => { try { localStorage.setItem(k, v ? '1' : '0'); } catch { /* ignore */ } };

export default function App() {
  const { online, alerts, result, asset, setAsset, run, running, params, meta, settings, setSettings, resetParams } = useStore();
  const [page, setPage] = useState(route());
  const [pinned, setPinned] = useState(() => { try { return localStorage.getItem('genesis-pin') === '1'; } catch { return false; } });
  const [show, setShow] = useState(false); const [near, setNear] = useState(false); const handleRef = useRef<HTMLDivElement>(null); const hyRaf = useRef(0);
  const [rail, setRail] = useState(() => lsGet('genesis-rail', false)); const [swap, setSwap] = useState(false); const [grp, setGrp] = useState(() => lsGet('genesis-grp', true));
  const [tip, setTip] = useState<{ t: string; y: number } | null>(null);
  const firstTheme = useRef(true);
  useEffect(() => {
    const el = document.documentElement;
    if (!firstTheme.current) { el.classList.add('theming'); window.setTimeout(() => el.classList.remove('theming'), 700); }
    firstTheme.current = false;
    el.dataset.theme = settings.theme;
  }, [settings.theme]);
  const isLight = settings.theme === 'light';
  const [pal, setPal] = useState(false);
  useEffect(() => { const k = (e: KeyboardEvent) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setPal((v) => !v); } }; window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k); }, []);
  const sideW = useRef(SIDE_W); sideW.current = rail ? RAIL_W : SIDE_W;
  const showRef = useRef(false); const timer = useRef<number>(0); const pinRef = useRef(pinned); pinRef.current = pinned;
  const wrap = useRef<HTMLDivElement>(null); const bubRef = useRef<HTMLDivElement>(null);
  const [ind, setInd] = useState<{ top: number; h: number; on: boolean }>({ top: 0, h: 44, on: false }); const indRef = useRef({ top: 0, h: 44 });
  
  useEffect(() => {  // fetch the other pages quietly once the first screen is up, so opening them later is instant
    const go = () => { ['Simulation', 'Forecast', 'Sensors', 'Reports', 'Design', 'Settings', 'Library', 'Assistant', 'Projects', 'Workspace', 'Realistic'].forEach((n, i) => setTimeout(() => (loaders as any)[n]().catch(() => {}), i * 400)); };
    const w = window as any; const h = w.requestIdleCallback ? w.requestIdleCallback(go, { timeout: 4000 }) : setTimeout(go, 2500);
    return () => { if (w.cancelIdleCallback && w.requestIdleCallback) w.cancelIdleCallback(h); else clearTimeout(h); };
  }, []);
  const reveal = useCallback((v: boolean) => { if (showRef.current !== v) { showRef.current = v; setShow(v); } }, []);
  useEffect(() => { const f = () => startTransition(() => setPage(route())); window.addEventListener('hashchange', f); return () => window.removeEventListener('hashchange', f); }, []);
  useEffect(() => {
    const mv = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      setNear(e.clientX < 110);
      if (e.clientX < 110 && !hyRaf.current) { const y = e.clientY; hyRaf.current = requestAnimationFrame(() => { hyRaf.current = 0; if (handleRef.current) handleRef.current.style.transform = `translateY(${y - 60}px)`; }); }
      if (e.clientX < 22) { clearTimeout(timer.current); reveal(true); }
      else if (showRef.current && !pinRef.current) {
        if (e.clientX > sideW.current + 24) { if (!timer.current) timer.current = window.setTimeout(() => { timer.current = 0; if (!pinRef.current) reveal(false); }, 380); }
        else { clearTimeout(timer.current); timer.current = 0; }
      }
    };
    const key = (e: KeyboardEvent) => { if (e.key === '\\' && !(e.target as HTMLElement)?.matches?.('input,textarea,select')) reveal(!showRef.current); if (e.key === 'Escape' && !pinRef.current) reveal(false); };
    window.addEventListener('pointermove', mv); window.addEventListener('keydown', key);
    return () => { window.removeEventListener('pointermove', mv); window.removeEventListener('keydown', key); };
  }, [reveal]);
  useEffect(() => { if (pinned) reveal(true); }, [pinned, reveal]);

  // single glass bubble: one at a time, glides on a critically damped spring so retargeting stays smooth
  useEffect(() => {
    const root = wrap.current, bub = bubRef.current; if (!root || !bub || !show) return;
    let cur: HTMLElement | null = null, vis = false, raf = 0, last = 0;
    const S = { y: 0, h: 44, vy: 0, vh: 0, ty: 0, th: 44 };
    const items = () => Array.from(root.querySelectorAll<HTMLElement>('.nav'));
    const paint = () => { bub.style.transform = `translate3d(0,${S.y.toFixed(2)}px,0)`; bub.style.height = `${S.h.toFixed(2)}px`; };
    const tick = (now: number) => {
      const dt = Math.min(0.032, (now - last) / 1000 || 0.016); last = now; const k = 330, c = 2 * Math.sqrt(k) * 0.98;
      S.vy += ((S.ty - S.y) * k - S.vy * c) * dt; S.y += S.vy * dt; S.vh += ((S.th - S.h) * k - S.vh * c) * dt; S.h += S.vh * dt; paint();
      const rest = Math.abs(S.ty - S.y) < 0.05 && Math.abs(S.th - S.h) < 0.05 && Math.abs(S.vy) < 0.05 && Math.abs(S.vh) < 0.05;
      if (rest) { S.y = S.ty; S.h = S.th; paint(); raf = 0; } else raf = requestAnimationFrame(tick);
    };
    const target = (el: HTMLElement) => { const w = root.getBoundingClientRect(), r = el.getBoundingClientRect(); S.ty = r.top - w.top + root.scrollTop + 3; S.th = r.height - 6; };
    const go = (el: HTMLElement) => { target(el); if (!vis) { S.y = S.ty; S.h = S.th; S.vy = S.vh = 0; paint(); } if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); } };
    const lv = () => { vis = false; bub.classList.remove('on'); cur?.classList.remove('hov'); cur = null; };
    const mv = (e: PointerEvent) => {
      let best: HTMLElement | null = null, bd = 1e9;
      for (const el of items()) { if (!el.offsetParent) continue; const r = el.getBoundingClientRect(); const d = Math.abs(e.clientY - (r.top + r.height / 2)); if (d < bd) { bd = d; best = el; } }
      if (!best || bd > 30 || best.classList.contains('on')) return lv();
      if (best !== cur) { cur?.classList.remove('hov'); cur = best; cur.classList.add('hov'); go(cur); }
      if (!vis) { vis = true; bub.classList.add('on'); }
    };
    root.addEventListener('pointermove', mv, { passive: true }); root.addEventListener('pointerleave', lv);
    return () => { root.removeEventListener('pointermove', mv); root.removeEventListener('pointerleave', lv); cancelAnimationFrame(raf); lv(); };
  }, [show, rail]);

  // liquid indicator: stretches over both rows, then settles
  useEffect(() => { if (!show) return; const t = window.setTimeout(() => { const el = wrap.current?.querySelector<HTMLElement>(`[data-id="${page}"]`); if (el) { const n = { top: el.offsetTop, h: el.offsetHeight }; indRef.current = n; setInd({ ...n, on: true }); } }, 560); return () => clearTimeout(t); }, [rail, grp, show]); // eslint-disable-line react-hooks/exhaustive-deps
  useLayoutEffect(() => {
    if (!show) return;
    const el = wrap.current?.querySelector<HTMLElement>(`[data-id="${page}"]`); if (!el) return;
    const next = { top: el.offsetTop, h: el.offsetHeight }; const old = indRef.current; indRef.current = next;
    if (!ind.on) { setInd({ ...next, on: true }); return; }
    const top = Math.min(old.top, next.top), bottom = Math.max(old.top + old.h, next.top + next.h);
    setInd({ top, h: bottom - top, on: true }); const t = window.setTimeout(() => setInd({ ...next, on: true }), 170); return () => clearTimeout(t);
  }, [page, show]); // eslint-disable-line react-hooks/exhaustive-deps

  const go = (id: string) => { location.hash = `#/${id}`; if (!pinned && window.innerWidth < 900) reveal(false); };
  const togglePin = () => setPinned((p) => { const n = !p; try { localStorage.setItem('genesis-pin', n ? '1' : '0'); } catch { /* ignore */ } if (!n) reveal(false); return n; });
  const toggleRail = () => { setSwap(true); setTip(null); window.setTimeout(() => { setRail((r) => { lsSet('genesis-rail', !r); return !r; }); setSwap(false); }, 190); };
  const toggleGrp = () => setGrp((g) => { lsSet('genesis-grp', !g); return !g; });
  const showTip = (t: string) => (e: React.PointerEvent<HTMLElement>) => { if (!rail) return; const r = e.currentTarget.getBoundingClientRect(); setTip({ t, y: r.top + r.height / 2 }); };
  const cmds: Cmd[] = [
    ...FLAT_ITEMS.map((it) => ({ id: `p-${it.id}`, label: it.label, group: 'Go to', icon: it.icon, keys: it.id, run: () => { location.hash = `#/${it.id}`; } })),
    ...ASSETS.map(([id, label, Icon]) => ({ id: `a-${id}`, label: `Switch to ${label}`, group: 'Asset', icon: Icon, hint: asset === id ? 'current' : undefined, keys: 'asset model', run: () => setAsset(id) })),
    { id: 'run', label: 'Run simulation', group: 'Actions', icon: Play, keys: 'compute start', run: () => run(params, { notify: true }) },
    { id: 'theme', label: isLight ? 'Switch to dark mode' : 'Switch to light mode', group: 'Actions', icon: isLight ? Moon : Sun, keys: 'theme night day', run: () => setSettings({ theme: isLight ? 'dark' : 'light' }) },
    { id: 'tour', label: 'Show the quick tour', group: 'Actions', icon: Play, keys: 'help guide welcome intro', run: () => window.dispatchEvent(new Event('genesis-tour')) },
    { id: 'plan', label: 'Show the damage and action plan', group: 'Actions', icon: AlertTriangle, keys: 'repair rebuild damaged parts', run: () => { location.hash = '#/reports'; } },
    { id: 'fix', label: 'What if I fix it?', group: 'Actions', icon: AlertTriangle, keys: 'repair cost fixes planner', run: () => { location.hash = '#/reports'; } },
    { id: 'rail', label: rail ? 'Expand the sidebar' : 'Collapse the sidebar to icons', group: 'Actions', icon: ChevronLeft, keys: 'rail compact', run: () => toggleRail() },
    { id: 'reset', label: 'Reset parameters to defaults', group: 'Actions', icon: RotateCcw, keys: 'default', run: () => resetParams() },
  ];
  const open = alerts.filter((a) => a.status === 'open').length;
  const View: any = { dashboard: Dashboard, design: Design, workspace: Workspace, real: Realistic, simulation: Simulation, forecast: Forecast, sensors: Sensors, library: Library, projects: Projects, assistant: Assistant, reports: Reports, settings: SettingsPage }[page] ?? Dashboard;
  const sideOpen = show || pinned; let ix = 0;

  return <>
    <div className="bg" />
    <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden><defs><filter id="goo"><feGaussianBlur in="SourceGraphic" stdDeviation="7" result="b" /><feColorMatrix in="b" mode="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 20 -9" /></filter></defs></svg>
    <div className="hot" onPointerEnter={() => reveal(true)} />
    <button className="glass iconbtn menubtn" aria-label="Menu" onClick={() => reveal(!showRef.current)}><Menu size={18} /></button>

    <Island page={page} />

    <Glass className={`side ${sideOpen ? 'show' : ''} ${rail ? 'rail' : ''}`}>
      <button className="railbtn" onClick={toggleRail} aria-label={rail ? 'Expand sidebar' : 'Collapse sidebar'} title={rail ? 'Expand' : 'Collapse'}><ChevronLeft size={14} style={{ transform: rail ? 'rotate(180deg)' : 'none' }} /></button>
      <div className={`sidec ${swap ? 'swap' : ''}`}>
        <div className="brand" style={{ ['--i' as string]: ix++ }}>
          <div className="logo"><img src="./genesis-logo.webp" alt="" /></div>
          <div className="bt"><b>GENESIS</b><small>{meta?.title ?? 'Engineering simulation'}</small></div></div>
        <button className="searchbtn" style={{ ['--i' as string]: ix++ }} onClick={() => setPal(true)} onPointerEnter={showTip('Search  Ctrl K')} onPointerLeave={() => setTip(null)}><Search size={16} /><span className="lbl">Search</span><kbd>Ctrl K</kbd></button>
        <div className="navwrap" ref={wrap}>
          <div className="bub" ref={bubRef} />
          <div className="ind" style={{ top: ind.top, height: ind.h, opacity: ind.on ? 1 : 0, transition: 'top .5s cubic-bezier(.34,1.45,.5,1),height .45s cubic-bezier(.34,1.45,.5,1),opacity .3s' }} />
          {NAV.map((g) => <div key={g.group}><div className="grp"><span>{g.group}</span></div>
            {g.items.map((it) => { const Icon = it.icon; const i = ix++;
              if (it.children) return <div key={it.id} className={`gi ${grp ? 'open' : ''}`}>
                <button className="nav" style={{ ['--i' as string]: i }} onClick={() => (rail ? (toggleRail(), setGrp(true)) : toggleGrp())} onPointerEnter={showTip(it.label)} onPointerLeave={() => setTip(null)} aria-expanded={grp}>
                  <Icon /><span className="lbl">{it.label}</span><ChevronDown className="chev" /></button>
                <div className="sub"><div className="subin">{ASSETS.map(([id, label, AI], k) =>
                  <button key={id} style={{ ['--i' as string]: i + k + 1 }} className={`nav sub-nav ${asset === id ? 'on' : ''}`} onClick={() => setAsset(id)}><i className="dotc" /><AI /><span className="lbl">{label}</span></button>)}</div></div>
              </div>;
              if (it.toggle) return <button key={it.id} style={{ ['--i' as string]: i }} className={`nav themerow ${isLight ? 'light' : ''}`} role="switch" aria-checked={isLight} onClick={() => setSettings({ theme: isLight ? 'dark' : 'light' })} onPointerEnter={showTip(isLight ? 'Dark mode' : 'Light mode')} onPointerLeave={() => setTip(null)}>
                {isLight ? <Sun /> : <Moon />}<span className="lbl">Light mode</span><i className="mini" /></button>;
              return (
              <button key={it.id} data-id={it.id} style={{ ['--i' as string]: i }} className={`nav ${page === it.id ? 'on' : ''}`} onClick={() => go(it.id)} onPointerEnter={showTip(it.label)} onPointerLeave={() => setTip(null)}>
                <Icon /><span className="lbl">{it.label}</span>{it.id === 'sensors' && open > 0 && <span className="badge">{open}</span>}
              </button>); })}</div>)}
        </div>
        <button className="btn pri runbtn" disabled={running} onClick={() => run(params, { notify: true })} onPointerEnter={showTip('Run simulation')} onPointerLeave={() => setTip(null)}><Play />{!rail && (running ? 'Computing…' : 'Run simulation')}</button>
        <AccountButton rail={rail} />
        <div className="foot"><span className={`dot ${online ? '' : 'off'}`} /><div className="txt"><b>{online ? 'Engine online' : 'Backend offline'}</b>{result?.model_version ?? 'connecting…'}</div>
          <button className={`iconbtn ${pinned ? 'on' : ''}`} onClick={togglePin} aria-label={pinned ? 'Unpin sidebar' : 'Pin sidebar'} title={pinned ? 'Unpin' : 'Keep open'}>{pinned ? <PinOff size={15} /> : <Pin size={15} />}</button></div>
      </div>
    </Glass>
    <LoginModal /><Tour /><Notice /><MailWatcher />
    <Palette open={pal} onClose={() => setPal(false)} cmds={cmds} />
    <div className={`tip glass ${tip && sideOpen ? 'on' : ''}`} style={{ top: tip?.y ?? 0 }}>{tip?.t}</div>

    {page === 'workspace' ? <Suspense fallback={null}><View key={`w-${asset}`} /></Suspense>
      : <div className="main" style={{ paddingLeft: pinned ? sideW.current : 0, transition: 'padding-left .6s cubic-bezier(.34,1.3,.5,1)' }}>
        {!online && <div className="panel" style={{ margin: '84px auto -64px', maxWidth: 1056, padding: '14px 22px', color: 'var(--warn)' }}>Cannot reach the GENESIS backend. Start it with <span className="mono">run.bat</span> and this page will reconnect.</div>}
        <Suspense fallback={null}><View key={`${page}-${asset}`} /></Suspense>
      </div>}
  </>;
}
