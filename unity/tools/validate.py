"""Validates authored pixel assets and source/build contracts, not an actual Unity render."""
from pathlib import Path
import json, hashlib, math
from PIL import Image
root=Path(__file__).resolve().parents[1]
assets=root/'Assets/Resources/ErmoContent'
data=json.loads((assets/'slice.json').read_text(encoding='utf-8'))
layout=json.loads((assets/'art-layout.json').read_text(encoding='utf-8'))
m=json.loads((root/'Packages/manifest.json').read_text(encoding='utf-8'))
assert set(m['dependencies'])=={'com.unity.modules.imgui','com.unity.modules.jsonserialize','com.unity.modules.imageconversion','com.unity.modules.physics2d','com.unity.modules.uielements','com.unity.modules.screencapture','com.unity.modules.audio'}
assert all(v=='1.0.0' for v in m['dependencies'].values())
assert '6000.3.30f1' in (root/'ProjectSettings/ProjectVersion.txt').read_text(encoding='utf-8')
images={f['sheet']:Image.open(assets/(f['sheet']+'.png')).convert('RGBA') for f in data['frames']}
hashes=set()
for i,f in enumerate(data['frames']):
    im=images[f['sheet']];w,h=im.size
    assert 0<=f['x']<=w-f['w'] and 0<=f['y']<=h-f['h']
    assert 0<=f['cx']<=1 and 0<=f['cy']<=1 and 0<f['cw']<=1
    if f['sheet'] in ('vale-ground','frost-ground','crypt-ground','ruins-ground','ash-ground'):continue
    cell=im.crop((f['x'],f['y'],f['x']+96,f['y']+96));a=cell.getchannel('A');b=a.getbbox()
    assert b and min(b[:2])>0 and max(b[2:])<96,(i,b)
    assert set(a.getdata())=={0,255},i
    assert f['cx']==.5 and f['cy']*96>=b[3]-.001 and f['cy']*96-b[3]<=5,(i,b,f)
    digest=hashlib.sha256(cell.tobytes()).hexdigest();assert digest not in hashes,i;hashes.add(digest)
    # 8-connected silhouette: no stray AI-like pixels or disconnected remnants.
    pts={(x,y) for y in range(96) for x in range(96) if a.getpixel((x,y))}
    assert len(pts)>200,i
    todo=[pts.pop()]
    while todo:
        x,y=todo.pop()
        for dy in [-1,0,1]:
            for dx in [-1,0,1]:
                q=(x+dx,y+dy)
                if q in pts:pts.remove(q);todo.append(q)
    assert not pts,(i,len(pts))
# Each weapon variant preserves silhouette connectivity, alpha, and original foot anchor.
weapon_names=[p['id'] for p in data['weaponPaths']]
assert len(weapon_names)==7 and len(set(weapon_names))==7 and 'blade' in weapon_names
weapon_images={w:(images['edrik-v3'] if w=='blade' else Image.open(assets/f'edrik-{w}.png').convert('RGBA')) for w in weapon_names}
for i in range(45):
    f=data['frames'][i];variant_hashes=set()
    for weapon in weapon_names:
        im=weapon_images[weapon]
        assert im.size==(1440,288)
        cell=im.crop((f['x'],f['y'],f['x']+96,f['y']+96));a=cell.getchannel('A');b=a.getbbox()
        assert b and min(b[:2])>0 and max(b[2:])<96 and f['cy']*96>=b[3]-.001 and f['cy']*96-b[3]<=5,(weapon,i,b)
        assert set(a.getdata())=={0,255}
        digest=hashlib.sha256(cell.tobytes()).hexdigest();assert digest not in variant_hashes,(weapon,i);variant_hashes.add(digest)
        pts={(x,y) for y in range(96) for x in range(96) if a.getpixel((x,y))};todo=[pts.pop()]
        while todo:
            x,y=todo.pop()
            for dy in [-1,0,1]:
                for dx in [-1,0,1]:
                    q=(x+dx,y+dy)
                    if q in pts:pts.remove(q);todo.append(q)
        assert not pts,(weapon,i,len(pts))
