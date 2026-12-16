/** Client feedback carousel with shared controls and retained keyboard focus. */
(function (BH) {
    'use strict';
    const t = (key, fallback, values) => BH.I18n?.translate(key, fallback, values) ?? fallback;

    BH.initReviewsSlider = function initReviewsSlider() {
        const slider = document.querySelector('[data-review-slider]');
        if (!slider || slider.dataset.reviewSliderReady === 'true') return;
        const track = slider.querySelector('.reviews-track');
        const cards = Array.from(slider.querySelectorAll('.review-card'));
        const groups = cards.map(card => card.querySelector('.reviews-controls'));
        if (!track || !cards.length || groups.some(group => !group)) return;
        const controls = groups[0];
        const dots = Array.from(controls.querySelectorAll('[data-review-dot]'));
        const previous = controls.querySelector('[data-review-prev]');
        const next = controls.querySelector('[data-review-next]');
        if (!previous || !next || dots.length !== cards.length) return;

        const names = cards.map(card => card.querySelector('.reviewer-name').textContent.trim());
        const slots = groups.map(group => {
            const slot = document.createElement('div');
            slot.className = 'review-controls-slot';
            group.replaceWith(slot);
            return slot;
        });
        const heading = document.querySelector('#reviews .section-heading');
        if (heading) {
            heading.id = heading.id || 'reviews-heading';
            slider.setAttribute('aria-labelledby', heading.id);
        }
        slider.setAttribute('role', 'region');
        slider.setAttribute('aria-roledescription', 'carousel');
        controls.setAttribute('role', 'group');
        const pickers = controls.querySelector('.review-dots');
        pickers.setAttribute('role', 'group');
        pickers.setAttribute('aria-label', t('reviews.choose', 'Choose client feedback'));
        dots.forEach((dot, index) => {
            dot.removeAttribute('aria-selected');
            dot.setAttribute('aria-label', t('reviews.show', 'Show feedback from ' + names[index] + ' (' + (index + 1) + ' of ' + cards.length + ')', { name: names[index], index: index + 1, count: cards.length }));
        });
        cards.forEach((card, index) => {
            card.setAttribute('role', 'group');
            card.setAttribute('aria-roledescription', 'slide');
            card.setAttribute('aria-label', t('reviews.card', names[index] + ', ' + (index + 1) + ' of ' + cards.length, { name: names[index], index: index + 1, count: cards.length }));
        });

        const status = document.createElement('div');
        status.className = 'review-controls-status';
        status.setAttribute('role', 'status');
        status.setAttribute('aria-live', 'polite');
        status.setAttribute('aria-atomic', 'true');
        slider.append(status);
        let activeIndex = 0;
        let hasRendered = false;

        function updateSlider(index) {
            const normalized = (index + cards.length) % cards.length;
            if (hasRendered && normalized === activeIndex) return;
            const focus = document.activeElement;
            const keepFocus = controls.contains(focus);
            slots[normalized].append(controls);
            activeIndex = normalized;
            slider.dataset.activeReview = String(activeIndex);
            cards.forEach((card, position) => {
                const active = position === activeIndex;
                card.classList.toggle('is-active', active);
                card.setAttribute('aria-hidden', String(!active));
                card.toggleAttribute('inert', !active);
            });
            dots.forEach((dot, position) => {
                const active = position === activeIndex;
                dot.classList.toggle('is-active', active);
                dot.setAttribute('aria-disabled', String(active));
            });
            track.classList.add('is-ready');
            if (keepFocus && document.activeElement !== focus) focus.focus({ preventScroll: true });
            if (hasRendered) status.textContent = t('reviews.status', 'Feedback ' + (activeIndex + 1) + ' of ' + cards.length + ': ' + names[activeIndex], { name: names[activeIndex], index: activeIndex + 1, count: cards.length });
            hasRendered = true;
        }

        previous.addEventListener('click', () => updateSlider(activeIndex - 1));
        next.addEventListener('click', () => updateSlider(activeIndex + 1));
        dots.forEach((dot, index) => dot.addEventListener('click', () => updateSlider(index)));
        controls.addEventListener('keydown', event => {
            if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
            event.preventDefault();
            updateSlider(activeIndex + (event.key === 'ArrowRight' ? 1 : -1));
        });
        controls.addEventListener('focusin', event => {
            const button = event.target.closest('button');
            if (!button) return;
            requestAnimationFrame(() => {
                if (document.activeElement !== button) return;
                const header = document.querySelector('.site-header');
                const clearance = header ? (parseFloat(getComputedStyle(header).top) || 0) + header.offsetHeight + 8 : 8;
                const rect = button.getBoundingClientRect();
                if (rect.top < clearance) window.scrollBy({ top: rect.top - clearance, behavior: 'instant' });
                else if (rect.bottom > window.innerHeight - 8) window.scrollBy({ top: rect.bottom - window.innerHeight + 8, behavior: 'instant' });
            });
        });

        document.documentElement.classList.add('has-review-controls');
        slider.dataset.reviewSliderReady = 'true';
        slider.dataset.reviewControlsReady = 'true';
        updateSlider(0);
    };
})(window.BlackholeSystems = window.BlackholeSystems || {});
