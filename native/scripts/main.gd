extends Control
const Arena = preload("res://scripts/arena.gd")
const BG = Color("#0d1815")
const PANEL = Color("#15231f")
const GOLD = Color("#d9b77b")
const CREAM = Color("#e8ddc8")
const MUTED = Color("#aab8ab")
const ORDER = ["contracts","heroes","talents","gear","weapons","alchemy","bestiary","endgame","night","legacy","challenges","village","war","trade","oaths","stories"]
const NAV = {"contracts":"Contratos","heroes":"Vigias","gear":"Equipamento","weapons":"Árvores de armas","alchemy":"Alquimia","bestiary":"Bestiário","legacy":"Legado","challenges":"Desafios","village":"Pedra do Freixo","talents":"Talentos","endgame":"Fim do Ermo","night":"Campanha lunar","war":"Guerra do Ermo","trade":"Intendência","oaths":"Juramentos","stories":"Crônicas e segredos"}
var arena: Node2D
var ui: Control
var content: VBoxContainer
var header: Label
var current = "contracts"
var mode = "title"
var deep = false
var run_kind="contract"
var step_audio:AudioStreamPlayer
var roar_audio:AudioStreamPlayer
var step_sound_clock=0.0
var selected_weapon = "blade"
var music: AudioStreamPlayer
var ambience: AudioStreamPlayer
var overlay: Control
var hud: Dictionary = {}
var status_label: Label
var status_time = 0.0
var pending_import = ""
var last_result = {}
var ui_font: SystemFont
var title_font: SystemFont
var status = ""
var card_grids: Array[GridContainer] = []
var reduced_fx=false

func _ready():
	var options=ConfigFile.new()
	if not Save.test_mode and options.load("user://visual-options.cfg")==OK:
		reduced_fx=bool(options.get_value("visual","reduced_fx",false))
	setup_inputs()
	create_theme()
	music = AudioStreamPlayer.new()
	music.stream=load("res://assets/audio/vigilia-das-cinzas.mp3")
	music.volume_db=-17
	add_child(music)
	if music.stream is AudioStreamMP3:
		music.stream.loop=true
	if DisplayServer.get_name()!="headless":
		music.play()
	ambience=AudioStreamPlayer.new()
	ambience.volume_db=-24
	add_child(ambience)
	step_audio=AudioStreamPlayer.new()
	step_audio.stream=load("res://assets/audio/step-earth-1.mp3")
	step_audio.volume_db=-23
	add_child(step_audio)
	roar_audio=AudioStreamPlayer.new()
	roar_audio.stream=load("res://assets/audio/creature-boss.mp3")
	roar_audio.volume_db=-17
	add_child(roar_audio)
	Cloud.changed.connect(func():
		if mode=="cloud":show_cloud())
	show_title()
	if "--native-smoke" in OS.get_cmdline_user_args():call_deferred("native_smoke")

func create_theme():
	ui_font=SystemFont.new()
	ui_font.font_names=PackedStringArray(["Segoe UI","DejaVu Sans","Arial"])
	title_font=SystemFont.new()
	title_font.font_names=PackedStringArray(["Georgia","Liberation Serif","Times New Roman"])
	var t=Theme.new()
	t.default_font=ui_font
	t.default_font_size=18
	t.set_color("font_color","Label",CREAM)
	for state in ["normal","hover","pressed","focus","disabled"]:
		var fill=PANEL
		var border=Color("#4c5a47")
		if state=="hover" or state=="focus":
			fill=Color("#354031")
			border=GOLD
		elif state=="pressed":
			fill=Color("#69563a")
			border=GOLD
		elif state=="disabled":
			fill=Color("#15201e")
			border=Color("#34423a")
		t.set_stylebox(state,"Button",box(fill,border,5))
		t.set_color("font_color" if state=="normal" else "font_"+state+"_color","Button",CREAM if state!="disabled" else Color("#68786d"))
	t.set_stylebox("panel","PanelContainer",box(PANEL,Color("#52604b"),2))
	t.set_stylebox("background","ProgressBar",box(Color("#202c27"),Color("#45564a"),3))
	t.set_stylebox("fill","ProgressBar",box(Color("#ba7757"),Color("#ba7757"),3))
	t.set_constant("separation","VBoxContainer",9)
	t.set_constant("separation","HBoxContainer",10)
	t.set_constant("h_separation","GridContainer",12)
	t.set_constant("v_separation","GridContainer",12)
	theme=t

func box(fill:Color,border:Color=Color.TRANSPARENT,radius:int=3) -> StyleBoxFlat:
	var s=StyleBoxFlat.new()
	s.bg_color=fill
	s.border_color=border
	s.set_border_width_all(1)
	s.set_corner_radius_all(radius)
	s.content_margin_left=12
	s.content_margin_right=12
	s.content_margin_top=8
	s.content_margin_bottom=8
	return s

func full(n: Control):
	n.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)

# A pressed signal may still be on the GUI dispatch stack. Hide now,
# delete at the end of the frame, and ignore callbacks from retired screens.
func retire(control:Control):
	if is_instance_valid(control):
		control.hide()
		control.queue_free()

func clear_ui():
	retire(ui)
	card_grids.clear()
	ui=Control.new()
	ui.mouse_filter=Control.MOUSE_FILTER_IGNORE
	add_child(ui)
	full(ui)
	overlay=null
	hud.clear()

func background(image: String = "", darkness: float = 0.65):
	var fallback=ColorRect.new()
	fallback.color=BG
	ui.add_child(fallback)
	full(fallback)
	if not image.is_empty():
		var bg=TextureRect.new()
		bg.texture=load(image)
		bg.expand_mode=TextureRect.EXPAND_IGNORE_SIZE
		bg.stretch_mode=TextureRect.STRETCH_KEEP_ASPECT_COVERED
		ui.add_child(bg)
		full(bg)
		var shade=ColorRect.new()
		shade.color=Color(0.025,0.055,0.045,darkness)
		ui.add_child(shade)
		full(shade)
		shade.mouse_filter=Control.MOUSE_FILTER_IGNORE

func margin(parent: Control,x:int=34,y:int=24) -> MarginContainer:
	var m=MarginContainer.new()
	parent.add_child(m)
	full(m)
	for pair in [["left",x],["right",x],["top",y],["bottom",y]]:
		m.add_theme_constant_override("margin_"+pair[0],pair[1])
	return m

func text_line(parent: Node,value:String,size:int=18,color:Color=CREAM,serif:bool=false) -> Label:
	var l=Label.new()
	l.text=value
	l.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
	l.size_flags_horizontal=Control.SIZE_EXPAND_FILL
	l.add_theme_font_size_override("font_size",size)
	l.add_theme_color_override("font_color",color)
	if serif:
		l.add_theme_font_override("font",title_font)
	parent.add_child(l)
	return l

func button(parent:Node,caption:String,action:Callable,enabled:bool=true) -> Button:
	var b=Button.new()
	b.text=caption
	b.custom_minimum_size=Vector2(100,48)
	b.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
	b.disabled=not enabled
	b.size_flags_horizontal=Control.SIZE_EXPAND_FILL
	b.pressed.connect(func():
		if is_instance_valid(b) and b.is_visible_in_tree() and not b.is_queued_for_deletion() and not b.disabled:
			action.call(),CONNECT_DEFERRED)
	parent.add_child(b)
	return b

func decorate_button(b:Button,key:String,icon_size:int=30) -> Button:
	b.icon=Data.art_texture(key)
	b.expand_icon=true
	b.add_theme_constant_override("icon_max_width",icon_size)
	b.set_meta("art_key",key)
	return b

func art_heading(parent:Node,key:String,value:String,font_size:int=20,color:Color=GOLD,art_size:int=42,serif:bool=true) -> Label:
	var row=HBoxContainer.new()
	row.add_theme_constant_override("separation",8)
	parent.add_child(row)
	var icon=texture(row,Data.art_texture(key),Vector2(art_size,art_size))
	icon.size_flags_vertical=Control.SIZE_SHRINK_CENTER
	icon.set_meta("art_key",key)
	var label=text_line(row,value,font_size,color,serif)
	label.size_flags_vertical=Control.SIZE_SHRINK_CENTER
	return label

func panel(parent:Node,fill:Color=PANEL) -> VBoxContainer:
	var p=PanelContainer.new()
	p.add_theme_stylebox_override("panel",box(fill,Color("#59634d"),4))
	parent.add_child(p)
	p.size_flags_horizontal=Control.SIZE_EXPAND_FILL
	var v=VBoxContainer.new()
	p.add_child(v)
	return v

func texture(parent:Node,tex:Texture2D,size:Vector2,cover:bool=false) -> TextureRect:
	var r=TextureRect.new()
	r.texture=tex
	if tex!=null and tex.get_size() in [Vector2(48,48),Vector2(96,96)]:r.texture_filter=CanvasItem.TEXTURE_FILTER_NEAREST
	r.custom_minimum_size=size
	r.expand_mode=TextureRect.EXPAND_IGNORE_SIZE
	r.stretch_mode=TextureRect.STRETCH_KEEP_ASPECT_COVERED if cover else TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	r.mouse_filter=Control.MOUSE_FILTER_IGNORE
	parent.add_child(r)
	return r

func gap(parent:Node,sz:int=10):
	var c=Control.new()
	c.custom_minimum_size=Vector2(0,sz)
	parent.add_child(c)

