# Source Matching Pair Dataset

This release contains the 18,824 distinct source–bundle function pairs that reached model validation during the 35-repository ReCall rerun with one property operation as the anchor threshold and Qwen3.8-27B as the validator. Each pair is identified by its repository, source location, and bundle location. Repeated checks of one location pair share a row. Identical code at different locations can give rise to multiple rows.

| File | Distinct pairs | Matches | Nonmatches | Unassessed |
|---|---:|---:|---:|---:|
| `pairs.jsonl.gz` | 18,824 | 7,051 | 3,698 | 8,075 |
| `evaluation.jsonl.gz` | 10,749 | 7,051 | 3,698 | 0 |

Each record includes the exact user input submitted to Qwen, the source and bundle function IDs, an independent `match` label, the originating verdict and response ID, and the number of times recovery checked that pair. A positive label requires the released bundle span to map to the supplied source definition. A mapped bundle span paired with a different source is negative. An unmapped bundle span has a null label. The labeled rows reproduce Table 5’s distinct assessed model decisions. The dataset reflects candidates reached by this specific recovery run.

The manifest records the system prompt hash, file checksums, and per-repository input and ground-truth hashes. To rebuild, run `python3 build.py EVIDENCE_DIRECTORY QUALIFIED_DATASET_DIRECTORY --evaluation full`. Use the RQ1 evidence directory containing the 35 subject archives. The ordering uses the prior Figure 5 experiment’s deterministic seeded hash of each pair ID.

## Full and quick evaluations

| Input | Matches | Nonmatches | Total |
|---|---:|---:|---:|
| [Full local Fig. 5 evaluation](evaluation.jsonl.gz) | 7,051 | 3,698 | 10,749 |
| [Current one-fifth sample](current-one-fifth.jsonl.gz) | 1,400 | 749 | 2,149 |

The fast sample contains the first floor(10,749 / 5) rows of the released evaluation file in its seeded order. The earlier hosted Fig. 5 row used the [historical Func-Pair sample](../func-pair-dataset/README.md). Both samples have stable pair IDs.

The model receives the [frozen system prompt](validation/prompt.txt) and the record’s `input` string. The [experiment guide](../../ReCall%20Exp/README.md) supplies the five-model runner, per-pair predictions, deployment settings and the combined seven-row figure. The Qwen3.8-27B judgments are joined from RQ1 by recorded request ID.

To rebuild the full dataset without replacing the released files, copy `build.py` and `validation/prompt.txt` to the same relative locations in a fresh working directory. Run that copy of the builder with the RQ1 evidence directory and qualified-dataset directory as its two positional arguments and `--evaluation full`. The optional `--evaluation one-fifth` writes the sampled evaluation in the builder’s own directory.
