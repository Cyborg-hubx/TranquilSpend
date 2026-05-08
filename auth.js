import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.0/firebase-app.js";
import { getAuth, GoogleAuthProvider } from "https://www.gstatic.com/firebasejs/10.7.0/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/10.7.0/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyCKzqLq5kL17nNyxHoLdFerXfOHejRFy9Q",
  authDomain: "expense-3608f.firebaseapp.com",
  projectId: "expense-3608f",
  storageBucket: "expense-3608f.firebasestorage.app",
  messagingSenderId: "488653632368",
  appId: "1:488653632368:web:a8639787759b6757a655b5"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
export const provider = new GoogleAuthProvider();

provider.setCustomParameters({
  prompt: 'select_account'
});