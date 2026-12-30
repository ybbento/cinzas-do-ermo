extends Node2D
const Core=preload("res://core.gd")
const W=1280
const H=720
var spec:Dictionary
var frames:Array
var sheets:Dictionary={}
var shadow:Texture2D
var ring:Texture2D
var spark:Texture2D
var font:Font=ThemeDB.fallback_font
var sim:LabCore
var args:Array
var bench=false
var quick=false
var reduced=false
var scenarios:Array=[]
var case_index=0
var frame_index=0
var warmup=120
var measured=600
var samples:Array[float]=[]
var step_samples:Array[float]=[]
var previous:int=0
var output:String
var captures:String
var output_file:FileAccess
var header:Dictionary
var accum=0.0
var finish_pending=false
var label=""
var next_hud=0

func arg_value(prefix:String,default_value:String)->String:
	for arg in args:
		if str(arg).begins_with(prefix):return str(arg).trim_prefix(prefix)
	return default_value

func _ready():
	args=OS.get_cmdline_user_args()
	spec=JSON.parse_string(FileAccess.get_file_as_string("res://art/scenarios.json"))
	var meta=JSON.parse_string(FileAccess.get_file_as_string("res://art/frames.json"))
	frames=meta.frames
	output=arg_value("--out=","user://godot-results.jsonl")
	captures=arg_value("--captures=","")
	quick="--quick" in args
	bench="--bench" in args
	header={"engine":"Godot","version":Engine.get_version_info().string,"platform":OS.get_name(),"graphics":DisplayServer.get_name(),"render_method":RenderingServer.get_current_rendering_method(),"spec":spec.spec}
	if "--core" in args:
		core_run()
		return
	texture_filter=CanvasItem.TEXTURE_FILTER_NEAREST
	for name in ["vigias","criaturas","terreno","edrik-kit"]:
		sheets[name]=load("res://art/"+name+".png")
	shadow=make_primitive("shadow")
	ring=make_primitive("ring")
	spark=make_primitive("spark")
	DisplayServer.window_set_vsync_mode(DisplayServer.VSYNC_DISABLED)
	Engine.max_fps=0 if bench else 60
	if bench:
		if DisplayServer.get_name()=="headless":
			printerr("ERROR: graphical benchmark requires a display")
			get_tree().quit(3)
			return
		# Bench cohorts: three seeds, both FX modes, each count; one case per seed.
		for count in spec.counts:
			for fx in spec.fx:
				for seed in (spec.seeds.slice(0,1) if quick else spec.seeds):
					scenarios.append([int(count),str(fx),int(seed)])
		warmup=30 if quick else int(spec.warmup)
		measured=120 if quick else int(spec.samples)
		output_file=FileAccess.open(output,FileAccess.WRITE)
		if output_file==null:printerr("Could not write ",output);get_tree().quit(2);return
		header["renderer"]=RenderingServer.get_video_adapter_name()
		var window_size=DisplayServer.window_get_size()
		if window_size!=Vector2i(W,H):
			printerr("Expected 1280x720 window, got ",window_size);get_tree().quit(3);return
		header["width"]=window_size.x;header["height"]=window_size.y;header["vsync"]=false
		header["quick"]=quick
		write_row(header.merged({"type":"metadata","mode":"integrated"}))
		if not captures.is_empty():DirAccess.make_dir_recursive_absolute(captures)
		start_case()
	else:
		sim=Core.new(clampi(int(arg_value("--count=","160")),1,500),maxi(1,int(arg_value("--seed=","1313"))))
		reduced="--reduced" in args
		update_label()
		queue_redraw()

func write_row(row:Dictionary):
	var line=JSON.stringify(row)
	print("BENCH ",line)
	if output_file!=null:output_file.store_line(line);output_file.flush()

func metrics(values:Array[float])->Dictionary:
	if values.is_empty():return {}
	var s=values.duplicate()
	s.sort()
	var total=0.0
	for v in s:total+=v
	return {"mean_ms":total/s.size(),"p50_ms":s[ceili(s.size()*0.50)-1],"p95_ms":s[ceili(s.size()*0.95)-1],"p99_ms":s[ceili(s.size()*0.99)-1],"max_ms":s.back()}

