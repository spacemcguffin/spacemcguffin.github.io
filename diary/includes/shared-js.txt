/* Shared diary components and navigation. */
(() => {
    'use strict';
    const root = document.documentElement;
    const themeKey = 'release-theme';
    try {
        const saved = localStorage.getItem(themeKey);
        if (saved === 'light' || saved === 'dark') root.dataset.theme = saved;
    } catch (_) {}

    async function include(id, file, prepare) {
        const host = document.getElementById(id);
        if (!host) return;
        try {
            const response = await fetch('/diary/includes/' + file, { cache: 'no-cache' });
            if (!response.ok) throw new Error('HTTP ' + response.status);
            const template = document.createElement('template');
            template.innerHTML = await response.text();
            prepare(template.content, host);
            host.replaceWith(template.content);
        } catch (error) {
            console.error('Unable to load ' + file, error);
            const fallback = document.createElement('a');
            fallback.href = '/diary';
            fallback.textContent = 'Diary Archive';
            host.append(fallback);
        }
    }

    function prepareHeader(fragment, host) {
        const title = fragment.querySelector('.brand-copy');
        const label = host.dataset.title;
        if (title) title.textContent = label && !/[<>]/.test(label) ? label : document.title;
        const theme = fragment.querySelector('#themeToggle');
        // Only pages with the optional style stylesheet get a palette button.
        const sheet = document.getElementById('diaryStyle');
        if (sheet && root.hasAttribute('data-style') && theme) {
            const palette = document.createElement('button');
            palette.type = 'button';
            palette.id = 'styleToggle';
            palette.className = 'icon-btn';
            palette.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3a9 9 0 1 0 0 18h1.5a2 2 0 0 0 1.5-3.3 2 2 0 0 1 1.5-3.3H18a3 3 0 0 0 3-3C21 6.8 17 3 12 3Z"/><circle cx="7.5" cy="11" r=".8"/><circle cx="10" cy="7" r=".8"/><circle cx="15" cy="7.5" r=".8"/><circle cx="17.5" cy="11" r=".8"/></svg>';
            const updateStyle = () => {
                const classic = root.dataset.style === 'classic';
                const label = classic ? 'Switch to Vice City style' : 'Switch to Classic style';
                palette.title = label;
                palette.setAttribute('aria-label', label);
                palette.setAttribute('aria-pressed', String(classic));
            };
            updateStyle();
            palette.addEventListener('click', () => {
                const next = root.dataset.style === 'classic' ? 'vice' : 'classic';
                sheet.href = next === 'classic' ? 'diary.css' : 'diary-2026.css';
                root.dataset.style = next;
                try { localStorage.setItem('diary-2026-style', next); } catch (_) {}
                updateStyle();
            });
            theme.before(palette);
        }
        const menu = fragment.querySelector('#menuToggle');
        const panel = fragment.querySelector('#mobilePanel');
        if (theme) {
            const update = () => {
                const label = 'Switch to ' + (root.dataset.theme === 'dark' ? 'light' : 'dark') + ' mode';
                theme.title = label;
                theme.setAttribute('aria-label', label);
            };
            update();
            theme.addEventListener('click', () => {
                root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
                try { localStorage.setItem(themeKey, root.dataset.theme); } catch (_) {}
                update();
            });
        }
        if (menu && panel) menu.addEventListener('click', () => {
            const open = panel.classList.toggle('open');
            menu.setAttribute('aria-expanded', String(open));
            menu.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
            menu.textContent = open ? '×' : '☰';
        });
    }

    function prepareFooter(fragment, host) {
        const note = host.querySelector('template');
        const slot = fragment.querySelector('[data-footer-note]');
        if (slot) {
            if (note) slot.replaceWith(note.content.cloneNode(true));
            else slot.remove();
        }
    }

    function init() {
        include('shared-header', 'header.html', prepareHeader);
        include('shared-footer', 'footer.html', prepareFooter);
        document.addEventListener('click', event => {
            if (!event.target.closest?.('.brand[href="#"]')) return;
            event.preventDefault();
            window.scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
        });
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
    else init();
})();
