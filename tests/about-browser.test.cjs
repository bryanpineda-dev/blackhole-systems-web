const assert = require('node:assert/strict');
const { test, before, after } = require('node:test');
const { launchBrowser, openPage } = require('./helpers/browser.cjs');

let browser;
before(async () => { browser = await launchBrowser(); });
after(async () => { await browser?.close(); });

async function withPage(options, run) {
    const session = await openPage(browser, options);
    try {
        await session.page.locator('#page-loader').waitFor({ state: 'detached' });
        await session.page.evaluate(() => document.fonts.ready);
        assert.equal(await session.page.locator('.about-planets-right').getAttribute('data-about-orbit-ready'), 'true');
        assert.equal(await session.page.locator('html.about-prototype').count(), 0);
        await run(session.page);
        assert.deepEqual(session.errors, []);
    } finally { await session.context.close(); }
}

async function showOrbit(page) {
    const top = await page.locator('.about-planets-right').evaluate(e => e.getBoundingClientRect().top + scrollY);
    await page.evaluate(top => scrollTo({ top: top - 180, behavior: 'instant' }), top);
    await page.waitForTimeout(150);
}

const rotationTime = page => page.locator('#about .planet').evaluate(e => e.getAnimations().find(a => a.animationName === 'rotatePlanet')?.currentTime);
const staticPose = page => page.locator('#about .planet, #about .moon, #about .moon2').evaluateAll(elements => elements.map(e => {
    const s = getComputedStyle(e), r = e.getBoundingClientRect(), host = e.closest('.about-planets-right').getBoundingClientRect();
    return { opacity: s.opacity, animation: s.animationName, background: s.backgroundPosition, transform: s.transform,
        x: r.x - host.x, y: r.y - host.y, width: r.width, height: r.height,
        fits: r.left >= 0 && r.right <= innerWidth && r.top >= host.top - 1 && r.bottom <= host.bottom + 1 };
}));

async function stationary(page) {
    const before = await staticPose(page);
    assert.equal(before.length, 3);
    assert.ok(before.every(e => e.opacity === '1' && e.animation === 'none' && e.fits && e.width > 20 && e.height > 20));
    await page.waitForTimeout(220);
    assert.deepEqual(await staticPose(page), before);
}

async function animated(page) {
    await page.waitForFunction(() => ['.planet', '.moon', '.moon2'].every(s => Number(getComputedStyle(document.querySelector(s)).opacity) >= .99));
    assert.equal(await page.locator('#about .planet').evaluate(e => getComputedStyle(e).animationName), 'popInPlanet, rotatePlanet');
    assert.equal(await page.locator('#about .planet').evaluate(e => getComputedStyle(e).animationDuration), '1s, 20s');
    const time = await rotationTime(page);
    await page.waitForTimeout(180);
    assert.ok((await rotationTime(page)) > time);
}

for (const viewport of [{ width: 320, height: 568 }, { width: 390, height: 844 }, { width: 768, height: 1024 },
    { width: 844, height: 390 }, { width: 1024, height: 768 }, { width: 1440, height: 900 }]) {
    test(`About keeps its reading order and visible stationary planets at ${viewport.width}x${viewport.height}`, async () => {
        await withPage({ viewport, isMobile: viewport.width <= 1024, hasTouch: viewport.width <= 1024 }, async page => {
            const layout = await page.evaluate(() => {
                const one = selector => document.querySelector(selector);
                const r = selector => one(selector).getBoundingClientRect().toJSON();
                return { text: r('.about-content-left'), visual: r('.about-planets-right'), chips: r('.about-capability-chips'),
                    title: r('#about h2'), about: r('#about'),
                    firstChildIsText: one('.about-section-container').firstElementChild === one('.about-content-left'),
                    bullets: one('#about .sci-fi-bullets').children.length, chipsCount: one('.about-capability-chips').children.length,
                    orders: ['.about-content-left', '.about-planets-right'].map(s => getComputedStyle(one(s)).order),
                    overflow: document.documentElement.scrollWidth > innerWidth,
                    clipped: [...one('#about').querySelectorAll('h2,p,li,.bh-chip')].filter(e => e.scrollWidth > e.clientWidth + 1).map(e => e.textContent.trim()) };
            });
            assert.equal(layout.firstChildIsText, true); assert.equal(layout.bullets, 3); assert.equal(layout.chipsCount, 6);
            assert.equal(layout.overflow, false); assert.deepEqual(layout.clipped, []);
            assert.deepEqual(layout.orders, ['0', '0']);
            if (viewport.width <= 1024) {
                assert.ok(layout.title.top - layout.about.top < 180);
                assert.ok(layout.text.bottom < layout.visual.top && layout.chips.bottom <= layout.text.bottom + 1);
            } else assert.ok(layout.visual.left >= layout.text.right);
            await showOrbit(page); await stationary(page);
        });
    });
}

for (const viewport of [{ width: 390, height: 844 }, { width: 1440, height: 900 }]) {
    test(`About first entry reveals its heading and introduction normally at ${viewport.width}px`, async () => {
        await withPage({ viewport, reducedMotion: 'no-preference', isMobile: viewport.width === 390, hasTouch: viewport.width === 390 }, async page => {
            await page.bringToFront();
            const top = await page.locator('#about').evaluate(e => e.getBoundingClientRect().top + scrollY);
            await page.evaluate(top => scrollTo({ top: top - 80, behavior: 'instant' }), top);
            await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
            await page.waitForFunction(() => ['#about h2', '#about .hud-text-block'].every(selector => {
                const e = document.querySelector(selector);
                return e.classList.contains('is-revealed') && getComputedStyle(e).opacity === '1' &&
                    e.getAnimations().every(animation => animation.playState !== 'running');
            }));
            if (viewport.width === 390) {
                const offset = await page.locator('#about h2').evaluate(e => e.getBoundingClientRect().top - e.closest('#about').getBoundingClientRect().top);
                assert.ok(offset < 180);
            }
        });
    });
}

for (const reducedMotion of ['reduce', 'no-preference']) {
    test(`About switches live motion preference in both directions and pauses out of view (initial=${reducedMotion})`, async () => {
        await withPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion }, async page => {
            await showOrbit(page);
            if (reducedMotion === 'reduce') await stationary(page); else await animated(page);
            const next = reducedMotion === 'reduce' ? 'no-preference' : 'reduce';
            await page.emulateMedia({ reducedMotion: next }); await page.waitForTimeout(150);
            if (next === 'reduce') await stationary(page); else await animated(page);
            await page.emulateMedia({ reducedMotion }); await page.waitForTimeout(150);
            if (reducedMotion === 'reduce') await stationary(page); else await animated(page);
            await page.emulateMedia({ reducedMotion: 'no-preference' }); await animated(page);
            await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
            await page.waitForFunction(() => document.querySelector('.about-planets-right').classList.contains('is-orbit-paused'));
            const time = await rotationTime(page); await page.waitForTimeout(220); assert.equal(await rotationTime(page), time);
            await showOrbit(page);
            await page.waitForFunction(() => !document.querySelector('.about-planets-right').classList.contains('is-orbit-paused'));
            const resumed = await rotationTime(page); await page.waitForTimeout(180); assert.ok((await rotationTime(page)) > resumed);
        });
    });
}
