const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const { test, before, after } = require('node:test');
const { launchBrowser, openPage, read } = require('./helpers/browser.cjs');
const { frames, screenshot } = require('./helpers/services-projects.cjs');
let browser;
before(async () => { browser = await launchBrowser(); });
after(async () => { await browser?.close(); });
async function withPage(options, run) {
    const session = await openPage(browser, { url: '/tools/blackhole-qr/', ...options });
    const writes = [];
    session.page.on('request', request => { if (request.method() !== 'GET') writes.push(request.url()); });
    try {
        await session.page.locator('#page-loader').waitFor({ state: 'detached' });
        await session.page.evaluate(() => document.fonts.ready);
        await session.page.locator('[data-qr-preview] svg').waitFor();
        await run(session.page);
        assert.deepEqual(session.errors, []); assert.deepEqual(writes, []);
    } finally { await session.context.close(); }
}
async function geometry(page) {
    return page.evaluate(() => {
        const box = selector => document.querySelector(selector).getBoundingClientRect().toJSON();
        const issues = [];
        for (const node of document.querySelectorAll('.qr-type-tab, .qr-download-actions button, .qr-advanced summary, .qr-output-meta strong')) {
            const rect = node.getBoundingClientRect(), range = document.createRange(); range.selectNodeContents(node);
            if ([...range.getClientRects()].some(r => r.left < rect.left - 1 || r.right > rect.right + 1 || r.top < rect.top - 1 || r.bottom > rect.bottom + 1)) issues.push(node.textContent.trim());
        }
        return { issues, overflow: document.documentElement.scrollWidth > innerWidth,
            protrusions: [...document.querySelectorAll('body *')].filter(node => {
                const rect = node.getBoundingClientRect(); return rect.width && (rect.left < -1 || rect.right > innerWidth + 1);
            }).slice(0, 20).map(node => ({ tag: node.tagName, class: node.className?.baseVal ?? node.className, width: node.getBoundingClientRect().width, left: node.getBoundingClientRect().left })),
            builder: box('.qr-builder'), preview: box('.qr-preview-panel'), advanced: box('.qr-advanced'), url: box('[data-qr-url]'),
            children: [...document.querySelector('[data-qr-form]').children].map(node => [...node.classList].filter(name => name.startsWith('qr-')).join(' ')),
            owned: [...document.querySelectorAll('[data-qr-form] input, [data-qr-form] textarea, [data-qr-form] select, [data-qr-form] button')].every(node => node.form === document.querySelector('[data-qr-form]')) };
    });
}
for (const [width, height] of [[320, 568], [390, 844], [768, 1024], [844, 390], [1440, 900]]) {
    test(`QR content, preview and advanced settings keep their reading order at ${width}x${height}`, async () => {
        await withPage({ viewport: { width, height } }, async page => {
            await frames(page);
            const state = await geometry(page);
            assert.equal(state.overflow, false); assert.deepEqual(state.issues, []); assert.equal(state.owned, true);
            assert.deepEqual(state.children, ['qr-panel qr-builder', 'qr-panel qr-preview-panel', 'qr-panel qr-advanced']);
            assert.equal(await page.locator('form').count(), 1);
            assert.equal(await page.locator('.qr-advanced').getAttribute('open'), null);
            if (width <= 1080) {
                assert.ok(state.preview.top >= state.builder.bottom);
                assert.ok(state.advanced.top >= state.preview.bottom);
                assert.ok(state.preview.top - state.builder.bottom <= 33);
                const languageRow = width <= 600 ? 56 : 0;
                if (height >= 568) assert.ok(state.url.bottom <= height + 100 + languageRow, `URL reachable with the reserved language row: ${state.url.bottom}`);
            } else assert.ok(state.advanced.top - state.builder.bottom <= 33);
            if (process.env.BLACKHOLE_QA_DIR && [390, 1440].includes(width)) {
                await screenshot(page, path.join(process.env.BLACKHOLE_QA_DIR, `qr-flow-${width}.png`));
                await page.locator('.qr-preview-panel').scrollIntoViewIfNeeded(); await frames(page);
                await screenshot(page, path.join(process.env.BLACKHOLE_QA_DIR, `qr-output-${width}.png`));
            }
            await page.evaluate(() => { document.documentElement.style.fontSize = '200%'; }); await frames(page);
            const enlarged = await geometry(page);
            assert.equal(enlarged.overflow, false, JSON.stringify(enlarged.protrusions)); assert.deepEqual(enlarged.issues, []);
            await page.locator('.qr-advanced summary').focus(); await page.keyboard.press('Enter');
            assert.equal(await page.locator('.qr-advanced').evaluate(node => node.open), true);
            await page.keyboard.press('Enter');
            assert.equal(await page.locator('.qr-advanced').evaluate(node => node.open), false);
        });
    });
}
test('all payloads, advanced controls, local logo and full-size PNG/SVG exports still work', async () => {
    const enginePath = 'assets/js/tools/qr-studio.js';
    const observation = `window.QRCodeStyling = class extends window.QRCodeStyling {
        constructor(options) { super(options); window.qrObserved = options; }
        update(options) { super.update(options); window.qrObserved = options; }
    };\n`;
    await withPage({ viewport: { width: 390, height: 844 }, overrides: { [enginePath]: observation + await read(enginePath) } }, async page => {
        const payload = expected => page.waitForFunction(expected => window.qrObserved.data === expected, expected);
        await page.locator('[data-qr-url]').fill('example.invalid/shop'); await payload('https://example.invalid/shop');
        await page.locator('[data-qr-type="text"]').click();
        await page.locator('[data-qr-text]').fill('Private QR test'); await payload('Private QR test');
        await page.locator('[data-qr-type="whatsapp"]').click();
        await page.locator('[data-qr-whatsapp-phone]').fill('+506 8888-0000');
        await page.locator('[data-qr-whatsapp-message]').fill('Hola & gracias');
        await payload('https://wa.me/50688880000?text=Hola%20%26%20gracias');
        await page.locator('[data-qr-type="wifi"]').click();
        await page.locator('[data-qr-wifi-ssid]').fill('QA;Guest');
        await page.locator('[data-qr-wifi-password]').fill('test:123');
        await page.locator('[data-qr-wifi-hidden]').check();
        await payload('WIFI:T:WPA;S:QA\\;Guest;P:test\\:123;H:true;;');
        await page.locator('[data-qr-wifi-security]').selectOption('nopass');
        await payload('WIFI:T:nopass;S:QA\\;Guest;H:true;;');
        await page.locator('.qr-advanced summary').click();
        await page.locator('[data-qr-preset="classic"]').click();
        assert.equal(await page.locator('[data-qr-color]').inputValue(), '#05070c');
        await page.locator('[data-qr-size]').fill('440');
        await page.locator('[data-qr-margin]').fill('16');
        await page.waitForFunction(() => document.querySelector('[data-qr-size-value]').textContent === '440px' && window.qrObserved.margin === 16);
        await page.locator('[data-qr-logo]').setInputFiles({ name: 'qa.svg', mimeType: 'image/svg+xml', buffer: Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40"><rect width="40" height="40" fill="#0062ff"/></svg>') });
        await page.waitForFunction(() => !document.querySelector('[data-qr-remove-logo]').disabled && Boolean(window.qrObserved.image));
        await page.locator('[data-qr-remove-logo]').click();
        assert.equal(await page.locator('[data-qr-remove-logo]').isDisabled(), true);
        await page.locator('.qr-advanced summary').click();
        await page.locator('[data-qr-type="url"]').click(); await payload('https://example.invalid/shop');
        assert.equal(await page.locator('[data-qr-size]').inputValue(), '440');
        for (const extension of ['png', 'svg']) {
            const pending = page.waitForEvent('download'); await page.locator(`[data-qr-download="${extension}"]`).click();
            const download = await pending; assert.equal(await download.failure(), null);
            const buffer = await fs.readFile(await download.path());
            assert.ok(buffer.length > 200);
            if (extension === 'png') {
                assert.equal(buffer.readUInt32BE(16), 440); assert.equal(buffer.readUInt32BE(20), 440);
            } else assert.match(buffer.toString(), /<svg[^>]*width="440"[^>]*height="440"/);
        }
    });
});
