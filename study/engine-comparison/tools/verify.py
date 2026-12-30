"""Strict artifact validation; never compare renderer timings with core timings."""
import argparse, json, math, statistics
from pathlib import Path
from collections import Counter, defaultdict
root=Path(__file__).resolve().parents[1]
spec=json.loads((root/"shared/scenarios.json").read_text())
oracle_data=json.loads((root/"shared/oracle.json").read_text())
reference={(r["count"],r["seed"],r["steps"]):r for r in oracle_data["oracle"]}
fields=("checksum","kills","deaths","hits","winds","casts")
def load(p):
    rows=[json.loads(l) for l in Path(p).read_text(encoding="utf-8-sig").splitlines() if l.strip()]
    assert rows and rows[0]["type"]=="metadata" and rows[0]["spec"]==spec["spec"],p
    assert all(r["type"]=="result" for r in rows[1:]),p
    return rows[0],rows[1:]
def stats(m):
    assert all(isinstance(m[k],(int,float)) and math.isfinite(m[k]) and m[k]>=0 for k in ("mean_ms","p50_ms","p95_ms","p99_ms","max_ms"))
    assert m["p50_ms"]<=m["p95_ms"]<=m["p99_ms"]<=m["max_ms"]
def verify(p):
    m,rows=load(p)
    mode=m["mode"];quick=m.get("quick",False)
    if mode=="core":
        expected={(n,s,"none",i) for n in spec["counts"] for s in spec["seeds"] for i in range(spec["repeats"])}
        warm,samples=spec["warmup"],spec["samples"]
    else:
        assert mode=="integrated"
        assert (m["width"],m["height"],m["vsync"])==(1280,720,False)
        expected={(n,s,fx,0) for n in spec["counts"] for s in (spec["seeds"][:1] if quick else spec["seeds"]) for fx in spec["fx"]}
        warm,samples=(30,120) if quick else (spec["warmup"],spec["samples"])
    actual=[(r["count"],r["seed"],r["fx"],r["repeat"]) for r in rows]
    assert len(actual)==len(expected) and set(actual)==expected,(p,"scenario set mismatch")
    for r in rows:
        assert r["mode"]==mode and r["engine"]==m["engine"] and r["valid"] is True and r["warmup"]==warm and r["samples"]==samples and r["steps"]==warm+samples,r
        ref=reference[r["count"],r["seed"],r["steps"]]
        assert all(r[k]==ref[k] for k in fields),(p,r,ref)
        stats(r["simulation"])
        if mode=="integrated":stats(r["frame"])
    print(f"PASS {m['engine']} {mode}: {len(rows)} cases, every state hash/event counter matches Python oracle")
    key="simulation" if mode=="core" else "frame"
    grouped=defaultdict(list)
    for r in rows:grouped[(r["count"],r["fx"])].append(r[key])
    summary=[{"count":n,"fx":fx,"cases":len(v),"median_mean_ms":round(statistics.median(i["mean_ms"] for i in v),4),"median_p95_ms":round(statistics.median(i["p95_ms"] for i in v),4),"median_p99_ms":round(statistics.median(i["p99_ms"] for i in v),4)} for (n,fx),v in grouped.items()]
    for s in summary:print(s)
    return {"metadata":m,"cases":len(rows),"summary":summary}
if __name__=="__main__":
    ap=argparse.ArgumentParser()
    ap.add_argument("files",nargs="+")
    ap.add_argument("--json-out")
    a=ap.parse_args()
    results=[verify(p) for p in a.files]
    if a.json_out:Path(a.json_out).write_text(json.dumps(results,indent=2)+"\n")
