"""Package the exact executable and QA artifacts from the approved Windows run."""
from pathlib import Path
import hashlib
import json
import re
import shutil
import sys
import zipfile

HERE = Path(__file__).resolve().parent
release = json.loads((HERE / "release.json").read_text())
assert re.fullmatch(r"\d+\.\d+-native\.\d+", release["version"])
assert re.fullmatch(r"[a-f0-9]{64}", release["exe_sha256"])
assert release["asset"] == f'Cinzas_do_Ermo_{release["version"]}_Windows_x64.zip'
assert re.fullmatch(r"[a-f0-9]{40}", release["source_commit"])
exe = Path(sys.argv[1]) / "Cinzas_do_Ermo.exe"
qa = Path(sys.argv[2])
destination = Path(sys.argv[3])
destination.mkdir(parents=True, exist_ok=True)

def verify_zip(path):
    with zipfile.ZipFile(path) as z:
        assert not z.testzip()
        assert hashlib.sha256(z.read("Cinzas_do_Ermo.exe")).hexdigest() == release["exe_sha256"]
        assert set(z.namelist()) == set(package_names)
    print("Verified release ZIP and exact executable:", path.name)

package_names = ["Cinzas_do_Ermo.exe", "LEIA-ME.txt", "GODOT-LICENSES.txt", "QA-WINDOWS.json", "SHA256SUMS.txt",
                 "native-tests.log", "ui-layout.log", "gameplay.log", "native-smoke.log"]
if int(release["version"].rsplit(".",1)[1]) >= 13:
    package_names.append("stability.log")
if len(sys.argv) > 4 and sys.argv[4] == "--verify-existing":
    verify_zip(destination / release["asset"])
    sys.exit(0)

assert exe.read_bytes()[:2] == b"MZ", "Expected a Windows PE binary"
actual = hashlib.sha256(exe.read_bytes()).hexdigest()
assert actual == release["exe_sha256"], "The executable is not the approved build"
report = json.loads((HERE / "QA-WINDOWS.json").read_text())
assert report["version"] == release["version"] and report["commit"] == release["source_commit"]
assert report["exe_sha256"] == actual
checks = {
    "native-tests.log": r"RESULT (\d+)/\1 checks passed",
    "ui-layout.log": r"UI RESULT (\d+)/\1 checks passed",
    "gameplay.log": r"GAMEPLAY RESULT: PASS",
    "native-smoke.log": r"NATIVE SMOKE PASS",
}
if "stability.log" in package_names:
    checks["stability.log"] = r"STABILITY RESULT (\d+)/\1 checks passed"
for filename, pattern in checks.items():
    log = (qa / filename).read_text(encoding="utf-8-sig")
    assert re.search(pattern, log), f"Missing passing result: {filename}"
    assert not re.search(r"ERROR:|FAIL ", log), f"Failure found: {filename}"
out = destination / release["asset"]
with zipfile.ZipFile(out, "w", compression=zipfile.ZIP_DEFLATED, compresslevel=6) as z:
    z.write(exe, exe.name)
    for name in ("LEIA-ME.txt", "GODOT-LICENSES.txt", "QA-WINDOWS.json"):
        z.write(HERE / name, name)
    z.writestr("SHA256SUMS.txt", f"{actual}  Cinzas_do_Ermo.exe\n")
    for name in checks:
        z.write(qa / name, name)
verify_zip(out)
print("Size:", out.stat().st_size, "bytes; SHA-256:", hashlib.sha256(out.read_bytes()).hexdigest())
