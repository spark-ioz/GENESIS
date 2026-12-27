import { useEffect, useState } from 'react';

const STEPS = [
  ['Welcome to GENESIS', 'Pick a structure, shape it, and see how it ages over the next 15 years. Everything here is a screening model, a fast first look and not a final engineering sign-off.'],
  ['Choose what to study', 'The Assets list in the sidebar switches between the pipeline, bridge, engine, storage tank, wind turbine, dam and pressure vessel. Each has its own 3D scene and model.'],
  ['Shape it in the Design Studio', 'Change sizes and materials and the 3D model reshapes live. Pin a design as A, change it, and compare the two across the whole forecast with the 15-year cost.'],
  ['Walk around the 3D Workspace', 'Click parts to inspect them, close valves, scrub through the years and switch on Damage at 15 yr to see what needs repair.'],
  ['Bring your own data', 'On the Simulation page load a CSV of inspection readings and the forecast updates. In the Model Library, import your own .glb and link its parts to components.'],
  ['Save your work', 'Create a free account to save projects and your own 3D models. Without one you can still explore and run everything.'],
];
export default function Tour() {
  const [i, setI] = useState<number | null>(null);
  useEffect(() => {
    let seen = false; try { seen = !!localStorage.getItem('genesis-tour'); } catch { /* ignore */ }
    if (!seen) { const t = setTimeout(() => setI(0), 1200); return () => clearTimeout(t); }
  }, []);
  useEffect(() => { const f = () => setI(0); window.addEventListener('genesis-tour', f); return () => window.removeEventListener('genesis-tour', f); }, []);
  if (i === null) return null;
  const close = () => { try { localStorage.setItem('genesis-tour', '1'); } catch { /* ignore */ } setI(null); };
  const [h, p] = STEPS[i];
  return <div className="modal-bg" onClick={close}><div className="modal glass tour" onClick={(e) => e.stopPropagation()}>
    <div className="muted small">Step {i + 1} of {STEPS.length}</div><h2 style={{ margin: '6px 0 8px' }}>{h}</h2><p style={{ margin: 0, lineHeight: 1.55 }}>{p}</p>
    <div className="dots">{STEPS.map((_, k) => <i key={k} className={k === i ? 'on' : ''} />)}</div>
    <div className="row sb"><button className="link" onClick={close}>Skip</button>
      <div className="row">{i > 0 && <button className="btn sm" onClick={() => setI(i - 1)}>Back</button>}<button className="btn sm pri" onClick={() => (i === STEPS.length - 1 ? close() : setI(i + 1))}>{i === STEPS.length - 1 ? 'Start exploring' : 'Next'}</button></div></div>
  </div></div>;
}
