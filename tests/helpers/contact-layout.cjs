const assert = require('node:assert/strict');

async function frames(page) {
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
}

async function scroll(page, top) {
    await page.evaluate(top => scrollTo({ top, behavior: 'instant' }), top);
    await frames(page);
}

async function revealed(page, selector) {
    await page.waitForFunction(selector => {
        const e = document.querySelector(selector);
        return e.classList.contains('is-revealed') && getComputedStyle(e).opacity === '1' &&
            e.getAnimations().every(animation => animation.playState !== 'running');
    }, selector);
}

async function measure(page) {
    return page.evaluate(() => {
        const one = s => document.querySelector(s), section = one('#contact'), form = one('#contact form');
        const intro = one('#contact .launch-console'), process = one('#contact .launch-process-panel');
        const flowTop = e => { let y = 0; for (let n = e; n; n = n.offsetParent) y += n.offsetTop; return y; };
        const box = e => ({ top: flowTop(e) - flowTop(section), x: e.getBoundingClientRect().left, width: e.offsetWidth, height: e.offsetHeight });
        const groups = [...form.querySelectorAll('.form-grid > .form-group')];
        const grid = form.querySelector('.form-grid'), columns = getComputedStyle(grid).gridTemplateColumns.split(' ').length;
        const first = groups[0].getBoundingClientRect(), next = groups[columns].getBoundingClientRect();
        const p = intro.querySelector(':scope > .body-text');
        return { sectionHeight: section.offsetHeight, intro: box(intro), form: box(form), process: box(process),
            firstFieldOffset: flowTop(one('#firstName')) - flowTop(section), groupGap: next.top - first.bottom,
            gridGap: getComputedStyle(grid).rowGap, margins: groups.map(e => getComputedStyle(e).marginBottom),
            messageMargin: getComputedStyle(one('#message').closest('.form-group')).marginBottom,
            paragraphMargin: getComputedStyle(p).marginBottom, introPadding: getComputedStyle(intro).paddingBottom,
            paragraphToForm: form.getBoundingClientRect().top - p.getBoundingClientRect().bottom,
            formBeforeProcess: Boolean(form.compareDocumentPosition(process) & Node.DOCUMENT_POSITION_FOLLOWING),
            processInIntro: intro.contains(process), formCount: section.querySelectorAll('form').length,
            processCount: section.querySelectorAll('.launch-process-panel').length, stepCount: process.querySelectorAll('li').length,
            overflow: document.documentElement.scrollWidth > innerWidth,
            clipped: [...section.querySelectorAll('h2,p,label,strong,button')].filter(e => e.checkVisibility() && e.scrollWidth > e.clientWidth + 1).map(e => e.textContent.trim()),
            fields: [...form.querySelectorAll('input,select,textarea,button')].map(e => ({
                id: e.id, name: e.name, type: e.type, required: e.required, maxLength: e.getAttribute('maxlength'),
                autocomplete: e.getAttribute('autocomplete'), label: e.id ? section.querySelector('label[for="' + e.id + '"]')?.textContent.trim() : null
            })), endpoints: { local: form.dataset.leadEndpointLocal, production: form.dataset.leadEndpointProduction, channel: form.dataset.leadChannel }
        };
    });
}

function assertLayout(snapshot, compact) {
    assert.equal(snapshot.overflow, false); assert.deepEqual(snapshot.clipped, []);
    assert.equal(snapshot.formCount, 1); assert.equal(snapshot.processCount, 1); assert.equal(snapshot.stepCount, 4);
    assert.equal(snapshot.messageMargin, '25px');
    if (compact) {
        assert.equal(snapshot.processInIntro, false); assert.equal(snapshot.formBeforeProcess, true);
        assert.ok(snapshot.intro.top + snapshot.intro.height <= snapshot.form.top);
        assert.ok(snapshot.form.top + snapshot.form.height <= snapshot.process.top);
        assert.equal(snapshot.paragraphMargin, '0px'); assert.equal(snapshot.introPadding, '0px');
        assert.ok(snapshot.margins.every(margin => margin === '0px'));
        assert.ok(Math.abs(snapshot.paragraphToForm - 40) <= .5, 'effective paragraph-to-form gap is 40px');
        assert.ok(Math.abs(snapshot.groupGap - 20) <= 1, 'grid alone owns field spacing');
        assert.ok(Math.abs(snapshot.process.top - snapshot.form.top - snapshot.form.height - 40) <= 1, 'single form-to-process gap');
    } else {
        assert.equal(snapshot.processInIntro, true); assert.equal(snapshot.formBeforeProcess, false);
        assert.equal(snapshot.paragraphMargin, '15px'); assert.equal(snapshot.introPadding, '30px');
        assert.ok(snapshot.margins.every(margin => margin === '25px'));
        assert.ok(Math.abs(snapshot.groupGap - 45) <= 1);
    }
}

module.exports = { frames, scroll, revealed, measure, assertLayout };
