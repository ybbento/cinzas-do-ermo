extends Node2D
## Native world simulation and batched 2D rendering: no DOM, canvas or JavaScript.
signal upgrade_offered(options: Array)
signal completed(summary: Dictionary)
signal notice(text: String)
const SIZE = Vector2(4200,3300)
const TILE = 160.0
const CAP = 160
const PALE = Color("#dfc48c")
var rng = RandomNumberGenerator.new()
var active = true
var paused = false
var run_done = false
var contract_id = "forest"
var hero_id = "edrik"
var contract: Dictionary
var hero: Dictionary
var p = {}
var time = 0.0
var kills = 0
var level = 1
var xp = 0.0
var xp_need = 18.0
var pending = false
var up = {}
var loot = {}
var slain = {}
var gear_loot = []
var marks = 0
var reflexes = 0
var opened = 0
var explored = 0
var boss_spawned = false
var boss_down = false
var final_mode = false
var depth = false
var floor_num = 1
var floor_total = 1
var seals = 0
var seed_value = 0
var enemies: Array = []
var missiles: Array = []
var gems: Array = []
var rings: Array = []
var sites: Array = []
var props: Array = []
var floor_cells: Dictionary = {}
var rooms: Array = []
var found_rooms: Dictionary = {}
var clock_spawn = 0.0
var cast_clock = 0.0
var heavy_clock = 0.0
var auto_clock = 0.0
var skill_clock = 0.0
var dash_clock = 0.0
var dash_left = 0.0
var inv = 0.0
var counter = 0.0
var shield = 0.0
var guard_time = 99.0
var guarding = false
var stamina = 100.0
var attack_anim = 0.0
var direction = Vector2.DOWN
var walk = 0.0
var combo = 0
var frame_grid = {}
var power_clock = 0.0
var final_wave = false
var elite_spawned = false
var mastery_xp = 0
var active_oil = ""
var prep_potion = false
var prep_tonic = false
var weapon = "blade"
var settlement_paid = false
var selected_options = []
var encounter_periods = {}
var move_axis = Vector2.ZERO
var font: Font = ThemeDB.fallback_font
var auto_sim = false

func begin(region: String, character: String, deep: bool = false, finale: bool = false, fixed_seed: int = 0):
	contract_id = region
	hero_id = character
	final_mode = finale
	contract = Data.catalog.contracts[region].duplicate(true)
	if final_mode:
		contract.merge({"name":"O Último Limiar","biome":"ruins","boss":"usurper","time":10,"reward":0,"dungeon":false},true)
	hero = Data.catalog.heroes[character]
	depth = deep and contract.get("dungeon",false)
	floor_total = 3 if depth else 1
	seed_value = fixed_seed if fixed_seed else int(Time.get_ticks_usec())
	rng.seed = seed_value
	p = {"pos":Vector2.ZERO,"hp":100.0,"maxhp":100.0+8*Save.profile.up.vital,"damage":29.0+2*Save.profile.up.steel,"speed":200.0,"range":106.0,"interval":0.8,"runePower":68.0,"defense":0.0,"heal":0.0,"crit":0.07,"magnet":113.0,"potions":2+int(Save.profile.up.herbs),"skillAmp":0.0,"abilityCut":0.0,"intervalCut":0.0,"treeDamage":0.0,"treePressure":0.0,"killHeal":0.0}
	apply_stats(hero.stats)
	weapon = Save.weapon_id()
	for slot in ["weapon","armor","charm"]:
		var item = Save.owned(slot)
		if not item.is_empty():
			var multiplier = float(Data.catalog.rarities[item.rarity].mult)*(1.0+0.13*float(item.get("forge",0)))
			apply_stats(Data.catalog.gear[item.template].stats,multiplier)
	var tree = Save.profile.legado.weapons.get(weapon,{})
	for n in tree.get("nodes",[]):
		if n=="root" or n[0]==tree.path:
			apply_stats(Save.tree_entry(weapon,n)[2])
	p.treeDamage += Save.rank(weapon)*0.02
	p.treePressure += Save.rank(weapon)*0.04
	p.interval *= clampf(1.0-p.intervalCut,0.35,1.0)
	p.hp = p.maxhp
	up = hero.starting.duplicate(true)
	for key in Data.catalog.materials:
		loot[key]=0
	Save.refresh()
	encounter_periods = Save.period_keys()
	var loadout = Save.profile.loadout
	if loadout.oil is String and loadout.oil in ["salt","fire","venom"] and Save.profile.stock[loadout.oil]>0:
		active_oil=loadout.oil
		Save.profile.stock[active_oil]-=1
		loadout.oil=null
	if loadout.potion and Save.profile.stock.potion>0:
		p.potions+=1
		Save.profile.stock.potion-=1
		loadout.potion=false
	if loadout.tonic and Save.profile.stock.tonic>0:
		p.maxhp+=15
		p.hp+=15
		p.defense+=0.12
		Save.profile.stock.tonic-=1
		loadout.tonic=false
	Save.persist()
	build_floor()

func apply_stats(stats: Dictionary, multiplier: float = 1.0):
	for key in stats:
		p[key] = float(p.get(key,0.0))+float(stats[key])*multiplier

func dungeon() -> bool:
	return contract.get("dungeon",false)

