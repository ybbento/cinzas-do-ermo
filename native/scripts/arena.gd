extends Node2D
const PROP_ART = {"forest":["pine","rock","deadTree"],"ruins":["column","ruin","rock"],"mire":["willow","stump","shrub"],"frost":["snowpine","ice","rock"],"ash":["obsidian","charred","rock"],"crypt":["column","ruin","sarcophagus"],"forge":["obsidian","column","crates"],"trail":["column","ruin","rock"]}
## Native world simulation and batched 2D rendering: no DOM, canvas or JavaScript.
signal upgrade_offered(options: Array)
signal completed(summary: Dictionary)
signal notice(text: String)
signal story_offered(id: String)
const SIZE = Vector2(4200,3300)
const TILE = 160.0

func _init():
	texture_filter=CanvasItem.TEXTURE_FILTER_NEAREST
const CAP = 160
const PALE = Color("#dfc48c")
var rng = RandomNumberGenerator.new()
var active = true
# Render-only switch for framebuffer regression; enabled in normal play.
var contact_shadows_enabled = true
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
var edrik_resolve = 0
var edrik_echo = 0.0
var edrik_visual_reach=0.0
var edrik_ward_charge = false
var edrik_combo_time = 0.0
var edrik_pose = ""
var auto_defense_clock = 0.0
var auto_action_clock = 0.0
var automated_combat = false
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
var outcome_win=false
var selected_options = []
var encounter_periods = {}
var move_axis = Vector2.ZERO
var font: Font = ThemeDB.fallback_font
var auto_sim = false
var nav_dist = {}
var nav_origin = Vector2i(99999,99999)
var prop_grid = {}
var next_entity_id=0
var spec_id=""
var legendary: Array=[]
var sets_active: Array=[]
var attacks_landed=0
var crit_heal_cd=0.0
var saved_from_death=false
var ingredient_count=0
var familiar=""
var familiar_cd=0.0
var tier=0
var mode_kind="contract"
var curse_bonus=1.0
var enemy_hp=1.0
var enemy_damage=1.0
var enemy_speed=1.0
var enemy_xp=1.0
var spawn_rate=1.0
var potion_mult=1.0
var incoming_mult=1.0
var relic=""
var waves=0
var next_boss=90.0
var relics_earned=[]
var active_event={}
var events_won={}
var world_slain={}
var lunar_slain={}
var night_active=false
var night_phase=0
var ritual=""
var variant_kills={}
var hazards=[]
var sanctuary_cd=0.0
var damage_dealt=0.0
var health_lost=0.0
var sim_steps=0
var war_stage=0
var war_charge=0.0
var war_integrity=100.0
var war_max_integrity=100.0
var war_clock=0.0
var war_wave=0
var war_units=[]
var war_owner="watch"
var war_done=false
var war_points=[Vector2(-260,0),Vector2(260,0)]
var war_boss=""
var cart=Vector2(-410,0)
var escort={}
var cart_moving=false
var trial_mods=[]
var oath={}
var breaks=0
var counters=0
var last_reaction=0
var last_counter=0
var chain_cd=0.0
var stake_cd=0.0
var vow_cd=0.0
var stakes=[]
var bolts=[]
var story_site={}
var secrets_won=0
var secret_active=""
var frontier_count=0
var migration_won=false
var frontier_pressure=0
var frontier_event={}
var run_notes=[]
var dash_trail=[]
var trail_clock=0.0
var attack_style="light"
var hit_numbers=[]
const CombatVisuals=preload("res://scripts/combat_visuals.gd")
var fx=CombatVisuals.new()



func begin(region: String, character: String, deep: bool = false, finale: bool = false, fixed_seed: int = 0, kind: String = "contract"):
	contract_id = region
	hero_id = character
	final_mode = finale
	mode_kind="finale" if finale else kind
	if mode_kind in ["siege","defense","escort","endless"] and Data.catalog.contracts[region].get("dungeon",false):
		mode_kind="contract"
	if mode_kind=="escort" and Save.escort_plan(region).is_empty():mode_kind="contract"
	if mode_kind=="depths" and (not region in ["crypt","forge"] or Save.profile.endgame.unlocked<1):mode_kind="contract"
	if mode_kind=="ancestral" and (not Data.catalog.ancestors.has(Save.profile.endgame.ancestor) or Data.catalog.ancestors[Save.profile.endgame.ancestor].contract!=region or Save.profile.endgame.unlocked<Data.catalog.ancestors[Save.profile.endgame.ancestor].tier):
		mode_kind="contract"
	contract = Data.catalog.contracts[region].duplicate(true)
	if mode_kind=="siege":
		var territory=Save.profile.war.regions[region]
		war_boss=Data.catalog.warTerritories[region].boss if territory.corruption>=60 else "gatecaptain"
		war_owner=Save.profile.settlement.faction if Save.profile.settlement.faction!=null else "watch"
		contract.merge({"name":"Cerco · "+Data.catalog.warTerritories[region].post,"boss":war_boss,"time":220,"reward":0,"dungeon":false},true)
	if mode_kind=="escort":
		escort=Save.escort_plan(region)
		Save.profile.war.enabled=true
		war_max_integrity=110+22*escort.post
		war_integrity=war_max_integrity
		contract.merge({"name":"Escolta · "+Data.catalog.tradeRoutes[region].name,"time":180,"reward":0,"dungeon":false},true)
	if mode_kind=="defense":
		contract.merge({"name":"Defesa de Pedra do Freixo","time":150,"reward":0,"dungeon":false},true)
	if mode_kind=="ancestral":
		var ancestor=Save.profile.endgame.ancestor
		contract.merge({"name":Data.catalog.ancestors[ancestor].title,"boss":ancestor,"time":165,"reward":Data.catalog.ancestors[ancestor].marks},true)
	if final_mode:
		contract.merge({"name":"O Último Limiar","biome":"ruins","boss":"usurper","time":10,"reward":0,"dungeon":false},true)
	hero = Data.catalog.heroes[character]
	depth = deep and mode_kind=="contract" and contract.get("dungeon",false)
	floor_total = 3 if depth else 1
	seed_value = fixed_seed if fixed_seed else int(Time.get_ticks_usec())
	rng.seed = seed_value
	p = {"pos":Vector2.ZERO,"hp":100.0,"maxhp":100.0+8*Save.profile.up.vital,"damage":29.0+2*Save.profile.up.steel,"speed":200.0,"range":106.0,"interval":0.8,"runePower":68.0,"defense":0.0,"heal":0.0,"crit":0.07,"magnet":113.0,"potions":2+int(Save.profile.up.herbs),"skillAmp":0.0,"abilityCut":0.0,"intervalCut":0.0,"treeDamage":0.0,"treePressure":0.0,"killHeal":0.0,"elementAmp":0.0,"heavyPower":0.0,"shieldExtra":0.0,"boltPierce":0.0}
	apply_stats(hero.stats)
	var pr=Save.profile
	for branch in Data.catalog.talents[hero_id]:
		for talent in branch:
			if talent.id in pr.mastery[hero_id].nodes:apply_stats(talent.stats)
	for spec in Data.catalog.specializations[hero_id]:
		if spec.id==pr.specialization.get(hero_id) and pr.mastery[hero_id].earned>=3:
			spec_id=spec.id
			apply_stats(spec.stats)
	for id in Data.catalog.buildings:
		apply_stats(Data.catalog.buildings[id].stats,float(pr.settlement.buildings[id]))
	if pr.settlement.buildings.infirmary>0:p.potions+=2 if pr.settlement.buildings.infirmary>=3 else 1
	if pr.settlement.faction!=null and Data.catalog.factions.has(pr.settlement.faction):
		apply_stats(Data.catalog.factions[pr.settlement.faction].stats,Save.faction_rank(pr.settlement.faction))
	if pr.settlement.ending!=null and Data.catalog.endings.has(pr.settlement.ending):apply_stats(Data.catalog.endings[pr.settlement.ending].stats)
	p.runePower+=pr.settlement.rank*2
	if pr.depths.familiar is String and Data.catalog.familiars.has(pr.depths.familiar) and pr.wins>=Data.catalog.familiars[pr.depths.familiar].wins:
		familiar=pr.depths.familiar
	for id in pr.legacy.choices:
		if Data.catalog.stories.has(id):
			for c in Data.catalog.stories[id].choices:
				if c.id==pr.legacy.choices[id]:apply_stats(c.stats)
	if mode_kind=="contract" and not depth and not dungeon() and pr.frontier.regions.has(region):
		frontier_pressure=int(pr.frontier.regions[region].pressure)
	if mode_kind=="contract" and not depth and not dungeon() and pr.oaths.active is String:
		var offer=Save.oath_offer(pr.oaths.active)
		if offer.get("region")==region:oath=offer
	var eg=pr.endgame
	tier=0 if final_mode or mode_kind in ["siege","defense","escort"] else clampi(int(eg.tier),0,int(eg.unlocked))
	if mode_kind=="ancestral":tier=maxi(tier,int(Data.catalog.ancestors[eg.ancestor].tier))
	var diff=Data.catalog.difficulties[tier]
	enemy_hp=diff.hp
	enemy_damage=diff.damage
	enemy_speed=diff.speed
	enemy_xp=diff.xp
	spawn_rate=diff.rate
	curse_bonus=diff.reward+pr.settlement.rank*0.03
	if mode_kind=="depths":
		trial_mods=Save.depth_modifiers(region,int(pr.runs))
		curse_bonus+=0.5
		for mod in trial_mods:
			var m=Data.catalog.depthMods[mod]
			enemy_hp*=m.get("hp",1)
			enemy_speed*=m.get("speed",1)
			enemy_damage*=m.get("damage",1)
			potion_mult*=m.get("potion",1)
	if not final_mode and mode_kind not in ["siege","defense","escort"]:
		for id in eg.curses:
			var curse=Data.catalog.curses[id]
			curse_bonus+=curse.reward
			enemy_damage*=curse.get("damage",1)
			enemy_speed*=curse.get("speed",1)
			potion_mult*=curse.get("potion",1)
		if eg.relic is String and eg.relic in eg.owned and Data.catalog.mythics.has(eg.relic):
			relic=eg.relic
			apply_stats(Data.catalog.mythics[relic].stats)
	weapon = Save.weapon_id()
	var pieces=[]
	for slot in ["weapon","armor","charm"]:
		var item = Save.owned(slot)
		if not item.is_empty():
			var multiplier = float(Data.catalog.rarities[item.rarity].mult)*(1.0+0.13*float(item.get("forge",0)))
			apply_stats(Data.catalog.gear[item.template].stats,multiplier)
			pieces.append(item.template)
			if item.rarity=="legendary":legendary.append(item.template)
			for affix in item.get("affixes",[]):
				if Data.catalog.affixes.has(affix):apply_stats(Data.catalog.affixes[affix].stats)
			if item.get("enchant") is Dictionary and Data.catalog.enchants.has(item.enchant.id):apply_stats(Data.catalog.enchants[item.enchant.id].stats,item.enchant.level)
	for id in Data.catalog.sets:
		var d=Data.catalog.sets[id]
		var n=0
		for piece in d.pieces:n+=int(piece in pieces)
		if n>=2:apply_stats(d.two)
		if n==3:
			apply_stats(d.three)
			sets_active.append(id)
	if not final_mode and mode_kind not in ["siege","defense","escort"] and "frailty" in eg.curses:p.maxhp=maxf(40,p.maxhp*0.75)
	var tree = Save.profile.legado.weapons.get(weapon,{})
	for n in tree.get("nodes",[]):
		if n=="root" or n[0]==tree.path:
			apply_stats(Save.tree_entry(weapon,n)[2])
	p.treeDamage += Save.rank(weapon)*0.02
	p.treePressure += Save.rank(weapon)*0.04
	p.interval *= clampf(1.0-p.intervalCut,0.35,1.0)
	if pr.war.enabled and mode_kind in ["contract","siege"] and pr.war.regions.has(region):
		var q=pr.war.regions[region]
		if q.claimed:
			p.maxhp+=6*q.post
			p.runePower+=4*q.post
			p.potions+=int(q.post==2)
		if pr.war.supplyBroken:p.potions=maxi(1,int(p.potions)-1)
	if mode_kind=="defense":
		war_max_integrity=100+15*pr.settlement.buildings.walls
		war_integrity=war_max_integrity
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
	night_active=pr.night.enabled and not dungeon() and mode_kind=="contract"
	if night_active:
		night_phase=int(pr.night.turn)%4
		var seal=pr.night.seal
		if seal is String and seal in ["martyr","fang","veil"] and pr.night.seals[seal].unlocked:
			var level=1+int(pr.night.seals[seal].xp>=3)+int(pr.night.seals[seal].xp>=7)
			match seal:
				"martyr":
					p.damage*=1.03+0.07*level
					p.maxhp*=0.9
				"fang":
					p.speed+=8*level
					incoming_mult*=1.10
				"veil":
					p.runePower+=12*level
					p.potions=maxi(1,int(p.potions)-1)
			p.hp=p.maxhp
		if pr.night.ritual is String and Data.catalog.nightRites.has(pr.night.ritual):
			var rite=Data.catalog.nightRites[pr.night.ritual]
			var ready=true
			for mat in rite.cost:ready=ready and pr.bag[mat]>=rite.cost[mat]
			if ready:
				ritual=pr.night.ritual
				for mat in rite.cost:pr.bag[mat]-=rite.cost[mat]
				match ritual:
					"blood":
						p.damage*=1.24
						p.maxhp*=0.82
					"void":
						p.runePower+=28
						incoming_mult*=1.20
					"ash":
						p.elementAmp+=0.18
						p.potions=maxi(1,int(p.potions)-1)
				p.hp=p.maxhp
				pr.night.ritual=null
	p.crit=clampf(p.crit,0,0.75)
	Save.persist()
	build_floor()

