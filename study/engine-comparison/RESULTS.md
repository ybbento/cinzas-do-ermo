# First controlled run — 2026-12-30

[CI 52724313522](https://github.com/ybbento/cinzas-do-ermo/actions/runs/52724313522), commit 4ad1e342a4ec8a42c41f3db053f41a39a64a17ef. Both jobs passed; Windows executable core smoke 27/27, Linux GDScript 27/27, standalone .NET 8 27/27, software-rendered Godot graphics 6/6. Every checksum and event counter matched an independent Python oracle. Asset SHA-256s and dimensions of 6 screenshots were checked; 160 and 500 captures inspected. 500 is an intentionally congested stress workload, not a design target.

## Core-only simulation on the same Linux CI host

Median of per-case p95, in ms (9 cases at each load).

| Enemies | Godot GDScript | C# .NET 8 |
|---|---:|---:|
| 160 | 0.283 | 0.0174 |
| 300 | 0.588 | 0.0208 |
| 500 | 1.021 | 0.0311 |

C# here is **not Unity**, only the identical deterministic core compiled in .NET. The timings are specific to the workload, JIT, code and virtual runner; do not infer graphical acceleration or migration benefit. A Godot .NET/C# subsystem is another possible optimization path on desktop (separate benchmark required; [Godot C# docs](https://docs.godotengine.org/en/stable/tutorials/scripting/c_sharp/)).

## Godot 4.8, llvmpipe software renderer, 1280x720

Quick smoke (one seed, 120 measured frame intervals per case).

| Enemies | Full FX p95 (ms) | Reduced FX p95 (ms) |
|---|---:|---:|
| 160 | 14.467 | 14.236 |
| 300 | 19.874 | 19.662 |
| 500 | 27.167 | 27.036 |

No hardware GPU utilized. Not comparable to the static native.13 scene or actual Windows GPU/Unity. Original artifacts: [raw measurements and screenshots](https://github.com/ybbento/cinzas-do-ermo/actions/runs/52724313522/artifacts/18229731801). First Windows export emitted a non-fatal missing exclude_filter setting; core test passed. Follow-up explicitly sets exclusion filter and checks import/export logs.
 
## Decision status

Main and the public native.13 release are unchanged. Unity Editor was unavailable and not activated in the work environment. The Unity source, pinned editor and build script are prepared; its editor import, Windows player, player controls, and graphical timing are unverified. Before selecting the engine, run the two full Windows benchmarks in opposite orders on the same PC, check the oracle and frame time, and validate physical controls. Keep native.13 and its 963 checks as the production baseline. 