func build_floor():
	enemies.clear()
	missiles.clear()
	gems.clear()
	rings.clear()
	sites.clear()
	props.clear()
	floor_cells.clear()
	rooms.clear()
	found_rooms.clear()
	seals = 0
	boss_spawned = false
	boss_down = false
	p.pos = Vector2.ZERO
	rng.seed = seed_value + floor_num * 265443576
	if dungeon():
		var path = [Vector2i.ZERO]
		var point = Vector2i.ZERO
		for i in range(1,int(contract.get("rooms",7))):
			var options = [Vector2i.RIGHT,Vector2i.DOWN,Vector2i.LEFT,Vector2i.UP]
			for j in range(options.size()-1,0,-1):
				var k=rng.randi_range(0,j)
				var temp=options[j]
				options[j]=options[k]
				options[k]=temp
			var next = point
			for option in options:
				if not point+option in path:
					next = point+option
					break
			if next==point:
				next=Vector2i(i,0)
				while next in path:
					next.x+=1
			path.append(next)
			point=next
		for i in range(path.size()):
			var center = path[i]*Vector2i(5,5)
			for x in range(-1,2):
				for y in range(-1,2):
					floor_cells[center+Vector2i(x,y)]=true
			if i>0:
				var prev = path[i-1]*Vector2i(5,5)
				var a=prev
				while a.x!=center.x:
					a.x+=signi(center.x-a.x)
					floor_cells[a]=true
				while a.y!=center.y:
					a.y+=signi(center.y-a.y)
					floor_cells[a]=true
			var type = "entry" if i==0 else "boss" if i==path.size()-1 else "seal" if i in [1,3,5] else "fight"
			rooms.append({"pos":Vector2(center)*TILE,"id":i,"type":type,"started":i==0,"done":i==0})
		sites.append({"pos":Vector2(80,65),"type":"chest","used":false})
		found_rooms[0]=true
	else:
		for i in range(65 if not final_mode else 4):
			var pos = Vector2(rng.randf_range(-SIZE.x/2+90,SIZE.x/2-90),rng.randf_range(-SIZE.y/2+90,SIZE.y/2-90))
			if final_mode:
				pos=Vector2(-450 if i%2==0 else 450,-270 if i<2 else 270)
			if pos.length()>240:
				props.append({"pos":pos,"r":rng.randf_range(25,48),"style":rng.randi_range(0,2)})
		if not final_mode:
			for i in range(14):
				var pos = Vector2(rng.randf_range(-1650,1650),rng.randf_range(-1300,1300))
				if pos.length()<260 or not clear_at(pos,42):
					continue
				sites.append({"pos":pos,"type":["chest","herb","shrine"][i%3],"used":false})
	clock_spawn = 0.5

func clear_at(v: Vector2, radius: float = 13.0) -> bool:
	if dungeon():
		for offset in [Vector2.ZERO,Vector2(radius,0),Vector2(-radius,0),Vector2(0,radius),Vector2(0,-radius)]:
			var tile = Vector2i(floor((v+offset+Vector2.ONE*TILE*0.5)/TILE))
			if not floor_cells.has(tile):
				return false
		return true
	var limit = Vector2(620,420) if final_mode else SIZE/2.0
	if absf(v.x)>limit.x-radius or absf(v.y)>limit.y-radius:
		return false
	for prop in props:
		if prop.pos.distance_squared_to(v)<pow(prop.r+radius,2):
			return false
	return true

func slide(pos: Vector2, motion: Vector2, radius: float = 13.0) -> Vector2:
	var next = pos+motion
	if clear_at(next,radius):
		return next
	if clear_at(Vector2(next.x,pos.y),radius):
		return Vector2(next.x,pos.y)
	if clear_at(Vector2(pos.x,next.y),radius):
		return Vector2(pos.x,next.y)
	return pos

func line_of_sight(from: Vector2,to: Vector2) -> bool:
	if not dungeon():
		return true
	var steps = maxi(1,ceili(from.distance_to(to)/65.0))
	for i in range(1,steps):
		if not clear_at(from.lerp(to,float(i)/steps),0):
			return false
	return true

func spawn(id: String, pos: Vector2, room_id: int = -1) -> Dictionary:
	var d = Data.catalog.monsters[id]
	var boss = d.attack=="boss"
	var scale_hp = 1+0.12*(floor_num-1)+(0 if boss else minf(time,450.0)*0.0023)
	var e = {"id":id,"pos":pos,"hp":d.hp*scale_hp,"maxhp":d.hp*scale_hp,"r":float(d.r),"damage":d.damage*(1+0.08*(floor_num-1)),"speed":float(d.speed),"xp":int(d.xp),"boss":boss,"phase":1,"state":"walk","clock":rng.randf_range(0.5,1.4),"wind":0.0,"target":pos,"stagger":0.0,"posture":0.0,"transition":0.0,"room":room_id,"flash":0.0,"dead":false,"dir":Vector2.DOWN}
	enemies.append(e)
	return e

func pick_monster() -> String:
	var weights = []
	for row in contract.roster:
		if time>=row[1]:
			for i in range(maxi(1,roundi(row[2]*2))):
				weights.append(row[0])
	return weights[rng.randi_range(0,weights.size()-1)] if not weights.is_empty() else "husk"

