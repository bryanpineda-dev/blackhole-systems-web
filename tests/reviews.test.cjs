const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { test } = require('node:test');
const root = path.resolve(__dirname, '..');
const source = fs.readFileSync(path.join(root, 'assets/js/modules/reviews-slider.js'), 'utf8');

for (const condition of ['missing slider', 'already initialized', 'missing track', 'empty cards', 'missing controls', 'missing previous', 'missing next', 'incomplete dots']) {
    test(`Reviews leave existing DOM alone with ${condition}`, () => {
        let created = 0, queries = 0;
        const controls = { querySelectorAll: () => condition === 'incomplete dots' ? [] : [{}],
            querySelector: selector => (selector === '[data-review-prev]' && condition === 'missing previous') ||
                (selector === '[data-review-next]' && condition === 'missing next') ? null : {} };
        const slider = { dataset: condition === 'already initialized' ? { reviewSliderReady: 'true' } : {},
            querySelector: () => { queries++; return condition === 'missing track' ? null : {}; },
            querySelectorAll: () => condition === 'empty cards' ? [] : [{ querySelector: () => condition === 'missing controls' ? null : controls }] };
        const context = { window: { BlackholeSystems: {} }, document: {
            querySelector: () => condition === 'missing slider' ? null : slider,
            createElement: () => { created++; throw new Error('Unexpected DOM mutation'); }
        } };
        vm.runInNewContext(source, context); context.window.BlackholeSystems.initReviewsSlider();
        assert.equal(created, 0);
        if (condition === 'already initialized') assert.equal(queries, 0);
        else assert.equal(slider.dataset.reviewControlsReady, undefined);
    });
}
test('Reviews keep landing-only ownership, shared tokens and cache identity', () => {
    const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
    const qr = fs.readFileSync(path.join(root, 'tools/blackhole-qr/index.html'), 'utf8');
    const css = fs.readFileSync(path.join(root, 'assets/css/sections/reviews-contact.css'), 'utf8');
    const version = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8')).version;
    assert.ok(html.includes('reviews-slider.js?v=' + version)); assert.doesNotMatch(qr, /reviews-slider\.js/);
    assert.ok(html.indexOf('<script src="assets/js/modules/reviews-slider.js?v=') < html.indexOf('<script src="assets/js/app.js?v='));
    assert.match(css, /html\.has-review-controls #reviews \.review-dot::before/);
    assert.match(css, /html\.has-review-controls #reviews \.review-waveform\s*\{\s*display: none/);
    assert.doesNotMatch(source, /setInterval|setTimeout|fetch\(|XMLHttpRequest|localStorage|sessionStorage|review-controls-prototype/);
});
