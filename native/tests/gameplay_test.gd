extends Node
# Input-driven deterministic gameplay. No HP injection, enemy deletion, direct damage, or teleportation.
const World=preload("res://scripts/arena.gd")
const DT=1.0/30.0
var results=[]
var failures=0
var check_count=0

class FixtureCloud extends "res://scripts/cloud.gd":
	var replies=[]
	var calls=[]
	func request(url:String,method:int=HTTPClient.METHOD_GET,headers:PackedStringArray=[],body:String="") -> Dictionary:
		calls.append({"url":url,"method":method,"headers":headers,"body":body})
		return replies.pop_front() if not replies.is_empty() else {"status":0}

func check(condition: bool,label: String):
	check_count+=1
	if not condition:
		failures+=1
		printerr("FAIL ",label)
	else:print("PASS ",label)

func _ready():
	call_deferred("run")

func choose(w):
	var priorities=["regen","vigor","blade","tempo","reach","ward","ember","rune","heavy","bolt","swift","crit","potion","magnet","venom","chain","stake","vow","ascension"]
	if w.contract_id=="ash":priorities=["regen","ward","vigor","reach","tempo","bolt","blade","heavy","chain","stake","rune","swift","crit","potion","magnet","venom","ember","vow","ascension"]
	var best=w.selected_options[0]
	var score=-100
	for option in w.selected_options:
		var n=100 if option.has("req") else 30-priorities.find(option.id)
		if option.id=="potion" and w.p.hp<w.p.maxhp*0.6:n+=15
		if n>score:
			best=option
			score=n
	w.select_upgrade(best.id)

func route(w,goal: Vector2) -> Vector2:
	if not w.dungeon() or w.walkable_line(w.p.pos,goal,16):return (goal-w.p.pos).normalized()
	var start=w.tile_at(w.p.pos)
	var dest=w.tile_at(goal)
	var queue=[dest]
	var dist={dest:0}
	var i=0
	while i<queue.size():
		var pos=queue[i]
		i+=1
		if pos==start:break
		for delta in [Vector2i.RIGHT,Vector2i.LEFT,Vector2i.UP,Vector2i.DOWN]:
			var next=pos+delta
			if w.floor_cells.has(next) and not dist.has(next):
				dist[next]=dist[pos]+1
				queue.append(next)
	var best=int(dist.get(start,99999))
	var target=start
	for delta in [Vector2i.RIGHT,Vector2i.LEFT,Vector2i.UP,Vector2i.DOWN]:
		var next=start+delta
		if int(dist.get(next,99999))<best:
			best=dist[next]
			target=next
	var wp=Vector2(target)*w.TILE
	if target.x!=start.x and absf(w.p.pos.y-start.y*w.TILE)>13:
		wp=Vector2(w.p.pos.x,start.y*w.TILE)
	elif target.y!=start.y and absf(w.p.pos.x-start.x*w.TILE)>13:
		wp=Vector2(start.x*w.TILE,w.p.pos.y)
	return (wp-w.p.pos).normalized()