assert Image.open(assets/'weapon-icons.png').size==(288,96)
assert len(data['affixes'])==9 and len(data['enchants'])==3 and len(data['recipes'])==5 and len(data['specializations'])==2
assert all([n['id'] for n in p['nodes']]==['root','a1','a2','b1','b2'] for p in data['weaponPaths'])
assert data['version']=='2.1-unity.12' and len(data['frames'])==268 and len(data['enemies'])==21 and len(hashes)==263
assert data['version'] in (root/'Assets/Runtime/ErmoGame.cs').read_text(encoding='utf-8') and 'bundleVersion="2.1.12"' in (root/'Assets/Editor/ProductionBuilder.cs').read_text(encoding='utf-8')
assert [f['id'] for f in data['factions']]==['iron','ash','veil'] and len(data['buildings'])==5
assert data['chronicle']['id']=='lament' and data['chronicle']['tracksReward']==7 and len(data['clues'])==3
assert len(data['gear'])==21 and sum(x['slot']=='weapon' for x in data['gear'])==7 and len(data['sets'])==4
assert [r['id'] for r in data['rarities']]==['common','uncommon','rare','epic','legendary']
assert len(data['materials'])==6 and all(e['drop'] in {m['id'] for m in data['materials']} for e in data['enemies'])
assert Image.open(assets/'gear-catalog.png').size==(1254,1254)
assert len(layout['heroPoses'])==15 and len(layout['enemyPoses'])==8
assert data['story']['id']=='pilgrim' and data['secret']['id']=='eclipse'
assert data['terrainFrame']==data['trailFrame']==101 and images['vale-ground'].size==(2050,1300)
ground=images['vale-ground'];assert ground.getchannel('A').getextrema()==(255,255)
# Main trail is not a random visual corridor: sample its centre at 80 points.
trail_colors={(79,81,69),(84,84,71),(89,87,74),(95,90,75),(100,94,79)}
samples=[]
for x in range(25,2025,19):
    wx=x*2-2050; y=int((1300+105*math.sin(wx/440)+57*math.sin(wx/250))/2)
    samples.append(ground.getpixel((x,y))[:3] in trail_colors)
assert sum(samples)/len(samples)>.9
assert len(data['props'])==47 and len({f['id'] for f in data['props']})==47
assert all(data['frames'][p['frame']]['sheet'] in ('props-v3','ecos-props','narrative-props','winter-props','crypt-props','ruins-props','ash-props') for p in data['props'])
assert len([p for p in data['props'] if p['variantFrame']>=0])==3
assert all(data['frames'][p['frame']]['cy']==data['frames'][p['variantFrame']]['cy'] for p in data['props'] if p['variantFrame']>=0)
# The visual ice footprint matches the source coordinates and the second canonical contract.
f=data['frost'];assert f['id']=='frost' and f['bossId']=='frostboss' and f['duration']==250 and f['reward']==20 and [w['id'] for w in f['waves']]==['frostling','snowhound','shade','knight']
assert f['terrainFrame']==165 and data['frames'][165]['sheet']=='frost-ground'
assert data['chronicle']['frozenGoal']==14 and data['chronicle']['frozenReward']==10 and data['chronicle']['heartReward']==16
snow=images['frost-ground'];assert snow.size==(2050,1300) and snow.getchannel('A').getextrema()==(255,255)
for wx,wy in [(-910,-400),(380,460),(1110,-460)]:
    x=(wx+2050)//2;y=(wy+1300)//2
    assert snow.getpixel((x,y))[2]>120
    assert snow.getpixel((x+70,y))[2]>130
    assert snow.getpixel((x+78,y))[2]<125
