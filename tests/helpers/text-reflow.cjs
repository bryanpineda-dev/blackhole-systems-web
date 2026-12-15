const assert = require('node:assert/strict');
const { frames, screenshot } = require('./services-projects.cjs');

async function scale(page, percent, prototype) {
    await page.evaluate(percent => {
        if (percent === 100) document.documentElement.style.removeProperty('font-size');
        else document.documentElement.style.fontSize = percent + '%';
    }, percent);
    await page.waitForFunction(({ percent, prototype }) => {
        const font = parseFloat(getComputedStyle(document.documentElement).fontSize);
        return Math.abs(font - 16 * percent / 100) < 0.01 && (!prototype || document.documentElement.hasAttribute('data-text-reflow-enlarged') === (percent > 100));
    }, { percent, prototype });
    await frames(page); await frames(page);
}
async function inspect(page) {
    return page.evaluate(() => {
        const result = { titles: [], actions: [], icons: [], overlaps: [], services: [], modalActions: [],
            projectCount: document.querySelectorAll('.dossier-card:not([hidden])').length,
            projectIds: [...document.querySelectorAll('.dossier-card')].map(node => node.dataset.projectId),
            overflow: document.documentElement.scrollWidth > innerWidth,
            rootFont: getComputedStyle(document.documentElement).fontSize };
        function contained(node, owner) {
            const outer = owner.getBoundingClientRect(), range = document.createRange(); range.selectNodeContents(node);
            return [...range.getClientRects()].every(rect => rect.left >= outer.left - 1 && rect.right <= outer.right + 1 && rect.top >= outer.top - 1 && rect.bottom <= outer.bottom + 1);
        }
        for (const title of document.querySelectorAll('.capability-card h3')) if (!contained(title, title.closest('.capability-card'))) result.titles.push(title.textContent.trim());
        function action(node, target) {
            const label = node.querySelector('span'), icon = node.querySelector('i'), box = node.getBoundingClientRect();
            if (!contained(label, node)) target.push({ id: node.closest('.dossier-card')?.dataset.projectId || 'modal', label: label.textContent.trim(), width: box.width });
            if (icon) {
                const iconBox = icon.getBoundingClientRect();
                if (iconBox.left < box.left - 1 || iconBox.right > box.right + 1 || iconBox.top < box.top - 1 || iconBox.bottom > box.bottom + 1) result.icons.push(label.textContent.trim());
            }
        }
        for (const node of document.querySelectorAll('.dossier-card .btn-terminal-sm')) action(node, result.actions);
        if (document.querySelector('.project-modal.is-open')) {
            for (const node of document.querySelectorAll('.project-modal-actions > :not([hidden])')) action(node, result.modalActions);
        }
        for (const group of document.querySelectorAll('.d-actions')) {
            const nodes = [...group.children].filter(node => !node.hidden);
            for (let i = 1; i < nodes.length; i++) {
                const a = nodes[i - 1].getBoundingClientRect(), b = nodes[i].getBoundingClientRect();
                if (Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1) result.overlaps.push(nodes[i].closest('.dossier-card').dataset.projectId);
            }
        }
        const links = [...document.querySelectorAll('#capabilities .btn-morph, .dossier-card .d-actions > *, .project-modal-actions > *')];
        result.destinations = links.map(node => ({ text: node.textContent.trim(), href: node.getAttribute('href'), id: node.getAttribute('data-project-details'), label: node.getAttribute('aria-label') }));
        result.fonts = {
            title: getComputedStyle(document.querySelector('.capability-card h3')).fontSize,
            action: getComputedStyle(document.querySelector('.d-actions > button')).fontSize,
            service: getComputedStyle(document.querySelector('.btn-text')).fontSize
        };
        return result;
    });
}
async function serviceFocus(page, percent, prototype, capture) {
    const results = [];
    for (const [index, button] of (await page.locator('#capabilities .btn-morph').all()).entries()) {
        await button.evaluate(node => scrollTo({ top: scrollY + node.getBoundingClientRect().top - innerHeight / 2, behavior: 'instant' }));
        await frames(page); await button.focus();
        await page.waitForFunction(index => Number(getComputedStyle(document.querySelectorAll('#capabilities .btn-text')[index]).opacity) === 1, index);
        await frames(page);
        const state = await button.evaluate(node => {
            const label = node.querySelector('.btn-text'), box = node.getBoundingClientRect(), range = document.createRange();
            range.selectNodeContents(label);
            const clipped = [...range.getClientRects()].some(rect => rect.left < box.left - 1 || rect.right > box.right + 1 || rect.top < box.top - 1 || rect.bottom > box.bottom + 1);
            return { title: node.closest('.capability-card').querySelector('h3').textContent, clipped, width: box.width, height: box.height,
                font: getComputedStyle(label).fontSize, text: label.textContent, href: node.href, color: getComputedStyle(node).color,
                background: getComputedStyle(node).background, shadow: getComputedStyle(node).boxShadow, radius: getComputedStyle(node).borderRadius };
        });
        results.push(state);
        if (capture && index === 0) {
            const top = await button.evaluate(node => node.getBoundingClientRect().top + scrollY);
            await page.evaluate(top => scrollTo({ top: top - 320, behavior: 'instant' }), top); await frames(page);
            await screenshot(page, capture);
        }
    }
    await page.evaluate(() => { document.activeElement?.blur(); scrollTo({ top: 0, behavior: 'instant' }); }); await frames(page);
    return results;
}
async function captureProjectActions(page, name) {
    const top = await page.locator('.dossier-footer').first().evaluate(node => node.getBoundingClientRect().top + scrollY);
    await page.evaluate(top => scrollTo({ top: top - 350, behavior: 'instant' }), top); await frames(page);
    await screenshot(page, name);
}
async function modalProbe(page) {
    const result = [];
    await page.evaluate(() => {
        if (window.textProbeActivationReady) return;
        document.addEventListener('click', event => {
            if (event.target.closest('[data-project-details]')) window.textProbeActivationY = scrollY;
        }, true);
        window.textProbeActivationReady = true;
    });
    for (const id of ['BH-001', 'BH-025', 'BH-001']) {
        const button = page.locator('.dossier-card[data-project-id="' + id + '"] [data-project-details]');
        await button.evaluate(node => scrollTo({ top: scrollY + node.getBoundingClientRect().top - innerHeight / 2, behavior: 'instant' }));
        await frames(page); const y = await page.evaluate(() => scrollY);
        await button.click();
        await page.waitForFunction(() => document.querySelector('.project-modal').classList.contains('is-open'));
        await frames(page); await frames(page);
        const state = await inspect(page);
        const label = await page.locator('[data-project-modal-live] > span').textContent();
        assert.equal(label, id === 'BH-025' ? 'SOURCE_CODE' : 'LIVE_URL');
        await page.keyboard.press('Escape');
        await page.waitForFunction(() => !document.querySelector('.project-modal').classList.contains('is-open'));
        await frames(page);
        assert.ok(await button.evaluate(node => node === document.activeElement));
        const position = await page.evaluate(() => ({ atActivation: window.textProbeActivationY, afterClose: scrollY }));
        assert.ok(Math.abs(position.atActivation - position.afterClose) <= 1, `${id}: reading position restored`);
        result.push({ id, label, issues: state.modalActions, focusReturned: true, preparedScrollY: y, ...position });
    }
    return result;
}
module.exports = { scale, inspect, serviceFocus, captureProjectActions, modalProbe };
