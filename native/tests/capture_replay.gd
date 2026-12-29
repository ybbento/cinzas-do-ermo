extends Node
var out=""
var app
var a
const MAIN=preload("res://main.tscn")
func _ready():call_deferred("run")
func fresh(controlled:bool):
	if is_instance_valid(app):
		app.queue_free()
		await get_tree().process_frame
	Save.reset()
	Save.profile.character="edrik"
	Save.profile.selected="forest"
	app=MAIN.instantiate()
	add_child(app)
	app.begin_run()
	a=app.arena
	a.active=false
	# A fixed seed/positions make the staged recording reproducible.
	if controlled:
		a.props.clear()
		a.prop_grid.clear()
		a.sites.clear()
		a.enemies.clear()
		a.clock_spawn=999
		a.auto_clock=999
		a.heavy_clock=999
		a.cast_clock=999
		a.skill_clock=999
	await get_tree().process_frame
func frame(folder:String,i:int):
	a.queue_redraw()
	app.update_hud()
	await get_tree().process_frame
	await RenderingServer.frame_post_draw
	var im=get_viewport().get_texture().get_image()
	assert(im.get_width()>=960 and im.get_height()>=540)
	var path=out+"/"+folder
	DirAccess.make_dir_recursive_absolute(path)
	assert(im.save_png(path+"/%04d.png"%i)==OK)
func advance(move:Vector2=Vector2.ZERO,auto:bool=false,dash:bool=false):
	for j in range(6):
		a.step(1.0/60.0,move,{"auto":auto,"dash":dash and j==0})
func dummy(id:String,pos:Vector2):
	var e=a.spawn(id,pos)
	e.clock=999
	e.speed=0.0
	e.maxhp=1200
	e.hp=1200
	return e
func run():
	Save.test_mode=true
	for arg in OS.get_cmdline_user_args():
		if arg.begins_with("--capture-dir="):out=arg.trim_prefix("--capture-dir=")
	if out.is_empty() or DisplayServer.get_name()=="headless":
		get_tree().quit(1)
		return
	await fresh(false)
	# Real combat: player supplies only movement and dodge, automatic skills choose targets.
	for i in range(150):
		var move=Vector2.from_angle(i*0.12) if i%35<15 else Vector2.ZERO
		advance(move,true,i%42==30)
		if a.pending:
			break
		await frame("gameplay",i)
	print("GAMEPLAY: attacks=",a.attacks_landed," kills=",a.kills," time=",a.time)
	await fresh(true)
	var e=dummy("knight",Vector2(80,-10))
	dummy("husk",Vector2(-100,23))
	dummy("wolf",Vector2(30,87))
	for i in range(31):
		if i in [2,11,20]:
			e.pos=Vector2(80,-10)
			a.basic()
			a.auto_clock=999
		advance()
		await frame("combo",i)
	print("COMBO: form=",a.combo," resolve=",a.edrik_resolve," attacks=",a.attacks_landed)
	await fresh(true)
	dummy("knight",Vector2(98,-20))
	dummy("wolf",Vector2(80,82))
	for i in range(21):
		if i==3:
			a.heavy_clock=0
			a.heavy()
		advance()
		await frame("heavy",i)
	await fresh(true)
	dummy("husk",Vector2(85,-25))
	dummy("wolf",Vector2(-100,58))
	dummy("spider",Vector2(65,104))
	for i in range(26):
		if i==3:
			a.cast_clock=0
			a.rune()
		advance()
		await frame("ward",i)
	await fresh(true)
	for j in range(7):dummy("knight" if j%2 else "husk",Vector2.from_angle(j*TAU/7)*130)
	for i in range(27):
		if i==3:
			a.skill_clock=0
			a.edrik_resolve=6
			a.skill()
		advance()
		await frame("oath",i)
	for id in ["wolf","spider","boss","bell"]:
		await fresh(true)
		var enemy=a.spawn(id,Vector2(110,0) if id in ["wolf","boss","bell"] else Vector2(175,-20))
		enemy.clock=999
		enemy.speed=0
		for i in range(27):
			if i==3:a.prepare_enemy_attack(enemy,(a.p.pos-enemy.pos).normalized())
			advance(Vector2.DOWN if i in [8,9,10,11,12,13] else Vector2.ZERO,false,i==10)
			await frame(id,i)
		print("ENEMY ",id," attack: ",enemy.get("pattern","none")," state=",enemy.state)
	print("CAPTURE REPLAY COMPLETE")
	get_tree().quit(0)