func spawn_near(id: String, center: Vector2 = Vector2.INF, room: int = -1) -> Dictionary:
	if center==Vector2.INF:
		center=p.pos
	for i in range(22):
		var angle = rng.randf_range(0,TAU)
		var rad = rng.randf_range(130,200) if room>=0 else rng.randf_range(460,650)
		var pos = center+Vector2.from_angle(angle)*rad
		if clear_at(pos,float(Data.catalog.monsters[id].r)):
			return spawn(id,pos,room)
	return spawn(id,center+Vector2(50,0),room) if clear_at(center+Vector2(50,0),15) else spawn(id,center,room)

func nearest(maxrange: float) -> Dictionary:
	var near = {}
	var best = maxrange*maxrange
	for e in enemies:
		if e.dead:
			continue
		var d = p.pos.distance_squared_to(e.pos)
		if d<best and line_of_sight(p.pos,e.pos):
			near=e
			best=d
	return near

func strike(e: Dictionary, amount: float, kind: String = "steel", pressure: float = 0.0) -> float:
	if run_done or e.dead or e.transition>0 or not line_of_sight(p.pos,e.pos):
		return 0.0
	var d = Data.catalog.monsters[e.id]
	var value = amount*float(d.weak.get(kind,1.0))*(1.25 if e.stagger>0 else 1.0)
	e.flash=0.13
	e.posture+=pressure
	if e.posture>= (130 if e.boss else 45+e.r*0.9):
		e.posture=0.0
		e.stagger=1.05 if e.boss else 1.8
		e.state="walk"
	var remain = e.hp-value
	if e.boss and e.id!="elite" and e.phase<3:
		var threshold=e.maxhp*(0.7 if e.phase==1 else 0.35)
		if remain<=threshold:
			e.hp=threshold
			e.phase+=1
			e.transition=1.1
			e.state="walk"
			e.clock=1.5
			notice.emit(Data.catalog.phaseNames.get(e.id,["I","II","III"])[e.phase-1])
			for i in range(e.phase+1):
				if enemies.size()<CAP:
					spawn_near(pick_monster(),e.pos,e.room)
			return value
	e.hp=remain
	if e.hp<=0:
		kill_enemy(e)
	return value

func kill_enemy(e: Dictionary):
	if e.dead:
		return
	e.dead=true
	kills+=1
	p.hp=minf(p.maxhp,p.hp+p.get("killHeal",0))
	slain[e.id]=int(slain.get(e.id,0))+1
	var d=Data.catalog.monsters[e.id]
	gems.append({"pos":e.pos,"xp":e.xp,"mat":d.drop if e.boss or rng.randf()<0.35 else ""})
	if e.boss:
		loot[d.drop]+=2
		boss_down=true
		if depth and floor_num<floor_total:
			sites.append({"pos":e.pos,"type":"stairs","used":false})
			notice.emit("Escada liberada · G para descer")
		else:
			var template = "runeaxe" if e.id=="usurper" else ["blade","sabre","runeaxe","plate","moon","fang"][rng.randi_range(0,5)]
			gear_loot.append({"template":template,"rarity":"legendary" if final_mode and Save.profile.legado.finale==0 else "epic" if final_mode else "rare"})
			if final_mode:
				marks+=30 if Save.profile.legado.finale==0 else 12
				loot.essence+=8 if Save.profile.legado.finale==0 else 4
			finish(true)
	elif e.id=="elite":
		gear_loot.append({"template":["blade","plate","ashcharm","spear","mace","greatsword"][rng.randi_range(0,5)],"rarity":"uncommon" if rng.randf()<0.75 else "rare"})

func hit(amount: float, source: Vector2):
	if run_done:
		return
	if dash_left>0 or inv>0:
		if dash_left>0 and inv<0.25:
			reflexes+=1
			counter=1.4
			notice.emit("Esquiva perfeita!")
			inv=0.4
		return
	var frontal=direction.dot((source-p.pos).normalized())>0.05
	if guarding and frontal and stamina>0:
		stamina=maxf(0,stamina-14)
		if guard_time<0.2:
			reflexes+=1
			counter=1.4
			notice.emit("Aparo perfeito!")
			guard_time=1.0
			return
		amount*=0.42
	if shield>0:
		amount*=0.28
	p.hp-=amount*(1.0-clampf(p.defense,0,0.75))
	inv=0.28
	if p.hp<=0:
		p.hp=0
		finish(false)

func pulse(radius: float, amount: float, kind: String, pressure: float, color: Color):
	rings.append({"pos":p.pos,"r":radius,"life":0.42,"max":0.42,"color":color})
	for e in enemies.duplicate():
		if p.pos.distance_squared_to(e.pos)<pow(radius+e.r,2):
			strike(e,amount,kind,pressure)

func weapon_hit(e: Dictionary, amount: float, pressure: float):
	if e.dead:
		return
	var value=amount*(1+p.treeDamage)*(1.75 if rng.randf()<p.crit else 1.0)
	strike(e,value,"steel",pressure*(1+p.treePressure))
	if not active_oil.is_empty():
		strike(e,value*0.45,active_oil)
	if up.has("solar"):
		strike(e,value*0.65,"fire")
		if not e.dead:
			rings.append({"pos":e.pos,"r":48.0,"life":0.22,"max":0.22,"color":Color("#e89b68")})
	mastery_xp=mini(30,mastery_xp+1)

