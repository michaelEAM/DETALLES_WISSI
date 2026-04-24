import { initializeApp } from 'firebase/app';
import { getDatabase } from 'firebase/database';

const firebaseConfig = {
  apiKey: process.env.REACT_APP_FIREBASE_API_KEY,
  authDomain: "wissi-9a1ae.firebaseapp.com",
  databaseURL: process.env.REACT_APP_FIREBASE_URL || "https://wissi-9a1ae-default-rtdb.firebaseio.com/",
  projectId: "wissi-9a1ae",
  storageBucket: "wissi-9a1ae.appspot.com",
  messagingSenderId: "XXXXXXX", // opcional
  appId: "XXXXXXX" // opcional
};

const app = initializeApp(firebaseConfig);
const database = getDatabase(app);

export { database };