func setup_inputs():
	var keys={"move_left":[KEY_A,KEY_LEFT],"move_right":[KEY_D,KEY_RIGHT],"move_up":[KEY_W,KEY_UP],"move_down":[KEY_S,KEY_DOWN],"dash":[KEY_SPACE],"interact":[KEY_G],"pause":[KEY_ESCAPE,KEY_P],"map":[KEY_M],"fullscreen":[KEY_F11]}
	for action in keys:
		if not InputMap.has_action(action):
			InputMap.add_action(action,0.2)
		for key in keys[action]:
			var ev=InputEventKey.new()
			ev.physical_keycode=key
			if not InputMap.action_has_event(action,ev):InputMap.action_add_event(action,ev)
	var pad={"dash":JOY_BUTTON_A,"interact":JOY_BUTTON_LEFT_SHOULDER,"pause":JOY_BUTTON_START,"map":JOY_BUTTON_BACK}
	for action in pad:
		var ev=InputEventJoypadButton.new()
		ev.button_index=pad[action]
		if not InputMap.action_has_event(action,ev):InputMap.action_add_event(action,ev)
	for entry in [["move_left",JOY_AXIS_LEFT_X,-1.0],["move_right",JOY_AXIS_LEFT_X,1.0],["move_up",JOY_AXIS_LEFT_Y,-1.0],["move_down",JOY_AXIS_LEFT_Y,1.0]]:
		var ev=InputEventJoypadMotion.new()
		ev.axis=entry[1]
		ev.axis_value=entry[2]
		if not InputMap.action_has_event(entry[0],ev):InputMap.action_add_event(entry[0],ev)

	for entry in [["ui_cancel",JOY_BUTTON_B],["ui_accept",JOY_BUTTON_A]]:
		var ev=InputEventJoypadButton.new()
		ev.button_index=entry[1]
		if not InputMap.action_has_event(entry[0],ev):InputMap.action_add_event(entry[0],ev)

# Keep navigation outside every scrollable body.
func scroll_body(parent:Container) -> VBoxContainer:
	var scroll=ScrollContainer.new()
	scroll.size_flags_vertical=Control.SIZE_EXPAND_FILL
	scroll.size_flags_horizontal=Control.SIZE_EXPAND_FILL
	scroll.horizontal_scroll_mode=ScrollContainer.SCROLL_MODE_DISABLED
	scroll.follow_focus=true
	parent.add_child(scroll)
	var body=VBoxContainer.new()
	body.size_flags_horizontal=Control.SIZE_EXPAND_FILL
	scroll.add_child(body)
	return body

func page_header(parent:VBoxContainer,caption:String,back_caption:String,action:Callable,enabled:bool=true) -> Button:
	var top=HBoxContainer.new()
	parent.add_child(top)
	var heading=text_line(top,caption,34,GOLD,true)
	heading.autowrap_mode=TextServer.AUTOWRAP_OFF
	var back=button(top,back_caption,action,enabled)
	back.size_flags_horizontal=Control.SIZE_SHRINK_END
	back.size_flags_vertical=Control.SIZE_SHRINK_CENTER
	back.custom_minimum_size.x=170
	return back

func show_title():
	mode="title"
	if is_instance_valid(arena):
		arena.queue_free()
		arena=null
	clear_ui()
	background("res://assets/ermo-camp.png",0.36)
	var m=margin(ui,58,52)
	var root=VBoxContainer.new()
	m.add_child(root)
	var v=scroll_body(root)
	v.alignment=BoxContainer.ALIGNMENT_CENTER
	v.size_flags_vertical=Control.SIZE_EXPAND_FILL
	text_line(v,"COMPANHIA DOS VIGIAS",16,GOLD)
	text_line(v,"Cinzas do Ermo",66,CREAM,true)
	text_line(v,"O Legado dos Vigias",27,GOLD,true)
	text_line(v,"EDIÇÃO NATIVA · PRÉVIA "+str(ProjectSettings.get_setting("application/config/version")).to_upper(),15,MUTED)
	gap(v,22)
	var rows=VBoxContainer.new()
	rows.size_flags_horizontal=Control.SIZE_SHRINK_BEGIN
	rows.custom_minimum_size=Vector2(370,0)
	v.add_child(rows)
	var play=decorate_button(button(rows,"JOGAR",func(): show_camp("contracts")),"gear:blade",36)
	decorate_button(button(rows,"CONTROLES E OPÇÕES",show_settings),"gear:shield",36)
	decorate_button(button(rows,"IMPORTAR PERFIL WEB (.JSON)",import_dialog),"settlement:map",36)
	decorate_button(button(rows,"CONTA GOOGLE E NUVEM",show_cloud),"reagent:prism",36)
	decorate_button(button(rows,"SAIR",func(): get_tree().quit()),"gear:moon",36)
	gap(v,16)
	text_line(v,"%d vitórias   ·   %d abates   ·   %d marcas"%[Save.profile.wins,Save.profile.kills,Save.profile.marks],17,CREAM)
	if not status.is_empty():
		text_line(v,status,16,GOLD)
	if not Save.save_error.is_empty():
		text_line(v,Save.save_error,16,Color("#e79a75"))
	play.grab_focus()

func show_settings():
	mode="settings"
	clear_ui()
	background("res://assets/ermo-camp.png",0.72)
	var m=margin(ui,34,20)
	var root=VBoxContainer.new()
	m.add_child(root)
	var back=page_header(root,"Controles da Vigília","Voltar",show_title)
	var v=scroll_body(root)
	for pair in [["Mover","WASD / setas · analógico esquerdo"],["Ataques e habilidades","Automáticos · ao alcançar inimigos"],["Esquiva","Espaço · A"],["Guarda e elixir","Automáticos · ao receber dano / vida baixa"],["Interagir","G · LB"],["Mapa / pausa","M / Esc · View / Start"],["Tela cheia","F11"],["Voltar nos menus","Esc · B"]]:
		var row=HBoxContainer.new()
		v.add_child(row)
		var caption=text_line(row,pair[0],19,GOLD)
		caption.custom_minimum_size.x=210
		caption.size_flags_horizontal=Control.SIZE_FILL
		text_line(row,pair[1],19)
	gap(v,10)
	var actions=HBoxContainer.new()
	v.add_child(actions)
	button(actions,"Alternar tela cheia",toggle_fullscreen)
	button(actions,"Música: "+("ligada" if music.playing else "desligada"),func():
		if music.playing: music.stop()
		else: music.play()
		show_settings())
	button(v,"Efeitos de combate: "+("reduzidos" if reduced_fx else "completos"),func():
		reduced_fx=not reduced_fx
		if not Save.test_mode:
			var options=ConfigFile.new()
			options.set_value("visual","reduced_fx",reduced_fx)
			options.save("user://visual-options.cfg")
		show_settings())
	text_line(v,"A edição nativa funciona offline. A importação copia o perfil v7 sem alterar o navegador. A nuvem é opcional e exige confirmação.",16,MUTED)
	text_line(root,"Esc / B · Voltar ao menu",15,MUTED)
	back.grab_focus()

func import_dialog():
	var chooser=FileDialog.new()
	chooser.file_mode=FileDialog.FILE_MODE_OPEN_FILE
	chooser.access=FileDialog.ACCESS_FILESYSTEM
	chooser.filters=PackedStringArray(["*.json ; Perfil exportado de Cinzas do Ermo"])
	chooser.title="Seleciona teu perfil v7 do navegador"
	chooser.use_native_dialog=true
	add_child(chooser)
	chooser.file_selected.connect(func(path):
		pending_import=path
		var confirm=ConfirmationDialog.new()
		confirm.title="Importar uma cópia"
		confirm.dialog_text="Substituir o perfil LOCAL desta edição nativa? A cópia web e o Firebase não serão modificados."
		add_child(confirm)
		confirm.confirmed.connect(func():
			status="Perfil v7 importado. Sistemas ainda não portados foram preservados." if Save.import_web(pending_import) else "Falha na importação. Usa o JSON exportado pela v2.0."
			confirm.queue_free()
			run_kind="contract"
			deep=false
			show_title())
		confirm.canceled.connect(confirm.queue_free)
		confirm.popup_centered()
		chooser.queue_free())
	chooser.canceled.connect(chooser.queue_free)
	chooser.popup_centered_ratio(0.72)

