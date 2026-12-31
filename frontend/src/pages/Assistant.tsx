import { useEffect, useRef, useState } from 'react';
import { Send } from 'lucide-react';
import { send } from '../api';
import { PageHead } from '../ui';
import { useStore } from '../store';

interface Msg { who: 'u' | 'a'; text: string; note?: string }
const SUGG = ['Explain the current result', 'What drives the risk most?', 'How long until the first part reaches 50 % risk?', 'What should I do to reduce risk?'];
export default function Assistant() {
  const { result, params } = useStore();
  const [msgs, setMsgs] = useState<Msg[]>([{ who: 'a', text: 'Ask about the current simulation: drivers, remaining life, governing limit states or what to change. I answer from the engine output, not from memory.' }]);
  const [text, setText] = useState(''); const [busy, setBusy] = useState(false); const end = useRef<HTMLDivElement>(null);
  useEffect(() => { end.current?.scrollIntoView({ behavior: 'smooth' }); }, [msgs]);
  async function ask(q: string) {
    if (!q.trim() || busy) return; setText(''); setMsgs((m) => [...m, { who: 'u', text: q }]); setBusy(true);
    try { const d = await send('/api/v1/ai/ask', 'POST', { prompt: q, parameters: params, result }); setMsgs((m) => [...m, { who: 'a', text: d.answer, note: d.mode === 'external_llm' ? 'Answered by the AI model' : d.external_ai_error ? `Answered by built-in rules. AI unavailable: ${d.external_ai_error}` : 'Answered by built-in rules' }]); }
    catch (e: any) { setMsgs((m) => [...m, { who: 'a', text: 'I could not reach the backend: ' + e.message }]); } finally { setBusy(false); }
  }
  return <div className="page" style={{ maxWidth: 980 }}>
    <PageHead eyebrow="Library" title="Assistant" sub="Plain-language help with the simulation. To use an external language model, set AI_API_BASE_URL, AI_API_KEY and AI_MODEL on the server (Render → Environment, or backend/.env locally)." />
    <div className="panel card chat">
      <div className="msgs">{msgs.map((m, i) => <div key={i} className={`msg ${m.who}`}>{m.text}{m.note && <small>{m.note}</small>}</div>)}{busy && <div className="msg a"><span className="skel" style={{ display: 'block', width: 140 }} /></div>}<div ref={end} /></div>
      <div className="row" style={{ flexWrap: 'wrap', margin: '10px 0' }}>{SUGG.map((s) => <button key={s} className="chip" onClick={() => ask(s)}>{s}</button>)}</div>
      <form className="row" onSubmit={(e) => { e.preventDefault(); ask(text); }}><input className="inp" value={text} onChange={(e) => setText(e.target.value)} placeholder="Ask about this network…" /><button className="btn pri" disabled={busy}><Send />Send</button></form>
    </div>
    <p className="muted small" style={{ marginTop: 14 }}>The assistant cannot certify structural integrity. Outputs are screening estimates.</p>
  </div>;
}
