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

    // A self-contained inline row: the year and icon cannot stack.
    function setStyles(element, styles) {
        for (const [property, value] of Object.entries(styles)) {
            element.style.setProperty(property, value, 'important');
        }
    }

    function updateYearNavigation() {
        document.querySelectorAll('.release-nav a').forEach(link => {
            const text = link.textContent.trim();
            const left = text.startsWith('←');
            const right = text.endsWith('→');
            if (!left && !right) return;
            const row = document.createElement('span');
            setStyles(row, {
                display: 'inline-flex', 'flex-direction': 'row', 'flex-wrap': 'nowrap',
                'align-items': 'center', 'justify-content': 'center', gap: '4px',
                'white-space': 'nowrap', width: 'max-content', 'vertical-align': 'middle'
            });
            const year = document.createElement('span');
            year.textContent = text.replace(/[←→]/g, '').trim();
            setStyles(year, { display: 'inline-block', width: 'auto', flex: '0 0 auto' });
            const ns = 'http://www.w3.org/2000/svg';
            const svg = document.createElementNS(ns, 'svg');
            for (const [key, value] of Object.entries({ viewBox: '0 0 24 24', width: '16', height: '16', fill: 'none', stroke: 'currentColor', 'stroke-width': '2', 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true', focusable: 'false' })) svg.setAttribute(key, value);
            setStyles(svg, { display: 'inline-block', width: '16px', height: '16px', flex: '0 0 16px', margin: '0', position: 'static' });
            const path = document.createElementNS(ns, 'path');
            path.setAttribute('d', left ? 'm15 18-6-6 6-6' : 'm9 18 6-6-6-6');
            svg.append(path);
            if (left) row.append(svg, year); else row.append(year, svg);
            link.replaceChildren(row);
            setStyles(link, { display: 'flex', 'align-items': 'center', 'justify-content': 'center' });
        });
    }

    function init() {
        updateYearNavigation();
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
