"""Copy the exact owned game atlases, plus a deterministic benchmark spec.
No third-party assets and no image processing required to prepare the project.
"""
import argparse, hashlib, json, shutil
from pathlib import Path
from validate_unity_manifest import validate_manifest
lab = Path(__file__).resolve().parents[1]
ap = argparse.ArgumentParser()
ap.add_argument("--source", type=Path, default=lab.parents[1] / "native")
args = ap.parse_args()
source = args.source.resolve()
validate_manifest(lab / "unity/Packages/manifest.json")
meta = json.loads((lab / "shared/frames.json").read_text())
for name, sha in meta["sha256"].items():
    f = source / "assets/v208" / name
    if hashlib.sha256(f.read_bytes()).hexdigest() != sha:
        raise SystemExit(f"Asset mismatch: {f}; use the source commit pinned by scenarios.json")
for target in [lab/"godot/art", lab/"unity/Assets/Resources/BenchArt"]:
    target.mkdir(parents=True, exist_ok=True)
    for name in meta["sha256"]:
        shutil.copyfile(source/"assets/v208"/name, target/name)
    for name in ("frames.json", "scenarios.json"):
        shutil.copyfile(lab/"shared"/name, target/name)
print("Prepared two identical verified asset sets")
