extends Node
# Real Control sizing and GUI event dispatch with a deterministic profile.
# Runs on Linux and Windows headless; does not claim a visual GPU test.
var failures=0
var checks=0
var viewport:SubViewport
var view
const MAIN=preload("res://main.tscn")

func check(ok:bool,message:String):
	checks+=1
	if not ok:
		failures+=1
		printerr("FAIL ",message)
	else:print("PASS ",message)

func _ready():
	call_deferred("run")

func settle():
	for i in range(5):await get_tree().process_frame

func find_button(node:Node,label:String) -> Button:
	for child in node.get_children():
		if child is Button and child.text.strip_edges().trim_prefix("›").strip_edges()==label and child.is_visible_in_tree():return child
		var found=find_button(child,label)
		if found!=null:return found
	return null

func find_enabled(node:Node,label:String) -> Button:
	for child in node.get_children():
		if child is Button and child.text.strip_edges().begins_with(label) and child.is_visible_in_tree() and not child.disabled:return child
		var found=find_enabled(child,label)
		if found!=null:return found
	return null

func find_label(node:Node,label:String) -> Label:
	for child in node.get_children():
		if child is Label and child.text.begins_with(label) and child.is_visible_in_tree():return child
		var found=find_label(child,label)
		if found!=null:return found
	return null

func in_view(c:Control) -> bool:
	if not is_instance_valid(c) or not c.is_visible_in_tree():return false
	var r=c.get_global_rect()
	if r.size.x<72 or r.size.y<20 or r.position.x<-1 or r.position.y<-1 or r.end.x>viewport.size.x+1 or r.end.y>viewport.size.y+1:return false
	var p=c.get_parent()
	while p!=null:
		if p is ScrollContainer and not p.get_global_rect().grow(1).encloses(r):return false
		p=p.get_parent()
	return true

func reveal(b:Button):
	if not is_instance_valid(b):return
	var p=b.get_parent()
	while p!=null:
		if p is ScrollContainer:p.ensure_control_visible(b)
		p=p.get_parent()
	await settle()

func click(b:Button) -> bool:
	if not is_instance_valid(b) or b.disabled:return false
	await reveal(b)
	if not in_view(b):
		printerr("Button not in viewport ",b.text," ",b.get_global_rect())
		return false
	var point=b.get_global_rect().get_center()
	var move=InputEventMouseMotion.new()
	move.position=point
	move.global_position=point
	viewport.push_input(move,true)
	var event=InputEventMouseButton.new()
	event.position=point
	event.global_position=point
	event.button_index=MOUSE_BUTTON_LEFT
	event.pressed=true
	viewport.push_input(event,true)
	event=event.duplicate()
	event.pressed=false
	viewport.push_input(event,true)
	await settle()
	return true

func press_key(key:Key):
	var ev=InputEventKey.new()
	ev.keycode=key
	ev.physical_keycode=key
	ev.pressed=true
	viewport.push_input(ev,true)
	ev=ev.duplicate()
	ev.pressed=false
	viewport.push_input(ev,true)
	await settle()

func press_pad(index:JoyButton):
	var ev=InputEventJoypadButton.new()
	ev.button_index=index
	ev.pressed=true
	viewport.push_input(ev,true)
	ev=ev.duplicate()
	ev.pressed=false
	viewport.push_input(ev,true)
	await settle()

func art_nodes(node:Node) -> Array:
	var found=[]
	if node.has_meta("art_key"):found.append(node)
	for child in node.get_children():found.append_array(art_nodes(child))
	return found

func art_valid(node:Control) -> bool:
	var expected=Data.art_texture(node.get_meta("art_key"))
	if expected==null:return false
	if node is TextureRect:return node.texture==expected and (node.custom_minimum_size.x>=24 or str(node.get_meta("art_key")).begins_with("biome:"))
	if node is Button:return node.icon==expected and node.expand_icon
	return false