func result_row(mode_name:String,count:int,initial_seed:int,fx:String,rep:int,sim_ms:Array[float],frame_ms:Array[float])->Dictionary:
	return {"type":"result","mode":mode_name,"engine":"Godot","count":count,"seed":initial_seed,"fx":fx,"repeat":rep,"warmup":warmup,"samples":sim_ms.size(),"steps":sim.tick,"checksum":sim.checksum(),"valid":sim.valid(),"kills":sim.kills,"deaths":sim.deaths,"hits":sim.hit_events,"winds":sim.wind_events,"casts":sim.casts,"simulation":metrics(sim_ms),"frame":metrics(frame_ms),"engine_static_allocated_bytes":OS.get_static_memory_usage()}

func core_run():
	# Ignore video and presentation; identical deterministic C# workload is tested separately.
	warmup=int(spec.warmup);measured=int(spec.samples)
	output_file=FileAccess.open(output,FileAccess.WRITE)
	if output_file==null:printerr("Could not write ",output);get_tree().quit(2);return
	write_row(header.merged({"type":"metadata","mode":"core","timer":"monotonic_usec"}))
	var failures=0
	for count in spec.counts:
		for seed in spec.seeds:
			var expected=-1
			for rep in range(int(spec.repeats)):
				sim=Core.new(int(count),int(seed))
				for i in range(warmup):sim.step_scripted()
				var times:Array[float]=[]
				for i in range(measured):
					var start=Time.get_ticks_usec()
					sim.step_scripted()
					times.append((Time.get_ticks_usec()-start)/1000.0)
				var row=result_row("core",int(count),int(seed),"none",rep,times,[])
				write_row(row)
				if not row.valid or (expected!=-1 and expected!=row.checksum) or row.casts<30:failures+=1
				expected=row.checksum
	output_file.close()
	print("CORE RESULT ", "PASS" if failures==0 else "FAIL"," cases=27 invalid=",failures)
	get_tree().quit(0 if failures==0 else 1)

func start_case():
	if case_index>=scenarios.size():
		output_file.close()
		print("GRAPHICS RESULT PASS cases=",scenarios.size())
		get_tree().quit()
		return
	var c=scenarios[case_index]
	sim=Core.new(c[0],c[2])
	reduced=c[1]=="reduced"
	frame_index=0;samples.clear();step_samples.clear();previous=0
	finish_pending=false
	next_hud=0
	update_label()

func update_label():
	label="Ermo Engine Lab · %d inimigos · FX %s · Vida %d · Abates %d · Tick %d"%[sim.n,"reduzido" if reduced else "completo",sim.hp,sim.kills,sim.tick]
	next_hud=Time.get_ticks_msec()+50

func _process(dt:float):
	if sim==null or finish_pending:return
	if bench:
		var now=Time.get_ticks_usec()
		if frame_index>warmup and previous>0:samples.append((now-previous)/1000.0)
		previous=now
		if samples.size()>=measured:
			finish_pending=true
			var c=scenarios[case_index]
			var row=result_row("integrated",c[0],c[2],c[1],0,step_samples,samples)
			write_row(row)
			if not row.valid or row.samples!=measured:
				printerr("GRAPHICS RESULT FAIL");get_tree().quit(1);return
			if not captures.is_empty():
				get_viewport().get_texture().get_image().save_png(captures+"/godot-%d-%s-%d.png"%c)
			case_index+=1
			start_case()
			return
		var start=Time.get_ticks_usec()
		sim.step_scripted()
		if frame_index>=warmup:step_samples.append((Time.get_ticks_usec()-start)/1000.0)
		frame_index+=1
	else:
		var mx=int(Input.is_physical_key_pressed(KEY_D) or Input.is_physical_key_pressed(KEY_RIGHT))-int(Input.is_physical_key_pressed(KEY_A) or Input.is_physical_key_pressed(KEY_LEFT))
		var my=int(Input.is_physical_key_pressed(KEY_S) or Input.is_physical_key_pressed(KEY_DOWN))-int(Input.is_physical_key_pressed(KEY_W) or Input.is_physical_key_pressed(KEY_UP))
		if Input.get_connected_joypads().size()>0:
			var pad=Input.get_connected_joypads()[0]
			var axis=Vector2(Input.get_joy_axis(pad,JOY_AXIS_LEFT_X),Input.get_joy_axis(pad,JOY_AXIS_LEFT_Y))
			if absf(axis.x)>0.3:mx=int(signf(axis.x))
			if absf(axis.y)>0.3:my=int(signf(axis.y))
		accum+=minf(dt,0.10)
		while accum>=1.0/60:
			var dashing=Input.is_physical_key_pressed(KEY_SPACE)
			if Input.get_connected_joypads().size()>0:dashing=dashing or Input.is_joy_button_pressed(Input.get_connected_joypads()[0],JOY_BUTTON_A)
			sim.step(mx,my,dashing);accum-=1.0/60
	if Time.get_ticks_msec()>=next_hud:update_label()
	queue_redraw()

