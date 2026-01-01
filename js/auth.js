
import { auth, db } from './firebase-config.js';
import {
    createUserWithEmailAndPassword,
    signInWithEmailAndPassword,
    onAuthStateChanged,
    signOut
} from "https://www.gstatic.com/firebasejs/11.0.2/firebase-auth.js";
import { doc, setDoc, getDoc } from "https://www.gstatic.com/firebasejs/11.0.2/firebase-firestore.js";
import { initLang } from './lang.js';

// Toast Notification Utility
export const showToast = (message, type = 'error') => {
    const toast = document.getElementById('toast');
    if (!toast) return;
    toast.textContent = message;
    toast.className = `toast ${type}`;
    toast.style.display = 'block';
    setTimeout(() => {
        toast.style.display = 'none';
    }, 3000);
};

// Initialize Language on Auth Pages
document.addEventListener('DOMContentLoaded', () => {
    initLang();
});

// Authentication Logic
const loginForm = document.getElementById('login-form');
const registerForm = document.getElementById('register-form');

if (loginForm) {
    loginForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const email = document.getElementById('email').value;
        const password = document.getElementById('password').value;

        try {
            await signInWithEmailAndPassword(auth, email, password);
            window.location.href = 'chat.html';
        } catch (error) {
            showToast(error.message);
        }
    });
}

if (registerForm) {
    registerForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const email = document.getElementById('email').value;
        const password = document.getElementById('password').value;
        const confirmPassword = document.getElementById('confirm-password').value;

        if (password !== confirmPassword) {
            showToast("Passwords do not match");
            return;
        }

        try {
            const userCredential = await createUserWithEmailAndPassword(auth, email, password);
            const user = userCredential.user;

            // Create user document in Firestore
            await setDoc(doc(db, "users", user.uid), {
                uid: user.uid,
                email: user.email,
                profileImage: `https://ui-avatars.com/api/?name=${user.email.split('@')[0]}&background=10a37f&color=fff`,
                preferredLanguage: 'en',
                themeMode: 'dark',
                createdAt: new Date().toISOString()
            });

            showToast("Registration successful!", "success");
            setTimeout(() => { window.location.href = 'chat.html'; }, 1000);
        } catch (error) {
            showToast(error.message);
        }
    });
}

// Redirect if already logged in (on auth pages)
onAuthStateChanged(auth, (user) => {
    const isAuthPage = window.location.pathname.includes('index.html') || window.location.pathname.includes('register.html') || window.location.pathname === '/';
    if (user && isAuthPage) {
        window.location.href = 'chat.html';
    }
    // Protected route check for chat page is in chat.js
});
