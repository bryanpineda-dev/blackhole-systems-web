const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const { test, before, after } = require('node:test');
const { chromium } = require('playwright');
const sharp = require('sharp');
const { openPage } = require('./helpers/browser.cjs');
const { settle, scroll } = require('./helpers/services-projects.cjs');
const { enlarge, frames } = require('./helpers/locales.cjs');
const directory = process.env.BH_SERVICE_CARDS_CAPTURES;
const results = [];
let browser;

before(async () => {
    browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL || 'chrome', headless: true, timeout: 120000 });
    if (directory) await fs.mkdir(directory, { recursive: true });
});
after(async () => {
    await browser?.close();
    if (directory) await fs.writeFile(path.join(directory, 'measurements.json'), JSON.stringify(results, null, 2) + '\n');
});

async function inspect(page) {
    return page.evaluate(() => {
        const cards = [...document.querySelectorAll('#capabilities .capability-card')];
        const clipped = [];
        for (const card of cards) {
            const owner = card.getBoundingClientRect();
            for (const node of card.querySelectorAll('h3,.card-desc')) {
                const range = document.createRange(); range.selectNodeContents(node);
                if ([...range.getClientRects()].some(r => r.width > 0 && (r.left < owner.left - 1 || r.right > owner.right + 1 || r.top < owner.top - 1 || r.bottom > owner.bottom + 1))) clipped.push(node.textContent.trim());
            }
        }
        return {
            overflow: document.documentElement.scrollWidth > innerWidth + 1,
            clipped,
            bulletLists: document.querySelectorAll('#capabilities .card-bullets').length,
            chips: document.querySelectorAll('#capabilities .services-capability-chips').length,
            projects: document.querySelectorAll('.dossier-card').length,
            cards: cards.map(card => {
                const button = card.querySelector('.btn-morph'), label = button.querySelector('.btn-text');
                const box = button.getBoundingClientRect(), owner = card.getBoundingClientRect();
                return {
                    name: card.querySelector('h3').textContent.trim(), description: card.querySelector('.card-desc').textContent.trim(),
                    href: button.href, target: button.target, rel: button.rel, label: label.textContent.trim(),
                    labelOpacity: getComputedStyle(label).opacity, width: box.width, height: box.height,
                    contained: box.left >= owner.left - 1 && box.right <= owner.right + 1 && box.top >= owner.top - 1 && box.bottom <= owner.bottom + 1,
                    titleSize: getComputedStyle(card.querySelector('h3')).fontSize
                };
            })
        };
    });
}

for (const language of ['en', 'es']) test(language + ': compact service cards preserve inquiry context, touch labels, keyboard and enlarged text', async () => {
    const { page, context, errors } = await openPage(browser, { url: language === 'es' ? '/es/' : '/' });
    const writes = [];
    page.on('request', request => { if (request.method() !== 'GET') writes.push(request.url()); });
    try {
        await settle(page);
        for (const width of [320, 390, 768, 1440]) {
            await enlarge(page, 100);
            await page.setViewportSize({ width, height: width === 1440 ? 900 : width === 768 ? 1024 : 844 });
            await scroll(page, '#capabilities');
            for (const percent of [100, 200]) {
                await enlarge(page, percent); await frames(page);
                if (width <= 767) await page.waitForFunction(() => [...document.querySelectorAll('#capabilities .btn-text')].every(node => Number(getComputedStyle(node).opacity) >= 0.99));
                const state = await inspect(page);
                assert.equal(state.overflow, false); assert.deepEqual(state.clipped, []);
                assert.equal(state.bulletLists, 0); assert.equal(state.chips, 0);
                assert.equal(state.cards.length, 9); assert.equal(state.projects, 24);
                assert.equal(state.cards[2].name, language === 'es' ? 'Desarrollo web' : 'Web Development');
                for (const card of state.cards) {
                    const href = new URL(card.href), draft = href.searchParams.get('text');
                    assert.equal(href.origin + href.pathname, 'https://wa.me/50670827504');
                    assert.ok(draft.includes(card.name));
                    assert.ok(draft.includes('https://blackholesys.com/' + (language === 'es' ? 'es/' : '') + '#capabilities'));
                    assert.equal(card.target, '_blank'); assert.ok(card.rel.includes('noopener'));
                    assert.equal(card.label, language === 'es' ? 'Consultar' : 'Request Service');
                    assert.ok(card.contained, card.name); assert.ok(card.width >= 44 && card.height >= 44);
                    assert.ok(card.description.length <= 90);
                    if (width <= 767) assert.equal(Number(card.labelOpacity), 1);
                    else assert.ok(card.height <= 47, 'Collapsed desktop controls must not reserve space for hidden labels.');
                }
                results.push({ language, width, percent, ...state });
                if (directory && percent === 100 && [390, 768, 1440].includes(width)) {
                    await scroll(page, '#capabilities', 100);
                    await sharp(await page.screenshot()).webp({ quality: 86 }).toFile(path.join(directory, 'cards-' + language + '-' + width + '.webp'));
                }
                const link = page.locator('#capabilities .btn-morph').nth(2);
                await link.focus(); await page.keyboard.press('Tab'); await page.keyboard.press('Shift+Tab');
                await page.waitForFunction(() => Number(getComputedStyle(document.querySelector('#capabilities .capability-card:nth-child(3) .btn-text')).opacity) >= 0.99);
                const focused = await link.evaluate(node => {
                    const box = node.getBoundingClientRect(), range = document.createRange(); range.selectNodeContents(node.querySelector('.btn-text'));
                    return { keyboard: node.matches(':focus-visible'), clipped: [...range.getClientRects()].some(r => r.width > 0 && (r.left < box.left - 1 || r.right > box.right + 1 || r.top < box.top - 1 || r.bottom > box.bottom + 1)) };
                });
                assert.equal(focused.keyboard, true); assert.equal(focused.clipped, false);
                await page.evaluate(() => document.activeElement.blur()); await page.mouse.move(-10, -10);
                if (width > 767) await page.waitForFunction(() => Number(getComputedStyle(document.querySelector('#capabilities .capability-card:nth-child(3) .btn-text')).opacity) <= 0.01);
            }
        }
        assert.deepEqual(errors, []); assert.deepEqual(writes, []);
    } finally { await context.close(); }
});