func apply_stats(stats: Dictionary, multiplier: float = 1.0):
	for key in stats:
		p[key] = float(p.get(key,0.0))+float(stats[key])*multiplier

func dungeon() -> bool:
	return contract.get("dungeon",false)

func build_floor():
	edrik_echo=0.0
	edrik_ward_charge=false
	active_event={}
	frontier_event={}
	secret_active=""
	story_site={}
	stakes.clear()
	bolts.clear()
	dash_trail.clear()
	fx.reset()
	enemies.clear()
	missiles.clear()
	gems.clear()
	rings.clear()
	sites.clear()
	props.clear()
	floor_cells.clear()
	nav_dist.clear()
	nav_origin=Vector2i(99999,99999)
	prop_grid.clear()
	hazards.clear()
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
		for i in range(65 if not (final_mode or mode_kind in ["siege","defense","escort"]) else 4):
			var pos = Vector2(rng.randf_range(-SIZE.x/2+90,SIZE.x/2-90),rng.randf_range(-SIZE.y/2+90,SIZE.y/2-90))
			if final_mode or mode_kind in ["siege","defense","escort"]:
				pos=Vector2(-450 if i%2==0 else 450,-270 if i<2 else 270)
			if pos.length()>240:
				props.append({"pos":pos,"r":rng.randf_range(25,48),"style":rng.randi_range(0,2)})
		for prop in props:
			var cell=Vector2i((prop.pos/160.0).floor())
			if not prop_grid.has(cell):prop_grid[cell]=[]
			prop_grid[cell].append(prop)
		if not final_mode and mode_kind not in ["siege","defense","escort"]:
			for i in range(14):
				var pos = Vector2(rng.randf_range(-1650,1650),rng.randf_range(-1300,1300))
				if pos.length()<260 or not clear_at(pos,42):
					continue
				sites.append({"pos":pos,"type":["chest","herb","shrine","cursed"][i%4],"used":false})
			if mode_kind=="contract":
				add_special_site("event",Vector2(300,0))
				add_special_site("world_boss",Vector2(-400,0))
				if night_active and night_phase==3:add_special_site("lunar",Vector2(0,-500))
	if mode_kind=="escort":
		p.pos=cart+Vector2(25,40)
	if mode_kind=="contract" and not depth:
		install_story()
		if not dungeon() and Save.profile.frontier.regions.has(contract_id):
			add_special_site("cache",Vector2(0,380))
			add_special_site("ruin",Vector2(0,-350))
			if frontier_pressure>=60:add_special_site("migration",Vector2(550,200))
	clock_spawn = 0.5

func clear_at(v: Vector2, radius: float = 13.0) -> bool:
	if dungeon():
		for offset in [Vector2.ZERO,Vector2(radius,0),Vector2(-radius,0),Vector2(0,radius),Vector2(0,-radius)]:
			var tile = Vector2i(floor((v+offset+Vector2.ONE*TILE*0.5)/TILE))
			if not floor_cells.has(tile):
				return false
		return true
	var limit = Vector2(620,420) if final_mode or mode_kind in ["siege","defense","escort"] else SIZE/2.0
	if absf(v.x)>limit.x-radius or absf(v.y)>limit.y-radius:
		return false
	var cell=Vector2i((v/160.0).floor())
	for x in range(-1,2):
		for y in range(-1,2):
			for prop in prop_grid.get(cell+Vector2i(x,y),[]):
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

func walkable_line(from:Vector2,to:Vector2,radius:float=13.0) -> bool:
	var steps=maxi(1,ceili(from.distance_to(to)/24.0))
	for i in range(1,steps+1):
		if not clear_at(from.lerp(to,float(i)/steps),radius):return false
	return true

func add_special_site(kind: String, near: Vector2):
	for i in range(36):
		var pos=near+Vector2.from_angle(i*2.4)*float(i)*9
		if clear_at(pos,40) and pos.length()>200 and not sites.any(func(x):return x.pos.distance_to(pos)<95):
			sites.append({"pos":pos,"type":kind,"used":false})
			return

func tile_at(pos: Vector2) -> Vector2i:
	return Vector2i(((pos+Vector2.ONE*TILE*0.5)/TILE).floor())

func update_navigation():
	if not dungeon():return
	var origin=tile_at(p.pos)
	if origin==nav_origin:return
	nav_origin=origin
	nav_dist={origin:0}
	var queue=[origin]
	var i=0
	while i<queue.size():
		var current=queue[i]
		i+=1
		for offset in [Vector2i.RIGHT,Vector2i.LEFT,Vector2i.UP,Vector2i.DOWN]:
			var next=current+offset
			if floor_cells.has(next) and not nav_dist.has(next):
				nav_dist[next]=nav_dist[current]+1
				queue.append(next)

func spawn(id: String, pos: Vector2, room_id: int = -1) -> Dictionary:
	var d = Data.catalog.monsters[id]
	var boss = d.attack=="boss"
	var scale_hp = (1+0.12*(floor_num-1)+(0 if boss else minf(time,450.0)*0.0023))*enemy_hp*(1+waves*0.32+waves*waves*0.025)
	next_entity_id+=1
	var e = {"id":id,"pos":pos,"hp":d.hp*scale_hp,"maxhp":d.hp*scale_hp,"r":float(d.r),"damage":d.damage*(1+0.08*(floor_num-1))*enemy_damage*(1+waves*0.15),"speed":float(d.speed)*enemy_speed*minf(1.4,1+waves*0.035),"xp":maxi(1,int(d.xp*enemy_xp*(1+waves*0.15))),"boss":boss,"phase":1,"state":"walk","clock":rng.randf_range(0.5,1.4),"wind":0.0,"target":pos,"stagger":0.0,"posture":0.0,"transition":0.0,"room":room_id,"flash":0.0,"dead":false,"dir":Vector2.DOWN,"uid":next_entity_id,"variant":"","last_hit":time,"role":"contract","visual_gait":0.0,"visual_moving":0.0,"visual_strike":0.0}
	if not boss and id!="elite" and (time>40 or tier>0 or mode_kind=="depths") and rng.randf()<(0.55 if "swarm" in trial_mods else 0.32 if mode_kind=="depths" else minf(0.27,0.06+tier*0.045+floor_num*0.02)):
		variant(e,["fury","iron","regen","volatile"][rng.randi_range(0,3)])
	enemies.append(e)
	return e

func variant(e: Dictionary,id: String):
	e.variant=id
	e.xp=maxi(1,int(e.xp*1.5))
	if id=="fury":
		e.speed*=1.30
		e.damage*=1.35
	elif id=="iron":
		e.maxhp*=1.65
		e.hp=e.maxhp

func pick_monster() -> String:
	if night_active and rng.randf()<minf(0.8,Data.catalog.moonPhases[night_phase].chance+float(Save.profile.night.regions[contract_id])*0.0015):
		return ["moonfang","nightveil","rotling"][rng.randi_range(0,2)]
	if frontier_pressure>=30 and time>=30 and rng.randf()<(0.18 if frontier_pressure>=60 else 0.09):
		var migrants=Data.catalog.migrants[contract_id]
		return migrants[rng.randi_range(0,migrants.size()-1)]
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
		if clear_at(pos,float(Data.catalog.monsters[id].r)) and pos.distance_to(p.pos)>float(Data.catalog.monsters[id].r)+30:
			return spawn(id,pos,room)
	# Fallback search guarantees a legal spawn with separation from the player.
	for radius in [100,180,260,380]:
		for i in range(16):
			var pos=center+Vector2.from_angle(i*TAU/16)*radius
			if clear_at(pos,float(Data.catalog.monsters[id].r)) and pos.distance_to(p.pos)>float(Data.catalog.monsters[id].r)+30:
				return spawn(id,pos,room)
	return spawn(id,center,room)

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
	var value = amount*float(d.weak.get(kind,1.0))*(1.25 if e.stagger>0 else 1.0)*(1+p.elementAmp if kind in ["fire","venom"] else 1.0)
	damage_dealt+=minf(value,e.hp)
	e.last_hit=time
	e.flash=0.13
	if not auto_sim:fx.impact(e.pos+Vector2(0,-e.r*0.8),kind,pressure>=45)
	if not auto_sim and hit_numbers.size()<80:hit_numbers.append({"pos":e.pos+Vector2(0,-e.r*2),"value":int(value),"life":0.65,"color":Color("#d5e6ad") if d.weak.get(kind,1)>1 else PALE})
	e.posture+=pressure
	if e.posture>= (130 if e.boss else 45+e.r*0.9):
		breaks+=1
		e.posture=0.0
		e.stagger=1.05 if e.boss else 1.8
		e.state="walk"
		if not auto_sim:fx.burst(e.pos,PALE,14,150,0.5,"spark")
	var remain = e.hp-value
	if e.boss and e.id!="elite" and e.phase<3:
		var threshold=e.maxhp*(0.7 if e.phase==1 else 0.35)
		if remain<=threshold:
			e.hp=threshold
			e.phase+=1
			e.transition=1.1
			e.state="walk"
			if not auto_sim:fx.burst(e.pos,Color("#d3bfff"),24,180,0.65,"mote")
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
	if e.dead or run_done:
		return
	e.dead=true
	if not auto_sim:fx.defeat(e.id,e.phase,e.pos,e.r*(2.65 if e.boss else 2.45),e.dir.x<0,e.boss)
	kills+=1
	if e.variant!="":
		variant_kills[e.variant]=variant_kills.get(e.variant,0)+1
		if e.variant=="volatile":hazards.append({"pos":e.pos,"r":85.0,"life":1.1,"damage":e.damage})
	if "bellcharm" in legendary:skill_clock=maxf(0,skill_clock-0.5)
	if relic=="hourglass":skill_clock=maxf(0,skill_clock-0.15)
	if relic=="antler" and kills%5==0:p.hp=minf(p.maxhp,p.hp+5)
	p.hp=minf(p.maxhp,p.hp+p.get("killHeal",0))
	slain[e.id]=int(slain.get(e.id,0))+1
	var d=Data.catalog.monsters[e.id]
	gems.append({"pos":e.pos,"xp":e.xp,"mat":d.drop if e.boss or rng.randf()<0.35 else ""})
	if e.boss:
		loot[d.drop]+=2
		if mode_kind=="siege" and e.role=="contract":
			war_done=true
			var first=Save.profile.war.regions[contract_id].conquests==0
			marks+=26 if first else 17
			var rarity="legendary" if e.id!="gatecaptain" and Save.profile.war.bosses[e.id]==0 else "epic"
			award_gear(rarity)
			loot[Data.catalog.warTerritories[contract_id].mat]+=4
			finish(true)
			return
		if e.role=="secret":
			var dsecret=Data.catalog.secretBosses[e.id]
			marks+=dsecret.marks
			gear_loot.append(make_item(dsecret.reward,"legendary" if Save.profile.bestiary.get(e.id,0)==0 and slain[e.id]==1 else "epic"))
			loot[d.drop]+=5
			p.hp=minf(p.maxhp,p.hp+30)
			p.potions+=1
			secret_active=""
			hazards=hazards.filter(func(h):return h.get("owner",-1)!=e.uid)
			secrets_won+=1
			run_notes.append(dsecret.title+" derrotado · caçada principal continua")
			notice.emit(run_notes[-1])
			return
		if e.role=="world":
			world_slain[e.id]=world_slain.get(e.id,0)+1
			marks+=15
			award_gear("epic")
			notice.emit("Chefe de mundo derrotado")
			return
		if e.role=="lunar":
			lunar_slain[e.id]=lunar_slain.get(e.id,0)+1
			marks+=15
			award_gear("rare")
			notice.emit("Eclipse vencido · Varek poderá ser desbloqueado")
			return
		if mode_kind=="endless":
			waves+=1
			marks+=8+waves*4
			award_gear("rare")
			if waves==2:relics_earned.append("hourglass")
			if waves==4:relics_earned.append("star")
			p.hp=minf(p.maxhp,p.hp+35)
			p.potions+=1
			boss_spawned=false
			next_boss=time+90
			notice.emit("Onda %d vencida · próxima em 90 s"%waves)
			return
		boss_down=true
		if depth and floor_num<floor_total:
			sites.append({"pos":e.pos,"type":"stairs","used":false})
			notice.emit("Escada liberada · G para descer")
		else:
			var template = "runeaxe" if e.id=="usurper" else ["blade","sabre","runeaxe","plate","moon","fang"][rng.randi_range(0,5)]
			if mode_kind=="ancestral":
				var ancestor=Data.catalog.ancestors[e.id]
				relics_earned.append(ancestor.artifact)
				gear_loot.append(make_item(ancestor.gear,"legendary"))
			else:
				gear_loot.append(make_item(template,"legendary" if final_mode and Save.profile.legado.finale==0 else "epic" if final_mode else "rare"))
			if final_mode:
				marks+=30 if Save.profile.legado.finale==0 else 12
				loot.essence+=8 if Save.profile.legado.finale==0 else 4
			finish(true)
	elif e.id=="elite":
		award_gear("uncommon" if rng.randf()<0.75 else "rare")

