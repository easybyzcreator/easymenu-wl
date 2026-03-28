import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getAuth } from "firebase/auth";

const firebaseConfig = {
  apiKey: "AIzaSyC8tjsnKyQM-qYiINqdlyS2JtARGnKymro",
  authDomain: "app-teste-easy-menu-br.firebaseapp.com",
  projectId: "app-teste-easy-menu-br",
  storageBucket: "app-teste-easy-menu-br.firebasestorage.app",
  messagingSenderId: "596589480153",
  appId: "1:596589480153:web:6b4a9ab73805ce4380d6c8",
  measurementId: "G-FW8Y7Y8K5L"
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
export const auth = getAuth(app);
