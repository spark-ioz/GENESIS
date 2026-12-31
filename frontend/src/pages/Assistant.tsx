import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowUp, Check, ChevronDown, Copy, Mic, MessageSquare, PanelLeft, Pencil, Plus, Search, Square, Trash2, Volume2 } from 'lucide-react';
import { send } from '../api';
import { Markdown } from '../md';
import { useStore } from '../store';

interface Msg { who: 'u' | 'a'; text: string; note?: string }
interface ModelItem { key: string; name: string; desc: string }
interface Chat { id: string; title: string; asset: string; assetName: string; created: number; updated: number; msgs: Msg[] }
const SUGG = ['Explain the current result', 'What drives the risk most?', 'How long until the first part reaches 50 % risk?', 'What should I do to reduce risk?'];
const KEY = 'genesis-chats', MAX_CHATS = 60, MAX_MSGS = 80;
const load = (): Chat[] => { try { const v = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(v) ? v : []; } catch { return []; } };
const SR: any = typeof window !== 'undefined' ? ((window as any).SpeechRecognition || (window as any).webkitSpeechRecognition) : null;
const pretty = (n: string) => n.split('/').pop()!.split(/[-_]/).map((w) => (/^\d/.test(w) || !w ? w : w[0].toUpperCase() + w.slice(1))).join(' ');
const plain = (t: string) => t.replace(/```[\s\S]*?```/g, ' ').replace(/[#*_`>|]/g, ' ').replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/\s+/g, ' ').trim();
const FALLBACK: ModelItem[] = [{ key: 'auto', name: 'Auto', desc: 'Picks a model by how hard your question is' }, { key: 'rules', name: 'Built-in rules', desc: 'No AI: answers come straight from the engine numbers' }];
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

function group(c: Chat[]) {
  const d0 = new Date(); d0.setHours(0, 0, 0, 0); const day = 864e5, t0 = d0.getTime();
  const g: [string, Chat[]][] = [['Today', []], ['Yesterday', []], ['Previous 7 days', []], ['Older', []]];
  [...c].sort((a, b) => b.updated - a.updated).forEach((x) => g[x.updated >= t0 ? 0 : x.updated >= t0 - day ? 1 : x.updated >= t0 - 7 * day ? 2 : 3][1].push(x));
  return g.filter((x) => x[1].length);
}

export default function Assistant() {
  const { result, params, asset, meta } = useStore();
  const name = meta?.title ?? asset;
  const [chats, setChats] = useState<Chat[]>(load);
  const [active, setActive] = useState<string | null>(null);
  const [text, setText] = useState(''); const [busy, setBusy] = useState<string | null>(null);
  const [q, setQ] = useState(''); const [list, setList] = useState(false);
  const [del, setDel] = useState<string | null>(null); const [ren, setRen] = useState<string | null>(null); const [copied, setCopied] = useState<string | null>(null);
  const end = useRef<HTMLDivElement>(null); const ta = useRef<HTMLTextAreaElement>(null);
  const [menu, setMenu] = useState(false); const [models, setModels] = useState<ModelItem[]>(FALLBACK); const [configured, setConfigured] = useState(true);
  const [choice, setChoice] = useState<string>(() => localStorage.getItem('genesis-ai-model') || 'auto');
  const [listening, setListening] = useState(false); const [voiceMsg, setVoiceMsg] = useState(''); const [speaking, setSpeaking] = useState<string | null>(null);
  const rec = useRef<any>(null); const base = useRef(''); const menuBox = useRef<HTMLDivElement>(null);
  const chat = chats.find((c) => c.id === active) ?? null; const msgs = chat?.msgs ?? [];

  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(chats.slice(0, MAX_CHATS))); } catch { /* storage full or blocked: the chat still works for this visit */ } }, [chats]);
  useEffect(() => { end.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }); }, [msgs.length, busy, active]);
  useEffect(() => { const t = ta.current; if (!t) return; t.style.height = '0px'; t.style.height = Math.min(180, t.scrollHeight) + 'px'; }, [text, active]);
  useEffect(() => { if (del) { const t = setTimeout(() => setDel(null), 3000); return () => clearTimeout(t); } }, [del]);

  useEffect(() => { send('/api/v1/ai/models', 'GET').then((d: any) => { if (d?.models?.length) { setModels(d.models); setConfigured(!!d.configured); } }).catch(() => {}); }, []);
  useEffect(() => { if (!models.some((m) => m.key === choice)) setChoice('auto'); }, [models, choice]);
  useEffect(() => { try { localStorage.setItem('genesis-ai-model', choice); } catch { /* ignore */ } }, [choice]);
  useEffect(() => {
    if (!menu) return; const out = (e: PointerEvent) => { if (!menuBox.current?.contains(e.target as Node)) setMenu(false); }; const key = (e: KeyboardEvent) => { if (e.key === 'Escape') setMenu(false); };
    addEventListener('pointerdown', out); addEventListener('keydown', key); return () => { removeEventListener('pointerdown', out); removeEventListener('keydown', key); };
  }, [menu]);
  useEffect(() => () => { try { rec.current?.stop(); } catch { /* ignore */ } window.speechSynthesis?.cancel(); }, []);
  const patch = useCallback((id: string, fn: (c: Chat) => Chat) => setChats((all) => all.map((c) => (c.id === id ? fn(c) : c))), []);

  async function ask(question: string) {
    const prompt = question.trim(); if (!prompt || busy) return; try { rec.current?.stop(); } catch { /* ignore */ } setText('');
    let id = active; const um: Msg = { who: 'u', text: prompt };
    const history = msgs.slice(-6).map((m) => ({ role: m.who === 'u' ? 'user' : 'assistant', content: m.text.slice(0, 1200) }));
    if (!id) {
      id = uid(); const now = Date.now();
      setChats((all) => [{ id: id!, title: prompt.length > 48 ? prompt.slice(0, 46).trimEnd() + '…' : prompt, asset, assetName: name, created: now, updated: now, msgs: [um] }, ...all].slice(0, MAX_CHATS));
      setActive(id);
    } else patch(id, (c) => ({ ...c, updated: Date.now(), msgs: [...c.msgs, um].slice(-MAX_MSGS) }));
    const cid = id; setBusy(cid);
    try {
      const d = await send('/api/v1/ai/ask', 'POST', { prompt, parameters: params, result, history, choice });
      const note = d.mode === 'external_llm' ? `Answered by the AI model${d.model ? ` (${d.model})` : ''}` : d.external_ai_error ? `Answered by built-in rules. AI unavailable: ${d.external_ai_error}` : 'Answered by built-in rules';
      patch(cid, (c) => ({ ...c, updated: Date.now(), msgs: [...c.msgs, { who: 'a' as const, text: d.answer, note }].slice(-MAX_MSGS) }));
    } catch (e: any) { patch(cid, (c) => ({ ...c, msgs: [...c.msgs, { who: 'a' as const, text: 'I could not reach the backend: ' + e.message }] })); }
    finally { setBusy(null); }
  }
  function toggleMic() {
    if (listening) { try { rec.current?.stop(); } catch { /* ignore */ } return; }
    if (!SR) return; setVoiceMsg(''); const r = new SR(); r.lang = navigator.language || 'en-US'; r.continuous = true; r.interimResults = true; base.current = text ? text.trimEnd() + ' ' : '';
    r.onresult = (e: any) => { let fin = '', tmp = ''; for (let i = 0; i < e.results.length; i++) { const t = e.results[i][0].transcript; if (e.results[i].isFinal) fin += t; else tmp += t; } setText(base.current + fin + tmp); };
    r.onerror = (e: any) => { if (e.error !== 'no-speech' && e.error !== 'aborted') setVoiceMsg(e.error === 'not-allowed' ? 'The microphone is blocked. Allow it with the icon in the browser address bar.' : 'Voice input stopped (' + e.error + ').'); setListening(false); };
    r.onend = () => setListening(false); rec.current = r; try { r.start(); setListening(true); } catch { setListening(false); }
  }
  function speak(id: string, t: string) {
    const s = window.speechSynthesis; if (!s) return; if (speaking === id) { s.cancel(); setSpeaking(null); return; }
    s.cancel(); const u = new SpeechSynthesisUtterance(plain(t)); u.onend = u.onerror = () => setSpeaking(null); setSpeaking(id); s.speak(u);
  }
  const cur = models.find((m) => m.key === choice) ?? models[0]; const curName = cur.key === 'auto' || cur.key === 'rules' ? cur.name : pretty(cur.name);
  const fresh = () => { setActive(null); setText(''); setList(false); setTimeout(() => ta.current?.focus(), 50); };
  const copy = (id: string, t: string) => { navigator.clipboard?.writeText(t).then(() => { setCopied(id); setTimeout(() => setCopied(null), 1400); }).catch(() => {}); };
  const shown = useMemo(() => { const s = q.trim().toLowerCase(); return s ? chats.filter((c) => c.title.toLowerCase().includes(s) || c.msgs.some((m) => m.text.toLowerCase().includes(s))) : chats; }, [chats, q]);
  const stale = chat && chat.asset !== asset;

  const composer = <form className={`cxcomp ${listening ? 'live' : ''}`} onSubmit={(e) => { e.preventDefault(); ask(text); }}>
    <textarea ref={ta} rows={1} value={text} onChange={(e) => setText(e.target.value)} placeholder={listening ? 'Listening… speak now' : `Ask about this ${name.toLowerCase()}…`} aria-label="Message"
      onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); ask(text); } }} />
    <div className="cxbar">
      <span className="cxhint">{voiceMsg || (!configured && choice !== 'rules' ? 'AI is not set up on the server, so built-in rules will answer.' : 'Enter to send, Shift+Enter for a new line')}</span>
      <div className="cxmodel" ref={menuBox}>
        <button type="button" className="cxmbtn" onClick={() => setMenu((v) => !v)} aria-haspopup="listbox" aria-expanded={menu} title="Choose the model">{curName}<ChevronDown size={14} /></button>
        {menu && <div className="cxmenu" role="listbox">
          <div className="cxmh">Model</div>
          {models.map((m) => <button type="button" role="option" aria-selected={m.key === choice} key={m.key} className={m.key === choice ? 'on' : ''} onClick={() => { setChoice(m.key); setMenu(false); }}>
            <span><b>{m.key === 'auto' || m.key === 'rules' ? m.name : pretty(m.name)}</b><small>{m.desc}</small></span>{m.key === choice && <Check size={16} />}</button>)}
          <p className="cxmf">{models.length <= 3 ? 'Add AI_MODEL_FAST and AI_MODEL_STRONG on the server to offer more models here.' : 'The model that answered is shown under each reply.'}</p>
        </div>}
      </div>
      <button type="button" className={`cxmic ${listening ? 'on' : ''}`} onClick={toggleMic} disabled={!SR} aria-label={listening ? 'Stop voice input' : 'Voice input'} aria-pressed={listening}
        title={SR ? (listening ? 'Stop listening' : 'Speak your question') : 'Voice input is not supported in this browser. Try Chrome or Edge.'}>{listening ? <Square size={15} fill="currentColor" /> : <Mic size={18} />}</button>
      <button type="submit" className="cxsend" disabled={!text.trim() || !!busy} aria-label="Send"><ArrowUp size={18} strokeWidth={2.4} /></button>
    </div>
  </form>;

  return <div className="page cxpage">
    <div className={`cx ${list ? 'lst' : ''}`}>
      <aside className="cxside">
        <button className="cxnew" onClick={fresh}><Plus size={16} />New chat</button>
        <label className="cxsrch"><Search size={14} /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search chats" aria-label="Search chats" /></label>
        <div className="cxlist">
          {!chats.length && <p className="cxempty">Your conversations will appear here.</p>}
          {chats.length > 0 && !shown.length && <p className="cxempty">No chat matches “{q}”.</p>}
          {group(shown).map(([label, items]) => <div key={label}><div className="cxgrp">{label}</div>
            {items.map((c) => <div key={c.id} className={`cxitem ${c.id === active ? 'on' : ''}`} onClick={() => { if (ren !== c.id) { setActive(c.id); setList(false); } }}>
              <MessageSquare size={14} className="cxico" />
              {ren === c.id
                ? <input className="cxren" autoFocus defaultValue={c.title} onClick={(e) => e.stopPropagation()} onBlur={() => setRen(null)}
                  onKeyDown={(e) => { if (e.key === 'Enter') { const v = (e.target as HTMLInputElement).value.trim(); if (v) patch(c.id, (x) => ({ ...x, title: v.slice(0, 80) })); setRen(null); } if (e.key === 'Escape') setRen(null); }} />
                : <span className="cxtt" title={c.title}>{c.title}</span>}
              <span className="cxtag">{c.assetName}</span>
              <span className="cxact">
                <button aria-label="Rename" title="Rename" onClick={(e) => { e.stopPropagation(); setRen(c.id); }}><Pencil size={13} /></button>
                <button aria-label="Delete" title={del === c.id ? 'Click again to delete' : 'Delete'} className={del === c.id ? 'sure' : ''}
                  onClick={(e) => { e.stopPropagation(); if (del === c.id) { setChats((all) => all.filter((x) => x.id !== c.id)); if (active === c.id) setActive(null); setDel(null); } else setDel(c.id); }}>
                  {del === c.id ? <span>Delete?</span> : <Trash2 size={13} />}</button>
              </span>
            </div>)}</div>)}
        </div>
        <p className="cxfoot">Saved in this browser only.</p>
      </aside>
      <section className="cxmain">
        <header className="cxtop">
          <button className="cxtog" onClick={() => setList((v) => !v)} aria-label="Chat history"><PanelLeft size={18} /></button>
          <span className="cxttl">{chat?.title ?? 'New chat'}</span>
        </header>
        {!chat ? <div className="cxhero">
          <div className="cxmark" aria-hidden><svg viewBox="0 0 32 32"><path d="M16 3l2.6 9.4L28 16l-9.4 3.6L16 29l-2.6-9.4L4 16l9.4-3.6z" /></svg></div>
          <h1>How can I help with this {name.toLowerCase()}?</h1>
          <p>Ask about drivers, remaining life, governing limit states, what to change, or how to use the site. I answer from the engine output, not from memory.</p>
          <div className="cxsugg">{SUGG.map((s) => <button key={s} className="cxpill" onClick={() => ask(s)}>{s}</button>)}</div>
        </div> : <>
          <div className="cxthread"><div className="cxcol">
            {msgs.map((m, i) => m.who === 'u'
              ? <div key={i} className="cxu"><div>{m.text}</div></div>
              : <div key={i} className="cxa"><span className="cxav" aria-hidden><svg viewBox="0 0 32 32"><path d="M16 3l2.6 9.4L28 16l-9.4 3.6L16 29l-2.6-9.4L4 16l9.4-3.6z" /></svg></span>
                <div className="cxbody"><Markdown text={m.text} />
                  <div className="cxmeta">{m.note && <span>{m.note}</span>}<button onClick={() => speak(`${chat.id}-${i}`, m.text)} aria-label={speaking === `${chat.id}-${i}` ? 'Stop reading' : 'Read aloud'}>{speaking === `${chat.id}-${i}` ? <><Square size={12} fill="currentColor" />Stop</> : <><Volume2 size={13} />Read aloud</>}</button><button onClick={() => copy(`${chat.id}-${i}`, m.text)} aria-label="Copy answer">{copied === `${chat.id}-${i}` ? <><Check size={13} />Copied</> : <><Copy size={13} />Copy</>}</button></div>
                </div></div>)}
            {busy === chat.id && <div className="cxa"><span className="cxav spin" aria-hidden><svg viewBox="0 0 32 32"><path d="M16 3l2.6 9.4L28 16l-9.4 3.6L16 29l-2.6-9.4L4 16l9.4-3.6z" /></svg></span><div className="cxbody"><span className="cxthink">Thinking…</span></div></div>}
            <div ref={end} />
          </div></div>
        </>}
        <div className="cxdock">
          {stale && <div className="cxnote">This chat was about the {chat!.assetName}. New answers use the results of the {name} that is open now.</div>}
          {composer}
          <p className="cxdisc">Screening estimates only. The assistant cannot certify structural integrity.</p>
        </div>
      </section>
    </div>
    {list && <div className="cxscrim" onClick={() => setList(false)} />}
  </div>;
}
