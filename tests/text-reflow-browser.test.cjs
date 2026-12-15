const assert = require('node:assert/strict');
const { test, before, after } = require('node:test');
const { launchBrowser, openPage } = require('./helpers/browser.cjs');
const { settle, frames, measure } = require('./helpers/services-projects.cjs');
const { scale, inspect, serviceFocus, modalProbe } = require('./helpers/text-reflow.cjs');
let browser;
before(async () => { browser = await launchBrowser(); });
after(async () => { await browser?.close(); });
async function withPage(options, run) {
    const session = await openPage(browser, options), writes = [];
    session.page.on('request', request => { if (request.method() !== 'GET') writes.push(request.url()); });
    try {
        await settle(session.page); await run(session.page);
        assert.deepEqual(session.errors, []); assert.deepEqual(writes, []);
    } finally { await session.context.close(); }
}
function assertBounds(state) {
    for (const key of ['titles', 'actions', 'icons', 'overlaps', 'modalActions']) assert.deepEqual(state[key], [], key);
    assert.equal(state.overflow, false); assert.equal(state.projectCount, 24);
    assert.equal(new Set(state.projectIds).size, 24);
}

for (const [width, height] of [[320, 568], [340, 740], [360, 800], [390, 844], [430, 932], [768, 1024], [844, 390], [1024, 768], [1440, 900], [1920, 1080]]) {
    test(`text reflow preserves 100%, contains labels at 125/150/200% and restores normal layout at ${width}x${height}`, async () => {
        await withPage({ viewport: { width, height }, isMobile: width <= 1024, hasTouch: width <= 1024 }, async page => {
            const normal = await measure(page), initial = await inspect(page);
            const markup = await page.locator('.d-actions').evaluateAll(nodes => nodes.map(node => node.innerHTML));
            assertBounds(initial);
            for (const percent of [125, 150, 200]) {
                await scale(page, percent, true); const state = await inspect(page); assertBounds(state);
                assert.deepEqual(state.destinations, initial.destinations);
                assert.deepEqual(state.projectIds, initial.projectIds);
                for (const key of Object.keys(initial.fonts)) assert.ok(Math.abs(parseFloat(state.fonts[key]) / parseFloat(initial.fonts[key]) - percent / 100) < 0.001);
            }
            if ([320, 390, 1440].includes(width)) assert.ok((await serviceFocus(page, 200, true)).every(item => !item.clipped));
            if ([390, 768, 1440].includes(width)) assert.ok((await modalProbe(page)).every(item => item.focusReturned && !item.issues.length));
            await scale(page, 100, true);
            assert.deepEqual(await page.locator('.d-actions').evaluateAll(nodes => nodes.map(node => node.innerHTML)), markup);
            // Scrolling for focus can reveal cards, so compare layout after returning to the original viewport.
            await page.evaluate(() => { document.activeElement?.blur(); scrollTo({ top: 0, behavior: 'instant' }); }); await frames(page);
            const restored = await measure(page);
            assert.deepEqual((await inspect(page)).actions, initial.actions);
            assert.deepEqual(restored.hero, normal.hero);
            assert.deepEqual(restored.services.cards.map(card => card.rect), normal.services.cards.map(card => card.rect));
            await page.evaluate(() => { window.BlackholeSystems.initTextReflow(); window.BlackholeSystems.initTextReflow(); });
            assert.equal(await page.locator('.bh-text-size-probe').count(), 1);
        });
    });
}

