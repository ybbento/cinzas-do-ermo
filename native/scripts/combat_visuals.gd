extends RefCounted
## Cosmetic state: never reads or advances the gameplay RNG, damage or physics.
const MAX_PARTICLES=220
const MAX_DEATHS=24
const COLORS={"steel":Color("#e5c18a"),"arcane":Color("#b9a3ff"),"salt":Color("#d9efff"),"fire":Color("#ffa45b"),"venom":Color("#99c86d"),"orb":Color("#c997e8"),"enemy":Color("#e88b72"),"heal":Color("#9ad6a0"),"dust":Color("#b8a48a")}
const SKILL_COLORS={"edrik":Color("#f4d492"),"maura":Color("#e8a05e"),"lys":Color("#d2ecfa"),"orun":Color("#badafc"),"naira":Color("#e7c8ff"),"varek":Color("#ff9552")}
const PRIORITY={"light":1,"rune":2,"skill":3,"heavy":4,"counter":5,"execution":5,"dash":6}
var particles:Array=[]
var deaths:Array=[]
var reduced=false
var serial=0
var action_tag=""
var action_dir=Vector2.RIGHT
var action_left=0.0
var action_total=1.0
var gait=0.0
var moving=0.0
var foot_clock=0.0

func reset():
	particles.clear()
	deaths.clear()
	serial=0
	action_tag=""
	action_left=0
	action_total=1
	gait=0
	moving=0
	foot_clock=0

func start_action(tag:String,duration:float,aim:Vector2):
	if action_left>0 and int(PRIORITY.get(tag,0))<int(PRIORITY.get(action_tag,0)):return
	action_tag=tag
	action_left=duration
	action_total=maxf(duration,0.01)
	action_dir=aim.normalized() if aim.length_squared()>0.001 else action_dir

func phase() -> float:
	return clampf(1-action_left/action_total,0,1)

func tick(dt:float):
	action_left=maxf(0,action_left-dt)
	if action_left<=0:action_tag=""
	foot_clock=maxf(0,foot_clock-dt)
	for p in particles:
		p.life-=dt
		p.pos+=p.vel*dt
		p.vel*=maxf(0,1-dt*2.8)
	particles=particles.filter(func(p):return p.life>0)
	for d in deaths:d.life-=dt
	deaths=deaths.filter(func(d):return d.life>0)

func motion(dt:float,from:Vector2,to:Vector2,guard:bool,dash:bool):
	var delta=to-from
	var distance=delta.length()
	var weight=clampf(distance/maxf(1.0,dt*90),0,1)
	moving=move_toward(moving,weight,dt*11)
	gait=fposmod(gait+distance*(0.13 if guard else 0.18),TAU*2)
	if distance>0.5 and foot_clock<=0 and not reduced:
		foot_clock=0.075 if dash else 0.21 if guard else 0.13
		burst(to-delta.normalized()*10,Color("#b5a58b"),3 if dash else 2,22,0.32,"dust",0.7)

func burst(pos:Vector2,color:Color,count:int,force:float,life:float,kind:String="spark",spread:float=1.0):
	var limit=52 if reduced else MAX_PARTICLES
	var n=mini(maxi(0,limit-particles.size()),maxi(1,count/3) if reduced else count)
	for i in range(n):
		serial+=1
		# Golden angle sequence. No random values enter the simulation.
		var angle=serial*2.39996323
		var weight=0.44+float(serial%7)*0.105
		var direction=Vector2.from_angle(angle)
		var duration=life*(0.72+float(serial%5)*0.09)
		particles.append({"pos":pos+direction*3,"vel":direction*force*weight*spread,"life":duration,"max":duration,"size":2.0+float(serial%4)*0.65,"color":color,"kind":kind})

func impact(pos:Vector2,kind:String,strong:bool=false):
	burst(pos,COLORS.get(kind,COLORS.steel),11 if strong else 4,115 if strong else 62,0.32,"spark")
	if strong:burst(pos+Vector2(0,-6),COLORS.get(kind,COLORS.steel),7,52,0.45,"mote")

func pulse(pos:Vector2,radius:float,kind:String,color:Color):
	burst(pos,color,16 if kind in ["fire","arcane"] else 11,minf(radius*2.1,235),0.52,"mote" if kind in ["venom","arcane","salt"] else "spark")
	if not reduced and kind=="fire":burst(pos,Color("#ffe3a0"),10,190,0.55,"spark")

func signature(pos:Vector2,hero:String):
	var tint=SKILL_COLORS.get(hero,COLORS.steel)
	burst(pos+Vector2(0,-10),tint,24,195,0.67,"mote" if hero in ["orun","naira","maura"] else "spark")

func defensive(pos:Vector2,kind:String):
	burst(pos,Color("#b9efff") if kind=="dodge" else Color("#fff0b3"),18,175,0.35,"spark")

