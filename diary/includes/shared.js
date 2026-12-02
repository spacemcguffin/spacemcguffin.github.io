/* Shared diary components and navigation. */
(() => {
    'use strict';
    const root = document.documentElement;
    const themeKey = 'release-theme';
    const golden = root.dataset.style === 'golden' || document.getElementById('diaryStyle')?.getAttribute('href') === 'diary-2008.css' || document.title === '2008 Diary';
    const customStyle = golden ? 'golden' : 'vice';
    const customSheet = golden ? 'diary-2008.css' : 'diary-2026.css';
    const styleKey = golden ? 'diary2008-style' : 'diary-2026-style';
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
            // Keep the animation CSS independent of the two switching stylesheets.
            const animationCSS = document.createElement('style');
            animationCSS.textContent = `
                #styleToggle { position: relative; }
                #styleToggle svg { width: 22px; height: 22px; overflow: visible; }
                #styleToggle .palette-layer {
                    stroke: none;
                    transform-origin: 12px 12px;
                    transition: opacity .36s ease, transform .52s cubic-bezier(.22,1,.36,1);
                }
                #styleToggle .palette-vice { opacity: 1; transform: rotate(0) scale(1); }
                #styleToggle .palette-classic { opacity: 0; transform: rotate(-55deg) scale(.55); }
                html[data-style="classic"] #styleToggle .palette-vice { opacity: 0; transform: rotate(55deg) scale(.55); }
                html[data-style="classic"] #styleToggle .palette-classic { opacity: 1; transform: rotate(0) scale(1); }
                #styleToggle .palette-vice path { fill: url(#paletteViceGradient); }
                #styleToggle .palette-classic path { fill: url(#paletteClassicGradient); }
                #styleToggle .palette-layer circle { fill: var(--surface); stroke: none; }
                #styleToggle:active { transform: scale(.94); }
                @media (prefers-reduced-motion: reduce) {
                    #styleToggle, #styleToggle .palette-layer { transition: none; }
                }
            `;
            document.head.append(animationCSS);
            const paletteShape = '<path d="M12 2a10 10 0 1 0 0 20h1.5a2.3 2.3 0 0 0 1.7-3.8 2 2 0 0 1 1.5-3.3H19a3 3 0 0 0 3-3C22 6.5 17.5 2 12 2Z"/><circle cx="6.8" cy="11" r="1.3"/><circle cx="10" cy="6.5" r="1.3"/><circle cx="15" cy="7" r="1.3"/><circle cx="18.5" cy="10.5" r="1.3"/>';
            palette.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">
                <defs>
                    <linearGradient id="paletteViceGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" stop-color="${golden ? '#efdbac' : '#f4ad8b'}"/>
                        <stop offset="48%" stop-color="${golden ? '#d9ac70' : '#f49aa9'}"/>
                        <stop offset="100%" stop-color="${golden ? '#94612b' : '#a04c79'}"/>
                    </linearGradient>
                    <linearGradient id="paletteClassicGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" stop-color="#9bbcff"/>
                        <stop offset="50%" stop-color="#4771a2"/>
                        <stop offset="100%" stop-color="#1e4470"/>
                    </linearGradient>
                </defs>
                <g class="palette-layer palette-vice">${paletteShape}</g>
                <g class="palette-layer palette-classic">${paletteShape}</g>
            </svg>`;
            const updateStyle = () => {
                const classic = root.dataset.style === 'classic';
                const label = classic ? (golden ? 'Switch to Golden Hour' : 'Visit Vice City') : 'Switch to Classic style';
                palette.title = label;
                palette.setAttribute('aria-label', label);
                palette.setAttribute('aria-pressed', String(classic));
            };
            updateStyle();
            palette.addEventListener('click', () => {
                const next = root.dataset.style === 'classic' ? customStyle : 'classic';
                sheet.href = next === 'classic' ? 'diary.css' : customSheet;
                root.dataset.style = next;
                try { localStorage.setItem(styleKey, next); } catch (_) {}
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

    // Themed diary pages: keep the announcement in sync with both theme toggles.
    function initAnnouncement() {
        if (!document.getElementById('diaryStyle') || !root.hasAttribute('data-style')) return;
        const strip = document.querySelector('.top-strip');
        if (!strip) return;
        const messages = {
            vice: golden ? { light: '2008 – Golden Hour', dark: '2008 – Golden Hour after dark' } : { light: '2026 – Welcome to Vice City', dark: '2026 – Vice City after dark' },
            classic: golden ? { light: '2008 – Light Mode', dark: '2008 – Dark Mode' } : { light: '2026 – Light Mode', dark: '2026 – Dark Mode' }
        };
        const message = document.createElement('span');
        const current = () => messages[root.dataset.style === 'classic' ? 'classic' : 'vice'][root.dataset.theme === 'dark' ? 'dark' : 'light'];
        message.textContent = current();
        strip.replaceChildren(message);
        let animation;
        const update = async () => {
            if (animation) animation.cancel();
            if (matchMedia('(prefers-reduced-motion: reduce)').matches || !message.animate) {
                message.textContent = current();
                return;
            }
            const fade = message.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 150, fill: 'forwards' });
            animation = fade;
            try { await fade.finished; } catch (_) { return; }
            if (animation !== fade) return;
            message.textContent = current();
            fade.cancel();
            animation = message.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 220 });
        };
        new MutationObserver(update).observe(root, { attributes: true, attributeFilter: ['data-style', 'data-theme'] });
    }

    function init() {
        initAnnouncement();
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