func show_camp(tab:String="contracts"):
	mode="camp"
	current=tab
	Save.refresh()
	if is_instance_valid(arena):
		arena.queue_free()
		arena=null
	clear_ui()
	background("res://assets/pedra-do-freixo.png",0.8)
	var m=margin(ui,24,18)
	var root=VBoxContainer.new()
	m.add_child(root)
	var top=HBoxContainer.new()
	root.add_child(top)
	var title=text_line(top,"Pedra do Freixo",34,GOLD,true)
	title.autowrap_mode=TextServer.AUTOWRAP_OFF
	var stats=text_line(top,"%s  ·  %d marcas"%[Data.catalog.heroes[Save.profile.character].name,Save.profile.marks],20)
	stats.autowrap_mode=TextServer.AUTOWRAP_OFF
	stats.size_flags_horizontal=Control.SIZE_SHRINK_END
	stats.size_flags_vertical=Control.SIZE_SHRINK_CENTER
	var back=button(top,"Menu principal",show_title)
	back.size_flags_horizontal=Control.SIZE_SHRINK_END
	back.size_flags_vertical=Control.SIZE_SHRINK_CENTER
	back.custom_minimum_size.x=170
	var h=HBoxContainer.new()
	root.add_child(h)
	h.size_flags_vertical=Control.SIZE_EXPAND_FILL
	var nav_scroll=ScrollContainer.new()
	nav_scroll.custom_minimum_size=Vector2(225,0)
	nav_scroll.horizontal_scroll_mode=ScrollContainer.SCROLL_MODE_DISABLED
	nav_scroll.follow_focus=true
	h.add_child(nav_scroll)
	var nav=VBoxContainer.new()
	nav.size_flags_horizontal=Control.SIZE_EXPAND_FILL
	nav_scroll.add_child(nav)
	for id in ORDER:
		var b=decorate_button(button(nav,NAV[id],func(): show_camp(id)),"tab:"+id,29)
		b.alignment=HORIZONTAL_ALIGNMENT_LEFT
		if id==tab:
			b.add_theme_stylebox_override("normal",box(Color("#384436"),GOLD,4))
			b.grab_focus()
	var body=VBoxContainer.new()
	body.size_flags_horizontal=Control.SIZE_EXPAND_FILL
	h.add_child(body)
	text_line(body,NAV[tab],30,CREAM,true)
	var scroll=ScrollContainer.new()
	scroll.size_flags_vertical=Control.SIZE_EXPAND_FILL
	scroll.horizontal_scroll_mode=ScrollContainer.SCROLL_MODE_DISABLED
	scroll.follow_focus=true
	body.add_child(scroll)
	content=VBoxContainer.new()
	content.size_flags_horizontal=Control.SIZE_EXPAND_FILL
	scroll.add_child(content)
	match tab:
		"contracts": contracts_page()
		"heroes": heroes_page()
		"talents": talents_page()
		"endgame": endgame_page()
		"night": night_page()
		"war": war_page()
		"trade": trade_page()
		"oaths": oaths_page()
		"stories": stories_page()
		"gear": gear_page()
		"weapons": weapons_page()
		"alchemy": alchemy_page()
		"bestiary": bestiary_page()
		"legacy": legacy_page()
		"challenges": challenges_page()
		"village": village_page()
	var footer=HBoxContainer.new()
	root.add_child(footer)
	var region=Data.catalog.contracts[Save.profile.selected]
	text_line(footer,region.name+(" · descida de 3 andares" if deep and region.get("dungeon",false) else "")+(" · "+Data.catalog.ancestors[Save.profile.endgame.ancestor].title if run_kind=="ancestral" else " · infinita" if run_kind=="endless" else " · cerco" if run_kind=="siege" else " · defesa" if run_kind=="defense" else " · escolta" if run_kind=="escort" else " · provação" if run_kind=="depths" else ""),18,MUTED).size_flags_horizontal=Control.SIZE_EXPAND_FILL
	var start=decorate_button(button(footer,"INICIAR CAÇADA",func(): begin_run(false)),"gear:blade",32)
	start.custom_minimum_size=Vector2(255,52)
	start.size_flags_horizontal=Control.SIZE_SHRINK_END
	start.size_flags_vertical=Control.SIZE_SHRINK_CENTER

func cards(parent:Node,columns:int=3) -> GridContainer:
	var g=GridContainer.new()
	g.set_meta("max_columns",columns)
	g.columns=clampi(int((size.x-310)/250),1,columns)
	card_grids.append(g)
	parent.add_child(g)
	g.size_flags_horizontal=Control.SIZE_EXPAND_FILL
	return g

func _notification(what:int):
	if what==NOTIFICATION_RESIZED:
		for g in card_grids:
			if is_instance_valid(g) and not g.is_queued_for_deletion():
				g.columns=clampi(int((size.x-310)/250),1,int(g.get_meta("max_columns",3)))

func contracts_page():
	text_line(content,"Escolhe o destino. Cinco regiões externas, duas masmorras; a descida é opcional.",17,MUTED)
	var g=cards(content,3)
	for id in Data.BIOME_ORDER.slice(0,7):
		var d=Data.catalog.contracts[id]
		var v=panel(g,Color("#253327") if Save.profile.selected==id else PANEL)
		texture(v,Data.ui_art[id],Vector2(0,110),true).set_meta("art_key","biome:"+id)
		text_line(v,d.name,22,GOLD,true)
		text_line(v,d.difficulty,14,MUTED)
		text_line(v,d.desc,16)
		text_line(v,"Guardião: "+Data.catalog.monsters[d.boss].name,15,MUTED)
		button(v,"Selecionado" if Save.profile.selected==id else "Escolher",func():
			Save.profile.selected=id
			deep=false
			run_kind="contract"
			Save.persist()
			show_camp("contracts"),Save.profile.selected!=id or run_kind!="contract")
		if d.get("dungeon",false):
			button(v,"Descida ativa" if Save.profile.selected==id and deep else "Preparar descida · 3 pisos",func():
				Save.profile.selected=id
				deep=true
				run_kind="contract"
				Save.persist()
				show_camp("contracts"),not (Save.profile.selected==id and deep))
	gap(content,12)
	text_line(content,"Crônicas inacabadas",25,GOLD,true)
	for chain in Data.catalog.chains:
		var q=Save.profile.campaign[chain.id]
		var v=panel(content)
		art_heading(v,"settlement:map",chain.name+" · %d/%d capítulos"%[q.step,chain.quests.size()],22,Color(chain.color),42)
		if q.step>=chain.quests.size():text_line(v,"Crônica concluída",17)
		else:
			var quest=chain.quests[int(q.step)]
			text_line(v,quest.name+" — "+quest.story,17)
			text_line(v,quest.objective+" · %d/%d · +%d marcas"%[q.progress,quest.goal,quest.marks],15,GOLD)
			button(v,"Preparar capítulo",func():Save.profile.selected=quest.contract;run_kind="contract";deep=false;Save.persist();show_camp("contracts"))
	if deep:
		button(content,"Voltar ao contrato normal",func(): deep=false;show_camp("contracts"))

func heroes_page():
	var g=cards(content,3)
	for id in Data.HERO_ORDER:
		var d=Data.catalog.heroes[id]
		var v=panel(g,Color("#26362b") if id==Save.profile.character else PANEL)
		if Data.hero_portraits.has(id):
			var portrait=texture(v,Data.hero_portraits[id],Vector2(0,240))
			portrait.texture_filter=CanvasItem.TEXTURE_FILTER_LINEAR
		else:
			texture(v,Data.hero_texture(id),Vector2(0,155))
		text_line(v,d.name,26,GOLD,true)
		text_line(v,d.title+" · "+d.role,16,MUTED)
		text_line(v,d.passive,15)
		art_heading(v,"skill:"+id,"Automático · "+d.skill,17,GOLD,36,false)
		text_line(v,d.skillDesc,15)
		if id=="edrik":
			text_line(v,"Estocada da Guarda · rompe postura no arco frontal; reage automaticamente a aparos e esquivas perfeitas.",14,CREAM)
			text_line(v,"Bastião de Sal · escudo revida o primeiro impacto e gera Bravura.",14,CREAM)
			var forms=HBoxContainer.new()
			v.add_child(forms)
			for pose in ["cut1","cut2","cleave"]:
				texture(forms,Data.hero_pose("edrik",0,pose),Vector2(56,56))
		if not Save.unlocked(id):
			text_line(v,d.unlock,15,Color("#d69270"))
		button(v,"Selecionado" if id==Save.profile.character else "Escolher" if Save.unlocked(id) else "Bloqueado",func():
			Save.profile.character=id
			Save.persist()
			show_camp("heroes"),Save.unlocked(id) and id!=Save.profile.character)

func gear_page():
	text_line(content,"Equipamentos persistentes · %d/120"%Save.profile.gear.size(),17,MUTED)
	var g=cards(content,3)
	for item in Save.profile.gear:
		var d=Data.catalog.gear[item.template]
		var v=panel(g)
		var rarity=Data.catalog.rarities[item.rarity]
		art_heading(v,"gear:"+item.template,d.name+(" +%d"%int(item.get("forge",0)) if item.get("forge",0)>0 else ""),22,Color(rarity.color),56)
		text_line(v,rarity.name+" · "+d.slot,15,MUTED)
		text_line(v,d.desc,16)
		var stat=[]
		for key in d.stats:
			stat.append("%s %.2f"%[key,float(d.stats[key])*rarity.mult*(1+0.13*int(item.get("forge",0)))])
		text_line(v,", ".join(stat),15)
		var id=item.id
		var equipped=Save.profile.equipped.get(d.slot)==id
		button(v,"Equipado" if equipped else "Equipar",func(): Save.equip(id);show_camp("gear"),not equipped)
		for affix in item.get("affixes",[]):
			if Data.catalog.affixes.has(affix):text_line(v,Data.catalog.affixes[affix].name,15,Color("#a9c9c8"))
		if item.rarity=="legendary":
			text_line(v,Data.catalog.legendary[item.template].name+" · "+Data.catalog.legendary[item.template].desc,15,GOLD)
		if d.slot=="weapon" and item.get("forge",0)<5:
			var c=Save.forge_cost(item)
			button(v,"Forjar +%d · %d marcas · %d %s"%[int(item.get("forge",0))+1,c.marks,c.count,Data.catalog.materials[c.mat].name],func():Save.forge(item);show_camp("gear"),Save.can_forge(item))
		var enchant="ember" if d.slot=="weapon" else "shelter" if d.slot=="armor" else "twilight"
		var enchant_data=Data.catalog.enchants[enchant]
		var ec=Save.enchant_cost(item,enchant)
		art_heading(v,"enchant:"+enchant,enchant_data.name+" · %d/3"%Save.enchant_level(item,enchant)+(" · %d marcas + %d %s"%[ec.marks,ec.count,Data.catalog.materials[enchant_data.mat].name] if Save.enchant_level(item,enchant)<3 else ""),14,MUTED,28,false)
		button(v,"Encantar",func():Save.enchant(item,enchant);show_camp("gear"),Save.can_enchant(item,enchant))

