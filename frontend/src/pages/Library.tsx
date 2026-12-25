import { useRef, useState } from 'react';
import { Box, Trash2, Upload } from 'lucide-react';
import { adminHeaders, send } from '../api';
import { Card, PageHead, Toast } from '../ui';
import { useStore } from '../store';

export default function Library() {
  const { models, refreshModels, activeModel, setActiveModel } = useStore();
  const [over, setOver] = useState(false); const [msg, setMsg] = useState(''); const input = useRef<HTMLInputElement>(null);
  async function upload(f: File) {
    const fd = new FormData(); fd.append('file', f);
    try { const r = await fetch('/api/v1/models', { method: 'POST', body: fd, headers: adminHeaders() }); const j = await r.json(); if (!r.ok) throw new Error(j.detail); setMsg(`Imported ${j.name}`); refreshModels(); setActiveModel(j.id); }
    catch (e: any) { setMsg(e.message || 'Upload failed'); }
  }
  async function del(id: string) { try { await send(`/api/v1/models/${id}`, 'DELETE', undefined, adminHeaders()); if (activeModel === id) setActiveModel('underground-pipeline-demo'); refreshModels(); setMsg('Model removed'); } catch (e: any) { setMsg(e.message); } }
  return <div className="page">
    <PageHead eyebrow="Library" title="Model library" sub="The built-in models are driven by the engine. Import your own GLB or glTF to view it in the Pipeline workspace." />
    <div className={`drop ${over ? 'over' : ''}`} onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)}
      onDrop={(e) => { e.preventDefault(); setOver(false); const f = e.dataTransfer.files[0]; if (f) upload(f); }}>
      <Upload size={26} style={{ color: 'var(--or)' }} /><div style={{ marginTop: 8, fontWeight: 500 }}>Drop a .glb or .gltf file here</div>
      <div className="muted small" style={{ margin: '4px 0 14px' }}>Up to 50 MB. Files are validated and stored on this machine only.</div>
      <button className="btn" onClick={() => input.current?.click()}>Choose file</button>
      <input ref={input} type="file" accept=".glb,.gltf" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) upload(f); e.target.value = ''; }} />
    </div>
    <div className="grid g3" style={{ marginTop: 18 }}>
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