func hit(amount: float, source: Vector2):
	if run_done:
		return
	if dash_left>0 or inv>0:
		if dash_left>0 and inv<0.25:
			reflexes+=1
			counter=1.4
			if hero_id=="edrik":edrik_resolve=mini(6,edrik_resolve+1)
			notice.emit("Esquiva perfeita!")
			if not auto_sim:fx.defensive(p.pos,"dodge")
			inv=0.4
		return
	if automated_combat and auto_defense_clock<=0 and stamina>=25:
		auto_defense_clock=4.0 if hero_id=="edrik" else 5.0
		stamina-=25
		amount*=0.44
		counter=maxf(counter,1.1)
		if not auto_sim:fx.defensive(p.pos,"parry")
		if hero_id=="edrik":edrik_resolve=mini(6,edrik_resolve+1)
	var frontal=direction.dot((source-p.pos).normalized())>0.05
	if guarding and frontal and stamina>0:
		stamina=maxf(0,stamina-14)
		if guard_time<0.2:
			reflexes+=1
			counter=1.4
			notice.emit("Aparo perfeito!")
			if not auto_sim:fx.defensive(p.pos,"parry")
			guard_time=1.0
			return
		amount*=0.42
		if not auto_sim:fx.burst(p.pos+direction*22,Color("#d2e6f7"),7,90,0.3,"spark")
	if shield>0:
		amount*=0.28
		if hero_id=="edrik" and edrik_ward_charge:
			edrik_ward_charge=false
			edrik_resolve=mini(6,edrik_resolve+1)
			pulse(95,p.damage*0.42,"salt",18,Color("#eddbab"))
			if run_done:return
	var damage=amount*incoming_mult*(1.0-clampf(p.defense,0,0.75))
	health_lost+=damage
	p.hp-=damage
	if not auto_sim:fx.impact(p.pos+Vector2(0,-22),"enemy",true)
	if p.hp<=0 and "plate" in legendary and not saved_from_death:
		saved_from_death=true
		p.hp=p.maxhp*0.25
		inv=1.5
		notice.emit("Último juramento · dano fatal evitado")
		return
	inv=0.28
	if p.hp<=0:
		p.hp=0
		finish(false)

func pulse(radius: float, amount: float, kind: String, pressure: float, color: Color):
	rings.append({"pos":p.pos,"r":radius,"life":0.42,"max":0.42,"color":color,"kind":kind})
	if not auto_sim:fx.pulse(p.pos,radius,kind,color)
	for e in enemies.duplicate():
		if p.pos.distance_squared_to(e.pos)<pow(radius+e.r,2):
			strike(e,amount,kind,pressure)

func weapon_hit(e: Dictionary, amount: float, pressure: float):
	if e.dead or run_done:
		return
	var crit_hit=rng.randf()<p.crit
	var value=amount*(1+p.treeDamage)*((2.05 if "dusk" in legendary else 2.0 if "twilight" in sets_active else 1.75) if crit_hit else 1.0)
	strike(e,value,"steel",pressure*(1+p.treePressure))
	if crit_hit and crit_heal_cd<=0 and ("fang" in legendary or "twilight" in sets_active):
		p.hp=minf(p.maxhp,p.hp+2)
		crit_heal_cd=0.5
	if not active_oil.is_empty():
		strike(e,value*0.45,active_oil)
	if up.has("solar"):
		strike(e,value*0.65,"fire")
		if not e.dead:
			rings.append({"pos":e.pos,"r":48.0,"life":0.22,"max":0.22,"color":Color("#e89b68"),"kind":"fire"})
	mastery_xp=mini(30,mastery_xp+1)

# Edrik's fixed three-beat sword form. Only successful contacts build resolve.
func edrik_target(radius:float) -> Dictionary:
	var best={}
	var score=INF
	for foe in enemies:
		if foe.dead or foe.transition>0 or not line_of_sight(p.pos,foe.pos):continue
		var distance=p.pos.distance_to(foe.pos)
		if distance>=radius:continue
		var value=distance-(55 if foe.state=="wind" else 0)-(20 if foe.get("edrik_mark",0.0)>time else 0)
		if value<score:score=value;best=foe
	return best

func edrik_basic():
	var e=edrik_target(p.range+20)
	if e.is_empty():return
	if edrik_combo_time<=0:combo=0
	combo=combo%3+1
	edrik_combo_time=3.0
	var aim:Vector2=(e.pos-p.pos).normalized()
	direction=aim
	var power:float=[0.85,1.05,1.65][combo-1]
	var radius:float=p.range+(30 if combo==3 else 12 if combo==2 else 0)
	edrik_pose=["cut1","cut2","cleave"][combo-1]
	edrik_visual_reach=radius
	attack_style="light"
	attack_anim=0.32
	if not auto_sim:fx.start_action("light",0.32,aim)
	var hit_any=false
	for target in enemies.duplicate():
		var delta:Vector2=target.pos-p.pos
		if not target.dead and target.transition<=0 and delta.length()<radius+target.r and line_of_sight(p.pos,target.pos) and (combo==3 or delta.normalized().dot(aim)>(0.60 if combo==2 else -0.05)):
			var marked=target.get("edrik_mark",0.0)>time
			var bonus=1.0+(0.28 if combo==2 and marked else 0.0)
			weapon_hit(target,p.damage*power*bonus*(1+p.get("edrikFinish",0) if combo==3 else 1.0),[15,27,50][combo-1]+(18 if combo==2 and marked else 0))
			# Talho opens a wound, Estocada exploits it; Ceifa refreshes nearby marks.
			if combo in [1,3] and not target.dead:target.edrik_mark=time+4.0
			elif combo==2 and marked:target.edrik_mark=0.0
			hit_any=true
	if hit_any:
		edrik_resolve=mini(6,edrik_resolve+(2 if combo==3 else 1))
		attacks_landed+=1
	if combo==3 and hit_any and spec_id=="duelist":heavy_clock=maxf(0,heavy_clock-0.65)
	if "blade" in legendary and attacks_landed%4==0 and hit_any:pulse(p.range+40,p.damage*0.7,"steel",8,PALE)
	auto_clock=maxf(0.22,p.interval*(1.05 if combo==3 else 0.92))

func basic():
	if hero_id=="edrik":
		edrik_basic()
		return
	var e = nearest(p.range+20)
	if e.is_empty():
		return
	combo=(combo+1)%3
	var power = 1.45 if combo==0 else 1.0
	attack_anim=0.26
	attack_style="light"
	var aim=(e.pos-p.pos).normalized()
	direction=aim
	if not auto_sim:fx.start_action("light",0.26,aim)
	for target in enemies.duplicate():
		var delta=target.pos-p.pos
		if delta.length()<p.range+target.r and (delta.normalized().dot(aim)>-0.15 or weapon=="greatsword"):
			weapon_hit(target,p.damage*power,18.0*power)
	attacks_landed+=1
	if "blade" in legendary and attacks_landed%4==0:pulse(p.range+40,p.damage*0.7,"steel",8,PALE)
	auto_clock=maxf(0.22,p.interval)

func edrik_heavy():
	var target=edrik_target(p.range+60)
	if target.is_empty():return
	var aim:Vector2=(target.pos-p.pos).normalized()
	var riposte=counter>0
	edrik_pose="lunge"
	edrik_visual_reach=p.range+60
	if not auto_sim:fx.start_action("counter" if riposte else "heavy",0.48,aim)
	if riposte:
		counters+=1
		edrik_resolve=mini(6,edrik_resolve+2)
	heavy_clock=maxf(0.6,2.65*pow(0.82,int(up.get("heavy",0))))
	counter=0
	attack_anim=0.48
	attack_style="heavy"
	for e in enemies.duplicate():
		var delta:Vector2=e.pos-p.pos
		if delta.length()<p.range+60+e.r and delta.normalized().dot(aim)>0.38 and not e.dead and e.transition<=0 and line_of_sight(p.pos,e.pos):
			if riposte and not e.boss and e.stagger>0 and e.hp<e.maxhp*0.28:kill_enemy(e)
			else:
				var exposed=e.get("edrik_mark",0.0)>time
				weapon_hit(e,p.damage*(1.9+p.heavyPower+0.15*int(up.get("heavy",0)))*(1.5 if riposte else 1.0)*(1.12 if exposed else 1.0),66+20*int(riposte)+(12 if e.state=="wind" else 0))
				if exposed:e.edrik_mark=0.0
	if not auto_sim:fx.burst(p.pos+aim*65,Color("#f0d6a0"),12,130,0.4,"spark")
	if up.has("rift"):pulse(p.range+80,p.runePower*0.7,"arcane",25,Color("#af9ee6"))

func heavy():
	if hero_id=="edrik":
		if heavy_clock<=0 or counter>0:edrik_heavy()
		return
	if heavy_clock>0 and counter<=0:
		return
	var extra=20 if counter>0 and "spear" in legendary else 0
	var target=nearest(p.range+45+extra)
	if not target.is_empty() and not target.boss and target.stagger>0 and target.hp<target.maxhp*0.28:
		if not auto_sim:
			fx.start_action("execution",0.48,(target.pos-p.pos).normalized())
			fx.impact(target.pos,"steel",true)
		kill_enemy(target)
		counter=0
		notice.emit("Execução!")
		heavy_clock=2.45
		return
	if not auto_sim:fx.start_action("counter" if counter>0 else "heavy",0.48,(target.pos-p.pos).normalized() if not target.is_empty() else direction)
	if counter>0:counters+=1
	var power = 1.5 if counter>0 else 1.0
	heavy_clock=maxf(0.6,2.45*pow(0.82,int(up.get("heavy",0))))
	counter=0
	attack_anim=0.48
	attack_style="heavy"
	for e in enemies.duplicate():
		if p.pos.distance_squared_to(e.pos)<pow(p.range+50+extra+e.r,2):
			weapon_hit(e,p.damage*(1.9+p.heavyPower+0.15*int(up.get("heavy",0))+(0.2 if "greatsword" in legendary else 0))*power,57*power*(1.3 if "mace" in legendary else 1))
	rings.append({"pos":p.pos,"r":p.range+50,"life":0.3,"max":0.3,"color":PALE,"kind":"steel"})
	if not auto_sim:fx.pulse(p.pos,p.range+50,"steel",PALE)
	if up.has("rift"):
		pulse(p.range+80,p.runePower*0.7,"arcane",25,Color("#af9ee6"))

func rune():
	if cast_clock>0:
		return
	if hero_id=="edrik":
		edrik_pose="ward"
		if not auto_sim:fx.start_action("rune",0.46,direction)
		cast_clock=(7.0 if "saltcircle" in sets_active else 9.0)*(1-p.get("edrikWardCut",0))
		shield=maxf(shield,1.2+p.get("edrikWard",0)+(0.6 if spec_id=="vanguard" else 0))
		edrik_ward_charge=true
		pulse(142+17*int(up.get("rune",0)),p.runePower*(0.76+0.22*up.get("rune",0)),"salt",44,Color("#e4c38a"))
		if up.has("voidseal"):pulse(165,p.runePower*0.7,"salt",20,Color("#e3e0ff"))
		if "ashcharm" in legendary:p.hp=minf(p.maxhp,p.hp+8)
		if relic=="prism":shield=maxf(shield,1.7)
		return
	if not auto_sim:fx.start_action("rune",0.42,direction)
	cast_clock=7.0 if "saltcircle" in sets_active else 9.0
	pulse(150+17*int(up.get("rune",0))+(28 if "runeaxe" in legendary else 0),p.runePower*(1+0.25*up.get("rune",0))*(1.3 if "runeaxe" in legendary else 1),"arcane",50,Color("#b9a4ed"))
	if up.has("voidseal"):
		pulse(165,p.runePower*0.7,"salt",20,Color("#e3e0ff"))
		shield=1.2

	if "ashcharm" in legendary:p.hp=minf(p.maxhp,p.hp+8)
	if relic=="prism":shield=maxf(shield,1.7)

func skill():
	if skill_clock>0:
		return
	if hero_id=="edrik":edrik_pose="oath"
	skill_clock=hero.cd*clampf(1-p.abilityCut,0.3,1)
	attack_anim=0.58
	if not auto_sim:
		var target=nearest(500) if hero_id=="lys" else {}
		fx.start_action("skill",0.58,(target.pos-p.pos).normalized() if not target.is_empty() else direction)
		fx.signature(p.pos,hero_id)
	var amp=1+p.skillAmp
	if "mantle" in legendary:shield=maxf(shield,1.8)
	if "iron" in sets_active:shield=maxf(shield,2.2)
	match hero_id:
		"edrik":
			var charges=edrik_resolve
			edrik_resolve=0
			var radius=142+charges*9
			edrik_visual_reach=radius
			pulse(radius,p.damage*(2.05+charges*0.24)*amp,"steel",65+charges*6,Color("#e9c17b"))
			if charges>=4:
				pulse(radius+25,p.runePower*0.32*amp,"salt",20,Color("#f5e5be"))
				shield=maxf(shield,0.8)
			if charges==6:
				edrik_echo=0.65
				heavy_clock=maxf(0,heavy_clock-0.8)
			if spec_id=="duelist":auto_clock=0.0
			if spec_id=="vanguard":shield=maxf(shield,2.5+charges*0.18)
		"maura":
			pulse(180+(35 if spec_id=="pyre" else 0),p.runePower*1.2*amp,"fire",25,Color("#f09f6a"))
			pulse(180+(35 if spec_id=="pyre" else 0),p.runePower*0.75*amp,"venom",10,Color("#93ba68"))
		"lys":
			var e = nearest(500)
			var angle = (e.pos-p.pos).angle() if not e.is_empty() else direction.angle()
			for k in range(-3,4) if spec_id=="sharpshot" else range(-2,3):
				missiles.append({"pos":p.pos,"vel":Vector2.from_angle(angle+k*0.15)*650,"life":1.2,"enemy":false,"damage":p.damage*1.6*amp,"kind":"steel","hits":[],"pierce":3+int(p.boltPierce)})
		"orun":
			pulse(160,p.runePower*1.1*amp,"salt",45,Color("#d2e2f5"))
			shield=maxf(shield,4.5+p.shieldExtra)
		"naira":
			pulse(170,(95+p.runePower*0.6)*amp,"salt",28,Color("#dbc9ff"))
			shield=2.0
		"varek": pulse(120,(105+p.damage*0.85)*amp,"fire",65,Color("#e39c5a"))

	match spec_id:
		"vanguard":shield=maxf(shield,2.5)
		"herbalist":p.hp=minf(p.maxhp,p.hp+16)
		"wayfarer":dash_clock=0
		"runekeeper":cast_clock=0