func test_size(res:Vector2i):
	viewport.size=res
	await settle()
	var prefix="%dx%d "%[res.x,res.y]
	check(view.size.is_equal_approx(Vector2(res)),prefix+"viewport adapted")
	var version=find_label(view.ui,str(ProjectSettings.get_setting("application/config/version")))
	check(is_instance_valid(version) and version.get_line_count()==1 and in_view(find_button(view.ui,"JOGAR")),prefix+"title footer does not wrap")
	check(await click(find_button(view.ui,"CONTROLES E OPÇÕES")) and view.mode=="settings",prefix+"open controls by click")
	var controls=find_label(view.ui,"WASD")
	var back=find_button(view.ui,"Voltar")
	check(is_instance_valid(controls) and controls.size.x>=250 and controls.get_line_count()<=2,prefix+"controls readable")
	check(in_view(back) and back.size.y<80,prefix+"fixed back visible")
	check(await click(back) and view.mode=="title",prefix+"return controls by click")
	await click(find_button(view.ui,"CONTROLES E OPÇÕES"))
	await press_key(KEY_ESCAPE)
	check(view.mode=="title",prefix+"Escape returns")
	await click(find_button(view.ui,"CONTROLES E OPÇÕES"))
	await press_pad(JOY_BUTTON_B)
	check(view.mode=="title",prefix+"B returns")
	check(await click(find_button(view.ui,"CONTA GOOGLE E NUVEM")) and view.mode=="cloud",prefix+"open cloud")
	check(await click(find_button(view.ui,"Voltar ao menu")) and view.mode=="title",prefix+"return cloud")
	if res==Vector2i(960,540):
		await click(find_button(view.ui,"CONTROLES E OPÇÕES"))
		check(await click(find_button(view.ui,"Efeitos de combate: completos")) and view.reduced_fx,prefix+"reduced effects option")
		check(await click(find_button(view.ui,"Efeitos de combate: reduzidos")) and not view.reduced_fx,prefix+"complete effects option")
		check(await click(find_button(view.ui,"Voltar")) and view.mode=="title",prefix+"return visual options")
	check(await click(find_button(view.ui,"JOGAR")) and view.mode=="camp",prefix+"open camp")
	# Test all sidebar tabs with actual clicks and scrolling (not show_camp calls).
	for tab in view.ORDER:
		var group=view.group_for(tab)
		if view.menu_group!=group:
			check(await click(view.group_tabs[group]),prefix+"open section "+view.GROUPS[group][0])
		var ok=await click(find_button(view.ui,view.NAV[tab]))
		check(ok and view.mode=="camp" and view.current==tab and view.content.get_child_count()>0,prefix+"navigation "+tab)
		var stats=find_label(view.ui,Data.catalog.heroes[Save.profile.character].name+"  ·  ")
		var menu=find_button(view.ui,"Menu principal")
		var start=find_button(view.ui,"INICIAR CAÇADA")
		check(is_instance_valid(stats) and stats.get_line_count()==1 and in_view(menu) and menu.size.y<80 and in_view(start),prefix+"header/footer "+tab)
		check(view.content.size.x>=res.x-380 and view.content.size.x<=res.x-240,prefix+"content width "+tab)
		var nav=find_button(view.ui,view.NAV[tab])
		check(nav.has_meta("art_key") and art_valid(nav),prefix+"atlas navigation "+tab)
		if tab=="talents":
			var heading=find_label(view.content,Data.catalog.heroes[Save.profile.character].name+" · ")
			check(is_instance_valid(heading) and heading.get_line_count()==1 and heading.size.x>=240 and heading.size.y<70,prefix+"talent heading stays on one line")
		var illustrated=art_nodes(view.content)
		check(not illustrated.is_empty(),prefix+"illustrated content "+tab)
		check(illustrated.all(art_valid),prefix+"valid card atlas "+tab)
	# Learning a talent recreates the current camp page inside its click callback.
	await click(view.group_tabs[1])
	await click(find_button(view.ui,"Talentos"))
	var mastery=Save.profile.mastery[Save.profile.character]
	mastery.points=3
	mastery.earned=3
	await click(find_button(view.ui,"Talentos"))
	var talent=find_enabled(view.content,"Aprender")
	var talent_ok=await click(talent)
	check(talent_ok and mastery.nodes.size()>0 and view.current=="talents",prefix+"learn talent using GUI")
	Save.respec(Save.profile.character)
	check(await click(find_button(view.ui,"Menu principal")) and view.mode=="title",prefix+"camp back click")
	await click(find_button(view.ui,"JOGAR"))
	await press_key(KEY_ESCAPE)
	check(view.mode=="title",prefix+"camp Escape")
	await click(find_button(view.ui,"JOGAR"))
	await press_pad(JOY_BUTTON_B)
	check(view.mode=="title",prefix+"camp B")