func weapons_page():
	var select=HFlowContainer.new()
	content.add_child(select)
	for id in Data.catalog.weaponPaths:
		var b=decorate_button(button(select,Data.catalog.gear[id].name.split(" ")[0],func(): selected_weapon=id;show_camp("weapons")),"gear:"+id,26)
		b.add_theme_font_size_override("font_size",15)
	var id=selected_weapon
	var tree=Data.catalog.weaponPaths[id]
	var learned=Save.profile.legado.weapons[id]
	art_heading(content,"gear:"+id,tree.name+"  ·  Patente %d/4"%Save.rank(id),25,GOLD,48)
	text_line(content,"Aprende a raiz e os ramos com marcas. Só um ramo fica ativo por arma.",16,MUTED)
	var g=cards(content,2)
	for node in ["root","a1","a2","b1","b2"]:
		var d=Save.tree_entry(id,node)
		var rule=Data.catalog.pathRequire[node]
		var v=panel(g)
		art_heading(v,"power:ascension" if node=="root" else "power:heavy" if node.begins_with("a") else "power:ward",d[0],21,GOLD)
		text_line(v,d[1],16)
		text_line(v,"Patente %d · %d marcas"%[rule.rank,rule.cost],15,MUTED)
		var own=node in learned.nodes
		var available=not own and Save.rank(id)>=rule.rank and Save.profile.marks>=rule.cost and (rule.pre==null or rule.pre in learned.nodes)
		button(v,"Aprendido" if own else "Aprender",func(): Save.learn(id,node);show_camp("weapons"),available)
	for branch in ["a","b"]:
		button(content,"Ramo "+branch.to_upper()+(" · ativo" if learned.path==branch else ""),func(): learned.path=branch;Save.persist();show_camp("weapons"),branch+"1" in learned.nodes and learned.path!=branch)

func alchemy_page():
	var mats=cards(content,3)
	for mat in Data.catalog.materials:
		art_heading(panel(mats),"reagent:"+mat,"%s: %d"%[Data.catalog.materials[mat].name,Save.profile.bag[mat]],16,MUTED,32,false)
	var g=cards(content,2)
	for id in Data.catalog.recipes:
		var d=Data.catalog.recipes[id]
		var v=panel(g)
		art_heading(v,"recipe:"+id,d.name,23,GOLD,50)
		text_line(v,d.desc,16)
		var can=true
		var costs=[]
		for k in d.cost:
			can=can and Save.profile.bag[k]>=d.cost[k]
			costs.append("%d %s"%[d.cost[k],Data.catalog.materials[k].name])
		text_line(v,", ".join(costs)+" · Estoque: %d"%Save.profile.stock[id],15,MUTED)
		button(v,"Fabricar",func():Save.craft(id);show_camp("alchemy"),can)
		var equipped=Save.profile.loadout.oil==id if d.kind=="oil" else Save.profile.loadout.get(id,false)
		button(v,"Desequipar" if equipped else "Preparar próxima caçada",func():
			if d.kind=="oil":
				Save.profile.loadout.oil=null if equipped else id
			else:
				Save.profile.loadout[id]=not equipped
			Save.persist()
			show_camp("alchemy"),equipped or Save.profile.stock[id]>0)

func bestiary_page():
	text_line(content,"39 fichas preservadas da v2.0. Criaturas de conteúdo ainda não portado aparecem como registros.",17,MUTED)
	var g=cards(content,3)
	for id in Data.catalog.monsters:
		if Data.catalog.monsters[id].get("secret",false) and not Save.profile.legacy.discovered.get(id,false):continue
		var d=Data.catalog.monsters[id]
		var v=panel(g)
		texture(v,Data.enemy_texture(id),Vector2(0,105))
		text_line(v,d.name,21,GOLD,true)
		text_line(v,d.family+" · %d abates"%Save.profile.bestiary.get(id,0),14,MUTED)
		text_line(v,d.desc,15)
		for k in d.weak:
			art_heading(v,"damage:"+k,"%s ×%.2f"%[{"steel":"Aço","arcane":"Runa","salt":"Sal","fire":"Fogo","venom":"Veneno"}.get(k,k),d.weak[k]],14,CREAM,25,false)
		text_line(v,d.get("combatTip",""),14,GOLD)
		text_line(v,d.tip,15,MUTED)

func legacy_page():
	text_line(content,"Conquistas · %d/12"%Save.profile.legado.titles.size(),19,GOLD)
	var g=cards(content,2)
	for id in Data.catalog.titles:
		var d=Data.catalog.titles[id]
		var v=panel(g)
		art_heading(v,"reagent:star",d.title,21,GOLD)
		text_line(v,d.desc,15)
		var earned=id in Save.profile.legado.titles
		button(v,"Título ativo" if Save.profile.legado.title==id else "Equipar título" if earned else "Bloqueado",func():
			Save.profile.legado.title=id if Save.profile.legado.title!=id else null
			Save.persist()
			show_camp("legacy"),earned)
	var finale=panel(content)
	text_line(finale,"O Último Limiar",26,GOLD,true)
	text_line(finale,"Usurpador · três fases · 180 segundos. Requer selar um dos três desfechos da crônica de Pedra do Freixo.",16)
	button(finale,"Enfrentar o Usurpador",func():begin_run(true),Save.profile.settlement.ending!=null or not Save.profile.settlement.history.is_empty())

func challenges_page():
	Save.refresh()
	for period in ["daily","weekly"]:
		var d=Save.goal(period)
		var state=Save.profile.legado[period]
		var v=panel(content)
		text_line(v,"DIÁRIO" if period=="daily" else "SEMANAL",16,GOLD)
		art_heading(v,"reagent:hourglass" if period=="daily" else "power:ascension",d.name,24,CREAM)
		text_line(v,d.desc,17)
		var bar=ProgressBar.new()
		bar.max_value=d.goal
		bar.value=state.progress
		bar.custom_minimum_size.y=20
		v.add_child(bar)
		text_line(v,"%d/%d · +%d marcas · %s"%[state.progress,d.goal,d.marks,state.key],16,MUTED)
		button(v,"Resgatado" if state.claimed else "Resgatar",func(): Save.claim(period);show_camp("challenges"),not state.claimed and state.progress>=d.goal)
	text_line(content,"Renovação à meia-noite de Brasília. Progresso local, sem placar competitivo online.",15,MUTED)

func village_page():
	text_line(content,"Melhorias permanentes",23,GOLD,true)
	var g=cards(content,3)
	for key in ["vital","steel","herbs"]:
		var lvl=int(Save.profile.up[key])
		var v=panel(g)
		var names={"vital":"Sangue de vigia","steel":"Aço temperado","herbs":"Bolsa de elixires"}
		art_heading(v,"camp:"+key,names[key],22,GOLD)
		text_line(v,"Nível %d/5"%lvl,17)
		text_line(v,{"vital":"+8 de vida","steel":"+2 de dano","herbs":"+1 elixir"}[key],16,MUTED)
		var cost=(6 if key=="vital" else 7 if key=="steel" else 9)*(lvl+1)
		button(v,"Aprimorar · %d marcas"%cost,func(): Save.profile.up[key]+=1;Save.profile.marks-=cost;Save.persist();show_camp("village"),lvl<5 and Save.profile.marks>=cost)
	gap(content,16)
	text_line(content,"Expansão de Pedra do Freixo",25,GOLD,true)
	var buildings=cards(content,2)
	for id in Data.catalog.buildings:
		var d=Data.catalog.buildings[id]
		var v=panel(buildings)
		var lvl=int(Save.profile.settlement.buildings[id])
		art_heading(v,"settlement:"+id,d.name+" · %d/3"%lvl,22,GOLD,48)
		text_line(v,d.desc,17)
		var c=Save.building_cost(id)
		button(v,"Construir · %d marcas · %d %s"%[c.marks,c.count,Data.catalog.materials[c.mat].name],func():Save.build(id);show_camp("village"),Save.can_build(id))
	text_line(content,"Alianças e reputação",25,GOLD,true)
	var factions=cards(content,3)
	for id in Data.catalog.factions:
		var d=Data.catalog.factions[id]
		var v=panel(factions)
		art_heading(v,"settlement:"+id if Data.art_texture("settlement:"+id)!=null else "settlement:map",d.name,22,Color(d.color))
		text_line(v,d.desc,16)
		text_line(v,"Reputação %d/100 · patente %d/3"%[Save.profile.settlement.rep[id],Save.faction_rank(id)],16)
		text_line(v,d.perk,15,MUTED)
		button(v,"Aliança atual" if Save.profile.settlement.faction==id else "Jurar aliança",func():Save.profile.settlement.faction=id;Save.persist();show_camp("village"),Save.profile.settlement.faction!=id)
	text_line(content,"Crônica da Vigília",25,GOLD,true)
	var goals=Save.chronicle()
	var labels=["Reconstrói dois níveis de edifícios e jura uma aliança.","Alcança 12 de reputação e vence duas regiões diferentes.","Conclui evento mundial, derrota chefe de mundo e vence uma masmorra."]
	for i in range(3):text_line(content,("✓ " if goals[i] else "◇ ")+labels[i],16,CREAM if goals[i] else MUTED)
	var endings=cards(content,3)
	for id in Data.catalog.endings:
		var d=Data.catalog.endings[id]
		var v=panel(endings)
		art_heading(v,"settlement:"+id if Data.art_texture("settlement:"+id)!=null else "settlement:map",d.name,22,Color(d.color))
		text_line(v,d.summary,16)
		text_line(v,d.perk,15,GOLD)
		button(v,"Desfecho selado" if Save.profile.settlement.ending==id else "Selar desfecho",func():
			confirm_choice("Selar "+d.name+"?","A escolha é permanente nesta crônica.",func():Save.seal_ending(id);show_camp("village")),Save.profile.settlement.ending==null and not false in goals)
	var s=Save.profile.settlement
	text_line(content,"Prestígio %d/10 · vence Veterano ou um ancestral após a crônica."%s.rank,17,GOLD)
	button(content,"Iniciar nova crônica",func():confirm_choice("Ascender prestígio?","Teus equipamentos, edifícios e talentos ficam; a crônica reinicia.",func():Save.prestige();show_camp("village")),s.ending!=null and s.cycle.endgame and s.rank<10)
	text_line(content,"Visita Guerra do Ermo para conquistar postos e defender a vila. Mercado ajusta preços e estoque conforme a fronteira.",15,MUTED)

