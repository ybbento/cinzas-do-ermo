class_name LabCore
extends RefCounted
# Shared fixed-point workload. No calls into engine physics/render/input.
const WIDTH=12800
const HEIGHT=7200
const COLS=40
const ROWS=23
const CELL=320
const MODULUS=2147483647
const SPEEDS=[11,17,11,9,7]
const HEALTH=[34,42,55,115,139]
const DAMAGES=[10,13,13,20,22]
const SIZES=[37,42,47,56,66]
var n:int
var seed:int
var tick:int=0
var px:int=6400
var py:int=3600
var hp:int=100
var kills:int=0
var deaths:int=0
var hit_events:int=0
var wind_events:int=0
var casts:int=0
var inv:int=0
var dash:int=0
var dash_cd:int=0
var attack_anim:int=0
var face:int=0
var flip:bool=false
var dx:int=1
var dy:int=0
var x=PackedInt32Array()
var y=PackedInt32Array()
var hp_e=PackedInt32Array()
var wind=PackedInt32Array()
var recover=PackedInt32Array()
var target_x=PackedInt32Array()
var target_y=PackedInt32Array()
var grid=PackedInt32Array()

func _init(count:int=160,initial_seed:int=1313):
	n=count
	seed=initial_seed
	x.resize(n);y.resize(n);hp_e.resize(n);wind.resize(n);recover.resize(n);target_x.resize(n);target_y.resize(n)
	grid.resize(COLS*ROWS)
	for i in range(n):spawn(i,false)

func next_rand(limit:int)->int:
	seed=(seed*48271)%MODULUS
	return seed%limit

func spawn(i:int,edge:bool):
	x[i]=220+next_rand(WIDTH-440)
	y[i]=220+next_rand(HEIGHT-440)
	if edge:
		match next_rand(4):
			0:x[i]=220
			1:x[i]=WIDTH-220
			2:y[i]=220
			3:y[i]=HEIGHT-220
	hp_e[i]=HEALTH[i%5]
	wind[i]=0
	recover[i]=20+(i%60)
	target_x[i]=x[i]
	target_y[i]=y[i]

@warning_ignore("integer_division")
func cell_index(a:int,b:int)->int:
	return clampi(a/CELL,0,COLS-1)+clampi(b/CELL,0,ROWS-1)*COLS

func grid_at(c:int,ox:int,oy:int)->int:
	var q=c%COLS+ox
	@warning_ignore("integer_division")
	var r=c/COLS+oy
	return grid[q+r*COLS] if q>=0 and q<COLS and r>=0 and r<ROWS else 10000

func dist2(a:int,b:int,c:int,d:int)->int:
	var ex=a-c
	var ey=b-d
	return ex*ex+ey*ey

func damage_enemy(i:int,amount:int):
	hp_e[i]-=amount
	if hp_e[i]<=0:
		kills+=1
		spawn(i,true)

func step_scripted():
	@warning_ignore("integer_division")
	var direction=(tick/125)%4
	var mx=[1,0,-1,0][direction]
	var my=[0,1,0,-1][direction]
	step(mx,my,tick%180==0)

@warning_ignore("integer_division")
func step(mx:int,my:int,wants_dash:bool):
	tick+=1
	inv=maxi(0,inv-1);dash_cd=maxi(0,dash_cd-1);attack_anim=maxi(0,attack_anim-1)
	if mx!=0 or my!=0:
		dx=mx;dy=my
		face=2 if mx!=0 else 1 if my<0 else 0
		flip=mx<0
	if wants_dash and dash_cd==0:
		dash=8;dash_cd=90;inv=maxi(inv,8)
	var speed=64 if dash>0 else 24
	var divisor=2 if abs(mx)+abs(my)>1 else 1
	if dash>0:
		px+=dx*speed/(2 if abs(dx)+abs(dy)>1 else 1)
		py+=dy*speed/(2 if abs(dx)+abs(dy)>1 else 1)
		dash-=1
	else:
		px+=mx*speed/divisor;py+=my*speed/divisor
	px=clampi(px,500,WIDTH-500);py=clampi(py,500,HEIGHT-500)
	grid.fill(0)
	for i in range(n):grid[cell_index(x[i],y[i])]+=1
	for i in range(n):
		var kind=i%5
		if wind[i]>0:
			wind[i]-=1
			if wind[i]==0:
				recover[i]=30+kind*4
				if inv==0 and dist2(px,py,target_x[i],target_y[i])<=700*700:
					hp-=DAMAGES[kind];hit_events+=1;inv=25
					if hp<=0:
						hp=100;deaths+=1;inv=60
			continue
		if recover[i]>0:recover[i]-=1
		var vx=px-x[i];var vy=py-y[i]
		var denom=maxi(absi(vx),absi(vy))
		if recover[i]==0 and denom<950:
			wind[i]=24+kind*3
			target_x[i]=px;target_y[i]=py
			wind_events+=1
			continue
		if denom>320:
			var sx=vx*SPEEDS[kind]/denom;var sy=vy*SPEEDS[kind]/denom
			var c=cell_index(x[i],y[i])
			if grid[c]>3:
				var l=grid_at(c,-1,0);var r=grid_at(c,1,0)
				var u=grid_at(c,0,-1);var d=grid_at(c,0,1)
				sx+=signi(l-r)*6;sy+=signi(u-d)*6
			x[i]=clampi(x[i]+sx,220,WIDTH-220);y[i]=clampi(y[i]+sy,220,HEIGHT-220)
	if tick%22==0:
		casts+=1;attack_anim=11
		var best=-1;var score=1650*1650
		for i in range(n):
			var score_i=dist2(px,py,x[i],y[i])
			if score_i<score:best=i;score=score_i
		if best>=0:damage_enemy(best,48)
	if tick%75==0:
		casts+=1;attack_anim=20
		for i in range(n):
			if dist2(px,py,x[i],y[i])<1250*1250:damage_enemy(i,26)

func checksum()->int:
	var h=17
	for value in [n,seed,tick,px,py,hp,kills,deaths,hit_events,wind_events,casts,inv,dash,dash_cd,attack_anim,face,int(flip),dx,dy]:
		h=posmod(h*65599+value,MODULUS)
	for i in range(n):
		for value in [x[i],y[i],hp_e[i],wind[i],recover[i],target_x[i],target_y[i]]:
			h=posmod(h*65599+value,MODULUS)
	return h

func valid()->bool:
	if hp<1 or hp>100 or px<500 or px>WIDTH-500 or py<500 or py>HEIGHT-500:return false
	for i in range(n):
		if x[i]<220 or x[i]>WIDTH-220 or y[i]<220 or y[i]>HEIGHT-220 or hp_e[i]<=0 or wind[i]<0 or recover[i]<0:return false
	return true

@warning_ignore("integer_division")
func hero_frame()->int:
	if dash>0:return face*6+5
	if attack_anim>0:return 18+face*6+(5 if attack_anim>11 else (tick/22)%3)
	return face*6+1+(tick/9)%2

@warning_ignore("integer_division")
func enemy_frame(i:int)->int:
	var pose=3 if wind[i]>0 else 4 if recover[i]>22 else 1+((tick+i)/10)%2
	return 36+(i%5)*5+pose
