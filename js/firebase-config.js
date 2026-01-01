
// Firebase configuration and initialization
import { initializeApp } from "https://www.gstatic.com/firebasejs/11.0.2/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/11.0.2/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/11.0.2/firebase-firestore.js";
import { getStorage } from "https://www.gstatic.com/firebasejs/11.0.2/firebase-storage.js";

const firebaseConfig = {
  apiKey: "AIzaSyCARVi5kAGZcd6vGR8Qp0nHHmbbfLtZP38",
  authDomain: "zentech-a79ee.firebaseapp.com",
  projectId: "zentech-a79ee",
  storageBucket: "zentech-a79ee.firebasestorage.app",
  messagingSenderId: "554155623636",
  appId: "1:554155623636:web:eec2eb45eaa90458f36741",
  measurementId: "G-JCCJ96NLH4"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const storage = getStorage(app);

export { auth, db, storage };