func confirm_choice(title_value:String,desc:String,action:Callable):
	var dialog=ConfirmationDialog.new()
	dialog.title=title_value
	dialog.dialog_text=desc
	add_child(dialog)
	dialog.confirmed.connect(func():dialog.queue_free();action.call())
	dialog.canceled.connect(dialog.queue_free)
	dialog.popup_centered()

func talents_page():
	var id=Save.profile.character
	var m=Save.profile.mastery[id]
	text_line(content,"%s · %d pontos disponíveis / %d conquistados"%[Data.catalog.heroes[id].name,m.points,m.earned],24,GOLD,true)
	text_line(content,"Ganha 1 ponto ao sobreviver 60 segundos ou eliminar 35 criaturas, e mais 2 ao vencer. Talentos aprendidos em sequência.",17,MUTED)
	var g=cards(content,2)
	for j in range(2):
		var v=panel(g)
		text_line(v,Data.catalog.talentBranches[id][j],23,GOLD,true)
		for talent in Data.catalog.talents[id][j]:
			art_heading(v,Data.stat_art(talent.stats,"skill:"+id),talent.name,19,CREAM,36,false)
			text_line(v,talent.desc,15,MUTED)
			button(v,"Aprendido" if talent.id in m.nodes else "Aprender",func():Save.learn_talent(id,talent.id);show_camp("talents"),Save.talent_ready(id,talent.id))
	button(content,"Redistribuir pontos",func():confirm_choice("Redistribuir talentos?","Todos os pontos conquistados retornam.",func():Save.respec(id);show_camp("talents")),not m.nodes.is_empty())
	text_line(content,"Especializações · desbloqueio com 3 pontos conquistados",24,GOLD,true)
	var specs=cards(content,2)
	for spec in Data.catalog.specializations[id]:
		var v=panel(specs)
		art_heading(v,Data.stat_art(spec.stats,"skill:"+id),spec.name,21,GOLD,46)
		text_line(v,spec.desc,16)
		button(v,"Ativa" if Save.profile.specialization.get(id)==spec.id else "Selecionar",func():Save.spec(id,spec.id);show_camp("talents"),m.earned>=3 and Save.profile.specialization.get(id)!=spec.id)
	button(content,"Remover especialização",func():Save.spec(id,null);show_camp("talents"),Save.profile.specialization.get(id)!=null)

func endgame_page():
	var eg=Save.profile.endgame
	text_line(content,"As provações do Ermo",25,GOLD,true)
	var buttons=HBoxContainer.new()
	content.add_child(buttons)
	button(buttons,"Contrato comum",func():run_kind="contract";show_camp("endgame"),run_kind!="contract")
	button(buttons,"Sobrevivência infinita",func():
		run_kind="endless"
		deep=false
		if Data.catalog.contracts[Save.profile.selected].get("dungeon",false):Save.profile.selected="forest"
		Save.persist()
		show_camp("endgame"),run_kind!="endless")
	var g=cards(content,2)
	for i in range(4):
		var d=Data.catalog.difficulties[i]
		var v=panel(g)
		text_line(v,d.name+" · ×%.2f marcas"%d.reward,22,Color(d.color),true)
		text_line(v,d.desc,16)
		button(v,"Ativa" if eg.tier==i else "Selecionar",func():eg.tier=i;Save.persist();show_camp("endgame"),i<=eg.unlocked and eg.tier!=i and (run_kind!="ancestral" or i>=Data.catalog.ancestors[eg.ancestor].tier))
	text_line(content,"Provações das profundezas · dois modificadores",23,GOLD,true)
	var trials=cards(content,2)
	for id in ["crypt","forge"]:
		var v=panel(trials)
		text_line(v,Data.catalog.contracts[id].name+" · %d concluídas"%Save.profile.depths.clears[id],20,GOLD,true)
		for mod in Save.depth_modifiers(id,int(Save.profile.runs)):
			var d=Data.catalog.depthMods[mod]
			text_line(v,d.name+" · "+d.desc,16)
		text_line(v,"+50% multiplicador · prêmio épico",15,MUTED)
		button(v,"Preparar provação",func():
			run_kind="depths"
			deep=false
			Save.profile.selected=id
			Save.persist()
			show_camp("endgame"),eg.unlocked>=1)
	text_line(content,"Maldições · até três simultâneas",23,GOLD,true)
	var curses=cards(content,2)
	for id in Data.catalog.curses:
		var d=Data.catalog.curses[id]
		var v=panel(curses)
		art_heading(v,"curse:"+id,d.name+" · +%d%% marcas"%int(d.reward*100),21,GOLD)
		text_line(v,d.desc,16)
		button(v,"Remover" if id in eg.curses else "Invocar",func():
			if id in eg.curses:eg.curses.erase(id)
			else:eg.curses.append(id)
			Save.persist()
			show_camp("endgame"),id in eg.curses or eg.curses.size()<3)
	text_line(content,"Contratos ancestrais",23,GOLD,true)
	var ancestors=cards(content,3)
	for id in Data.catalog.ancestors:
		var d=Data.catalog.ancestors[id]
		var v=panel(ancestors)
		texture(v,Data.enemy_texture(id),Vector2(0,105))
		text_line(v,d.title,20,GOLD,true)
		text_line(v,"Dificuldade mínima: "+Data.catalog.difficulties[int(d.tier)].name,15)
		button(v,"Aceitar",func():eg.ancestor=id;eg.tier=maxi(int(eg.tier),int(d.tier));Save.profile.selected=d.contract;run_kind="ancestral";deep=false;Save.persist();show_camp("endgame"),eg.unlocked>=d.tier)
	text_line(content,"Recorde infinito · %ds · %d ondas · %d abates"%[eg.endless.best,eg.endless.waves,eg.endless.kills],18)
	text_line(content,"Relíquias míticas",23,GOLD,true)
	var relics=cards(content,2)
	for id in Data.catalog.mythics:
		var d=Data.catalog.mythics[id]
		var v=panel(relics)
		art_heading(v,"relic:"+id,d.name,20,GOLD,48)
		text_line(v,d.desc,16)
		text_line(v,d.source,14,MUTED)
		button(v,"Desequipar" if eg.relic==id else "Equipar" if id in eg.owned else "Bloqueada",func():eg.relic=null if eg.relic==id else id;Save.persist();show_camp("endgame"),id in eg.owned)
	text_line(content,"Familiares de combate",23,GOLD,true)
	var pets=cards(content,3)
	for id in Data.catalog.familiars:
		var d=Data.catalog.familiars[id]
		var v=panel(pets)
		art_heading(v,"settlement:"+id,d.name,20,Color(d.color),48)
		text_line(v,d.desc,16)
		button(v,"Dispensar" if Save.profile.depths.familiar==id else "Convocar",func():Save.profile.depths.familiar=null if Save.profile.depths.familiar==id else id;Save.persist();show_camp("endgame"),Save.profile.wins>=d.wins)

