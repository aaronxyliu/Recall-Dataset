// Compose the released function labels with point evidence from the obfuscator.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {functionInventory} from '../provenance/collector/function-inventory.mjs';
const require = createRequire(new URL('../provenance/collector/package.json',import.meta.url));
const {decode} = require('@jridgewell/sourcemap-codec');
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const read = name => JSON.parse(fs.readFileSync(name));
const root = import.meta.dirname, subject = process.argv[2], dir = path.join(root,subject);
const manifest = read(path.join(dir,'manifest.json'));
const base = path.join(root,'../qualified-dataset',subject);
const records = fs.readFileSync(path.join(base,'ground-truth/func-mapping.json'));
assert.equal(sha(records),manifest.baseRecordsSHA256);
const originalPairs = JSON.parse(records).pairs;
const labels = new Map(originalPairs.map(p=>[p.bundled,p]));
const pairs = [];
for (const asset of manifest.assets) {
  const code = fs.readFileSync(path.join(dir,asset.output),'utf8');
  const mapBytes = fs.readFileSync(path.join(dir,asset.map));
  assert.equal(sha(code),asset.sha256);
  assert.equal(sha(mapBytes),asset.mapSHA256);
  const prefix = asset.url+'#'+asset.originalSHA256;
  if (!originalPairs.some(p=>p.bundled.startsWith(prefix+'@'))) continue;
  const original = fs.readFileSync(path.join(base,'ground-truth/runtime-js',asset.originalSHA256+'.js'),'utf8');
  assert.equal(sha(original),asset.originalSHA256);
  const map = JSON.parse(mapBytes);
  assert.equal(map.sources.length,1);
  const mapped = map.sourcesContent[0];
  const start = original.indexOf(mapped);
  assert(start>=0 && original.slice(0,start).trim()==='' && original.slice(start+mapped.length).trim()==='');
  const lookup = functionInventory(mapped,'input').point;
  const target = functionInventory(code,asset.url+'#'+asset.sha256).point;
  const src = new Map(), dst = new Map();
  const track = (store,key,value) => {
    if (!store.has(key)) store.set(key,value);
    else if (store.get(key)!==value) store.set(key,null);
  };
  const evidence = new Map();
  const lines = decode(map.mappings);
  for (const [i,segments] of lines.entries()) for (const seg of segments) {
    if (seg.length<4) continue;
    assert.equal(seg[1],0);
    const a=lookup(seg[2]+1,seg[3]), b=target(i+1,seg[0]);
    if (a.kind==='boundary'||b.kind==='boundary'||a.kind==='structural'||b.kind==='structural') continue;
    if (a.fn) track(src,a.fn,b.fn);
    if (b.fn) track(dst,b.fn,a.fn);
    if (!a.fn||!b.fn) continue;
    let e=evidence.get(a.fn);
    if (!e) evidence.set(a.fn,e={firstA:a.tokenStart,firstB:b.tokenStart});
    if (a.tokenStart!==e.firstA) e.secondA=true;
    if (b.tokenStart!==e.firstB) e.secondB=true;
  }
  for (const [a,b] of src) {
    if (!b||dst.get(b)!==a) continue;
    const e=evidence.get(a);
    if (!e?.secondA||!e?.secondB) continue;
    const originalBundled=prefix+'@'+(a.start+start)+'-'+(a.end+start);
    const label=labels.get(originalBundled);
    if (label) pairs.push({library:label.library,source:label.source,originalBundled,bundled:b.id});
  }
}
assert.equal(new Set(pairs.map(p=>p.bundled)).size,pairs.length);
assert.equal(new Set(pairs.map(p=>p.originalBundled)).size,pairs.length);
const accepted=new Set(pairs.map(p=>p.originalBundled));
const truth={subject,originalPairs:originalPairs.length,pairs,unresolved:originalPairs.filter(p=>!accepted.has(p.bundled)).map(p=>p.bundled)};
fs.writeFileSync(path.join(dir,'relations.'+process.pid+'.tmp'),JSON.stringify(truth));
fs.renameSync(path.join(dir,'relations.'+process.pid+'.tmp'),path.join(dir,'relations.json'));
console.log(subject,pairs.length,originalPairs.length);
