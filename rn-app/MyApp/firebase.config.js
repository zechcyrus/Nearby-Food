// Firebase configuration
// Replace these values with your Firebase project configuration
import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: "AIzaSyBMDUWDw2lRlNFPtQJaLUWikbhJ60ZmArQ",
  authDomain: "local-bite-15b89.firebaseapp.com",
  projectId: "local-bite-15b89",
  storageBucket: "local-bite-15b89.appspot.com",
  messagingSenderId: "623610291491",
  appId: "1:623610291491:android:d713d83d2a739518945896"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);

