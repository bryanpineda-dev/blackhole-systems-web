/** Responsive placement of the original project filters and visible/total status. */
(function (BH) {
    'use strict';

    BH.initProjectLayout = function initProjectLayout() {
        const section = document.getElementById('deployments');
        if (!section || section.dataset.projectLayoutReady === 'true') return;
        const layout = section.querySelector('.deploy-layout');
        const display = section.querySelector('.deploy-display');
        const base = section.querySelector('.command-base');
        const grid = section.querySelector('[data-project-grid]');
        const counter = section.querySelector('.filter-count');
        const number = counter?.querySelector('[data-project-count]');
        const label = number?.nextSibling;
        const buttons = base ? [...base.querySelectorAll('.cmd-btn')] : [];
        const labels = buttons.map(button => button.querySelector('.cmd-text'));
        if (!layout || !display || !base || !grid || !counter || !number || !label ||
            !buttons.length || labels.some(node => !node) || typeof window.matchMedia !== 'function' ||
            typeof window.MutationObserver !== 'function') return;

        const originalLabel = label.textContent;
        const originalLabels = labels.map(node => node.innerHTML);
        const originalPressed = buttons.map(button => button.getAttribute('aria-pressed'));
        const media = window.matchMedia('(max-width: 1024px)');

        function updateCount() {
            const cards = [...grid.querySelectorAll('.dossier-card')];
            number.textContent = String(media.matches ? cards.filter(card => !card.hidden).length : cards.length);
            label.textContent = media.matches ? (BH.I18n?.translate('project.visible', ' / ' + cards.length + ' projects visible', { count: cards.length }) || ' / ' + cards.length + ' projects visible') : originalLabel;
            buttons.forEach((button, index) => {
                if (media.matches) button.setAttribute('aria-pressed', String(button.classList.contains('active')));
                else if (originalPressed[index] === null) button.removeAttribute('aria-pressed');
                else button.setAttribute('aria-pressed', originalPressed[index]);
            });
        }

        function syncLayout() {
            const focused = document.activeElement;
            const restoreFocus = base.contains(focused);
            if (media.matches) {
                if (base.parentElement !== display) display.insertBefore(base, grid);
                labels.forEach(node => {
                    const words = node.textContent.split('_');
                    node.replaceChildren();
                    words.forEach((word, index) => {
                        node.append(document.createTextNode(word + (index < words.length - 1 ? '_' : '')));
                        if (index < words.length - 1) node.append(document.createElement('wbr'));
                    });
                });
                counter.setAttribute('role', 'status');
                counter.setAttribute('aria-live', 'polite');
                counter.setAttribute('aria-atomic', 'true');
            } else {
                if (base.parentElement !== layout) layout.insertBefore(base, display);
                labels.forEach((node, index) => { node.innerHTML = originalLabels[index]; });
                ['role', 'aria-live', 'aria-atomic'].forEach(name => counter.removeAttribute(name));
            }
            updateCount();
            if (restoreFocus && document.activeElement !== focused) focused.focus({ preventScroll: true });
        }

        new window.MutationObserver(updateCount).observe(grid, {
            subtree: true, childList: true, attributes: true, attributeFilter: ['hidden']
        });
        document.documentElement.classList.add('has-project-layout');
        syncLayout();
        if (typeof media.addEventListener === 'function') media.addEventListener('change', syncLayout);
        else media.addListener?.(syncLayout);
        section.dataset.projectLayoutReady = 'true';
    };
})(window.BlackholeSystems = window.BlackholeSystems || {});
