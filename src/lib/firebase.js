import { initializeApp, getApps, getApp } from 'firebase/app';
import { 
  getAuth, 
  setPersistence, 
  browserLocalPersistence 
} from 'firebase/auth';
import { getFirestore, enableIndexedDbPersistence } from 'firebase/firestore';
import { getDatabase } from 'firebase/database';

// Primary Firebase Project Configuration for TechSpark
export const firebaseConfig = {
  apiKey: "AIzaSyAVk1biFDBxuID8B6rSV6tfB6DHOEzrkHU",
  authDomain: "techspark-43190.firebaseapp.com",
  databaseURL: "https://techspark-43190-default-rtdb.firebaseio.com",
  projectId: "techspark-43190",
  storageBucket: "techspark-43190.firebasestorage.app",
  messagingSenderId: "785853640691",
  appId: "1:785853640691:web:365bee49025e9a4c3a2c86",
  measurementId: "G-53KFR34M11"
};

// Singleton App Initialization
export const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);

// Initialize Auth with Browser Local Persistence
export const auth = getAuth(app);
if (typeof window !== 'undefined') {
  setPersistence(auth, browserLocalPersistence).catch((err) => {
    console.warn('Firebase auth persistence warning:', err);
  });
}

// Initialize Firestore
export const db = getFirestore(app);

// Enable offline persistence in browser environments if supported
if (typeof window !== 'undefined') {
  try {
    enableIndexedDbPersistence(db).catch((err) => {
      if (err.code === 'failed-precondition') {
        console.info('Multiple tabs open, persistence enabled in primary tab only.');
      } else if (err.code === 'unimplemented') {
        console.info('The current browser does not support all features for persistence.');
      }
    });
  } catch (e) {
    // Ignore in non-browser or already enabled environments
  }
}

// Initialize Realtime Database
export const rtdb = getDatabase(app);

export default { app, auth, db, rtdb, firebaseConfig };
