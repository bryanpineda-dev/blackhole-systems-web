/** Page-language helpers. Content is served statically; no redirects or persistence. */
(function (BH) {
    'use strict';
    const locale = () => typeof document !== 'undefined' && document.documentElement.lang === 'es' ? 'es' : 'en';
    const translate = (key, fallback, values = {}, language = locale()) => {
        const catalog = BH.localeMessages?.[language];
        const message = catalog && Object.hasOwn(catalog, key) ? catalog[key] : fallback;
        return String(message).replace(/\{([a-zA-Z]+)\}/g, (token, name) => Object.hasOwn(values, name) ? String(values[name]) : token);
    };
    const project = (record, language = locale()) => {
        const translations = BH.projectLocales?.[language];
        if (!translations || !Object.hasOwn(translations, record.id)) return record;
        return {
            ...record, ...translations[record.id],
            role: translate('project.solo', record.role, {}, language),
            status: translate('project.status.' + record.status, record.status, {}, language)
        };
    };
    const assetUrl = value => locale() === 'es' && String(value).startsWith('assets/') ? '/' + value : value;
    BH.I18n = { locale, translate, project, assetUrl };

    BH.initLocaleControls = function initLocaleControls() {
        const root = document.documentElement;
        if (root.hasAttribute('data-locale-ready')) return;
        root.setAttribute('data-locale-ready', 'true');
        const selector = '.sci-fi-form input:not(.form-honeypot), .sci-fi-form textarea, .sci-fi-form select, [data-newsletter-form] input, [data-assistant-input], [data-qr-form] input, [data-qr-form] textarea, [data-qr-form] select';
        const isDirty = () => Array.from(document.querySelectorAll(selector)).some(field => {
            if (field.type === 'file') return field.files.length > 0;
            if (field.type === 'checkbox' || field.type === 'radio') return field.checked !== field.defaultChecked;
            if (field.tagName === 'SELECT') {
                const original = Array.from(field.options).findIndex(option => option.defaultSelected);
                return field.selectedIndex !== Math.max(original, 0);
            }
            return field.value !== field.defaultValue;
        });
        document.querySelectorAll('.locale-switch a').forEach(link => {
            link.addEventListener('click', event => {
                if (link.hasAttribute('aria-current')) {
                    event.preventDefault(); event.stopImmediatePropagation(); return;
                }
                if (isDirty() && !window.confirm(translate('locale.unsaved', 'You have unsaved content. Change language and discard it?'))) {
                    event.preventDefault(); event.stopImmediatePropagation(); return;
                }
                const target = new URL(link.href);
                target.hash = window.location.hash;
                link.href = target.href;
            });
        });
    };
})(window.BlackholeSystems = window.BlackholeSystems || {});