func decisions(w,frame: int) -> Array:
	var pos=w.p.pos
	var target=w.nearest(900)
	var boss={}
	for e in w.enemies:
		if e.boss and not e.dead and e.role=="contract":
			boss=e
			break
	var movement=Vector2.ZERO
	var action={}
	var nearest_distance=pos.distance_to(target.pos) if not target.is_empty() else INF
	var danger=false
	for e in w.enemies:
		if not e.dead and e.state=="wind" and e.wind<0.20 and pos.distance_to(e.target)<(190 if e.boss else e.r+36):
			danger=true
			if w.dash_clock<=0:
				movement=(pos-e.target).normalized()
				if movement.length()<0.1:movement=Vector2.from_angle(frame*0.1)
				action.dash=true
			else:
				movement=(e.pos-pos).normalized()
				action.guard=true
			break
	if not danger:
		var goal=Vector2.INF
		if w.mode_kind=="siege" and w.war_stage<2:
			goal=w.war_points[w.war_stage]
		elif w.mode_kind=="escort":
			goal=target.pos if w.war_stage==1 and not target.is_empty() else w.cart+Vector2(30,0)
		elif w.mode_kind=="defense":
			goal=target.pos if not target.is_empty() else Vector2.ZERO
		elif w.dungeon():
			if w.boss_down:
				for site in w.sites:
					if site.type=="stairs" and not site.used:
						goal=site.pos
						break
			elif not boss.is_empty():
				goal=boss.pos
			else:
				# Prioritize nearest unfinished seal; visit all required rooms on foot.
				var best=INF
				for room in w.rooms:
					if room.done or (room.type!="seal" and not (room.type=="boss" and w.seals>=3)):continue
					var score=pos.distance_to(room.pos)
					if score<best:
						best=score
						goal=room.pos
				if not target.is_empty() and nearest_distance<280:goal=target.pos
		else:
			if not boss.is_empty():
				goal=boss.pos
			elif not target.is_empty():
				goal=target.pos
			else:
				goal=Vector2.from_angle(frame*0.006)*350
			if boss.is_empty() and nearest_distance>75:
				var best=190.0
				for gem in w.gems:
					if pos.distance_to(gem.pos)<best:
						best=pos.distance_to(gem.pos)
						goal=gem.pos
		if goal!=Vector2.INF:
			var delta=goal-pos
			movement=route(w,goal) if delta.length()>42 else Vector2.ZERO
		if not boss.is_empty() and pos.distance_to(boss.pos)<85:
			movement=(pos-boss.pos).normalized()
		elif nearest_distance<48:
			movement=(pos-target.pos).normalized()
		for site in w.sites:
			if not site.used and site.type in ["chest","herb","shrine","stairs"] and pos.distance_to(site.pos)<66:
				action.interact=true
		if w.dungeon() and w.boss_down and goal!=Vector2.INF and pos.distance_to(goal)<65:action.interact=true
	# All combat actions use the same runtime path as keyboard/gamepad.
	if nearest_distance<165:
		action.heavy=true
		action.rune=true
		action.skill=true
	if w.p.hp<w.p.maxhp*0.60:action.heal=true
	# Escape local crowd or obstacle stall without teleporting.
	if movement.length()>0 and not w.clear_at(pos+movement*25):
		for i in range(1,9):
			var alternative=movement.rotated(i*PI/4)
			if w.clear_at(pos+alternative*25):
				movement=alternative
				break
	return [movement,action]

func play_case(id: String, hero_id: String, seed_number: int, deep: bool=false, mode: String="contract",limit: int=420):
	Save.reset()
	Save.refresh()
	# Starting gear and attributes remain legitimate. Secret heroes use known prior unlock flags.
	if hero_id in ["naira","varek"]:Save.profile.legado.heroes.append(hero_id)
	Save.profile.character=hero_id
	if id=="ash":
		# Prepare using starting bag, through the normal crafting system.
		if Save.craft("salt"):Save.profile.loadout.oil="salt"
		if Save.craft("potion"):Save.profile.loadout.potion=true
	if mode in ["siege","defense"]:
		Save.profile.war.enabled=true
		Save.profile.war.threat=70
	if mode=="depths":Save.profile.endgame.unlocked=1
	if mode=="ancestral":
		Save.profile.endgame.unlocked=1
		Save.profile.endgame.tier=1
		Save.profile.endgame.ancestor="antlerking"
	var w=World.new()
	w.auto_sim=true
	get_tree().root.add_child(w)
	w.begin(id,hero_id,deep,mode=="finale",seed_number,mode)
	var stamp=Time.get_ticks_msec()
	var frame=0
	var invalid=false
	while not w.run_done and frame<limit*30:
		if w.pending:choose(w)
		var data=decisions(w,frame)
		w.step(DT,data[0],data[1])
		frame+=1
		if not w.p.pos.is_finite() or not is_finite(w.p.hp) or not w.clear_at(w.p.pos) or w.p.hp<0 or w.p.hp>w.p.maxhp+0.01:
			invalid=true
			break
		if frame%300==0:
			# Catch frozen/faulted logic and invalid enemies while preserving ordinary actions.
			if w.enemies.any(func(e):return not e.pos.is_finite() or not is_finite(e.hp)) or w.enemies.size()>230:
				invalid=true
				break
	if not w.run_done:w.finish(false)
	var result={"region":id,"hero":hero_id,"mode":mode,"deep":deep,"seed":seed_number,"time":snappedf(w.time,0.1),"kills":w.kills,"level":w.level,"floor":w.floor_num,"seals":w.seals,"waves":w.waves,"won":w.outcome_win,"hp":snappedf(w.p.hp,0.1),"damage_dealt":snappedf(w.damage_dealt,0.1),"health_lost":snappedf(w.health_lost,0.1),"ms":Time.get_ticks_msec()-stamp,"steps":w.sim_steps,"invalid":invalid}
	print("SIM ",JSON.stringify(result))
	check(not invalid and w.sim_steps>0 and Save.profile.runs==1,"gameplay invariant "+id+" "+hero_id+" "+mode)
	if mode=="contract":check(w.outcome_win,"contract completed by input bot "+id+(" descent" if deep else ""))
	if mode=="endless":check(w.waves>=2,"endless at least 2 boss waves")
	if mode=="ancestral":check(w.outcome_win and "antler" in Save.profile.endgame.owned,"ancestral victory and mythic reward")
	if mode=="finale":check(w.outcome_win,"finale beaten by input bot")
	if mode=="siege":check(w.outcome_win and Save.profile.war.regions[id].claimed,"siege conquered by input bot")
	if mode=="escort":check(w.outcome_win and Save.profile.trade.deliveries==1 and Save.profile.wins==0,"escort delivered and isolated")
	if mode=="depths":check(w.outcome_win and Save.profile.depths.clears[id]==1 and Save.profile.wins==0,"trial completed and isolated")
	if mode=="defense":check(w.outcome_win and Save.profile.war.defenses==1 and not Save.profile.war.supplyBroken,"defense completed by input bot")
	results.append(result)
	w.queue_free()
	await get_tree().process_frame