func basic():
	var e = nearest(p.range+20)
	if e.is_empty():
		return
	combo=(combo+1)%3
	var power = 1.45 if combo==0 else 1.0
	attack_anim=0.26
	var aim=(e.pos-p.pos).normalized()
	direction=aim
	for target in enemies.duplicate():
		var delta=target.pos-p.pos
		if delta.length()<p.range+target.r and (delta.normalized().dot(aim)>-0.15 or weapon=="greatsword"):
			weapon_hit(target,p.damage*power,18.0*power)
	auto_clock=maxf(0.22,p.interval)

func heavy():
	if heavy_clock>0 and counter<=0:
		return
	var target=nearest(p.range+45)
	if not target.is_empty() and not target.boss and target.stagger>0 and target.hp<target.maxhp*0.28:
		kill_enemy(target)
		notice.emit("Execução!")
		heavy_clock=2.45
		return
	var power = 1.5 if counter>0 else 1.0
	heavy_clock=maxf(0.6,2.45*pow(0.82,int(up.get("heavy",0))))
	counter=0
	attack_anim=0.48
	for e in enemies.duplicate():
		if p.pos.distance_squared_to(e.pos)<pow(p.range+50+e.r,2):
			weapon_hit(e,p.damage*(1.9+0.15*int(up.get("heavy",0)))*power,57*power)
	rings.append({"pos":p.pos,"r":p.range+50,"life":0.3,"max":0.3,"color":PALE})
	if up.has("rift"):
		pulse(p.range+80,p.runePower*0.7,"arcane",25,Color("#af9ee6"))

func rune():
	if cast_clock>0:
		return
	cast_clock=9.0
	pulse(150+17*int(up.get("rune",0)),p.runePower*(1+0.25*up.get("rune",0)),"arcane",50,Color("#b9a4ed"))
	if up.has("voidseal"):
		pulse(165,p.runePower*0.7,"salt",20,Color("#e3e0ff"))
		shield=1.2

func skill():
	if skill_clock>0:
		return
	skill_clock=hero.cd*clampf(1-p.abilityCut,0.3,1)
	attack_anim=0.58
	match hero_id:
		"edrik": pulse(160,p.damage*2.6,"steel",65,PALE)
		"maura":
			pulse(180,p.runePower*1.2,"fire",25,Color("#f09f6a"))
			pulse(180,p.runePower*0.75,"venom",10,Color("#93ba68"))
		"lys":
			var e = nearest(500)
			var angle = (e.pos-p.pos).angle() if not e.is_empty() else direction.angle()
			for k in range(-2,3):
				missiles.append({"pos":p.pos,"vel":Vector2.from_angle(angle+k*0.15)*650,"life":1.2,"enemy":false,"damage":p.damage*1.6,"kind":"steel","hits":[],"pierce":3})
		"orun":
			pulse(160,p.runePower*1.1,"salt",45,Color("#d2e2f5"))
			shield=4.5
		"naira":
			pulse(170,95+p.runePower*0.6,"salt",28,Color("#dbc9ff"))
			shield=2.0
		"varek": pulse(120,105+p.damage*0.85,"fire",65,Color("#e39c5a"))

func powers():
	if power_clock>0:
		return
	power_clock=1.55
	for id in ["ward","ember","venom","bolt","chain","stake"]:
		var n=int(up.get(id,0))
		if n==0:
			continue
		match id:
			"ward","stake":
				pulse(118+n*9+(35 if up.has("saltcrown") else 0),(12+n*7)*(1.45 if up.has("saltcrown") else 1.0),"salt",12,Color("#e1e0c6"))
			"ember","venom":
				var e=nearest(360)
				if not e.is_empty():
					var color=Color("#ed9b55") if id=="ember" else Color("#8ca762")
					rings.append({"pos":e.pos,"r":70+n*8,"life":0.45,"max":0.45,"color":color})
					for target in enemies.duplicate():
						if target.pos.distance_to(e.pos)<70+n*8:
							strike(target,24+n*12,"fire" if id=="ember" else "venom",10)
							if id=="venom" and up.has("cauldron"):
								strike(target,20+n*8,"fire",8)
			"bolt","chain":
				var e=nearest(400)
				if not e.is_empty():
					for i in range(2 if id=="bolt" and up.has("harpoon") else 1):
						missiles.append({"pos":p.pos,"vel":(e.pos-p.pos).normalized().rotated((i-0.5)*0.12 if up.has("harpoon") else 0)*480,"life":1.0,"enemy":false,"damage":(21+n*12)*(1.3 if up.has("harpoon") else 1.0),"kind":"arcane" if id=="chain" else "steel","hits":[],"pierce":3 if up.has("harpoon") else 1+int(n/2)})

