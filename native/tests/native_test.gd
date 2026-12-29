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
	# Visual regressions: validate actual rendered texture pixels and frame content.
	check(Data.enemy_frames.size()==38 and Data.final_frames.size()==3 and Data.enemy_animation.size()==41,"39 monsters and 3 Usurper phases")
	var art={}
	for id in Data.catalog.monsters:
		var t=Data.enemy_texture(id)
		if t!=null:art[hash(t.get_image().get_data())]=true
	check(art.size()==39,"all 39 bestiary sprites have distinct pixels")
	for hero in Data.HERO_ORDER:
		var poses={}
		for dir in range(3):
			for tex in [Data.hero_pose(hero,dir),Data.hero_pose(hero,dir,"run",0),Data.hero_pose(hero,dir,"run",1),Data.hero_pose(hero,dir,"guard"),Data.hero_pose(hero,dir,"attack"),Data.hero_pose(hero,dir,"dash")]:
				if tex!=null and tex.get_size()==Vector2(Data.pixel_cell_size,Data.pixel_cell_size):poses[hash(tex.get_image().get_data())]=true
		check(poses.size()==18,"eighteen distinct direction/action keyframes "+hero)
	check(Data.enemy_attacks.size()==39,"all monsters have attack keyframes")
	for id in Data.enemy_animation:
		var unique={}
		for tex in Data.enemy_animation[id]:
			if tex!=null and tex.get_size()==Vector2(Data.pixel_cell_size,Data.pixel_cell_size):unique[hash(tex.get_image().get_data())]=true
		check(unique.size()==5,"idle / two strides / preparation / attack "+id)
	check(Data.hero_portraits.has("edrik") and Data.hero_portraits.edrik.get_size()==Vector2(1024,1536),"Edrik original character splash available at full portrait resolution")
	var all_actor_frames=Data.pixel_actor_frames.duplicate()
	for frames in Data.edrik_kit.values():all_actor_frames.append_array(frames)
	check(Data.edrik_kit.size()==6 and all_actor_frames.size()==331,"18 exclusive Edrik keyframes")
	var frame_hashes={}
	var size=Data.pixel_cell_size
	var refined_frames=0
	var contacts_good=true
	var alpha_good=true
	var margin_good=true
	var palettes_good=true
	var silhouettes_good=true
	for tex in all_actor_frames:
		var img=tex.get_image()
		img.convert(Image.FORMAT_RGBA8)
		var bytes=img.get_data()
		frame_hashes[hash(bytes)]=true
		# A true high-resolution raster has sub-block edges, unlike a 2x
		# nearest-neighbor enlargement of the old 48px image.
		var refined=false
		for y in range(0,size,2):
			for x in range(0,size,2):
				var i=(y*size+x)*4+3
				if bytes[i]!=bytes[i+4] or bytes[i]!=bytes[i+size*4] or bytes[i]!=bytes[i+size*4+4]:
					refined=true
					break
			if refined:break
		if refined:refined_frames+=1
		var contact=Data.sprite_contact(tex)
		var opaque_bounds=img.get_used_rect()
		if not is_equal_approx(contact.y,float(opaque_bounds.end.y)/size) or contact.x<=0 or contact.x>=1 or contact.z<=0:contacts_good=false
		var colors={}
		var pixels=0
		for y in range(size):
			for x in range(size):
				var off=(y*size+x)*4
				var alpha=bytes[off+3]
				if alpha!=0 and alpha!=255:alpha_good=false
				if alpha==255:
					pixels+=1
					colors[bytes[off]*65536+bytes[off+1]*256+bytes[off+2]]=true
					if x==0 or x==size-1 or y==0 or y==size-1:margin_good=false
		if colors.size()>32 or pixels<600:palettes_good=false
		# One connected body, including weapons/limbs. No stray cutout flecks.
		var visited={}
		var start=-1
		for i in range(size*size):
			if bytes[i*4+3]==255:
				start=i
				break
		if start<0:
			silhouettes_good=false
			continue
		var stack=[start]
		visited[start]=true
		while not stack.is_empty():
			var i:int=stack.pop_back()
			var x=i%size
			var y=floori(float(i)/size)
			for dy in range(-1,2):
				for dx in range(-1,2):
					var nx=x+dx
					var ny=y+dy
					if nx<0 or nx>=size or ny<0 or ny>=size:continue
					var n=ny*size+nx
					if not visited.has(n) and bytes[n*4+3]==255:
						visited[n]=true
						stack.append(n)
		if visited.size()!=pixels:silhouettes_good=false
	check(size==96 and refined_frames==331,"331 native 96px frames with independently rasterized subpixel geometry")
	check(contacts_good,"all 331 frame contacts align to bottom opaque pixel and have support width")
	check(Data.pixel_actor_frames.size()==313 and frame_hashes.size()==331,"331 unique actual pixel frames")
	check(alpha_good,"all sprite pixels use binary alpha, no translucent fringe")
	check(margin_good,"all sprite cells have at least one transparent border pixel")
	check(palettes_good,"all sprite frames have <=32 colors and substantial opaque area")
	check(silhouettes_good,"all actor silhouettes connected, no disconnected fragments")
	check(Data.scenery.size()==23 and Data.terrain.size()==8,"23 scenery and familiar sprites, eight native tiles")
	var geometry=World.new()
	var geometry_ok=true
	var mirror_ok=true
	var camera_ok=true
	for tex in all_actor_frames:
		var left=geometry.actor_layout(tex,Vector2(123.4,-45.8),96.0,Vector2(0.35,0.62),Color.WHITE,false)
		var right=geometry.actor_layout(tex,Vector2(123.4,-45.8),96.0,Vector2(0.35,0.62),Color.WHITE,true)
		var moved=geometry.actor_layout(tex,Vector2(130.4,-42.8),96.0,Vector2(0.35,0.62),Color.WHITE,false)
		var shifted_camera=geometry.actor_layout(tex,Vector2(123.4,-45.8),96.0,Vector2(10.35,-6.38),Color.WHITE,false)
		var bounds=tex.get_image().get_used_rect()
		if not is_equal_approx(left.foot.y,left.rect.position.y+bounds.end.y) or left.radius<=0 or left.rect.size!=Vector2(96,96):geometry_ok=false
		if not is_equal_approx(left.foot.x+right.foot.x,left.rect.get_center().x*2) or left.foot.y!=right.foot.y or left.radius!=right.radius:mirror_ok=false
		if not (moved.foot-left.foot).is_equal_approx(Vector2(7,3)) or not shifted_camera.foot.is_equal_approx(left.foot):camera_ok=false
	check(geometry_ok,"all 331 shadows use the visible sprite bottom edge at preserved display scale")
	check(mirror_ok,"all mirrored actor shadows follow mirrored support, not world origin")
	check(camera_ok,"all shadow contacts follow motion and camera transforms")
	for id in Data.scenery:
		var tex=Data.scenery_texture(id)
		var layout=geometry.contact_layout(tex,Rect2(Vector2(23,-17),Vector2(30,42)),false,Color.WHITE)
		check(is_equal_approx(layout.foot.y,25.0) and layout.radius>0,"trimmed prop/familiar shadow contact "+id)
	geometry.free()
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
	# Edrik's auto-only combat and persistent kit mechanics.
	var kit=World.new()
	kit.auto_sim=true
	get_tree().root.add_child(kit)
	kit.begin("forest","edrik",false,false,821)
	kit.enemies.clear()
	kit.automatic_cast()
	check(kit.skill_clock==0 and kit.heavy_clock==0 and kit.cast_clock==0,"automatic abilities do not waste cooldowns on empty arena")
	var dummy=kit.spawn("husk",kit.p.pos+Vector2(55,0))
	dummy.hp=5000.0
	dummy.maxhp=5000.0
	kit.basic()
	check(dummy.get("edrik_mark",0)>kit.time,"Talho marks the target")
	kit.basic()
	check(dummy.get("edrik_mark",0)==0,"Estocada consumes mark")
	kit.basic()
	check(kit.combo==3 and kit.edrik_resolve==4 and kit.edrik_pose=="cleave","three distinct sword forms earn four Bravura")
	kit.skill()
	check(kit.edrik_resolve==0 and kit.skill_clock>0 and kit.shield>0 and kit.edrik_pose=="oath","charged Juramento spends Bravura and grants protection")
	kit.cast_clock=0
	kit.rune()
	check(kit.shield>=1.2 and kit.cast_clock>0 and kit.edrik_pose=="ward","Bastiao grants shield")
	kit.heavy_clock=0
	kit.counter=1.0
	kit.heavy()
	check(kit.edrik_resolve==2 and kit.counters==1 and kit.edrik_pose=="lunge","riposte generates Bravura")
	kit.auto_action_clock=0
	kit.dash_left=0.2
	kit.heavy_clock=0
	kit.automatic_cast()
	check(kit.heavy_clock==0,"dodge suppresses automatic casts")
	kit.dash_left=0
	kit.skill_clock=0
	kit.edrik_resolve=6
	kit.skill()
	check(kit.edrik_echo>0 and kit.edrik_resolve==0,"six-charge oath schedules a second attack")
	kit.cast_clock=0
	kit.rune()
	kit.inv=0
	kit.hit(10,kit.p.pos+Vector2.RIGHT*10)
	check(not kit.edrik_ward_charge and kit.edrik_resolve==1,"Bastiao retaliates once and restores Bravura")
	kit.enemies.clear()
	var wolf=kit.spawn("wolf",kit.p.pos+Vector2(74,0))
	kit.prepare_enemy_attack(wolf,Vector2.LEFT)
	check(wolf.pattern=="pounce" and wolf.target==kit.p.pos and wolf.wind>=0.7,"pounce locks landing before impact")
	var locked:Vector2=wolf.target
	kit.p.pos+=Vector2(0,90)
	kit.update_enemy(wolf,0.1)
	check(wolf.target==locked,"enemy cannot track player during wind-up")
	var spider=kit.spawn("spider",kit.p.pos+Vector2(90,0))
	kit.prepare_enemy_attack(spider,Vector2.LEFT)
	var old_hazards=kit.hazards.size()
	kit.resolve_enemy_attack(spider)
	check(kit.hazards.size()==old_hazards+1 and kit.hazards[-1].kind=="venom","venom shot warns of delayed pool")
	var bell=kit.spawn("bell",kit.p.pos+Vector2(80,0))
	kit.prepare_enemy_attack(bell,Vector2.LEFT)
	kit.resolve_enemy_attack(bell)
	check(bell.pattern=="rings" and kit.hazards[-1].annulus,"bell boss generates expanding annular attacks")
	var profiles=true
	for id in Data.catalog.monsters:
		if Data.catalog.monsters[id].get("patterns",[]).is_empty():profiles=false
	check(profiles,"all 39 enemy records have attack profiles")
	kit.queue_free()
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
