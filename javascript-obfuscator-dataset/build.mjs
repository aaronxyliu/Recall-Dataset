import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';
import obfuscator from 'javascript-obfuscator';

const root = import.meta.dirname;
const base = path.resolve(root, '../qualified-dataset');
const read = p => JSON.parse(fs.readFileSync(p));
const sha = data => crypto.createHash('sha256').update(data).digest('hex');
const save = (file, text) => {
  fs.mkdirSync(path.dirname(file), {recursive:true});
  fs.writeFileSync(file + '.tmp', text);
  fs.renameSync(file + '.tmp', file);
};
const options = {optionsPreset:'default', seed:42, sourceMap:true, sourceMapMode:'separate', sourceMapSourcesMode:'sources-content'};
const subjects = read(path.join(base,'index.json')).subjects;
const selected = subjects.filter(s => !process.argv[2] || s.subject === process.argv[2]);
assert(selected.length, 'Unknown dataset subject');
for (const s of selected) {
  const scope = read(path.join(base,s.moduleScope));
  const recordBytes = fs.readFileSync(path.join(base,s.records));
  assert.equal(sha(recordBytes),s.recordsSHA256);
  const record = JSON.parse(recordBytes);
  const approved = new Set(scope.assets.filter(a=>a.role==='module-build-output').map(a=>a.url+'#'+a.sha256));
  const assets = [];
  const dir = path.join(root,s.subject);
  for (const a of record.capture.assets.filter(a=>approved.has(a.url+'#'+a.sha256))) {
    const bytes = fs.readFileSync(path.join(base,s.subject,'ground-truth',a.localPath));
    assert.equal(sha(bytes),a.sha256);
    const stem = a.sha256;
    const output = 'bundles/'+stem+'.js', map = 'maps/'+stem+'.map';
    const marker = path.join(dir,'metadata',stem+'.json');
    if (!fs.existsSync(marker)) {
      const result = obfuscator.obfuscate(bytes.toString('utf8'), {...options,inputFileName:stem+'.js',sourceMapFileName:stem+'.js'});
      const code = result.getObfuscatedCode().replace(/\n?\/\/[#@] sourceMappingURL=[^\n]*\s*$/, '');
      const mapping = result.getSourceMap();
      const sm = JSON.parse(mapping);
      if (sm.mappings) assert(sm.sourcesContent[0].trim() === bytes.toString('utf8').trim(), 'Source map input differs beyond outer whitespace');
      save(path.join(dir,output),code);
      save(path.join(dir,map),mapping);
      save(marker,JSON.stringify({sha256:sha(code),mapSHA256:sha(mapping)}));
    }
    const metadata = read(marker);
    assert.equal(sha(fs.readFileSync(path.join(dir,output))),metadata.sha256);
    assert.equal(sha(fs.readFileSync(path.join(dir,map))),metadata.mapSHA256);
    assets.push({url:a.url,originalSHA256:stem,output,map,...metadata});
  }
  assert.equal(approved.size,new Set(assets.map(a=>a.url+'#'+a.originalSHA256)).size);
  save(path.join(dir,'manifest.json'),JSON.stringify({subject:s.subject,commit:s.commit,baseRecordsSHA256:s.recordsSHA256,version:'4.1.1',options,assets},null,2));
}
