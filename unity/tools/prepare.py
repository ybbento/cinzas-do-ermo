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
ids=[x[0] for x in r['roster']]+[r['elite'],r['boss'],'eclipse','spider','knight']
assert c['stories']['pilgrim']['contract']=='forest' and c['secretBosses']['eclipse']['story']=='pilgrim'
# Compile authored Unity-specific sprites; native art is never edited.
subprocess.run(['node',str(Path(__file__).with_name('art-v3.cjs')),str(n.resolve()),str(out.resolve())],check=True)
shutil.copyfile(Path(__file__).resolve().parents[1]/'ArtSource/vale-ground.png',out/'vale-ground.png')
layout=read(out/'art-layout.json')
assert layout['enemyIds']==ids and layout['cell']==96
sheets={k:Image.open(out/f'{k}.png').convert('RGBA') for k in ('creatures-v3','props-v3','vale-ground','ecos-props','narrative-props','winter-creatures','winter-props','frost-ground','crypt-creatures','crypt-props','crypt-ground','ruins-creatures','ruins-props','ruins-ground','ash-creatures','ash-props','ash-ground')}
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
# Preserve 0..44 as aliases. Creature, scenery, minimap and terrain IDs stay stable.
hero=layout['hero']
assert hero['stride']==60 and hero['pivot']==[72,111] and hero['cell']==144
assert set(hero['weapons'])==set(c['weaponPaths'])
aliases=[0,4,6,8,10,12,20,25,16,22,29,35,41,47,55]
frames=[]
for face in range(3):
    for pose in aliases:
        i=face*60+pose
        frames.append(dict(sheet='edrik-blade-144',x=i%20*144,y=i//20*144,w=144,h=144,cx=.5,cy=111/144,cw=35/144))
for j in range(7):
    y=anchor('creatures-v3',j*8,8,8)
    frames.extend(frame('creatures-v3',j*8+i,8,y) for i in range(8))
terrainFrame=len(frames)
frames.append(dict(sheet='vale-ground',x=0,y=0,w=2050,h=1300,cx=.5,cy=.5,cw=1))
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
# Preserve every pre-.7 frame id; append new creatures and event props.
enemy_frames={k:45+i*8 for i,k in enumerate(ids[:7])}
for j in range(7,len(ids)):
    enemy_frames[ids[j]]=len(frames)
    y=anchor('creatures-v3',j*8,8,8)
    frames.extend(frame('creatures-v3',j*8+i,8,y) for i in range(8))
for i,k in enumerate(layout['eventProps']):
    props.append(dict(id=k,frame=len(frames),variantFrame=-1))
    frames.append(frame('ecos-props',i,4))
for i,k in enumerate(layout['narrativeProps']):
    props.append(dict(id=k,frame=len(frames),variantFrame=-1))
    frames.append(frame('narrative-props',i,3))
# Append frames; every existing frame ID is preserved.
for j,key in enumerate(layout['winterEnemyIds']):
    enemy_frames[key]=len(frames)
    y=anchor('winter-creatures',j*8,8,8)
    frames.extend(frame('winter-creatures',j*8+i,8,y) for i in range(8))
frostTerrain=len(frames)
frames.append(dict(sheet='frost-ground',x=0,y=0,w=2050,h=1300,cx=.5,cy=.5,cw=1))
for i,key in enumerate(layout['winterProps']):
    props.append(dict(id=key,frame=len(frames),variantFrame=-1))
    frames.append(frame('winter-props',i,7))
ids+=layout['winterEnemyIds']
# Third region appends (not renumbering earlier frames). Authored enemy definitions supplement the canonical catalogue.
new_monsters={
    'scribe':dict(name='Escriba Sepulcral',desc='Anota o destino dos vivos em círculos de maldição; mantém distância.',hp=64,speed=58,r=18,damage=16,xp=14,attack='curse',drop='essence',weak=dict(salt=1.6,arcane=1.25,steel=.75,venom=.5)),
    'boneguard':dict(name='Carrasco de Ossos',desc='Sentinela de ossos articulados que avança com uma estocada de martelo.',hp=102,speed=76,r=22,damage=21,xp=18,attack='pounce',drop='salt',weak=dict(salt=1.45,arcane=1.15,steel=.9,venom=.6))
}
c['monsters'].update(new_monsters)
for j,key in enumerate(layout['cryptEnemyIds']):
    enemy_frames[key]=len(frames)
    y=anchor('crypt-creatures',j*8,8,8)
    frames.extend(frame('crypt-creatures',j*8+i,8,y) for i in range(8))
cryptTerrain=len(frames)
frames.append(dict(sheet='crypt-ground',x=0,y=0,w=2050,h=1300,cx=.5,cy=.5,cw=1))
for i,key in enumerate(layout['cryptProps']):
    props.append(dict(id=key,frame=len(frames),variantFrame=-1))
    frames.append(frame('crypt-props',i,8))
ids+=layout['cryptEnemyIds']
# Fourth region extends the canonical ruins roster with authored resonance threats.
c['monsters'].update({
 'chime':dict(name='Cântico de Bronze',desc='Sineiro menor que anuncia um anel rúnico em posição prevista.',hp=72,speed=59,r=18,damage=18,xp=13,attack='chime',drop='essence',weak=dict(arcane=1.45,venom=1.3,steel=.8)),
 'cinderbound':dict(name='Juramentado de Cinza',desc='Guarda de armadura oxidada que investe em linha anunciada.',hp=120,speed=79,r=23,damage=23,xp=20,attack='pounce',drop='salt',weak=dict(arcane=1.3,venom=1.5,steel=.8))
})
for j,key in enumerate(layout['ruinsEnemyIds']):
    enemy_frames[key]=len(frames)
    y=anchor('ruins-creatures',j*8,8,8)
    frames.extend(frame('ruins-creatures',j*8+i,8,y) for i in range(8))
ruinsTerrain=len(frames)
frames.append(dict(sheet='ruins-ground',x=0,y=0,w=2050,h=1300,cx=.5,cy=.5,cw=1))
for i,key in enumerate(layout['ruinsProps']):
    props.append(dict(id=key,frame=len(frames),variantFrame=-1))
    frames.append(frame('ruins-props',i,6))
ids+=layout['ruinsEnemyIds']
for j,key in enumerate(layout['ashEnemyIds']):
    enemy_frames[key]=len(frames)
    y=anchor('ash-creatures',j*8,8,8)
    frames.extend(frame('ash-creatures',j*8+i,8,y) for i in range(8))
ashTerrain=len(frames)
frames.append(dict(sheet='ash-ground',x=0,y=0,w=2050,h=1300,cx=.5,cy=.5,cw=1))
for i,key in enumerate(layout['ashProps']):
    props.append(dict(id=key,frame=len(frames),variantFrame=-1))
    frames.append(frame('ash-props',i,6))
ids+=layout['ashEnemyIds']
# Exact catalog names/IDs; weak-element factors, attack/roster stats stay canonical.
def named(d):return [dict(id=k,name=v['name'],desc=v.get('desc','')) for k,v in d.items()]
upids={'blade','tempo','reach','vigor','swift','magnet','rune','crit','regen','heavy','potion','chain','vow','rift','voidseal','stormcrown','revenge'}
data=dict(version='2.1-unity.15',heroId='edrik',heroName=h['name'],heroTitle=h['title'],heroDesc=h['desc'],heroDamage=h['stats']['damage'],skillCd=h['cd'],regionId='forest',regionName=r['name'],regionDesc=r['desc'],duration=r['time'],bossId=r['boss'],eliteId=r['elite'],reward=r['reward'],
    enemies=[dict(id=k,name=c['monsters'][k]['name'],hp=c['monsters'][k]['hp'],speed=c['monsters'][k]['speed'],radius=c['monsters'][k]['r'],damage=c['monsters'][k]['damage'],xp=c['monsters'][k]['xp'],attack=c['monsters'][k]['attack'],drop=c['monsters'][k]['drop'],steel=c['monsters'][k]['weak'].get('steel',1),salt=c['monsters'][k]['weak'].get('salt',1),arcane=c['monsters'][k]['weak'].get('arcane',1),fire=c['monsters'][k]['weak'].get('fire',1),venom=c['monsters'][k]['weak'].get('venom',1),frame=enemy_frames[k]) for i,k in enumerate(ids)],
    waves=[dict(id=k,at=t,weight=w) for k,t,w in r['roster']]+[dict(id='spider',at=65,weight=1.2),dict(id='knight',at=110,weight=.85)],
    upgrades=[dict(u,max=u.get("max") if u.get("max") is not None else 2147483647,req=[dict(id=k,rank=v) for k,v in u.get("req",{}).items()],desc=u["desc"].replace("Q libera", "O Bastião libera")) for u in c['upgrades'] if u['id'] in upids],talents=[t for branch in c['talents']['edrik'] for t in branch],heroes=named(c['heroes']),regions=named(c['contracts']),bestiary=named(c['monsters']),frames=frames,terrainFrame=terrainFrame,trailFrame=trailFrame,props=props,story=dict(id='pilgrim',**c['stories']['pilgrim']),secret=dict(id='eclipse',**c['secretBosses']['eclipse']))
data['variants']=[dict(id=k,**v) for k,v in c['variants'].items()]
data['encounters']=[dict(id=k,**{**v,'desc':v['desc'].replace('com Interagir','por aproximação')}) for k,v in c['worldEvents'].items()]
data['encounters'].append(dict(id='cursed',name='Baú da Vigília Quebrada',desc='Desfaz a maldição: derrota os três guardiões em 30 segundos. Recompensa rara ou épica.',time=30,reward=6,color='#c095da'))
# The first canonical quest, with an authored Vale-only bridge chapter. Future region quests stay locked.
lament=next(ch for ch in c['chains'] if ch['id']=='lament')
data['chronicle']=dict(frozenGoal=lament['quests'][1]['goal'],frozenReward=lament['quests'][1]['marks'],heartReward=lament['quests'][2]['marks'],heartName=lament['quests'][2]['name'],archiveName=lament['quests'][3]['name'],archiveReward=lament['quests'][3]['marks'],id=lament['id'],name=lament['name'],desc=lament['desc'],tracksReward=lament['quests'][0]['marks'],trialReward=8,nextName=lament['quests'][1]['name'],nextObjective=lament['quests'][1]['objective'])
f=c['contracts']['frost']
data['frost']=dict(id='frost',name=f['name'],desc=f['desc'],difficulty=f['difficulty'],recommend=f['recommend'],bossId=f['boss'],eliteId=f['elite'],duration=f['time'],reward=f['reward'],terrainFrame=frostTerrain,waves=[dict(id=k,at=t,weight=w) for k,t,w in f['roster']])
data['winterCache']=dict(id='winterCache',name='Abrigo dos ausentes',prop='buriedCache',source='Provisões sob a neve',desc='Marcas da mesma remessa aparecem num caixote sob a lona. O sal ainda está seco. A última nota diz que as vozes vinham da geleira, não da estrada. Leva o registro ao Conselho.',x=-1100)
f=c['contracts']['crypt']
data['crypt']=dict(id='crypt',name=f['name'],desc=f['desc'],difficulty=f['difficulty'],recommend=f['recommend'],bossId=f['boss'],eliteId=f['elite'],duration=f['time'],reward=f['reward'],terrainFrame=cryptTerrain,waves=[dict(id=k,at=t,weight=w) for k,t,w in f['roster']])
data['archiveCache']=dict(id='archiveCache',name='Nicho dos esquecidos',prop='archiveChest',source='Registro enterrado atrás das lápides',desc='O inventário lista cada ração enviada pela cordilheira, mas os nomes foram trocados por números. O último escriba guardou uma cópia no nicho, fora do mapa dos guardiões. A vila poderá enfim devolver os nomes às famílias.',x=-1160)
r4=c['contracts']['ruins']; cinder=next(ch for ch in c['chains'] if ch['id']=='cinder')
data['ruins']=dict(id='ruins',name=r4['name'],desc=r4['desc'],difficulty=r4['difficulty'],recommend=r4['recommend'],bossId=r4['boss'],eliteId=r4['elite'],duration=r4['time'],reward=r4['reward'],terrainFrame=ruinsTerrain,waves=[dict(id=k,at=t,weight=w) for k,t,w in r4['roster']]+[dict(id='chime',at=36,weight=1.65),dict(id='cinderbound',at=75,weight=1.25)])
data['bellStory']=dict(id='bellstory',**c['stories']['bellstory'])
data['cinder']=dict(id='cinder',name=cinder['name'],desc=cinder['desc'],quest=cinder['quests'][0]['name'],goal=cinder['quests'][0]['goal'],reward=cinder['quests'][0]['marks'],nextName=cinder['quests'][1]['name'],nextObjective=cinder['quests'][1]['objective'])
r5=c['contracts']['ash']
data['ash']=dict(id='ash',name=r5['name'],desc=r5['desc'],difficulty=r5['difficulty'],recommend=r5['recommend'],bossId=r5['boss'],eliteId=r5['elite'],duration=r5['time'],reward=r5['reward'],terrainFrame=ashTerrain,waves=[dict(id=k,at=t,weight=w) for k,t,w in r5['roster']])
data['cinder'].update(ashGoal=cinder['quests'][1]['goal'],ashReward=cinder['quests'][1]['marks'],ashWinReward=cinder['quests'][2]['marks'],ashQuest=cinder['quests'][1]['name'],ashWinQuest=cinder['quests'][2]['name'],forgeName=cinder['quests'][3]['name'],forgeObjective=cinder['quests'][3]['objective'])
data['ashClues']=[
 dict(id='ashLedger',name='Manifesto calcinado',prop='ashCache',source='Caravana do minério',desc='Quatro remessas saíram antes da queda do sino. As etiquetas preservam os nomes dos trabalhadores, mas o destino foi rasurado.'),
 dict(id='ashTools',name='Ferramentas retorcidas',prop='ashCrucible',source='Oficina abandonada',desc='O metal não derreteu com o calor: as ferramentas se curvaram em direção à mina. O minério reage ao canto do bronze.'),
 dict(id='ashSeal',name='Lacre do veio vermelho',prop='ashMarker',source='Estação de vigília',desc='O lacre carrega a mesma inscrição recuperada nas Ruínas. Um mapa gravado no verso indica a Forja Profunda.'),
 dict(id='ashRation',name='Alforje dos mineiros',prop='ashCache',source='Último posto de abastecimento',desc='O cantil está seco, mas há uma carta intacta: a promessa de voltar ao Freixo. O Caldeireiro guarda o registro final.')
]
data['clues']=[
 dict(id='ledger',name='Caderno dos viajantes',prop='wayLedger',x=-590,source='Registro de provisões na trilha oeste',desc='Três nomes foram riscados, mas suas rações não. A última anotação menciona um marco de pedra e uma remessa destinada à cordilheira. Ninguém assinou a entrega.'),
 dict(id='seal',name='Inscrição fraturada',prop='brokenSeal',x=845,source='Marco quebrado na trilha leste',desc='Sob a fuligem, repetem-se o sinal da remessa e uma linha coberta por gelo desenhado. A fratura é recente; alguém arrancou a metade que indicava o destino.'),
 dict(id='stake',name='Estaca do batedor',prop='surveyStake',x=-1260,source='Marcação de rota no caminho ocidental',desc='A seta aponta para fora do Vale. No verso, um aviso: “não sigam as vozes sob a neve”. O selo coincide com o do caderno. É uma pista, não uma certeza sobre o desaparecimento.')
]
voices={
 'iron':dict(speaker='Dário, guardião da estrada',voice='Desmontei meu próprio portão para reforçar a ponte. Ainda assim, um comboio não voltou. Se vamos mandar gente pela neve, precisamos trazer os vivos de volta.',priorities='Proteção e rotas seguras; prioriza fortificar a vila.',consequence='Dário assume a vigília dos caminhos. O Conselho preserva as pistas, mas a Companhia recebe a palavra final sobre a escolta.'),
 'ash':dict(speaker='Iria, herborista do Freixo',voice='Conheço os nomes riscados nesse caderno. Um deles me ensinou a colher resina sem matar a árvore. Não quero uma estrada aberta ao custo de outra família.',priorities='Sobreviventes e abastecimento; prioriza resgate e cuidado.',consequence='Iria coordena a busca pelos desaparecidos. O Círculo recebe os relatos para preparar abrigo e provisões.'),
 'veil':dict(speaker='Sela, arquivista da Vigília',voice='A inscrição não prova que a neve levou os viajantes. Prova que alguém apagou o destino. Se seguirmos as vozes sem entender o selo, repetiremos o erro.',priorities='Conhecimento e ritos; prioriza verificar a origem da ameaça.',consequence='Sela guarda uma cópia dos três registros. A Ordem assume a investigação da inscrição antes de indicar uma rota.')
}
data['factions']=[dict(id=k,**v,**voices[k]) for k,v in c['factions'].items()]
data['buildings']=[dict(id=k,**v) for k,v in c['buildings'].items()]
# Arsenal: canonical data and explicit, calibrated Unity profiles. No imported external game assets.
styles={
 'blade':dict(behavior='Equilíbrio: Talho, Estocada e Ceifa padrão.'),
 'sabre':dict(behavior='Cadência rápida, dano por golpe menor.',attackPower=.84,attackInterval=.80,pressure=.82,heavyPower=.86),
 'runeaxe':dict(behavior='Ceifa confirmada libera onda de sal.',attackPower=.90,attackInterval=1.12,pressure=1.10,heavyPower=1.04),
 'fang':dict(behavior='Consumo de marca mais forte.',attackPower=.91,attackInterval=.92,pressure=.85,heavyPower=.92),
 'spear':dict(behavior='Estocadas em cone estreito e alcance longo.',attackPower=1.03,attackInterval=1.04,pressure=.95,reachBonus=18,heavyRange=84),
 'greatsword':dict(behavior='Talho e Ceifa circulares, mais lentos e fortes.',attackPower=1.13,attackInterval=1.34,pressure=1.12,heavyPower=1.17,heavyRange=74),
 'mace':dict(behavior='Alcance curto e impacto com alta pressão.',attackPower=.97,attackInterval=1.13,pressure=1.45,heavyPower=1.08,reachBonus=-18,heavyRange=42)}
legend_desc={'runeaxe':'Bastião: +28 alcance e +30% dano ritual.','mantle':'Juramento concede escudo de 1,8 s.','ashcharm':'Bastião cura 8 HP.','dusk':'Críticos de aço causam 2,05× dano.','greatsword':'Golpe forte causa +20% dano da arma.'}
icons=list(c['gear'])[:12]
data['gear']=[dict(id=k,name=v['name'],slot=v['slot'],desc=v['desc'],stats=v['stats'],icon=icons.index(k) if k in icons else -1,legendName=c['legendary'][k]['name'],legendDesc=legend_desc.get(k,c['legendary'][k]['desc']),**styles.get(k,{})) for k,v in c['gear'].items()]
# Region-exclusive armor and talisman: no new weapon category or weapon path.
data['gear'] += [
 dict(id='archiveVest',name='Veste do Inventário',slot='armor',desc='Tecido de registro ritual, encontrado no nicho secreto da cripta.',stats=dict(maxhp=8,resArcane=.11,defense=.018),icon=-2,legendName='Voto do Inventário',legendDesc='Com Maça e Bastião vigilante, contra-ataque confirmado libera sal (30% poder rúnico) e escudo mínimo de 1,4 s.'),
 dict(id='archiveSeal',name='Selo do Arquivista',slot='charm',desc='Inscrição resgatada do último epitáfio; une marcas e runas.',stats=dict(runePower=6,crit=.012,abilityCut=.018),icon=-3,legendName='Memória encadeada',legendDesc='Estocada que consome marca com Corrente Rúnica reduz sua recarga em 1 s (1,8 s com Ferro Serrilhado), uma vez por 2,5 s.')
]
data['gear'] += [
 dict(id='cinderMantle',name='Manto das Brasas',slot='armor',desc='Tecido ritual com fios de bronze, adquirido nas ruínas.',stats=dict(maxhp=10,defense=.025,resArcane=.07),icon=-4,legendName='Vigília das Brasas',legendDesc='Bastião vigilante + Voto da Guarda: contra-ataque com acerto gera pulso (35% poder rúnico) e escudo de 1,6 s, a cada 3 s.'),
 dict(id='cinderHeart',name='Coração da Badalada',slot='charm',desc='Fragmento do sino que retém a memória dos juramentos.',stats=dict(runePower=7,crit=.01,abilityCut=.025),icon=-5,legendName='Eco da badalada',legendDesc='Machado Rúnico + Runa nível 2 + Corrente Rúnica: primeiro salto libera pulso de sal (30% poder rúnico), a cada 3 s.')
]
data['gear'] += [
 dict(id='ashMantle',name='Capa de Escória',slot='armor',desc='Couro mineral que protege contra as erupções e o calor.',stats=dict(maxhp=9,resFire=.16,defense=.014),icon=-6,legendName='Abrigo da brasa',legendDesc='−35% acúmulo de calor; com Bastião vigilante, cada Bastião reduz o calor em 30 pontos.'),
 dict(id='ashSigil',name='Insígnia do Cinábrio',slot='charm',desc='Gravação mineral que conduz o sal ritual.',stats=dict(runePower=8,resFire=.05,elementAmp=.035),icon=-7,legendName='Fusão do Cinábrio',legendDesc='Óleo de sal + Runa nível 2: Bastião emite pulso adicional de sal (35% poder rúnico), a cada 3 s.')
]
# Explicit defaults for Unity JsonUtility (does not rely on field initializers).
for g in data['gear']:
    for k,v in dict(attackPower=1,attackInterval=1,pressure=1,heavyPower=1,reachBonus=0,heavyRange=60,behavior='').items():g.setdefault(k,v)
data['rarities']=[dict(id=k,**v) for k,v in c['rarities'].items()]
data['materials']=[dict(id=k,**v) for k,v in c['materials'].items()]
data['sets']=[dict(id=k,**v) for k,v in c['sets'].items()]
for st in data['sets']:
    st['threeDesc']={'iron':'+5% defesa; Juramento dá escudo de 2,2 s','wind':'−8% intervalo; esquiva cura 7 HP e reinicia ataques','saltcircle':'+0,6 s escudo; Bastião recarrega em 7 s antes de talentos','twilight':'+15% dano Juramento; críticos 2× e cura 2 HP / 0,5 s'}[st['id']]
data['affixes']=[dict(id=k,**v) for k,v in c['affixes'].items()]
data['enchants']=[dict(id=k,**v) for k,v in c['enchants'].items()]
data['recipes']=[dict(id=k,**{**v,'desc':v['desc'].replace('A espada ganha','A arma ganha'),'cost':[dict(id=m,count=q) for m,q in v['cost'].items()]}) for k,v in c['recipes'].items()]
data['specializations']=c['specializations']['edrik']
data['weaponPaths']=[]
for wid,tree in c['weaponPaths'].items():
    nodes=[]
    for key,entry in [('root',tree['root'])]+[(branch+str(i+1),x) for branch in ('a','b') for i,x in enumerate(tree[branch])]:
        name,desc,stats=entry
        nodes.append(dict(id=key,name=name,desc=desc,stats=stats,**{**c['pathRequire'][key],'pre':c['pathRequire'][key]['pre'] or ''}))
    data['weaponPaths'].append(dict(id=wid,name=tree['name'],nodes=nodes))
Image.open(n/'assets/art/gear.webp').convert('RGBA').save(out/'gear-catalog.png')
for f in ('data/catalog.json','data/pixel-art.json','design/world-inventory.json'):
    shutil.copyfile(n/f,out/Path(f).name)
data['regionDesc']='Dois baús despertam o Cervo. Quatro vitórias abrem o caminho para o Vigia.'
data['secret']['hint']='Abre os dois baús do peregrino e procura o crescente violeta a sudeste. O baú amaldiçoado não conta.'
entries={
    'elite':('Sentinela Oca','Dois irmãos abriram as trilhas. O último gravou a bifurcação no escudo. Nos Dois Pilares, escapa entre as duas faixas.'),
    'stride':('Oitavo Passo','Na oitava passada o tronco começou a contar as casas da vila. No Bosque dos Troncos, entra ou sai do anel antes do impacto.'),
    'boat':('Barqueira do Fio Rubro','O primeiro nó da rede aprendeu o nome dela. No Vau, sai da linha do fio quando a barqueira levantar o remo.'),
    'eclipse':('Cervo do Eclipse','A galhada atravessou dois mapas molhados. Na pedra a sudeste, ocupa o intervalo entre dois dos cinco raios.'),
    'boss':('Vigia do Breu','Ouviu a filha do lado de fora e ergueu a tranca. Na Última Cancela, atravessa a abertura antes de a grade cair.')
}
data['bestiary']=[dict(id=k,name=v[0],desc=v[1]) for k,v in entries.items()]+[m for m in data['bestiary'] if m['id'] not in entries]
portrait=Path(__file__).resolve().parents[1]/'ArtSource/edrik-portrait.png'
shutil.copyfile(portrait,out/'edrik-portrait.png')
hero_art=[portrait,Path(__file__).with_name('edrik-frontier.cjs')]
(out/'frontier-manifest.json').write_text(json.dumps({p.name:hashlib.sha256(p.read_bytes()).hexdigest() for p in hero_art},indent=2),encoding='utf-8')
(out/'slice.json').write_text(json.dumps(data,ensure_ascii=False,indent=2),encoding='utf-8')
manifest={str(f.relative_to(n)):hashlib.sha256(f.read_bytes()).hexdigest() for f in [n/'data/catalog.json',n/'data/pixel-art.json',n/'design/world-inventory.json',n/'tools/pixel-art.cjs']}
(out/'source-manifest.json').write_text(json.dumps(manifest,indent=2),encoding='utf-8')
assert len(frames)==268 and len(data['upgrades'])==17 and len(data['talents'])==6
for old in ('vigias','criaturas','edrik-kit','terreno','objetos','edrik-v3','edrik-sabre','edrik-runeaxe','edrik-fang','edrik-spear','edrik-greatsword','edrik-mace'):
    (out/(old+'.png')).unlink(missing_ok=True)
print(f"Content PASS: {len(c['heroes'])} heroes, {len(data['bestiary'])} bestiary entries, {len(c['contracts'])} regions, {len(frames)} frames, {len(data['upgrades'])} upgrades")
Image.open(n/'assets/pedra-do-freixo.png').convert('RGB').resize((1280,720),Image.Resampling.LANCZOS).save(out/'freixo.jpg',quality=91)
manifest['assets/art/gear.webp']=hashlib.sha256((n/'assets/art/gear.webp').read_bytes()).hexdigest()
manifest['assets/pedra-do-freixo.png']=hashlib.sha256((n/'assets/pedra-do-freixo.png').read_bytes()).hexdigest()
(out/'source-manifest.json').write_text(json.dumps(manifest,indent=2),encoding='utf-8')

import wave, struct, math
# Inharmonic bronze decay, short attack envelope and no tune.
rate=22050
with wave.open(str(out/'bell-warning.wav'),'wb') as wav:
    wav.setnchannels(1);wav.setsampwidth(2);wav.setframerate(rate)
    values=[]
    for i in range(int(rate*1.05)):
        t=i/rate
        v=min(1,t/.008)*sum(a*math.exp(-decay*t)*math.sin(2*math.pi*freq*t) for a,decay,freq in [(.36,5,193),(.23,4,467),(.14,7,803),(.09,11,1327),(.05,14,2053)])
        values.append(struct.pack('<h',int(v*25000)))
    wav.writeframes(b''.join(values))
