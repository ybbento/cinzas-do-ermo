"""Rebuild Resources from the canonical native.13 source; never modify native files."""
import argparse, hashlib, json, shutil, subprocess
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
# Compile authored Unity-specific sprites; native art is never edited.
subprocess.run(['node',str(Path(__file__).with_name('art-v3.cjs')),str(n.resolve()),str(out.resolve())],check=True)
layout=read(out/'art-layout.json')
assert layout['enemyIds']==ids and layout['cell']==96
sheets={k:Image.open(out/f'{k}.png').convert('RGBA') for k in ('edrik-v3','creatures-v3','props-v3','vale-ground')}
def frame(sheet,index,cols,anchor=None):
    w=96;x=index%cols*w;y=index//cols*w
    alpha=sheets[sheet].crop((x,y,x+w,y+w)).getchannel('A')
    box=alpha.getbbox();assert box and box[0]>0 and box[1]>0 and box[2]<w and box[3]<w,(sheet,index,box)
    # Fixed root X/Y at integer pixel across all poses of each actor. Shadows use physical size.
    cy=anchor if anchor is not None else box[3]
    return dict(sheet=sheet,x=x,y=y,w=w,h=w,cx=.5,cy=cy/w,cw=(box[2]-box[0])/w)
def anchor(sheet,start,count,cols):
    im=sheets[sheet]
    return max(im.crop((i%cols*96,i//cols*96,i%cols*96+96,i//cols*96+96)).getchannel('A').getbbox()[3] for i in range(start,start+count))
frames=[frame('edrik-v3',i,15,anchor('edrik-v3',0,45,15)) for i in range(45)]
for j in range(7):
    y=anchor('creatures-v3',j*8,8,8)
    frames.extend(frame('creatures-v3',j*8+i,8,y) for i in range(8))
terrainFrame=len(frames)
frames.append(dict(sheet='vale-ground',x=0,y=0,w=1550,h=1000,cx=.5,cy=.5,cw=1))
trailFrame=terrainFrame
props=[]
for i,k in enumerate(layout['props']):
    props.append(dict(id=k,frame=len(frames),variantFrame=-1))
    frames.append(frame('props-v3',i,8))
for i,key in enumerate(layout['propVariants']):
    prop=next(p for p in props if p['id']==key)
    # Pose variants share a foot pivot.
    f=frame('props-v3',len(layout['props'])+i,8)
    y=max(frames[prop['frame']]['cy'],f['cy']);frames[prop['frame']]['cy']=f['cy']=y
    prop['variantFrame']=len(frames);frames.append(f)
# Exact catalog names/IDs; weak-element factors, attack/roster stats stay canonical.
def named(d):return [dict(id=k,name=v['name'],desc=v.get('desc','')) for k,v in d.items()]
upids={'blade','tempo','reach','vigor','swift','magnet','rune','crit','regen','heavy','potion','chain','vow','rift','voidseal','stormcrown','revenge'}
data=dict(version='2.1-unity.4',heroId='edrik',heroName=h['name'],heroTitle=h['title'],heroDesc=h['desc'],heroDamage=h['stats']['damage'],skillCd=h['cd'],regionId='forest',regionName=r['name'],regionDesc=r['desc'],duration=r['time'],bossId=r['boss'],eliteId=r['elite'],reward=r['reward'],
    enemies=[dict(id=k,name=c['monsters'][k]['name'],hp=c['monsters'][k]['hp'],speed=c['monsters'][k]['speed'],radius=c['monsters'][k]['r'],damage=c['monsters'][k]['damage'],xp=c['monsters'][k]['xp'],attack=c['monsters'][k]['attack'],steel=c['monsters'][k]['weak'].get('steel',1),salt=c['monsters'][k]['weak'].get('salt',1),arcane=c['monsters'][k]['weak'].get('arcane',1),frame=45+i*8) for i,k in enumerate(ids)],
    waves=[dict(id=k,at=t,weight=w) for k,t,w in r['roster']],
    upgrades=[dict(u,max=u.get("max") if u.get("max") is not None else 2147483647,req=[dict(id=k,rank=v) for k,v in u.get("req",{}).items()],desc=u["desc"].replace("Q libera", "O Bastião libera")) for u in c['upgrades'] if u['id'] in upids],talents=[t for branch in c['talents']['edrik'] for t in branch],heroes=named(c['heroes']),regions=named(c['contracts']),bestiary=named(c['monsters']),frames=frames,terrainFrame=terrainFrame,trailFrame=trailFrame,props=props,story=dict(id='pilgrim',**c['stories']['pilgrim']),secret=dict(id='eclipse',**c['secretBosses']['eclipse']))
for f in ('data/catalog.json','data/pixel-art.json','design/world-inventory.json'):
    shutil.copyfile(n/f,out/Path(f).name)
Image.open(n/'assets/portraits/edrik.webp').convert('RGBA').save(out/'edrik-portrait.png')
(out/'slice.json').write_text(json.dumps(data,ensure_ascii=False,indent=2),encoding='utf-8')
manifest={str(f.relative_to(n)):hashlib.sha256(f.read_bytes()).hexdigest() for f in [n/'data/catalog.json',n/'data/pixel-art.json',n/'design/world-inventory.json',n/'assets/portraits/edrik.webp',n/'tools/pixel-art.cjs']}
(out/'source-manifest.json').write_text(json.dumps(manifest,indent=2),encoding='utf-8')
assert len(frames)==118 and len(data['upgrades'])==17 and len(data['talents'])==6
for old in ('vigias','criaturas','edrik-kit','terreno','objetos'):
    (out/(old+'.png')).unlink(missing_ok=True)
print(f"Content PASS: {len(c['heroes'])} heroes, {len(c['monsters'])} enemies, {len(c['contracts'])} regions, {len(frames)} frames, {len(data['upgrades'])} upgrades")
Image.open(n/'assets/pedra-do-freixo.png').convert('RGB').resize((1280,720),Image.Resampling.LANCZOS).save(out/'freixo.jpg',quality=91)
manifest['assets/pedra-do-freixo.png']=hashlib.sha256((n/'assets/pedra-do-freixo.png').read_bytes()).hexdigest()
(out/'source-manifest.json').write_text(json.dumps(manifest,indent=2),encoding='utf-8')
