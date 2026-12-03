# ReCall on obfuscated bundles

This variant uses every reviewed module-build output in the 35-repository qualified dataset. Each original captured asset is processed separately by javascript-obfuscator 4.1.1 using its default browser preset and seed 42. This enables hexadecimal identifiers, simplification and string-array transformations. Control-flow flattening, dead-code injection and property renaming are disabled. Identical captures can share content-addressed files within a subject. The original library reference code is reused.

Each subject manifest records the capture URL, original byte digest, output path and digest, separate map path and digest, and generator settings. The filenames under `bundles/` and `maps/` use the input digest. Use the manifest to resolve output identities. The simulation receives JavaScript and the original chunk layout. The evaluator uses the maps separately.

## Function labels

The released original source-to-bundle pairs are the starting population. For each obfuscator map, the evaluator verifies its captured input text (the tool may trim outer whitespace), adjusts offsets, then classifies each mapped token with the dataset collector's function inventory. A transfer requires reciprocal unique function ownership and at least two distinct substantive body tokens on each side. Function headers and punctuation provide no positive evidence. Body mappings to an outside position block transfer. Generated segments without original positions provide no evidence. Source identity stays fixed. Each relations file lists the transferred pairs and every original bundled target that could not be resolved by this rule. The latter are outside the paired experiment.

## Reproduction

Use the sibling qualified dataset, the dependencies of its frozen collector, and the Node version recorded by the experiment. From this directory:

```sh
npm ci --ignore-scripts
node --max-old-space-size=16000 build.mjs
node --input-type=module -e "import fs from 'node:fs'; for (const s of JSON.parse(fs.readFileSync('../qualified-dataset/index.json')).subjects) console.log(s.subject)" |
  while IFS= read -r subject; do node --max-old-space-size=16000 transfer.mjs "$subject" || exit 1; done
python3 index.py
```

The build can also accept a single subject path. The index step audits all generated file hashes and the per-repository accounting.
