import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {gzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {oracleIndex, requireAlignedInputs} from '../../ReCall Exp/scripts/simulation/validator.mjs';
import {readJSON} from '../../ReCall/src/shared/artifacts.mjs';

const out = path.dirname(fileURLToPath(import.meta.url));
const results = path.resolve(out, '../../ReCall Exp/results');
const final = path.join(results, 'autodl-rq1-prompt-recheck');
const archive = path.join(results, 'autodl-rq1-strict-2026-11-14/ReCall Exp/results');
const read = (...parts) => readJSON(path.join(...parts));
const digest = text => createHash('sha256').update(text).digest('hex');
const rows = read(final, 'progress.json').rows;
assert.equal(rows.length, 35);
const labeled = [];
let checks = 0, distinctRequests = 0;
for (const row of rows) {
  const {subject} = row;
  const old = path.join(archive, 'rq1-strict-one-to-one-real', subject, 'run');
  const source = read(old, 'source.json'), bundle = read(old, 'bundle.json');
  const truth = read(results, 'rq1-crosschunk-simulation-2026-11-10', subject, 'ground-truth/relations.json');
  const index = oracleIndex(source, bundle, truth.pairs);
  assert.equal(requireAlignedInputs(index).groundTruthPairs, row.updated.denominator);
  const sourceCode = new Map(source.functions.map(f => [f.id, f.code]));
  const bundleCode = new Map(bundle.functions.map(f => [f.id, f.code]));
  const requests = new Map();
  for (const [dir, expected] of [[path.join(old,'model-cache/chat'),row.originalRequests],
      [path.join(final,'archived-cache',subject,'run/model-cache/chat'),row.revisedRequests]]) {
    const files = fs.existsSync(dir) ? fs.readdirSync(dir).filter(f => f.endsWith('.json')) : [];
    assert.equal(files.length, expected, dir);
    for (const file of files) {
      const {request,response} = read(dir,file);
      requests.set(response.created_at,request.messages.find(m => m.role === 'user').content);
    }
  }
  const decisions = new Set(), pairs = new Map();
  const recovery = read(final,subject,'run/recovery.json');
  assert.equal(recovery.status,'fixed-point');
  for (const query of recovery.queries) for (const c of query.checks) {
    if (c.validator !== 'model') continue;
    checks++;
    const sid = c.sourceId, bid = query.bundleId, timestamp = c.response.created_at;
    const input = requests.get(timestamp);
    assert.ok(input);
    decisions.add(timestamp);
    const id = digest(JSON.stringify([subject,sid,bid]));
    if (pairs.has(id)) { assert.equal(pairs.get(id),input); continue; }
    pairs.set(id,input);
    const bodies = JSON.parse(input);
    assert.equal(bodies.source_function,sourceCode.get(sid));
    assert.equal(bodies.bundled_function,bundleCode.get(bid));
    assert.equal(typeof bodies.minified_source_function,'string');
    const verdict = index.decision(sid,bid);
    const record = {pair_id:id,subject,source_id:sid,bundle_id:bid,
      match:verdict === 'unassessed' ? null : verdict === 'accept',input};
    if (record.match !== null) labeled.push(record);
  }
  assert.equal(decisions.size,row.uniqueRequests);
  distinctRequests += decisions.size;
  console.log(subject,pairs.size);
}
function save(name,items) {
  const content = items.map(row=>JSON.stringify(row)+'\n').join('');
  const bytes = gzipSync(content);
  fs.writeFileSync(path.join(out,name),bytes);
  return {file:name,rows:items.length,matches:items.filter(i=>i.match===true).length,sha256:digest(bytes)};
}
const seed='recall-func-pair-v1-seed-42';
const ranked=labeled.map(record=>({record,rank:digest(seed+'\n'+record.pair_id)}))
  .sort((a,b)=>a.rank < b.rank ? -1 : a.rank > b.rank ? 1 : 0);
const sample=ranked.slice(0,Math.floor(ranked.length/5)).map(item=>item.record);
const files = [save('Func-Pair 1∕5 Sample.jsonl.gz', sample)];
const manifest = {subjects: rows.length, checks, distinctRequests, seed, sampleName: 'Func-Pair 1/5 Sample',
  files, parentLabeledRows: labeled.length};
fs.writeFileSync(path.join(out, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