test('320px project actions keep approved dimensions, keyboard focus and identity without the optional text adapter', async () => {
    await withPage({ viewport: { width: 320, height: 568 }, isMobile: true, hasTouch: true,
        overrides: { 'assets/js/modules/text-reflow.js': '' } }, async page => {
        assertBounds(await inspect(page));
        const groups = await page.locator('.d-actions').evaluateAll(nodes => nodes.map(node => ({
            width: node.getBoundingClientRect().width, height: node.getBoundingClientRect().height,
            gap: getComputedStyle(node).gap,
            footerPadding: getComputedStyle(node.closest('.dossier-footer')).paddingTop,
            buttons: [...node.children].map(button => ({ width: button.getBoundingClientRect().width,
                height: button.getBoundingClientRect().height, font: getComputedStyle(button).fontSize }))
        })));
        assert.equal(groups.length, 24);
        for (const group of groups) {
            assert.equal(group.gap, '8px'); assert.equal(group.footerPadding, '15px');
            assert.equal(group.height, group.buttons.length * 40 + (group.buttons.length - 1) * 8);
            for (const button of group.buttons) {
                assert.equal(button.width, group.width); assert.equal(button.height, 40); assert.equal(button.font, '11.84px');
            }
        }
        const opener = page.locator('.d-actions [data-project-details]').first();
        await opener.focus(); await page.keyboard.press('Enter');
        await page.waitForFunction(() => document.querySelector('.project-modal').classList.contains('is-open'));
        assertBounds(await inspect(page));
        await page.keyboard.press('Escape');
        await page.waitForFunction(() => !document.querySelector('.project-modal').classList.contains('is-open'));
        await page.evaluate(() => { window.narrowProjectOpener = document.activeElement; });
        for (const viewport of [{ width: 360, height: 800 }, { width: 390, height: 844 }, { width: 768, height: 1024 },
            { width: 1440, height: 900 }, { width: 320, height: 568 }]) {
            await page.setViewportSize(viewport); await frames(page);
            assert.ok(await opener.evaluate(node => node === window.narrowProjectOpener && node === document.activeElement));
            assertBounds(await inspect(page));
        }
    });
});

test('project close restores a drifted background and preserves the opener anchor after a resize', async () => {
    await withPage({ viewport: { width: 390, height: 844 } }, async page => {
        await scale(page, 200, true);
        await page.evaluate(() => { window.modalInertBefore = [...document.querySelectorAll('[inert]')]; });
        const opener = page.locator('.d-actions [data-project-details]').first();
        for (const resize of [false, true]) {
            await opener.evaluate(node => scrollTo({ top: scrollY + node.getBoundingClientRect().top - 240, behavior: 'instant' }));
            await frames(page); await opener.focus();
            const saved = await opener.evaluate(node => ({ y: scrollY, top: node.getBoundingClientRect().top }));
            await page.keyboard.press('Enter');
            await page.waitForFunction(() => document.querySelector('.project-modal').classList.contains('is-open'));
            await frames(page);
            if (resize) { await page.setViewportSize({ width: 768, height: 1024 }); await frames(page); }
            else await page.evaluate(() => scrollTo({ top: scrollY + 100, behavior: 'instant' }));
            await page.keyboard.press('Escape'); await frames(page); await frames(page);
            const restored = await opener.evaluate(node => ({ y: scrollY, top: node.getBoundingClientRect().top, focused: node === document.activeElement }));
            assert.equal(restored.focused, true);
            assert.ok(Math.abs((resize ? restored.top - saved.top : restored.y - saved.y)) <= 1, JSON.stringify({ resize, saved, restored }));
            assert.equal(await page.evaluate(() => {
                const current = [...document.querySelectorAll('[inert]')];
                return current.length === window.modalInertBefore.length && current.every(node => window.modalInertBefore.includes(node));
            }), true);
        }
    });
});

test('the optional observer fallback supports a first load already enlarged and live resizing', async () => {
    const fs = require('node:fs'), path = require('node:path');
    const html = fs.readFileSync(path.join(__dirname, '../index.html'), 'utf8').replace('<head>', '<head><style>html { font-size: 200%; }</style>');
    await withPage({ viewport: { width: 390, height: 844 }, overrides: {
        'index.html': html.replace('</head>', '<script>window.ResizeObserver = undefined; document.documentElement.style.fontSize = "200%";</script></head>')
    } }, async page => {
        await page.waitForFunction(() => document.documentElement.hasAttribute('data-text-reflow-enlarged'));
        assertBounds(await inspect(page));
        await scale(page, 100, true); assertBounds(await inspect(page));
        await scale(page, 200, true); assertBounds(await inspect(page));
    });
});

test('without the optional module the original normal archive and buttons remain available', async () => {
    await withPage({ viewport: { width: 390, height: 844 }, overrides: { 'assets/js/modules/text-reflow.js': '' } }, async page => {
        assert.equal(await page.locator('html[data-text-reflow-ready]').count(), 0);
        assert.equal(await page.locator('.bh-text-size-probe').count(), 0);
        assertBounds(await inspect(page));
        assert.ok((await serviceFocus(page, 100, false)).every(item => !item.clipped && item.width === 180));
    });
});
