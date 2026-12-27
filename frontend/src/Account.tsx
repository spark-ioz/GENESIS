import { useState } from 'react';
import { LogIn, LogOut, User, X } from 'lucide-react';
import { useCloud } from './cloud';

function Avatar({ photo, label, size }: { photo: string | null; label: string; size: number }) {
  const [bad, setBad] = useState(false);
  const init = (label || '?').trim().charAt(0).toUpperCase();
  return photo && !bad
    ? <img className="av" style={{ width: size, height: size }} src={photo} alt="" referrerPolicy="no-referrer" onError={() => setBad(true)} />
    : <span className="av init" style={{ width: size, height: size, fontSize: size * 0.44 }}>{init}</span>;
}

export function AccountButton({ rail }: { rail: boolean }) {
  const c = useCloud();
  if (!c.ready || !c.configured) return null;
  if (!c.user) return <button className={`acctcard ${rail ? 'rail' : ''}`} onClick={() => c.setLoginOpen(true)} title="Sign in"><span className="av init"><LogIn size={rail ? 17 : 16} /></span>{!rail && <span className="at"><b>Sign in</b><small>Save projects and models</small></span>}</button>;
  const name = c.user.name || c.user.email || 'Account';
  return <button className={`acctcard ${rail ? 'rail' : ''}`} onClick={() => { location.hash = '#/projects'; }} title={name}>
    <Avatar photo={c.user.photo} label={name} size={rail ? 38 : 34} />
    {!rail && <span className="at"><b>{name}</b><small>{c.user.email}</small></span>}
  </button>;
}

export function LoginModal() {
  const c = useCloud(); const [mode, setMode] = useState<'in' | 'up'>('in'); const [email, setEmail] = useState(''); const [pw, setPw] = useState(''); const [msg, setMsg] = useState(''); const [busy, setBusy] = useState(false);
  if (!c.loginOpen) return null;
  const nice = (e: any) => { const m = String(e?.code || e?.message || e); return m.includes('invalid-credential') || m.includes('wrong-password') || m.includes('user-not-found') ? 'Wrong email or password.' : m.includes('email-already') ? 'That email already has an account. Sign in instead.' : m.includes('weak-password') ? 'Use a password of at least 6 characters.' : m.includes('popup-closed') ? 'Sign-in window was closed.' : m.includes('unauthorized-domain') ? 'This website address is not allowed yet in Firebase (see the setup guide).' : m.includes('invalid-email') ? 'That email does not look right.' : 'Something went wrong. Try again.'; };
  const go = async (f: () => Promise<void>) => { setBusy(true); setMsg(''); try { await f(); } catch (e) { setMsg(nice(e)); } setBusy(false); };
  return <div className="modal-bg" onClick={() => c.setLoginOpen(false)}>
    <div className="modal glass" onClick={(e) => e.stopPropagation()}>
      <button className="iconbtn" style={{ position: 'absolute', right: 12, top: 12 }} onClick={() => c.setLoginOpen(false)} aria-label="Close"><X size={16} /></button>
      <h2 style={{ margin: 0 }}>{mode === 'in' ? 'Welcome back' : 'Create your account'}</h2>
      <p className="muted small" style={{ margin: '4px 0 16px' }}>Sign in to save projects and keep your own 3D models. You can still explore without an account.</p>
      <button className="btn" style={{ width: '100%' }} disabled={busy} onClick={() => go(c.signInGoogle)}>Continue with Google</button>
      <div className="muted small" style={{ textAlign: 'center', margin: '12px 0' }}>or use email</div>
      <div className="fld"><label>Email</label><input className="sel" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} /></div>
      <div className="fld"><label>Password</label><input className="sel" type="password" autoComplete={mode === 'in' ? 'current-password' : 'new-password'} value={pw} onChange={(e) => setPw(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') go(() => (mode === 'in' ? c.signInEmail(email, pw) : c.signUpEmail(email, pw))); }} /></div>
      {msg && <div className="chk warn" style={{ marginBottom: 10 }}>{msg}</div>}
      <button className="btn pri" style={{ width: '100%' }} disabled={busy || !email || !pw} onClick={() => go(() => (mode === 'in' ? c.signInEmail(email, pw) : c.signUpEmail(email, pw)))}>{mode === 'in' ? 'Sign in' : 'Create account'}</button>
      <div className="row sb small" style={{ marginTop: 12 }}>
        <button className="link" onClick={() => { setMode(mode === 'in' ? 'up' : 'in'); setMsg(''); }}>{mode === 'in' ? 'New here? Create an account' : 'Have an account? Sign in'}</button>
        {mode === 'in' && <button className="link" onClick={() => email ? go(async () => { await c.resetPassword(email); setMsg('Reset link sent. Check your inbox.'); }) : setMsg('Type your email first.')}>Forgot password</button>}
      </div>
    </div>
  </div>;
}
export const LogoutBtn = () => { const c = useCloud(); return <button className="btn sm" onClick={c.logout}><LogOut />Sign out</button>; };
