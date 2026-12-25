import { initializeApp, getApps } from "firebase/app";
import {
  createUserWithEmailAndPassword,
  getAuth,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
} from "firebase/auth";
import { collection, getFirestore, limit, onSnapshot, orderBy, query } from "firebase/firestore";

const config = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

export function firebaseReady() {
  return Boolean(config.apiKey && config.projectId);
}

export function getFirebase() {
  if (!firebaseReady()) return null;
  const app = getApps()[0] || initializeApp(config);
  return {
    app,
    auth: getAuth(app),
    db: getFirestore(app),
  };
}

export function watchAuth(callback) {
  const firebase = getFirebase();
  return firebase ? onAuthStateChanged(firebase.auth, callback) : () => {};
}

export async function signIn(email, password) {
  const firebase = getFirebase();
  if (!firebase) throw new Error("Cloud sign-in is not configured yet.");
  return signInWithEmailAndPassword(firebase.auth, email, password);
}

export async function signUp(email, password) {
  const firebase = getFirebase();
  if (!firebase) throw new Error("Cloud sign-in is not configured yet.");
  return createUserWithEmailAndPassword(firebase.auth, email, password);
}

export async function signOutUser() {
  const firebase = getFirebase();
  if (firebase) await signOut(firebase.auth);
}

export function watchLeaderboard(callback, onError = () => {}) {
  const firebase = getFirebase();
  if (!firebase) return () => {};
  const leaderboard = query(collection(firebase.db, "leaderboard"), orderBy("score", "desc"), limit(10));
  return onSnapshot(leaderboard, (snapshot) => {
    callback(snapshot.docs.map((entry) => ({ id: entry.id, ...entry.data() })));
  }, onError);
}
