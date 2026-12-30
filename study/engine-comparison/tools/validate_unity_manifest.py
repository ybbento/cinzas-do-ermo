"""Static package-name guard for the isolated, registry-free Unity 6.3 lab.

Unity 6.3's built-in package catalogue:
https://docs.unity.com/en-us/engine/6000.3/manual/packages-list/packages-all/pack-build
Legacy Input is an engine API and not a separately installable UPM package.
This does NOT replace opening the project in the real Unity Editor.
"""
import json
import sys
from pathlib import Path

REQUIRED_BUILTINS = {
    "com.unity.modules.imgui",
    "com.unity.modules.jsonserialize",
    "com.unity.modules.imageconversion",
    "com.unity.modules.physics2d",
    "com.unity.modules.uielements",
    "com.unity.modules.screencapture",
}

def validate_manifest(path: Path) -> None:
    doc = json.loads(path.read_text(encoding="utf-8-sig"))
    deps = doc.get("dependencies", {})
    if not isinstance(deps, dict):
        raise ValueError("dependencies must be an object")
    unknown = set(deps) - REQUIRED_BUILTINS
    missing = REQUIRED_BUILTINS - set(deps)
    bad_versions = {name: version for name, version in deps.items() if version != "1.0.0"}
    if unknown or missing or bad_versions:
        raise ValueError(f"Unity 6.3 lab manifest mismatch. Unknown={sorted(unknown)}; missing={sorted(missing)}; versions={bad_versions}")
    if doc.get("scopedRegistries"):
        raise ValueError("Unexpected scoped registry in isolated Unity lab")
    print(f"Unity 6.3 manifest static check PASS ({len(deps)} documented built-ins, no additional package)")

if __name__ == "__main__":
    default = Path(__file__).resolve().parents[1] / "unity/Packages/manifest.json"
    validate_manifest(Path(sys.argv[1]) if len(sys.argv) > 1 else default)
