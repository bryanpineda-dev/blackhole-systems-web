/**
 * Page boot loader.
 * Bounded brand transition after load, with an immediate reduced-motion exit.
 */
(function (BH) {
    'use strict';

    let stopCurrentLoader = null;

    BH.completePageLoader = function completePageLoader() {
        const loader = document.getElementById('page-loader');
        const wasLoading = document.body.classList.contains('is-loading');
        stopCurrentLoader?.();

        document.body.classList.remove('is-loading');
        loader?.remove();

        if (loader || wasLoading) {
            document.dispatchEvent(new CustomEvent('blackhole:loader-complete'));
        }
    };

    BH.initPageLoader = function initPageLoader() {
        const loader = document.getElementById('page-loader');
        if (!loader) {
            BH.completePageLoader();
            return;
        }
        if (loader.dataset.loaderReady === 'true') return;
        loader.dataset.loaderReady = 'true';

        const startedAt = performance.now();
        const minimumDuration = 300;
        const maximumDuration = 2200;
        const exitDuration = 250;
        const motion = typeof window.matchMedia === 'function' ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
        let hasFinished = false;
        let stopped = false;
        const timers = new Set();

        const schedule = (callback, delay) => {
            if (stopped) return;
            const timer = window.setTimeout(() => {
                timers.delete(timer);
                if (!stopped) callback();
            }, delay);
            timers.add(timer);
        };

        const hideLoader = () => {
            if (hasFinished || stopped) return;

            hasFinished = true;
            if (motion?.matches) {
                BH.completePageLoader();
                return;
            }
            const elapsed = performance.now() - startedAt;
            const remaining = Math.max(0, minimumDuration - elapsed);

            schedule(() => {
                loader.classList.add('is-hiding');
                schedule(BH.completePageLoader, exitDuration);
            }, remaining);
        };

        const onMotionChange = () => { if (motion.matches) BH.completePageLoader(); };
        stopCurrentLoader = () => {
            stopped = true;
            timers.forEach(timer => window.clearTimeout(timer));
            timers.clear();
            window.removeEventListener('load', hideLoader);
            if (typeof motion?.removeEventListener === 'function') motion.removeEventListener('change', onMotionChange);
            else motion?.removeListener?.(onMotionChange);
            stopCurrentLoader = null;
        };
        if (typeof motion?.addEventListener === 'function') motion.addEventListener('change', onMotionChange);
        else motion?.addListener?.(onMotionChange);

        schedule(hideLoader, maximumDuration);

        if (document.readyState === 'complete') {
            hideLoader();
        } else {
            window.addEventListener('load', hideLoader, { once: true });
        }

    };
})(window.BlackholeSystems = window.BlackholeSystems || {});
