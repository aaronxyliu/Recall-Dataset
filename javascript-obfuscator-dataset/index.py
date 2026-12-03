"""Verify the generated corpus and write its portable index."""
from hashlib import sha256
import json
from pathlib import Path

root = Path(__file__).resolve().parent
parent = root.parent / "qualified-dataset" / "index.json"
subjects = []
for source in json.loads(parent.read_bytes())["subjects"]:
    name = source["subject"]
    folder = root / name
    manifest = folder / "manifest.json"
    truth = folder / "relations.json"
    assets = json.loads(manifest.read_bytes())["assets"]
    relations = json.loads(truth.read_bytes())
    assert relations["originalPairs"] == source["oneToOnePairs"]
    assert len(relations["pairs"]) + len(relations["unresolved"]) == relations["originalPairs"]
    for asset in assets:
        for file, digest in [("output", "sha256"), ("map", "mapSHA256")]:
            assert sha256((folder / asset[file]).read_bytes()).hexdigest() == asset[digest]
    subjects.append(dict(subject=name, assets=len(assets), originalPairs=relations["originalPairs"],
                         transferredPairs=len(relations["pairs"]), manifest=f"{name}/manifest.json",
                         manifestSHA256=sha256(manifest.read_bytes()).hexdigest(),
                         relations=f"{name}/relations.json", relationsSHA256=sha256(truth.read_bytes()).hexdigest()))
index = dict(version="javascript-obfuscator-4.1.1-default-seed42", parentIndexSHA256=sha256(parent.read_bytes()).hexdigest(),
             subjects=subjects)
(root / "index.json").write_text(json.dumps(index, indent=2) + "\n")
print(len(subjects), sum(s["assets"] for s in subjects), sum(s["transferredPairs"] for s in subjects))
