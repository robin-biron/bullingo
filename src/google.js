// Connexion Google (assemblé par esbuild, seulement si une base Firebase est configurée)
import { initializeApp } from 'firebase/app';
import {
  initializeAuth,
  inMemoryPersistence,
  browserPopupRedirectResolver,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
const app = initializeApp({ apiKey: window.CFG.cleApi, authDomain: new URL(window.CFG.site).host, projectId: window.CFG.projet });
const auth = initializeAuth(app, { persistence: inMemoryPersistence, popupRedirectResolver: browserPopupRedirectResolver });
auth.languageCode = 'fr';
window.GOOGLE = async (hint) => {
  const p = new GoogleAuthProvider();
  p.setCustomParameters(hint ? { login_hint: hint } : { prompt: 'select_account' });
  const { user: u } = await signInWithPopup(auth, p),
    r = { localId: u.uid, email: u.email, jeton: await u.getIdToken() };
  signOut(auth).catch(() => {});
  return r;
};
