// Restore the saved theme before loading the shared navigation.
const diaryRoot = document.documentElement;
try {
    const saved = localStorage.getItem('release-theme');
    if (saved === 'light' || saved === 'dark') diaryRoot.dataset.theme = saved;
} catch (error) { /* Storage may be unavailable. */ }

async function loadDiaryComponent(id, filename, prepare) {
    const placeholder = document.getElementById(id);
    if (!placeholder) return;
    try {
        const response = await fetch('/diary/includes/' + filename, { cache: 'no-cache' });
        if (!response.ok) throw new Error('HTTP ' + response.status);
        const template = document.createElement('template');
        template.innerHTML = await response.text();
        prepare(template.content, placeholder);
        // Replace the placeholder itself to preserve sticky header layout.
        placeholder.replaceWith(template.content);
    } catch (error) {
        console.error('Could not load ' + filename, error);
        const fallback = document.createElement('a');
        fallback.href = '/diary';
        fallback.textContent = 'Diary Archive';
        placeholder.append(fallback);
    }
}

loadDiaryComponent('shared-header', 'header.html', (fragment, placeholder) => {
    fragment.querySelector('.brand-copy').textContent = placeholder.dataset.title || document.title;
    const theme = fragment.querySelector('#themeToggle');
    const menu = fragment.querySelector('#menuToggle');
    const panel = fragment.querySelector('#mobilePanel');
    function updateThemeIcon() {
        const next = diaryRoot.dataset.theme === 'dark' ? 'light' : 'dark';
        theme.setAttribute('aria-label', `Switch to ${next} mode`);
        theme.title = `Switch to ${next} mode`;
    }
    updateThemeIcon();
    theme.addEventListener('click', () => {
        diaryRoot.dataset.theme = diaryRoot.dataset.theme === 'dark' ? 'light' : 'dark';
        try { localStorage.setItem('release-theme', diaryRoot.dataset.theme); } catch (error) {}
        updateThemeIcon();
    });
    menu.addEventListener('click', () => {
        const open = panel.classList.toggle('open');
        menu.setAttribute('aria-expanded', String(open));
        menu.textContent = open ? '×' : '☰';
    });
});

loadDiaryComponent('shared-footer', 'footer.html', (fragment, placeholder) => {
    const note = placeholder.querySelector('template');
    const slot = fragment.querySelector('[data-footer-note]');
    if (note) slot.replaceWith(note.content.cloneNode(true));
    else slot.remove();
});

// Both shared brand links scroll to the top.
document.addEventListener('click', event => {
    if (!event.target.closest('.brand[href="#"]')) return;
    event.preventDefault();
    window.scrollTo({ top: 0, behavior: 'smooth' });
});
