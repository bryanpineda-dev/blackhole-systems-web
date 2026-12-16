const assert = require('node:assert/strict');
const path = require('node:path');
const { read, openPage } = require('./browser.cjs');

const scenarios = [
    [320, 568], [390, 844], [768, 1024], [844, 390], [1024, 768],
    [1100, 900], [1440, 900], [1025, 768], [1920, 1080]
].map(([width, height]) => ({ viewport: { width, height }, reducedMotion: 'reduce' }));
scenarios.push(...[[390, 844], [1440, 900]].map(([width, height]) => ({
    viewport: { width, height }, reducedMotion: 'no-preference'
})));

async function openReviewsPage(browser, options = {}) {
    const snapshot = `window.__reviewOriginal = (() => {
        const group = document.querySelector('.reviews-controls');
        return { group, buttons: [...group.querySelectorAll('button')], dots: [...group.querySelectorAll('[data-review-dot]')],
            next: group.querySelector('[data-review-next]'), previous: group.querySelector('[data-review-prev]'),
            content: [...document.querySelectorAll('.review-card')].map(card => ['.review-quote', '.review-feature-list', '.review-rating', '.reviewer-meta'].map(s => card.querySelector(s).textContent)) };
    })();\n`;
    const session = await openPage(browser, { ...options, overrides: { ...options.overrides,
        'assets/js/app.js': snapshot + await read('assets/js/app.js') } });
    session.page.setDefaultTimeout(10000);
    session.writes = [];
    session.page.on('request', request => { if (request.method() !== 'GET') session.writes.push(request.url()); });
    return session;
}
async function frames(page) {
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
}
async function ready(page) {
    await page.locator('#page-loader').waitFor({ state: 'detached' });
    await page.evaluate(() => document.fonts.ready); await page.bringToFront();
    await page.locator('.review-card.is-active .reviews-controls').evaluate(e =>
        scrollTo({ top: scrollY + e.getBoundingClientRect().top - innerHeight * 0.65, behavior: 'instant' }));
    await settled(page);
}
async function settled(page) {
    await frames(page);
    await page.waitForFunction(() => {
        const card = document.querySelector('.review-card.is-active');
        const parts = [...card.querySelectorAll('.review-signal-row, .review-quote, .reviewer-meta > *'), document.querySelector('.reviews-slider')];
        return parts.every(e => Number(getComputedStyle(e).opacity) > 0.99 && !e.getAnimations().some(a => a.playState === 'running')) &&
            [...card.querySelectorAll('.review-dot')].every(e => Math.abs(parseFloat(getComputedStyle(e, '::before').width) -
                (e.classList.contains('is-active') ? 28 : 8)) < 0.05);
    });
}
async function assertControls(page) {
    await settled(page);
    const state = await page.evaluate(() => {
        const slider = document.querySelector('[data-review-slider]'), card = slider.querySelector('.review-card.is-active');
        const group = card.querySelector('.reviews-controls'), bounds = e => e.getBoundingClientRect().toJSON();
        const buttons = [...group.querySelectorAll('button')], targets = buttons.map(bounds);
        const row = card.querySelector('.review-signal-row'), pill = card.querySelector('.review-packet-pill');
        const wave = card.querySelector('.review-waveform'), text = card.querySelector('.review-quote');
        const r = bounds(row), p = bounds(pill);
        return {
            index: Number(slider.dataset.activeReview), targetRects: targets,
            main: bounds(card.querySelector('.review-card-main')), slider: bounds(slider), card: bounds(card),
            row: bounds(card.querySelector('.reviewer-nav-row')), quote: bounds(card.querySelector('.review-transmission-card')),
            author: bounds(card.querySelector('.reviewer-meta')), controls: bounds(group),
            groups: slider.querySelectorAll('.reviews-controls').length,
            buttons: slider.querySelectorAll('.reviews-controls button').length,
            slots: slider.querySelectorAll('.review-controls-slot').length,
            statuses: slider.querySelectorAll('.review-controls-status[role="status"][aria-live="polite"]').length,
            activeCards: slider.querySelectorAll('.review-card:not([inert])').length,
            selected: group.querySelectorAll('[data-review-dot][aria-disabled="true"]').length,
            tabs: slider.querySelectorAll('[role="tablist"], [role="tab"], [aria-selected]').length,
            semantics: slider.getAttribute('role') === 'region' && slider.getAttribute('aria-roledescription') === 'carousel' &&
                card.getAttribute('aria-roledescription') === 'slide' && group.getAttribute('role') === 'group',
            same: group === window.__reviewOriginal.group && buttons.every((e, i) => e === window.__reviewOriginal.buttons[i]),
            hitTests: buttons.map((e, i) => e === document.elementFromPoint(targets[i].left + targets[i].width / 2, targets[i].top + 4)),
            focusInert: Boolean(document.activeElement.closest('[inert]')),
            dots: [...group.querySelectorAll('.review-dot')].map(e => {
                const style = getComputedStyle(e, '::before');
                return { width: parseFloat(style.width), height: parseFloat(style.height), color: style.backgroundColor, active: e.classList.contains('is-active') };
            }),
            primaryColor: 'rgb(' + getComputedStyle(slider).getPropertyValue('--primary-blue-rgb').trim().split(',').map(v => v.trim()).join(', ') + ')',
            overflow: document.documentElement.scrollWidth > innerWidth,
            content: [...slider.querySelectorAll('.review-card')].map(card => ['.review-quote', '.review-feature-list', '.review-rating', '.reviewer-meta'].map(s => card.querySelector(s).textContent)),
            originalContent: window.__reviewOriginal.content,
            header: { wave: getComputedStyle(wave).display, waveHeight: bounds(wave).height,
                centered: Math.abs(r.left + r.width / 2 - p.left - p.width / 2), rowHeight: r.height, pillHeight: p.height,
                dots: pill.querySelectorAll('.bh-signal-pill__packet-dots > span').length, text: pill.textContent.trim(),
                clipped: p.left < r.left - 0.5 || p.right > r.right + 0.5,
                margin: parseFloat(getComputedStyle(row).marginBottom), gap: bounds(text).top - r.bottom,
                alignment: getComputedStyle(row).justifyContent }
        };
    });
    const count = state.originalContent.length;
    assert.equal(state.groups, 1); assert.equal(state.buttons, count + 2); assert.equal(state.slots, count); assert.equal(state.statuses, 1);
    assert.equal(state.activeCards, 1); assert.equal(state.selected, 1); assert.equal(state.tabs, 0);
    assert.ok(state.same && state.semantics && !state.focusInert && !state.overflow);
    assert.deepEqual(state.content, state.originalContent);
    for (const [i, target] of state.targetRects.entries()) {
        assert.ok(target.width >= 24 && target.height >= 44, 'Target size');
        for (const parent of [state.main, state.slider]) assert.ok(target.left >= parent.left - 0.5 && target.right <= parent.right + 0.5, 'Target containment');
        assert.ok(state.hitTests[i], 'Target blocked: ' + i);
        for (const next of state.targetRects.slice(i + 1)) assert.ok(target.right <= next.left + 0.5, 'Overlapping targets');
    }
    assert.ok(Math.abs(state.row.top - state.quote.bottom - 20) <= 1, 'Quote/row spacing');
    if (state.controls.top >= state.author.bottom) assert.ok(Math.abs(state.controls.top - state.author.bottom - 20) <= 1, 'Author/control spacing');
    assert.ok(state.card.left >= state.slider.left - 0.5 && state.card.right <= state.slider.right + 0.5);
    for (const dot of state.dots) {
        assert.equal(dot.width, dot.active ? 28 : 8); assert.equal(dot.height, 8);
        assert.equal(dot.color, dot.active ? state.primaryColor : 'rgba(255, 255, 255, 0.2)');
    }
    const compact = page.viewportSize().width <= 1024, header = state.header;
    assert.equal(header.text, 'Client Feedback'); assert.equal(header.dots, 3); assert.equal(header.clipped, false);
    assert.ok(Math.abs(header.gap - header.margin) <= 0.5, 'Accumulated header spacing');
    if (compact) {
        assert.equal(header.wave, 'none'); assert.equal(header.waveHeight, 0); assert.ok(header.centered <= 0.5);
        assert.ok(Math.abs(header.rowHeight - header.pillHeight) <= 0.5, 'Reserved waveform space');
    } else { assert.equal(header.wave, 'flex'); assert.equal(header.waveHeight, 44); assert.equal(header.alignment, 'space-between'); }
    return state;
}
async function choose(page, index, corner = false) {
    await page.locator('[data-review-dot="' + index + '"]').scrollIntoViewIfNeeded(); await frames(page);
    await page.evaluate(() => { window.__reviewPointer = null; });
    const handle = await page.waitForFunction(({ index, corner }) => {
        const e = document.querySelector('[data-review-dot="' + index + '"]'), r = e.getBoundingClientRect();
        const key = [r.x, r.y, r.width, r.height, scrollY].join(','), old = window.__reviewPointer;
        const stable = old?.key === key ? old.stable + 1 : 0;
        const point = { x: r.x + (corner ? 4 : r.width / 2), y: r.y + (corner ? 4 : r.height / 2) };
        window.__reviewPointer = { key, stable };
        return stable >= 3 && e === document.elementFromPoint(point.x, point.y) ? point : false;
    }, { index, corner });
    const point = await handle.jsonValue(); await handle.dispose();
    await page.mouse.click(point.x, point.y); await settled(page);
}
async function keyboardPicker(page) {
    await page.locator('[data-review-prev]').focus();
    for (let i = 0; i < 3; i++) await page.keyboard.press('Tab');
    assert.ok(await page.locator('[data-review-dot="2"]').evaluate(e => e === document.activeElement && e.matches(':focus-visible') &&
        getComputedStyle(e).outlineWidth === '2px' && getComputedStyle(e).outlineStyle === 'solid'));
    await frames(page);
}
async function keyboard(page) {
    const count = await page.locator('.review-card').count();
    const focusIs = async name => assert.equal(await page.evaluate(name => document.activeElement === window.__reviewOriginal[name], name), true);
    const indexIs = async index => assert.equal(await page.locator('[data-review-slider]').getAttribute('data-active-review'), String(index));
    const beforeScroll = await page.evaluate(() => scrollY);
    await page.locator('[data-review-next]').focus();
    for (let i = 1; i < count - 1; i++) { await page.keyboard.press('Enter'); await settled(page); await indexIs(i); await focusIs('next'); }
    for (const [key, index] of [['Space', count - 1], ['Enter', 0], ['ArrowLeft', count - 1], ['ArrowRight', 0]]) {
        await page.keyboard.press(key); await settled(page); await indexIs(index); await focusIs('next');
    }
    assert.ok(Math.abs(await page.evaluate(() => scrollY) - beforeScroll) <= 1);
    await page.locator('[data-review-prev]').focus();
    for (let i = 0; i < count; i++) {
        await page.keyboard.press('Tab'); assert.ok(await page.evaluate(i => document.activeElement === window.__reviewOriginal.dots[i], i));
    }
    await page.keyboard.press('Tab'); await focusIs('next'); await page.keyboard.press('Tab');
    assert.equal(await page.locator('.reviews-controls').evaluate(e => e.contains(document.activeElement)), false);
    await page.keyboard.press('Shift+Tab'); await focusIs('next'); await page.keyboard.press('Shift+Tab');
    await page.keyboard.press('Space'); await settled(page); await indexIs(count - 1);
    assert.ok(await page.locator('[data-review-dot="' + (count - 1) + '"]').evaluate(e => e === document.activeElement));
    await page.evaluate(() => { window.BlackholeSystems.initReviewsSlider(); window.BlackholeSystems.initReviewsSlider(); });
    await page.locator('[data-review-next]').focus(); await page.keyboard.press('Enter'); await settled(page);
    await indexIs(0); await focusIs('next');
}
async function geometry(page) {
    await settled(page);
    return page.locator('.review-card.is-active').evaluate(card => {
        const base = card.getBoundingClientRect();
        const selectors = ['.review-card-main', '.review-card-side', '.review-transmission-card', '.reviewer-meta',
            '.reviewer-nav-row', '.reviews-controls', '.review-signal-row', '.review-waveform', '.review-packet-pill'];
        const coordinates = selectors.map(s => {
            const r = card.querySelector(s).getBoundingClientRect();
            return r.width === 0 && r.height === 0 ? [0, 0, 0, 0] : [r.left - base.left, r.top - base.top, r.width, r.height];
        });
        const styles = selectors.map(s => {
            const v = getComputedStyle(card.querySelector(s));
            return [v.display, v.font, v.color, v.background, v.border, v.padding, v.margin, v.gap, v.justifyContent];
        });
        return { coordinates: [[0, 0, base.width, base.height], ...coordinates], styles,
            content: ['.review-quote', '.review-feature-list', '.review-rating', '.reviewer-meta'].map(s => card.querySelector(s).textContent) };
    });
}
async function capture(page, directory, mode) {
    await page.evaluate(() => document.activeElement.blur()); await page.mouse.move(-100, -100);
    if (mode === 'mobile') await page.locator('.review-card.is-active').evaluate(e => scrollTo({ top: scrollY + e.getBoundingClientRect().top - 90, behavior: 'instant' }));
    else await page.locator('#reviews').evaluate(e => scrollTo({ top: scrollY + e.getBoundingClientRect().top, behavior: 'instant' }));
    await settled(page);
    if (mode === 'desktop') {
        await page.waitForFunction(() => [...document.querySelectorAll('#reviews .reviews-header > *')].every(e =>
            Number(getComputedStyle(e).opacity) > 0.99 && !e.getAnimations().some(a => a.playState === 'running')));
        await page.waitForFunction(() => !document.documentElement.classList.contains('cursor-ready') || document.querySelector('#cursor-ring').getBoundingClientRect().right < 0);
    }
    await page.screenshot({ path: path.join(directory, 'reviews-' + mode + '.png') });
    await keyboardPicker(page);
    await page.screenshot({ path: path.join(directory, 'reviews-' + mode + '-keyboard.png') });
}
module.exports = { scenarios, openReviewsPage, frames, ready, settled, assertControls, choose, keyboardPicker, keyboard, geometry, capture };
