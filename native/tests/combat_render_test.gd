extends Node
# Rendering smoke: a real OpenGL framebuffer under a virtual display, not headless.
const World=preload("res://scripts/arena.gd")
var checks=0
var failures=0
var out="user://visual-qa"

func _ready():call_deferred("run")

func check(ok:bool,desc:String):
	checks+=1
	if ok:print("PASS RENDER ",desc)
	else:
		failures+=1
		printerr("FAIL RENDER ",desc)

func take(name:String,world:CanvasItem,min_colors:int=38) -> Image:
	world.queue_redraw()
	await get_tree().process_frame
	await RenderingServer.frame_post_draw
	await get_tree().process_frame
	await RenderingServer.frame_post_draw
	var im=get_viewport().get_texture().get_image()
	var colors={}
	for x in range(0,im.get_width(),5):
		for y in range(0,im.get_height(),5):
			colors[im.get_pixel(x,y).to_html(false)]=true
	check(im.get_width()>=960 and im.get_height()>=540 and colors.size()>min_colors,name+" colorful framebuffer")
	check(im.save_png(out+"/"+name+".png")==OK,name+" capture saved")
	return im

# Compare the same real framebuffer with/without contact shadows. All changed
# pixels must sit near the contact ellipse of a visible sprite, even after
# camera movement, guard, hit/recoil, mirrored attack or dash.
func verify_shadow_pixels(world:Node2D,name:String):
	var origin=get_viewport().get_visible_rect().size*0.5-world.p.pos
	var layouts=[world.hero_visual_layout(origin),world.familiar_visual_layout(origin)]
	for e in world.enemies:
		layouts.append(world.enemy_visual_layout(e,origin))
	var zones:Array[Rect2]=[]
	for layout in layouts:
		if layout.is_empty():continue
		var center:Vector2=origin+layout.foot
		var extent=Vector2(layout.radius*1.14+3,layout.radius*1.14*0.34+3)
		zones.append(Rect2(center-extent,extent*2))
	world.contact_shadows_enabled=false
	var before=await take(name+"-without-shadows",world,18)
	world.contact_shadows_enabled=true
	var after=await take(name+"-with-shadows",world,18)
	# Independent verification of the body pixels: a flip must mirror UVs
	# in the same rectangle, not translate the sprite an entire cell.
	var body_ok=true
	var scores=[]
	for layout in layouts:
		if layout.is_empty():continue
		var source:Image=layout.tex.get_image()
		var rect:Rect2=layout.rect
		var top=origin+rect.position
		var tried=0
		var matched=0
		for y in range(ceili(top.y),floori(top.y+rect.size.y)):
			for x in range(ceili(top.x),floori(top.x+rect.size.x)):
				if x<0 or y<0 or x>=before.get_width() or y>=before.get_height():continue
				var uv=(Vector2(x+0.5,y+0.5)-top)/rect.size
				var sx=clampi(floori(uv.x*source.get_width()),0,source.get_width()-1)
				if layout.flip:sx=source.get_width()-1-sx
				var sy=clampi(floori(uv.y*source.get_height()),0,source.get_height()-1)
				var pixel=source.get_pixel(sx,sy)
				if pixel.a<0.99:continue
				var expected:Color=pixel*layout.tint
				var actual=before.get_pixel(x,y)
				tried+=1
				if absf(expected.r-actual.r)+absf(expected.g-actual.g)+absf(expected.b-actual.b)<0.30:matched+=1
		var score=float(matched)/maxi(1,tried)
		scores.append(score)
		if tried<20 or score<0.55:body_ok=false
	check(body_ok,name+" actual actor pixels align with the same rect (including UV flip): "+str(scores))
	before.convert(Image.FORMAT_RGBA8)
	after.convert(Image.FORMAT_RGBA8)
	var old=before.get_data()
	var new=after.get_data()
	var hits=[]
	hits.resize(zones.size())
	hits.fill(0)
	var stray=0
	var width=before.get_width()
	for y in range(before.get_height()):
		for x in range(width):
			var i=(y*width+x)*4
			if old[i]==new[i] and old[i+1]==new[i+1] and old[i+2]==new[i+2]:continue
			var found=false
			for z in range(zones.size()):
				if zones[z].has_point(Vector2(x,y)):
					hits[z]+=1
					found=true
			if not found:stray+=1
	check(stray==0 and hits.all(func(n):return n>3),name+" framebuffer shadows only at each rendered contact")