crypt=data['crypt'];assert crypt['id']=='crypt' and crypt['duration']==0 and crypt['reward']==19 and crypt['bossId']=='cryptwarden' and crypt['terrainFrame']==197
assert data['chronicle']['archiveReward']==22 and {g['id'] for g in data['gear'][15:17]}=={'archiveVest','archiveSeal'}
assert Image.open(assets/'crypt-icons.png').size==(192,96)
dungeon=images['crypt-ground'];assert dungeon.size==(2050,1300) and dungeon.getchannel('A').getextrema()==(255,255)
rooms=[(0,0),(-1160,0),(1160,0),(-1160,-810),(1160,-810),(-1160,810),(1160,810)]
def floor(x,y):return any(abs(x-a)<=445 and abs(y-b)<=300 for a,b in rooms) or abs(x)<=1160 and abs(y)<=115 or abs(x+1160)<=115 and abs(y)<=810 or abs(x-1160)<=115 and abs(y)<=810
for x in range(-1930,1931,31):
    for y in range(-1190,1191,31):
        px=(x+2050)//2;py=(y+1300)//2
        assert (dungeon.getpixel((px,py))[0]>=45)==floor(px*2-2050,py*2-1300),(x,y)
r=data['ruins'];assert r['id']=='ruins' and r['duration']==225 and r['reward']==13 and r['bossId']=='bell' and r['terrainFrame']==230
assert data['cinder']['goal']==12 and data['cinder']['reward']==7 and [g['id'] for g in data['gear'][-4:-2]]==['cinderMantle','cinderHeart']
assert Image.open(assets/'ruins-icons.png').size==(192,96)
ruins=images['ruins-ground'];assert ruins.size==(2050,1300) and ruins.getchannel('A').getextrema()==(255,255)
for wx,wy in [(-780,-420),(810,390),(1500,-700)]:
    x=(wx+2050)//2;y=(wy+1300)//2
    assert ruins.getpixel((x+140,y))[:3]==(137,125,93)
ash=data['ash'];assert ash['id']=='ash' and ash['duration']==270 and ash['reward']==23 and ash['bossId']=='ashboss' and ash['terrainFrame']==261
assert [g['id'] for g in data['gear'][-2:]]==['ashMantle','ashSigil']
assert len(data['ashClues'])==4 and data['cinder']['ashReward']==10 and data['cinder']['ashWinReward']==18
assert Image.open(assets/'ash-icons.png').size==(192,96)
ashground=images['ash-ground'];assert ashground.size==(2050,1300) and ashground.getchannel('A').getextrema()==(255,255)
for x,y in [(-900,-440),(840,440),(1460,-650)]:
    px,py=(x+2050)//2,(y+1300)//2
    assert ashground.getpixel((px,py))[0]>=121
    assert ashground.getpixel((px+110,py))[:3]==(225,154,85)
import wave, struct
with wave.open(str(assets/'bell-warning.wav'),'rb') as sound:
    assert sound.getnchannels()==1 and sound.getframerate()==22050 and sound.getsampwidth()==2 and sound.getnframes()==23152
    samples=struct.unpack('<'+'h'*sound.getnframes(),sound.readframes(sound.getnframes()))
    assert 1000<max(map(abs,samples))<32767 and samples[0]==0 and abs(samples[-1])<1000
imports=(root/'Assets/Editor/PixelImports.cs').read_text(encoding='utf-8');assert 'maxTextureSize=4096' in imports and 'TextureImporterNPOTScale.None' in imports and 'TextureImporterCompression.Uncompressed' in imports
cmd=(root/'Gerar_Executavel_Windows.cmd').read_text(encoding='utf-8')
assert '-executeMethod Ermo.Production.ProductionBuilder.Build' in cmd and 'ERMO_BUILD_PASS:' in cmd and 'ERMO_SMOKE_PASS:' in cmd
assert 'CinzasDoErmo_Data' in cmd and 'build_%RANDOM%_%RANDOM%' in cmd
assert 'password' not in cmd.lower() and 'license.ulf' not in cmd.lower()
native=root.parent/'native'
if native.is_dir():
    for rel,expected in json.loads((assets/'source-manifest.json').read_text(encoding='utf-8')).items():
        assert hashlib.sha256((native/rel).read_bytes()).hexdigest()==expected,rel
print('STATIC PASS: 263 base + 270 variant pixel sprites, fixed pivots, 268 frames, 47 props + 3 variants, five terrains, ice/crypt/ruins footprints and bell cue, manifest and build contract')