func powers():
	if power_clock>0:
		return
	power_clock=1.55
	for id in ["ward","ember","venom","bolt"]:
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
					rings.append({"pos":e.pos,"r":70+n*8,"life":0.45,"max":0.45,"color":color,"kind":"fire" if id=="ember" else "venom"})
					if not auto_sim:fx.pulse(e.pos,70+n*8,"fire" if id=="ember" else "venom",color)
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

	if up.has("silverstorm"):
		var e=nearest(450)
		if not e.is_empty():
			for angle in [-0.2,0.0,0.2]:
				missiles.append({"pos":p.pos,"vel":(e.pos-p.pos).normalized().rotated(angle)*560,"life":1.1,"enemy":false,"damage":32+p.damage*0.35,"kind":"salt","hits":[],"pierce":3})

# Each creature has an authored attack profile; boss phase changes rotate
# through its repertoire. Geometry is stored at wind-up and shared with rendering.
func prepare_enemy_attack(e:Dictionary,aim:Vector2):
	var d=Data.catalog.monsters[e.id]
	var patterns:Array=d.get("patterns",[d.attack])
	var idx=int(e.get("attack_index",0))
	var pattern:String=patterns[idx%mini(patterns.size(),int(e.phase)+1)]
	e.attack_index=idx+1
	if e.role=="secret":pattern="secret"
	e.pattern=pattern
	e.state="wind"
	e.attack_origin=e.pos
	e.attack_dir=aim
	e.wind_total=0.55 if pattern in ["claw","orb","venom"] else 0.78 if pattern in ["pounce","slam","sweep"] else maxf(0.72,1.10-0.10*(e.phase-1))
	e.wind=e.wind_total
	e.target=p.pos if pattern not in ["claw","sweep"] else e.pos+aim*(e.r+14)
	e.attack_radius= maxf(30,e.r+22) if pattern=="claw" else 52.0 if pattern=="pounce" else 67.0 if pattern=="slam" else 50.0 if pattern=="sweep" else 122.0+14*(e.phase-1)
	if pattern=="rings":e.target=e.pos
	if pattern=="charge":e.target=e.pos+aim*minf(160.0,e.pos.distance_to(p.pos)+30)
	if pattern=="eruption":e.attack_radius=58.0
	if pattern=="secret":e.attack_radius=154.0+22*(e.phase-1)

func enemy_shot(e:Dictionary,aim:Vector2,speed:float,kind:String,mult:float=1.0):
	missiles.append({"pos":e.pos,"vel":aim.normalized()*speed,"life":2.2,"enemy":true,"damage":e.damage*mult,"kind":kind})

func resolve_enemy_attack(e:Dictionary):
	var pattern:String=e.get("pattern",Data.catalog.monsters[e.id].attack)
	var aim:Vector2=e.get("attack_dir",(e.target-e.pos).normalized())
	if not auto_sim:
		e.visual_strike=0.38
		fx.burst(e.target,Color("#bad098") if pattern=="venom" else Color("#c8a0e7") if pattern in ["orb","volley","rings"] else Color("#e7a183"),12 if e.boss else 5,90,0.35,"spark")
	match pattern:
		"secret":secret_pattern(e)
		"orb":
			enemy_shot(e,aim,260,"arcane")
			if e.id=="nightveil":enemy_shot(e,aim.rotated(0.24),250,"arcane",0.65);enemy_shot(e,aim.rotated(-0.24),250,"arcane",0.65)
		"venom":
			enemy_shot(e,aim,245,"venom",0.8)
			hazards.append({"pos":e.target,"r":43.0,"life":0.8,"damage":e.damage*0.55,"owner":e.uid,"kind":"venom"})
		"pounce","charge":
			# The leap stops at walls; the marked landing zone remains fixed.
			var from:Vector2=e.pos
			var motion:Vector2=e.target-e.pos
			var pieces=maxi(1,ceili(motion.length()/12.0))
			for i in range(pieces):
				var next=slide(e.pos,motion/pieces,e.r*0.5)
				if next.is_equal_approx(e.pos):break
				e.pos=next
			var closest=from if from.is_equal_approx(e.pos) else Geometry2D.get_closest_point_to_segment(p.pos,from,e.pos)
			if p.pos.distance_to(closest)<(e.attack_radius if pattern=="pounce" else 42.0) and line_of_sight(e.pos,p.pos):hit(e.damage,e.pos)
		"rings":
			for i in range(2+int(e.phase>=3)):
				hazards.append({"pos":e.target,"r":60.0+i*65.0,"life":0.48+i*0.32,"damage":e.damage*0.85,"annulus":true,"owner":e.uid,"kind":"arcane"})
		"volley":
			for i in range(-2,3):enemy_shot(e,aim.rotated(i*0.21),245,"arcane",0.78)
		"eruption":
			for i in range(3):
				hazards.append({"pos":e.target+Vector2.from_angle(i*2.1)* (0 if i==0 else 74),"r":e.attack_radius,"life":0.55+i*0.24,"damage":e.damage*0.85,"owner":e.uid,"kind":"fire"})
		_:
			if p.pos.distance_to(e.target)<e.get("attack_radius",maxf(30,e.r+22)) and line_of_sight(e.pos,p.pos):hit(e.damage,e.pos)
			if e.boss and e.phase>=2 and pattern=="crush":
				for j in range(6+e.phase*2):enemy_shot(e,Vector2.from_angle(TAU*j/(6+e.phase*2)),220,"arcane",0.68)

func update_enemy(e: Dictionary, dt: float):
	if e.dead:
		return
	e.flash=maxf(0,e.flash-dt)
	e.transition=maxf(0,e.transition-dt)
	e.stagger=maxf(0,e.stagger-dt)
	if e.variant=="regen" and time-e.last_hit>=2.5:e.hp=minf(e.maxhp,e.hp+e.maxhp*0.07*dt)
	if e.transition>0 or e.stagger>0:
		return
	var d = Data.catalog.monsters[e.id]
	e.clock-=dt
	if mode_kind=="escort" and e.role=="raider" and e.state=="walk" and e.pos.distance_to(p.pos)>85:
		if e.pos.distance_to(cart)>e.r+30:
			e.dir=(cart-e.pos).normalized()
			e.pos=slide(e.pos,e.dir*e.speed*dt,e.r*0.5)
		return
	if mode_kind=="defense" and e.role=="raider" and e.state=="walk" and e.pos.distance_to(p.pos)>110:
		if e.pos.length()>e.r+55:
			e.pos=slide(e.pos,-e.pos.normalized()*e.speed*dt,e.r*0.5)
		return
	var delta = p.pos-e.pos
	var distance = delta.length()
	var target = delta.normalized()
	e.dir = e.get("attack_dir",target) if e.state=="wind" else target
	var ranged = d.attack in ["orb","venom"]
	var attack_reach = 230.0 if ranged else 125.0 if e.boss else 95.0 if d.attack=="pounce" else e.r+43
	# The attack is selected once, then locked through the readable wind-up.
	if e.state=="wind":
		e.wind-=dt
		if e.wind<=0:
			e.state="recover"
			e.clock=maxf(0.75,1.65-0.15*(e.phase-1))
			resolve_enemy_attack(e)
		return
	if e.state=="recover" and e.clock>0:
		return
	e.state="walk"
	if distance<attack_reach and e.clock<=0 and line_of_sight(e.pos,p.pos):
		prepare_enemy_attack(e,target)
		return
	if distance>e.r+22:
		var motion=target*e.speed*(1+0.08*(e.phase-1))*dt
		if dungeon() and (distance>240 or not walkable_line(e.pos,p.pos,e.r*0.5)):
			# Native grid path limited to the nearby corridor; no wall passthrough.
			var tile=tile_at(e.pos)
			var best=int(nav_dist.get(tile,99999))
			# BFS from the player; route through connected corridors, not Euclidean dead ends.
			var next=tile
			for o in [Vector2i.RIGHT,Vector2i.LEFT,Vector2i.UP,Vector2i.DOWN]:
				var score=int(nav_dist.get(tile+o,99999))
				if score<best:
					best=score
					next=tile+o
			var waypoint=Vector2(next)*TILE
			if next!=tile:
				# Center within narrow corridor before turning.
				var axis=Vector2(next-tile)
				if axis.x!=0 and absf(e.pos.y-tile.y*TILE)>20:waypoint=Vector2(e.pos.x,tile.y*TILE)
				elif axis.y!=0 and absf(e.pos.x-tile.x*TILE)>20:waypoint=Vector2(tile.x*TILE,e.pos.y)
			motion=(waypoint-e.pos).normalized()*e.speed*dt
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
			if room.type=="boss" and (seals<3 or secret_active!=""):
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
	if closest.type=="story":
		story_site=closest
		paused=true
		story_offered.emit(closest.id)
		return
	if closest.type=="secret":
		activate_secret(closest)
		return
	if closest.type in ["ruin","migration"]:
		if not active_event.is_empty() or not frontier_event.is_empty() or secret_active!="":
			notice.emit("Conclui o encontro atual primeiro")
			return
		start_frontier(closest)
		return
	if closest.type in ["event","cursed","world_boss","lunar"] and (not active_event.is_empty() or not frontier_event.is_empty() or secret_active!=""):
		notice.emit("Conclui o desafio atual primeiro")
		return
	closest.used=true
	opened+=1
	explored+=1
	match closest.type:
		"cache":
			frontier_count+=1
			marks+=4
			loot.herb+=2
			loot.tooth+=2
			award_gear("rare")
			notice.emit("Esconderijo encontrado · equipamento raro")
		"stairs":
			floor_num+=1
			p.hp=minf(p.maxhp,p.hp+p.maxhp*0.25)
			p.potions+=1
			build_floor()
			notice.emit("Andar %d/%d"%[floor_num,floor_total])
		"chest":
			marks+=4
			award_gear("uncommon")
			notice.emit("Baú aberto · equipamento e marcas")
		"herb":
			loot.herb+=3
			loot.resin+=1
			notice.emit("Ingredientes recolhidos")
		"shrine":
			p.hp=minf(p.maxhp,p.hp+30)
			p.potions+=1
			notice.emit("Santuário restaurou tua vitalidade")

		"cursed":
			start_event("cursed",closest.pos)
		"event":
			start_event(["invasion","caravan","salvage"][rng.randi_range(0,2)],closest.pos)
		"world_boss":
			var id="rootlord" if contract_id in ["forest","mire"] else "paleherald" if contract_id=="frost" else "ironcolossus"
			var boss=spawn_near(id,closest.pos)
			boss.role="world"
			notice.emit("Desafio mundial · "+Data.catalog.monsters[id].name)
		"lunar":
			var id="redharbinger" if contract_id in ["forest","mire","ash"] else "hollowabbot"
			var boss=spawn_near(id,closest.pos)
			boss.role="lunar"
			notice.emit("Altar do eclipse · "+Data.catalog.monsters[id].name)
		"fragment":
			if active_event.get("kind")=="salvage":active_event.progress+=1

func make_item(template: String,rarity: String) -> Dictionary:
	var item={"template":template,"rarity":rarity,"affixes":[],"enchant":null}
	if rarity in ["rare","epic","legendary"]:
		var pool=Data.catalog.affixes.keys().filter(func(id):return Data.catalog.affixes[id].slot==Data.catalog.gear[template].slot)
		for i in range(1 if rarity=="rare" else 2):
			item.affixes.append(pool.pop_at(rng.randi_range(0,pool.size()-1)))
	return item

func award_gear(rarity: String):
	var pool=Data.catalog.gear.keys()
	gear_loot.append(make_item(pool[rng.randi_range(0,pool.size()-1)],rarity))

func start_event(kind: String,pos: Vector2):
	active_event={"kind":kind,"pos":pos,"until":time+(28 if kind=="cursed" else 35),"start":kills,"progress":0.0}
	if kind=="salvage":
		for i in range(3):
			var target=pos+Vector2.from_angle(i*TAU/3)*95
			if not clear_at(target,20):target=pos+Vector2.from_angle(i*TAU/3)*30
			sites.append({"pos":target,"type":"fragment","used":false})
	for i in range(8 if kind=="cursed" else 6):
		spawn_near(pick_monster(),pos)
	notice.emit("Desafio · "+("Baú amaldiçoado" if kind=="cursed" else Data.catalog.worldEvents[kind].name))

func update_events(dt: float):
	if active_event.is_empty():return
	var event=active_event
	if event.kind=="caravan" and p.pos.distance_to(event.pos)<125:event.progress+=dt
	if event.kind in ["invasion","cursed"]:event.progress=kills-event.start
	var needed=15 if event.kind=="caravan" else 3 if event.kind=="salvage" else 10 if event.kind=="cursed" else 6
	if event.progress>=needed:
		events_won[event.kind]=events_won.get(event.kind,0)+1
		marks+=10
		award_gear("epic" if event.kind=="cursed" else "rare")
		notice.emit("Desafio concluído")
		active_event={}
	elif time>=event.until:
		notice.emit("O desafio se encerrou")
		active_event={}
	if active_event.is_empty():
		for site in sites:
			if site.type=="fragment":site.used=true

