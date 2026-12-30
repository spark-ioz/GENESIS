export async function get<T = any>(url: string): Promise<T> {
  const r = await fetch(url); if (!r.ok) throw new Error((await r.json().catch(() => ({}))).detail || r.statusText); return r.json();
}
export async function send<T = any>(url: string, method: string, body?: unknown, extra?: Record<string, string>): Promise<T> {
  const r = await fetch(url, { method, headers: { ...(body ? { 'Content-Type': 'application/json' } : {}), ...extra }, body: body ? JSON.stringify(body) : undefined });
  if (!r.ok) { const e = await r.json().catch(() => ({})); throw new Error(typeof e.detail === 'string' ? e.detail : r.statusText); } return r.json();
}

/** admin key for protected actions (model import/remove). Asked once per browser tab. */
/** fetch with the admin key; if the key was wrong (401/403) ask once more and retry. */
export async function adminFetch(url: string, init: RequestInit = {}): Promise<Response> {
  let r = await fetch(url, { ...init, headers: { ...(init.headers || {}), ...adminHeaders() } });
  if (r.status === 401 || r.status === 403) r = await fetch(url, { ...init, headers: { ...(init.headers || {}), ...adminHeaders(true) } });
  return r;
}
export function adminHeaders(force = false): Record<string, string> {
  let k = ''; try { k = sessionStorage.getItem('genesis-admin') || ''; } catch { /* private mode */ }
  if (!k || force) { k = window.prompt('Admin key needed for this action:') || ''; try { sessionStorage.setItem('genesis-admin', k); } catch { /* ignore */ } }
  return { 'X-Admin-Key': k };
}
