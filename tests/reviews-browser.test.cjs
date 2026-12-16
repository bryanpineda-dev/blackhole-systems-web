const assert = require('node:assert/strict');
const { test, before, after } = require('node:test');
const { launchBrowser } = require('./helpers/browser.cjs');
const { scenarios, openReviewsPage, ready, settled, frames, assertControls, choose, keyboard } = require('./helpers/reviews.cjs');
let browser;
before(async () => { browser = await launchBrowser(); });
after(async () => { await browser?.close(); });

for (const options of scenarios) {
    const { viewport, reducedMotion } = options, compact = viewport.width <= 1024;
    test(`Reviews retain approved controls, spacing and keyboard at ${viewport.width}x${viewport.height} (${reducedMotion})`, async () => {
        const { page, context, errors, writes } = await openReviewsPage(browser, { ...options, isMobile: compact, hasTouch: compact });
        try {
            await ready(page);
            assert.equal(await page.locator('html.review-controls-prototype').count(), 0);
            assert.equal(await page.locator('[data-review-slider]').getAttribute('data-review-controls-ready'), 'true');
            const heights = [];
            const count = await page.locator('.review-card').count();
            for (let i = 0; i < count; i++) {
                await choose(page, i, true); const state = await assertControls(page);
                assert.equal(state.index, i); heights.push(state.card.height);
            }
            assert.ok(Math.max(...heights) - Math.min(...heights) <= 1);
            await choose(page, 0); await keyboard(page); const state = await assertControls(page);
            if (compact) {
                const r = state.targetRects[2]; await page.touchscreen.tap(r.x + 4, r.y + 4); await settled(page);
                assert.equal(await page.locator('[data-review-slider]').getAttribute('data-active-review'), '1');
            }
            if (viewport.width === 390 && reducedMotion === 'reduce') {
                await page.locator('[data-review-dot="2"]').focus();
                for (const size of [{ width: 1440, height: 900 }, { width: 320, height: 568 }, { width: 1024, height: 768 }, viewport]) {
                    await page.setViewportSize(size); await frames(page);
                    assert.ok(await page.locator('[data-review-dot="2"]').evaluate(e => e === document.activeElement));
                }
                await ready(page); await assertControls(page);
            }
            assert.deepEqual(errors, []); assert.deepEqual(writes, []);
        } finally { await context.close(); }
    });
}
test('Reviews keep the original readable fallback if their optional initializer is unavailable', async () => {
    const { page, context, errors, writes } = await openReviewsPage(browser, {
        viewport: { width: 390, height: 844 }, overrides: { 'assets/js/modules/reviews-slider.js': '' }
    });
    try {
        await page.locator('#page-loader').waitFor({ state: 'detached' });
        assert.equal(await page.locator('html.has-review-controls').count(), 0);
        assert.equal(await page.locator('.review-controls-slot').count(), 0);
        assert.equal(await page.locator('.reviews-controls').count(), 4);
        assert.equal(await page.locator('.review-card').first().evaluate(e => getComputedStyle(e).visibility), 'visible');
        assert.equal(await page.locator('#contact form').count(), 1);
        assert.deepEqual(errors, []); assert.deepEqual(writes, []);
    } finally { await context.close(); }
});
