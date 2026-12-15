const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { test } = require('node:test');
const root = path.resolve(__dirname, '..');
const source = fs.readFileSync(path.join(root, 'assets/js/modules/projects-layout.js'), 'utf8');

function runtime({ compact = true, legacy = false, missing } = {}) {
    const document = { activeElement: null };
    function node(name, text = '') {
        const attributes = new Map();
        const item = { name, dataset: {}, children: [], parentElement: null };
        item.contains = child => item === child || item.children.some(node => node.contains?.(child));
        item.append = child => { child.parentElement = item; item.children.push(child); };
        item.replaceChildren = () => { item.children = []; text = ''; };
        item.insertBefore = (child, before) => {
            if (child.contains(document.activeElement)) document.activeElement = null;
            if (child.parentElement) child.parentElement.children.splice(child.parentElement.children.indexOf(child), 1);
            const index = item.children.indexOf(before); assert.ok(index >= 0);
            child.parentElement = item; item.children.splice(index, 0, child);
        };
        item.setAttribute = (name, value) => attributes.set(name, value);
        item.getAttribute = name => attributes.get(name) ?? null;
        item.removeAttribute = name => attributes.delete(name);
        item.focus = options => { assert.equal(options.preventScroll, true); document.activeElement = item; };
        Object.defineProperty(item, 'textContent', { get: () => item.children.length ? item.children.map(child => child.textContent).join('') : text,
            set: value => { text = value; item.children = []; } });
        Object.defineProperty(item, 'innerHTML', { get: () => item.children.length ? item.children.map(child => child.name === 'wbr' ? '<wbr>' : child.textContent).join('') : text,
            set: value => { text = value; item.children = []; } });
        return item;
    }
    const section = node('section'), layout = node('layout'), display = node('display'), base = node('base'), grid = node('grid');
    const counter = node('counter'), number = node('number', '1'), label = node('text', ' Projects');
    const button = node('button'), buttonLabel = node('label', 'ALL_PROJECTS');
    button.append(buttonLabel); base.append(button); layout.append(base); layout.append(display); display.append(grid);
    button.classList = { contains: name => name === 'active' };
    button.querySelector = () => missing === '.cmd-text' ? null : buttonLabel;
    base.querySelectorAll = () => [button];
    const card = { hidden: false }; grid.querySelectorAll = () => [card];
    counter.querySelector = () => number; number.nextSibling = label;
    const targets = { '.deploy-layout': layout, '.deploy-display': display, '.command-base': base,
        '[data-project-grid]': grid, '.filter-count': counter };
    section.querySelector = selector => selector === missing ? null : targets[selector];
    document.getElementById = () => missing === 'section' ? null : section;
    document.createTextNode = value => node('text', value);
    document.createElement = name => { assert.equal(name, 'wbr'); return node(name); };
    const classes = new Set(), handlers = [], observers = [], media = { matches: compact };
    document.documentElement = { classList: { add: value => classes.add(value) } };
    if (legacy) media.addListener = fn => handlers.push(fn);
    else media.addEventListener = (name, fn) => { assert.equal(name, 'change'); handlers.push(fn); };
    const window = { BlackholeSystems: {} };
    if (missing !== 'matchMedia') window.matchMedia = query => { assert.equal(query, '(max-width: 1024px)'); return media; };
    if (missing !== 'MutationObserver') window.MutationObserver = class {
        constructor(fn) { this.fn = fn; observers.push(this); }
        observe(target, options) { assert.equal(target, grid); assert.deepEqual(Array.from(options.attributeFilter), ['hidden']); }
    };
    vm.runInNewContext(source, { document, window });
    return { document, section, layout, display, base, grid, counter, number, label, button, buttonLabel, card, classes, handlers, observers,
        init: window.BlackholeSystems.initProjectLayout,
        resize(matches) { media.matches = matches; handlers.forEach(fn => fn()); } };
}

for (const compact of [true, false]) for (const legacy of [true, false]) {
    test(`project layout reuses controls, status and focused nodes once (compact=${compact}, legacy=${legacy})`, () => {
        const state = runtime({ compact, legacy }); state.init(); state.init();
        assert.equal(state.observers.length, 1); assert.equal(state.handlers.length, 1);
        assert.equal(state.section.dataset.projectLayoutReady, 'true'); assert.ok(state.classes.has('has-project-layout'));
        assert.equal(state.base.parentElement, compact ? state.display : state.layout);
        assert.equal(state.number.textContent, '1');
        state.document.activeElement = state.button;
        state.resize(true);
        assert.deepEqual(state.display.children, [state.base, state.grid]);
        assert.equal(state.document.activeElement, state.button);
        assert.equal(state.buttonLabel.textContent, 'ALL_PROJECTS');
        assert.equal(state.buttonLabel.innerHTML, 'ALL_<wbr>PROJECTS');
        assert.equal(state.counter.getAttribute('aria-live'), 'polite');
        assert.equal(state.button.getAttribute('aria-pressed'), 'true');
        state.card.hidden = true; state.observers[0].fn();
        assert.equal(state.number.textContent, '0'); assert.equal(state.label.textContent, ' / 1 projects visible');
        state.resize(false);
        assert.deepEqual(state.layout.children, [state.base, state.display]);
        assert.equal(state.number.textContent, '1'); assert.equal(state.label.textContent, ' Projects');
        assert.equal(state.counter.getAttribute('aria-live'), null);
        assert.equal(state.button.getAttribute('aria-pressed'), null);
        assert.equal(state.buttonLabel.innerHTML, 'ALL_PROJECTS');
        assert.equal(state.document.activeElement, state.button);
        assert.equal(state.card.hidden, true);
    });
}

for (const missing of ['section', '.deploy-layout', '.deploy-display', '.command-base', '[data-project-grid]', '.filter-count', '.cmd-text', 'matchMedia', 'MutationObserver']) {
    test(`project layout leaves the original archive intact when ${missing} is unavailable`, () => {
        const state = runtime({ missing }); state.init();
        assert.equal(state.observers.length, 0); assert.equal(state.handlers.length, 0); assert.equal(state.classes.size, 0);
        assert.equal(state.section.dataset.projectLayoutReady, undefined);
        assert.equal(state.base.parentElement, state.layout); assert.equal(state.label.textContent, ' Projects');
    });
}

test('project layout starts after card rendering, before reveals, and remains landing-only', () => {
    const app = fs.readFileSync(path.join(root, 'assets/js/app.js'), 'utf8');
    assert.ok(app.indexOf("'initProjectFilter'") < app.indexOf("'initProjectLayout'"));
    assert.ok(app.indexOf("'initProjectLayout'") < app.indexOf("'initScrollReveal'"));
    const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
    assert.ok(html.indexOf('projects-layout.js?v=') < html.indexOf('assets/js/app.js?v='));
    assert.equal(fs.readFileSync(path.join(root, 'tools/blackhole-qr/index.html'), 'utf8').includes('projects-layout.js'), false);
    assert.equal(source.includes('mountProjectFilter'), false);
    assert.equal(source.includes('mountProjectModal'), false);
});
