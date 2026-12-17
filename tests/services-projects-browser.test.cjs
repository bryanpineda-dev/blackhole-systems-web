const assert = require('node:assert/strict');
const { test, before, after } = require('node:test');
const { launchBrowser, openPage } = require('./helpers/browser.cjs');
const { frames, settle, scroll, measure } = require('./helpers/services-projects.cjs');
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
async function filter(page, value, method = 'click') {
    const button = page.locator('.cmd-btn[data-filter="' + value + '"]');
    if (method === 'keyboard') { await button.focus(); await page.keyboard.press('Space'); }
    else if (method === 'touch') await button.tap();
    else await button.evaluate(node => node.click());
    await page.waitForFunction(() => !document.querySelector('.dossier-grid').classList.contains('is-transitioning'));
    await frames(page);
}
function assertLayout(state, width) {
    assert.equal(state.overflow, false); assert.deepEqual(state.clipped, []); assert.deepEqual(state.overlaps, []);
    assert.equal(state.services.cards.length, 9); assert.equal(state.projects.cards.length, 24);
    assert.ok(Math.abs(state.services.headerGap - 32) < 1);
    assert.ok(state.services.cards.every(card => card.bulletLists === 0));
    assert.equal(state.projects.sameControls, true);
    if (width <= 1024) {
        assert.ok(Math.abs(state.services.headerGap - 32) < 1);
        assert.equal(state.services.cardGap, '24px');
        assert.ok(state.services.cards.every(card => card.padding === (width <= 767 ? '24px' : '30px') && Math.abs(card.descriptionToButton - (width <= 767 ? 39 : 41)) < 1));
        assert.ok(Math.abs(state.projects.headerToControls - 24) < 1);
        assert.ok(Math.abs(state.projects.controlsToGrid - 24) < 1);
        assert.ok(state.projects.filters.every(button => !button.clipped && button.height >= 56));
        assert.equal(state.projects.order, true); assert.ok(state.projects.counter.startsWith('24 / 24'));
        assert.equal(state.services.columns.split(' ').length, width >= 768 ? 2 : 1);
        assert.equal(state.projects.columns.split(' ').length, width >= 768 ? 2 : 1);
    } else {
        assert.equal(state.projects.order, false); assert.equal(state.projects.counter, '24 Projects');
        assert.ok(state.services.cards.every(card => card.padding === '30px' && card.descriptionToButton >= 40));
        assert.equal(state.services.columns.split(' ').length, 3);
        assert.equal(state.projects.columns.split(' ').length, 2);
    }
}

for (const [width, height] of [[320, 568], [390, 844], [430, 932], [768, 1024], [844, 390], [1024, 768], [1440, 900]]) {
    test(`Services/Projects retain the approved spacing and all 24 cards at ${width}x${height}`, async () => {
        await withPage({ viewport: { width, height }, isMobile: width <= 1024, hasTouch: width <= 1024 }, async page => {
            assert.equal(await page.locator('#deployments').getAttribute('data-project-layout-ready'), 'true');
            assertLayout(await measure(page), width);
            for (const value of ['featured', 'commerce', 'booking', 'content', 'corporate', 'systems', 'agency', 'lab', 'all']) {
                await filter(page, value);
                const state = await page.evaluate(value => ({
                    expected: window.BlackholeSystemsProjects.projects.filter(project => value === 'all' || project.filters.includes(value)).map(project => project.id),
                    actual: [...document.querySelectorAll('.dossier-card:not([hidden])')].map(node => node.dataset.projectId),
                    count: document.querySelector('.filter-count').textContent.trim()
                }), value);
                assert.deepEqual(state.actual, state.expected);
                if (width <= 1024) assert.ok(state.count.startsWith(state.expected.length + ' / 24'));
            }
            assert.equal(await page.locator('.dossier-card:not([hidden])').count(), 24);
        });
    });
}

