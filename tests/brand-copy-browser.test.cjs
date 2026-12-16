const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const { test, before, after } = require('node:test');
const sharp = require('sharp');
const { launchBrowser, openPage } = require('./helpers/browser.cjs');
const { settle, enlarge, inspect, frames } = require('./helpers/locales.cjs');
const directory = process.env.BH_BRAND_CAPTURES;
const measurements = [];
let browser;
before(async () => { browser = await launchBrowser(); if (directory) await fs.mkdir(directory, { recursive: true }); });
after(async () => { await browser?.close(); if (directory) await fs.writeFile(path.join(directory, 'measurements.json'), JSON.stringify(measurements, null, 2) + '\n'); });
async function capture(page, name) {
    if (!directory) return;
    await sharp(await page.screenshot()).webp({ quality: 84 }).toFile(path.join(directory, name + '.webp'));
}
async function checkSelector(page, selector) {
    const links = page.locator(selector + ' a');
    assert.equal(await links.count(), 2);
    for (const link of await links.all()) {
        await link.focus(); await page.keyboard.press('Tab'); await page.keyboard.press('Shift+Tab');
        const state = await link.evaluate(node => {
            const r = node.getBoundingClientRect(), style = getComputedStyle(node);
            return { x: r.x, right: r.right, width: r.width, height: r.height, viewport: innerWidth, focused: document.activeElement === node && node.matches(':focus-visible'), outline: style.outlineWidth,
                background: style.backgroundColor, active: node.hasAttribute('aria-current'), indicator: getComputedStyle(node, '::after').backgroundColor };
        });
        assert.ok(state.width >= 44 && state.height >= 44);
        assert.ok(state.x >= 0 && state.right <= state.viewport + 1);
        assert.equal(state.focused, true); assert.equal(state.outline, '2px');
        assert.equal(state.background, 'rgba(0, 0, 0, 0)');
        if (state.active) assert.equal(state.indicator, 'rgb(0, 98, 255)');
    }
}

for (const language of ['en', 'es']) {
    test(language + ': approved company copy, heading and selector retain readable layout at 100/200%', async () => {
        const { page, context, errors } = await openPage(browser, { url: language === 'es' ? '/es/' : '/' });
        try {
            await settle(page);
            for (const width of [320, 390, 768, 1100, 1440]) {
                await enlarge(page, 100); await page.setViewportSize({ width, height: 900 }); await frames(page);
                for (const percent of [100, 200]) {
                    await enlarge(page, percent);
                    const state = await inspect(page);
                    assert.equal(state.overflow, false); assert.deepEqual(state.issues, []); assert.equal(state.projects, 24);
                    const content = await page.evaluate(() => {
                        const heading = document.querySelector('#about .section-heading');
                        const body = document.body.innerText;
                        const schemas = [...document.querySelectorAll('script[type="application/ld+json"]')].map(node => JSON.parse(node.textContent));
                        return { heading: heading.innerHTML, gap: document.querySelector('#about .lead-text').getBoundingClientRect().top - heading.getBoundingClientRect().bottom,
                            personal: /Bryan|Sobre mí|SOBRE_MÍ|conmigo|my role|What I Built|I will review/.test(body), founder: schemas.some(schema => schema.founder),
                            contactGap: document.querySelector('.contact-form-container').getBoundingClientRect().top - document.querySelector('.contact-info').getBoundingClientRect().bottom,
                            questions: [...document.querySelectorAll('h2,.qr-faq-trigger')].map(node => node.textContent.trim()).filter(text => text.includes('?')) };
                    });
                    assert.equal(content.personal, false); assert.equal(content.founder, false); assert.equal(content.gap, 15);
                    if (width <= 1024) assert.equal(content.contactGap, 40);
                    assert.equal(content.heading, language === 'es' ? 'Sitios web y software a medida,<br>del diseño a la implementación.' : 'Websites and custom software,<br>from design to implementation.');
                    if (language === 'es') for (const question of content.questions) assert.match(question, /^¿.*\?$/);
                    measurements.push({ page: 'landing', language, width, percent, ...state, ...content });
                    if (width <= 1024) {
                        await page.locator('.mobile-nav-toggle').click(); await page.waitForTimeout(350);
                        await checkSelector(page, '.mobile-command-language .locale-switch');
                        if (width === 390 && percent === 100) await capture(page, 'menu-' + language);
                        await page.keyboard.press('Escape');
                    } else {
                        await checkSelector(page, '.header-action > .locale-switch');
                        const inline = await page.evaluate(() => {
                            const selector = document.querySelector('.header-action > .locale-switch').getBoundingClientRect();
                            const action = document.querySelector('.header-action > .container-btn').getBoundingClientRect();
                            return Math.abs(selector.top + selector.height / 2 - action.top - action.height / 2) <= 1;
                        });
                        assert.ok(inline);
                    }
                    if (percent === 100 && [390, 1100, 1440].includes(width)) {
                        await page.evaluate(() => { document.activeElement.blur(); scrollTo({ top: 0, behavior: 'instant' }); });
                        await capture(page, 'header-' + language + '-' + width);
                        if (width !== 1100) {
                            await page.locator('#about .section-heading').evaluate(node => scrollBy({ top: node.getBoundingClientRect().top - 120, behavior: 'instant' }));
                            await page.waitForTimeout(650); await capture(page, 'about-' + language + '-' + width);
                        }
                    }
                }
            }
            assert.deepEqual(errors, []);
        } finally { await context.close(); }
    });
    test(language + ': QR selector stays in header flow with complete FAQ punctuation', async () => {
        const { page, context, errors } = await openPage(browser, { url: language === 'es' ? '/es/herramientas/generador-qr/' : '/tools/blackhole-qr/' });
        try {
            await settle(page);
            for (const width of [320, 390, 768, 1100, 1440]) {
                await enlarge(page, 100); await page.setViewportSize({ width, height: 900 }); await frames(page);
                for (const percent of [100, 200]) {
                    await enlarge(page, percent); await checkSelector(page, '.qr-tool-nav > .locale-switch');
                    const state = await inspect(page);
                    assert.equal(state.overflow, false); assert.deepEqual(state.issues, []);
                    const position = await page.locator('.qr-tool-nav > .locale-switch').evaluate(node => getComputedStyle(node).position);
                    assert.equal(position, 'static');
                    const questions = await page.locator('.qr-faq-trigger').allTextContents();
                    assert.equal(questions.length, 4);
                    if (language === 'es') for (const question of questions) assert.match(question.replace(/\s+/g, ' ').trim(), /^¿.*\?$/);
                    measurements.push({ page: 'qr', language, width, percent, ...state });
                    if (width === 390 && percent === 100) {
                        await page.evaluate(() => { document.activeElement.blur(); scrollTo({ top: 0, behavior: 'instant' }); });
                        await capture(page, 'qr-' + language + '-' + width);
                    }
                }
            }
            assert.deepEqual(errors, []);
        } finally { await context.close(); }
    });
}
