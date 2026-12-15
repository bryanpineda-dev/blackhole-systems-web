async function frames(page) {
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
}
async function settle(page) {
    await page.locator('#page-loader').waitFor({ state: 'detached' });
    await page.evaluate(() => document.fonts.ready);
    await page.bringToFront();
    await page.mouse.move(-10, -10);
    await frames(page);
    await page.evaluate(async () => {
        const hero = document.querySelector('#hero');
        const entries = hero.getAnimations({ subtree: true }).filter(animation => animation.effect.getComputedTiming().iterations !== Infinity);
        await Promise.allSettled(entries.map(animation => animation.finished));
    });
    await frames(page);
}
async function scroll(page, selector, offset = 90) {
    await page.locator(selector).first().evaluate((node, offset) => {
        scrollTo({ top: scrollY + node.getBoundingClientRect().top - offset, behavior: 'instant' });
    }, offset);
    await frames(page);
    await page.waitForFunction(selector => [...document.querySelectorAll(selector + ', ' + selector + ' .reveal-item')].filter(node => {
        const box = node.getBoundingClientRect(); return box.top < innerHeight && box.bottom > 0;
    }).every(node => {
        if (!node.classList.contains('reveal-item')) return true;
        const style = getComputedStyle(node);
        const resting = style.translate === 'none' || style.translate.split(' ').every(part => Math.abs(parseFloat(part)) < 0.001);
        return Number(style.opacity) >= 0.999 && resting;
    }), selector);
    await page.locator(selector).first().evaluate((node, offset) => {
        scrollTo({ top: scrollY + node.getBoundingClientRect().top - offset, behavior: 'instant' });
    }, offset);
    await frames(page);
}
async function screenshot(page, name) {
    await page.locator('img').evaluateAll(nodes => Promise.all(nodes.filter(node => {
        const box = node.getBoundingClientRect(); return box.top < innerHeight && box.bottom > 0;
    }).map(node => node.decode().catch(() => {}))));
    await page.screenshot({ path: name });
}
async function measure(page) {
    return page.evaluate(() => {
        const rect = node => {
            const box = node.getBoundingClientRect();
            // Layout spacing excludes existing reversible entry translations; captures keep the real animation.
            let x = 0, y = 0;
            for (let current = node; current; current = current.parentElement) {
                if (current.dataset.revealCycle !== 'repeat') continue;
                const translate = getComputedStyle(current).translate;
                if (translate === 'none') continue;
                const parts = translate.split(' ').map(parseFloat);
                x += parts[0] || 0; y += parts[1] || 0;
            }
            return { top: box.top + scrollY - y, bottom: box.bottom + scrollY - y,
                left: box.left - x, right: box.right - x, width: box.width, height: box.height };
        };
        const style = node => {
            const s = getComputedStyle(node);
            return Object.fromEntries(['font-family', 'font-size', 'font-weight', 'line-height', 'color',
                'background-image', 'background-color', 'background-size', 'box-shadow',
                'border-radius', 'border-top-color', 'border-top-width', 'padding-top', 'padding-right', 'padding-bottom', 'padding-left',
                'min-height', 'height', 'text-transform', 'letter-spacing'].map(key => [key, s.getPropertyValue(key)]));
        };
        const services = document.querySelector('#capabilities');
        const projects = document.querySelector('#deployments');
        const grid = projects.querySelector('.dossier-grid');
        const serviceGrid = services.querySelector('.capabilities-grid');
        const serviceCards = [...services.querySelectorAll('.capability-card')];
        const cards = [...projects.querySelectorAll('.dossier-card')];
        const serviceHeader = services.querySelector('.section-header');
        const header = projects.querySelector('.deploy-header');
        const base = projects.querySelector('.command-base');
        const controls = [...base.querySelectorAll('.cmd-btn')];
        const clipped = [];
        const selectors = '.card-desc, .card-bullets li, .capability-card h3, .d-title, .d-sector, .d-desc, .cmd-text';
        for (const node of document.querySelectorAll('#capabilities ' + selectors.split(', ').join(', #capabilities ') + ', #deployments ' + selectors.split(', ').join(', #deployments '))) {
            const owner = node.closest('.capability-card, .dossier-card, .cmd-btn');
            if (!owner || !node.getClientRects().length) continue;
            const range = document.createRange(); range.selectNodeContents(node);
            const outer = owner.getBoundingClientRect();
            for (const box of range.getClientRects()) {
                if (box.left < outer.left - 1 || box.right > outer.right + 1 || box.top < outer.top - 1 || box.bottom > outer.bottom + 1) {
                    clipped.push(node.textContent.trim()); break;
                }
            }
        }
        const overlaps = [];
        for (const group of [serviceCards, cards.filter(card => !card.hidden)]) {
            for (let i = 0; i < group.length; i++) for (let j = i + 1; j < group.length; j++) {
                const a = rect(group[i]), b = rect(group[j]);
                if (Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1) {
                    overlaps.push([i, j]);
                }
            }
        }
        const relative = (node, parent) => {
            const box = rect(node), reference = rect(parent);
            const pixel = value => Math.round(value * 64) / 64;
            return { top: pixel(box.top - reference.top), left: pixel(box.left - reference.left), width: pixel(box.width), height: pixel(box.height) };
        };
        return {
            services: { height: rect(services).height, columns: getComputedStyle(serviceGrid).gridTemplateColumns,
                headerGap: rect(serviceGrid).top - rect(serviceHeader).bottom,
                cardGap: getComputedStyle(serviceGrid).rowGap,
                cards: serviceCards.map(card => {
                    const last = card.querySelector('.card-bullets li:last-child'), button = card.querySelector('.btn-morph');
                    return { title: card.querySelector('h3').textContent, rect: relative(card, services), padding: getComputedStyle(card).padding,
                        lastBulletToButton: rect(button).top - rect(last).bottom,
                        descriptionToBullets: rect(card.querySelector('.card-bullets')).top - rect(card.querySelector('.card-desc')).bottom,
                        button: { html: button.outerHTML, style: style(button), width: rect(button).width } };
                }) },
            projects: { height: rect(projects).height, columns: getComputedStyle(grid).gridTemplateColumns,
                firstCardOffset: rect(cards[0]).top - rect(projects).top,
                headerToControls: rect(base).top - rect(header).bottom,
                controlsToGrid: rect(grid).top - rect(base).bottom,
                counter: projects.querySelector('.filter-count').textContent.trim(),
                order: Boolean(header.compareDocumentPosition(base) & Node.DOCUMENT_POSITION_FOLLOWING),
                sameControls: projects.querySelectorAll('.cmd-btn').length === 9 && projects.querySelectorAll('.deploy-header').length === 1,
                filters: controls.map(button => ({ value: button.dataset.filter, text: button.textContent.trim(),
                    height: rect(button).height, style: style(button),
                    clipped: button.querySelector('.cmd-text').scrollWidth > button.querySelector('.cmd-text').clientWidth + 1 })),
                cards: cards.map(card => ({ id: card.dataset.projectId, html: card.outerHTML, title: card.querySelector('.d-title').textContent,
                    rect: relative(card, projects), buttons: [...card.querySelectorAll('.d-actions > *')].map(button => ({ html: button.outerHTML, style: style(button) })) })) },
            hero: [...document.querySelectorAll('#hero, #hero .hero-title, #hero .hero-description, #hero .hero-actions, #hero .btn-glass')]
                .map(node => ({ class: node.className, rect: relative(node, document.querySelector('#hero')), style: style(node) })),
            neighbors: ['#about', '#mission', '#reviews', '#contact'].map(selector => {
                const node = document.querySelector(selector); return { selector, height: rect(node).height, style: style(node) };
            }),
            clipped, overlaps, overflow: document.documentElement.scrollWidth > innerWidth
        };
    });
}

module.exports = { frames, settle, scroll, screenshot, measure };
