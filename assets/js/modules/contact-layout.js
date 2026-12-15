/** Responsive placement of the existing Contact process panel. */
(function (BH) {
    'use strict';
    BH.initContactLayout = function initContactLayout() {
        const section = document.querySelector('#contact');
        if (!section || section.dataset.contactLayoutReady === 'true') return;
        const layout = section.querySelector('.contact-launch-layout');
        const intro = section.querySelector('.launch-console');
        const formPanel = section.querySelector('.launch-form-panel');
        const process = section.querySelector('.launch-process-panel');
        if (!layout || !intro || !formPanel || !process || typeof window.matchMedia !== 'function') return;

        const originalParent = process.parentNode;
        const originalNext = process.nextSibling;
        const media = window.matchMedia('(max-width: 1024px)');
        const stage = document.createElement('div');
        stage.className = 'contact-process-stage';
        stage.hidden = true;
        layout.append(stage);

        function sync() {
            if (media.matches) {
                stage.hidden = false;
                if (process.parentNode !== stage) stage.append(process);
            } else {
                if (process.parentNode !== originalParent) originalParent.insertBefore(process,
                    originalNext?.parentNode === originalParent ? originalNext : null);
                stage.hidden = true;
            }
        }

        document.documentElement.classList.add('has-contact-layout');
        sync();
        if (typeof media.addEventListener === 'function') media.addEventListener('change', sync);
        else media.addListener?.(sync);
        if (typeof BH.registerScrollRevealGroups === 'function') BH.registerScrollRevealGroups([
            { selector: '#contact .contact-process-stage', preset: 'fade-up', delay: 0, repeat: true }
        ]);
        section.dataset.contactLayoutReady = 'true';
    };
})(window.BlackholeSystems = window.BlackholeSystems || {});