func update_enemy(e: Dictionary, dt: float):
	if e.dead:
		return
	e.flash=maxf(0,e.flash-dt)
	e.transition=maxf(0,e.transition-dt)
	e.stagger=maxf(0,e.stagger-dt)
	if e.transition>0 or e.stagger>0:
		return
	var d = Data.catalog.monsters[e.id]
	e.clock-=dt
	var delta = p.pos-e.pos
	var distance = delta.length()
	var target = delta.normalized()
	e.dir = target
	var ranged = d.attack in ["orb","venom"]
	var attack_reach = 230.0 if ranged else 125.0 if e.boss else 95.0 if d.attack=="pounce" else e.r+43
	if e.state=="wind":
		e.wind-=dt
		if e.wind<=0:
			e.state="recover"
			e.clock=maxf(0.55,1.6-0.22*(e.phase-1))
			if ranged:
				missiles.append({"pos":e.pos,"vel":(e.target-e.pos).normalized()*260,"life":2.2,"enemy":true,"damage":e.damage,"kind":d.attack})
			elif e.boss:
				var radius=154.0+22*(e.phase-1)
				if p.pos.distance_to(e.target)<radius:
					hit(e.damage,e.pos)
				if e.phase>=2:
					for j in range(4+e.phase*3):
						missiles.append({"pos":e.pos,"vel":Vector2.from_angle(TAU*j/(4+e.phase*3))*220,"life":2.4,"enemy":true,"damage":e.damage*0.75,"kind":"arcane"})
			elif p.pos.distance_to(e.target)<maxf(30,e.r+22):
				hit(e.damage,e.pos)
		return
	if e.state=="recover" and e.clock>0:
		return
	e.state="walk"
	if distance<attack_reach and e.clock<=0 and line_of_sight(e.pos,p.pos):
		e.state="wind"
		e.wind=(0.95-0.12*(e.phase-1)) if e.boss else 0.5
		e.target=p.pos if ranged or d.attack=="pounce" or e.boss else e.pos+target*(e.r+14)
		return
	if distance>e.r+22:
		var motion=target*e.speed*(1+0.08*(e.phase-1))*dt
		if dungeon() and not line_of_sight(e.pos,p.pos):
			# Native grid path limited to the nearby corridor; no wall passthrough.
			var tile=Vector2i(floor((e.pos+Vector2.ONE*TILE*0.5)/TILE))
			var options=[Vector2i.RIGHT,Vector2i.LEFT,Vector2i.UP,Vector2i.DOWN]
			var best=INF
			for o in options:
				if floor_cells.has(tile+o):
					var spot=Vector2(tile+o)*TILE
					var score=spot.distance_squared_to(p.pos)
					if score<best:
						best=score
						motion=(spot-e.pos).normalized()*e.speed*dt
		e.pos=slide(e.pos,motion,e.r*0.5)

func update_dungeon():
	for room in rooms:
		if p.pos.distance_to(room.pos)>240:
			continue
		if not found_rooms.has(room.id):
			found_rooms[room.id]=true
			explored+=1
		if room.type=="entry" or room.done:
			continue
		if not room.started:
			if room.type=="boss" and seals<3:
				continue
			room.started=true
			if room.type=="boss":
				boss_spawned=true
				var id= "elite" if floor_num<floor_total else contract.boss
				var e=spawn_near(id,room.pos,room.id)
				# Early descent guardian uses the same phase logic as elite but gates a stair.
				if floor_num<floor_total:
					e.boss=true
					e.maxhp *= 1.45
					e.hp=e.maxhp
				notice.emit("Guardião do andar despertou")
			else:
				for i in range(7 if room.type=="seal" else 5):
					spawn_near("elite" if i==6 else pick_monster(),room.pos,room.id)
				notice.emit("Câmara selada" if room.type=="seal" else "Câmara de combate")
		if room.type!="boss":
			var alive=false
			for e in enemies:
				if not e.dead and e.room==room.id:
					alive=true
					break
			if not alive:
				room.done=true
				marks+=3
				if room.type=="seal":
					seals+=1
					p.hp=minf(p.maxhp,p.hp+22)
					p.potions+=1
					notice.emit("Selo rompido · %d/3"%seals)

func interact():
	var closest={}
	var best=72.0*72.0
	for site in sites:
		if not site.used and site.pos.distance_squared_to(p.pos)<best:
			best=site.pos.distance_squared_to(p.pos)
			closest=site
	if closest.is_empty():
		return
	closest.used=true
	opened+=1
	explored+=1
	match closest.type:
		"stairs":
			floor_num+=1
			p.hp=minf(p.maxhp,p.hp+p.maxhp*0.25)
			p.potions+=1
			build_floor()
			notice.emit("Andar %d/%d"%[floor_num,floor_total])
		"chest":
			marks+=4
			gear_loot.append({"template":["blade","plate","sabre","cloak","moon"][rng.randi_range(0,4)],"rarity":"uncommon"})
			notice.emit("Baú aberto · equipamento e marcas")
		"herb":
			loot.herb+=3
			loot.resin+=1
			notice.emit("Ingredientes recolhidos")
		"shrine":
			p.hp=minf(p.maxhp,p.hp+30)
			p.potions+=1
			notice.emit("Santuário restaurou tua vitalidade")

func offer():
	if pending or run_done:
		return
	pending=true
	var candidates=[]
	for item in Data.catalog.upgrades:
		if item.id in ["chain","stake","vow","stormcrown","thornfort","revenge","silverstorm","sanctuary","voidseal"]:
			continue # explicit, still-unported oath/endgame behavior
		if item.get("max")!=null and up.get(item.id,0)>=int(item.max):
			continue
		if item.has("req"):
			var ready=true
			for req in item.req:
				if up.get(req,0)<item.req[req]:
					ready=false
			if ready:
				candidates.push_front(item)
		else:
			candidates.append(item)
	var regular=candidates.filter(func(a): return not a.has("req"))
	regular.shuffle()
	selected_options=candidates.filter(func(a): return a.has("req")).slice(0,1)
	selected_options.append_array(regular.slice(0,3-selected_options.size()))
	if selected_options.is_empty():
		pending=false
		return
	upgrade_offered.emit(selected_options)

