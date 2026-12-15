/**
 * Load the existing 3D scene only when its stage and WebGPU API are present.
 */
(function (BH) {
    'use strict';

    if (BH.heroBlackholeReady || BH.heroBlackholeBootMounted) return;
    const stage = document.querySelector('[data-hero-blackhole]');
    if (!stage?.closest('.hero-section') || !('gpu' in navigator)) return;

    BH.heroBlackholeBootMounted = true;
    const motion = typeof window.matchMedia === 'function' ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
    const loadScene = () => {
        if (motion?.matches || BH.heroBlackholeReady) return;
        BH.heroBlackholeReady = import('./hero-blackhole.js?v=1.0.23').catch(error => {
            console.warn('[Blackhole Systems] WebGPU hero module fallback active:', error);
        });
    };
    if (typeof motion?.addEventListener === 'function') motion.addEventListener('change', loadScene);
    else motion?.addListener?.(loadScene);
    loadScene();
})(window.BlackholeSystems = window.BlackholeSystems || {});
