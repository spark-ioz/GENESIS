import { useRef, useState } from 'react';
import { Box, Trash2, Upload } from 'lucide-react';
import { adminFetch } from '../api';
import { Card, PageHead, Toast } from '../ui';
import { useStore } from '../store';
import { useCloud } from '../cloud';

export default function Library() {
  const { models, refreshModels, activeModel, setActiveModel, addExtraModel } = useStore(); const cloud = useCloud(); const mine = !!cloud.user;
  const [over, setOver] = useState(false); const [msg, setMsg] = useState(''); const input = useRef<HTMLInputElement>(null);
  async function showCloud(m: any) { try { const url = await cloud.modelUrl(m.id); addExtraModel({ id: `u:${m.id}`, name: m.name, category: 'custom', description: 'Your saved model', asset_url: url, built_in: false, cloud: m.id }); setActiveModel(`u:${m.id}`); setMsg(`${m.name} is now shown in the 3D Workspace`); } catch { setMsg('Could not open this model.'); } }
  async function upload(f: File) {
    if (mine) { if (!/\.glb$/i.test(f.name)) { setMsg('Saving to your account needs a single .glb file. Convert the .gltf to .glb first.'); return; } try { setMsg('Saving to your account…'); await cloud.uploadModel(f); setMsg(`Saved ${f.name} to your account`); } catch (e: any) { setMsg(e.message || 'Could not save'); } return; }
    const fd = new FormData(); fd.append('file', f);
    try { const r = await adminFetch('/api/v1/models', { method: 'POST', body: fd }); const j = await r.json(); if (!r.ok) throw new Error(j.detail); setMsg(`Imported ${j.name}`); refreshModels(); setActiveModel(j.id); }
    catch (e: any) { setMsg(e.message || 'Upload failed'); }
  }
  async function del(id: string) { try { const r = await adminFetch(`/api/v1/models/${id}`, { method: 'DELETE' }); if (!r.ok) throw new Error((await r.json().catch(() => ({}))).detail || 'Could not remove'); if (activeModel === id) setActiveModel('underground-pipeline-demo'); refreshModels(); setMsg('Model removed'); } catch (e: any) { setMsg(e.message); } }
  return <div className="page">
    <PageHead eyebrow="Library" title="Model library" sub="The built-in models are driven by the engine. Import your own GLB or glTF to view it in the Pipeline workspace." />
    <div className={`drop ${over ? 'over' : ''}`} onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)}
      onDrop={(e) => { e.preventDefault(); setOver(false); const f = e.dataTransfer.files[0]; if (f) upload(f); }}>
      <Upload size={26} style={{ color: 'var(--or)' }} /><div style={{ marginTop: 8, fontWeight: 500 }}>{mine ? 'Drop a .glb file here' : 'Drop a .glb or .gltf file here'}</div>
      <div className="muted small" style={{ margin: '4px 0 14px' }}>{mine ? 'Saved to your account, up to 5 MB each, and kept permanently.' : 'Not signed in: files go to this server and are wiped when it restarts. Sign in to keep models permanently.'}</div>
      <button className="btn" onClick={() => input.current?.click()}>Choose file</button>
      <input ref={input} type="file" accept={mine ? '.glb' : '.glb,.gltf'} hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) upload(f); e.target.value = ''; }} />
    </div>
    {mine && cloud.userModels.length > 0 && <><h3 style={{ margin: '22px 0 10px' }}>Your saved models</h3><div className="grid g3">
      {cloud.userModels.map((m) => <Card key={m.id} className={activeModel === `u:${m.id}` ? 'sel-card' : ''}>
        <div className="row" style={{ marginBottom: 10 }}><div className="iconbtn" style={{ width: 42, height: 42, color: 'var(--or)' }}><Box size={20} /></div><div><div style={{ fontWeight: 600 }}>{m.name}</div><div className="muted small">{Math.round(m.size / 1024)} KB · {Object.keys(m.parts ?? {}).length} parts linked</div></div></div>
        <div className="row"><button className={`btn sm ${activeModel === `u:${m.id}` ? 'pri' : ''}`} onClick={() => showCloud(m)}>{activeModel === `u:${m.id}` ? 'Active' : 'Show in workspace'}</button>
          <button className="btn sm danger" onClick={async () => { await cloud.deleteModel(m.id); if (activeModel === `u:${m.id}`) setActiveModel('underground-pipeline-demo'); setMsg('Model removed'); }}><Trash2 />Delete</button></div></Card>)}
    </div></>}
    <h3 style={{ margin: '22px 0 10px' }}>Built-in and server models</h3>
    <div className="grid g3">
      {models.map((m) => <Card key={m.id} className={activeModel === m.id ? 'sel-card' : ''}>
        <div className="row" style={{ marginBottom: 10 }}><div className="iconbtn" style={{ width: 42, height: 42, color: 'var(--or)' }}><Box size={20} /></div><div><div style={{ fontWeight: 600 }}>{m.name}</div><div className="muted small">{m.built_in ? 'Built-in · simulated' : 'Imported asset'}</div></div></div>
        <p className="muted small" style={{ minHeight: 36, margin: '0 0 14px' }}>{m.description}</p>
        <div className="row"><button className={`btn sm ${activeModel === m.id ? 'pri' : ''}`} onClick={() => { setActiveModel(m.id); setMsg(`${m.name} is now shown in the 3D Workspace`); }}>{activeModel === m.id ? 'Active' : 'Show in workspace'}</button>
          {!m.built_in && <button className="btn sm danger" onClick={() => del(m.id)}><Trash2 />Delete</button>}</div>
      </Card>)}
    </div>
    {msg && <Toast msg={msg} onDone={() => setMsg('')} />}
  </div>;
}
