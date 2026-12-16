const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { test } = require('node:test');

function outputContext(current, check = false) {
    const source = fs.readFileSync(path.join(__dirname, '../scripts/build-pages.cjs'), 'utf8');
    const boundary = source.indexOf('async function buildPages()');
    assert.ok(boundary > 0);
    const writes = [], diagnostics = [];
    const files = {
        readFile: async () => current,
        mkdir: async () => writes.push('mkdir'),
        writeFile: async () => writes.push('write')
    };
    const context = vm.createContext({
        __dirname: path.resolve(__dirname, '../scripts'),
        process: { argv: check ? ['--check'] : [] },
        console: { error: value => diagnostics.push(value) },
        require: name => name === 'node:fs/promises' ? files : name === 'playwright' ? {} : require(name)
    });
    // Exercise the generator I/O boundary without launching a browser or writing files.
    vm.runInContext(source.slice(0, boundary), context);
    return { context, output: vm.runInContext('output', context), writes, diagnostics };
}

test('page generation ignores CRLF-only checkout differences without rewriting files', async () => {
    for (const check of [false, true]) {
        const run = outputContext('first\r\nsecond\r\n', check);
        await run.output('fixture.txt', 'first\nsecond\n');
        assert.deepEqual(run.writes, []);
        assert.equal(vm.runInContext('changed.length', run.context), 0);
        assert.deepEqual(run.diagnostics, []);
    }
});

test('page generation check still detects actual content changes without writing files', async () => {
    const run = outputContext('first\r\nold\r\n', true);
    await run.output('fixture.txt', 'first\nnew\n');
    assert.deepEqual(run.writes, []);
    assert.deepEqual([...vm.runInContext('changed', run.context)], ['fixture.txt']);
    assert.equal(run.diagnostics.length, 1);
});
