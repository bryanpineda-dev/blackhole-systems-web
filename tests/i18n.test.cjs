const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { test } = require('node:test');
const root = path.resolve(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
function load(lang = 'es') {
    const context = vm.createContext({ window: {}, document: { documentElement: { lang } } });
    for (const file of ['assets/js/locales/es.js', 'assets/js/locales/projects-es.js', 'assets/js/modules/i18n.js', 'assets/js/modules/projects-data.js', 'assets/js/modules/projects-media.js', 'assets/js/modules/projects-render.js']) vm.runInContext(read(file), context);
    return context.window;
}
test('locale helpers use authored fallbacks, own keys and literal parameter interpolation', () => {
    const BH = load().BlackholeSystems;
    assert.equal(BH.I18n.locale(), 'es');
    assert.equal(BH.I18n.translate('header.open', 'Open navigation menu'), 'Abrir menú');
    assert.equal(BH.I18n.translate('unknown', 'Original'), 'Original');
    assert.equal(BH.I18n.translate('constructor', 'Original'), 'Original');
    assert.equal(BH.I18n.translate('quote.required', 'Required', { field: '$& <nombre>' }), 'Completá $& <nombre>.');
    assert.equal(load('en').BlackholeSystems.I18n.translate('header.open', 'Open navigation menu'), 'Open navigation menu');
    assert.equal(load('fr').BlackholeSystems.I18n.locale(), 'en');
    assert.equal(BH.I18n.assetUrl('assets/icons/icons.svg'), '/assets/icons/icons.svg');
    assert.equal(load('en').BlackholeSystems.I18n.assetUrl('assets/icons/icons.svg'), 'assets/icons/icons.svg');
});
test('all 24 Spanish project views preserve original machine records, links and technology keys', () => {
    const window = load(), BH = window.BlackholeSystems, namespace = window.BlackholeSystemsProjects;
    const original = JSON.stringify(namespace.projects);
    assert.equal(namespace.projects.length, 24);
    for (const record of namespace.projects) {
        const view = BH.I18n.project(record);
        assert.equal(view.id, record.id); assert.equal(view.name, record.name); assert.equal(view.url, record.url); assert.equal(view.sourceUrl, record.sourceUrl);
        assert.equal(view.stack, record.stack); assert.equal(view.filters, record.filters); assert.equal(view.preview, record.preview);
        assert.equal(view.built.length, record.built.length); assert.equal(view.systems.length, record.systems.length);
        assert.notEqual(view.summary, record.summary); assert.equal(view.role, 'Desarrollador único');
        const html = namespace.renderProjectCard(record);
        assert.ok(html.includes('VER_DETALLES')); assert.ok(html.includes('src="/assets/images/'));
        assert.ok(html.includes(view.summary));
    }
    assert.equal(JSON.stringify(namespace.projects), original);
    assert.equal(BH.I18n.project(namespace.projects[0], 'en'), namespace.projects[0]);
    const unknown = { id: 'constructor' }; assert.equal(BH.I18n.project(unknown), unknown);
});
test('four static entries have their own canonical, reciprocal languages and no prototype transport', () => {
    for (const pair of [
        [{ file: 'index.html', path: '/', lang: 'en' }, { file: 'es/index.html', path: '/es/', lang: 'es' }],
        [{ file: 'tools/blackhole-qr/index.html', path: '/tools/blackhole-qr/', lang: 'en' }, { file: 'es/herramientas/generador-qr/index.html', path: '/es/herramientas/generador-qr/', lang: 'es' }]
    ]) for (const entry of pair) {
        const html = read(entry.file);
        assert.ok(html.includes('<html lang="' + entry.lang + '">'));
        assert.ok(html.includes('rel="canonical" href="https://blackholesys.com' + entry.path + '"'));
        for (const alternate of pair) assert.ok(html.includes('hreflang="' + alternate.lang + '" href="https://blackholesys.com' + alternate.path + '"'));
        assert.ok(html.includes('hreflang="x-default" href="https://blackholesys.com' + pair[0].path + '"'));
        assert.ok(html.includes('content="index, follow"'));
        assert.doesNotMatch(html, /__prototype__|BHPrototype|\/prototype\/|noindex/);
        if (entry.path === '/' || entry.path === '/es/') {
            assert.equal([...html.matchAll(/class="dossier-card"/g)].length, 24);
            assert.ok(html.includes('data-project-locale="' + entry.lang + '"'));
            assert.ok(html.includes('https://admin.blackholesys.com/api/leads'));
        }
    }
});
test('localized manifest and sitemap point only to real public equivalents', () => {
    const manifest = JSON.parse(read('es/site.webmanifest'));
    assert.equal(manifest.lang, 'es'); assert.equal(manifest.start_url, '/es/');
    assert.ok(manifest.icons.every(icon => icon.src.startsWith('/assets/')));
    assert.equal([...read('sitemap.xml').matchAll(/<loc>/g)].length, 4);
    assert.doesNotMatch(read('sitemap.xml'), /2026-07-30|<priority>|<changefreq>/);
});