func night_page():
	var n=Save.profile.night
	var phase=Data.catalog.moonPhases[int(n.turn)%4]
	text_line(content,"Ciclo lunar · "+phase.name,26,GOLD,true)
	text_line(content,phase.desc,17)
	button(content,"Desativar campanha lunar" if n.enabled else "Ativar campanha lunar",func():n.enabled=not n.enabled;Save.persist();show_camp("night"))
	text_line(content,"Em contratos externos comuns, sobreviver 25 s ou abater 12 criaturas avança uma fase. Durante o eclipse, encontra o altar e derrota o chefe lunar para desbloquear Varek.",17,MUTED)
	var rites=cards(content,3)
	for id in Data.catalog.nightRites:
		var d=Data.catalog.nightRites[id]
		var v=panel(rites)
		art_heading(v,"gear:moon",d.name,22,GOLD)
		text_line(v,d.desc,16)
		var requirements=[]
		var ready=true
		for mat in d.cost:
			requirements.append("%d %s"%[d.cost[mat],Data.catalog.materials[mat].name])
			ready=ready and Save.profile.bag[mat]>=d.cost[mat]
		text_line(v,", ".join(requirements),15,MUTED)
		button(v,"Cancelar ritual" if n.ritual==id else "Preparar ritual",func():n.ritual=null if n.ritual==id else id;Save.persist();show_camp("night"),n.enabled and (n.ritual==id or ready))
	for id in Data.catalog.nightBosses:
		var d=Data.catalog.nightBosses[id]
		text_line(content,d.name+" · %d derrotas"%n.bosses[id],19)
	text_line(content,"Selos amaldiçoados",23,GOLD,true)
	var seals=cards(content,3)
	for id in ["martyr","fang","veil"]:
		var q=n.seals[id]
		var v=panel(seals)
		var lvl=1+int(q.xp>=3)+int(q.xp>=7)
		var names={"martyr":"Lacre do Mártir","fang":"Presa Rubra","veil":"Relicário do Vazio"}
		var desc={"martyr":"+%d%% dano de arma; −10%% vitalidade"%(7*lvl+3),"fang":"+%d velocidade; +10%% dano recebido"%(8*lvl),"veil":"+%d poder rúnico; −1 elixir"%(12*lvl)}
		art_heading(v,{"martyr":"power:ward","fang":"gear:fang","veil":"power:voidseal"}[id],names[id],20,GOLD)
		text_line(v,desc[id],16)
		text_line(v,"Vínculo %d/7 · Nível %d/3"%[q.xp,lvl],15,MUTED)
		button(v,"Dispensar" if n.seal==id else "Equipar" if q.unlocked else "Bloqueado",func():n.seal=null if n.seal==id else id;Save.persist();show_camp("night"),q.unlocked and n.enabled)

func war_page():
	var w=Save.profile.war
	text_line(content,"Fronteira · turno %d · ameaça %d/100"%[w.turn,w.threat],25,GOLD,true)
	text_line(content,"%d cercos vencidos · %d defesas · %d perdas%s"%[w.sieges,w.defenses,w.losses," · suprimentos comprometidos" if w.supplyBroken else ""],17)
	button(content,"Ativar conflitos territoriais",func():w.enabled=true;Save.persist();show_camp("war"),not w.enabled)
	button(content,"Defender Pedra do Freixo",func():Save.profile.selected="forest";run_kind="defense";deep=false;Save.persist();show_camp("war"),w.enabled and w.threat>=60)
	var g=cards(content,2)
	for id in Data.catalog.warTerritories:
		var d=Data.catalog.warTerritories[id]
		var q=w.regions[id]
		var v=panel(g)
		texture(v,Data.ui_art[id],Vector2(0,108),true).set_meta("art_key","biome:"+id)
		text_line(v,d.post,23,GOLD,true)
		var owner=Data.catalog.factions[q.owner].name if Data.catalog.factions.has(q.owner) else "Companhia dos Vigias" if q.owner=="watch" else "Indomado"
		text_line(v,owner+(" · domínio conquistado" if q.claimed else " · em disputa"),17)
		text_line(v,"Corrupção %d/100 · pressão %d/100"%[q.corruption,q.contest],16,MUTED)
		var boss=d.boss if q.corruption>=60 else "gatecaptain"
		text_line(v,"Comandante: "+Data.catalog.monsters[boss].name,16)
		button(v,"Preparar cerco",func():w.enabled=true;Save.profile.selected=id;run_kind="siege";deep=false;Save.persist();show_camp("war"),not q.claimed or q.corruption>=60 or q.contest>=30)
		var cost=Save.post_cost(id)
		text_line(v,"Posto %d/2 · +%d vida e +%d runa em caçadas locais"%[q.post,q.post*6,q.post*4],15)
		button(v,"Reconstruir · %d marcas · %d %s"%[cost.marks,cost.count,Data.catalog.materials[cost.mat].name],func():Save.build_post(id);show_camp("war"),Save.can_post(id))
	button(content,"Voltar a contratos comuns",func():run_kind="contract";show_camp("contracts"))
	text_line(content,"Cada expedição relevante avança o turno; perder um posto preserva seus edifícios, mas suspende os bônus.",15,MUTED)

func trade_page():
	text_line(content,"Intendência · turno %d"%Save.profile.war.turn,25,GOLD,true)
	text_line(content,"Compra e venda de ingredientes; estoques limitados por turno, preços influenciados por postos e corrupção.",16,MUTED)
	var g=cards(content,2)
	for id in Data.catalog.tradeGoods:
		var d=Data.catalog.materials[id]
		var q=Save.trade_info(id)
		var v=panel(g)
		art_heading(v,"reagent:"+id,d.name+" · %d na bolsa"%Save.profile.bag[id],22,Color(d.color),48)
		text_line(v,"Estoque %d · demanda %d"%[q.left,q.demand],16)
		button(v,"Comprar 1 · %d marcas"%q.buy,func():Save.exchange(id,true);show_camp("trade"),q.left>0 and Save.profile.marks>=q.buy)
		button(v,"Vender 1 · %d marcas"%q.sell,func():Save.exchange(id,false);show_camp("trade"),q.demand>0 and Save.profile.bag[id]>0)
	text_line(content,"Rotas de abastecimento",25,GOLD,true)
	text_line(content,"%d entregas · %d perdas · mantém-te perto da carroça e repele duas emboscadas."%[Save.profile.trade.deliveries,Save.profile.trade.failures],16)
	var routes=cards(content,2)
	for id in Data.catalog.tradeRoutes:
		var d=Data.catalog.tradeRoutes[id]
		var plan=Save.escort_plan(id)
		var route=Save.profile.trade.routes[id]
		var v=panel(routes)
		art_heading(v,"settlement:caravan",d.name,22,GOLD)
		var locked=id!="forest" and not Save.profile.war.regions[id].claimed
		text_line(v,"%d entregas · %s"%[route.delivered,"exige domínio" if locked else "aguarda %d turno(s)"%maxi(0,int(route.next-Save.profile.war.turn)) if plan.is_empty() else "risco %d/3 · %d marcas base"%[plan.risk,d.base+plan.risk*3+8*int(plan.first)]],16)
		button(v,"Preparar escolta",func():
			Save.profile.selected=id
			run_kind="escort"
			deep=false
			Save.persist()
			show_camp("trade"),not plan.is_empty())


func begin_run(finale:bool=false):
	if not finale and run_kind=="escort" and Save.escort_plan(Save.profile.selected).is_empty():
		run_kind="contract"
		show_camp("trade")
		return
	mode="playing"
	clear_ui()
	arena=Arena.new()
	arena.fx.reduced=reduced_fx
	add_child(arena)
	move_child(arena,0)
	arena.upgrade_offered.connect(show_choice)
	arena.completed.connect(show_result)
	arena.notice.connect(notice)
	arena.story_offered.connect(show_story)
	arena.begin("ruins" if finale else Save.profile.selected,Save.profile.character,deep,finale,0,run_kind)
	if ambience.playing:
		ambience.stop()
	ambience.stream=load("res://assets/audio/amb-crypt.mp3" if arena.dungeon() else "res://assets/audio/amb-forest.mp3")
	if ambience.stream is AudioStreamMP3:
		ambience.stream.loop=true
	if DisplayServer.get_name()!="headless":
		ambience.play()
	build_hud()

func add_hud_panel(parent:Node,title:String,minimum:Vector2) -> VBoxContainer:
	var v=panel(parent,Color("#0d1715db"))
	v.custom_minimum_size=minimum
	if not title.is_empty():
		text_line(v,title,13,GOLD)
	return v

func bar(parent:Node,fill:Color) -> ProgressBar:
	var p=ProgressBar.new()
	p.show_percentage=false
	p.custom_minimum_size.y=14
	p.add_theme_stylebox_override("fill",box(fill,fill,2))
	parent.add_child(p)
	return p

