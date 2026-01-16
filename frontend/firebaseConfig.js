// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

// Your web app's Firebase configuration
const firebaseConfig = {
    apiKey: "AIzaSyAKmK7alSHYZV0__uzR8Hv-v3M2duoklDk",
    authDomain: "kash-c5770.firebaseapp.com",
    projectId: "kash-c5770",
    storageBucket: "kash-c5770.firebasestorage.app",
    messagingSenderId: "561291476391",
    appId: "1:561291476391:web:c59df5625cd13e4d01ca82"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