func select_upgrade(id: String):
	if not pending or not selected_options.any(func(x): return x.id==id):
		return
	up[id]=int(up.get(id,0))+1
	match id:
		"blade": p.damage*=1.24
		"tempo": p.interval*=0.87
		"reach": p.range+=18
		"vigor":
			p.maxhp+=20
			p.hp=minf(p.maxhp,p.hp+30)
		"swift": p.speed*=1.1
		"magnet": p.magnet+=47
		"crit": p.crit+=0.07
		"regen": p.heal+=0.7
		"potion":
			p.potions+=1
			p.hp=minf(p.maxhp,p.hp+15)
		"ascension":
			p.damage*=1.07
			p.maxhp+=10
			p.hp+=10
	pending=false

func add_xp(value: float):
	xp+=value
	if xp>=xp_need and not pending:
		xp-=xp_need
		level+=1
		xp_need=ceilf(18*pow(1.21,level-1)+level*2)
		offer()

func _process(dt):
	if auto_sim or not active or paused or pending or run_done:
		queue_redraw()
		return
	var move = Input.get_vector("move_left","move_right","move_up","move_down")
	var actions={"heavy":Input.is_action_just_pressed("heavy"),"rune":Input.is_action_just_pressed("rune"),"skill":Input.is_action_just_pressed("skill"),"dash":Input.is_action_just_pressed("dash"),"guard":Input.is_action_pressed("guard"),"heal":Input.is_action_just_pressed("heal"),"interact":Input.is_action_just_pressed("interact")}
	step(minf(dt,0.04),move,actions)
	queue_redraw()

func step(dt: float, move: Vector2, actions: Dictionary = {}):
	if run_done or paused or pending:
		return
	time+=dt
	for key in ["heavy_clock","cast_clock","skill_clock","dash_clock","dash_left","inv","counter","shield","auto_clock","power_clock","attack_anim"]:
		set(key,maxf(0,float(get(key))-dt))
	var wants_guard=bool(actions.get("guard",false)) and stamina>1 and dash_left==0
	if wants_guard and not guarding:
		guard_time=0.0
	guarding=wants_guard
	guard_time+=dt
	stamina=clampf(stamina+dt*(-12 if guarding else 28),0,100)
	move_axis=move
	if move.length()>0.08:
		move=move.normalized()
		if dash_left<=0:
			direction=move
		walk+=dt*10
	if actions.get("dash",false) and dash_clock<=0:
		dash_left=0.35
		dash_clock=2.8
		inv=0.2
		guarding=false
	if dash_left>0:
		move=direction
	p.pos=slide(p.pos,move*p.speed*dt*(3.3 if dash_left>0 else 0.48 if guarding else 1.0))
	if actions.get("heal",false) and p.potions>0 and p.hp<p.maxhp:
		p.potions-=1
		p.hp=minf(p.maxhp,p.hp+45)
	if actions.get("interact",false):
		interact()
	if actions.get("rune",false):
		rune()
	if actions.get("skill",false):
		skill()
	if actions.get("heavy",false):
		heavy()
	if run_done:
		return
	if auto_clock<=0 and not guarding:
		basic()
	powers()
	p.hp=minf(p.maxhp,p.hp+p.heal*dt)
	if dungeon():
		update_dungeon()
	elif final_mode:
		if not final_wave:
			final_wave=true
			for i in range(7):
				spawn("shade" if i%2 else "husk",Vector2.from_angle(i*TAU/7)*270)
		if not boss_spawned and time>=10:
			boss_spawned=true
			spawn("usurper",Vector2(0,-240))
		if time>=180:
			finish(false)
	else:
		clock_spawn-=dt
		if clock_spawn<=0:
			clock_spawn=maxf(0.15,1.11-time*0.004)
			if enemies.size()<CAP:
				spawn_near(pick_monster())
				if time>110 and enemies.size()<CAP:
					spawn_near(pick_monster())
		if not elite_spawned and time>=55:
			elite_spawned=true
			spawn_near(contract.elite)
		if not boss_spawned and time>=contract.time:
			boss_spawned=true
			spawn_near(contract.boss)
			notice.emit("O guardião surgiu!")
	if run_done:
		return
	# Use stable array snapshots: phase reinforcements can append during damage.
	for e in enemies.duplicate():
		update_enemy(e,dt)
		if run_done:
			return
	# Spatial lookup only when missiles exist; no all-against-all body scan.
	frame_grid.clear()
	if not missiles.is_empty():
		for e in enemies:
			if not e.dead:
				var cell=Vector2i(floor(e.pos/128.0))
				if not frame_grid.has(cell):
					frame_grid[cell]=[]
				frame_grid[cell].append(e)
	for shot in missiles:
		shot.life-=dt
		shot.pos+=shot.vel*dt
		if not clear_at(shot.pos,2):
			shot.life=0
		elif shot.enemy and shot.pos.distance_squared_to(p.pos)<18*18:
			hit(shot.damage,shot.pos-shot.vel)
			shot.life=0
		elif not shot.enemy:
			var cell=Vector2i(floor(shot.pos/128.0))
			for i in range(-1,2):
				for j in range(-1,2):
					for e in frame_grid.get(cell+Vector2i(i,j),[]):
						if shot.life>0 and not e.dead and not e in shot.hits and shot.pos.distance_squared_to(e.pos)<pow(e.r+5,2):
							shot.hits.append(e)
							strike(e,shot.damage,shot.kind,8)
							shot.pierce-=1
							if shot.pierce<=0:
								shot.life=0
		if run_done:
			return
	missiles=missiles.filter(func(s): return s.life>0)
	enemies=enemies.filter(func(e): return not e.dead and (dungeon() or e.boss or e.pos.distance_squared_to(p.pos)<1800.0*1800.0))
	for g in gems:
		var d=p.pos.distance_to(g.pos)
		if d<p.magnet:
			g.pos=g.pos.move_toward(p.pos,450*dt)
		if d<22:
			if not g.mat.is_empty():
				loot[g.mat]+=1
			add_xp(g.xp)
			g.xp=0
	gems=gems.filter(func(g): return g.xp>0)
	for ring in rings:
		ring.life-=dt
	rings=rings.filter(func(r): return r.life>0)
	if rings.size()>250:
		rings=rings.slice(-250)
	if gems.size()>500:
		gems=gems.slice(-500)
	if xp>=xp_need and not pending:
		add_xp(0)

