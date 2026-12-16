const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { test } = require('node:test');
const root = path.resolve(__dirname, '..');
const source = fs.readFileSync(path.join(root, 'assets/js/modules/text-reflow.js'), 'utf8');

function runtime({ font = 16, legacy = false, missing } = {}) {
    function node(name, text = '') {
        const attrs = new Map();
        const item = { children: [], setAttribute: (k, v) => attrs.set(k, v), hasAttribute: k => attrs.has(k),
            toggleAttribute: (k, value) => value ? attrs.set(k, '') : attrs.delete(k),
            append(child) { this.children.push(child); }, replaceChildren() { this.children = []; text = ''; } };
        Object.defineProperty(item, 'textContent', { get: () => item.children.length ? item.children.map(c => c.textContent).join('') : text });
        Object.defineProperty(item, 'innerHTML', { get: () => item.children.length ? item.children.map(c => c.name === 'wbr' ? '<wbr>' : c.textContent).join('') : text,
            set: value => { text = value; item.children = []; } });
        item.name = name;
        return item;
    }
    const html = node('html'), body = node('body'), label = node('span', 'LIVE_URL');
    const projects = { querySelectorAll: () => [label] }, observers = [], events = [], queue = [];
    const document = { documentElement: missing === 'root' ? null : html, body: missing === 'body' ? null : body,
        getElementById: () => missing === 'projects' ? null : projects,
        createElement: name => node(name), createTextNode: text => node('text', text) };
    const window = { BlackholeSystems: {}, getComputedStyle: () => ({ fontSize: font + 'px' }),
        requestAnimationFrame: fn => { queue.push(fn); return queue.length; },
        addEventListener: (name, fn) => events.push({ name, fn }) };
    function observer(kind) { return class {
        constructor(fn) { this.kind = kind; this.fn = fn; observers.push(this); }
        observe(target, options) { this.target = target; this.options = options; }
    }; }
    if (!legacy) window.ResizeObserver = observer('resize');
    window.MutationObserver = observer('mutation');
    if (missing === 'MutationObserver') delete window.MutationObserver;
    if (missing === 'requestAnimationFrame') delete window.requestAnimationFrame;
    vm.runInNewContext(source, { document, window });
    return { html, body, label, projects, observers, events, queue, init: window.BlackholeSystems.initTextReflow,
        font(value) { font = value; }, flush() { const pending = queue.splice(0); pending.forEach(fn => fn()); } };
}

for (const legacy of [false, true]) test(`font reflow observes once and restores labels (fallback=${legacy})`, () => {
    const state = runtime({ legacy }); state.init(); state.init();
    assert.equal(state.body.children.length, 1);
    assert.ok(state.html.hasAttribute('data-text-reflow-ready'));
    assert.equal(state.html.hasAttribute('data-text-reflow-enlarged'), false);
    assert.equal(state.observers.length, 2);
    assert.equal(state.observers[0].target, legacy ? state.html : state.body.children[0]);
    assert.equal(state.observers[1].target, state.projects);
    assert.equal(state.events.length, legacy ? 1 : 0);
    state.font(32); state.observers[0].fn(); state.observers[1].fn();
    assert.equal(state.queue.length, 1); state.flush();
    assert.ok(state.html.hasAttribute('data-text-reflow-enlarged'));
    assert.equal(state.label.innerHTML, 'LIVE_<wbr>URL');
    state.label.innerHTML = 'SOURCE_CODE'; state.observers[1].fn(); state.flush();
    assert.equal(state.label.innerHTML, 'SOURCE_<wbr>CODE');
    state.label.innerHTML = 'LIVE_URL'; state.observers[1].fn(); state.flush();
    assert.equal(state.label.innerHTML, 'LIVE_<wbr>URL');
    state.observers[1].fn(); state.flush(); assert.equal(state.label.innerHTML, 'LIVE_<wbr>URL');
    state.font(16); state.observers[0].fn(); state.flush();
    assert.equal(state.html.hasAttribute('data-text-reflow-enlarged'), false);
    assert.equal(state.label.innerHTML, 'LIVE_URL');
});

test('an enlarged first load uses the authored 16px baseline, not the startup font', () => {
    const state = runtime({ font: 32 }); state.init();
    assert.ok(state.html.hasAttribute('data-text-reflow-enlarged'));
    assert.equal(state.label.innerHTML, 'LIVE_<wbr>URL');
    const css = fs.readFileSync(path.join(root, 'assets/css/base.css'), 'utf8');
    assert.match(css, /html\s*\{[^}]*font-size:\s*16px/s);
});

for (const missing of ['root', 'body', 'MutationObserver', 'requestAnimationFrame']) {
    test(`missing ${missing} leaves original content intact`, () => {
        const state = runtime({ missing }); state.init();
        assert.equal(state.body.children.length, 0); assert.equal(state.observers.length, 0);
        assert.equal(state.html.hasAttribute('data-text-reflow-ready'), false);
        assert.equal(state.label.innerHTML, 'LIVE_URL');
    });
}

test('standalone pages detect enlarged text without project-label observers', () => {
    const state = runtime({ missing: 'projects', font: 32 }); state.init();
    assert.equal(state.body.children.length, 1); assert.equal(state.observers.length, 1);
    assert.ok(state.html.hasAttribute('data-text-reflow-enlarged'));
    assert.equal(state.label.innerHTML, 'LIVE_URL');
});

test('text reflow runs before locale controls and is available on the standalone QR page', () => {
    const app = fs.readFileSync(path.join(root, 'assets/js/app.js'), 'utf8');
    assert.ok(app.indexOf("'initProjectLayout'") < app.indexOf("'initTextReflow'"));
    assert.ok(app.indexOf("'initTextReflow'") < app.indexOf("'initScrollReveal'"));
    const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
    assert.ok(html.indexOf('text-reflow.js?v=') < html.indexOf('assets/js/app.js?v='));
    const qr = fs.readFileSync(path.join(root, 'tools/blackhole-qr/index.html'), 'utf8');
    assert.ok(qr.includes('text-reflow.js'));
    assert.ok(qr.indexOf('text-reflow.js') < qr.indexOf('page-boot.js'));
    assert.ok(app.indexOf("'initTextReflow'") < app.indexOf("'initLocaleControls'"));
    assert.equal(source.includes('innerWidth'), false);
});
