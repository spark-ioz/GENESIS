import { send } from './api';
/** Last known run per asset. Used to show something instantly when you switch models. */
export const RUN_CACHE: Record<string, any> = {};
const listeners = new Set<() => void>();
export const onCache = (f: () => void) => { listeners.add(f); return () => { listeners.delete(f); }; };
export const remember = (asset: string, r: any) => { RUN_CACHE[asset] = r; listeners.forEach((f) => f()); };
let started = false;
export async function prefetchAll(ids: string[]) {
  if (started) return; started = true;
  for (const a of ids) { if (RUN_CACHE[a]) continue; try { remember(a, await send('/api/v1/engine/run', 'POST', { asset: a, parameters: {}, horizons_days: [2], save: false })); } catch { /* offline */ } }
}
