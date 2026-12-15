/** Responsive placement of the existing assistant and direct-contact controls. */
(function (BH) {
    'use strict';
    const Assistant = BH.Assistant = BH.Assistant || {};

    Assistant.mountLayout = function mountLayout({ widget, panel, toggle, close }) {
        if (widget.dataset.assistantLayoutReady === 'true') return;
        const header = document.querySelector('.site-header');
        const navigation = document.querySelector('.mobile-nav-toggle');
        const headerContainer = header?.querySelector('.header-container');
        const actions = widget.querySelector('.assistant-floating-actions');
        const whatsapp = widget.querySelector('.assistant-whatsapp');
        const panelHeader = widget.querySelector('.assistant-header');
        if (!headerContainer || !navigation || !actions || !whatsapp || !panelHeader || typeof window.matchMedia !== 'function') return;

        const originalParent = widget.parentNode;
        const originalNext = widget.nextSibling;
        const media = window.matchMedia('(max-width: 1024px)');
        const originalTitle = toggle.getAttribute('title');
        const whatsappTitle = whatsapp.getAttribute('title');
        let frame = 0;

        function moveWhatsApp(parent, before) {
            if (whatsapp.parentElement === parent) return;
            const focused = document.activeElement === whatsapp;
            parent.insertBefore(whatsapp, before || null);
            if (focused) whatsapp.focus({ preventScroll: true });
        }

        function moveWidget(parent, before) {
            if (widget.parentNode === parent) return;
            const focused = widget.contains(document.activeElement) ? document.activeElement : null;
            parent.insertBefore(widget, before || null);
            focused?.focus({ preventScroll: true });
        }

        function update() {
            frame = 0;
            document.documentElement.classList.toggle('has-header-assistant', media.matches);
            if (!media.matches) {
                moveWhatsApp(actions);
                moveWidget(originalParent, originalNext?.parentNode === originalParent ? originalNext : null);
                widget.classList.remove('is-header-hidden');
                header.style.removeProperty('--assistant-header-top');
                for (const name of ['--assistant-trigger-top', '--assistant-trigger-right', '--assistant-panel-right', '--assistant-panel-top', '--assistant-panel-available-height']) widget.style.removeProperty(name);
                if (originalTitle === null) toggle.removeAttribute('title');
                else toggle.setAttribute('title', originalTitle);
                if (whatsappTitle === null) whatsapp.removeAttribute('title');
                else whatsapp.setAttribute('title', whatsappTitle);
                return;
            }
            moveWidget(headerContainer, navigation);
            moveWhatsApp(panelHeader, close);
            toggle.title = toggle.getAttribute('aria-label');
            whatsapp.title = 'WhatsApp';
            const menu = navigation.getBoundingClientRect();
            const host = headerContainer.getBoundingClientRect();
            const headerRect = header.getBoundingClientRect();
            const globalTop = menu.top + (menu.height - 44) / 2;
            // Local coordinates follow the header's own footer transition.
            const top = globalTop - host.top;
            const right = host.right - menu.left + 8;
            const viewportRight = window.innerWidth - menu.left + 8;
            widget.style.setProperty('--assistant-trigger-top', top + 'px');
            widget.style.setProperty('--assistant-trigger-right', right + 'px');
            widget.style.setProperty('--assistant-panel-top', (headerRect.bottom + 8 - globalTop) + 'px');
            header.style.setProperty('--assistant-header-top', getComputedStyle(header).top);
            const edge = parseFloat(getComputedStyle(widget).getPropertyValue('--assistant-edge'));
            widget.style.setProperty('--assistant-panel-available-height', (window.innerHeight - headerRect.bottom - 8 - edge) + 'px');
            const panelRight = Math.max(edge, Math.min(viewportRight, window.innerWidth - panel.offsetWidth - edge));
            widget.style.setProperty('--assistant-panel-right', (panelRight - viewportRight) + 'px');
            widget.classList.toggle('is-header-hidden', header.classList.contains('in-footer-zone'));
        }

        function schedule() {
            cancelAnimationFrame(frame);
            frame = requestAnimationFrame(update);
        }

        update();
        if (typeof media.addEventListener === 'function') media.addEventListener('change', schedule);
        else media.addListener?.(schedule);
        window.addEventListener('resize', schedule, { passive: true });
        if (typeof MutationObserver === 'function') new MutationObserver(schedule).observe(header, { attributes: true, attributeFilter: ['class'] });
        header.addEventListener('transitionend', event => { if (event.target === header) schedule(); });
        toggle.addEventListener('click', schedule);
        close.addEventListener('click', schedule);
        document.querySelector('.sci-fi-form')?.addEventListener('focusin', event => {
            const field = event.target;
            if (!media.matches || !field.matches('input:not(.form-honeypot),select,textarea')) return;
            requestAnimationFrame(() => {
                if (!media.matches || document.activeElement !== field) return;
                const group = field.closest('.form-group') || field;
                const top = group.getBoundingClientRect().top;
                const clearance = parseFloat(getComputedStyle(header).top) + header.offsetHeight + 8;
                if (top < clearance) window.scrollBy({ top: top - clearance, behavior: 'instant' });
            });
        });
        widget.dataset.assistantLayoutReady = 'true';
    };
})(window.BlackholeSystems = window.BlackholeSystems || {});
