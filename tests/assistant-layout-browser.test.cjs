const assert = require('node:assert/strict');
const { test, before, after } = require('node:test');
const { launchBrowser, openPage, read } = require('./helpers/browser.cjs');

let browser;
before(async () => { browser = await launchBrowser(); });
after(async () => { await browser?.close(); });

async function withPage(options, run) {
    const session = await openPage(browser, options);
    try {
        await session.page.locator('#page-loader').waitFor({ state: 'detached' });
        await session.page.evaluate(() => document.fonts.ready);
        await run(session.page);
        assert.deepEqual(session.errors, []);
    } finally { await session.context.close(); }
}

async function settle(page) {
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
}

async function scroll(page, top) {
    await page.evaluate(top => scrollTo({ top, behavior: 'instant' }), top);
    await settle(page);
}

async function openPanel(page) {
    await page.locator('[data-assistant-toggle]').click();
    await page.waitForFunction(() => document.activeElement.matches('[data-assistant-close]') &&
        getComputedStyle(document.querySelector('[data-assistant-panel]')).transform === 'matrix(1, 0, 0, 1, 0, 0)');
}

const inspectReadingArea = page => page.evaluate(() => {
    const controls = [...document.querySelectorAll('.assistant-floating-btn')]
        .filter(e => e.checkVisibility() && getComputedStyle(e).visibility === 'visible')
        .map(e => e.getBoundingClientRect());
    const band = document.querySelector('.site-header').getBoundingClientRect().bottom + 8;
    const hit = (r, b) => {
        const left = Math.max(0, r.left), right = Math.min(innerWidth, r.right);
        const top = Math.max(band, r.top), bottom = Math.min(innerHeight, r.bottom);
        if (left >= right || top >= bottom) return false;
        const cx = b.left + b.width / 2, cy = b.top + b.height / 2;
        const x = Math.max(left, Math.min(right, cx)), y = Math.max(top, Math.min(bottom, cy));
        return (cx - x) ** 2 + (cy - y) ** 2 < (b.width / 2) ** 2;
    };
    const words = [], fields = [];
    for (const area of document.querySelectorAll('#about .about-content-left, #contact .contact-info, #contact form')) {
        const walker = document.createTreeWalker(area, NodeFilter.SHOW_TEXT);
        let node;
        while ((node = walker.nextNode())) {
            if (!node.parentElement.checkVisibility() || node.parentElement.closest('svg,script,style,[aria-hidden="true"],.sr-only')) continue;
            for (const match of node.textContent.matchAll(/\S+/g)) {
                const range = document.createRange();
                range.setStart(node, match.index); range.setEnd(node, match.index + match[0].length);
                if ([...range.getClientRects()].some(r => controls.some(b => hit(r, b)))) words.push(match[0]);
            }
        }
    }
    for (const e of document.querySelectorAll('#contact input:not(.form-honeypot), #contact select, #contact textarea, #contact button')) {
        if (e.checkVisibility() && controls.some(b => hit(e.getBoundingClientRect(), b))) fields.push(e.id || e.name);
    }
    return { words, fields, controls: controls.length, scrollWidth: document.documentElement.scrollWidth };
});