func familiar_tick(dt: float):
	if familiar.is_empty():return
	familiar_cd=maxf(0,familiar_cd-dt)
	if familiar_cd>0:return
	var d=Data.catalog.familiars[familiar]
	var e=nearest(d.range)
	if e.is_empty():return
	familiar_cd=d.cd
	if familiar=="wisp":
		shield=maxf(shield,1.5)
		p.hp=minf(p.maxhp,p.hp+4)
	else:
		strike(e,(18+p.runePower*0.1) if familiar=="crow" else (16+p.damage*0.35),"arcane" if familiar=="crow" else "steel",12)
	rings.append({"pos":e.pos,"r":32.0,"life":0.32,"max":0.32,"color":Color(d.color)})

func offer():
	if pending or run_done:
		return
	pending=true
	var candidates=[]
	for item in Data.catalog.upgrades:
		if item.get("endless",false) and mode_kind!="endless":continue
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
	for i in range(regular.size()-1,0,-1):
		var j=rng.randi_range(0,i)
		var old=regular[i]
		regular[i]=regular[j]
		regular[j]=old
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

func _process(_dt):
	if not auto_sim:queue_redraw()

func _physics_process(dt):
	if auto_sim or not active or paused or pending or run_done:
		return
	var move = Input.get_vector("move_left","move_right","move_up","move_down")
	var actions={"dash":Input.is_action_just_pressed("dash"),"interact":Input.is_action_just_pressed("interact"),"auto":true}
	step(dt,move,actions)

# One automatic cast at a time, only with an eligible target. Movement/dodge never
# gets overridden by the scheduler. Scripted direct methods remain usable for tests.
func automatic_cast():
	if dash_left>0 or auto_action_clock>0:return
	var target=nearest(500)
	if target.is_empty():return
	var distance=p.pos.distance_to(target.pos)
	var skill_range=500.0 if hero_id=="lys" else 120.0 if hero_id=="varek" else 180.0 if hero_id=="maura" else 170.0 if hero_id=="naira" else 160.0
	if hero_id=="edrik":skill_range=142+edrik_resolve*9
	if counter>0 and distance<p.range+48:
		heavy()
		auto_action_clock=0.48
	elif skill_clock<=0 and distance<skill_range and (hero_id!="edrik" or edrik_resolve>=4 or target.boss or p.hp<p.maxhp*0.35):
		skill()
		auto_action_clock=0.58
	elif cast_clock<=0 and distance<142+17*int(up.get("rune",0)):
		rune()
		auto_action_clock=0.46
	elif heavy_clock<=0 and distance<p.range+45:
		heavy()
		auto_action_clock=0.48
	elif auto_clock<=0:
		basic()
		if auto_clock>0:auto_action_clock=0.32 if hero_id=="edrik" else 0.26

func step(dt: float, move: Vector2, actions: Dictionary = {}):
	if run_done or paused or pending:
		return
	automated_combat=bool(actions.get("auto",false))
	edrik_combo_time=maxf(0,edrik_combo_time-dt)
	if shield<=0:edrik_ward_charge=false
	if edrik_echo>0:
		edrik_echo=maxf(0,edrik_echo-dt)
		if edrik_echo<=0:
			pulse(180,p.damage*0.6*(1+p.skillAmp),"steel",27,Color("#e9c17b"))
			if run_done:return
	auto_defense_clock=maxf(0,auto_defense_clock-dt)
	auto_action_clock=maxf(0,auto_action_clock-dt)
	time+=dt
	sim_steps+=1
	if not auto_sim:fx.tick(dt)
	for num in hit_numbers:num.life-=dt;num.pos.y-=dt*38
	hit_numbers=hit_numbers.filter(func(n):return n.life>0)
	for trail in dash_trail:trail.life-=dt
	dash_trail=dash_trail.filter(func(t):return t.life>0)
	trail_clock=maxf(0,trail_clock-dt)
	if dash_left>0 and trail_clock<=0 and not auto_sim:
		trail_clock=0.045
		dash_trail.append({"pos":p.pos,"life":0.25,"dir":direction})
	for b in bolts:b.life-=dt
	bolts=bolts.filter(func(b):return b.life>0)
	crit_heal_cd=maxf(0,crit_heal_cd-dt)
	sanctuary_cd=maxf(0,sanctuary_cd-dt)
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
		if not auto_sim:fx.start_action("dash",0.35,direction)
		dash_clock=2.0 if "sabre" in legendary else 2.3 if spec_id=="wayfarer" else 2.8
		if "sabre" in legendary or "wind" in sets_active:auto_clock=0
		if "leather" in legendary:p.hp=minf(p.maxhp,p.hp+9)
		if "wind" in sets_active:p.hp=minf(p.maxhp,p.hp+7)
		inv=0.2
		guarding=false
	if dash_left>0:
		move=direction
	var before_motion:Vector2=p.pos
	p.pos=slide(p.pos,move*p.speed*dt*(3.3 if dash_left>0 else 0.48 if guarding else 1.0))
	if not auto_sim:fx.motion(dt,before_motion,p.pos,guarding,dash_left>0)
	if (actions.get("heal",false) or (automated_combat and p.hp<=p.maxhp*0.36)) and p.potions>0 and p.hp<p.maxhp:
		p.potions-=1
		if not auto_sim:
			fx.pulse(p.pos,58,"heal",Color("#9ad6a0"))
			rings.append({"pos":p.pos,"r":58.0,"life":0.55,"max":0.55,"color":Color("#9ad6a0"),"kind":"heal"})
		p.hp=minf(p.maxhp,p.hp+(45+(22 if "moon" in legendary else 0))*potion_mult)
	if actions.get("interact",false):
		interact()
		if paused:return
	if automated_combat:
		automatic_cast()
	else:
		if actions.get("rune",false):rune()
		if actions.get("skill",false):skill()
		if actions.get("heavy",false):heavy()
	if run_done:
		return
	if not automated_combat and auto_clock<=0 and not guarding:
		basic()
	if run_done:return
	powers()
	oath_powers(dt)
	if run_done:return
	if up.has("sanctuary") and sanctuary_cd<=0 and not nearest(145).is_empty():
		sanctuary_cd=2
		pulse(145,18+p.runePower*0.2,"arcane",10,Color("#bbc9ed"))
		p.hp=minf(p.maxhp,p.hp+2)
	familiar_tick(dt)
	if run_done:return
	update_events(dt)
	update_frontier()
	update_navigation()
	for hazard in hazards:
		hazard.life-=dt
		if hazard.life<=0 and line_of_sight(p.pos,hazard.pos):
			var d=p.pos.distance_to(hazard.pos)
			if (absf(d-hazard.r)<22 if hazard.get("annulus",false) else d<hazard.r):
				hit(hazard.damage,hazard.pos)
				if run_done:return
	hazards=hazards.filter(func(h):return h.life>0)
	p.hp=minf(p.maxhp,p.hp+p.heal*dt)
	if dungeon():
		update_dungeon()
	elif mode_kind=="escort":
		escort_tick(dt)
	elif mode_kind in ["siege","defense"]:
		war_tick(dt)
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
			clock_spawn=maxf(0.15,(1.11-time*0.004)/spawn_rate/(1.08 if frontier_pressure>=60 else 1.0))
			if enemies.size()<CAP:
				spawn_near(pick_monster())
				if time>110 and enemies.size()<CAP:
					spawn_near(pick_monster())
		if not elite_spawned and time>=55:
			elite_spawned=true
			spawn_near(contract.elite)
		if not boss_spawned and secret_active.is_empty() and time>=(next_boss if mode_kind=="endless" else contract.time):
			boss_spawned=true
			var id=["boss","bell","mire","frostboss","ashboss"][waves%5] if mode_kind=="endless" else contract.boss
			spawn_near(id)
			notice.emit("O guardião surgiu!")
	if run_done:
		return
	# Use stable array snapshots: phase reinforcements can append during damage.
	for e in enemies.duplicate():
		var previous:Vector2=e.pos
		update_enemy(e,dt)
		if not auto_sim:
			var moved:float=e.pos.distance_to(previous)
			e.visual_gait=fposmod(float(e.visual_gait)+moved*0.20,TAU*2)
			e.visual_moving=move_toward(float(e.visual_moving),clampf(moved/maxf(1,dt*60),0,1),dt*9)
			e.visual_strike=maxf(0,float(e.visual_strike)-dt)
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
			hit(shot.damage,shot.pos-shot.vel.normalized()*30)
			shot.life=0
		elif not shot.enemy:
			var cell=Vector2i(floor(shot.pos/128.0))
			for i in range(-1,2):
				for j in range(-1,2):
					for e in frame_grid.get(cell+Vector2i(i,j),[]):
						if shot.life>0 and not e.dead and not e.uid in shot.hits and shot.pos.distance_squared_to(e.pos)<pow(e.r+5,2):
							shot.hits.append(e.uid)
							strike(e,shot.damage,shot.kind,8)
							shot.pierce-=1
							if shot.pierce<=0:
								shot.life=0
		if run_done:
			return
	missiles=missiles.filter(func(s): return s.life>0)
	enemies=enemies.filter(func(e): return not e.dead and (dungeon() or e.boss or e.role=="raider" or e.role=="frontier" or e.pos.distance_squared_to(p.pos)<1800.0*1800.0))
	for g in gems:
		var d=p.pos.distance_to(g.pos)
		if d<p.magnet:
			g.pos=g.pos.move_toward(p.pos,450*dt)
		if d<22:
			if not g.mat.is_empty():
				loot[g.mat]+=1
				ingredient_count+=1
				if "cloak" in legendary and ingredient_count%3==0:loot[g.mat]+=1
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

func war_tick(dt: float):
	if time>=contract.time:
		finish(false)
		return
	war_clock-=dt
	if mode_kind=="siege":
		if war_stage<2:
			if p.pos.distance_to(war_points[war_stage])<=88:war_charge+=dt
			else:war_charge=maxf(0,war_charge-dt*0.5)
			if war_charge>=8:
				war_stage+=1
				war_charge=0
				p.hp=minf(p.maxhp,p.hp+20)
				if war_stage==2:
					boss_spawned=true
					spawn(war_boss,Vector2(0,-150))
					notice.emit("Comandante despertou!")
				else:notice.emit("Portão tomado · avança ao estandarte")
		if war_clock<=0 and enemies.size()<17:
			war_clock=3.6
			for i in range(5 if time<1 else 2):spawn_near(pick_monster())
	else:
		var attackers=0
		for e in war_units:
			if not e.dead and e.pos.length()<68+e.r:attackers+=2 if e.id=="elite" else 1
		war_integrity=maxf(0,war_integrity-attackers*2.3*dt)
		if war_integrity<=0:
			finish(false)
			return
		if war_units.all(func(e):return e.dead) and war_clock<=0:
			if war_wave>=3:
				war_done=true
				marks+=24
				loot.herb+=3
				loot.resin+=3
				award_gear("epic")
				finish(true)
				return
			war_wave+=1
			war_units=[]
			war_clock=3
			for i in range(5+war_wave*2):
				var pos=Vector2.from_angle(i*TAU/(5+war_wave*2))*285
				if not clear_at(pos,30):pos=Vector2.from_angle(i*TAU/(5+war_wave*2))*230
				var e=spawn("elite" if i==0 and war_wave==3 else pick_monster(),pos)
				e.role="raider"
				war_units.append(e)
			notice.emit("Invasão · onda %d/3"%war_wave)

func objective() -> String:
	if mode_kind=="escort":return ("Emboscada %d/2 · %d invasores"%[war_wave,war_units.filter(func(e):return not e.dead).size()] if war_stage==1 else "Aproxima-te da carroça" if p.pos.distance_to(cart)>145 else "Escolta · %d%%"%int((cart.x+410)/820*100))+" · carga %d%% · %ds"%[ceili(war_integrity/war_max_integrity*100),maxi(0,int(contract.time-time))]
	if secret_active!="":return "Guardião oculto · "+Data.catalog.monsters[secret_active].name
	if not frontier_event.is_empty():return "Investigação · %d guardiões · %ds"%[frontier_event.guards.filter(func(e):return not e.dead).size(),maxi(0,int(frontier_event.until-time))]
	if mode_kind=="siege":return ("Cerco · derrota o comandante" if war_stage>=2 else "Cerco · %s %.1f/8 s"%["portão oeste" if war_stage==0 else "estandarte leste",war_charge])+" · %ds"%maxi(0,int(contract.time-time))
	if mode_kind=="defense":return "Defesa · onda %d/3 · muralha %d/%d · %ds"%[war_wave,war_integrity,war_max_integrity,maxi(0,int(contract.time-time))]
	if not active_event.is_empty():
		return "Desafio · %d · %d s"%[active_event.progress,maxi(0,ceili(active_event.until-time))]
	if mode_kind=="endless":
		return "Onda %d · %s"%[waves+1,"Derrota o guardião" if boss_spawned else "%ds até o guardião"%maxi(0,int(next_boss-time))]
	if final_mode:
		return "Último Limiar · %s · %03ds"%["Derrota o Usurpador" if boss_spawned else "Prepara-te",maxi(0,180-int(time))]
	if dungeon():
		return "Andar %d/%d · %s"%[floor_num,floor_total,"G · desce pela escada" if boss_down else "Derrota o guardião" if boss_spawned else "Selos %d/3"%seals]
	return "Derrota o guardião" if boss_spawned else "Resiste até o guardião · %ds"%maxi(0,int(contract.time-time))

