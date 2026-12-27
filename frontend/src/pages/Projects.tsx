import { useState } from 'react';
import { FolderOpen, Save, Trash2 } from 'lucide-react';
import { Card, PageHead, Toast, fmt, tone } from '../ui';
import { useStore, type AssetId } from '../store';
import { useCloud } from '../cloud';
import { LogoutBtn } from '../Account';

export default function Projects() {
  const c = useCloud(); const { asset, params, result, setAsset, setParams, meta } = useStore();
  const [name, setName] = useState(''); const [msg, setMsg] = useState(''); const [busy, setBusy] = useState(false);
  if (!c.configured) return <div className="page"><PageHead title="Projects" sub="Accounts are not set up on this server yet." /><Card><p className="muted">The site owner can turn on accounts by following FIREBASE_SETUP.md. Until then everything works as a guest, and your settings stay in this browser.</p></Card></div>;
  if (!c.user) return <div className="page"><PageHead title="Projects" sub="Sign in to save your work and come back to it from any device." />
    <Card><p className="muted" style={{ marginTop: 0 }}>Guests can explore and run simulations. An account lets you save a design with all its settings, and keep your own 3D models.</p><button className="btn pri" onClick={() => c.setLoginOpen(true)}>Sign in or create an account</button></Card></div>;
  const save = async () => { setBusy(true); try { await c.saveProject(name.trim() || `${meta.title} ${new Date().toLocaleDateString()}`, asset, params, result?.kpis?.network_risk ?? null); setName(''); setMsg('Project saved'); } catch { setMsg('Could not save. Check the Firestore rules in the setup guide.'); } setBusy(false); };
  const open = (p: any) => { try { localStorage.setItem(`genesis-params-${p.asset}`, JSON.stringify(p.params)); } catch { /* ignore */ } if (p.asset === asset) setParams(p.params); else setAsset(p.asset as AssetId); location.hash = '#/simulation'; };
  return <div className="page"><PageHead title="Projects" sub={`Signed in as ${c.user.email ?? c.user.name}`}><LogoutBtn /></PageHead>
    <Card><div className="row" style={{ flexWrap: 'wrap', gap: 10 }}><input className="sel" style={{ flex: '1 1 220px' }} placeholder={`Name this ${meta.noun} project`} value={name} onChange={(e) => setName(e.target.value)} />
      <button className="btn pri" disabled={busy} onClick={save}><Save />Save current settings</button></div>
      <div className="muted small" style={{ marginTop: 8 }}>Saves the {meta.title?.toLowerCase()} and every input as it is right now.</div></Card>
    <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fill,minmax(260px,1fr))', marginTop: 16 }}>
      {c.projects.length === 0 && <p className="muted">No saved projects yet.</p>}
      {c.projects.map((p) => <Card key={p.id}><div style={{ fontWeight: 600 }}>{p.name}</div>
        <div className="muted small" style={{ margin: '3px 0 12px' }}>{p.asset} · {new Date(p.at).toLocaleDateString()}{p.risk != null && <> · risk <b style={{ color: tone(p.risk) }}>{fmt(p.risk, 1)}%</b></>}</div>
        <div className="row"><button className="btn sm pri" onClick={() => open(p)}><FolderOpen />Open</button><button className="btn sm danger" onClick={() => c.deleteProject(p.id)}><Trash2 />Delete</button></div></Card>)}
    </div>
    {msg && <Toast msg={msg} onDone={() => setMsg('')} />}
  </div>;
}
