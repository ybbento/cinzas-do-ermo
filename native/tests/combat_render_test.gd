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

func take(name:String,world:Node2D) -> Image:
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
	check(im.get_width()>=960 and im.get_height()>=540 and colors.size()>38,name+" colorful framebuffer")
	check(im.save_png(out+"/"+name+".png")==OK,name+" capture saved")
	return im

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
	print("RENDER RESULT ",checks-failures,"/",checks," checks passed")
	get_tree().quit(0 if failures==0 else 1)
