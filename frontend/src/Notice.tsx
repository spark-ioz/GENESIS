import { useEffect } from 'react';
import { useStore } from './store';
import { plainSummary } from './plain';

/** Small card shown after the person presses Run, in easy English. */
export default function Notice() {
  const { notice, dismissNotice, meta, asset } = useStore();
  useEffect(() => { if (!notice) return; const t = window.setTimeout(dismissNotice, 22000); return () => window.clearTimeout(t); }, [notice, dismissNotice]);
  if (!notice) return null; const s = plainSummary(notice.r, meta, meta?.label ?? asset); if (!s) return null;
  return <div className={`notice ${s.level}`} role="status" aria-live="polite">
    <button className="nx" onClick={dismissNotice} aria-label="Close">×</button>
    <div className="nh"><i /> <b>{s.title}</b><span>{meta?.label ?? asset}</span></div>
    <ul>{s.lines.map((l, i) => <li key={i}>{l}</li>)}</ul>
  </div>;
}
