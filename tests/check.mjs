import assert from 'node:assert/strict';
import { readFile, access } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import vm from 'node:vm';

const root = fileURLToPath(new URL('../', import.meta.url));
const read = file => readFile(path.join(root, file), 'utf8');
const html = await read('index.html');
const scripts = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)];
for (const [i, [, attributes, body]] of scripts.entries()) {
  if (/type=["']application\/json["']/.test(attributes)) JSON.parse(body);
  else new vm.Script(body, { filename: `index.html:script-${i}` });
}
new vm.Script(await read('sw.js'), { filename: 'sw.js' });
const history = JSON.parse(await read('data/database.json'));
const mind = JSON.parse(await read('data/mindmap.json'));
const rulers = JSON.parse(await read('data/rulers.json'));
const embedded = scripts.find(([, attrs]) => /id=["']embedded["']/.test(attrs));
assert(embedded, 'Missing embedded offline history');
assert.deepEqual(JSON.parse(embedded[2]), history, 'Online and offline history differ');
const mindLiteral = html.match(/const MIND_SAMPLE=([\s\S]*?);/);
const rulerLiteral = html.match(/let RULERS=([\s\S]*?);/);
assert(mindLiteral && rulerLiteral, 'Missing offline samples');
const evaluateLiteral = literal => JSON.parse(JSON.stringify(vm.runInNewContext(`(${literal})`, {}, { timeout: 1000 })));
assert.deepEqual(evaluateLiteral(mindLiteral[1]), mind, 'Online and offline mind map differ');
if(rulers.file_catalog===undefined)assert.deepEqual(evaluateLiteral(rulerLiteral[1]), rulers.rulers, 'Online and offline rulers differ');
else{
  const catalogContext=vm.createContext({structuredClone});
  vm.runInContext(html.split(/\r?\n/).filter(line=>/^function (stable|keepVariant|assertSafeData08)\(/.test(line)).join('\n')+'\nfunction validID(id){return typeof id==="string"&&/^[\\w.:-]{1,100}$/.test(id);}',catalogContext);
  vm.runInContext((await read('files.js')).split('// UI integration.')[0],catalogContext);catalogContext.published=rulers;
  const rebuilt=vm.runInContext("rebuildPublicFiles10(publicFiles09(published,'rulers'),'rulers')",catalogContext);
  assert.deepEqual(JSON.parse(JSON.stringify(rebuilt.rulers)),rulers.rulers,'Published ruler catalog must reconstruct every online record');
}
const ids = (rows, label) => {
  assert(Array.isArray(rows), `${label}: array required`);
  const result = new Set();
  for (const row of rows) {
    assert(/^[\w.:-]{1,100}$/.test(row.id), `${label}: invalid ID`);
    assert(!result.has(row.id), `${label}: duplicate ${row.id}`);
    result.add(row.id);
  }
  return result;
};
assert.equal(history.schema_version, 1);
assert.equal(mind.schema_version, 1);
assert.equal(rulers.schema_version, 1);
assert.equal(mind.kind, 'mindmap');
assert.equal(rulers.kind, 'rulers');
const events = ids(history.events, 'events');
const sources = ids(history.sources, 'sources');
const concepts = ids(mind.concepts, 'concepts');
const reigns = ids(rulers.rulers, 'rulers');
ids(history.relations, 'history relations');
ids(mind.relations, 'mind relations');
const regions = vm.runInNewContext(`(${html.match(/const fullRegionOrder=(\[[^;]+\]);/)[1]})`);
for (const event of history.events) {
  assert(typeof event.title === 'string' && event.title.length > 0);
  assert(Number.isFinite(event.start_year) && event.start_year !== 0);
  assert(event.end_year == null || (Number.isFinite(event.end_year) && event.end_year !== 0 && event.end_year >= event.start_year));
  assert(Number.isInteger(event.importance) && event.importance >= 1 && event.importance <= 5);
  assert(regions.includes(event.region));
  for (const id of event.ruler_ids || []) assert(reigns.has(id), `Unknown ruler ${id}`);
}
for (const row of [...history.events, ...history.relations]) {
  for (const id of row.sources || []) assert(sources.has(id), `Unknown source ${id}`);
}
for (const row of history.relations) {
  assert(events.has(row.from) && events.has(row.to), `Broken history relation ${row.id}`);
  assert(['direct', 'indirect', 'background'].includes(row.type));
}
for (const row of mind.concepts) if (row.history_id) assert(events.has(row.history_id), `Broken history link ${row.id}`);
for (const row of mind.relations) assert(concepts.has(row.from) && concepts.has(row.to), `Broken concept relation ${row.id}`);
const manifest = JSON.parse(await read('manifest.json'));
assert.equal(manifest.id, './');
assert.equal(manifest.scope, './');
assert.equal(manifest.start_url, './');
for (const icon of manifest.icons) await access(path.join(root, icon.src));
const sw = await read('sw.js');
const assets = vm.runInNewContext(`(${sw.match(/const ASSETS=(\[[^;]+\]);/)[1]})`);
for (const asset of assets) await access(path.join(root, asset));
for (const key of ['nexus-v07-shelf', 'history-nexus-local', 'nexus-ai-help-template-v2', 'nexus-repo']) assert(html.includes(key), `Missing persistent storage key ${key}`);
const compareIndex = process.argv.indexOf('--compare-source');
if (compareIndex !== -1) {
  const source = process.argv[compareIndex + 1];
  assert(source, '--compare-source requires the original directory');
  for (const file of ['index.html', 'sw.js', 'manifest.json', 'icon-192.png', 'icon-512.png', 'data/database.json', 'data/mindmap.json', 'data/rulers.json', 'tests/smoke.py']) {
    assert.deepEqual(await readFile(path.join(root, file)), await readFile(path.join(source, file)), `Original file changed: ${file}`);
  }
  console.log('Original application, data and smoke test are byte-for-byte unchanged.');
}
console.log(`PASS: JavaScript syntax, sample parity, schema/references, PWA assets and storage keys. ${events.size} events / ${history.relations.length} relations / ${concepts.size} concepts / ${reigns.size} reigns.`);