func mechanics():
	Save.reset()
	Save.refresh()
	# Non-gameplay unit checks: force profile setup, never claim this is a played victory.
	var raw=Data.catalog.defaultProfile.duplicate(true)
	raw.gear[0].forge={"bad":1}
	raw.gear[0].affixes=["brutal","brutal","sturdy",null]
	raw.gear[0].id="g50"
	raw.gearSeq=1
	raw.contracts.forest={"wins":"bad","best":null,"runs":{}}
	raw.legado.weapons.future={}
	raw.night.bosses.future={}
	raw.settlement.buildings.future={}
	raw.legado.daily.key="not-a-date"
	var restored=Save.normalize(raw)
	check(not restored.is_empty() and restored.gearSeq>=50 and restored.gear[0].forge==0 and restored.gear[0].affixes==["brutal"],"bad import numbers, gear IDs, affix slot, unknown fields")
	Save.profile=restored
	Save.refresh()
	check(Save.profile.legado.weapons.has("future") and Save.valid_date(Save.profile.legado.daily.key),"future save fields retained, invalid challenge key repaired")
	Save.reset()
	Save.refresh()
	# Real filesystem round-trip in a uniquely named QA path, never the player's profile.
	var root="user://qa-%d"%Time.get_ticks_usec()
	var primary=root+".json"
	var backup=root+".backup.json"
	Save.profile.marks=81
	check(Save.persist_to(primary,backup),"actual filesystem initial save")
	Save.profile.marks=84
	check(Save.persist_to(primary,backup) and FileAccess.file_exists(backup),"atomic replacement and backup")
	Save.reset()
	Save.load_disk(primary,backup)
	check(Save.profile.marks==84,"actual filesystem reload")
	var f=FileAccess.open(primary,FileAccess.WRITE)
	f.store_string("{")
	f.close()
	Save.reset()
	Save.load_disk(primary,backup)
	check(Save.profile.marks==81,"corrupt primary recovered from backup")
	Save.profile.marks=91
	check(Save.persist_to(primary,backup) and JSON.parse_string(FileAccess.get_file_as_string(backup)).marks==81,"preserve valid backup after recovery")
	for file in [primary,backup,primary+".tmp"]:
		if FileAccess.file_exists(file):DirAccess.remove_absolute(file)
	Save.reset()
	Save.refresh()
	check(Save.learn_talent("edrik","edge") and not Save.learn_talent("edrik","sweep"),"talent cost and prerequisites")
	Save.profile.mastery.edrik.earned=4
	Save.profile.mastery.edrik.points=3
	check(Save.learn_talent("edrik","sweep") and Save.learn_talent("edrik","oath") and Save.spec("edrik","duelist"),"talents and specialization")
	Save.profile.marks=100
	for id in Save.profile.bag:Save.profile.bag[id]=30
	var gear=Save.owned("weapon")
	check(Save.forge(gear) and gear.forge==1 and Save.enchant(gear,"ember") and gear.enchant=={"id":"ember","level":1},"forge and enchant spend real materials")
	check(Save.build("forge") and Save.build("infirmary"),"village upgrades")
	var before=Save.profile.bag.resin
	var trade=Save.trade_info("resin")
	check(Save.exchange("resin",true) and Save.profile.bag.resin==before+1 and Save.trade_info("resin").left==trade.left-1,"market stock and purchase")
	check(Save.exchange("resin",false) and Save.profile.bag.resin==before,"market sale")
	Save.profile.war.regions.forest.claimed=true
	Save.profile.war.regions.forest.owner="iron"
	check(Save.build_post("forest") and Save.profile.war.regions.forest.post==1,"outpost repair and cost")
	Save.profile.settlement.faction="iron"
	Save.profile.settlement.rep.iron=15
	var w=World.new()
	w.auto_sim=true
	get_tree().root.add_child(w)
	w.begin("forest","edrik",false,false,22)
	check(w.p.damage>47 and w.p.skillAmp>=0.7 and w.p.potions>=3,"talent, spec, forge, village and faction stats in world")
	w.start_event("caravan",w.p.pos)
	w.update_events(15.1)
	check(w.events_won.get("caravan",0)==1,"caravan progress and event reward")
	var e=w.spawn("rootlord",w.p.pos+Vector2(80,0));e.role="world"
	for i in range(3):
		e.transition=0
		w.strike(e,100000,"fire")
	check(not w.run_done and w.world_slain.get("rootlord",0)==1,"optional world boss not confused with contract boss")
	w.opened=3
	w.finish(false)
	check(Save.profile.campaign.lament.step==1,"quest chain settlement once")
	check(Save.profile.settlement.cycle.event and Save.profile.settlement.cycle.boss,"world event and boss persisted on settlement")
	Save.profile.settlement.cycle.regions=["forest","ruins"]
	Save.profile.settlement.cycle.dungeon=true
	check(Save.seal_ending("iron"),"campaign ending unlocks locally")
	Save.profile.settlement.cycle.endgame=true
	check(Save.prestige() and Save.profile.settlement.rank==1 and Save.profile.settlement.history==["iron"],"prestige retains ending")
	w.queue_free()
	await get_tree().process_frame
	Save.reset()
	Save.refresh()
	Save.profile.night.enabled=true
	Save.profile.night.turn=3
	var lunar=World.new()
	lunar.auto_sim=true
	get_tree().root.add_child(lunar)
	lunar.begin("forest","edrik",false,false,44)
	check(lunar.sites.any(func(site):return site.type=="lunar"),"eclipse creates lunar altar")
	var l=lunar.spawn("redharbinger",lunar.p.pos+Vector2(80,0));l.role="lunar"
	for i in range(3):
		l.transition=0
		lunar.strike(l,100000,"venom")
	lunar.finish(false)
	check(Save.unlocked("varek") and Save.profile.night.bosses.redharbinger==1,"native lunar fight unlocks Varek without web")
	lunar.queue_free()
	await get_tree().process_frame
	Save.reset()
	Save.refresh()
	Save.profile.endgame.unlocked=2
	Save.profile.endgame.tier=2
	Save.profile.endgame.curses=["fury","frailty"]
	var end=World.new()
	end.auto_sim=true
	get_tree().root.add_child(end)
	end.begin("forest","orun",false,false,65,"endless")
	var b=end.spawn("boss",Vector2(55,0));b.role="contract"
	check(end.enemy_hp>1.7 and end.enemy_damage>1.6 and end.p.maxhp<115,"difficulty and curses alter gameplay")
	for i in range(3):
		b.transition=0
		end.strike(b,100000,"salt")
	check(end.waves==1 and not end.run_done and end.next_boss>0,"endless wave survives boss defeat")
	end.finish(false)
	check(Save.profile.endgame.endless.waves==1 and Save.profile.wins==0,"endless stats isolated")
	end.queue_free()
	await get_tree().process_frame

