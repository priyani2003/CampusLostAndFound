
import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyCMzrVS6wpc5_UjUNucJ369WlW25Bzl4U8",
  authDomain: "campuslostandfound-f6b75.firebaseapp.com",
  projectId: "campuslostandfound-f6b75",
  storageBucket: "campuslostandfound-f6b75.firebasestorage.app",
  messagingSenderId: "8751174360",
  appId: "1:8751174360:web:d824cf1f5614e1724afdad",
};

const app = initializeApp(firebaseConfig);

export const db = getFirestore(app);
