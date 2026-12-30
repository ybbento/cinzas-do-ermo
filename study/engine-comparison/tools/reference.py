"""Independent Python oracle for the fixed-point lab. Not a benchmark runtime."""
import json
from pathlib import Path
from dataclasses import dataclass
from collections import Counter

MOD=2147483647
W,H=12800,7200
SPEED=[11,17,11,9,7]; HP=[34,42,55,115,139]; DMG=[10,13,13,20,22]
def clamp(x,a,b): return max(a,min(b,x))
def sign(x): return (x>0)-(x<0)
def div(x,y): return (abs(x)//y)*sign(x)
def d2(a,b,c,d): return (a-c)**2+(b-d)**2
def cell(x,y): return clamp(x//320,0,39),clamp(y//320,0,22)

@dataclass
class Foe:
    x:int; y:int; hp:int; wind:int; recover:int; tx:int; ty:int

class Oracle:
    def __init__(self,n,seed):
        self.n=n; self.seed=seed; self.tick=0; self.px=6400; self.py=3600
        self.hp=100;self.kills=self.deaths=self.hits=self.winds=self.casts=0
        self.inv=self.dash=self.cool=self.anim=self.face=0
        self.flip=False;self.dx=1;self.dy=0
        self.foes=[self.spawn(i,False) for i in range(n)]
    def rng(self,limit):
        self.seed=self.seed*48271%MOD
        return self.seed%limit
    def spawn(self,i,edge):
        x=220+self.rng(W-440);y=220+self.rng(H-440)
        if edge:
            side=self.rng(4)
            if side==0:x=220
            elif side==1:x=W-220
            elif side==2:y=220
            else:y=H-220
        return Foe(x,y,HP[i%5],0,20+i%60,x,y)
    def strike(self,i,hp):
        self.foes[i].hp-=hp
        if self.foes[i].hp<=0:
            self.kills+=1;self.foes[i]=self.spawn(i,True)
    def step(self):
        mx,my=[(1,0),(0,1),(-1,0),(0,-1)][self.tick//125%4]
        dash=self.tick%180==0
        self.tick+=1
        self.inv=max(0,self.inv-1);self.cool=max(0,self.cool-1);self.anim=max(0,self.anim-1)
        if mx or my:
            self.dx,self.dy=mx,my
            self.face=2 if mx else 1 if my<0 else 0
            self.flip=mx<0
        if dash and self.cool==0:
            self.dash=8;self.cool=90;self.inv=max(self.inv,8)
        if self.dash>0:
            self.px+=div(self.dx*64,2 if abs(self.dx)+abs(self.dy)>1 else 1)
            self.py+=div(self.dy*64,2 if abs(self.dx)+abs(self.dy)>1 else 1)
            self.dash-=1
        else:
            self.px+=div(mx*24,2 if abs(mx)+abs(my)>1 else 1)
            self.py+=div(my*24,2 if abs(mx)+abs(my)>1 else 1)
        self.px=clamp(self.px,500,W-500);self.py=clamp(self.py,500,H-500)
        cells=Counter(cell(e.x,e.y) for e in self.foes)
        def occupancy(cx,cy):
            return cells[cx,cy] if 0<=cx<40 and 0<=cy<23 else 10000
        for i,e in enumerate(self.foes):
            k=i%5
            if e.wind:
                e.wind-=1
                if e.wind==0:
                    e.recover=30+4*k
                    if not self.inv and d2(self.px,self.py,e.tx,e.ty)<=700**2:
                        self.hp-=DMG[k];self.hits+=1;self.inv=25
                        if self.hp<=0:self.hp=100;self.deaths+=1;self.inv=60
                continue
            e.recover=max(0,e.recover-1)
            vx,vy=self.px-e.x,self.py-e.y
            m=max(abs(vx),abs(vy))
            if not e.recover and m<950:
                e.wind=24+3*k;e.tx,e.ty=self.px,self.py;self.winds+=1
                continue
            if m>320:
                sx=div(vx*SPEED[k],m);sy=div(vy*SPEED[k],m)
                cx,cy=cell(e.x,e.y)
                if cells[cx,cy]>3:
                    sx+=sign(occupancy(cx-1,cy)-occupancy(cx+1,cy))*6
                    sy+=sign(occupancy(cx,cy-1)-occupancy(cx,cy+1))*6
                e.x=clamp(e.x+sx,220,W-220);e.y=clamp(e.y+sy,220,H-220)
        if self.tick%22==0:
            self.casts+=1;self.anim=11
            closest=min(range(self.n),key=lambda j:d2(self.px,self.py,self.foes[j].x,self.foes[j].y))
            if d2(self.px,self.py,self.foes[closest].x,self.foes[closest].y)<1650**2:self.strike(closest,48)
        if self.tick%75==0:
            self.casts+=1;self.anim=20
            for i,e in enumerate(self.foes):
                if d2(self.px,self.py,e.x,e.y)<1250**2:self.strike(i,26)
    def result(self):
        values=[self.n,self.seed,self.tick,self.px,self.py,self.hp,self.kills,self.deaths,self.hits,self.winds,self.casts,
                self.inv,self.dash,self.cool,self.anim,self.face,int(self.flip),self.dx,self.dy]
        for e in self.foes:values.extend([e.x,e.y,e.hp,e.wind,e.recover,e.tx,e.ty])
        checksum=17
        for v in values:checksum=(checksum*65599+v)%MOD
        return dict(checksum=checksum,kills=self.kills,deaths=self.deaths,hits=self.hits,winds=self.winds,casts=self.casts)

if __name__=="__main__":
    lab=Path(__file__).resolve().parents[1]
    spec=json.loads((lab/"shared/scenarios.json").read_text())
    rows=[]
    for n in spec["counts"]:
        for seed in spec["seeds"]:
            sim=Oracle(n,seed)
            for step in range(1,spec["warmup"]+spec["samples"]+1):
                sim.step()
                if step in (150,720):rows.append(dict(count=n,seed=seed,steps=step,**sim.result()))
    print(json.dumps({"spec":spec["spec"],"oracle":rows},indent=2))
