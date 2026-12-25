import { useEffect, useRef, useState, type ReactNode } from 'react';

export const tone = (r: number) => (r < 20 ? 'var(--ok)' : r < 45 ? 'var(--warn)' : r < 70 ? 'var(--hot)' : 'var(--crit)');
export const stateLabel = (r: number) => (r < 20 ? 'OPTIMAL' : r < 45 ? 'WATCH' : r < 70 ? 'WARNING' : 'CRITICAL');
export const fmt = (n: number | undefined | null, d = 1) => (n === undefined || n === null || Number.isNaN(n) ? '—' : n.toFixed(d));

/** Glass surface whose specular highlight follows the pointer. */
export function Glass({ className = '', children, style, onClick }: { className?: string; children?: ReactNode; style?: React.CSSProperties; onClick?: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  return <div ref={ref} className={`glass ${className}`} style={style} onClick={onClick}
    onPointerMove={(e) => { const r = ref.current!.getBoundingClientRect(); ref.current!.style.setProperty('--mx', `${e.clientX - r.left}px`); ref.current!.style.setProperty('--my', `${e.clientY - r.top}px`); }}>{children}</div>;
}
export const Card = ({ title, sub, children, className = '', right }: { title?: string; sub?: string; children: ReactNode; className?: string; right?: ReactNode }) => (
  <div className={`panel card ${className}`}>{(title || right) && <div className="row sb"><div><h3>{title}</h3>{sub && <div className="sub">{sub}</div>}</div>{right}</div>}{children}</div>);
export const Stat = ({ k, v, unit, d, color }: { k: string; v: ReactNode; unit?: string; d?: ReactNode; color?: string }) => (
  <div className="panel stat"><div className="k">{k}</div><div className="v num" style={color ? { color } : undefined}>{v}{unit && <small>{unit}</small>}</div>{d && <div className="d">{d}</div>}</div>);
export const Pill = ({ children, color }: { children: ReactNode; color: string }) => <span className="pill" style={{ color }}>{children}</span>;
export const Bar = ({ value, max = 100, color = 'var(--or)' }: { value: number; max?: number; color?: string }) => <div className="bar"><i style={{ width: `${Math.max(1, Math.min(100, (value / max) * 100))}%`, background: color }} /></div>;

export function Slider({ label, unit, min, max, step, value, onChange }: { label: string; unit?: string; min: number; max: number; step: number; value: number; onChange(v: number): void }) {
  const p = ((value - min) / (max - min)) * 100;
  const dec = step < 1 ? (step < 0.1 ? 2 : 1) : 0;
  return <div className="fld"><label>{label}</label>
    <div className="val"><input type="number" min={min} max={max} step={step} value={Number(value.toFixed(dec))} onChange={(e) => { const n = parseFloat(e.target.value); if (!Number.isNaN(n)) onChange(Math.min(max, Math.max(min, n))); }} /><span className="u">{unit}</span></div>
    <input type="range" min={min} max={max} step={step} value={value} style={{ ['--p' as string]: `${p}%` }} onChange={(e) => onChange(parseFloat(e.target.value))} /></div>;
}
export const Toggle = ({ label, on, onChange }: { label: string; on: boolean; onChange(v: boolean): void }) => (
  <div className={`tog ${on ? 'on' : ''}`} onClick={() => onChange(!on)} role="switch" aria-checked={on}><span>{label}</span><span className="sw" /></div>);
export function Seg<T extends string>({ value, options, onChange }: { value: T; options: [T, string][]; onChange(v: T): void }) {
  return <div className="seg">{options.map(([k, l]) => <button key={k} className={value === k ? 'on' : ''} onClick={() => onChange(k)}>{l}</button>)}</div>;
}
export function ChartTip({ active, payload, label, unit = '', labelPrefix = '' }: any) {
  if (!active || !payload?.length) return null;
  return <div className="ctip"><b>{labelPrefix}{label}</b>{payload.map((p: any) => <div key={p.dataKey + p.name}><span style={{ color: p.color || p.stroke }}>{p.name}</span><span className="num">{typeof p.value === 'number' ? p.value.toFixed(1) : Array.isArray(p.value) ? `${(+p.value[0]).toFixed(1)} – ${(+p.value[1]).toFixed(1)}` : p.value}{unit}</span></div>)}</div>;
}
export function Spark({ data, color = 'var(--or)', w = 120, h = 34 }: { data: number[]; color?: string; w?: number; h?: number }) {
  if (data.length < 2) return <svg width={w} height={h} />;
  const mn = Math.min(...data), mx = Math.max(...data), rg = mx - mn || 1;
  const pts = data.map((v, i) => `${(i / (data.length - 1)) * w},${h - 3 - ((v - mn) / rg) * (h - 8)}`).join(' ');
  return <svg width={w} height={h} style={{ display: 'block' }}><polyline points={pts} fill="none" stroke={color} strokeWidth="1.3" strokeLinejoin="round" strokeLinecap="round" /><polyline points={`0,${h} ${pts} ${w},${h}`} fill={color} opacity=".07" /></svg>;
}
export function Toast({ msg, onDone }: { msg: string; onDone(): void }) {
  useEffect(() => { const t = setTimeout(onDone, 2800); return () => clearTimeout(t); }, [msg, onDone]);
  return <div className="glass toast">{msg}</div>;
}
export function PageHead({ title, sub, children }: { eyebrow?: string; title: string; sub?: string; children?: ReactNode }) {
  return <div className="ph"><div><h1>{title}</h1>{sub && <p>{sub}</p>}</div><div className="sp" />{children}</div>;
}
export const download = (name: string, text: string, type = 'text/csv') => {
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
};

/** number that eases up from 0 when it first appears and between values */
export function Count({ to, d = 0 }: { to: number; d?: number }) {
  const [v, setV] = useState(0);
  const from = useRef(0);
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { setV(to); return; }
    const a = from.current, t0 = performance.now(); let id = 0;
    const tick = (t: number) => { const p = Math.min(1, (t - t0) / 900), e = 1 - Math.pow(1 - p, 4); const x = a + (to - a) * e; from.current = x; setV(x); if (p < 1) id = requestAnimationFrame(tick); };
    id = requestAnimationFrame(tick); return () => cancelAnimationFrame(id);
  }, [to]);
  return <>{v.toFixed(d)}</>;
}
/** animates a pre-formatted string such as "12.4" or "1,250" if it is a plain number */
export function CountStr({ s }: { s: any }) {
  const m = typeof s === 'string' ? s.match(/^(-?\d[\d,]*\.?\d*)$/) : null;
  if (!m) return <>{s}</>;
  const num = parseFloat(m[1].replace(/,/g, '')), dec = (m[1].split('.')[1] || '').length;
  return <Count to={num} d={dec} />;
}