test('all original project detail controls return focus and reading position after touch/Escape', async () => {
    await withPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }, async page => {
        await page.evaluate(() => document.addEventListener('click', event => {
            if (event.target.closest('[data-project-details]')) window.projectTouchActivationY = scrollY;
        }, true));
        for (const card of await page.locator('.dossier-card').all()) {
            await card.evaluate(node => scrollTo({ top: scrollY + node.getBoundingClientRect().top - 90, behavior: 'instant' })); await frames(page);
            const title = await card.locator('.d-title').textContent();
            await card.locator('[data-project-details]').tap();
            await page.waitForFunction(() => document.querySelector('[data-project-modal]').classList.contains('is-open'));
            const y = await page.evaluate(() => window.projectTouchActivationY);
            assert.equal(await page.locator('[data-project-modal-title]').textContent(), title);
            await page.keyboard.press('Escape');
            await page.waitForFunction(() => !document.querySelector('[data-project-modal]').classList.contains('is-open'));
            await frames(page); await frames(page);
            assert.ok(await card.locator('[data-project-details]').evaluate(node => document.activeElement === node));
            assert.ok(Math.abs(await page.evaluate(() => scrollY) - y) <= 1);
        }
    });
});

test('project controls keep identity, focus and selection through keyboard, touch, repeat initialization and resize', async () => {
    await withPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }, async page => {
        await page.evaluate(() => {
            window.originalProjectControls = [...document.querySelectorAll('.cmd-btn')];
            window.originalProjectCards = [...document.querySelectorAll('.dossier-card')];
            window.BlackholeSystems.initProjectLayout(); window.BlackholeSystems.initProjectLayout();
        });
        await scroll(page, '.command-base'); await filter(page, 'featured', 'keyboard');
        assert.equal(await page.locator('.dossier-card:not([hidden])').count(), 6);
        for (const viewport of [{ width: 1440, height: 900 }, { width: 768, height: 1024 }, { width: 320, height: 568 }, { width: 390, height: 844 }]) {
            await page.setViewportSize(viewport); await frames(page);
            assert.equal(await page.locator('.dossier-card:not([hidden])').count(), 6);
            assert.ok(await page.locator('.cmd-btn[data-filter="featured"]').evaluate(node => node === document.activeElement));
            assert.ok(await page.evaluate(() => [...document.querySelectorAll('.cmd-btn')].every((node, index) => node === window.originalProjectControls[index]) &&
                [...document.querySelectorAll('.dossier-card')].every((node, index) => node === window.originalProjectCards[index])));
        }
        await filter(page, 'commerce', 'touch');
        assert.equal(await page.locator('.dossier-card:not([hidden])').count(), 5);
        await filter(page, 'all', 'keyboard');
        assert.equal(await page.locator('.dossier-card:not([hidden])').count(), 24);
        assert.equal(await page.locator('.filter-count[role="status"]').count(), 1);
        assert.equal(await page.locator('.cmd-btn[aria-pressed="true"]').count(), 1);
    });
});

for (const width of [390, 1440]) test(`Services/Projects preserve the approved normal-motion composition at ${width}px`, async () => {
    await withPage({ viewport: { width, height: width === 390 ? 844 : 900 }, reducedMotion: 'no-preference', isMobile: width === 390, hasTouch: width === 390 }, async page => {
        await scroll(page, '#capabilities'); assertLayout(await measure(page), width);
        await scroll(page, '#deployments'); assertLayout(await measure(page), width);
    });
});

test('compact text reflow grows the column minimum with the font, without redesigning the original action buttons', async () => {
    await withPage({ viewport: { width: 768, height: 1024 }, isMobile: true, hasTouch: true }, async page => {
        await page.evaluate(() => { document.documentElement.style.fontSize = '200%'; }); await frames(page);
        const state = await measure(page);
        assert.equal(state.services.columns.split(' ').length, 1); assert.equal(state.projects.columns.split(' ').length, 1);
        assert.equal(state.overflow, false); assert.deepEqual(state.clipped, []);
        assert.ok(state.services.cards.every(card => card.button.width === 46));
    });
});

test('the original project archive and all 24 details remain available without the optional layout module', async () => {
    await withPage({ viewport: { width: 390, height: 844 }, overrides: { 'assets/js/modules/projects-layout.js': '' } }, async page => {
        assert.equal(await page.locator('html.has-project-layout').count(), 0);
        assert.equal(await page.locator('.deploy-layout > .command-base').count(), 1);
        assert.equal(await page.locator('.dossier-card:not([hidden])').count(), 24);
        await filter(page, 'lab'); assert.equal(await page.locator('.dossier-card:not([hidden])').count(), 2);
        await filter(page, 'all'); assert.equal(await page.locator('.dossier-card:not([hidden])').count(), 24);
        assert.equal((await measure(page)).projects.order, false);
    });
});
