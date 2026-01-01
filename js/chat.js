
import { auth, db, storage } from './firebase-config.js';
import { onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/11.0.2/firebase-auth.js";
import { doc, getDoc, updateDoc, collection, addDoc, query, where, orderBy, onSnapshot, serverTimestamp, getDocs } from "https://www.gstatic.com/firebasejs/11.0.2/firebase-firestore.js";
import { ref, uploadBytes, getDownloadURL } from "https://www.gstatic.com/firebasejs/11.0.2/firebase-storage.js";
import { initTheme, toggleTheme } from './theme.js';
import { initLang, toggleLang } from './lang.js';
import { showToast } from './auth.js';

let currentUser = null;
let currentChatId = null;
let chatHistoryUnsubscribe = null;

const getEl = (id) => document.getElementById(id);

// Initialization
document.addEventListener('DOMContentLoaded', () => {
    initTheme();
    initLang();
    setupEventListeners();

    onAuthStateChanged(auth, async (user) => {
        if (!user) {
            window.location.href = 'index.html';
        } else {
            currentUser = user;
            if (getEl('user-email')) getEl('user-email').textContent = user.email;
            await syncUser(user.uid);
            subscribeHistory(user.uid);
        }
    });
});

async function syncUser(uid) {
    const d = await getDoc(doc(db, "users", uid));
    if (d.exists() && d.data().profileImage) {
        if (getEl('user-avatar')) getEl('user-avatar').src = d.data().profileImage;
    }
}

function subscribeHistory(uid) {
    const q = query(collection(db, "chats"), where("userId", "==", uid), orderBy("updatedAt", "desc"));
    chatHistoryUnsubscribe = onSnapshot(q, (snap) => {
        const hist = getEl('chat-history');
        if (!hist) return;
        hist.innerHTML = '';
        snap.forEach(doc => {
            const c = doc.data();
            const div = document.createElement('div');
            div.className = `chat-history-item ${doc.id === currentChatId ? 'active' : ''}`;
            div.innerHTML = `<i data-lucide="message-square" style="width:16px;"></i><span class="chat-title">${c.title || 'New Chat'}</span>`;
            div.onclick = () => loadFullChat(doc.id);
            hist.appendChild(div);
        });
        if (window.lucide) window.lucide.createIcons();
    });
}

async function loadFullChat(id) {
    currentChatId = id;
    const container = getEl('messages-container');
    container.innerHTML = '';
    document.querySelectorAll('.chat-history-item').forEach(el => el.classList.remove('active'));

    const q = query(collection(db, "chats", id, "messages"), orderBy("timestamp", "asc"));
    const snap = await getDocs(q);

    if (snap.empty) {
        welcome();
    } else {
        snap.forEach(d => addMsg(d.data().role, d.data().content));
    }
}

function welcome() {
    const l = localStorage.getItem('lang') || 'en';
    addMsg('ai', l === 'en' ? "How can I help you today?" : "كيف يمكنني مساعدتك اليوم؟");
}

const DEBUG_MODE = true;

function debugLog(...args) {
    if (DEBUG_MODE) console.log('[Zentic Debug]:', ...args);
}

async function sendMessage() {
    debugLog("sendMessage called");

    const input = getEl('chat-textarea');
    if (!input) {
        debugLog("Error: Chat textarea not found!");
        return;
    }

    const text = input.value.trim();
    if (!text) {
        debugLog("Empty message, ignoring.");
        return;
    }

    // Check Auth
    if (!currentUser) {
        debugLog("Error: No current user logged in.");
        showToast("Session expired or not logged in. Redirecting...", "error");
        setTimeout(() => window.location.href = 'index.html', 1500);
        return;
    }

    // Clear input immediately to show responsiveness
    input.value = '';
    input.style.height = 'auto';

    // Show User Message UI
    try {
        debugLog("Adding user message to UI...");
        addMsg('user', text);
    } catch (uiError) {
        console.error("UI Error in addMsg:", uiError);
        showToast("Error displaying message: " + uiError.message, "error");
        return; // Stop if we can't even show the message
    }

    // Check Puter Library - If missing, we will fallback to Gemini
    let usePuter = false;
    if (window.puter) {
        usePuter = true;
    } else {
        debugLog("Puter library missing. Switching to Gemini Fallback.");
    }

    // Firebase: Create Chat ID if needed
    if (!currentChatId) {
        try {
            debugLog("Creating new chat document...");
            const nc = await addDoc(collection(db, "chats"), {
                userId: currentUser.uid,
                title: text.substring(0, 30),
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp()
            });
            currentChatId = nc.id;
            debugLog("New chat ID created:", currentChatId);
        } catch (dbError) {
            console.error("Firebase Create Error:", dbError);
            showToast("Failed to start chat history.", "error");
            // We continue anyway to at least show AI response
        }
    }

    // Firebase: Save User Message
    try {
        debugLog("Saving user message to Firestore...");
        await addDoc(collection(db, "chats", currentChatId, "messages"), {
            role: 'user', content: text, timestamp: serverTimestamp()
        });
        await updateDoc(doc(db, "chats", currentChatId), { updatedAt: serverTimestamp() });
    } catch (dbError) {
        console.error("Firebase Save Error:", dbError);
        // Continue execution, don't block user experience
    }

    const tid = typing();
    const msgsContainer = getEl('messages-container');

    // AI Request
    try {
        let resultText = "";

        if (usePuter) {
            debugLog("Sending request to Puter.ai...");

            // 20s Timeout
            const timeoutPromise = new Promise((_, reject) =>
                setTimeout(() => reject(new Error("AI Request timed out (20s)")), 20000)
            );

            // Puter.ai.chat returns a Promise
            const responsePromise = window.puter.ai.chat(text);

            const response = await Promise.race([responsePromise, timeoutPromise]);

            debugLog("Puter response received:", response);

            if (typeof response === 'string') {
                resultText = response;
            } else if (response && typeof response === 'object') {
                resultText = response.message?.content || response.text || JSON.stringify(response);
            }
        } else {
            // GEMINI FALLBACK (Raw Fetch)
            debugLog("Using Gemini API Fallback...");
            const API_KEY = "AIzaSyDxDlx5lU5cAglRo5L_Y4niutdpJrAKUH0";
            const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${API_KEY}`;

            const response = await fetch(url, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    contents: [{ parts: [{ text: text }] }]
                })
            });

            if (!response.ok) throw new Error(`Gemini API Error: ${response.status}`);

            const data = await response.json();
            resultText = data.candidates?.[0]?.content?.parts?.[0]?.text || "No response text found.";
        }

        stopTyping(tid);

        const aiDiv = document.createElement('div');
        aiDiv.className = 'message ai';
        aiDiv.innerHTML = `<div class="message-avatar" style="background: var(--accent-color);"><i data-lucide="sparkles" style="width:16px;color:white;"></i></div><div class="message-content"></div>`;
        msgsContainer.appendChild(aiDiv);
        const contentDiv = aiDiv.querySelector('.message-content');
        if (window.lucide) window.lucide.createIcons();

        if (!resultText) resultText = "I received your message, but I couldn't generate a response.";

        contentDiv.innerHTML = marked.parse(resultText);
        msgsContainer.scrollTop = msgsContainer.scrollHeight;

        if (resultText.trim()) {
            // Save AI response
            try {
                await addDoc(collection(db, "chats", currentChatId, "messages"), {
                    role: 'ai', content: resultText, timestamp: serverTimestamp()
                });
            } catch (e) { console.error("Failed to save AI response:", e); }
        }
    } catch (error) {
        console.error("Critical AI Error:", error);
        stopTyping(tid);
        addMsg('ai', `_Error: ${error.message}_`);
        showToast("AI Error: " + error.message, "error");
    }
}

function addMsg(role, content) {
    const container = getEl('messages-container');
    if (!container) return;
    const div = document.createElement('div');
    div.className = `message ${role}`;
    let avatarHtml = role === 'user' ? `<img src="${getEl('user-avatar').src}" style="width:100%;height:100%;border-radius:4px;">` : `<i data-lucide="sparkles" style="width:16px;color:white;"></i>`;
    const fmt = role === 'ai' ? marked.parse(content) : content.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\n/g, '<br>');
    div.innerHTML = `<div class="message-avatar" style="${role === 'ai' ? 'background: var(--accent-color);' : ''}">${avatarHtml}</div><div class="message-content">${fmt}</div>`;
    container.appendChild(div);
    if (window.lucide) window.lucide.createIcons();
    container.scrollTop = container.scrollHeight;
}

function typing() {
    const id = 't-' + Date.now();
    const div = document.createElement('div');
    div.className = 'message ai';
    div.id = id;
    div.innerHTML = `<div class="message-avatar" style="background: var(--accent-color);"><i data-lucide="sparkles" style="width:16px;color:white;"></i></div><div class="message-content"><div class="typing-indicator"><div class="dot"></div><div class="dot"></div><div class="dot"></div></div></div>`;
    getEl('messages-container').appendChild(div);
    getEl('messages-container').scrollTop = getEl('messages-container').scrollHeight;
    return id;
}

function stopTyping(id) { const el = document.getElementById(id); if (el) el.remove(); }

function setupEventListeners() {
    getEl('send-btn').onclick = (e) => { e.preventDefault(); sendMessage(); };
    getEl('chat-textarea').onkeydown = (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(); } };
    getEl('profile-trigger').onclick = (e) => { e.stopPropagation(); getEl('profile-popup').classList.toggle('active'); };
    document.addEventListener('click', () => getEl('profile-popup').classList.remove('active'));
    getEl('theme-toggle').onclick = () => { const t = toggleTheme(); if (currentUser) updateDoc(doc(db, "users", currentUser.uid), { themeMode: t }); };
    getEl('lang-toggle').onclick = () => { const l = toggleLang(); if (currentUser) updateDoc(doc(db, "users", currentUser.uid), { preferredLanguage: l }); };
    getEl('logout-btn').onclick = () => signOut(auth);
    getEl('new-chat-btn').onclick = () => { currentChatId = null; getEl('messages-container').innerHTML = ''; welcome(); };
    getEl('user-avatar').onclick = () => getEl('avatar-input').click();
    getEl('avatar-input').onchange = async (e) => {
        const f = e.target.files[0]; if (!f) return;
        const r = ref(storage, `profiles/${currentUser.uid}`);
        await uploadBytes(r, f);
        const url = await getDownloadURL(r);
        await updateDoc(doc(db, "users", currentUser.uid), { profileImage: url });
        getEl('user-avatar').src = url;
    };
}

window.sendMessage = sendMessage;
marked.setOptions({ highlight: (c, l) => hljs.highlightAuto(c).value });
const rd = new marked.Renderer();
rd.code = (c, l) => `<pre><div class="code-header"><span>${l || ''}</span><button class="copy-code-btn" onclick="copyCode(this)">Copy</button></div><code>${hljs.highlightAuto(c).value}</code></pre>`;
marked.use({ renderer: rd });
window.copyCode = (btn) => {
    const code = btn.closest('pre').querySelector('code').innerText;
    navigator.clipboard.writeText(code).then(() => { btn.textContent = 'Copied!'; setTimeout(() => btn.textContent = 'Copy', 2000); });
};