func finish(win: bool):
	if run_done:
		return
	if mode_kind=="escort":win=win and war_done and war_integrity>0
	run_done=true
	outcome_win=win
	active=false
	var pr=Save.profile
	if mode_kind=="contract":
		for chain in Data.catalog.chains:
			var q=pr.campaign[chain.id]
			if q.step>=chain.quests.size():continue
			var quest=chain.quests[int(q.step)]
			if quest.contract!=contract_id:continue
			var value=0
			match quest.metric:
				"sites":value=opened
				"wins":value=int(win)
				"specific":
					for id in quest.types:value+=int(slain.get(id,0))
			q.progress+=value
			if q.progress>=quest.goal:
				q.step+=1
				q.progress=0
				marks+=quest.marks
				if quest.has("gear"):award_gear(quest.gear)
	if mode_kind=="siege" and win and war_done:
		var q=pr.war.regions[contract_id]
		q.owner=war_owner
		q.claimed=true
		q.conquests+=1
		q.corruption=maxi(0,int(q.corruption)-(30 if war_boss=="gatecaptain" else 65))
		q.contest=0
		pr.war.sieges+=1
		pr.war.bosses[war_boss]+=1
		if war_owner!="watch":pr.settlement.rep[war_owner]=mini(100,int(pr.settlement.rep[war_owner])+6)
	if mode_kind=="defense" and win and war_done:
		pr.war.defenses+=1
		pr.war.threat=maxi(0,int(pr.war.threat)-55)
		pr.war.supplyBroken=false
	if mode_kind in ["siege","defense"] and not win and (time>=25 or kills>=12):
		pr.war.losses+=1
		if mode_kind=="defense":
			pr.war.supplyBroken=true
			pr.war.threat=mini(100,int(pr.war.threat)+10)
		else:
			var q=pr.war.regions[contract_id]
			q.contest=mini(100,int(q.contest)+12)
			q.corruption=mini(100,int(q.corruption)+5)
	if mode_kind in ["contract","siege","defense"] and (time>=25 or kills>=12 or win):Save.war_advance(contract_id,win,mode_kind)
	if mode_kind=="escort":
		var w=pr.war
		var route=pr.trade.routes[contract_id]
		var q=w.regions[contract_id]
		if win:
			marks+=Data.catalog.tradeRoutes[contract_id].base+escort.risk*3+(8 if route.delivered==0 else 0)
			pr.trade.deliveries+=1
			route.delivered+=1
			loot[Data.catalog.warTerritories[contract_id].mat]+=3+escort.post
			loot.herb+=2
			q.corruption=maxi(0,int(q.corruption)-12)
			q.contest=maxi(0,int(q.contest)-18)
			if pr.settlement.faction in Data.catalog.factions:pr.settlement.rep[pr.settlement.faction]=mini(100,int(pr.settlement.rep[pr.settlement.faction])+3)
			Save.war_advance(contract_id,true,"escort")
			w.threat=maxi(0,int(w.threat)-27)
			if w.threat<60:w.supplyBroken=false
			route.next=w.turn+1
			run_notes.append("Caravana entregue · rota abastecida")
		elif time>=25 or kills>=12 or war_integrity<=0:
			pr.trade.failures+=1
			Save.war_advance(contract_id,false,"escort")
			w.threat=mini(100,int(w.threat)+6)
			if w.threat>=90:w.supplyBroken=true
			route.next=w.turn+1
			run_notes.append("Caravana perdida · pressão aumentou")
	if mode_kind=="depths" and win:
		pr.depths.clears[contract_id]+=1
		marks+=12
		award_gear("epic")
		pr.settlement.cycle.dungeon=true
		run_notes.append("Provação vencida · prêmio épico")
	if not oath.is_empty() and pr.oaths.active==oath.id and pr.oaths.done[oath.id]==oath.seq:
		var metric=oath_metrics()
		if oath.tasks.keys().all(func(k):return metric.get(k,0)>=oath.tasks[k]):
			pr.oaths.done[oath.id]+=1
			pr.oaths.active=null
			marks+=oath.marks
			loot[oath.material]+=oath.count
			award_gear(oath.rarity)
			run_notes.append(oath.name+" cumprido")
	if mode_kind=="contract" and pr.frontier.regions.has(contract_id) and (time>=20 or kills>=10 or frontier_count>0 or win):
		var f=pr.frontier.regions[contract_id]
		f.hunts+=1
		f.secrets+=frontier_count
		f.migrations+=int(migration_won)
		f.pressure=clampi(int(f.pressure)+mini(20,4+int(kills/15)+7*int(win))-20*int(migration_won),0,100)
		for id in pr.frontier.regions:
			if id!=contract_id:pr.frontier.regions[id].pressure=maxi(0,int(pr.frontier.regions[id].pressure)-4)
	var reward=int((marks+int(kills/7)+int(time/45)+(int(contract.reward) if win else 0))*curse_bonus)
	pr.kills+=kills
	pr.runs+=1
	pr.best=maxi(int(pr.best),int(time))
	pr.marks+=reward
	pr.exploration.opened+=opened
	pr.exploration.discovered+=explored
	pr.legado.reflexes+=reflexes
	if mode_kind=="contract":
		var c=pr.contracts.get(contract_id,{"wins":0,"best":0,"runs":0})
		c.runs+=1
		c.best=maxi(int(c.best),int(time))
		if win:
			c.wins+=1
			pr.wins+=1
			if depth:
				pr.legado.descents[contract_id]+=1
		pr.contracts[contract_id]=c
	elif final_mode and win:
		pr.legado.finale+=1
		pr.legado.finaleBest=int(time) if pr.legado.finaleBest==0 else mini(int(pr.legado.finaleBest),int(time))
	if time>=60 or kills>=35 or win:
		var points=int(time>=60 or kills>=35)+int(win)*2
		pr.mastery[hero_id].points+=points
		pr.mastery[hero_id].earned+=points
	if mode_kind=="contract" and win:
		pr.endgame.clears[tier]+=1
		pr.endgame.unlocked=maxi(int(pr.endgame.unlocked),mini(3,tier+1))
		if tier>0 and pr.endgame.curses.size()>=2:relics_earned.append("hearth")
		var cycle=pr.settlement.cycle
		if not contract_id in cycle.regions:cycle.regions.append(contract_id)
		if dungeon():cycle.dungeon=true
		if tier>0:cycle.endgame=true
		var faction=pr.settlement.faction
		if faction!=null and Data.catalog.factions.has(faction):
			pr.settlement.rep[faction]=mini(100,int(pr.settlement.rep[faction])+ (8 if contract_id in Data.catalog.factions[faction].regions else 5))
	if mode_kind=="ancestral" and win:
		pr.endgame.ancestral[contract.boss]=int(pr.endgame.ancestral.get(contract.boss,0))+1
		pr.settlement.cycle.endgame=true
	if mode_kind=="endless":
		pr.endgame.endless.best=maxi(int(pr.endgame.endless.best),int(time))
		pr.endgame.endless.waves=maxi(int(pr.endgame.endless.waves),waves)
		pr.endgame.endless.kills=maxi(int(pr.endgame.endless.kills),kills)
	for id in relics_earned:
		if not id in pr.endgame.owned:pr.endgame.owned.append(id)
	for id in events_won:
		if id=="cursed":pr.depths.chests+=events_won[id]
		else:
			pr.settlement.events[id]+=events_won[id]
			pr.settlement.cycle.event=true
	for id in world_slain:
		pr.settlement.bosses[id]+=world_slain[id]
		pr.settlement.cycle.boss=true
	for id in lunar_slain:
		pr.night.bosses[id]+=lunar_slain[id]
		var seal=Data.catalog.nightBosses[id].seal
		pr.night.seals[seal].unlocked=true
	if night_active and (time>=25 or kills>=12 or win):
		pr.night.turn+=1
		var infestation=int(pr.night.regions[contract_id])
		pr.night.regions[contract_id]=clampi(infestation+(-22 if win else 10)-18*lunar_slain.size()+5*int(night_phase==3),0,100)
		var moon_regions=Data.catalog.tradeRoutes.keys()
		var next_region=moon_regions[(moon_regions.find(contract_id)+1)%moon_regions.size()]
		pr.night.regions[next_region]=mini(100,int(pr.night.regions[next_region])+5)
		var seal=pr.night.seal
		if seal is String and seal in ["martyr","fang","veil"] and pr.night.seals[seal].unlocked:
			var bindings=int(win)
			for id in lunar_slain:bindings+=2*lunar_slain[id]
			pr.night.seals[seal].xp=mini(7,int(pr.night.seals[seal].xp)+bindings)
		if win and not ritual.is_empty():
			pr.night.ritesDone+=1
			pr.night.seals.martyr.unlocked=true
			pr.marks+=12
			reward+=12
	for id in variant_kills:pr.depths.variants[id]+=variant_kills[id]
	for id in up:
		if Data.catalog.evolutions.any(func(d):return d.id==id) and up[id]>0:pr.evolutions[id]=int(pr.evolutions.get(id,0))+1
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
			while pr.gear.any(func(g):return g.id==item.id):
				pr.gearSeq+=1
				item.id="g%d"%int(pr.gearSeq)
			item.forge=0
			pr.gear.append(item)
		else:
			pr.marks+=3
			reward+=3
	if mode_kind=="contract":
		for period in ["daily","weekly"]:
			var rec=pr.legado[period]
			if rec.key==encounter_periods[period] and not rec.claimed:
				var g=Save.goal(period)
				var n={"kills":kills,"sites":opened,"reflexes":reflexes,"wins":int(win)}
				rec.progress=mini(int(g.goal),int(rec.progress)+int(n.get(g.metric,0)))
	Save.refresh()
	var saved=Save.persist()
	completed.emit({"saved":saved,"win":win,"time":time,"kills":kills,"level":level,"marks":reward,"loot":loot.duplicate(),"gear":gear_loot.duplicate(),"reflexes":reflexes,"floor":floor_num,"contract":contract.name,"notes":run_notes.duplicate(),"kind":mode_kind})

func sprite_at(tex: Texture2D,pos: Vector2,height: float,tint: Color=Color.WHITE,flip: bool=false):
	if tex==null:
		return
	var width = height*float(tex.get_width())/maxf(1,tex.get_height())
	var rect=Rect2(pos+Vector2(-width/2,-height+12),Vector2(width,height))
	if flip:
		rect.size.x=-width
	draw_texture_rect(tex,rect,false,tint)

# Use one resolved rectangle for both layers, with the same snapped camera
# origin, action offset, frame, mirroring and scale. No orphaned shadows.
func contact_layout(tex:Texture2D,rect:Rect2,flip:bool,tint:Color) -> Dictionary:
	if tex==null:return {}
	var contact=Data.sprite_contact(tex)
	var x=1.0-contact.x if flip else contact.x
	var foot=rect.position+Vector2(rect.size.x*x,rect.size.y*contact.y)
	var width=clampf(rect.size.x*contact.z,rect.size.x*0.16,rect.size.x*0.72)
	return {"tex":tex,"rect":rect,"flip":flip,"tint":tint,"foot":foot,"radius":maxf(4,width*0.65)}

func actor_layout(tex:Texture2D,pos:Vector2,height:float,origin:Vector2,tint:Color,flip:bool) -> Dictionary:
	if tex==null:return {}
	# Preserve the old gameplay-scale silhouette: 48 world units minimum,
	# 24-unit size increments, independently of the 96px source resolution.
	var display_height=maxf(48.0,roundf(height/24.0)*24.0)
	var size=Vector2(tex.get_size())*(display_height/tex.get_height())
	var snapped=(origin+pos).round()-origin
	var top=Vector2(-size.x/2,-display_height*44.0/48.0+6).round()
	return contact_layout(tex,Rect2(snapped+top,size),flip,tint)

func draw_actor_layout(layout:Dictionary):
	if layout.is_empty():return
	var rect:Rect2=layout.rect
	if layout.flip:
		# Godot flips texture UVs for negative width; the rectangle's origin stays fixed.
		rect.size.x=-rect.size.x
	draw_texture_rect(layout.tex,rect,false,layout.tint)

func actor_sprite(tex:Texture2D,pos:Vector2,height:float,origin:Vector2,tint:Color,flip:bool,_tilt:float=0.0,_stretch:Vector2=Vector2.ONE):
	draw_actor_layout(actor_layout(tex,pos,height,origin,tint,flip))

func actor_shadow(layout:Dictionary,origin:Vector2,opacity:float=1.0):
	if layout.is_empty() or not contact_shadows_enabled:return
	# The ellipse touches the bottom pixel row; width comes from the actual
	# supporting silhouette rather than the collision/hit radius.
	var radius:float=layout.radius
	draw_set_transform(origin+layout.foot,0,Vector2(1.0,0.34))
	draw_circle(Vector2.ZERO,radius*1.14,Color(0.035,0.051,0.051,0.20*opacity))
	draw_circle(Vector2.ZERO,radius*0.83,Color(0.035,0.051,0.051,0.47*opacity))
	draw_set_transform(origin)

func facing_of(aim:Vector2) -> int:
	return 2 if absf(aim.x)>absf(aim.y) else 1 if aim.y<0 else 0

