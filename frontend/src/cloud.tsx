import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

type FB = typeof import('./fbsdk');
export interface Project { id: string; name: string; asset: string; params: Record<string, any>; risk: number | null; at: number }
export interface UserModel { id: string; name: string; size: number; parts: Record<string, string>; at: number }
interface Cloud {
  configured: boolean; ready: boolean; user: { uid: string; email: string | null; name: string | null; photo: string | null } | null;
  signInGoogle(): Promise<void>; signInEmail(e: string, p: string): Promise<void>; signUpEmail(e: string, p: string): Promise<void>; resetPassword(e: string): Promise<void>; logout(): Promise<void>;
  projects: Project[]; saveProject(name: string, asset: string, params: Record<string, any>, risk: number | null): Promise<void>; deleteProject(id: string): Promise<void>;
  userModels: UserModel[]; uploadModel(f: File): Promise<void>; deleteModel(id: string): Promise<void>; modelUrl(id: string): Promise<string>; saveParts(id: string, parts: Record<string, string>): Promise<void>;
  loginOpen: boolean; setLoginOpen(v: boolean): void;
}
const Ctx = createContext<Cloud>(null as any);
export const useCloud = () => useContext(Ctx);
const CHUNK = 700_000, MAX_BYTES = 5 * 1024 * 1024;

const blobUrls = new Map<string, string>();   // one live blob URL per saved model; the old one is freed when it is asked for again
export function CloudProvider({ children }: { children: ReactNode }) {
  const [fb, setFb] = useState<FB | null>(null); const [ready, setReady] = useState(false); const [user, setUser] = useState<Cloud['user']>(null);
  const [projects, setProjects] = useState<Project[]>([]); const [userModels, setUserModels] = useState<UserModel[]>([]); const [loginOpen, setLoginOpen] = useState(false);

  useEffect(() => {
    let off = () => {};
    fetch('/api/v1/config').then((r) => r.json()).then(async (c) => {
      if (!c.firebase) { setReady(true); return; }
      const m = await import('./fbsdk'); m.init(c.firebase); setFb(m);
      off = m.watch((u) => { setUser(u ? { uid: u.uid, email: u.email, name: u.displayName, photo: u.photoURL } : null); setReady(true); });
    }).catch(() => setReady(true));
    return () => off();
  }, []);

  const loadAll = useCallback(async () => {
    if (!fb || !user) { setProjects([]); setUserModels([]); return; }
    try { setProjects(await fb.listProjects(user.uid)); setUserModels(await fb.listModels(user.uid)); } catch { /* offline or rules not set */ }
  }, [fb, user]);
  useEffect(() => { loadAll(); }, [loadAll]);

  const need = () => { if (!fb) throw new Error('Accounts are not set up on this server.'); return fb; };
  const val = useMemo<Cloud>(() => ({
    configured: !!fb, ready, user, loginOpen, setLoginOpen, projects, userModels,
    signInGoogle: async () => { await need().google(); setLoginOpen(false); },
    signInEmail: async (e, p) => { await need().signIn(e, p); setLoginOpen(false); },
    signUpEmail: async (e, p) => { await need().signUp(e, p); setLoginOpen(false); },
    resetPassword: (e) => need().reset(e), logout: () => need().signOutNow(),
    saveProject: async (name, asset, params, risk) => { await need().putProject(user!.uid, { name, asset, params, risk, at: Date.now() }); await loadAll(); },
    deleteProject: async (id) => { await need().delProject(user!.uid, id); await loadAll(); },
    uploadModel: async (f) => {
      if (f.size > MAX_BYTES) throw new Error('This file is over 5 MB. The free cloud storage keeps models up to 5 MB.');
      const buf = new Uint8Array(await f.arrayBuffer()); let bin = ''; for (let i = 0; i < buf.length; i += 0x8000) bin += String.fromCharCode(...buf.subarray(i, i + 0x8000));
      const b64 = btoa(bin); const chunks: string[] = []; for (let i = 0; i < b64.length; i += CHUNK) chunks.push(b64.slice(i, i + CHUNK));
      await need().putModel(user!.uid, { name: f.name.replace(/\.(glb|gltf)$/i, ''), size: f.size, at: Date.now() }, chunks); await loadAll();
    },
    deleteModel: async (id) => { await need().delModel(user!.uid, id); await loadAll(); },
    modelUrl: async (id) => { const chunks = await need().getChunks(user!.uid, id); const bin = atob(chunks.join('')); const a = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i); const old = blobUrls.get(id); if (old) URL.revokeObjectURL(old); const url = URL.createObjectURL(new Blob([a], { type: 'model/gltf-binary' })); blobUrls.set(id, url); return url; },
    saveParts: async (id, parts) => { await need().setParts(user!.uid, id, parts); setUserModels((l) => l.map((m) => (m.id === id ? { ...m, parts } : m))); },
  }), [fb, ready, user, projects, userModels, loginOpen, loadAll]); // eslint-disable-line react-hooks/exhaustive-deps
  return <Ctx.Provider value={val}>{children}</Ctx.Provider>;
}
