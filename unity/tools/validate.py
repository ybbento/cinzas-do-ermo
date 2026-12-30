"""Static validation only. Actual Unity build + smoke need the licensed editor."""
from pathlib import Path
import json, hashlib, re
from PIL import Image
root=Path(__file__).resolve().parents[1]
assets=root/'Assets/Resources/ErmoContent'
data=json.loads((assets/'slice.json').read_text(encoding='utf-8'))
m=json.loads((root/'Packages/manifest.json').read_text())
assert set(m['dependencies'])=={'com.unity.modules.imgui','com.unity.modules.jsonserialize','com.unity.modules.imageconversion','com.unity.modules.physics2d','com.unity.modules.uielements','com.unity.modules.screencapture'}
assert all(v=='1.0.0' for v in m['dependencies'].values())
assert '6000.3.30f1' in (root/'ProjectSettings/ProjectVersion.txt').read_text()
sizes={p.stem:Image.open(p).size for p in assets.glob('*.png')}
for f in data['frames']:
    w,h=sizes[f['sheet']]
    assert 0<=f['x']<=w-f['w'] and 0<=f['y']<=h-f['h']
    assert 0<=f['cx']<=1 and 0<=f['cy']<=1 and 0<f['cw']<=1
assert data['version']=='2.1-unity.2' and len(data['frames'])==86 and len(data['enemies'])==7
assert data['story']['id']=='pilgrim' and data['secret']['id']=='eclipse'
assert data['frames'][data['terrainFrame']]['sheet']=='terreno'
assert data['frames'][data['trailFrame']]['sheet']=='terreno'
assert len(data['props'])==13 and len({f['id'] for f in data['props']})==13
assert all(data['frames'][p['frame']]['sheet']=='objetos' for p in data['props'])
cmd=(root/'Gerar_Executavel_Windows.cmd').read_text()
assert '-executeMethod Ermo.Production.ProductionBuilder.Build' in cmd and 'ERMO_BUILD_PASS:' in cmd and 'ERMO_SMOKE_PASS:' in cmd
assert 'CinzasDoErmo_Data' in cmd and 'build_%RANDOM%_%RANDOM%' in cmd
assert 'password' not in cmd.lower() and 'license.ulf' not in cmd.lower()
# Verify all input source hashes exactly in a checkout.
native=root.parent/'native'
if native.is_dir():
    for rel,expected in json.loads((assets/'source-manifest.json').read_text()).items():
        assert hashlib.sha256((native/rel).read_bytes()).hexdigest()==expected,rel
print(f'STATIC PASS: 86 frame bounds, pivots, scenery registry, pinned UPM manifest, source hashes (checkout), Windows builder contract')