for (const viewport of [{ width: 320, height: 568 }, { width: 390, height: 844 }, { width: 768, height: 1024 },
    { width: 844, height: 390 }, { width: 1024, height: 768 }, { width: 1440, height: 900 }]) {
    test(`contact controls stay out of reading text and fields at ${viewport.width}x${viewport.height}`, async () => {
        const compact = viewport.width <= 1024;
        await withPage({ viewport, isMobile: compact, hasTouch: compact }, async page => {
            assert.equal(await page.locator('html').evaluate(e => e.classList.contains('has-header-assistant')), compact);
            assert.equal(await page.locator('.header-container [data-floating-assistant]').count(), compact ? 1 : 0);
            assert.equal(await page.locator('.assistant-header .assistant-whatsapp').count(), compact ? 1 : 0);
            if (compact) {
                const boxes = await page.evaluate(() => {
                    const r = s => document.querySelector(s).getBoundingClientRect().toJSON();
                    return { logo: r('.logo-full'), bot: r('[data-assistant-toggle]'), menu: r('.mobile-nav-toggle') };
                });
                assert.equal(boxes.bot.width, 44);
                assert.ok(boxes.logo.right + 4 <= boxes.bot.left && boxes.bot.right + 4 <= boxes.menu.left);
            } else {
                assert.equal(await page.locator('.assistant-floating-actions .assistant-floating-btn').count(), 2);
                assert.equal(await page.locator('.floating-assistant').evaluate(e => getComputedStyle(e).position), 'fixed');
                assert.equal(await page.locator('[data-assistant-toggle]').evaluate(e => e.getBoundingClientRect().width), 58);
            }
            const points = await page.evaluate(height => ['#about .lead-text', '#about .sub-text', '#about .sci-fi-bullets', '#firstName', '#email', '#message', '#formSubmitBtn'].map(selector =>
                Math.max(0, document.querySelector(selector).getBoundingClientRect().top + scrollY - (height - 130))), viewport.height);
            for (const point of points) {
                await scroll(page, point);
                const result = await inspectReadingArea(page);
                assert.ok(result.scrollWidth <= viewport.width);
                assert.deepEqual(result.words, [], 'no circular controls over reading text');
                assert.deepEqual(result.fields, [], 'no circular controls over form targets');
                assert.equal(result.controls, compact ? 1 : 2);
            }
            if (!compact) return;
            await scroll(page, 0);
            await page.locator('[data-assistant-toggle]').focus();
            await page.keyboard.press('Tab');
            assert.equal(await page.locator('.mobile-nav-toggle').evaluate(e => e === document.activeElement), true);
            await page.keyboard.press('Shift+Tab');
            await page.keyboard.press('Enter');
            await page.waitForFunction(() => document.activeElement.matches('[data-assistant-close]') &&
                getComputedStyle(document.querySelector('[data-assistant-panel]')).transform === 'matrix(1, 0, 0, 1, 0, 0)');
            const panel = await page.locator('[data-assistant-panel]').evaluate(e => {
                const r = e.getBoundingClientRect();
                const whatsapp = e.querySelector('.assistant-whatsapp').getBoundingClientRect();
                const close = e.querySelector('.assistant-close').getBoundingClientRect();
                const text = [...e.querySelectorAll('.assistant-title, .assistant-status')].flatMap(e => {
                    const range = document.createRange(); range.selectNodeContents(e);
                    return [...range.getClientRects()].filter(r => r.width > 0).map(r => r.right);
                });
                return { rect: r.toJSON(), messages: e.querySelector('.assistant-messages').clientHeight,
                    controlsFit: whatsapp.right + 4 <= close.left && close.right <= r.right,
                    textFits: text.every(right => right + 4 <= whatsapp.left) };
            });
            assert.ok(panel.rect.left >= 0 && panel.rect.right <= viewport.width && panel.rect.top >= 0 && panel.rect.bottom <= viewport.height);
            assert.ok(panel.messages >= 80 && panel.controlsFit && panel.textFits);
            await page.keyboard.press('Escape');
            assert.equal(await page.locator('[data-assistant-toggle]').evaluate(e => e === document.activeElement), true);
            await page.locator('.mobile-nav-toggle').click();
            assert.equal(await page.locator('.floating-assistant').evaluate(e => getComputedStyle(e).visibility), 'hidden');
            await page.keyboard.press('Escape');
        });
    });
}

