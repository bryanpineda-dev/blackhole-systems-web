const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { test } = require('node:test');
const root = path.resolve(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const headings = {
    en: 'Websites and custom software,<br>from design to implementation.',
    es: 'Sitios web y software a medida,<br>del diseño a la implementación.'
};
function setup(language) {
    const context = vm.createContext({ window: {}, URL, document: { documentElement: { lang: language } } });
    for (const file of ['locales/es', 'modules/i18n', 'modules/projects-data', 'modules/projects-render', 'modules/assistant/assistant-data', 'modules/assistant/assistant-router', 'modules/assistant/assistant-session', 'modules/assistant/assistant-handoff']) {
        vm.runInContext(read('assets/js/' + file + '.js'), context);
    }
    return context.window;
}

test('both authored headings retain the approved wording and company positioning', () => {
    const copy = JSON.parse(read('resources/locales/es.json'));
    assert.equal(copy.html['#about .section-heading'], headings.es);
    assert.equal(copy.text.About, 'Acerca de');
    assert.equal(copy.text['Systems We Can Build'], '¿Qué podemos desarrollar?');
    for (const [language, file] of [['en', 'index.html'], ['es', 'es/index.html']]) {
        const html = read(file);
        assert.ok(html.includes('<h2 class="section-heading">' + headings[language] + '</h2>'));
        assert.doesNotMatch(html, /Bryan|Sobre mí|SOBRE_MÍ|One developer|conmigo|my role|What I Built|I will review/);
        assert.doesNotMatch(html, /mailto:bpineda@|"founder"\s*:/);
        assert.equal([...html.matchAll(/class="review-card"/g)].length, 4);
        assert.equal([...html.matchAll(/data-project-id="BH-/g)].length, 24);
    }
});

for (const language of ['en', 'es']) {
    test(language + ': public project metadata omits personal roles without changing the registry', () => {
        const window = setup(language), namespace = window.BlackholeSystemsProjects;
        const original = JSON.stringify(namespace.projects);
        for (const project of namespace.projects) {
            const html = namespace.renderProjectMeta(project);
            assert.doesNotMatch(html, /Solo Developer|Desarrollador único/);
            assert.equal([...html.matchAll(/<dt>/g)].length, 3);
        }
        assert.equal(JSON.stringify(namespace.projects), original);
    });
    test(language + ': assistant answers and WhatsApp drafts use the company name', () => {
        const window = setup(language), BH = window.BlackholeSystems, data = BH.assistantData;
        const messages = language === 'es'
            ? ['Quiero una tienda, ¿cuánto cuesta?', '¿Cuándo pueden entregar mi sitio web?', '¿Cómo puedo contactarles?']
            : ['I need a website. How much does it cost?', 'What is the timeline?', 'How can I contact you?'];
        for (const message of messages) {
            const router = BH.Assistant.createRouter(data.serviceCatalog, window.BlackholeSystemsProjects.projects);
            const response = BH.Assistant.createHandoff({ ...data, router }).buildResponse(message);
            assert.doesNotMatch(response.html + decodeURIComponent(response.whatsappUrl), /Bryan/);
            assert.ok(decodeURIComponent(response.whatsappUrl).includes('Blackhole Systems'));
            if (language === 'es' && response.html.includes('?')) assert.ok(response.html.includes('¿'));
        }
    });
}

test('all assistant service questions carry complete EN/ES punctuation', () => {
    const { BlackholeSystems: BH } = setup('es');
    for (const service of Object.values(BH.assistantData.serviceCatalog).filter(item => item.kind === 'service')) {
        assert.match(service.question, /\?$/);
        assert.match(service.es.question, /^¿.*\?$/);
    }
    assert.ok(BH.localeMessages.es['quote.received'].includes('Blackhole Systems'));
    assert.doesNotMatch(BH.localeMessages.es['quote.received'], /Recibí tu|Revisaré|me pondré/);
});