# No direct calls to page handlers: send real viewport events.
func focused()->String:
	var owner=viewport.gui_get_focus_owner()
	return view.focus_id(owner) if owner is Button else ""

func press_axis(axis:JoyAxis,value:float):
	var ev=InputEventJoypadMotion.new()
	ev.axis=axis
	ev.axis_value=value
	viewport.push_input(ev,true)
	await settle()
	ev=ev.duplicate()
	ev.axis_value=0
	viewport.push_input(ev,true)
	await settle()

func focus_is_live()->bool:
	var owner=viewport.gui_get_focus_owner()
	return is_instance_valid(owner) and owner is Button and not owner.disabled and owner.is_visible_in_tree() and in_view(owner)

func test_gamepad_and_keyboard():
	viewport.size=Vector2i(1280,720)
	view.show_title()
	await settle()
	check(focused()=="JOGAR","initial keyboard focus on play")
	await press_pad(JOY_BUTTON_DPAD_DOWN)
	check(focused()=="CONTROLES E OPÇÕES","D-pad down from play")
	await press_pad(JOY_BUTTON_A)
	check(view.mode=="settings","A confirms settings")
	check(await click(find_button(view.ui,"Diagnóstico de desempenho: desligado")) and view.show_diagnostics,"enable local diagnostic setting")
	check(await click(find_button(view.ui,"Diagnóstico de desempenho: ligado")) and not view.show_diagnostics,"disable local diagnostic setting")
	check(await click(find_button(view.ui,"Diagnóstico de desempenho: desligado")) and view.show_diagnostics,"restore enabled setting for HUD validation")
	await press_pad(JOY_BUTTON_B)
	check(view.mode=="title","B returns title")
	await press_key(KEY_ENTER)
	check(view.mode=="camp" and view.current=="contracts","Enter enters contracts")
	await press_pad(JOY_BUTTON_DPAD_RIGHT)
	check(focus_is_live() and focused().begins_with("map:"),"D-pad right reaches map list")
	var first=focused()
	await press_axis(JOY_AXIS_LEFT_Y,0.92)
	check(focus_is_live() and focused()!=first and focused().begins_with("map:"),"left stick moves to next map")
	var desired=focused().trim_prefix("map:")
	await press_pad(JOY_BUTTON_A)
	check(Save.profile.selected==desired and focused()=="map:"+desired,"A selects map and restores focus")
	await press_pad(JOY_BUTTON_RIGHT_SHOULDER)
	check(view.current=="heroes" and view.menu_group==1 and focus_is_live(),"RB opens Vigia section")
	await press_key(KEY_S)
	check(focused()=="nav:talents","WASD navigation uses same focus graph")
	await press_key(KEY_ENTER)
	check(view.current=="talents" and focus_is_live(),"Enter opens talents")
	var mastery=Save.profile.mastery[Save.profile.character]
	mastery.earned=4
	mastery.points=4
	view.show_camp("talents")
	await settle()
	await press_pad(JOY_BUTTON_DPAD_RIGHT)
	check(focus_is_live() and focused().begins_with("talent:"),"D-pad enters talent tree")
	var first_node=focused().trim_prefix("talent:")
	await press_pad(JOY_BUTTON_A)
	check(first_node in mastery.nodes and focus_is_live() and focused().begins_with("talent:"),"controller learns and repositions to eligible node")
	var reset=find_button(view.content,"Redistribuir pontos")
	reset.grab_focus()
	await settle()
	await press_pad(JOY_BUTTON_A)
	check(view.confirmation_open and focused()=="Cancelar","controller opens in-game confirmation with safe default")
	await press_pad(JOY_BUTTON_B)
	check(not view.confirmation_open and focused()=="Redistribuir pontos" and first_node in mastery.nodes,"B cancels and restores prior focus")
	await press_pad(JOY_BUTTON_A)
	await press_pad(JOY_BUTTON_DPAD_RIGHT)
	check(focused()=="Confirmar","D-pad reaches confirm")
	await press_pad(JOY_BUTTON_A)
	check(not view.confirmation_open and Save.profile.mastery[Save.profile.character].nodes.is_empty(),"A confirms talent reset")
	await press_key(KEY_E)
	check(view.current=="village" and view.menu_group==2,"E opens camp section")
	await press_pad(JOY_BUTTON_RIGHT_SHOULDER)
	check(view.current=="bestiary" and view.menu_group==3,"RB opens Codice")
	await press_key(KEY_D)
	check(focus_is_live(),"keyboard reaches bestiary")
	await press_pad(JOY_BUTTON_B)
	check(view.mode=="title","B leaves grouped camp")
	await press_key(KEY_ENTER)
	await press_key(KEY_Q)
	check(view.menu_group==3 and view.current=="bestiary","Q wraps from first to final section")
	# All groups and pages are traversable with shoulder and directional controls.
	for gi in range(view.GROUPS.size()):
		var expected=view.GROUPS[view.menu_group][1]
		for ix in range(expected.size()):
			if view.current!=expected[ix]:
				await press_pad(JOY_BUTTON_A)
			check(view.current==expected[ix] and focus_is_live(),"section/controller opens "+str(expected[ix]))
			if ix<expected.size()-1:
				await press_pad(JOY_BUTTON_DPAD_DOWN)
		await press_pad(JOY_BUTTON_RIGHT_SHOULDER)
	await press_pad(JOY_BUTTON_B)
	check(view.mode=="title","B after all pages returns title")