func objective() -> String:
	if final_mode:
		return "Último Limiar · %s · %03ds"%["Derrota o Usurpador" if boss_spawned else "Prepara-te",maxi(0,180-int(time))]
	if dungeon():
		return "Andar %d/%d · %s"%[floor_num,floor_total,"G · desce pela escada" if boss_down else "Derrota o guardião" if boss_spawned else "Selos %d/3"%seals]
	return "Derrota o guardião" if boss_spawned else "Resiste até o guardião · %ds"%maxi(0,int(contract.time-time))

func finish(win: bool):
	if run_done:
		return
	run_done=true
	active=false
	var reward=marks+int(kills/7)+int(time/45)+(int(contract.reward) if win else 0)
	var pr=Save.profile
	pr.kills+=kills
	pr.runs+=1
	pr.best=maxi(int(pr.best),int(time))
	pr.marks+=reward
	pr.exploration.opened+=opened
	pr.exploration.discovered+=explored
	pr.legado.reflexes+=reflexes
	if not final_mode:
		var c=pr.contracts.get(contract_id,{"wins":0,"best":0,"runs":0})
		c.runs+=1
		c.best=maxi(int(c.best),int(time))
		if win:
			c.wins+=1
			pr.wins+=1
			if depth:
				pr.legado.descents[contract_id]+=1
		pr.contracts[contract_id]=c
	elif win:
		pr.legado.finale+=1
		pr.legado.finaleBest=int(time) if pr.legado.finaleBest==0 else mini(int(pr.legado.finaleBest),int(time))
	for key in loot:
		pr.bag[key]+=loot[key]
	for key in slain:
		pr.bestiary[key]=int(pr.bestiary.get(key,0))+slain[key]
	var wm=pr.weaponMastery[hero_id]
	wm[weapon]=mini(125,int(wm.get(weapon,0))+mastery_xp+(8 if win else 0))
	for item in gear_loot:
		if pr.gear.size()<120:
			pr.gearSeq+=1
			item.id="g%d"%int(pr.gearSeq)
			item.forge=0
			pr.gear.append(item)
		else:
			pr.marks+=3
			reward+=3
	if not final_mode:
		for period in ["daily","weekly"]:
			var rec=pr.legado[period]
			if rec.key==encounter_periods[period] and not rec.claimed:
				var g=Save.goal(period)
				var n={"kills":kills,"sites":opened,"reflexes":reflexes,"wins":int(win)}
				rec.progress=mini(int(g.goal),int(rec.progress)+int(n.get(g.metric,0)))
	Save.refresh()
	Save.persist()
	completed.emit({"win":win,"time":time,"kills":kills,"level":level,"marks":reward,"loot":loot.duplicate(),"gear":gear_loot.duplicate(),"reflexes":reflexes,"floor":floor_num,"contract":contract.name})

func sprite_at(tex: Texture2D,pos: Vector2,height: float,tint: Color=Color.WHITE,flip: bool=false):
	if tex==null:
		return
	var width = height*float(tex.get_width())/maxf(1,tex.get_height())
	var rect=Rect2(pos+Vector2(-width/2,-height+12),Vector2(width,height))
	if flip:
		rect.position.x+=width
		rect.size.x=-width
	draw_texture_rect(tex,rect,false,tint)