func hero_visual_layout(origin:Vector2) -> Dictionary:
	var aim=fx.action_dir if fx.action_left>0 else direction
	var facing=facing_of(aim)
	var movement=fx.moving
	var stride=floori(fx.gait/PI)%2
	var pose="run" if movement>0.20 else "idle"
	var bob=sin(fx.gait*2)*1.6*movement if movement>0.02 else sin(time*2.4)*0.55
	var offset=Vector2(0,bob)
	var height=96.0
	if guarding:
		pose="guard"
		height=96.0
		offset-=aim*4
	if fx.action_left>0:
		var phase=fx.phase()
		match fx.action_tag:
			"dash":
				pose="dash"
				height=96.0
				offset-=aim*3
			"light","heavy","counter","execution","skill","rune":
				pose="guard" if phase<0.18 else "attack" if phase<0.84 else "idle"
				if hero_id=="edrik" and not edrik_pose.is_empty() and phase>=0.12 and phase<0.88:pose=edrik_pose
				var energy=sin(phase*PI)
				offset+=aim*(4+energy*10)
				height=96.0
	var flip=aim.x<0 and (facing==2 or pose in ["guard","attack","dash","cut1","cut2","cleave","lunge","ward","oath"])
	var tint=Color(1.0,0.84,0.80,0.80) if inv>0 and dash_left<=0 else Color(0.85,0.96,1.0,0.9) if dash_left>0 else Color.WHITE
	return actor_layout(Data.hero_pose(hero_id,facing,pose,stride),p.pos+offset,height,origin,tint,flip)

func enemy_visual_layout(e:Dictionary,origin:Vector2) -> Dictionary:
	var d=Data.catalog.monsters[e.id]
	var gait=float(e.get("visual_gait",0.0))+e.uid*0.41
	var moving=float(e.get("visual_moving",0.0))
	var body=e.r*(2.65 if e.boss else 2.45)
	var spectral=d.family.contains("Espectro")
	var attack_time=float(e.get("visual_strike",0.0))
	var strike_frame=e.state=="recover" and attack_time>0.02
	var tint=Color.WHITE
	if e.flash>0:tint=Color("#ffd7b5")
	elif e.transition>0:tint=Color("#d6baff")
	elif e.variant!="":tint=Color.WHITE.lerp(Color(Data.catalog.variants[e.variant].color),0.16)
	var phase=sin(gait)
	var bob=phase*2.9*moving-(4+sin(time*2.8+e.uid)*3 if spectral else 0)
	var offset=Vector2(0,bob)
	if e.state=="wind":
		var wind=clampf(e.wind/(1.15 if e.boss else 0.5),0,1)
		offset-=e.dir*(6+5*(1-wind))
	elif strike_frame:
		var amount=sin(clampf(attack_time/0.32,0,1)*PI)
		offset+=e.dir*(8+e.r*0.35)*amount
	if e.flash>0:offset-=e.dir*4*clampf(e.flash/0.13,0,1)
	var pose="wind" if e.state=="wind" else "run" if moving>0.15 else "idle"
	var tex=Data.enemy_pose(e.id,e.phase,strike_frame,pose,floori(gait/PI)%2)
	return actor_layout(tex,e.pos+offset,body,origin,tint,e.dir.x<0)

func familiar_visual_layout(origin:Vector2) -> Dictionary:
	if familiar.is_empty():return {}
	var pet_art=Data.scenery_texture(familiar)
	if pet_art==null:return {}
	var pos=p.pos+Vector2.from_angle(time*2.1)*48+Vector2(0,-8+sin(time*5)*4)
	var size=Vector2(pet_art.get_size())*(30.0/maxf(pet_art.get_width(),pet_art.get_height()))
	var snapped=(origin+pos).round()-origin
	return contact_layout(pet_art,Rect2(snapped-size*0.5,size),false,Color.WHITE)

func draw_enemy_status(e:Dictionary):
	var base=e.pos+Vector2(0,-e.r*(2.64 if e.boss else 2.46)-6)
	if e.variant!="":
		draw_arc(e.pos,e.r+5,0,TAU,26,Color(Data.catalog.variants[e.variant].color),1.5,true)
	if e.stagger>0:
		for i in range(3):
			var point=base+Vector2.from_angle(time*4+TAU*i/3)*8
			draw_circle(point,2.4,PALE)
	if e.get("edrik_mark",0.0)>time:draw_arc(e.pos,e.r+8,0,TAU,24,Color("#d8bb70"),2,true)
	if e.transition>0:draw_arc(e.pos,e.r+16,0,TAU,36,Color("#d0c3ff"),3,true)
	if e.hp<e.maxhp or e.boss:
		draw_rect(Rect2(base+Vector2(-e.r,0),Vector2(e.r*2,5)),Color("#121713dd"))
		draw_rect(Rect2(base+Vector2(-e.r,0),Vector2(e.r*2*clampf(e.hp/e.maxhp,0,1),5)),Color("#b85d4f"))
		if e.posture>0:draw_rect(Rect2(base+Vector2(-e.r,6),Vector2(e.r*2*clampf(float(e.posture)/(130 if e.boss else 45+e.r*0.9),0,1),2)),PALE)

func draw_telegraph(e:Dictionary):
	var pattern:String=e.get("pattern",Data.catalog.monsters[e.id].attack)
	var wind_color=Color("#b3d58d") if pattern=="venom" else Color("#d3b1f3") if pattern in ["orb","volley","rings"] else Color("#f29b79")
	var progress=1-clampf(e.wind/maxf(0.01,e.get("wind_total",1.15 if e.boss else 0.5)),0,1)
	var end:Vector2=e.target
	var aim:Vector2=e.get("attack_dir",(end-e.pos).normalized())
	if pattern in ["orb","venom","volley"]:
		var angles=[-0.42,-0.21,0.0,0.21,0.42] if pattern=="volley" else [-0.24,0.0,0.24] if e.id=="nightveil" else [0.0]
		for angle in angles:
			var tip=e.pos+aim.rotated(angle)*maxf(100,e.pos.distance_to(end))
			draw_line(e.pos,tip,CombatVisuals.alpha(wind_color,0.24),12,true)
			draw_line(e.pos,tip,CombatVisuals.alpha(wind_color,0.8),2,true)
		draw_arc(end,43 if pattern=="venom" else 18,0,TAU,24,CombatVisuals.alpha(wind_color,0.85),2,true)
		return
	if pattern in ["charge","pounce"]:
		var width=42.0 if pattern=="charge" else e.get("attack_radius",52.0)
		draw_line(e.pos,end,CombatVisuals.alpha(wind_color,0.16),width*2,true)
		draw_line(e.pos,end,CombatVisuals.alpha(wind_color,0.85),3,true)
	if pattern=="secret":
		match e.id:
			"eclipse":
				for i in range(4+2*int(e.phase==3)):
					var ray=aim.rotated(TAU*i/(4+2*int(e.phase==3)))
					draw_line(e.pos,e.pos+ray*325,Color("#d9b2ef88"),3,true)
				if e.phase>=2:draw_arc(end,82,0,TAU,48,Color("#d9b2ef88"),12,true)
			"mourner":
				for i in range(2+int(e.phase==3)):draw_arc(e.pos,75+i*80,0,TAU,48,Color("#d9b2ef88"),12,true)
			"slagwyrm":
				for i in range(2+e.phase):draw_arc(end+Vector2.from_angle(i*2.1)*(0 if i==0 else 95),55,0,TAU,32,Color("#f29b7988"),3,true)
		return
	if pattern=="rings":
		for i in range(2+int(e.phase>=3)):
			draw_arc(end,60+i*65,0,TAU,48,CombatVisuals.alpha(wind_color,0.7),12,true)
		return
	var radius:float=e.get("attack_radius",154.0+22*(e.phase-1) if e.boss else maxf(30,e.r+22))
	draw_circle(end,radius,CombatVisuals.alpha(wind_color,0.13))
	draw_arc(end,radius,0,TAU,48,CombatVisuals.alpha(wind_color,0.68),1.5,true)
	draw_arc(end,radius,0,TAU*progress,48,CombatVisuals.alpha(wind_color,0.97),3,true)
	if pattern=="eruption":
		for i in range(1,3):draw_arc(end+Vector2.from_angle(i*2.1)*74,radius,0,TAU,32,CombatVisuals.alpha(wind_color,0.66),2,true)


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
			var tone=0.9 # continuous tile lighting; avoid a checkerboard on seamless pixel tiles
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
		var pos:Vector2=prop.pos
		var art_id=PROP_ART.get(contract.biome,PROP_ART.forest)[int(prop.style)%3]
		var tex=Data.scenery_texture(art_id)
		if tex!=null:
			var tall=art_id in ["pine","deadTree","willow","snowpine","charred","column"]
			var height=prop.r*(2.8 if tall else 1.9 if art_id in ["ruin","ice","obsidian"] else 1.4)
			var width=minf(prop.r*2.35,height*float(tex.get_width())/tex.get_height())
			height=width*float(tex.get_height())/tex.get_width()
			var layout=contact_layout(tex,Rect2(pos+Vector2(-width/2,-height+prop.r*0.34),Vector2(width,height)),false,Color.WHITE)
			actor_shadow(layout,half-camera,0.82)
			draw_actor_layout(layout)
		else:
			draw_circle(pos,prop.r,Color("#344b3e"))
	if mode_kind=="escort":
		draw_line(Vector2(-485,0),Vector2(485,0),Color("#baa07844"),42)
		draw_arc(Vector2(410,0),38,0,TAU,36,Color("#a6d2a1"),3)
		draw_line(Vector2(410,0),Vector2(410,-60),PALE,3)
		draw_colored_polygon(PackedVector2Array([Vector2(412,-60),Vector2(447,-49),Vector2(412,-32)]),Color("#719c78"))
		draw_wagon()
	elif mode_kind=="siege":
		for i in range(2):
			draw_circle(war_points[i],88,Color(0.75,0.63,0.32,0.12))
			draw_arc(war_points[i],88,0,TAU,42,Color("#9bd097") if i<war_stage else PALE,4)
			if i==war_stage:draw_arc(war_points[i],77,0,TAU*war_charge/8,38,Color("#e1c076"),5)
	elif mode_kind=="defense":
		draw_circle(Vector2.ZERO,70,Color("#83634a"))
		draw_arc(Vector2.ZERO,80,0,TAU*war_integrity/war_max_integrity,48,Color("#a7d27f"),5)
	for s in sites:
		if s.used or not view.has_point(s.pos):
			continue
		var object_id={"chest":"chest","cursed":"chest","cache":"crates","shrine":"shrine","lunar":"altar","world_boss":"altar","event":"altar","story":"shrine","secret":"altar","ruin":"ruin","fragment":"shrine"}.get(s.type,"")
		var tex=Data.scenery_texture(object_id)
		draw_circle(s.pos,22,Color("#171b1bba"))
		draw_arc(s.pos,24,0,TAU,32,Color("#ba79b4") if s.type=="cursed" else PALE,2)
		if tex!=null:
			sprite_at(tex,s.pos,45)
		else:
			var icon=Data.art_texture("site:"+s.type)
			if icon!=null:draw_texture_rect(icon,Rect2(s.pos-Vector2.ONE*17,Vector2.ONE*34),false)
		if s.pos.distance_to(p.pos)<75:
			draw_string(font,s.pos+Vector2(-39,-42),"G / LB · usar",HORIZONTAL_ALIGNMENT_LEFT,-1,14,PALE)
	for g in gems:
		if view.has_point(g.pos):
			draw_circle(g.pos,4,Color("#99d6ba"))
	# Telegraphs and surface effects remain beneath bodies; actual actor feet are depth sorted.
	for ring in rings:
		if view.grow(ring.r).has_point(ring.pos):fx.draw_ring(self,ring)
	for hazard in hazards:
		if view.grow(hazard.r).has_point(hazard.pos):
			var warning=Color("#b3d58d") if hazard.get("kind","")=="venom" else Color("#f29b79") if hazard.get("kind","")=="fire" else Color("#e5a5df")
			if not hazard.get("annulus",false):draw_circle(hazard.pos,hazard.r,Color(0.8,0.2,0.6,0.15))
			draw_arc(hazard.pos,hazard.r,0,TAU,42,CombatVisuals.alpha(warning,0.83),14 if hazard.get("annulus",false) else 2,true)
	if not active_event.is_empty() and active_event.kind=="caravan":
		draw_arc(active_event.pos,125,0,TAU,48,Color("#e6cf92"),3,true)
	var origin=half-camera
	var visible_actors:Array=[]
	for e in enemies:
		if not view.has_point(e.pos) or e.dead:continue
		if e.state=="wind":draw_telegraph(e)
		var layout=enemy_visual_layout(e,origin)
		actor_shadow(layout,origin)
		visible_actors.append({"y":layout.foot.y,"e":e,"layout":layout})
	var hero_layout=hero_visual_layout(origin)
	actor_shadow(hero_layout,origin)
	visible_actors.append({"y":hero_layout.foot.y,"e":{},"layout":hero_layout})
	# Familiar shares the same pose rectangle, shadow and depth sorting.
	var familiar_layout=familiar_visual_layout(origin)
	if not familiar_layout.is_empty():
		actor_shadow(familiar_layout,origin,0.82)
		visible_actors.append({"y":familiar_layout.foot.y,"e":{},"layout":familiar_layout})
	for dead in fx.deaths:
		if not view.has_point(dead.pos):continue
		var d=clampf(dead.life/dead.max,0,1)
		actor_sprite(Data.enemy_texture(dead.id,dead.phase),dead.pos,dead.height*(0.82+0.18*d),origin,Color(0.62,0.61,0.58,d*0.85),dead.flip,0.27*(1-d),Vector2(1.0,0.4+0.6*d))
	for trail in dash_trail:
		var face=facing_of(trail.dir)
		actor_sprite(Data.hero_pose(hero_id,face,"dash"),trail.pos,96,origin,Color(0.57,0.83,0.99,trail.life*1.35),trail.dir.x<0)
	visible_actors.sort_custom(func(a,b):return a.y<b.y)
	for actor in visible_actors:
		draw_actor_layout(actor.layout)
	for shot in missiles:
		if view.has_point(shot.pos):fx.draw_projectile(self,shot)
	if not familiar_layout.is_empty():
		var pet_glow=Color(Data.catalog.familiars[familiar].color)
		draw_arc(familiar_layout.foot,10,0,TAU,22,CombatVisuals.alpha(pet_glow,0.32),1,true)
	for b in bolts:
		draw_line(b.a,b.b,Color("#76b7f33d"),13,true)
		draw_line(b.a,b.b,Color("#8cbbe9"),5,true)
		draw_line(b.a,b.b,Color("#f4edff"),1.8,true)
	for stake in stakes:
		draw_circle(stake.pos,16,Color("#7cb0bf38"))
		draw_line(stake.pos,stake.pos+Vector2(0,-28),Color("#d5ecf4"),5,true)
		draw_circle(stake.pos+Vector2(0,-28),5,Color("#d5ecf4"))
	fx.draw_sweep(self,p.pos,edrik_visual_reach if hero_id=="edrik" and edrik_visual_reach>0 else p.range+(40 if fx.action_tag!="light" else 0),weapon,hero_id,combo)
	fx.draw_guard(self,p.pos,direction,guarding,shield>0,guard_time,time)
	fx.draw_particles(self,view)
	for actor in visible_actors:
		if not actor.e.is_empty():draw_enemy_status(actor.e)
	for n in hit_numbers:
		var c=n.color
		c.a=minf(1,n.life*3)
		draw_string(font,n.pos,str(n.value),HORIZONTAL_ALIGNMENT_CENTER,-1,16,c)
	draw_set_transform(Vector2.ZERO)