func _unhandled_key_input(event:InputEvent):
	if bench or not event is InputEventKey or not event.pressed or event.echo:return
	if event.keycode==KEY_F:reduced=not reduced
	if event.keycode in [KEY_1,KEY_2,KEY_3]:
		sim=Core.new([160,300,500][event.keycode-KEY_1],1313)
	if event.keycode==KEY_ESCAPE:get_tree().quit()

func make_primitive(kind:String)->Texture2D:
	var size=64 if kind!="spark" else 4
	var img=Image.create_empty(size,size,false,Image.FORMAT_RGBA8)
	for yy in range(size):
		for xx in range(size):
			var dx=2*xx+1-size;var dy=2*yy+1-size
			var d=dx*dx+dy*dy
			var alpha=0
			if kind=="shadow":alpha=120 if d<=1900 else 50 if d<=3969 else 0
			elif kind=="ring":alpha=210 if d>=3300 and d<=3969 else 32 if d<=3969 else 0
			else:alpha=230
			img.set_pixel(xx,yy,Color(1,1,1,alpha/255.0))
	return ImageTexture.create_from_image(img)

func sprite_draw(frame_index_value:int,pos:Vector2,height:float,flipped:bool):
	var f=frames[frame_index_value]
	var scale_size=height/float(f.h)
	var size=Vector2(f.w,f.h)*scale_size
	draw_set_transform(pos,0,Vector2(-1 if flipped else 1,1))
	draw_texture_rect_region(sheets[f.sheet],Rect2(-Vector2(f.cx,f.cy)*size,size),Rect2(f.x,f.y,f.w,f.h))
	draw_set_transform(Vector2.ZERO)

func shadow_draw(frame_index_value:int,pos:Vector2,height:float):
	var f=frames[frame_index_value]
	var width=maxf(12,float(f.cw)*height*1.9)
	draw_texture_rect(shadow,Rect2(pos-Vector2(width*0.5,4),Vector2(width,8)),false,Color("#0a1212"))

func _draw():
	if sim==null or sheets.is_empty():return
	for yy in range(0,H,160):
		for xx in range(0,W,160):
			draw_texture_rect_region(sheets.terreno,Rect2(xx,yy,160,160),Rect2(0,0,80,80))
	# Locked danger markers are rendered independently of FX quality.
	for i in range(sim.n):
		if sim.wind[i]>0:
			var q=Vector2(sim.target_x[i],sim.target_y[i])/10
			draw_texture_rect(ring,Rect2(q-Vector2.ONE*70,Vector2.ONE*140),false,Color("#f29b79"))
	var heroes=Vector2(sim.px,sim.py)/10
	for i in range(sim.n):
		shadow_draw(sim.enemy_frame(i),Vector2(sim.x[i],sim.y[i])/10,Core.SIZES[i%5])
	shadow_draw(sim.hero_frame(),heroes,96)
	var indices:Array[int]=[]
	for i in range(-1,sim.n):indices.append(i)
	indices.sort_custom(func(a,b):return ((sim.py if a<0 else sim.y[a]) < (sim.py if b<0 else sim.y[b])) or ((sim.py if a<0 else sim.y[a]) == (sim.py if b<0 else sim.y[b]) and a<b))
	for i in indices:
		if i<0:sprite_draw(sim.hero_frame(),heroes,96,sim.flip)
		else:sprite_draw(sim.enemy_frame(i),Vector2(sim.x[i],sim.y[i])/10,Core.SIZES[i%5],sim.px<sim.x[i])
	var particles=52 if reduced else 220
	if bench or sim.attack_anim>0:
		for i in range(particles):
			var ox=((i*73+sim.tick*17)%241)-120
			var oy=((i*113+sim.tick*13)%163)-81
			draw_texture_rect(spark,Rect2(heroes+Vector2(ox,oy-22),Vector2(3,3)),false,Color("#d6bb83"))
	draw_rect(Rect2(0,0,1280,38),Color(0.04,0.08,0.07,0.85))
	draw_string(font,Vector2(12,26),label,HORIZONTAL_ALIGNMENT_LEFT,-1,18,Color("#f5e7c8"))
	if not bench:
		draw_string(font,Vector2(12,H-10),"WASD/setas ou analógico • Espaço/A esquiva • F efeitos • 1/2/3 horda",HORIZONTAL_ALIGNMENT_LEFT,-1,16,Color("#f5e7c8"))