func defeat(id:String,enemy_phase:int,pos:Vector2,height:float,flip:bool,boss:bool):
	if deaths.size()>=MAX_DEATHS:deaths.pop_front()
	deaths.append({"id":id,"phase":enemy_phase,"pos":pos,"height":height,"flip":flip,"life":0.52 if boss else 0.36,"max":0.52 if boss else 0.36})
	burst(pos,Color("#d7bf93") if boss else Color("#907d6a"),20 if boss else 5,105 if boss else 42,0.45,"dust")

static func alpha(color:Color,opacity:float) -> Color:
	return Color(color.r,color.g,color.b,clampf(opacity,0,1))

static func ring_polygon(canvas:Node2D,center:Vector2,radius:float,points:int,rotation:float,color:Color,width:float):
	var vertices=PackedVector2Array()
	for i in range(points+1):vertices.append(center+Vector2.from_angle(rotation+TAU*float(i)/points)*radius)
	canvas.draw_polyline(vertices,color,width,true)

func draw_ring(canvas:Node2D,ring:Dictionary):
	var t=clampf(1-ring.life/ring.max,0,1)
	var strength=1-t
	var c:Color=ring.color
	var center:Vector2=ring.pos
	var radius:float=ring.r
	var kind:String=ring.get("kind","steel")
	var wave=radius*(0.32+0.68*ease(t,0.58))
	# Full, fine actual radius; moving inner wave never masquerades as a different hit box.
	canvas.draw_arc(center,radius,0,TAU,48,alpha(c,0.36*strength),1.5,true)
	canvas.draw_circle(center,wave,alpha(c,0.052*strength))
	canvas.draw_arc(center,wave,0,TAU,48,alpha(c,0.28*strength),9 if not reduced else 5,true)
	canvas.draw_arc(center,wave,0,TAU,48,alpha(c,0.94*strength),2.5,true)
	if reduced:return
	match kind:
		"arcane","salt":
			var count=8 if kind=="arcane" else 6
			ring_polygon(canvas,center,wave*0.78,count,t*0.45,alpha(c,0.57*strength),1.6)
			for i in range(count):
				var angle=TAU*i/count+t*0.28
				var point=center+Vector2.from_angle(angle)*wave*0.8
				var vertices=PackedVector2Array([point+Vector2.from_angle(angle)*8,point+Vector2.from_angle(angle+PI/2)*4,point-Vector2.from_angle(angle)*8,point-Vector2.from_angle(angle+PI/2)*4,point+Vector2.from_angle(angle)*8])
				canvas.draw_polyline(vertices,alpha(c,0.85*strength),1.6,true)
		"fire":
			for i in range(9):
				var a=TAU*i/9+t*0.7
				var tip=center+Vector2.from_angle(a)*wave
				canvas.draw_line(tip-Vector2.from_angle(a)*19,tip,alpha(c,0.78*strength),3,true)
		"venom":
			for i in range(8):
				var point=center+Vector2.from_angle(i*TAU/8+t)*wave*0.72
				canvas.draw_circle(point,3+5*t,alpha(c,0.18*strength))
				canvas.draw_arc(point,3+5*t,0,TAU,12,alpha(c,0.56*strength),1.2,true)
		_:
			for i in range(3):
				var a=t*2.4+TAU*i/3
				canvas.draw_arc(center,wave*0.93,a,a+0.72,12,alpha(c,0.76*strength),3,true)

# Quantized sprite-like motes. Keep attack telegraphs/radii clear and independent.
func pixel_point(pos:Vector2) -> Vector2:
	return (pos/2.0).round()*2.0

func pixel_spark(canvas:Node2D,pos:Vector2,size:float,color:Color):
	var width=maxf(2.0,roundf(size/2.0)*2.0)
	canvas.draw_rect(Rect2(pixel_point(pos)-Vector2.ONE*width*0.5,Vector2.ONE*width),color)

func draw_particles(canvas:Node2D,view:Rect2):
	for p in particles:
		if not view.has_point(p.pos):continue
		var f=clampf(p.life/p.max,0,1)
		var c:Color=p.color
		if p.kind=="dust":
			pixel_spark(canvas,p.pos,p.size*(1.2+2.0*(1-f)),alpha(c,f*0.23))
		elif p.kind=="mote":
			if not reduced:pixel_spark(canvas,p.pos,p.size*2.3,alpha(c,f*0.12))
			pixel_spark(canvas,p.pos,p.size*f,alpha(c,0.9*f))
		else:
			var back=p.pos-p.vel.normalized()*(4.0+p.size*2.4)*f
			canvas.draw_line(pixel_point(back),pixel_point(p.pos),alpha(c,0.88*f),maxf(2,p.size*f),false)
			pixel_spark(canvas,p.pos,p.size*f,alpha(c,0.95*f))
			if not reduced:pixel_spark(canvas,p.pos,2.0,alpha(Color("#fff5d9"),f))