func escort_tick(dt:float):
	cart_moving=false
	if time>=contract.time:
		finish(false)
		return
	for e in war_units:
		if not e.dead and e.stagger<=0 and e.pos.distance_to(cart)<60+e.r:
			war_integrity=maxf(0,war_integrity-2.8*dt)
	if war_integrity<=0:
		finish(false)
		return
	if war_stage==1:
		if war_units.all(func(e):return e.dead):
			war_stage=0
			war_integrity=minf(war_max_integrity,war_integrity+10)
			notice.emit("Emboscada repelida · segue a carroça")
		return
	if p.pos.distance_to(cart)>145:return
	cart_moving=true
	var target=[-155,155,410][war_wave]
	cart.x=minf(target,cart.x+29*dt)
	if cart.x<target:return
	if war_wave==2:
		war_done=true
		finish(true)
		return
	war_wave+=1
	war_stage=1
	war_units=[]
	for i in range(3+war_wave+int(escort.risk)):
		var angle=TAU*i/(3+war_wave+int(escort.risk))
		var id=["husk","wolf","knight" if escort.risk>=2 else "husk"][i%3]
		var e=spawn(id,cart+Vector2.from_angle(angle)*175)
		e.role="raider"
		war_units.append(e)
	notice.emit("EMBOSCADA · %d/2"%war_wave)

func oath_metrics() -> Dictionary:
	return {"sites":opened,"kills":kills,"elite":slain.get(contract.elite,0),"defense":reflexes,"breaks":breaks}

func oath_status() -> String:
	if oath.is_empty():return ""
	var values=oath_metrics()
	var parts=[]
	var labels={"sites":"locais","kills":"abates","elite":"sentinela","defense":"defesas","breaks":"rupturas"}
	for k in oath.tasks:parts.append("%d/%d %s"%[mini(int(values[k]),int(oath.tasks[k])),oath.tasks[k],labels[k]])
	return "Juramento · "+" · ".join(parts)

func oath_powers(dt:float):
	chain_cd=maxf(0,chain_cd-dt)
	stake_cd=maxf(0,stake_cd-dt)
	vow_cd=maxf(0,vow_cd-dt)
	var n=int(up.get("chain",0))
	if n>0 and chain_cd<=0:
		chain_cd=2.0
		var used=[]
		var origin=p.pos
		var evolved=up.has("stormcrown")
		for i in range(2+n+2*int(evolved)):
			var next={}
			var best=pow(250 if i==0 else 180,2)
			for e in enemies:
				if e.dead or e.transition>0 or e.uid in used:continue
				var distance=e.pos.distance_squared_to(origin)
				if distance<best and line_of_sight(origin,e.pos) and line_of_sight(p.pos,e.pos):
					best=distance
					next=e
			if next.is_empty():break
			used.append(next.uid)
			bolts.append({"a":origin,"b":next.pos,"life":0.22})
			origin=next.pos
			strike(next,(27+n*9)*pow(0.82,i)*(1.35 if evolved else 1.0),"arcane",9)
			if evolved and not next.boss:next.stagger=maxf(next.stagger,0.35)
			if run_done:return
	n=int(up.get("stake",0))
	if n>0 and stake_cd<=0:
		stake_cd=2.1 if up.has("thornfort") else 4.8
		if stakes.size()>=(3 if up.has("thornfort") else 1):stakes.pop_front()
		stakes.append({"pos":p.pos,"life":5.0,"tick":0.0})
	for stake in stakes:
		stake.life-=dt
		stake.tick-=dt
		if stake.tick<=0:
			stake.tick=1.0
			var radius=100+n*9+(30 if up.has("thornfort") else 0)
			rings.append({"pos":stake.pos,"r":radius,"life":0.5,"max":0.5,"color":Color("#c2d8fa"),"kind":"salt"})
			if not auto_sim:fx.pulse(stake.pos,radius,"salt",Color("#c2d8fa"))
			for e in enemies.duplicate():
				if not e.dead and e.pos.distance_to(stake.pos)<radius and line_of_sight(stake.pos,e.pos):
					strike(e,(15+n*8)*(1.25 if up.has("thornfort") else 1.0),"salt",22 if up.has("thornfort") else 12)
					if run_done:return
	stakes=stakes.filter(func(stake):return stake.life>0)
	n=int(up.get("vow",0))
	if n>0 and vow_cd<=0 and (reflexes>last_reaction or (up.has("revenge") and counters>last_counter)):
		vow_cd=0.8
		pulse(120+n*10+(35 if up.has("revenge") else 0),(25+n*13)*(1.4 if up.has("revenge") else 1.0),"steel",30,PALE)
		if up.has("revenge"):shield=maxf(shield,1.2)
	last_reaction=reflexes
	last_counter=counters

func install_story():
	for id in Data.catalog.stories:
		if Data.catalog.stories[id].contract==contract_id and not Save.profile.legacy.choices.has(id):
			sites.append({"pos":Vector2(-125,0),"type":"story","id":id,"used":false})
	place_secret()

func place_secret():
	for id in Data.catalog.secretBosses:
		var d=Data.catalog.secretBosses[id]
		if d.contract!=contract_id or not Save.profile.legacy.choices.has(d.story) or sites.any(func(site):return site.type=="secret"):continue
		var pos=Vector2(650,350)
		if dungeon():
			pos=rooms[5].pos+Vector2(100,100)
		elif not clear_at(pos,45):
			for i in range(16):
				pos=Vector2.from_angle(i*TAU/16)*720
				if clear_at(pos,45):break
		if clear_at(pos,45):sites.append({"pos":pos,"type":"secret","id":id,"used":false})
		if not dungeon():
			# Reliable access to two ritual keys, independently of random chest layout.
			add_special_site("chest",Vector2(280,280))
			add_special_site("chest",Vector2(420,-260))

func story_choose(id:String) -> bool:
	if story_site.is_empty():return false
	if not Save.choose_story(story_site.id,id):
		return false
	story_site.used=true
	opened+=1
	explored+=1
	frontier_count+=1
	run_notes.append(Data.catalog.stories[story_site.id].title+" · decisão registrada")
	place_secret()
	story_site={}
	paused=false
	return true

func activate_secret(site:Dictionary):
	if boss_spawned or secret_active!="" or not active_event.is_empty() or not frontier_event.is_empty():
		notice.emit("O santuário está selado enquanto outro desafio está ativo")
		return
	if (dungeon() and seals<2) or (not dungeon() and sites.filter(func(s):return s.type=="chest" and s.used).size()<2):
		notice.emit("São necessários dois selos" if dungeon() else "A pedra pede dois baús abertos")
		return
	var id=site.id
	var origin=site.pos
	var found=false
	for i in range(16):
		var pos=origin+Vector2.from_angle(i*TAU/16)*125
		if clear_at(pos,float(Data.catalog.monsters[id].r)) and line_of_sight(origin,pos):
			var e=spawn(id,pos)
			e.role="secret"
			found=true
			break
	if not found:
		notice.emit("Não há espaço para despertar o guardião")
		return
	site.used=true
	opened+=1
	explored+=1
	frontier_count+=1
	secret_active=id
	Save.profile.legacy.discovered[id]=true
	Save.persist()
	notice.emit("GUARDIÃO OCULTO · "+Data.catalog.monsters[id].name)

func start_frontier(site:Dictionary):
	var migration=site.type=="migration"
	var d=Data.catalog.frontierEvents.seMigration if migration else Data.catalog.frontierEvents.seRuin
	var guards=[]
	for i in range(int(d.count)):
		var id=Data.catalog.migrants[contract_id][i%2] if migration else pick_monster()
		var e=spawn_near(id,site.pos,0)
		e.role="frontier"
		guards.append(e)
	site.used=true
	opened+=1
	explored+=1
	frontier_count+=1
	frontier_event={"guards":guards,"until":time+32,"data":d,"migration":migration}
	notice.emit("Investigação · derrota os guardiões em 32 s")

func update_frontier():
	if frontier_event.is_empty():return
	if time>frontier_event.until:
		for e in frontier_event.guards:e.role="contract"
		frontier_event={}
		notice.emit("O encontro foi perdido")
	elif frontier_event.guards.all(func(e):return e.dead):
		var d=frontier_event.data
		marks+=d.marks
		loot[d.mat]+=3
		if d.rarity!=null:award_gear(d.rarity)
		migration_won=migration_won or frontier_event.migration
		run_notes.append(d.label)
		notice.emit(d.label)
		frontier_event={}

func secret_pattern(e:Dictionary):
	var delta:Vector2=e.get("attack_dir",(p.pos-e.pos).normalized())
	match e.id:
		"eclipse":
			for i in range(4+2*int(e.phase==3)):
				missiles.append({"pos":e.pos,"vel":delta.rotated(TAU*i/(4+2*int(e.phase==3)))*310,"life":1.7,"enemy":true,"damage":e.damage,"kind":"salt"})
			if e.phase>=2:hazards.append({"pos":e.target,"r":82.0,"life":0.6,"damage":e.damage,"annulus":true,"owner":e.uid})
		"mourner":
			for i in range(2+int(e.phase==3)):
				hazards.append({"pos":e.pos,"r":75.0+i*80.0,"life":0.45+i*0.35,"damage":e.damage,"annulus":true,"owner":e.uid})
		"slagwyrm":
			for i in range(2+e.phase):
				hazards.append({"pos":e.target+Vector2.from_angle(i*2.1)*(0 if i==0 else 95),"r":55.0,"life":0.65+i*0.2,"damage":e.damage*0.8,"owner":e.uid})

func draw_wagon():
	draw_circle(cart+Vector2(0,10),38,Color("#101512b0"))
	draw_rect(Rect2(cart+Vector2(-34,-27),Vector2(65,34)),Color("#795a37"))
	draw_colored_polygon(PackedVector2Array([cart+Vector2(-38,-27),cart+Vector2(-26,-44),cart+Vector2(22,-44),cart+Vector2(34,-27)]),Color("#c6aa82"))
	for x in range(-22,30,12):draw_line(cart+Vector2(x,-26),cart+Vector2(x,6),Color("#bba078"),2)
	for x in [-23,23]:
		var hub=cart+Vector2(x,10)
		draw_circle(hub,12,Color("#b9a171"))
		draw_circle(hub,9,Color("#302921"))
		for i in range(4):
			draw_line(hub,hub+Vector2.from_angle(i*TAU/4+cart.x/12)*10,Color("#a78a57"),2)
	draw_line(cart+Vector2(30,-3),cart+Vector2(54,-4),Color("#b09a73"),4)
	var stride=sin(cart.x*0.15)*6 if cart_moving else 0.0
	for i in range(4):
		var x=50+i*7
		draw_line(cart+Vector2(x,-7),cart+Vector2(x+stride*(-1 if i%2 else 1),14),Color("#95806c"),4)
	draw_rect(Rect2(cart+Vector2(46,-19),Vector2(30,15)),Color("#8a7761"))
	draw_line(cart+Vector2(67,-11),cart+Vector2(80,-30),Color("#a18d73"),12)
	draw_circle(cart+Vector2(83,-28),8,Color("#b39b79"))
	draw_line(cart+Vector2(80,-35),cart+Vector2(76,-44),Color("#b39b79"),4)
	draw_line(cart+Vector2(85,-35),cart+Vector2(88,-44),Color("#b39b79"),4)
	draw_rect(Rect2(cart+Vector2(-36,-58),Vector2(72,8)),Color("#1e2720"))
	draw_rect(Rect2(cart+Vector2(-35,-57),Vector2(70*war_integrity/war_max_integrity,6)),Color("#9bd194") if war_integrity/war_max_integrity>0.35 else Color("#d97c62"))
