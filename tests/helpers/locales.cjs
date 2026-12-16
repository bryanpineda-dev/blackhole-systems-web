const frames = page => page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
async function settle(page) {
    await page.evaluate(() => document.fonts.ready);
    await page.waitForFunction(() => !document.querySelector('.page-loader') && !document.body.classList.contains('is-loading'));
    await frames(page); await frames(page);
}
async function enlarge(page, percent) {
    await page.evaluate(percent => {
        if (window.localeTestFonts) for (const [node, font] of window.localeTestFonts) if (node.isConnected) node.style.fontSize = font;
        window.localeTestFonts = null;
        document.documentElement.style.removeProperty('font-size');
        if (percent === 100) return;
        const nodes = [...document.querySelectorAll('body,body *')].filter(node => !node.closest('script,style,svg'));
        const fonts = nodes.map(node => [node, node.style.fontSize, parseFloat(getComputedStyle(node).fontSize)]);
        window.localeTestFonts = fonts.map(([node, original]) => [node, original]);
        document.documentElement.style.fontSize = '200%';
        for (const [node, , size] of fonts) if (Math.abs(parseFloat(getComputedStyle(node).fontSize) - size * 2) > 0.05) node.style.fontSize = size * 2 + 'px';
    }, percent);
    await frames(page); await frames(page);
}
async function inspect(page) {
    return page.evaluate(() => {
        const visible = node => node.getClientRects().length && getComputedStyle(node).visibility !== 'hidden' && !node.closest('[aria-hidden="true"],[hidden],.sr-only,.code-ecosystem');
        const issues = [];
        for (const node of document.querySelectorAll('h1,h2,h3,p,label,button,.btn-glass a,.btn-terminal-sm,.cmd-btn,.locale-switch a,.qr-download-button')) {
            if (!visible(node)) continue;
            const range = document.createRange(); range.selectNodeContents(node); const box = node.getBoundingClientRect();
            if ([...range.getClientRects()].some(rect => rect.width > 0 && (rect.left < box.left - 2 || rect.right > box.right + 2 || ((node.matches('a,button,label') || getComputedStyle(node).overflowY === 'hidden') && (rect.top < box.top - 2 || rect.bottom > box.bottom + 2))))) issues.push(node.textContent.trim().slice(0, 90));
        }
        const title = document.querySelector('.hero-title'), copy = document.querySelector('.hero-description'), actions = document.querySelector('.hero-actions');
        return {
            overflow: document.documentElement.scrollWidth > innerWidth + 1, issues,
            projects: document.querySelectorAll('.dossier-card').length,
            ids: [...document.querySelectorAll('.dossier-card')].map(node => node.dataset.projectId),
            gaps: title ? { titleToCopy: copy.getBoundingClientRect().top - title.getBoundingClientRect().bottom, copyToActions: actions.getBoundingClientRect().top - copy.getBoundingClientRect().bottom } : null,
            qr: document.querySelectorAll('[data-qr-preview] canvas,[data-qr-preview] svg').length,
            qrLogo: document.querySelector('.qr-tool-logo')?.getBoundingClientRect().width
        };
    });
}
module.exports = { frames, settle, enlarge, inspect };
