"""Check the relationships among the original cohort, obfuscated inputs and validator datasets."""
from collections import Counter
import gzip
import hashlib
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def read(path):
    return json.loads(path.read_bytes())


def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def pairs(path):
    with gzip.open(path, 'rt', encoding='utf-8') as stream:
        records = list(map(json.loads, stream))
    assert len({r['pair_id'] for r in records}) == len(records), path
    return records


def ranked(rows, seed):
    return sorted(rows, key=lambda r: hashlib.sha256((seed + '\n' + r['pair_id']).encode()).digest())


def verify_obfuscated(original, parent_hash):
    root = ROOT / 'javascript-obfuscator-dataset'
    index = read(root / 'index.json')
    assert index['parentIndexSHA256'] == parent_hash
    subjects = index['subjects']
    assert len(subjects) == len(original) == len({s['subject'] for s in subjects}) == 35
    captures = transferred = 0
    for s in subjects:
        entry = original[s['subject']]
        assert sha(root / s['manifest']) == s['manifestSHA256']
        assert sha(root / s['relations']) == s['relationsSHA256']
        assets = read(root / s['manifest'])['assets']
        relations = read(root / s['relations'])
        assert len(assets) == s['assets']
        assert len(relations['pairs']) == s['transferredPairs']
        assert len(relations['pairs']) + len(relations['unresolved']) == entry['oneToOnePairs'] == s['originalPairs']
        for a in assets:
            folder = root / s['subject']
            assert sha(folder / a['output']) == a['sha256']
            assert sha(folder / a['map']) == a['mapSHA256']
        captures += len(assets)
        transferred += len(relations['pairs'])
    assert (captures, transferred) == (636, 51609)
    print(f'Obfuscated cohort: {captures} captures, {transferred} transferred pairs')


def verify_validation():
    current = ROOT / 'source-matching-pair-dataset'
    earlier = ROOT / 'func-pair-dataset'
    for directory in (current, earlier):
        for entry in read(directory / 'manifest.json')['files']:
            assert sha(directory / entry['file']) == entry['sha256'], entry['file']
    all_rows = pairs(current / 'pairs.jsonl.gz')
    assert Counter(r['match'] for r in all_rows) == {True: 7051, False: 3698, None: 8075}
    labeled = ranked([r for r in all_rows if r['match'] is not None], read(current / 'manifest.json')['ordering_seed'])
    assert labeled == pairs(current / 'evaluation.jsonl.gz')
    assert labeled[:len(labeled)//5] == pairs(current / 'current-one-fifth.jsonl.gz')
    release = read(earlier / 'manifest.json')
    sample = pairs(earlier / 'Func-Pair 1∕5 Sample.jsonl.gz')
    assert len(sample) == release['parentLabeledRows'] // 5
    assert ranked(sample, release['seed']) == sample
    assert Counter(r['match'] for r in sample) == {True: 2096, False: 1521}
    print(f'Validation: {len(all_rows)} current pairs, {len(labeled)} labeled; fast samples of {len(labeled)//5} and {len(sample)}')


if __name__ == '__main__':
    parent = ROOT / 'qualified-dataset/index.json'
    subjects = read(parent)['subjects']
    assert sum(e['oneToOnePairs'] for e in subjects) == 58128
    assert sum(e['libraryCount'] for e in subjects) == 282
    verify_obfuscated({e['subject']: e for e in subjects}, sha(parent))
    verify_validation()
