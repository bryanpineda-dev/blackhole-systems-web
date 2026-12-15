const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { test } = require('node:test');

const root = path.resolve(__dirname, '..');
const source = fs.readFileSync(path.join(root, 'assets/js/modules/landing-motion.js'), 'utf8');

function runtime({ observed = true, legacy = false, reduced = false, hidden = false, missing = false } = {}) {
    const classes = new Set(), events = [], mediaEvents = [], observers = [];
    const stage = { dataset: {}, classList: { toggle: (name, active) => active ? classes.add(name) : classes.delete(name) } };
    const media = { matches: reduced };
    if (legacy) media.addListener = callback => mediaEvents.push(callback);
    else media.addEventListener = (name, callback) => { assert.equal(name, 'change'); mediaEvents.push(callback); };
    let mediaQueries = 0;
    const context = {
        window: { BlackholeSystems: {}, matchMedia(query) {
            assert.equal(query, '(prefers-reduced-motion: reduce)'); mediaQueries++; return media;
        } },
        document: { hidden, querySelector(selector) {
            assert.equal(selector, '#about .about-planets-right'); return missing ? null : stage;
        }, addEventListener: (name, callback) => events.push({ name, callback }) }
    };
    if (observed) context.IntersectionObserver = context.window.IntersectionObserver = class {
        constructor(callback, options) {
            assert.equal(options.threshold, .01); assert.equal(options.rootMargin, '140px 0px');
            observers.push({ callback, targets: [] });
        }
        observe(target) { observers.at(-1).targets.push(target); }
    };
    vm.runInNewContext(source, context);
    return { stage, classes, events, mediaEvents, observers, context,
        init: context.window.BlackholeSystems.initAboutOrbitObserver,
        paused: () => classes.has('is-orbit-paused'), mediaQueries: () => mediaQueries,
        preference(value) { media.matches = value; mediaEvents.forEach(callback => callback()); },
        visibility(value) { context.document.hidden = value; events.forEach(event => event.callback()); }
    };
}

for (const observed of [true, false]) for (const legacy of [true, false]) for (const reduced of [true, false]) {
    test(`About orbit synchronizes visibility and live preference once (observer=${observed}, legacy=${legacy}, reduced=${reduced})`, () => {
        const state = runtime({ observed, legacy, reduced });
        state.init(); state.init();
        assert.equal(state.mediaQueries(), 1);
        assert.equal(state.mediaEvents.length, 1);
        assert.equal(state.events.length, 1); assert.equal(state.events[0].name, 'visibilitychange');
        assert.equal(state.observers.length, observed ? 1 : 0);
        assert.equal(state.stage.dataset.aboutOrbitReady, 'true');
        assert.equal(state.paused(), observed || reduced);
        if (observed) {
            assert.equal(state.observers[0].targets[0], state.stage);
            state.observers[0].callback([]);
            state.observers[0].callback([{ isIntersecting: true }]);
        }
        assert.equal(state.paused(), reduced);
        state.preference(!reduced); assert.equal(state.paused(), !reduced);
        state.preference(false); assert.equal(state.paused(), false);
        state.visibility(true); assert.equal(state.paused(), true);
        state.preference(false); assert.equal(state.paused(), true);
        state.visibility(false); assert.equal(state.paused(), false);
        if (observed) {
            state.observers[0].callback([{ isIntersecting: false }]);
            state.preference(true); state.preference(false); assert.equal(state.paused(), true);
            state.observers[0].callback([{ isIntersecting: true }]); assert.equal(state.paused(), false);
        }
    });
}

test('About orbit allocates nothing when its section is missing', () => {
    const state = runtime({ missing: true }); state.init();
    assert.equal(state.mediaQueries(), 0); assert.equal(state.observers.length, 0);
    assert.equal(state.events.length, 0); assert.equal(state.mediaEvents.length, 0);
});

test('About orbit starts paused in a hidden document without viewport observation', () => {
    const state = runtime({ observed: false, hidden: true }); state.init();
    assert.equal(state.paused(), true);
    state.visibility(false); assert.equal(state.paused(), false);
});

test('About motion keeps its landing-only cache entry before the existing bootstrap', () => {
    const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
    const entry = html.indexOf('assets/js/modules/landing-motion.js?v=');
    assert.ok(entry > 0 && entry < html.indexOf('assets/js/app.js?v='));
    assert.equal(fs.readFileSync(path.join(root, 'tools/blackhole-qr/index.html'), 'utf8').includes('landing-motion.js'), false);
});
