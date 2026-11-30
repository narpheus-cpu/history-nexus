import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';

const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
const fileSource = await readFile(new URL('../files.js', import.meta.url), 'utf8');
const embedded = html.match(/<script id="fileControls09">\n([\s\S]*?)\ninit07\(\)\.then/);
assert(embedded && embedded[1] === fileSource, 'Run node scripts/build-files.mjs after modifying files.js');
new vm.Script(fileSource);
const lines = html.split(/\r?\n/);
const baseFunctions = lines.filter(line => /^function (stable|keepVariant|assertSafeData08|mergeMind|merge|parts|validatedRemote)\(/.test(line) || /^const norm=/.test(line));
const elements = new Map();
const element = id => {
  if (!elements.has(id)) elements.set(id, { value: '', textContent: '', disabled: false, files: [] });
  return elements.get(id);
};
const sandbox = { structuredClone, $: element };
vm.createContext(sandbox);
const run = expression => vm.runInContext(expression, sandbox);
run(baseFunctions.join('\n'));
const history = JSON.parse(await readFile(new URL('../data/database.json', import.meta.url), 'utf8'));
const mind = JSON.parse(await readFile(new URL('../data/mindmap.json', import.meta.url), 'utf8'));
Object.assign(sandbox, {
  EMPTY_M: { schema_version: 1, kind: 'mindmap', concepts: [], relations: [] },
  EMPTY_H: { schema_version: 1, sources: [], events: [], relations: [] },
  types: { direct: '', indirect: '', background: '' },
  regionNames: Object.fromEntries(vm.runInNewContext(`(${html.match(/const fullRegionOrder=(\[[^;]+\]);/)[1]})`).map(id => [id, id]))
});
run(fileSource.split('// UI integration.')[0]);
const copy = value => JSON.parse(JSON.stringify(value));
const node = (id, title, description = title) => ({ id, title, description });
const patchA = { schema_version: 1, kind: 'mindmap', concepts: [node('online_a', 'A 개념')], relations: [] };
const patchB = { schema_version: 1, kind: 'mindmap', concepts: [node('private_b', '비공개 B 개념')], relations: [] };
Object.assign(sandbox, { remote: copy(mind), patchA, patchB });
let published = run("publishFile09(remote,patchA,'A.JSON','mind','file-a')");
assert.equal(published.out.file_catalog.files.length, 2);
assert.equal(published.out.file_catalog.files[0].id, 'legacy');
assert.equal(published.out.file_catalog.files[1].name, 'A.JSON');
assert.deepEqual(copy(sandbox.remote), mind, 'Publishing must not mutate the previous public data');
assert(!JSON.stringify(published).includes('private_b'), 'Local B must never enter online A');
sandbox.published = copy(published.out);
sandbox.view = run("materializeFile09(published, published.file_catalog.files[1].patch, 'mind')");
assert.deepEqual(copy(sandbox.view.concepts), patchA.concepts);
assert.equal(sandbox.view.relations.length, 0);
assert(!sandbox.view.file_catalog, 'Selected export must not include the other file catalog');
let renamed = run("renamePublicFile09(published,'file-a','A 이름 변경','mind')");
assert.equal(renamed.file_catalog.files[1].name, 'A 이름 변경');
assert.deepEqual(copy(renamed.concepts), copy(published.out.concepts));
assert.deepEqual(copy(renamed.file_catalog.files[1].patch), patchA);
assert.equal(sandbox.published.file_catalog.files[1].name, 'A.JSON');
const snapshot = { version: 1, history: [], mind: [{ id: 'file-b', name: 'B.JSON', active: false, patch: patchB }] };
sandbox.snapshot = copy(snapshot);
let local = run("renameLocalFile09(snapshot,'mind','file-b','B 새 이름')");
assert.equal(local.mind[0].name, 'B 새 이름');
assert.equal(local.mind[0].active, false);
assert.deepEqual(copy(local.mind[0].patch), patchB);
assert.deepEqual(copy(sandbox.snapshot), snapshot);
for (const name of ['', '   ', 'x'.repeat(161), 'bad\nname']) { sandbox.badName = name; assert.throws(() => run('fileName09(badName)')); }
assert.throws(() => run("renamePublicFile09(published,'missing','name','mind')"), /변경/);
assert.throws(() => run("renameLocalFile09(snapshot,'mind','missing','name')"), /찾을 수/);
assert.throws(() => run("publicFiles09({...published,file_catalog:{version:1,files:[]}},'mind')"), /목록 형식/);
let same = run("publishFile09(published,patchA,'A.JSON','mind','ignored-id')");
assert.equal(same.id, 'file-a');
assert.equal(same.out.file_catalog.files.length, 2, 'Identical file/name re-upload is a no-op');
let next = run("publishFile09(published,patchA,'A 복사본.JSON','mind','file-copy')");
assert.equal(next.out.file_catalog.files.length, 3, 'Different file labels are retained even when item IDs overlap');
sandbox.crossPatch = { schema_version: 1, kind: 'mindmap', concepts: [node('b', '로컬 개념')], relations: [{ id: 'ab', from: 'online_a', to: 'b', type: '관련', description: '참조' }] };
let view = run("materializeFile09(published,crossPatch,'mind')");
assert.deepEqual(new Set(view.concepts.map(c => c.id)), new Set(['online_a', 'b']));
assert.equal(view.concepts.length, 2, 'Only required endpoint dependencies should be added');
sandbox.brokenPatch = { schema_version: 1, kind: 'mindmap', concepts: [], relations: [{ id: 'missing', from: 'online_a', to: 'absent', type: '관련', description: '참조' }] };
assert.throws(() => run("materializeFile09(published,brokenPatch,'mind')"), /필요한 항목/);
sandbox.history = history;
let historyFile = run("publishFile09(history,{schema_version:1,sources:[],events:[],relations:[]},'역사 파일.JSON','history','history-file')");
assert.equal(historyFile.out.file_catalog.files.length, 2);
assert.deepEqual(copy(historyFile.out.events), history.events);
sandbox.historyPatch = { schema_version: 1, sources: [], events: [], relations: [history.relations[0]] };
view = run("materializeFile09(history,historyPatch,'history')");
assert.equal(view.events.length, 2);
assert.equal(view.relations.length, 1);
assert(view.sources.length > 0, 'Source dependencies must remain available');
const requests = [];
Object.assign(sandbox, {
  mode: 'mind', busy: false, staged: copy(patchA), publishedM: copy(mind), localM: copy(patchB),
  crypto: { randomUUID: () => 'online-upload-id' }, confirm: () => true,
  cfg: () => ({ repo: 'example/test', branch: 'main', token: 'test-memory-only' }),
  encode: value => Buffer.from(value).toString('base64'), decode: value => Buffer.from(value, 'base64').toString(),
  remote06: async (config, mode, method, body) => { requests.push({ mode, method, body }); return method === 'GET' ? { encoding: 'base64', sha: 'expected-remote-sha', content: Buffer.from(JSON.stringify(mind)).toString('base64') } : { commit: { sha: 'test-commit' } }; },
  selectFile09: (key, mode) => { sandbox.chosen = { key, mode }; }
});
element('uploadTarget').value = 'online';
element('jsonFile').files = [{ name: 'A.JSON' }];
run(fileSource.split(/\r?\n/).find(line => line.startsWith("$('githubApply').onclick=")));
await element('githubApply').onclick();
assert.equal(requests.length, 2);
assert.equal(requests[1].body.sha, 'expected-remote-sha', 'Remote writes must retain the SHA concurrency guard');
const body = JSON.parse(Buffer.from(requests[1].body.content, 'base64').toString());
assert.equal(body.file_catalog.files.at(-1).name, 'A.JSON');
assert(!JSON.stringify(body).includes('private_b'), 'Online handler must not send local data');
assert.equal(sandbox.chosen.key, 'online:online-upload-id');
assert.equal(sandbox.busy, false);
assert.deepEqual(copy(sandbox.localM), patchB);
console.log('PASS: standalone build parity, online/local file identity, isolated views and dependencies, safe rename, catalog preservation, duplicate uploads, public payload isolation and SHA guard.');