# Identical seed, 160 visible actors, five attack patterns; no damage/AI
# advances during sampling. This measures a virtual software framebuffer
# workload, not performance of a physical Windows PC.
func horde_fixture():
	var world=World.new()
	add_child(world)
	world.active=false
	world.begin("forest","edrik",false,false,1313)
	world.enemies.clear()
	world.props.clear()
	world.prop_grid.clear()
	world.sites.clear()
	var ids=["husk","wolf","shade","knight","brute"]
	for i in range(World.CAP):
		var pos=Vector2(-540+(i%16)*72,-285+floori(i/16.0)*63)
		var foe=world.spawn(ids[i%ids.size()],pos)
		if i in [20,53,100,133]:
			world.prepare_enemy_attack(foe,(world.p.pos-foe.pos).normalized())
			foe.wind*=0.48
	check(world.enemies.size()==World.CAP,"horde fixture at maximum capacity")
	var warning_full=await take("horde-warnings-full",world)
	world.fx.reduced=true
	var warning_reduced=await take("horde-warnings-reduced",world)
	check(warning_full.get_data()==warning_reduced.get_data(),"reduced effects preserve contact shadows and warnings exactly without cosmetic particles")
	for foe in world.enemies:
		if foe.state=="wind":foe.state="recover"
	var unwarned=await take("horde-no-warnings",world)
	check(unwarned.get_data()!=warning_reduced.get_data(),"attack telegraphs remain visible in dense reduced-effects arena")
	for i in [20,53,100,133]:
		var foe=world.enemies[i]
		world.prepare_enemy_attack(foe,(world.p.pos-foe.pos).normalized())
		foe.wind*=0.48
	for reduced in [false,true]:
		world.fx.reduced=reduced
		world.fx.particles.clear()
		for i in range(15):world.fx.signature(Vector2(-150+i*20,0),"edrik")
		world.fx.tick(0.12)
		var name="reduced" if reduced else "full"
		await take("horde-vfx-"+name,world)
		var stats=preload("res://scripts/frame_stats.gd").new()
		for i in range(45):
			var start=Time.get_ticks_usec()
			world.queue_redraw()
			await get_tree().process_frame
			await RenderingServer.frame_post_draw
			if i>=5:stats.record((Time.get_ticks_usec()-start)/1000000.0)
		var report=stats.snapshot()
		print("HORDE FRAME SAMPLE ",name," · virtual OpenGL, static workload, ",report.frames," frames · mean ",snappedf(report.mean,0.01)," ms · p95 ",snappedf(report.p95,0.01)," ms · particles ",world.fx.particles.size())
		check(report.frames==40 and report.p95>0,"horde frame sample "+name)
	world.queue_free()
	await get_tree().process_frame