func native3_mechanics():
	Save.reset()
	Save.refresh()
	check(not Save.escort_plan("forest").is_empty() and Save.escort_plan("ruins").is_empty(),"caravan route territory gating")
	Save.profile.war.regions.ruins.claimed=true
	Save.profile.war.regions.ruins.post=2
	Save.profile.war.regions.ruins.corruption=100
	check(Save.escort_plan("ruins").risk==3 and Save.escort_plan("ruins").post==2,"caravan risk and post integrity")
	var w=World.new()
	w.auto_sim=true
	add_child(w)
	w.begin("ruins","edrik",false,false,52,"escort")
	check(w.war_max_integrity==154 and w.escort.risk==3,"caravan max load scaled by post")
	var oldcart=w.cart
	w.p.pos=Vector2(0,0)
	w.escort_tick(2)
	check(w.cart==oldcart,"caravan waits for proximity")
	w.finish(false)
	check(Save.profile.war.turn==0 and Save.profile.trade.failures==0,"immediate withdrawal not a failed delivery")
	w.queue_free()
	await get_tree().process_frame
	var defeat=World.new()
	defeat.auto_sim=true
	add_child(defeat)
	defeat.begin("forest","edrik",false,false,53,"escort")
	defeat.war_integrity=0
	defeat.escort_tick(DT)
	check(defeat.run_done and not defeat.outcome_win and Save.profile.trade.failures==1,"destroyed cargo recorded once")
	defeat.finish(false)
	check(Save.profile.trade.failures==1 and Save.escort_plan("forest").is_empty(),"settlement idempotence and route cooldown")
	defeat.queue_free()
	await get_tree().process_frame
	Save.reset()
	Save.refresh()
	var mods=Save.depth_modifiers("crypt",42)
	check(mods.size()==2 and mods[0]!=mods[1] and mods==Save.depth_modifiers("crypt",42),"two deterministic distinct trial modifiers")
	Save.profile.oaths.done.scout=6
	var o=Save.oath_offer("scout")
	check(o.tier==3 and o.tasks.kills==32 and o.rarity=="epic","oath progression and grade III")
	Save.profile.oaths.done.scout=0
	Save.profile.oaths.active="scout"
	var story=World.new()
	story.auto_sim=true
	add_child(story)
	story.begin("forest","edrik",false,false,54)
	var site=story.sites.filter(func(s):return s.type=="story")[0]
	story.p.pos=site.pos
	story.interact()
	check(story.paused and story.story_site.id=="pilgrim","narrative interaction pauses simulation")
	story.story_choose("mercy")
	check(Save.profile.legacy.choices.pilgrim=="mercy" and not Save.choose_story("pilgrim","bargain"),"permanent choice saved; reversal refused")
	var secret=story.sites.filter(func(s):return s.type=="secret")[0]
	story.p.pos=secret.pos
	story.activate_secret(secret)
	check(story.secret_active=="","secret requires two chests")
	for chest in story.sites.filter(func(s):return s.type=="chest").slice(0,2):chest.used=true
	story.activate_secret(secret)
	check(story.secret_active=="eclipse" and Save.profile.legacy.discovered.eclipse,"secret activated via discovery gate")
	var boss=story.enemies.filter(func(e):return e.role=="secret")[0]
	boss.phase=3
	story.secret_pattern(boss)
	check(story.missiles.size()==6 and story.hazards.size()==1,"eclipse phase III special projectiles and ring")
	for i in range(3):
		boss.transition=0
		story.strike(boss,100000,"salt")
	check(not story.run_done and story.secrets_won==1 and story.gear_loot.any(func(g):return g.template=="dusk" and g.rarity=="legendary"),"optional boss yields legendary without ending contract")
	story.opened=3
	story.kills=18
	story.finish(false)
	check(Save.profile.oaths.done.scout==1 and Save.profile.oaths.active==null and Save.profile.bestiary.eclipse==1,"oath payout and secret persisted without contract win")
	story.finish(false)
	check(Save.profile.oaths.done.scout==1,"oath reward cannot duplicate")
	story.queue_free()
	await get_tree().process_frame
	Save.reset()
	Save.refresh()
	var raw=Save.profile.duplicate(true)
	raw.gear[0].enchant="ember"
	check(Save.normalize(raw).gear[0].enchant=={"id":"ember","level":1},"old native enchant migrates to web format")
	raw.gear[0].enchant={"id":"ember","level":3}
	check(Save.normalize(raw).gear[0].enchant.level==3,"web enchant retains all three levels")
	var f=Cloud.commit_body(JSON.stringify(raw),7,"2026-12-29T10:00:00Z","example")
	check(f.writes[0].currentDocument.updateTime=="2026-12-29T10:00:00Z" and f.writes[0].update.fields.revision.integerValue=="8" and f.writes[0].updateTransforms[0].setToServerValue=="REQUEST_TIME","cloud update uses revision, server timestamp and write precondition")
	check(Cloud.commit_body("{}",0,"","example").writes[0].currentDocument=={"exists":false},"cloud create cannot overwrite existing doc")
	check(Cloud.parse_query("/?state=a%2Bb&code=f%2Fg")=={"state":"a+b","code":"f/g"} and Cloud.random_urlsafe().length()==43,"OAuth state and PKCE URL-safe generation")
	Cloud.reset_preview()
	check(not Cloud.decode_remote({"fields":{"payload":{"stringValue":"{}"},"revision":{"integerValue":"1"}},"updateTime":"test"}),"invalid cloud payload rejected")
	check(Cloud.decode_remote({"fields":{"payload":{"stringValue":JSON.stringify(raw)},"revision":{"integerValue":"7"}},"updateTime":"test"}) and Cloud.remote_revision==7 and Cloud.remote.gear[0].enchant.level==3,"valid v7 remote profile decoded")
	Cloud.uid="simulated-account"
	var remote_marks=Cloud.remote.marks
	Save.profile.marks=77
	check(Cloud.download() and Save.profile.marks==remote_marks,"explicit cloud download replaces local after validation")
	Cloud.logout()
	check(Cloud.uid=="" and Cloud.remote_revision==-1 and not Cloud.download(),"logout clears account and prevents pull")
	var fixture=FixtureCloud.new()
	add_child(fixture)
	check(fixture.accept_session({"localId":"mock-user","idToken":"fixture-id","refreshToken":"fixture-refresh","expiresIn":"3600","email":"test@example.invalid"}),"mock Firebase session accepted")
	fixture.replies=[{"status":404}]
	await fixture.read_remote()
	check(fixture.remote_revision==0 and fixture.calls[-1].url.ends_with("/players/mock-user") and "Authorization: Bearer fixture-id" in fixture.calls[-1].headers,"cloud reads only signed-in user's doc")
	fixture.replies=[{"status":409}]
	await fixture.upload()
	check(fixture.remote_revision==-1 and fixture.calls[-1].method==HTTPClient.METHOD_POST and fixture.calls[-1].url.ends_with(":commit") and not fixture.busy,"concurrent update fails safely; refresh required")
	var count=fixture.calls.size()
	await fixture.upload()
	check(fixture.calls.size()==count,"cannot blindly retry conflicted upload")
	var doc={"fields":{"payload":{"stringValue":JSON.stringify(raw)},"revision":{"integerValue":"7"}},"updateTime":"test"}
	fixture.replies=[{"status":200,"data":doc}]
	await fixture.read_remote()
	fixture.expires_at=0
	doc=doc.duplicate(true)
	doc.fields.revision.integerValue="8"
	fixture.replies=[{"status":200,"data":{"user_id":"mock-user","id_token":"fixture-renewed","refresh_token":"fixture-refresh","expires_in":"3600"}},{"status":200},{"status":200,"data":doc}]
	await fixture.upload()
	check(fixture.remote_revision==8 and not fixture.busy and fixture.id_token=="fixture-renewed","refresh then commit and reload revised document")
	check(JSON.parse_string(fixture.calls[-2].body).writes[0].currentDocument.updateTime=="test","mock commit uses preview timestamp")
	fixture.logout()
	fixture.queue_free()
	await get_tree().process_frame

