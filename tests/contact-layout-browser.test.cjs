const assert = require('node:assert/strict');
const { test, before, after } = require('node:test');
const { launchBrowser, openPage } = require('./helpers/browser.cjs');
const { frames, scroll, revealed, measure, assertLayout } = require('./helpers/contact-layout.cjs');

let browser;
before(async () => { browser = await launchBrowser(); });
after(async () => { await browser?.close(); });

async function withPage(options, run) {
    const session = await openPage(browser, options), writes = [];
    session.page.on('request', r => { if (r.method() !== 'GET') writes.push(r.url()); });
    try {
        await session.page.locator('#page-loader').waitFor({ state: 'detached' }); await session.page.evaluate(() => document.fonts.ready);
        await session.page.bringToFront(); await run(session.page);
        assert.deepEqual(session.errors, []); assert.deepEqual(writes, []);
    } finally { await session.context.close(); }
}

for (const viewport of [{ width: 320, height: 568 }, { width: 390, height: 844 }, { width: 768, height: 1024 },
    { width: 844, height: 390 }, { width: 1024, height: 768 }, { width: 1440, height: 900 }]) {
    test(`Contact preserves its approved order and accumulated spacing at ${viewport.width}x${viewport.height}`, async () => {
        await withPage({ viewport, isMobile: viewport.width <= 1024, hasTouch: viewport.width <= 1024 }, async page => {
            assert.equal(await page.locator('#contact').getAttribute('data-contact-layout-ready'), 'true');
            assert.equal(await page.locator('html.contact-prototype').count(), 0);
            assertLayout(await measure(page), viewport.width <= 1024);
        });
    });
}

test('Contact keeps the same form, process, draft, attributes and focus across resizes and keyboard navigation', async () => {
    await withPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }, async page => {
        await page.locator('.hero-actions a[href="#contact"]').click(); await frames(page);
        await page.waitForFunction(() => Math.abs(scrollY - (document.querySelector('#contact').getBoundingClientRect().top + scrollY)) <= 2);
        const field = await page.locator('#firstName').boundingBox(); assert.ok(field.y >= 0 && field.y + field.height <= 844);
        const original = await measure(page);
        await page.evaluate(() => {
            window.originalContactForm = document.querySelector('#contact form');
            window.originalContactProcess = document.querySelector('#contact .launch-process-panel');
            window.BlackholeSystems.initContactLayout(); window.BlackholeSystems.initContactLayout();
        });
        for (const [id, value] of Object.entries({ firstName: 'Local QA', lastName: 'Draft', email: 'layout@example.invalid', message: 'Unsent private test draft.' })) await page.locator('#' + id).fill(value);
        await page.locator('#optionalRange').selectOption('Budget to be defined');
        const payload = () => page.locator('#contact form').evaluate(form => Object.fromEntries(new FormData(form)));
        const draft = await payload(); await page.locator('#firstName').focus();
        for (const viewport of [{ width: 1440, height: 900 }, { width: 320, height: 568 }, { width: 1024, height: 768 }, { width: 390, height: 844 }]) {
            await page.setViewportSize(viewport); await frames(page);
            await page.waitForFunction(compact => document.querySelector('.contact-process-stage').hidden === !compact, viewport.width <= 1024);
            assert.deepEqual(await payload(), draft);
            assert.equal(await page.locator('#firstName').evaluate(e => e === document.activeElement), true);
            assert.equal(await page.evaluate(() => document.querySelector('#contact form') === window.originalContactForm &&
                document.querySelector('#contact .launch-process-panel') === window.originalContactProcess), true);
            const current = await measure(page); assertLayout(current, viewport.width <= 1024);
            assert.deepEqual(current.fields, original.fields); assert.deepEqual(current.endpoints, original.endpoints);
        }
        assert.equal(await page.locator('.contact-process-stage').count(), 1);
        for (const id of ['lastName','email','whatsapp','projectType','optionalRange','message','formSubmitBtn']) {
            await page.keyboard.press('Tab'); await frames(page);
            assert.equal(await page.evaluate(() => document.activeElement.id), id);
            if (id !== 'formSubmitBtn') {
                const clearance = await page.locator('#' + id).evaluate(e => e.closest('.form-group').getBoundingClientRect().top - document.querySelector('.site-header').getBoundingClientRect().bottom);
                assert.ok(clearance >= 4, 'focused field label stays clear of the header');
            }
        }
    });
});

for (const viewport of [{ width: 390, height: 844 }, { width: 1440, height: 900 }]) {
    test(`Contact preserves normal motion and desktop restoration at ${viewport.width}px`, async () => {
        await withPage({ viewport, reducedMotion: 'no-preference', isMobile: viewport.width === 390, hasTouch: viewport.width === 390 }, async page => {
            const top = await page.locator('#contact').evaluate(e => e.getBoundingClientRect().top + scrollY);
            await scroll(page, top - 80); await revealed(page, '.launch-console'); await revealed(page, '#contact .glass-form');
            assertLayout(await measure(page), viewport.width <= 1024);
            if (viewport.width === 390) {
                const stage = await page.locator('.contact-process-stage').evaluate(e => e.getBoundingClientRect().top + scrollY);
                await scroll(page, stage - 140); await revealed(page, '.contact-process-stage');
                assert.equal(await page.locator('.contact-process-stage').getAttribute('data-reveal'), 'fade-up');
                await scroll(page, 0); await page.waitForFunction(() => !document.querySelector('.contact-process-stage').classList.contains('is-revealed'));
                await scroll(page, stage - 140); await revealed(page, '.contact-process-stage');
            } else {
                assert.equal(await page.locator('.contact-process-stage').evaluate(e => e.hidden), true);
                assert.equal(await page.locator('.launch-console .launch-process-panel').count(), 1);
            }
        });
    });
}

test('Contact retains its original usable layout and form if the optional layout module is missing', async () => {
    await withPage({ viewport: { width: 390, height: 844 }, overrides: { 'assets/js/modules/contact-layout.js': '' } }, async page => {
        assert.equal(await page.locator('html.has-contact-layout').count(), 0);
        assert.equal(await page.locator('.contact-process-stage').count(), 0);
        assert.equal(await page.locator('.launch-console .launch-process-panel').count(), 1);
        assert.equal(await page.locator('#contact form').count(), 1);
        assert.equal(await page.locator('#formSubmitBtn').isDisabled(), false);
        assert.ok((await measure(page)).firstFieldOffset > 900);
    });
});
