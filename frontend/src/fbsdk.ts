import { initializeApp } from 'firebase/app';
import { GoogleAuthProvider, createUserWithEmailAndPassword, getAuth, onAuthStateChanged, sendPasswordResetEmail, signInWithEmailAndPassword, signInWithPopup, signOut, type User } from 'firebase/auth';
import { addDoc, collection, deleteDoc, doc, getDocs, getFirestore, orderBy, query, setDoc, updateDoc, writeBatch } from 'firebase/firestore';

let auth: ReturnType<typeof getAuth>; let db: ReturnType<typeof getFirestore>;
export const init = (cfg: Record<string, string>) => { const app = initializeApp(cfg); auth = getAuth(app); db = getFirestore(app); };
export const watch = (cb: (u: User | null) => void) => onAuthStateChanged(auth, cb);
export const google = async () => { await signInWithPopup(auth, new GoogleAuthProvider()); };
export const signIn = async (e: string, p: string) => { await signInWithEmailAndPassword(auth, e, p); };
export const signUp = async (e: string, p: string) => { await createUserWithEmailAndPassword(auth, e, p); };
export const reset = (e: string) => sendPasswordResetEmail(auth, e);
export const signOutNow = () => signOut(auth);

const col = (uid: string, n: string) => collection(db, 'users', uid, n);
export const listProjects = async (uid: string) => (await getDocs(query(col(uid, 'projects'), orderBy('at', 'desc')))).docs.map((d) => ({ id: d.id, ...(d.data() as any) }));
export const putProject = async (uid: string, p: any) => { await addDoc(col(uid, 'projects'), p); };
export const delProject = (uid: string, id: string) => deleteDoc(doc(db, 'users', uid, 'projects', id));
export const listModels = async (uid: string) => (await getDocs(query(col(uid, 'models'), orderBy('at', 'desc')))).docs.map((d) => ({ id: d.id, parts: {}, ...(d.data() as any) }));
export const putModel = async (uid: string, meta: any, chunks: string[]) => {
  const ref = doc(col(uid, 'models')); await setDoc(ref, { ...meta, parts: {}, n: chunks.length });
  const b = writeBatch(db); chunks.forEach((c, i) => b.set(doc(db, 'users', uid, 'models', ref.id, 'chunks', String(i).padStart(4, '0')), { i, data: c })); await b.commit();
};
export const getChunks = async (uid: string, id: string) => (await getDocs(query(collection(db, 'users', uid, 'models', id, 'chunks'), orderBy('i')))).docs.map((d) => d.data().data as string);
export const delModel = async (uid: string, id: string) => { const cs = await getDocs(collection(db, 'users', uid, 'models', id, 'chunks')); await Promise.all(cs.docs.map((d) => deleteDoc(d.ref))); await deleteDoc(doc(db, 'users', uid, 'models', id)); };
export const setParts = (uid: string, id: string, parts: Record<string, string>) => updateDoc(doc(db, 'users', uid, 'models', id), { parts });