func secret_play_case():
	Save.reset()
	Save.refresh()
	var w=World.new()
	w.auto_sim=true
	add_child(w)
	w.begin("forest","edrik",false,false,2222)
	var invalid=false
	var story_choice=false
	var frame=0
	while not w.run_done and w.secrets_won==0 and frame<4500:
		if w.paused and not w.story_site.is_empty():
			w.story_choose("mercy")
			story_choice=true
		if w.pending:choose(w)
		var d=decisions(w,frame)
		var target=Vector2.INF
		var near=w.nearest(165)
		if not story_choice:
			for s in w.sites:
				if s.type=="story" and not s.used:target=s.pos
		elif w.secret_active=="":
			if w.sites.filter(func(s):return s.type=="chest" and s.used).size()<2:
				var distance=INF
				for s in w.sites:
					if s.type=="chest" and not s.used and s.pos.distance_to(w.p.pos)<distance:
						target=s.pos
						distance=s.pos.distance_to(w.p.pos)
			else:
				for s in w.sites:
					if s.type=="secret" and not s.used:target=s.pos
		else:
			for e in w.enemies:
				if e.role=="secret" and not e.dead and e.pos.distance_to(w.p.pos)>115:target=e.pos
		if target!=Vector2.INF and not d[1].get("dash",false) and not d[1].get("guard",false):
			var v=(target-w.p.pos).normalized()
			if w.p.pos.distance_to(target)<65 and w.secret_active=="":d[1].interact=true
			else:
				if not w.clear_at(w.p.pos+v*25):
					for i in range(1,9):
						var alt=v.rotated(i*PI/4)
						if w.clear_at(w.p.pos+alt*25):
							v=alt
							break
				d[0]=v
		if not near.is_empty():d[1].heavy=true;d[1].rune=true;d[1].skill=true
		w.step(DT,d[0],d[1])
		frame+=1
		if not w.p.pos.is_finite() or not w.clear_at(w.p.pos):invalid=true;break
	check(story_choice and w.secrets_won==1 and not w.run_done and not invalid,"input-driven narrative, two chests, secret boss defeated")
	var result={"region":"forest","hero":"edrik","mode":"secret","seed":2222,"time":snappedf(w.time,0.1),"kills":w.kills,"steps":w.sim_steps,"won":w.secrets_won==1,"hp":snappedf(w.p.hp,0.1),"invalid":invalid}
	print("SIM ",JSON.stringify(result))
	results.append(result)
	w.finish(false)
	check(Save.profile.bestiary.get("eclipse",0)==1 and Save.profile.wins==0,"secret hunt recorded independently")
	w.queue_free()
	await get_tree().process_frame

