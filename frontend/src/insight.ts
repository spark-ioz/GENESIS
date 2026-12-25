import { useEffect, useState } from 'react';
import { send } from './api';
import { useStore } from './store';

export interface Uncertainty {
  years: number[]; samples: number;
  mean: { p10: number[]; p50: number[]; p90: number[]; base: number[] };
  worst: { p10: number[]; p50: number[]; p90: number[]; base: number[] };
  at_year: { base: number; low: number; high: number };
  prob_any_rebuild: number; drivers: { key: string; label: string; corr: number }[]; note: string;
}

/** Likely range of the risk curve, refreshed whenever the simulation result changes. */
export function useUncertainty(): Uncertainty | null {
  const { asset, params, result } = useStore();
  const [u, setU] = useState<Uncertainty | null>(null);
  const id = result?.simulation_id;
  useEffect(() => {
    if (!result) return; let dead = false;
    const t = setTimeout(() => { send('/api/v1/engine/uncertainty', 'POST', { asset, parameters: params }).then((d) => { if (!dead) setU(d); }).catch(() => {}); }, 300);
    return () => { dead = true; clearTimeout(t); };
  }, [id, asset]); // eslint-disable-line react-hooks/exhaustive-deps
  return result && u ? u : null;
}

export const money = (n: number) => (n >= 1e6 ? `$${(n / 1e6).toFixed(n >= 1e7 ? 0 : 1)}M` : n >= 1e3 ? `$${Math.round(n / 1e3)}k` : n === 0 ? 'free' : `$${Math.round(n)}`);
