import { initializeApp } from "firebase/app";
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut } from "firebase/auth";

const firebaseConfig = {
  apiKey: "AIzaSyBVkjYFWOEcMiH7Vt-QBAzvSYX882aKkJc",
  authDomain: "caonabomaguana-82aaf.firebaseapp.com",
  projectId: "caonabomaguana-82aaf",
  storageBucket: "caonabomaguana-82aaf.firebasestorage.app",
  messagingSenderId: "343688862204",
  appId: "1:343688862204:web:419fe905daaf02899eba79",
  measurementId: "G-G0KJ71KRDG"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();

export const signInWithGoogle = () => signInWithPopup(auth, googleProvider);
export const logout = () => signOut(auth);