func run():
	if DisplayServer.get_name()=="headless":
		printerr("FAIL RENDER real renderer required")
		get_tree().quit(1)
		return
	Save.test_mode=true
	Save.reset()
	for arg in OS.get_cmdline_user_args():
		if arg.begins_with("--capture-dir="):out=arg.trim_prefix("--capture-dir=")
	DirAccess.make_dir_recursive_absolute(ProjectSettings.globalize_path(out))
	# Each of the six powers actually executes; no damage injection or simulated pixels.
	for hero in Data.HERO_ORDER:
		var world=World.new()
		add_child(world)
		world.active=false
		world.begin("forest",hero,false,false,600+Data.HERO_ORDER.find(hero))
		# Ensure controlled, clear visual arena; no HUD overlays hiding the sprites.
		world.props.clear()
		world.prop_grid.clear()
		world.sites.clear()
		world.clock_spawn=99
		var positions=[Vector2(98,-30),Vector2(150,70),Vector2(-90,85),Vector2(-130,-75),Vector2(285,22)]
		var ids=["husk","wolf","shade","knight","moonfang"]
		for i in range(ids.size()):
			var e=world.spawn(ids[i],positions[i])
			e.clock=1
		var idle=await take(hero+"-idle",world)
		for i in range(7):world.step(1.0/60,Vector2.RIGHT)
		# Skill state, actual particles and a visibly different rendered frame.
		world.skill()
		world.step(0.12,Vector2.ZERO)
		var action=await take(hero+"-skill",world)
		check(idle.get_data()!=action.get_data() and world.fx.action_tag=="skill" and world.fx.particles.size()>0,hero+" skill and visual state")
		world.queue_free()
		await get_tree().process_frame
	# Focused repro: isolated actor, familiar and creature, no terrain props.
	var shadow_world=World.new()
	add_child(shadow_world)
	shadow_world.active=false
	shadow_world.begin("forest","edrik",false,false,8771)
	shadow_world.props.clear()
	shadow_world.prop_grid.clear()
	shadow_world.sites.clear()
	shadow_world.enemies.clear()
	shadow_world.familiar="hound"
	var foe=shadow_world.spawn("wolf",Vector2(225,80))
	foe.dir=Vector2.LEFT
	foe.clock=5
	await verify_shadow_pixels(shadow_world,"contact-idle")
	# Same simulation state for each before/after pair; only cosmetics change.
	shadow_world.p.pos=Vector2(87.37,32.63)
	shadow_world.fx.start_action("heavy",0.48,Vector2.LEFT)
	shadow_world.fx.tick(0.23)
	foe.state="wind"
	foe.wind=0.22
	await verify_shadow_pixels(shadow_world,"contact-attack-left")
	shadow_world.fx.start_action("dash",0.35,Vector2.RIGHT)
	shadow_world.fx.tick(0.14)
	foe.state="recover"
	foe.visual_strike=0.16
	foe.flash=0.11
	await verify_shadow_pixels(shadow_world,"contact-dash-recoil")
	shadow_world.queue_free()
	await get_tree().process_frame
	# Explicitly showcase every bestiary sprite and the alternate poses.
	var ids:Array=Data.catalog.monsters.keys()
	for group in range(4):
		var gallery=World.new()
		add_child(gallery)
		gallery.active=false
		gallery.begin("ruins","edrik",false,false,981+group)
		gallery.props.clear()
		gallery.prop_grid.clear()
		gallery.sites.clear()
		check(gallery.texture_filter==CanvasItem.TEXTURE_FILTER_NEAREST,"nearest-neighbor arena")
		for i in range(10):
			if group*10+i>=ids.size():break
			var pos=Vector2(-440+(i%5)*220,-100+floori(i/5.0)*230)
			var e=gallery.spawn(ids[group*10+i],pos)
			e.dir=Vector2.RIGHT
			e.clock=5
		await take("pixel-bestiary-"+str(group+1),gallery)
		# Actual alternate poses used by renderer (without damage or position edits).
		for e in gallery.enemies:
			e.state="recover"
			e.visual_strike=0.18
		await take("pixel-attacks-"+str(group+1),gallery)
		gallery.queue_free()
		await get_tree().process_frame
	await horde_fixture()
	# Native.12: actual full-resolution menu framebuffer, not a static mockup.
	var app=load("res://main.tscn").instantiate()
	add_child(app)
	await get_tree().process_frame
	await take("menu-title",app,70)
	Save.profile.mastery.edrik.earned=4
	Save.profile.mastery.edrik.points=4
	for id in ["contracts","heroes","talents","bestiary","village"]:
		app.show_camp(id)
		await get_tree().process_frame
		await take("menu-"+id,app,65)
		var owner=get_viewport().gui_get_focus_owner()
		check(is_instance_valid(owner) and owner.is_visible_in_tree() and owner is Button and not owner.disabled,"menu "+id+" focus visible")
	for player in [app.music,app.ambience,app.step_audio,app.roar_audio]:
		player.stop()
		player.stream=null
	await get_tree().create_timer(0.25).timeout
	app.queue_free()
	await get_tree().process_frame
	await get_tree().process_frame
	print("RENDER RESULT ",checks-failures,"/",checks," checks passed")
	get_tree().quit(0 if failures==0 else 1)