func run():
	await get_tree().process_frame
	Save.test_mode=true
	await mechanics()
	await native3_mechanics()
	for item in [["forest","edrik",101],["ruins","maura",202],["mire","lys",303],["frost","orun",404],["ash","varek",505],["crypt","naira",606],["forge","edrik",707]]:
		await play_case(item[0],item[1],item[2],false,"contract",480)
	await play_case("crypt","orun",808,true,"contract",650)
	await play_case("forest","maura",909,false,"endless",300)
	await play_case("ruins","edrik",1010,false,"finale",190)
	await play_case("forest","edrik",1111,false,"siege",225)
	await play_case("forest","orun",1212,false,"defense",155)
	await play_case("forest","maura",1313,false,"ancestral",330)
	await play_case("forest","edrik",1515,false,"escort",185)
	await play_case("forest","maura",1616,false,"escort",185)
	await play_case("crypt","orun",1717,false,"depths",400)
	await play_case("forge","naira",1818,false,"depths",400)
	await secret_play_case()
	var win_count=results.filter(func(row):return row.won).size()
	var total=0.0
	for row in results:total+=row.time
	print("GAMEPLAY SUMMARY ",JSON.stringify({"runs":results.size(),"wins":win_count,"seconds":total,"checks":check_count,"failures":failures}))
	print("GAMEPLAY RESULT: "+("PASS" if failures==0 else "FAIL"))
	get_tree().quit(0 if failures==0 else 1)
