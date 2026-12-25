import { useEffect, useMemo, useRef, useState } from 'react';
import { CornerDownLeft, Search } from 'lucide-react';
import { createSpring } from './spring';

export interface Cmd { id: string; label: string; hint?: string; group: string; icon: any; keys?: string; run(): void }

/** Ctrl+K command palette. Opens and closes with a blur-and-scale transition; one highlight glides between rows. */
export default function Palette({ open, onClose, cmds }: { open: boolean; onClose(): void; cmds: Cmd[] }) {
  const [mounted, setMounted] = useState(false); const [vis, setVis] = useState(false);
  const [q, setQ] = useState(''); const [i, setI] = useState(0);
  const inp = useRef<HTMLInputElement>(null); const list = useRef<HTMLDivElement>(null); const hl = useRef<HTMLDivElement>(null); const sp = useRef<ReturnType<typeof createSpring> | null>(null);
  const shown = useRef(false);
  useEffect(() => {
    if (open) { setMounted(true); setQ(''); setI(0); shown.current = false; const r = requestAnimationFrame(() => requestAnimationFrame(() => { setVis(true); inp.current?.focus(); })); return () => cancelAnimationFrame(r); }
    setVis(false); const t = window.setTimeout(() => setMounted(false), 320); return () => clearTimeout(t);
  }, [open]);
  const rows = useMemo(() => {
    const t = q.toLowerCase().split(/\s+/).filter(Boolean);
    const sc = (c: Cmd) => { const hay = `${c.label} ${c.group} ${c.keys ?? ''}`.toLowerCase(); if (!t.every((w) => hay.includes(w))) return -1; return c.label.toLowerCase().startsWith(t[0] ?? '') ? 2 : c.label.toLowerCase().includes(t[0] ?? '') ? 1 : 0; };
    return cmds.map((c) => [c, sc(c)] as const).filter(([, s]) => s >= 0).sort((a, b) => b[1] - a[1]).map(([c]) => c);
  }, [q, cmds]);
  useEffect(() => { setI(0); shown.current = false; }, [q]);
  // single gliding highlight
  useEffect(() => { if (!mounted) return; sp.current = createSpring((y, h) => { const e = hl.current; if (e) { e.style.transform = `translate3d(0,${y}px,0)`; e.style.height = `${h}px`; } }); return () => sp.current?.stop(); }, [mounted]);
  useEffect(() => {
    const row = list.current?.querySelector<HTMLElement>(`[data-n="${i}"]`); if (!row || !sp.current) return;
    sp.current.to(row.offsetTop, row.offsetHeight, !shown.current); shown.current = true;
    const box = list.current!; if (row.offsetTop < box.scrollTop) box.scrollTo({ top: row.offsetTop - 40, behavior: 'smooth' }); else if (row.offsetTop + row.offsetHeight > box.scrollTop + box.clientHeight) box.scrollTo({ top: row.offsetTop + row.offsetHeight - box.clientHeight + 8, behavior: 'smooth' });
  }, [i, rows, mounted, vis]);
  if (!mounted) return null;
  const go = (c?: Cmd) => { if (!c) return; onClose(); setTimeout(() => c.run(), 140); };
  const key = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setI((x) => Math.min(rows.length - 1, x + 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setI((x) => Math.max(0, x - 1)); }
    else if (e.key === 'Enter') { e.preventDefault(); go(rows[i]); }
    else if (e.key === 'Escape') { e.preventDefault(); onClose(); }
  };
  let last = ''; let rowNo = 0;
  return <div className={`pal-wrap ${vis ? 'in' : ''}`} onMouseDown={onClose}>
    <div className="pal glass" onMouseDown={(e) => e.stopPropagation()} role="dialog" aria-label="Search">
      <div className="pal-in"><Search size={18} /><input ref={inp} value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={key} placeholder="Search pages, assets and actions…" spellCheck={false} /><kbd>Esc</kbd></div>
      <div className="pal-list" ref={list}>
        <div className="pal-hl" ref={hl} style={{ opacity: rows.length ? 1 : 0 }} />
        {rows.length === 0 && <div className="pal-empty">Nothing matches “{q}”.</div>}
        {rows.map((c, n) => { const Icon = c.icon; const head = c.group !== last ? c.group : null; last = c.group; const k = rowNo++; return <div key={c.id}>
          {head && <div className="pal-grp">{head}</div>}
          <div data-n={n} style={{ ['--d' as string]: `${Math.min(k, 9) * 22 + 60}ms` }} className={`pal-row ${n === i ? 'on' : ''}`} onMouseMove={() => i !== n && setI(n)} onClick={() => go(c)}><Icon size={17} /><span>{c.label}</span>{c.hint && <small>{c.hint}</small>}<CornerDownLeft size={14} className="ent" /></div></div>; })}
      </div>
    </div></div>;
}
