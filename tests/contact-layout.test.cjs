const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { test } = require('node:test');

const root = path.resolve(__dirname, '..');
const source = fs.readFileSync(path.join(root, 'assets/js/modules/contact-layout.js'), 'utf8');

function element(name) {
    const node = { name, dataset: {}, children: [], parentNode: null, hidden: false };
    node.detach = () => {
        if (node.parentNode) node.parentNode.children.splice(node.parentNode.children.indexOf(node), 1);
        node.parentNode = null;
    };
    node.append = child => { child.detach(); child.parentNode = node; node.children.push(child); };
    node.insertBefore = (child, before) => {
        child.detach(); const index = before ? node.children.indexOf(before) : node.children.length;
        assert.ok(index >= 0); child.parentNode = node; node.children.splice(index, 0, child);
    };
    Object.defineProperty(node, 'nextSibling', { get() { return node.parentNode?.children[node.parentNode.children.indexOf(node) + 1] || null; } });
    return node;
}

function runtime({ compact = true, legacy = false, missing, registry = true } = {}) {
    const section = element('section'), layout = element('layout'), intro = element('intro');
    const panel = element('formPanel'), process = element('process'), paragraph = element('paragraph'), tail = element('tail'), form = element('form');
    intro.append(paragraph); intro.append(process); intro.append(tail); panel.append(form);
    layout.append(intro); layout.append(panel);
    const targets = { '.contact-launch-layout': layout, '.launch-console': intro, '.launch-form-panel': panel, '.launch-process-panel': process };
    section.querySelector = selector => selector === missing ? null : targets[selector];
    const classes = new Set(), handlers = [], groups = [];
    let created = 0;
    const media = { matches: compact };
    if (legacy) media.addListener = fn => handlers.push(fn);
    else media.addEventListener = (name, fn) => { assert.equal(name, 'change'); handlers.push(fn); };
    const context = { window: { BlackholeSystems: {} }, document: {
        querySelector: selector => { assert.equal(selector, '#contact'); return missing === '#contact' ? null : section; },
        documentElement: { classList: { add: name => classes.add(name) } },
        createElement: tag => { assert.equal(tag, 'div'); created++; return element('stage'); }
    } };
    if (missing !== 'matchMedia') context.window.matchMedia = query => { assert.equal(query, '(max-width: 1024px)'); return media; };
    if (registry) context.window.BlackholeSystems.registerScrollRevealGroups = items => groups.push(...items);
    vm.runInNewContext(source, context);
    return { section, layout, intro, panel, process, paragraph, tail, form, classes, handlers, groups,
        init: context.window.BlackholeSystems.initContactLayout, created: () => created,
        resize(value) { media.matches = value; handlers.forEach(fn => fn()); }
    };
}

for (const compact of [true, false]) for (const legacy of [true, false]) {
    test(`Contact moves only its original process and restores its exact desktop position (compact=${compact}, legacy=${legacy})`, () => {
        const state = runtime({ compact, legacy }); state.init(); state.init();
        assert.equal(state.created(), 1); assert.equal(state.handlers.length, 1); assert.equal(state.groups.length, 1);
        assert.equal(state.section.dataset.contactLayoutReady, 'true'); assert.ok(state.classes.has('has-contact-layout'));
        const stage = state.layout.children[2];
        assert.equal(stage.className, 'contact-process-stage'); assert.equal(stage.hidden, !compact);
        assert.equal(state.process.parentNode, compact ? stage : state.intro);
        assert.equal(state.groups[0].selector, '#contact .contact-process-stage');
        assert.equal(state.groups[0].preset, 'fade-up'); assert.equal(state.groups[0].repeat, true);
        state.resize(true); assert.equal(state.process.parentNode, stage); assert.equal(stage.hidden, false);
        state.resize(false); assert.deepEqual(state.intro.children, [state.paragraph, state.process, state.tail]);
        assert.equal(stage.hidden, true); assert.equal(stage.children.length, 0);
        assert.equal(state.form.parentNode, state.panel); assert.equal(state.panel.parentNode, state.layout);
        state.resize(true); state.tail.detach(); state.resize(false);
        assert.deepEqual(state.intro.children, [state.paragraph, state.process]);
    });
}

for (const missing of ['#contact', '.contact-launch-layout', '.launch-console', '.launch-form-panel', '.launch-process-panel', 'matchMedia']) {
    test(`Contact fails open without allocating layout state when ${missing} is missing`, () => {
        const state = runtime({ missing }); state.init();
        assert.equal(state.created(), 0); assert.equal(state.handlers.length, 0); assert.equal(state.groups.length, 0);
        assert.equal(state.classes.size, 0); assert.equal(state.process.parentNode, state.intro);
        assert.equal(state.section.dataset.contactLayoutReady, undefined);
    });
}

test('Contact remains readable if reveal registration is unavailable', () => {
    const state = runtime({ registry: false }); state.init();
    assert.equal(state.layout.children[2].hidden, false); assert.equal(state.process.parentNode, state.layout.children[2]);
});

test('Contact initializes before reveal collection and remains landing-only', () => {
    const app = fs.readFileSync(path.join(root, 'assets/js/app.js'), 'utf8');
    assert.ok(app.indexOf("'initContactLayout'") < app.indexOf("'initScrollReveal'"));
    const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
    const entry = html.indexOf('assets/js/modules/contact-layout.js?v=');
    assert.ok(entry > 0 && entry < html.indexOf('assets/js/app.js?v='));
    assert.equal(fs.readFileSync(path.join(root, 'tools/blackhole-qr/index.html'), 'utf8').includes('contact-layout.js'), false);
});
