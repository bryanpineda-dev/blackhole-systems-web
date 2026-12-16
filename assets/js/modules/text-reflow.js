(function registerTextReflow(BH) {
    'use strict';

    BH.initTextReflow = function initTextReflow() {
        const root = document.documentElement;
        const projects = document.getElementById('deployments');
        if (!root || !document.body || root.hasAttribute('data-text-reflow-ready') ||
            typeof window.MutationObserver !== 'function' || typeof window.requestAnimationFrame !== 'function') return;

        root.setAttribute('data-text-reflow-ready', 'true');
        const probe = document.createElement('span');
        probe.className = 'bh-text-size-probe';
        probe.setAttribute('aria-hidden', 'true');
        document.body.append(probe);
        const labels = new WeakMap();
        let frame = 0;

        function sync() {
            frame = 0;
            // base.css defines 16px; an already enlarged first load must also reflow.
            const enlarged = parseFloat(window.getComputedStyle(root).fontSize) > 16.01;
            root.toggleAttribute('data-text-reflow-enlarged', enlarged);
            projects?.querySelectorAll('.d-actions > .btn-terminal-sm > span, .project-modal-actions > .btn-terminal-sm > span').forEach(node => {
                const prior = labels.get(node), text = node.textContent;
                if (enlarged) {
                    if (prior && prior.text === text && node.innerHTML === prior.formatted) return;
                    const original = prior?.text === text ? prior.original : node.innerHTML;
                    const parts = text.split('_');
                    node.replaceChildren();
                    parts.forEach((part, index) => {
                        node.append(document.createTextNode(part + (index < parts.length - 1 ? '_' : '')));
                        if (index < parts.length - 1) node.append(document.createElement('wbr'));
                    });
                    labels.set(node, { text, original, formatted: node.innerHTML });
                } else if (prior) {
                    if (prior.text === text && node.innerHTML === prior.formatted) node.innerHTML = prior.original;
                    labels.delete(node);
                }
            });
        }

        function schedule() {
            if (!frame) frame = window.requestAnimationFrame(sync);
        }
        if (typeof window.ResizeObserver === 'function') new window.ResizeObserver(schedule).observe(probe);
        else {
            new window.MutationObserver(schedule).observe(root, { attributes: true, attributeFilter: ['style', 'class'] });
            window.addEventListener('resize', schedule);
        }
        if (projects) new window.MutationObserver(schedule).observe(projects, { subtree: true, childList: true });
        sync();
    };
})(window.BlackholeSystems = window.BlackholeSystems || {});