test('layout mounts once and restores the same controls, conversation and focus across breakpoints', async () => {
    await withPage({ viewport: { width: 390, height: 844 } }, async page => {
        await page.evaluate(() => {
            window.layoutWidget = document.querySelector('[data-floating-assistant]');
            window.layoutWhatsApp = document.querySelector('.assistant-whatsapp');
            window.BlackholeSystems.initFloatingAssistant();
            window.BlackholeSystems.initFloatingAssistant();
        });
        await openPanel(page);
        await page.locator('[data-assistant-input]').fill('I need a booking system');
        await page.locator('[data-assistant-input]').press('Enter');
        await page.waitForFunction(() => document.querySelector('[data-assistant-form]').getAttribute('aria-busy') === 'false');
        assert.equal(await page.locator('.assistant-message.user').count(), 1);
        const href = await page.locator('.assistant-whatsapp').getAttribute('href');
        assert.ok(new URL(href).searchParams.get('text').includes('I need a booking system'));
        await page.locator('[data-assistant-input]').fill('Keep this unsent draft');
        for (const viewport of [{ width: 1440, height: 900 }, { width: 320, height: 568 }, { width: 1024, height: 768 }, { width: 1440, height: 900 }]) {
            await page.setViewportSize(viewport);
            await page.waitForFunction(compact => document.documentElement.classList.contains('has-header-assistant') === compact, viewport.width <= 1024);
            assert.equal(await page.locator('.assistant-header .assistant-whatsapp').count(), viewport.width <= 1024 ? 1 : 0);
            assert.equal(await page.locator('[data-assistant-input]').inputValue(), 'Keep this unsent draft');
            assert.equal(await page.locator('.assistant-whatsapp').getAttribute('href'), href);
            assert.equal(await page.evaluate(() => document.querySelector('[data-floating-assistant]') === window.layoutWidget && document.querySelector('.assistant-whatsapp') === window.layoutWhatsApp), true);
        }
    });
});

test('footer transitions and keyboard focus keep the panel and focused form label visible', async () => {
    await withPage({ viewport: { width: 390, height: 844 } }, async page => {
        await openPanel(page);
        await page.locator('[data-assistant-input]').fill('Local draft retained at footer');
        const footer = await page.locator('footer').evaluate(e => e.getBoundingClientRect().top + scrollY);
        await scroll(page, footer);
        await page.waitForFunction(() => document.querySelector('.site-header').classList.contains('in-footer-zone'));
        assert.equal(await page.locator('.site-header').evaluate(e => getComputedStyle(e).opacity), '1');
        const panel = await page.locator('[data-assistant-panel]').boundingBox();
        assert.ok(panel.y >= 0 && panel.y + panel.height <= 844);
        assert.equal(await page.locator('[data-assistant-input]').inputValue(), 'Local draft retained at footer');
        await page.keyboard.press('Escape');
        assert.equal(await page.locator('[data-assistant-toggle]').evaluate(e => e === document.activeElement), true);
        await page.keyboard.press('Tab');
        assert.equal(await page.locator('.mobile-nav-toggle').evaluate(e => e === document.activeElement), true);
        await page.locator('.footer-logo').focus();
        await page.waitForFunction(() => getComputedStyle(document.querySelector('.site-header')).opacity === '0');
        assert.equal(await page.locator('.floating-assistant').evaluate(e => getComputedStyle(e).visibility), 'hidden');
        await page.locator('#email').evaluate(e => {
            e.blur(); scrollTo({ top: e.getBoundingClientRect().top + scrollY - 40, behavior: 'instant' }); e.focus();
        });
        await settle(page);
        const group = await page.locator('#email').evaluate(e => ({ top: e.closest('.form-group').getBoundingClientRect().top,
            header: document.querySelector('.site-header').getBoundingClientRect().bottom }));
        assert.ok(group.top >= group.header + 4);
        await page.waitForTimeout(700);
        await page.mouse.move(0, 0);
        await page.waitForFunction(() => {
            const transform = getComputedStyle(document.querySelector('[data-assistant-toggle]')).transform;
            return transform === 'none' || transform === 'matrix(1, 0, 0, 1, 0, 0)';
        });
        const delta = await page.evaluate(() => {
            const bot = document.querySelector('[data-assistant-toggle]').getBoundingClientRect();
            const menu = document.querySelector('.mobile-nav-toggle').getBoundingClientRect();
            return Math.abs(bot.top - menu.top - (menu.height - bot.height) / 2);
        });
        assert.ok(delta <= 1);
    });
});

