extends Node
const World = preload("res://scripts/arena.gd")
var fails = 0
var count = 0
func check(v:bool,message:String):
	count+=1
	if not v:
		fails+=1
		printerr("FAIL ",message)
	else:
		print("PASS ",message)

func _ready():
	call_deferred("run_tests")

func run_tests():
	await get_tree().process_frame
	Save.test_mode=true
	Save.reset()
	Save.refresh()
	check(Data.catalog.heroes.size()==6 and Data.catalog.monsters.size()==39 and Data.catalog.contracts.size()==7,"snapshot catalogue 6/39/7")
	check(Data.hero_frames.size()==6 and Data.terrain.size()==8 and Data.final_frames.size()==3,"atlas cache 18 heroes, terrain and boss")
	# Visual regressions: atlas coverage, actual distinct keyframes, cosmetic budget.
	check(Data.enemy_frames.size()==38 and Data.final_frames.size()==3,"distinct art for 39 bestiary entries")
	var art=Dictionary()
	for id in Data.catalog.monsters:
		var t=Data.enemy_texture(id)
		if t!=null:art[t.get_instance_id()]=true
	check(art.size()==39,"no generic reused monster sprite")
	for hero in Data.HERO_ORDER:
		var poses={}
		for dir in range(3):
			for phase in range(2):
				var tex=Data.hero_pose(hero,dir,"run",phase)
				if tex!=null and tex.get_width()>30 and tex.get_height()>30:poses[tex.get_instance_id()]=true
		for key in ["guard","attack","dash"]:
			var tex=Data.hero_pose(hero,2,key)
			if tex!=null and tex.get_width()>30 and tex.get_height()>30:poses[tex.get_instance_id()]=true
		check(poses.size()==9,"nine unique action keyframes "+hero)
	check(Data.enemy_attacks.size()==12 and Data.enemy_attacks.keys().all(func(id):return Data.enemy_pose(id,1,true)!=Data.enemy_pose(id,1,false)),"twelve enemy attack keyframes")
	var visual=World.CombatVisuals.new()
	visual.start_action("heavy",0.48,Vector2.RIGHT)
	visual.start_action("light",0.26,Vector2.DOWN)
	check(visual.action_tag=="heavy" and visual.action_dir==Vector2.RIGHT,"heavy pose cannot be overwritten by automatic attack")
	visual.tick(0.5)
	check(visual.action_left==0 and visual.action_tag=="","action pose returns to idle")
	visual.motion(0.2,Vector2.ZERO,Vector2.ZERO,false,false)
	check(visual.particles.is_empty() and visual.gait==0,"blocked movement emits no dust or stride")
	visual.motion(0.2,Vector2.ZERO,Vector2.RIGHT*20,false,false)
	check(visual.moving>0 and visual.gait>0 and not visual.particles.is_empty(),"footstep gait uses actual movement")
	for i in range(40):visual.burst(Vector2.ZERO,Color.WHITE,50,90,0.5)
	check(visual.particles.size()==visual.MAX_PARTICLES,"fixed full particle budget")
	visual.reset()
	visual.reduced=true
	for i in range(40):visual.burst(Vector2.ZERO,Color.WHITE,50,90,0.5)
	check(visual.particles.size()==52,"reduced particle budget")
	visual.tick(1.0)
	check(visual.particles.is_empty(),"particles expire")
	for i in range(40):visual.defeat("husk",1,Vector2.ZERO,100,false,false)
	check(visual.deaths.size()==visual.MAX_DEATHS,"bounded defeat sprites")
	visual.reset()
	check(visual.particles.is_empty() and visual.deaths.is_empty() and visual.reduced,"clear effects on floor transition, retain option")
	var view=load("res://main.tscn").instantiate()
	get_tree().root.add_child(view)
	await get_tree().process_frame
	check(view.mode=="title","title startup")
	for id in view.ORDER:
		view.show_camp(id)
		await get_tree().process_frame
		check(view.mode=="camp" and view.current==id and view.content.get_child_count()>0,"native UI "+id)
	view.show_camp("contracts")
	view.begin_run()
	var a=view.arena
	a.auto_sim=true
	await get_tree().process_frame
	check(view.mode=="playing" and a.p.hp>0,"start actual world from menu")
	var initial = a.p.pos
	for i in range(40):
		a.step(0.04,Vector2.RIGHT)
	check(a.p.pos.x>initial.x+100 and a.enemies.size()>0,"movement and horde")
	a.add_xp(100)
	check(view.mode=="choice" and a.pending and a.selected_options.size()>0,"upgrade choice modal")
	var upgrade=a.selected_options[0].id
	a.select_upgrade(upgrade)
	a.xp=0
	view.resume_run()
	check(a.up.get(upgrade,0)>0 and not a.pending,"applied level choice")
	view.show_map()
	var before=a.time
	a.step(0.2,Vector2.DOWN)
	check(a.time==before and view.mode=="map","map pauses simulation")
	view.resume_run()
	view.show_pause()
	check(a.paused and view.mode=="pause","pause menu")
	view.resume_run()
	a.p.hp=60
	a.p.potions=2
	a.step(0.04,Vector2.ZERO,{"heal":true})
	check(a.p.hp>60 and a.p.potions==1,"elixir real healing")
	var monster=a.spawn("husk",a.p.pos+Vector2(50,0))
	var hp=monster.hp
	a.strike(monster,8,"fire")
	check(hp-monster.hp>8,"monster weakness multiplier")
	a.guard_time=0.05
	a.guarding=true
	a.direction=Vector2.RIGHT
	a.inv=0
	hp=a.p.hp
	a.hit(15,a.p.pos+Vector2(30,0))
	check(a.reflexes==1 and a.p.hp==hp and a.counter>0,"perfect parry and counter")
	a.guarding=false
	a.dash_left=0.2
	a.inv=0.1
	a.hit(20,a.p.pos)
	check(a.reflexes==2 and a.p.hp==hp,"perfect dodge")
	a.finish(false)
	check(view.mode=="result" and Save.profile.runs==1,"result and local progress")
	a.finish(false)
	check(Save.profile.runs==1,"settlement idempotent")
	view.show_title()
	await get_tree().process_frame
	view.queue_free()
	await get_tree().process_frame
	# Separate deterministic native worlds, all seven contracts.
	for id in Data.catalog.contracts:
		var w=World.new()
		w.auto_sim=true
		get_tree().root.add_child(w)
		w.begin(id,"edrik",false,false,321)
		check(w.contract.name==Data.catalog.contracts[id].name and (not w.dungeon() or w.rooms.size()==int(w.contract.rooms)),"world "+id)
		w.queue_free()
	await get_tree().process_frame
	# Secret hero unlocked from imported web metrics, unknown fields retained.
	var raw=Data.catalog.defaultProfile.duplicate(true)
	raw.contracts.crypt={"wins":1,"best":99,"runs":1}
	raw.night.bosses.redharbinger=1
	raw["futureSystem"]={"opaque":"preserved"}
	raw.character="naira"
	raw.marks=100
	Save.profile=Save.normalize(raw)
	Save.refresh()
	check(Save.unlocked("naira") and Save.unlocked("varek") and Save.profile.futureSystem.opaque=="preserved","v7 import keeps unknown systems and secret unlocks")
	Save.profile.weaponMastery.naira.blade=125
	check(Save.learn("blade","root") and Save.learn("blade","a1") and Save.learn("blade","a2"),"weapon roots and branch prerequisites")
	check(not Save.learn("blade","a2"),"no repeated weapon purchase")
	var aa=World.new()
	aa.auto_sim=true
	get_tree().root.add_child(aa)
	aa.begin("forest","naira",false,false,55)
	check(aa.p.treeDamage>0.2,"permanent path stats applied")
	var target=aa.spawn("shade",Vector2(65,0))
	var prev=target.hp
	aa.skill()
	check(target.hp<prev and aa.shield>=2.0,"native Naira skill")
	aa.queue_free()
	await get_tree().process_frame
	# Procedural seals, first two guardians and stair transitions.
	var w=World.new()
	w.auto_sim=true
	get_tree().root.add_child(w)
	w.begin("crypt","edrik",true,false,777)
	var signature=str(w.floor_cells.keys())
	check(w.floor_total==3 and w.seals==0,"descida begins floor 1")
	for floor_number in [1,2,3]:
		for room in w.rooms:
			if room.type=="seal":
				w.p.pos=room.pos
				w.update_dungeon()
				for e in w.enemies:
					if e.room==room.id:
						e.dead=true
				w.update_dungeon()
		check(w.seals==3,"three seals on floor "+str(floor_number))
		var boss_room=w.rooms[-1]
		w.p.pos=boss_room.pos
		w.update_dungeon()
		var bosses=w.enemies.filter(func(e):return e.boss and not e.dead)
		check(bosses.size()==1,"guardian gated by three seals on floor "+str(floor_number))
		var boss=bosses[0]
		w.p.pos=boss.pos
		for phase in range(3):
			boss.transition=0
			w.strike(boss,999999,"salt",1000)
		if floor_number<3:
			check(w.boss_down and not w.run_done,"stairs opened instead of ending run")
			var prev_potions=w.p.potions
			w.interact()
			check(w.floor_num==floor_number+1 and w.seals==0 and w.p.potions==prev_potions+1,"descend preserves run and heals")
			if floor_number==1:
				check(signature!=str(w.floor_cells.keys()),"new floor layout")
	check(w.run_done and Save.profile.legado.descents.crypt==1,"third floor victory persisted")
	w.queue_free()
	await get_tree().process_frame
	# Final boss phase thresholds, isolated victory and reward.
	var finale=World.new()
	finale.auto_sim=true
	get_tree().root.add_child(finale)
	finale.begin("ruins","edrik",false,true,11)
	finale.time=10
	finale.step(0.04,Vector2.ZERO)
	var b=finale.enemies.filter(func(e):return e.id=="usurper")[0]
	finale.p.pos=b.pos
	var wins=Save.profile.wins
	var end_wins=Save.profile.legado.finale
	finale.strike(b,999999,"salt")
	check(b.phase==2 and not b.dead,"final boss phase 2")
	b.transition=0
	finale.strike(b,999999,"salt")
	check(b.phase==3 and not b.dead,"final boss phase 3")
	b.transition=0
	finale.strike(b,999999,"salt")
	check(finale.run_done and Save.profile.legado.finale==end_wins+1 and Save.profile.wins==wins,"finale isolated victory")
	check(Save.profile.gear.any(func(g):return g.template=="runeaxe" and g.rarity=="legendary"),"first finale legendary reward")
	finale.queue_free()
	await get_tree().process_frame
	# Challenge epoch boundaries.
	var day=Save.period_keys(Time.get_unix_time_from_datetime_string("2026-12-28T02:59:00"))
	var next=Save.period_keys(Time.get_unix_time_from_datetime_string("2026-12-28T03:00:00"))
	check(day.daily=="2026-12-27" and day.weekly=="2026-12-21" and next.daily=="2026-12-28" and next.weekly=="2026-12-28","Brasília midnight and Monday")
	Save.refresh()
	var rec=Save.profile.legado.daily
	rec.progress=Save.goal("daily").goal
	check(Save.claim("daily") and not Save.claim("daily"),"daily reward once")
	# Stress simulation: 140 monsters and native broadphase projectile lookup.
	var stress=World.new()
	stress.auto_sim=true
	get_tree().root.add_child(stress)
	stress.begin("forest","lys",false,false,999)
	stress.p.hp=1000000
	stress.p.maxhp=1000000
	stress.p.damage=1
	for i in range(140):
		var pos=Vector2.from_angle(i*TAU/140)*(250+i%5*32)
		stress.spawn("husk",pos)
	stress.skill()
	var stamp=Time.get_ticks_msec()
	for i in range(600):
		if stress.pending:
			stress.select_upgrade(stress.selected_options[0].id)
		stress.step(1.0/60,Vector2.from_angle(i*0.014),{})
	var ms=Time.get_ticks_msec()-stamp
	check(stress.time>8 and stress.enemies.size()<=stress.CAP+10,"600 native simulation frames at horde stress")
	print("BENCH simulation-only ",ms," ms for 600 steps; no FPS claim")
	stress.queue_free()
	await get_tree().process_frame
	print("RESULT ",count-fails,"/",count," checks passed")
	get_tree().quit(0 if fails==0 else 1)