func build_hud():
	clear_ui()
	var m=margin(ui,18,16)
	m.mouse_filter=Control.MOUSE_FILTER_IGNORE
	var outer=VBoxContainer.new()
	m.add_child(outer)
	outer.mouse_filter=Control.MOUSE_FILTER_IGNORE
	var top=HBoxContainer.new()
	outer.add_child(top)
	var life=add_hud_panel(top,"VITALIDADE",Vector2(235,95))
	hud.hp=bar(life,Color("#ba5f4e"))
	hud.hptext=text_line(life,"",16)
	hud.stamina=bar(life,Color("#aca36a"))
	var obj=add_hud_panel(top,"CONTRATO",Vector2(420,95))
	hud.name=text_line(obj,arena.contract.name,22,GOLD,true)
	hud.objective=text_line(obj,"",18)
	hud.time=text_line(obj,"",16,MUTED)
	var right=VBoxContainer.new()
	top.add_child(right)
	decorate_button(button(right,"Mapa · M",show_map),"settlement:map",24)
	decorate_button(button(right,"Pausa · Esc",show_pause),"reagent:hourglass",24)
	var boss=PanelContainer.new()
	boss.add_theme_stylebox_override("panel",box(Color("#191919c9"),Color("#b9786c"),4))
	outer.add_child(boss)
	var b=VBoxContainer.new()
	boss.add_child(b)
	hud.bossname=text_line(b,"",17,GOLD,true)
	hud.boss=bar(b,Color("#954752"))
	hud.bossbox=boss
	boss.hide()
	status_label=text_line(outer,"",20,GOLD,true)
	status_label.horizontal_alignment=HORIZONTAL_ALIGNMENT_CENTER
	var spacer=Control.new()
	spacer.size_flags_vertical=Control.SIZE_EXPAND_FILL
	spacer.mouse_filter=Control.MOUSE_FILTER_IGNORE
	outer.add_child(spacer)
	var bottom=add_hud_panel(outer,"",Vector2(0,90))
	hud.progress=bar(bottom,Color("#83a986"))
	hud.stats=text_line(bottom,"",16)
	var dock=HBoxContainer.new()
	dock.add_theme_constant_override("separation",5)
	bottom.add_child(dock)
	hud.actions={}
	for entry in [["heavy","power:heavy","Estocada" if arena.hero_id=="edrik" else "Golpe auto"],["rune","power:rune","Bastião" if arena.hero_id=="edrik" else "Runa auto"],["skill","skill:"+arena.hero_id,"Juramento" if arena.hero_id=="edrik" else "Vigia auto"],["dash","power:swift","Esquiva · ␣/A"],["guard","gear:shield","Aparo auto"],["potion","reagent:potion","Elixir auto"],["interact","settlement:map","Explorar · G/LB"]]:
		var slot=HBoxContainer.new()
		slot.add_theme_constant_override("separation",5)
		slot.size_flags_horizontal=Control.SIZE_EXPAND_FILL
		slot.mouse_filter=Control.MOUSE_FILTER_IGNORE
		dock.add_child(slot)
		var art=texture(slot,Data.art_texture(entry[1]),Vector2(30,30))
		art.set_meta("art_key",entry[1])
		var labels=VBoxContainer.new()
		labels.size_flags_horizontal=Control.SIZE_EXPAND_FILL
		labels.add_theme_constant_override("separation",0)
		slot.add_child(labels)
		var caption=text_line(labels,entry[2],13,CREAM)
		caption.mouse_filter=Control.MOUSE_FILTER_IGNORE
		var state=text_line(labels,"",13,GOLD)
		state.mouse_filter=Control.MOUSE_FILTER_IGNORE
		hud.actions[entry[0]]={"label":state,"art":art}
	for container in [outer,top,life,obj,right,bottom]:
		container.mouse_filter=Control.MOUSE_FILTER_IGNORE
	update_hud()

func update_hud():
	if not is_instance_valid(arena) or hud.is_empty():
		return
	var a=arena
	hud.hp.max_value=a.p.maxhp
	hud.hp.value=a.p.hp
	hud.hptext.text="%d / %d   ·   Nível %d"%[a.p.hp,a.p.maxhp,a.level]
	hud.stamina.value=a.stamina
	hud.objective.text=a.objective()
	if not a.oath.is_empty():hud.objective.text+="\n"+a.oath_status()
	hud.time.text="%02d:%02d   ·   %d abates"%[int(a.time)/60,int(a.time)%60,a.kills]
	hud.progress.max_value=a.xp_need
	hud.progress.value=a.xp
	var title=Save.profile.legado.title
	hud.stats.text=Data.catalog.heroes[a.hero_id].name+(" · "+Data.catalog.titles[title].title if title!=null and Data.catalog.titles.has(title) else "")+"   ·   XP %d/%d   ·   %d marcas"%( [a.xp,a.xp_need,a.marks])
	var states={"heavy":cool(a.heavy_clock),"rune":cool(a.cast_clock),"skill":cool(a.skill_clock),"dash":cool(a.dash_clock),"guard":cool(a.auto_defense_clock),"potion":"×%d"%a.p.potions,"interact":"usar"}
	if a.hero_id=="edrik":
		hud.stats.text+="   ·   Bravura %d/6   ·   Forma %d/3"%[a.edrik_resolve,a.combo]
	for key in states:
		var entry=hud.actions[key]
		var ready=states[key]=="pronto" or key=="interact" or (key=="potion" and a.p.potions>0)
		entry.label.text=states[key]
		entry.label.add_theme_color_override("font_color",GOLD if ready else MUTED)
		entry.art.modulate=Color.WHITE if ready else Color(0.64,0.64,0.64)
	var found={}
	for e in a.enemies:
		if e.boss and not e.dead:
			found=e
			break
	hud.bossbox.visible=not found.is_empty()
	if not found.is_empty():
		hud.bossname.text=Data.catalog.monsters[found.id].name+" · Fase %d/3"%found.phase
		hud.boss.max_value=found.maxhp
		hud.boss.value=found.hp

func cool(num:float) -> String:
	return "pronto" if num<=0 else "%.1fs"%num

func notice(s:String):
	if DisplayServer.get_name()!="headless" and ("guardião" in s.to_lower() or "desafio mundial" in s.to_lower() or "eclipse" in s.to_lower()):roar_audio.play()
	if is_instance_valid(status_label):
		status_label.text=s
		status_time=3.0

func modal(title:String,description:String) -> VBoxContainer:
	retire(overlay)
	overlay=Control.new()
	ui.add_child(overlay)
	full(overlay)
	var dim=ColorRect.new()
	dim.color=Color(0.02,0.04,0.03,0.82)
	overlay.add_child(dim)
	full(dim)
	var m=margin(overlay,24,18)
	var scroll=ScrollContainer.new()
	scroll.horizontal_scroll_mode=ScrollContainer.SCROLL_MODE_DISABLED
	scroll.follow_focus=true
	m.add_child(scroll)
	var center=CenterContainer.new()
	center.size_flags_horizontal=Control.SIZE_EXPAND_FILL
	center.size_flags_vertical=Control.SIZE_EXPAND_FILL
	scroll.add_child(center)
	var p=PanelContainer.new()
	p.custom_minimum_size=Vector2(650,0)
	p.add_theme_stylebox_override("panel",box(Color("#1a2822"),GOLD,4))
	center.add_child(p)
	var v=VBoxContainer.new()
	p.add_child(v)
	text_line(v,title,35,GOLD,true)
	text_line(v,description,17,MUTED)
	return v

func show_choice(options:Array):
	mode="choice"
	var v=modal("Escolhe teu poder","Nível %d · a caçada está pausada"%arena.level)
	for item in options:
		var card=panel(v)
		art_heading(card,"power:"+item.id,item.name,24,GOLD,58)
		text_line(card,item.desc,17)
		var b=button(card,"Aprender",func():arena.select_upgrade(item.id);resume_run())
		if item==options[0]:
			b.grab_focus()

func show_pause():
	if mode!="playing":
		return
	mode="pause"
	arena.paused=true
	var v=modal("Caçada pausada",arena.contract.name+" · "+arena.objective())
	button(v,"RETOMAR",resume_run).grab_focus()
	button(v,"Mapa e detalhes",show_map)
	button(v,"Abandonar caçada",func(): arena.finish(false))

func show_map():
	if mode not in ["playing","pause","map"]:
		return
	mode="map"
	arena.paused=true
	var v=modal("Mapa do Ermo",arena.objective())
	var map=preload("res://scripts/map.gd").new()
	map.arena=arena
	map.custom_minimum_size=Vector2(630,340)
	v.add_child(map)
	text_line(v,"Tu · dourado   |   sítios · verde   |   salas com selo · âmbar   |   chefe · vermelho",15,MUTED)
	if not arena.trial_mods.is_empty():text_line(v,"Provação · "+", ".join(arena.trial_mods.map(func(id):return Data.catalog.depthMods[id].name)),15,GOLD)
	button(v,"RETOMAR",resume_run).grab_focus()

func resume_run():
	retire(overlay)
	overlay=null
	mode="playing"
	arena.paused=false

func show_result(summary:Dictionary):
	mode="result"
	last_result=summary
	if ambience.playing:
		ambience.stop()
	var v=modal(("Caravana entregue" if summary.kind=="escort" else "O guardião tombou") if summary.win else "Operação encerrada" if summary.kind=="escort" else "A noite venceu",summary.contract)
	text_line(v,"%02d:%02d   ·   %d abates   ·   nível %d"%[int(summary.time)/60,int(summary.time)%60,summary.kills,summary.level],24,CREAM,true)
	text_line(v,"+%d marcas   ·   %d aparos/esquivas perfeitas"%[summary.marks,summary.reflexes],20,GOLD)
	for note in summary.get("notes",[]):text_line(v,note,16,GOLD)
	if not summary.gear.is_empty():
		text_line(v,"%d equipamentos obtidos"%summary.gear.size(),17)
	button(v,"VOLTAR AO ACAMPAMENTO",return_from_result).grab_focus()
	button(v,"MENU PRINCIPAL",show_title)

func return_from_result():
	run_kind="contract"
	deep=false
	var kind=last_result.get("kind","contract")
	show_camp("trade" if kind=="escort" else "endgame" if kind=="depths" else "contracts")

func return_from_cloud():
	if Cloud.busy:
		if Cloud.server.is_listening():Cloud.cancel()
		else:return
	show_title()

func toggle_fullscreen():
	DisplayServer.window_set_mode(DisplayServer.WINDOW_MODE_WINDOWED if DisplayServer.window_get_mode()==DisplayServer.WINDOW_MODE_FULLSCREEN else DisplayServer.WINDOW_MODE_FULLSCREEN)