func _draw():
	if p.is_empty() or not Data.loaded_art:
		return
	var viewport=get_viewport_rect().size
	var camera=p.pos
	var half=viewport*0.5
	var view=Rect2(camera-half-Vector2.ONE*180,viewport+Vector2.ONE*360)
	draw_set_transform(half-camera)
	draw_rect(Rect2(camera-half-Vector2.ONE*10,viewport+Vector2.ONE*20),Color("#141b1b"))
	var terrain_tex=Data.terrain[contract.biome]
	var first=Vector2i(floor(view.position/TILE))-Vector2i.ONE
	var last=Vector2i(ceil(view.end/TILE))+Vector2i.ONE
	for x in range(first.x,last.x+1):
		for y in range(first.y,last.y+1):
			var cell=Vector2i(x,y)
			if dungeon() and not floor_cells.has(cell):
				continue
			var center=Vector2(cell)*TILE
			if not dungeon() and not Rect2(-SIZE/2,SIZE).has_point(center):
				continue
			var tone=0.72+0.08*posmod(x*13+y*7,4)
			draw_texture_rect(terrain_tex,Rect2(center-Vector2.ONE*TILE*0.5,Vector2.ONE*TILE),false,Color(tone,tone,tone))
	if dungeon():
		for room in rooms:
			if view.has_point(room.pos):
				draw_arc(room.pos,94 if room.type=="boss" else 70,0,TAU,36,Color("#bca17277") if not room.done else Color("#8ccf8b88"),2)
				if room.type=="seal":
					draw_string(font,room.pos+Vector2(-33,-95),"SELO",HORIZONTAL_ALIGNMENT_LEFT,-1,13,PALE)
	for prop in props:
		if not view.has_point(prop.pos):
			continue
		var pos=prop.pos
		draw_circle(pos,prop.r,Color("#171b1c"))
		draw_circle(pos+Vector2(5,3),prop.r*0.68,Color("#2c3836"))
		if contract.biome in ["forest","mire","frost"]:
			draw_rect(Rect2(pos-Vector2(7,48),Vector2(14,55)),Color("#554431"))
			draw_colored_polygon(PackedVector2Array([pos+Vector2(-prop.r,4),pos+Vector2(0,-95),pos+Vector2(prop.r,4)]),Color("#344b3e"))
		else:
			draw_rect(Rect2(pos-Vector2(prop.r,52),Vector2(prop.r*1.5,58)),Color("#4b5050"))
	for s in sites:
		if s.used or not view.has_point(s.pos):
			continue
		draw_circle(s.pos,20,Color("#2b2721"))
		draw_arc(s.pos,22,0,TAU,22,PALE,2)
		var glyph={"chest":"▣","herb":"+","shrine":"◇","stairs":"↓"}[s.type]
		draw_string(font,s.pos+Vector2(-8,7),glyph,HORIZONTAL_ALIGNMENT_LEFT,-1,24,PALE)
		if s.pos.distance_to(p.pos)<75:
			draw_string(font,s.pos+Vector2(-25,-28),"G · usar",HORIZONTAL_ALIGNMENT_LEFT,-1,14,PALE)
	for g in gems:
		if view.has_point(g.pos):
			draw_circle(g.pos,4,Color("#99d6ba"))
	for ring in rings:
		var c=ring.color
		c.a=ring.life/ring.max*0.8
		draw_arc(ring.pos,ring.r*(1.0-0.1*ring.life/ring.max),0,TAU,48,c,3)
	for e in enemies:
		if not view.has_point(e.pos) or e.dead:
			continue
		if e.state=="wind":
			var radius=154+22*(e.phase-1) if e.boss else e.r+22
			draw_circle(e.target,radius,Color(0.8,0.18,0.14,0.18))
			draw_arc(e.target,radius,0,TAU,32,Color("#ee9972"),2)
		draw_set_transform(half-camera,0,Vector2.ONE)
		draw_circle(e.pos+Vector2(3,5),e.r*0.85,Color("#0b110db0"))
		var tint=Color(1.0,0.75,0.58) if e.flash>0 else Color.WHITE
		var bob=sin(time*8+e.pos.x*0.01)*2.2 if e.state=="walk" else 0.0
		sprite_at(Data.enemy_texture(e.id,e.phase),e.pos+Vector2(0,bob),e.r*(2.65 if e.boss else 2.45),tint,e.dir.x<0)
		if e.hp<e.maxhp or e.boss:
			draw_rect(Rect2(e.pos+Vector2(-e.r,-e.r*2.25),Vector2(e.r*2,4)),Color("#191a19"))
			draw_rect(Rect2(e.pos+Vector2(-e.r,-e.r*2.25),Vector2(e.r*2*clampf(e.hp/e.maxhp,0,1),4)),Color("#b85d4f"))
	for shot in missiles:
		if view.has_point(shot.pos):
			draw_circle(shot.pos,6 if shot.enemy else 4,Color("#c29bdd") if shot.enemy else PALE)
	draw_circle(p.pos+Vector2(3,7),22,Color("#0c100cb8"))
	var facing=2 if absf(direction.x)>absf(direction.y) else 1 if direction.y<0 else 0
	var bob=sin(walk)*2.4 if move_axis.length()>0.1 else 0.0
	sprite_at(Data.hero_texture(hero_id,facing),p.pos+Vector2(0,bob),75.0,Color(1,1,1,0.55) if inv>0 else Color.WHITE,direction.x<0 and facing==2)
	if guarding or shield>0:
		draw_arc(p.pos,35,0,TAU,32,Color("#d7e2fa"),3)
	if attack_anim>0:
		draw_arc(p.pos,p.range*0.7,direction.angle()-1.1,direction.angle()+1.1,23,Color(1.0,0.85,0.55,attack_anim*2),5)
	draw_set_transform(Vector2.ZERO)