func draw_projectile(canvas:Node2D,shot:Dictionary):
	var c:Color=COLORS.get(shot.get("kind","steel"),COLORS.orb if shot.enemy else COLORS.steel)
	if shot.enemy:c=c.lerp(COLORS.enemy,0.25)
	var dir:Vector2=shot.vel.normalized()
	var back=shot.pos-dir*(21 if shot.enemy else 36)
	var width=5 if shot.enemy else 3
	canvas.draw_line(back,shot.pos,alpha(c,0.19),width*3,true)
	canvas.draw_line(back,shot.pos,alpha(c,0.86),width,true)
	pixel_spark(canvas,shot.pos,8 if shot.enemy else 6,c)
	pixel_spark(canvas,shot.pos,2,Color("#fff7ea"))
	if not shot.enemy and not reduced:
		var left=shot.pos-dir*8+dir.orthogonal()*4
		var right=shot.pos-dir*8-dir.orthogonal()*4
		canvas.draw_colored_polygon(PackedVector2Array([left,shot.pos+dir*7,right]),alpha(c,0.9))

func draw_guard(canvas:Node2D,pos:Vector2,direction:Vector2,guarding:bool,shield:bool,guard_time:float,clock:float):
	if shield:
		canvas.draw_circle(pos,36,Color("#a4cffa13"))
		canvas.draw_arc(pos,36,0,TAU,40,Color("#b8d9ee9c"),2.0,true)
		if not reduced:ring_polygon(canvas,pos,40,6,clock*0.3,Color("#c9e7ff55"),1.4)
	if guarding:
		var a=direction.angle()
		var c=Color("#fff0b9") if guard_time<0.2 else Color("#a9bfd5")
		canvas.draw_arc(pos,39,a-1.25,a+1.25,32,alpha(c,0.23),10,true)
		canvas.draw_arc(pos,39,a-1.25,a+1.25,32,alpha(c,0.95),3,true)

func draw_sweep(canvas:Node2D,pos:Vector2,radius:float,weapon:String,hero:String,combo:int):
	if action_left<=0 or not action_tag in ["light","heavy","counter","execution","skill"]:return
	if action_tag=="skill" and hero not in ["edrik","varek"]:return
	var t=phase()
	if t<0.13:return
	var fade=clampf((1-t)*1.6,0,1)
	var strong=action_tag!="light"
	var c=Color("#ffe5a0") if action_tag in ["counter","execution"] else SKILL_COLORS.get(hero,COLORS.steel) if action_tag=="skill" else COLORS.steel
	var a=action_dir.angle()
	var range_scale=1.0 if strong else 0.78
	var rr=radius*range_scale
	if hero=="edrik":
		var thrust=(action_tag=="light" and combo==2) or action_tag in ["heavy","counter","execution"]
		if thrust:
			var tip=pos+action_dir*radius*(0.5+0.5*sin(t*PI))
			canvas.draw_line(pos+action_dir*24,tip,alpha(Color("#dab887"),0.22*fade),20,true)
			canvas.draw_line(pos+action_dir*24,tip,alpha(Color("#fff4d5"),fade),4,true)
			if not reduced:
				var edge=action_dir.orthogonal()*9
				for offset in [-1,1]:
					canvas.draw_line(pos+action_dir*30+edge*offset,tip,alpha(Color("#dfb879"),0.65*fade),1.8,true)
				canvas.draw_arc(tip,9+4*t,0,TAU,16,alpha(Color("#fff0bf"),0.65*fade),2,true)
			return
		if action_tag=="skill" or (action_tag=="light" and combo==3):
			var r=radius*(0.72+0.28*t)
			canvas.draw_arc(pos,r,0,TAU,64,alpha(Color("#e9c17b"),fade),6,true)
			canvas.draw_arc(pos,r-9,0,TAU,64,alpha(Color("#f5e5be"),0.45*fade),2,true)
			if not reduced:
				for i in range(6):
					var direction=Vector2.from_angle(TAU*i/6+t*0.9)
					canvas.draw_line(pos+direction*(r-14),pos+direction*(r+3),alpha(Color("#fff1c1"),fade),2,true)
			return
	if weapon=="spear" or weapon=="fang":
		var tip=pos+action_dir*rr*(0.54+0.46*sin(t*PI))
		canvas.draw_line(pos+action_dir*15,tip,alpha(c,0.27*fade),13,true)
		canvas.draw_line(pos+action_dir*16,tip,alpha(c,fade),3,true)
		return
	if weapon in ["mace","runeaxe"] or hero=="varek" and action_tag=="skill":rr*=0.94
	var sweep=a+(t-0.45)*(3.0 if strong else 2.25)*(1 if combo%2==0 else -1)
	var length=1.2 if strong else 0.86
	var sign_dir=1.0 if combo%2==0 else -1.0
	var edge=sweep+length*sign_dir
	var start=minf(sweep-length,edge)
	var end=maxf(sweep+length,edge)
	canvas.draw_arc(pos,rr,start,end,24,alpha(c,0.18*fade),14 if strong else 9,true)
	canvas.draw_arc(pos,rr,start,end,24,alpha(c,0.84*fade),5 if strong else 3,true)
	canvas.draw_arc(pos,rr+3,start,end,24,alpha(Color("#fff6d6"),fade),1.8,true)
	if not reduced:canvas.draw_arc(pos,rr*0.81,start+0.1,end-0.1,20,alpha(c,0.52*fade),2,true)