test('launcher hover preserves its original scale and lift without moving the header anchor', async () => {
    await withPage({ viewport: { width: 390, height: 844 } }, async page => {
        const rect = () => page.locator('[data-floating-assistant]').evaluate(e => e.getBoundingClientRect().toJSON());
        const before = await rect();
        await page.locator('[data-assistant-toggle]').hover();
        await page.waitForFunction(() => {
            const matrix = new DOMMatrix(getComputedStyle(document.querySelector('[data-assistant-toggle]')).transform);
            return Math.abs(matrix.a - 1.03) < .001 && Math.abs(matrix.m42 + 2) < .01;
        });
        assert.deepEqual(await rect(), before);
        await page.mouse.move(0, 0);
        await page.waitForFunction(() => {
            const transform = getComputedStyle(document.querySelector('[data-assistant-toggle]')).transform;
            return transform === 'none' || transform === 'matrix(1, 0, 0, 1, 0, 0)';
        });
        const delta = await page.evaluate(() => {
            const bot = document.querySelector('[data-assistant-toggle]').getBoundingClientRect();
            const menu = document.querySelector('.mobile-nav-toggle').getBoundingClientRect();
            return Math.abs(bot.top - menu.top - (menu.height - bot.height) / 2);
        });
        assert.ok(delta <= 1);
    });
});

test('a missing layout module keeps direct contact and can recover without rebuilding the chat', async () => {
    const file = 'assets/js/modules/assistant/assistant-layout.js';
    await withPage({ viewport: { width: 390, height: 844 }, overrides: { [file]: '' } }, async page => {
        assert.equal(await page.locator('html.has-header-assistant').count(), 0);
        assert.equal(await page.locator('.assistant-floating-actions .assistant-floating-btn').count(), 2);
        await openPanel(page);
        await page.locator('[data-assistant-input]').fill('I need a website');
        await page.locator('[data-assistant-input]').press('Enter');
        await page.waitForFunction(() => document.querySelector('[data-assistant-form]').getAttribute('aria-busy') === 'false');
        await page.locator('[data-assistant-input]').fill('Keep this draft during recovery');
        const layout = () => page.evaluate(() => [...document.querySelectorAll('main > section, footer')].map(e => ({ top: e.getBoundingClientRect().top + scrollY, height: e.offsetHeight, width: e.offsetWidth })));
        const before = await layout();
        await page.addScriptTag({ content: await read(file) });
        await page.evaluate(() => window.BlackholeSystems.initFloatingAssistant());
        assert.equal(await page.locator('.header-container [data-floating-assistant]').count(), 1);
        assert.equal(await page.locator('[data-assistant-input]').inputValue(), 'Keep this draft during recovery');
        assert.equal(await page.locator('.assistant-message.user').count(), 1);
        assert.deepEqual(await layout(), before);
    });
});

test('an unavailable mobile navigation target leaves the original assistant usable', async () => {
    const html = (await read('index.html')).replace('class="mobile-nav-toggle"', 'class="mobile-nav-unavailable"');
    await withPage({ viewport: { width: 390, height: 844 }, overrides: { 'index.html': html } }, async page => {
        assert.equal(await page.locator('html.has-header-assistant').count(), 0);
        assert.equal(await page.locator('.assistant-floating-actions .assistant-floating-btn').count(), 2);
        await openPanel(page);
        assert.equal(await page.locator('[data-assistant-input]').isEnabled(), true);
    });
});
