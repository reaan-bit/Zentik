
// Language Management and Translations
const translations = {
    en: {
        'login-title': 'Welcome Back',
        'login-subtitle': 'Please enter your details to sign in.',
        'label-email': 'Email Address',
        'label-password': 'Password',
        'btn-login': 'Sign In',
        'footer-no-account': "Don't have an account? <a href='register.html' id='link-register'>Sign up</a>",
        'register-title': 'Create Account',
        'register-subtitle': 'Join us to start chatting with AI.',
        'label-confirm': 'Confirm Password',
        'btn-register': 'Create Account',
        'footer-have-account': "Already have an account? <a href='index.html' id='link-login'>Sign in</a>",
        'text-new-chat': 'New Chat',
        'text-theme': 'Dark Mode',
        'text-lang': 'English',
        'text-clear': 'Clear Conversations',
        'text-logout': 'Log out',
        'welcome-msg': "Hello! I'm Zentik AI, your helpful assistant. How can I help you today?",
        'chat-placeholder': 'Message Zentik AI...',
        'chat-disclaimer': 'Zentik AI can make mistakes. Consider checking important information.'
    },
    ar: {
        'login-title': 'مرحباً بعودتك',
        'login-subtitle': 'يرجى إدخال بياناتك لتسجيل الدخول.',
        'label-email': 'البريد الإلكتروني',
        'label-password': 'كلمة المرور',
        'btn-login': 'تسجيل الدخول',
        'footer-no-account': "ليس لديك حساب؟ <a href='register.html' id='link-register'>سجل الآن</a>",
        'register-title': 'إنشاء حساب',
        'register-subtitle': 'انضم إلينا لبدء الدردشة مع الذكاء الاصطناعي.',
        'label-confirm': 'تأكيد كلمة المرور',
        'btn-register': 'أنشئ حسابك',
        'footer-have-account': "لديك حساب بالفعل؟ <a href='index.html' id='link-login'>سجل دخولك</a>",
        'text-new-chat': 'محادثة جديدة',
        'text-theme': 'الوضع الليلي',
        'text-lang': 'العربية',
        'text-clear': 'مسح المحادثات',
        'text-logout': 'تسجيل الخروج',
        'welcome-msg': "أهلاً بك! أنا Zentik AI، مساعدك الذكي. كيف يمكنني مساعدتك اليوم؟",
        'chat-placeholder': 'اسأل Zentik AI...',
        'chat-disclaimer': 'Zentik AI يمكن أن يرتكب أخطاء. تأكد من المعلومات المهمة.'
    }
};

export const initLang = () => {
    const savedLang = localStorage.getItem('lang') || 'en';
    applyLanguage(savedLang);
};

export const toggleLang = () => {
    const currentLang = localStorage.getItem('lang') || 'en';
    const newLang = currentLang === 'en' ? 'ar' : 'en';
    localStorage.setItem('lang', newLang);
    applyLanguage(newLang);
    return newLang;
};

function applyLanguage(lang) {
    const t = translations[lang];

    // Apply RTL/LTR
    if (lang === 'ar') {
        document.body.classList.add('rtl');
        document.documentElement.setAttribute('dir', 'rtl');
        document.documentElement.setAttribute('lang', 'ar');
    } else {
        document.body.classList.remove('rtl');
        document.documentElement.setAttribute('dir', 'ltr');
        document.documentElement.setAttribute('lang', 'en');
    }

    // Update text content for elements with IDs
    Object.keys(t).forEach(id => {
        const el = document.getElementById(id);
        if (el) {
            // Check if it's an input or textarea (for placeholder)
            if (id === 'chat-placeholder') {
                const textarea = document.getElementById('chat-textarea');
                if (textarea) textarea.placeholder = t[id];
            } else if (id === 'label-email' || id === 'label-password' || id === 'label-confirm') {
                el.innerText = t[id];
            } else if (id.startsWith('text-') || id.startsWith('btn-') || id.includes('title') || id.includes('subtitle') || id.includes('msg')) {
                // Handle buttons with icons
                const icon = el.querySelector('i');
                if (icon) {
                    const textSpan = el.querySelector('span') || el;
                    if (textSpan) {
                        // Keep icon, change text
                        const items = Array.from(el.childNodes);
                        items.forEach(node => {
                            if (node.nodeType === Node.TEXT_NODE) {
                                node.textContent = t[id];
                            } else if (node.tagName === 'SPAN') {
                                node.textContent = t[id];
                            }
                        });
                    }
                } else {
                    el.innerHTML = t[id];
                }
            } else {
                el.innerHTML = t[id];
            }
        }
    });

    // Specific button text spans
    const btnLoginText = document.getElementById('text-login');
    if (btnLoginText) btnLoginText.textContent = t['btn-login'];

    const btnRegisterText = document.getElementById('text-register');
    if (btnRegisterText) btnRegisterText.textContent = t['btn-register'];

    const themeToggleText = document.getElementById('text-theme');
    if (themeToggleText) {
        const currentTheme = document.documentElement.getAttribute('data-theme');
        if (currentTheme === 'dark') {
            themeToggleText.textContent = lang === 'en' ? 'Light Mode' : 'الوضع المضيء';
        } else {
            themeToggleText.textContent = lang === 'en' ? 'Dark Mode' : 'الوضع الليلي';
        }
    }
}
