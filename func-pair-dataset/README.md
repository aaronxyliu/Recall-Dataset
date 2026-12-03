# Historical Fig. 5 sample

The hosted GPT row uses 3,617 pairs (2,096 matches and 1,521 nonmatches) sampled from 18,086 labeled pairs in the earlier 35-repository recovery traces. The six local rows use the [current Source Matching Pair Dataset](../source-matching-pair-dataset/README.md).

To reconstruct the historical sample, run `node --max-old-space-size=13000 func-pair-dataset/build.mjs` from the dataset root with the sibling ReCall and ReCall Exp trace archives available. The builder deduplicates by repository, source ID and bundle ID. It labels a pair by comparing the source definition with the ground-truth mapping for its bundle span and skips unmapped spans. It ranks the labeled pairs by SHA-256 of the manifest seed, a newline and the pair ID, and retains the first 3,617. The [manifest](manifest.json) records the expected sample digest.

Start a warmed candidate model on port 18409 using the settings in the [experiment guide](../../ReCall%20Exp/README.md). From the dataset root, run the validator in a fresh output directory. The CSV contains each pair ID, its outcome and its latency.

```sh
dataset="$PWD/func-pair-dataset"
out=$(mktemp -d)
(cd "$out" && python3 "$dataset/validation/validate.py" candidate "$dataset/Func-Pair 1∕5 Sample.jsonl.gz")
```

The [hosted predictions](validation/gpt-6.2-sol-low.csv) and [historical summary](validation/summary.csv) supply the earlier Fig. 5 comparison.