func run():
	Save.test_mode=true
	Save.reset()
	Save.refresh()
	viewport=SubViewport.new()
	viewport.size=Vector2i(1280,720)
	viewport.gui_embed_subwindows=true
	add_child(viewport)
	view=MAIN.instantiate()
	viewport.add_child(view)
	await settle()
	check(Data.icons.size()==81,"all 81 original atlas cells")
	check(Data.scenery.size()==23 and Data.scenery.values().all(func(t):return t!=null and t.get_width()>10 and t.get_height()>10),"all 23 original environment and familiar sprites")
	for group in Data.ART_ATLASES:
		var sheet=Data.ART_ATLASES[group]
		var distinct={}
		for id in sheet[3]:
			var tex=Data.art_texture(group+":"+id)
			if tex is AtlasTexture and tex.region.size.x>0 and tex.region.size.y>0:distinct[str(tex.region)]=true
		check(distinct.size()==sheet[3].size(),"distinct valid cells "+group)
	check(Data.ui_art.forest.region.size==Data.ui_art.crypt.region.size and Data.ui_art.forest.region.size.x==768 and Data.ui_art.forest.region.size.y==256 and Data.ui_art.crypt.region.position==Vector2(768,512),"biomes use actual 2x4 sheet")
	check(Data.ART_ALIASES.keys().all(func(key):return Data.art_texture(key)!=null),"all aliases resolve")
	await test_gamepad_and_keyboard()
	for res in [Vector2i(960,540),Vector2i(1280,720),Vector2i(1920,1080),Vector2i(2560,1080)]:
		await test_size(res)
	# Resize an existing page; no rebuilding necessary for card layout.
	viewport.size=Vector2i(960,540)
	await settle()
	await click(find_button(view.ui,"JOGAR"))
	await click(view.group_tabs[1])
	await click(find_button(view.ui,"Equipamento"))
	var grid=view.card_grids[0]
	check(grid.columns==2,"compact cards in two columns")
	viewport.size=Vector2i(1920,1080)
	await settle()
	check(grid.columns==3,"cards reflow on live resize")
	viewport.size=Vector2i(960,540)
	await settle()
	Save.profile.selected="forest"
	check(await click(find_button(view.ui,"INICIAR CAÇADA")) and view.mode=="playing","start hunt by GUI")
	view.arena.auto_sim=true
	check(view.hud.actions.size()==7,"seven illustrated combat slots")
	await settle()
	check(is_instance_valid(view.diagnostic_label) and view.diagnostic_label.is_visible_in_tree() and view.frame_stats.samples.size()>0,"opt-in active frame diagnostics")
	check(Rect2(Vector2.ZERO,Vector2(viewport.size)).encloses(view.diagnostic_label.get_global_rect()),"diagnostic label in compact HUD")
	var site=view.arena.sites.filter(func(item):return item.type=="story")[0]
	view.arena.p.pos=site.pos
	view.arena.interact()
	await settle()
	check(view.mode=="story" and view.arena.paused and focused()=="Voltar sem decidir","story defaults to cancel on gamepad")
	await press_pad(JOY_BUTTON_A)
	check(view.mode=="playing" and not Save.profile.legacy.choices.has("pilgrim") and not site.used,"default A cancels without permanent choice")
	view.arena.interact()
	await settle()
	await press_pad(JOY_BUTTON_B)
	check(view.mode=="playing" and not Save.profile.legacy.choices.has("pilgrim"),"B cancels story without saving")
	view.arena.interact()
	await settle()
	var confirm=find_button(view.overlay,"Confirmar escolha permanente")
	check(await click(confirm) and view.mode=="playing" and Save.profile.legacy.choices.pilgrim=="mercy","explicit click commits narrative choice")
	for key in view.hud.actions:
		var entry=view.hud.actions[key]
		var rect=entry.art.get_global_rect()
		check(art_valid(entry.art) and rect.size.x>=30 and Rect2(Vector2.ZERO,Vector2(viewport.size)).encloses(rect) and entry.label.size.x>=34,"visible combat atlas "+key)
	view.arena.offer()
	await settle()
	var offered=art_nodes(view.overlay)
	check(view.mode=="choice" and offered.size()==3 and offered.all(art_valid),"three illustrated level-up cards")
	check(await click(find_enabled(view.overlay,"Aprender")) and view.mode=="playing","choose illustrated upgrade")
	await press_key(KEY_ESCAPE)
	check(view.mode=="pause" and in_view(find_button(view.overlay,"RETOMAR")),"pause and visible resume")
	check(await click(find_button(view.overlay,"Mapa e detalhes")) and view.mode=="map","map via pause button")
	check(await click(find_button(view.overlay,"RETOMAR")) and view.mode=="playing","resume from map at 960x540")
	await press_key(KEY_ESCAPE)
	await press_pad(JOY_BUTTON_B)
	check(view.mode=="playing","controller B resumes")
	view.arena.finish(false)
	await settle()
	check(view.mode=="result","result screen")
	check(await click(find_button(view.overlay,"VOLTAR AO ACAMPAMENTO")) and view.mode=="camp","return from results by click")
	viewport.queue_free()
	await settle()
	print("UI RESULT ",checks-failures,"/",checks," checks passed")
	get_tree().quit(0 if failures==0 else 1)
