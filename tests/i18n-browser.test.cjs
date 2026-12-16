const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const { test, before, after } = require('node:test');
const { createHash } = require('node:crypto');
const sharp = require('sharp');
const { launchBrowser, openPage, origin, read } = require('./helpers/browser.cjs');
const { frames, settle, enlarge, inspect } = require('./helpers/locales.cjs');
const cases = [
    ['landing', 'en', '/'], ['landing', 'es', '/es/'],
    ['qr', 'en', '/tools/blackhole-qr/'], ['qr', 'es', '/es/herramientas/generador-qr/']
];
const views = [[320, 740], [390, 844], [768, 1024], [1100, 900], [1440, 900]];
const captureDirectory = process.env.BH_LOCALE_CAPTURES;
const measurements = [], qrHashes = new Map();
let browser;
before(async () => { browser = await launchBrowser(); if (captureDirectory) await fs.mkdir(captureDirectory, { recursive: true }); });
after(async () => { await browser?.close(); if (captureDirectory) await fs.writeFile(path.join(captureDirectory, 'measurements.json'), JSON.stringify(measurements, null, 2) + '\n'); });

for (const [type, language, url] of cases) {
    test(`${type}/${language}: five viewports retain readable content, all projects and 200% text reflow`, async () => {
        const session = await openPage(browser, { url });
        try {
            await settle(session.page);
            for (const [width, height] of views) {
                await enlarge(session.page, 100); await session.page.setViewportSize({ width, height }); await frames(session.page);
                for (const percent of [100, 200]) {
                    await enlarge(session.page, percent); await session.page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' })); await frames(session.page);
                    const state = await inspect(session.page); measurements.push({ type, language, width, percent, ...state });
                    assert.equal(state.overflow, false); assert.deepEqual(state.issues, []);
                    if (type === 'landing') {
                        assert.equal(state.projects, 24); assert.equal(new Set(state.ids).size, 24);
                        if (percent === 100) assert.deepEqual(state.gaps, { titleToCopy: width <= 768 ? 18 : 15, copyToActions: width <= 768 ? 22 : 62 });
                    } else {
                        assert.equal(state.qr, 1);
                        if (percent === 200 && width <= 600) assert.ok(state.qrLogo >= 149);
                    }
                    if (captureDirectory && [390, 768, 1440].includes(width)) await session.page.screenshot({ path: path.join(captureDirectory, `${type}-${language}-${width}-${percent}.webp`), type: 'webp', animations: 'disabled' });
                }
            }
            assert.deepEqual(session.errors, []);
        } finally { await session.context.close(); }
    });
    test(`${type}/${language}: keyboard language change keeps dirty content on cancel and navigates to the equivalent`, async () => {
        const session = await openPage(browser, { url, viewport: { width: 390, height: 844 } });
        const page = session.page;
        try {
            await settle(page);
            const next = language === 'en' ? 'es' : 'en';
            if (type === 'landing') {
                await page.locator('[name="firstName"]').fill('Prueba local'); await page.locator('.mobile-nav-toggle').click();
                await page.waitForFunction(() => document.activeElement.closest('.mobile-command-menu'));
            } else await page.locator('[data-qr-url]').fill('https://example.invalid/prueba');
            const link = page.locator((type === 'landing' ? '.mobile-command-language ' : '.qr-tool-nav ') + '.locale-switch a[hreflang="' + next + '"]');
            await link.focus(); page.once('dialog', dialog => dialog.dismiss()); await page.keyboard.press('Enter');
            assert.equal(page.url(), origin + url);
            assert.ok(await link.evaluate(node => node === document.activeElement));
            if (type === 'landing') assert.ok(await page.locator('.site-header').evaluate(node => node.classList.contains('menu-open')));
            page.once('dialog', dialog => dialog.accept()); await page.keyboard.press('Enter');
            const target = cases.find(item => item[0] === type && item[1] === next)[2];
            await page.waitForURL(origin + target); await settle(page);
            assert.equal(await page.locator('html').getAttribute('lang'), next);
            assert.deepEqual(session.errors, []);
        } finally { await session.context.close(); }
    });
}
for (const language of ['en', 'es']) {
    test(`${language}: static cards hydrate without replacement and all 24 detail dialogs stay localized`, async () => {
        const session = await openPage(browser, { url: language === 'es' ? '/es/' : '/', overrides: { 'assets/js/app.js': '' } });
        const page = session.page;
        try {
            await page.evaluate(() => { window.firstStaticCard = document.querySelector('.dossier-card'); window.BlackholeSystems.initPageLoader(); window.BlackholeSystems.initProjectFilter(); });
            await settle(page);
            assert.ok(await page.evaluate(() => window.firstStaticCard === document.querySelector('.dossier-card')));
            const ids = await page.locator('.dossier-card').evaluateAll(nodes => nodes.map(node => node.dataset.projectId));
            assert.equal(ids.length, 24);
            for (const id of ids) {
                await page.locator('[data-project-details="' + id + '"]').click();
                const modal = page.locator('[data-project-modal]');
                const title = await modal.locator('[data-project-modal-title]').textContent();
                assert.equal(title, await page.evaluate(id => window.BlackholeSystemsProjects.projects.find(record => record.id === id).name, id));
                assert.ok((await modal.textContent()).includes(language === 'es' ? 'Trabajo realizado' : 'Work Delivered'));
                await page.keyboard.press('Escape');
            }
            assert.deepEqual(session.errors, []);
        } finally { await session.context.close(); }
    });
    test(`${language}: quote validation and responses preserve the real API contract without network delivery`, async () => {
        const session = await openPage(browser, { url: language === 'es' ? '/es/' : '/' });
        const page = session.page; let status = 422; const payloads = [];
        try {
            await settle(page);
            await page.route('https://admin.blackholesys.com/api/leads', route => {
                payloads.push(route.request().postData());
                return route.fulfill({ status, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': origin }, body: JSON.stringify({ ok: status === 200, message: 'Server response in English' }) });
            });
            await page.locator('[name="firstName"]').fill('Prueba'); await page.locator('[name="lastName"]').fill('Local');
            await page.locator('[name="email"]').fill('qa@example.invalid'); await page.locator('[name="message"]').fill('Datos ficticios: prueba de contrato, sin envio real.');
            await page.locator('[name="projectType"]').selectOption({ index: 1 });
            for (status of [422, 429]) {
                await page.locator('#formSubmitBtn').click();
                await page.waitForFunction(() => document.querySelector('[data-form-status]').dataset.status === 'error');
                assert.equal(await page.locator('[name="firstName"]').inputValue(), 'Prueba');
                if (language === 'es') assert.ok(!(await page.locator('[data-form-status]').textContent()).includes('Server response'));
            }
            status = 200; await page.locator('#formSubmitBtn').click();
            await page.waitForFunction(() => document.querySelector('[data-form-status]').dataset.status === 'success');
            assert.equal(await page.locator('[name="firstName"]').inputValue(), '');
            const receipt = await page.locator('[data-form-status]').textContent();
            assert.ok(receipt.includes('Blackhole Systems'));
            assert.ok(!receipt.includes('Server response'));
            assert.equal(payloads.length, 3);
            for (const payload of payloads) for (const key of ['name', 'project_type', 'budget_range', 'brief', 'lead_channel', 'source_page']) assert.ok(payload.includes('name="' + key + '"'));
            assert.ok(payloads[0].includes('blackhole-web-quote'));
            assert.deepEqual(session.errors, []);
        } finally { await session.context.close(); }
    });
    test(`${language}: QR payloads and full-size PNG/SVG downloads are language independent`, async () => {
        const session = await openPage(browser, { url: language === 'es' ? '/es/herramientas/generador-qr/' : '/tools/blackhole-qr/' });
        const page = session.page;
        try {
            await settle(page);
            for (const type of ['url', 'text', 'whatsapp', 'wifi']) {
                await page.locator('[data-qr-type="' + type + '"]').click(); await page.waitForTimeout(120);
                const svg = await page.locator('[data-qr-preview] svg').evaluate(node => node.outerHTML);
                const hash = createHash('sha256').update(await sharp(Buffer.from(svg)).png().toBuffer()).digest('hex');
                if (language === 'en') qrHashes.set(type, hash); else assert.equal(hash, qrHashes.get(type));
            }
            for (const extension of ['png', 'svg']) {
                const pending = page.waitForEvent('download'); await page.locator('[data-qr-download="' + extension + '"]').click();
                const download = await pending; assert.equal(await download.failure(), null); assert.ok(download.suggestedFilename().endsWith('.' + extension));
            }
            assert.deepEqual(session.errors, []);
        } finally { await session.context.close(); }
    });
    test(`${language}: newsletter drafts stay localized and readable at 200% without opening a mail client`, async () => {
        const file = 'assets/js/modules/forms/newsletter-form.js';
        const original = await read(file);
        assert.ok(original.includes('window.location.href = `mailto:'));
        const fixture = original.replace('window.location.href = `mailto:', 'window.localNewsletterDraft = `mailto:');
        const session = await openPage(browser, { url: language === 'es' ? '/es/' : '/', viewport: { width: 320, height: 740 }, overrides: { [file]: fixture } });
        try {
            const page = session.page; await settle(page); await enlarge(page, 200);
            await page.locator('#newsletterEmail').fill('qa@example.invalid'); await page.locator('[data-newsletter-submit]').click();
            const draft = new URL(await page.evaluate(() => window.localNewsletterDraft));
            assert.equal(draft.pathname, 'info@blackholesys.com');
            assert.ok(draft.searchParams.get('body').includes('qa@example.invalid'));
            assert.equal(draft.searchParams.get('subject'), language === 'es' ? await page.evaluate(() => window.BlackholeSystems.localeMessages.es['newsletter.subject']) : 'Signal Log subscription');
            assert.deepEqual((await inspect(page)).issues, []);
            assert.deepEqual(session.errors, []);
        } finally { await session.context.close(); }
    });
}
test('Spanish initial HTML remains readable without JavaScript', async () => {
    for (const url of ['/es/', '/es/herramientas/generador-qr/']) {
        const session = await openPage(browser, { url, javaScriptEnabled: false });
        try {
            assert.equal(await session.page.locator('html').getAttribute('lang'), 'es');
            assert.ok(await session.page.locator('h1').textContent());
            if (url === '/es/') assert.equal(await session.page.locator('.dossier-card').count(), 24);
        } finally { await session.context.close(); }
    }
});
