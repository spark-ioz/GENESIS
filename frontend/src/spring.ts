/** Critically damped spring for a vertical highlight (y, h). Retargeting keeps its speed, so it never jerks. */
export function createSpring(apply: (y: number, h: number) => void) {
  const S = { y: 0, h: 44, vy: 0, vh: 0, ty: 0, th: 44 }; let raf = 0, last = 0;
  const tick = (now: number) => {
    const dt = Math.min(0.032, (now - last) / 1000 || 0.016); last = now; const k = 330, c = 2 * Math.sqrt(k) * 0.98;
    S.vy += ((S.ty - S.y) * k - S.vy * c) * dt; S.y += S.vy * dt; S.vh += ((S.th - S.h) * k - S.vh * c) * dt; S.h += S.vh * dt; apply(S.y, S.h);
    const rest = Math.abs(S.ty - S.y) < 0.05 && Math.abs(S.th - S.h) < 0.05 && Math.abs(S.vy) < 0.05 && Math.abs(S.vh) < 0.05;
    if (rest) { S.y = S.ty; S.h = S.th; apply(S.y, S.h); raf = 0; } else raf = requestAnimationFrame(tick);
  };
  return {
    to(y: number, h: number, snap = false) { S.ty = y; S.th = h; if (snap) { S.y = y; S.h = h; S.vy = S.vh = 0; apply(y, h); return; } if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); } },
    stop() { cancelAnimationFrame(raf); raf = 0; },
  };
}
