import { useEffect, useRef, useState } from 'react';
import { get, send } from './api';
import { useStore } from './store';
import { dangers, plainSummary } from './plain';

export interface MailPref { on: boolean; email: string }
const KEY = 'genesis-mail';
export const loadMail = (): MailPref => { try { return { on: false, email: '', ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { return { on: false, email: '' }; } };
export const saveMail = (p: MailPref) => { try { localStorage.setItem(KEY, JSON.stringify(p)); } catch { /* ignore */ } window.dispatchEvent(new Event('genesis-mail')); };
export const mailConfigured = () => get<{ configured: boolean }>('/api/v1/mail/status').then((d) => d.configured).catch(() => false);
export const okEmail = (s: string) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(s.trim());

export async function sendTest(to: string): Promise<string> {
  try { const d: any = await send('/api/v1/mail/alert', 'POST', { to, asset: 'pipeline', level: 'test', headline: 'Test', lines: [], key: 'test', link: location.origin });
    return d?.sent ? 'Test email sent. Check your inbox (and spam).' : 'Not sent: ' + (d?.reason ?? 'unknown reason'); }
  catch (e: any) { const m = String(e?.message ?? ''); return /not set up/i.test(m) ? 'Email is not set up on this server yet.' : /too many/i.test(m) ? 'Too many tries. Wait a minute.' : m ? 'Could not send: ' + m : 'Could not send the email.'; }
}

/** Watches the current model and emails once when a really dangerous situation shows up. Renders nothing. */
export function MailWatcher() {
  const { asset, result, meta, alerts } = useStore(); const t = useRef<number>(0);
  useEffect(() => {
    window.clearTimeout(t.current);
    const p = loadMail(); if (!p.on || !okEmail(p.email) || !result?.kpis || result.asset?.id !== asset) return;
    t.current = window.setTimeout(async () => {
      const list = dangers(result, meta, alerts.filter((a) => String(a.sensor_id ?? '').startsWith(`${asset}:`))); if (!list.length) return;
      let seen: Record<string, number> = {}; try { seen = JSON.parse(localStorage.getItem('genesis-mail-seen') || '{}'); } catch { /* ignore */ }
      const now = Date.now(); const fresh = list.filter((d) => now - (seen[`${asset}:${d.key}`] ?? 0) > 6 * 3600e3); if (!fresh.length) return;
      const sum = plainSummary(result, meta, meta?.label ?? asset);
      try {
        const d: any = await send('/api/v1/mail/alert', 'POST', { to: p.email.trim(), asset, level: 'critical', headline: `${meta?.label ?? asset}: ${fresh[0].headline}`.slice(0, 160),
          lines: [...fresh.flatMap((f) => [f.headline + '.', ...f.lines]), ...(sum ? sum.lines.slice(-1) : [])].slice(0, 6), key: `${asset}:${fresh.map((f) => f.key).join(',')}`.slice(0, 120), link: `${location.origin}/#/dashboard` });
        if (d?.sent || d?.reason) fresh.forEach((f) => { seen[`${asset}:${f.key}`] = now; }); localStorage.setItem('genesis-mail-seen', JSON.stringify(seen));
      } catch { /* server not set up or busy: stay quiet */ }
    }, 4000);
    return () => window.clearTimeout(t.current);
  }, [asset, result, meta, alerts]);
  return null;
}

export function useMailPref() { const [p, setP] = useState(loadMail); useEffect(() => { const f = () => setP(loadMail()); window.addEventListener('genesis-mail', f); return () => window.removeEventListener('genesis-mail', f); }, []); return p; }
