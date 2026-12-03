# ReCall Dataset

Choose the release that matches the experiment. The four dataset directories are kept at the paths used by the paper’s recovery and scoring scripts.

| Paper experiment | Dataset | Evaluation population |
|---|---|---|
| RQ1 recovery and failure analysis; RQ2 baseline comparison | [Qualified dataset](qualified-dataset/index.json) | 35 repositories, 282 library instances, 58,128 one-to-one mappings across seven bundlers |
| RQ3 validator selection, Fig. 5 | [Source Matching Pair Dataset](source-matching-pair-dataset/README.md) | 18,824 distinct candidate pairs from the Qwen3.8-27B recovery run; 10,749 labeled pairs for the six local validators |
| RQ3 quick comparison | [Current one-fifth sample](source-matching-pair-dataset/current-one-fifth.jsonl.gz) | 2,149 pairs from the current labeled population, including 1,400 matches |
| RQ3 historical hosted comparison | [Earlier Func-Pair release](func-pair-dataset/README.md) | 3,617 sampled from 18,086 earlier labeled pairs, including 2,096 sampled matches |
| RQ4 obfuscated recovery | [Obfuscated dataset](javascript-obfuscator-dataset/README.md) | 636 reviewed captures from the same 35 repositories; 51,609 original pairs have transferable labels |

Use the [experiment guide](../ReCall%20Exp/README.md) for the manuscript tables, predictions, Fig. 5 plotting and GPU commands. For a fast model comparison, use the same sample, order and system prompt for every model. Use the full current labeled set for the six local Fig. 5 rows.

Run these offline checks from the dataset root:

```sh
python3 tools/checksums.py
python3 tools/verify-paper-datasets.py
python3 -m unittest discover -s tools -p 'test_*.py'
```

The [qualified release guide](qualified-dataset/README.md) describes the mapping evidence. The [collection policies](policies/), [provenance records](provenance/README.md) and [rebuild tools](tools/README.md) document how to reconstruct and score the cohort.
