
// Theme Management
export const initTheme = () => {
    const savedTheme = localStorage.getItem('theme') || 'dark';
    document.documentElement.setAttribute('data-theme', savedTheme);
    updateThemeUI(savedTheme);
};

export const toggleTheme = () => {
    const currentTheme = document.documentElement.getAttribute('data-theme');
    const newTheme = currentTheme === 'dark' ? 'light' : 'dark';

    document.documentElement.setAttribute('data-theme', newTheme);
    localStorage.setItem('theme', newTheme);
    updateThemeUI(newTheme);
    return newTheme;
};

function updateThemeUI(theme) {
    const themeIcon = document.getElementById('theme-icon');
    const themeText = document.getElementById('text-theme');
    const currentLang = localStorage.getItem('lang') || 'en';

    if (themeIcon) {
        if (theme === 'dark') {
            themeIcon.setAttribute('data-lucide', 'sun');
            if (themeText) themeText.textContent = currentLang === 'en' ? 'Light Mode' : 'الوضع المضيء';
        } else {
            themeIcon.setAttribute('data-lucide', 'moon');
            if (themeText) themeText.textContent = currentLang === 'en' ? 'Dark Mode' : 'الوضع الليلي';
        }
        if (window.lucide) window.lucide.createIcons();
    }
}
