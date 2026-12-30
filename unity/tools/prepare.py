"""Rebuild Resources from the canonical native.13 source; never modify native files."""
import argparse, hashlib, json, shutil
from pathlib import Path
from PIL import Image
p=argparse.ArgumentParser()
p.add_argument('--native',type=Path,default=Path(__file__).resolve().parents[2]/'native')
p.add_argument('--out',type=Path,default=Path(__file__).resolve().parents[1]/'Assets/Resources/ErmoContent')
a=p.parse_args(); n=a.native; out=a.out; out.mkdir(parents=True,exist_ok=True)
read=lambda f:json.loads(f.read_text(encoding='utf-8'))
c=read(n/'data/catalog.json'); art=read(n/'data/pixel-art.json'); world=read(n/'design/world-inventory.json')
assert list(c['heroes'])==art['heroes'] and len(c['heroes'])==6 and len(c['monsters'])==39 and len(c['contracts'])==7
assert art['cell']==96 and art['cols']==16
r=c['contracts']['forest']; h=c['heroes']['edrik']; assert r['boss']=='boss' and r['time']==210
ids=[x[0] for x in r['roster']]+[r['elite'],r['boss'],'eclipse']
assert c['stories']['pilgrim']['contract']=='forest' and c['secretBosses']['eclipse']['story']=='pilgrim'
def atlas(name):
    src=n/'assets/v208'/f'{name}.png'; shutil.copyfile(src,out/src.name)
    return Image.open(src).convert('RGBA')
sheets={k:atlas(k) for k in ('vigias','criaturas','edrik-kit','terreno','objetos')}
def frame(sheet,index,w=96,cols=16,contact=True):
    x=index%cols*w;y=index//cols*w
    im=sheets[sheet]
    assert x+w<=im.width and y+w<=im.height,(sheet,index)
    alpha=im.crop((x,y,x+w,y+w)).getchannel('A')
    box=alpha.getbbox(); assert box is not None,(sheet,index)
    bottom=box[3]; depth=max(2,__import__("math").ceil((box[3]-box[1])*.13))
    band=alpha.crop((0,max(0,bottom-depth),w,bottom)).point(lambda a:255 if a>127 else 0).getbbox() or box
    left,right=band[0],band[2]
    return dict(sheet=sheet,x=x,y=y,w=w,h=w,cx=(left+right)/2/w if contact else .5,cy=bottom/w if contact else .5,cw=(right-left)/w)
frames=[frame('vigias',i) for i in range(18)]+[frame('edrik-kit',i) for i in range(18)]
for mid in ids:
    i=art['enemies'].index(mid)
    frames.extend(frame('criaturas',i*5+j) for j in range(5))
terrainFrame=len(frames)
frames.append(frame('terreno',art['biomes'].index(r['biome']),80,4,False))
trailFrame=len(frames)
frames.append(frame('terreno',art['biomes'].index('trail'),80,4,False))
props=[]
for key in ('pine','deadTree','rock','shrub','column','ruin','stump','shrine','brazier','bones','chest','openChest','altar'):
    props.append(dict(id=key,frame=len(frames)))
    frames.append(frame('objetos',art['props'].index(key),96,art['propCols']))
# Exact catalog names/IDs; weak-element factors, attack/roster stats stay canonical.
def named(d):return [dict(id=k,name=v['name'],desc=v.get('desc','')) for k,v in d.items()]
upids={'blade','tempo','reach','vigor','swift','magnet','rune','crit','regen','heavy','potion'}
data=dict(version='2.1-unity.2',heroId='edrik',heroName=h['name'],heroTitle=h['title'],heroDesc=h['desc'],heroDamage=h['stats']['damage'],skillCd=h['cd'],regionId='forest',regionName=r['name'],regionDesc=r['desc'],duration=r['time'],bossId=r['boss'],eliteId=r['elite'],reward=r['reward'],
    enemies=[dict(id=k,name=c['monsters'][k]['name'],hp=c['monsters'][k]['hp'],speed=c['monsters'][k]['speed'],radius=c['monsters'][k]['r'],damage=c['monsters'][k]['damage'],xp=c['monsters'][k]['xp'],attack=c['monsters'][k]['attack'],steel=c['monsters'][k]['weak'].get('steel',1),salt=c['monsters'][k]['weak'].get('salt',1),frame=36+i*5) for i,k in enumerate(ids)],
    waves=[dict(id=k,at=t,weight=w) for k,t,w in r['roster']],
    upgrades=[dict(u,max=u.get("max") if u.get("max") is not None else 2147483647) for u in c['upgrades'] if u['id'] in upids],talents=[t for branch in c['talents']['edrik'] for t in branch],heroes=named(c['heroes']),regions=named(c['contracts']),bestiary=named(c['monsters']),frames=frames,terrainFrame=terrainFrame,trailFrame=trailFrame,props=props,story=dict(id='pilgrim',**c['stories']['pilgrim']),secret=dict(id='eclipse',**c['secretBosses']['eclipse']))
for f in ('data/catalog.json','data/pixel-art.json','design/world-inventory.json'):
    shutil.copyfile(n/f,out/Path(f).name)
Image.open(n/'assets/portraits/edrik.webp').convert('RGBA').save(out/'edrik-portrait.png')
(out/'slice.json').write_text(json.dumps(data,ensure_ascii=False,indent=2),encoding='utf-8')
manifest={str(f.relative_to(n)):hashlib.sha256(f.read_bytes()).hexdigest() for f in [n/'data/catalog.json',n/'data/pixel-art.json',n/'design/world-inventory.json',n/'assets/portraits/edrik.webp',*[n/'assets/v208'/f'{k}.png' for k in sheets]]}
(out/'source-manifest.json').write_text(json.dumps(manifest,indent=2),encoding='utf-8')
assert len(frames)==86 and len(data['upgrades'])==11 and len(data['talents'])==6
print(f"Content PASS: {len(c['heroes'])} heroes, {len(c['monsters'])} enemies, {len(c['contracts'])} regions, {len(frames)} frames, {len(data['upgrades'])} upgrades")
Image.open(n/'assets/pedra-do-freixo.png').convert('RGB').resize((1280,720),Image.Resampling.LANCZOS).save(out/'freixo.jpg',quality=91)
manifest['assets/pedra-do-freixo.png']=hashlib.sha256((n/'assets/pedra-do-freixo.png').read_bytes()).hexdigest()
(out/'source-manifest.json').write_text(json.dumps(manifest,indent=2),encoding='utf-8')
