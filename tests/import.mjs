import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';

// Exercise the application's actual merger and final preview wrapper, without a browser mock for storage.
const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
const lines = html.split(/\r?\n/);
const nodes = new Map();
const element = id => {
  if (!nodes.has(id)) nodes.set(id, { textContent: '', value: '', disabled: true, classList: { toggle() {} } });
  return nodes.get(id);
};
const sandbox = { structuredClone, $: element };
vm.createContext(sandbox);
const selected = lines.filter(line => /^function (stable|keepVariant|assertSafeData08|mergeMind|parts|preview06)\(/.test(line) || /^const norm=/.test(line) || /^const previewBase07=/.test(line));
vm.runInContext(selected.join('\n'), sandbox);
vm.runInContext((await readFile(new URL('../mind-layout.js', import.meta.url), 'utf8')).split('// UI integration.')[0], sandbox);
vm.runInContext((await readFile(new URL('../files.js', import.meta.url), 'utf8')).split('// UI integration.')[0], sandbox);
const run = expression => vm.runInContext(expression, sandbox);
const clone = value => JSON.parse(JSON.stringify(value));
const base = { schema_version: 1, kind: 'mindmap', concepts: [{ id: 'base_node', title: '공통 이름', description: '기존 설명', category: '기존 분류', evidence: '기존 근거' }], relations: [] };
const patch = { schema_version: 1, kind: 'mindmap', concepts: [{ id: 'import_node', title: '공통 이름', description: '다른 출처 설명', category: '추가 분류', evidence: '추가 근거' }, { id: 'import_other', title: '새 개념', description: '새 설명' }], relations: [{ id: 'import_relation', from: 'import_node', to: 'import_other', type: '관련', description: '가져온 개념 사이 연결' }] };
sandbox.base = clone(base);
sandbox.patch = clone(patch);
let result = run('mergeMind(base, patch)');
assert.equal(result.errors.length, 0, result.errors.join('\n'));
assert.equal(result.warnings.length, 1);
assert.equal(result.out.concepts.length, 3);
assert.equal(result.out.relations[0].from, 'import_node');
assert.equal(result.out.concepts.find(c => c.id === 'base_node').description, '기존 설명');
assert.deepEqual(clone(sandbox.base), base, 'Must not mutate published data');
assert.deepEqual(clone(sandbox.patch), patch, 'Must not mutate the imported patch');
sandbox.merged = clone(result.out);
result = run('mergeMind(merged, patch)');
assert.equal(result.errors.length, 0);
assert.equal(result.out.concepts.length, 3, 'Reimport must not duplicate IDs');
assert(Object.values(result.counts).every(n => n === 0), 'Reimport must be a no-op');
result = run("mergeMind(base,{schema_version:1,kind:'mindmap',concepts:[{id:'base_node',description:'추가 해석',evidence:'추가 근거'}],relations:[]})");
assert.equal(result.errors.length, 0);
assert.equal(result.out.concepts[0].description, '기존 설명');
assert(result.out.concepts[0].interpretations.some(x => x.text === '추가 해석'));
result = run("mergeMind(base,{schema_version:1,kind:'mindmap',concepts:[{id:'base_node',category:'다른 분류'}],relations:[]})");
assert(result.errors.some(x => x.includes('충돌')), 'Same-ID core conflicts must remain blocked');
result = run("mergeMind(base,{schema_version:1,kind:'mindmap',concepts:[],relations:[{id:'broken',from:'base_node',to:'missing',type:'관련',description:'연결'}]})");
assert(result.errors.some(x => x.includes('관계 오류')), 'Dangling edges must remain blocked');
result = run("mergeMind(merged,{schema_version:1,kind:'mindmap',concepts:[],relations:[{id:'duplicate_edge',from:'import_node',to:'import_other',type:'관련',description:'중복'}]})");
assert(result.errors.some(x => x.includes('동일 연결 후보')));
assert.throws(() => run('mergeMind(base,JSON.parse(\'{"__proto__":{},"schema_version":1,"kind":"mindmap","concepts":[],"relations":[]}\'))'), /허용되지 않는 JSON 키/);
run("var mode='mind',publishedM=base,localM={schema_version:1,kind:'mindmap',concepts:[],relations:[]},staged=patch");
element('uploadTarget').value = 'local';
run('preview06()');
assert.equal(element('localApply').disabled, false, 'Valid different-ID import must enable Apply');
assert(element('importSummary').textContent.includes('동일 이름 개념'));
assert(element('importSummary').textContent.includes('자동 병합하지 않음'));
element('uploadTarget').value = 'online';
run('preview06()');
assert.equal(element('githubApply').disabled, false);
run("staged={schema_version:1,kind:'mindmap',concepts:[],relations:[{id:'bad',from:'base_node',to:'missing',type:'관련',description:'연결'}]};preview06()");
assert.equal(element('localApply').disabled, true);
assert.equal(element('githubApply').disabled, true);
console.log('PASS: different-ID same-name import, preview button state and warning, no-op reimport, evidence preservation, core conflicts, broken/duplicate edges and unsafe JSON.');
// A user can open Mind Map while the async public/local data initialization is still pending.
// The persisted patch must be rendered after initialization without requiring a second tab switch.
const initSource = html.slice(html.indexOf('async function init07(){'), html.indexOf('new ResizeObserver(', html.indexOf('async function init07(){'))).trim();
assert(initSource.startsWith('async function init07(){'));
let releaseInit;
let drawCalls = 0;
const gate = new Promise(resolve => { releaseInit = resolve; });
const snapshot = { version: 1, history: [], mind: [{ id: 'persisted', name: 'persisted.json', active: true, patch }] };
Object.assign(sandbox, {
  init06: () => gate, open07: async () => ({}), idbRead07: async () => clone(snapshot),
  checkShelf07: () => {}, collect07: (shelf, mode) => mode === 'mind' ? shelf.mind[0].patch : {},
  installHistory: () => {}, drawMind: () => { drawCalls++; assert(sandbox.localM.concepts.some(c => c.id === 'import_node')); },
  showMind: () => {}, mindFit: () => {}, focus: () => {},
  selected: null, mindSelected: 'import_node', shelfReady08: false,
  localStorage: { getItem: () => null }, console
});
run(initSource);
run("mode='history'");
const pendingInit = run('init07()');
run("mode='mind'");
releaseInit();
await pendingInit;
assert.equal(sandbox.shelfReady08, true);
assert.equal(drawCalls, 1, 'A tab opened during startup must render the restored local concepts');
console.log('PASS: Mind Map opened during asynchronous initialization renders persisted local data.');
const fileIndex = process.argv.indexOf('--file');
if (fileIndex !== -1) {
  assert(process.argv[fileIndex + 1], '--file requires a private JSON path');
  const input = JSON.parse(await readFile(process.argv[fileIndex + 1], 'utf8'));
  const published = JSON.parse(await readFile(new URL('../data/mindmap.json', import.meta.url), 'utf8'));
  sandbox.base = clone(published);
  sandbox.patch = clone(input);
  result = run('mergeMind(base,patch)');
  assert.equal(result.errors.length, 0, result.errors.join('\n'));
  for (const node of input.concepts) assert(result.out.concepts.some(c => c.id === node.id), `Lost concept ${node.id}`);
  for (const relation of input.relations) assert(result.out.relations.some(r => r.id === relation.id && r.from === relation.from && r.to === relation.to), `Lost relation ${relation.id}`);
  assert.deepEqual(clone(sandbox.base), published);
  assert.deepEqual(clone(sandbox.patch), input);
  run("publishedM=base;staged=patch");
  element('uploadTarget').value = 'local';
  run('preview06()');
  assert.equal(element('localApply').disabled, false);
  console.log(`PASS: private file import preview; ${input.concepts.length} concepts / ${input.relations.length} relations retained, ${result.warnings.length} same-name warnings. File contents were not published.`);
}