func _process(dt):
	if mode=="playing":
		update_hud()
		if DisplayServer.get_name()!="headless" and is_instance_valid(arena) and arena.move_axis.length()>0.2:
			step_sound_clock-=dt
			if step_sound_clock<=0:
				step_sound_clock=0.35
				step_audio.pitch_scale=0.9+0.13*sin(arena.time*3)
				step_audio.play()
		if status_time>0:
			status_time-=dt
			if status_time<=0 and is_instance_valid(status_label):
				status_label.text=""

# Use unhandled events so a focused dialog can consume Escape first.
func _unhandled_input(event:InputEvent):
	if event.is_action_pressed("fullscreen") and not event.is_echo():
		get_viewport().set_input_as_handled()
		toggle_fullscreen()
		return
	if event.is_echo():return
	var pause=event.is_action_pressed("pause")
	var cancel=event.is_action_pressed("ui_cancel")
	if mode=="playing":
		if pause:
			get_viewport().set_input_as_handled()
			show_pause()
		elif event.is_action_pressed("map"):
			get_viewport().set_input_as_handled()
			show_map()
		return
	if not (pause or cancel):return
	get_viewport().set_input_as_handled()
	match mode:
		"pause","map":resume_run()
		"settings","camp":show_title()
		"cloud":return_from_cloud()
		"story":
			arena.story_site={}
			resume_run()
		"result":return_from_result()
		# A level-up choice is mandatory; Escape cannot discard it.

# Shipped binary self-test: uses a transient profile and normal game scene.
func native_smoke():
	await get_tree().process_frame
	if not Save.test_mode:
		get_tree().quit(3)
		return
	Save.reset()
	Save.refresh()
	if Data.icons.size()!=81 or Data.scenery.size()!=23 or Data.art_texture("gear:spear")==null or Data.enemy_frames.size()!=38 or Data.enemy_attacks.size()!=39 or Data.pixel_actor_frames.size()!=313 or Data.edrik_kit.size()!=6 or Data.hero_pose("edrik",2,"run",0)==Data.hero_pose("edrik",2,"run",1):
		printerr("NATIVE SMOKE FAIL: atlas registry")
		get_tree().quit(2)
		return
	for id in ORDER:
		show_camp(id)
		await get_tree().process_frame
		if content.get_child_count()==0:
			printerr("NATIVE SMOKE FAIL: ",id)
			get_tree().quit(2)
			return
	show_camp("contracts")
	begin_run()
	arena.auto_sim=true
	await get_tree().process_frame
	var initial=arena.p.pos
	for frame in range(360):
		if arena.pending:
			arena.select_upgrade(arena.selected_options[0].id)
			resume_run()
		arena.step(1.0/30,Vector2.from_angle(frame*0.012),{"auto":true,"dash":frame%100==0})
	if arena.p.pos==initial or not arena.p.pos.is_finite() or arena.time<10 or arena.run_done:
		printerr("NATIVE SMOKE FAIL: simulation")
		get_tree().quit(2)
		return
	arena.finish(false)
	if Save.profile.runs!=1:
		printerr("NATIVE SMOKE FAIL: settlement")
		get_tree().quit(2)
		return
	print("NATIVE SMOKE PASS: menus, runtime assets, input-driven arena, settlement")
	show_title()
	await get_tree().process_frame
	get_tree().quit(0)

func show_story(id:String):
	mode="story"
	var d=Data.catalog.stories[id]
	var v=modal(d.title,d.speaker)
	text_line(v,d.text,18)
	for c in d.choices:
		var card=panel(v)
		text_line(card,c.title+" · "+c.effect,20,GOLD,true)
		text_line(card,c.text,16)
		button(card,"Confirmar escolha permanente",func():arena.story_choose(c.id);resume_run())
	button(v,"Voltar sem decidir",func():arena.story_site={};resume_run())

func oaths_page():
	var active=Save.profile.oaths.active
	text_line(content,"Assume uma ordem. Cumpre todas as metas numa única caçada comum; o prêmio é pago ao encerrar.",17,MUTED)
	for id in Data.catalog.oathOrders:
		var q=Save.oath_offer(id)
		var v=panel(content)
		art_heading(v,"settlement:iron",q.name+" · grau %d · %d cumpridos"%[q.tier,q.seq],23,GOLD,48)
		text_line(v,Data.catalog.contracts[q.region].name+" · "+q.title,17)
		var labels={"sites":"Locais explorados","kills":"Abates","elite":"Sentinelas","defense":"Aparos ou esquivas perfeitas","breaks":"Rupturas de postura"}
		for key in q.tasks:text_line(v,"%s · %d"%[labels[key],q.tasks[key]],16)
		text_line(v,"%d marcas + %d %s + equipamento %s"%[q.marks,q.count,Data.catalog.materials[q.material].name,Data.catalog.rarities[q.rarity].name],16,GOLD)
		button(v,"Preparar caçada" if active==id else "Assumir juramento",func():
			Save.profile.oaths.active=id
			Save.profile.selected=q.region
			run_kind="contract"
			deep=false
			Save.persist()
			show_camp("oaths"),active==null or active==id)
	if active!=null:button(content,"Cancelar juramento",func():Save.profile.oaths.active=null;Save.persist();show_camp("oaths"))

func stories_page():
	text_line(content,"Escolhas permanentes e guardiões ocultos",25,GOLD,true)
	for id in Data.catalog.stories:
		var d=Data.catalog.stories[id]
		var v=panel(content)
		art_heading(v,"settlement:map",d.title+" · "+Data.catalog.contracts[d.contract].name,22,GOLD,48)
		var selected=Save.profile.legacy.choices.get(id)
		if selected==null:text_line(v,"Procura o encontro narrativo junto à entrada.",16,MUTED)
		else:
			for choice in d.choices:
				if choice.id==selected:text_line(v,choice.title+" · "+choice.effect,16)
		button(v,"Preparar contrato",func():Save.profile.selected=d.contract;run_kind="contract";deep=false;Save.persist();show_camp("stories"))
	for id in Data.catalog.secretBosses:
		var d=Data.catalog.secretBosses[id]
		var v=panel(content)
		art_heading(v,"power:voidseal",d.title if Save.profile.legacy.discovered.get(id,false) else "Guardião desconhecido",21,GOLD)
		text_line(v,d.hint,16)
		text_line(v,"Primeiro abate: "+Data.catalog.gear[d.reward].name+" lendário · %d marcas"%d.marks,15,GOLD)
	text_line(content,"Pressão da fronteira",23,GOLD,true)
	for id in Data.catalog.tradeRoutes:
		var f=Save.profile.frontier.regions[id]
		text_line(content,"%s · %d/100 · %d descobertas · %d migrações contidas"%[Data.catalog.contracts[id].name,f.pressure,f.secrets,f.migrations],16)

func show_cloud():
	mode="cloud"
	clear_ui()
	background("res://assets/ermo-camp.png",0.78)
	var m=margin(ui,34,20)
	var root=VBoxContainer.new()
	m.add_child(root)
	var back=page_header(root,"Conta Google e progresso","Voltar ao menu",return_from_cloud,not Cloud.busy or Cloud.server.is_listening())
	var v=scroll_body(root)
	text_line(v,Cloud.status,19,CREAM)
	text_line(v,"Local · %d vitórias · %d abates · %d marcas"%[Save.profile.wins,Save.profile.kills,Save.profile.marks],18,MUTED)
	if Cloud.uid=="":
		text_line(v,"A entrada usa o navegador do sistema apenas para autorização Google. O jogo continua nativo e offline.",17)
		if Cloud.config().is_empty():text_line(v,"Para ativar: coloca google-desktop-oauth.json na pasta do perfil. Consulta o README.",17,GOLD)
		button(v,"Entrar com Google",Cloud.login,not Cloud.busy and not Cloud.config().is_empty())
		button(v,"Abrir pasta do perfil",func():OS.shell_open(ProjectSettings.globalize_path("user://")),not Cloud.busy)
		if Cloud.busy and Cloud.server.is_listening():button(v,"Cancelar entrada",Cloud.cancel)
	else:
		text_line(v,"Conta: "+Cloud.email,18,GOLD)
		if Cloud.remote_revision>0:
			text_line(v,"Nuvem · revisão %d · %d vitórias · %d abates · %d marcas"%[Cloud.remote_revision,Cloud.remote.wins,Cloud.remote.kills,Cloud.remote.marks],18)
		button(v,"Atualizar prévia da nuvem",Cloud.read_remote,not Cloud.busy)
		button(v,"Baixar o perfil online",func():confirm_choice("Carregar perfil online","Substituir o progresso LOCAL pelo perfil desta conta Google? Uma cópia do local será preservada.",func():Cloud.download()),not Cloud.busy and Cloud.remote_revision>0)
		button(v,"Enviar o perfil deste computador",func():confirm_choice("Enviar progresso","Substituir o perfil ONLINE de "+Cloud.email+" pela cópia local? A revisão é conferida pelo servidor, e nenhuma atualização concorrente será perdida.",Cloud.upload),not Cloud.busy and Cloud.remote_revision>=0)
		button(v,"Encerrar sessão Google",Cloud.logout,not Cloud.busy)
	text_line(v,"Nada é enviado automaticamente. Confere os dois perfis e confirma qual cópia queres usar.",16,MUTED)
	text_line(root,"Esc / B · Voltar ao menu",15,MUTED)
	if not back.disabled:back.grab_focus()
