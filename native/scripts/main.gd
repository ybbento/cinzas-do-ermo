extends Control
const Arena = preload("res://scripts/arena.gd")
const BG = Color("#0d1815")
const PANEL = Color("#15231f")
const GOLD = Color("#d9b77b")
const CREAM = Color("#e8ddc8")
const MUTED = Color("#aab8ab")
const ORDER = ["contracts","heroes","gear","weapons","alchemy","bestiary","legacy","challenges","village"]
const NAV = {"contracts":"Contratos","heroes":"Vigias","gear":"Equipamento","weapons":"Árvores de armas","alchemy":"Alquimia","bestiary":"Bestiário","legacy":"Legado","challenges":"Desafios","village":"Pedra do Freixo"}
var arena: Node2D
var ui: Control
var content: VBoxContainer
var header: Label
var current = "contracts"
var mode = "title"
var deep = false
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

func _ready():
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
	show_title()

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

func clear_ui():
	if is_instance_valid(ui):
		ui.free()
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
	l.add_theme_font_size_override("font_size",size)
	l.add_theme_color_override("font_color",color)
	if serif:
		l.add_theme_font_override("font",title_font)
	parent.add_child(l)
	return l

func button(parent:Node,caption:String,action:Callable,enabled:bool=true) -> Button:
	var b=Button.new()
	b.text=caption
	b.custom_minimum_size=Vector2(0,48)
	b.disabled=not enabled
	b.size_flags_horizontal=Control.SIZE_EXPAND_FILL
	b.pressed.connect(action)
	parent.add_child(b)
	return b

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
	var keys={"move_left":[KEY_A,KEY_LEFT],"move_right":[KEY_D,KEY_RIGHT],"move_up":[KEY_W,KEY_UP],"move_down":[KEY_S,KEY_DOWN],"heavy":[KEY_F],"rune":[KEY_Q],"skill":[KEY_R],"dash":[KEY_SPACE],"guard":[KEY_C],"heal":[KEY_E],"interact":[KEY_G],"pause":[KEY_ESCAPE,KEY_P],"map":[KEY_M],"fullscreen":[KEY_F11]}
	for action in keys:
		if not InputMap.has_action(action):
			InputMap.add_action(action,0.2)
		for key in keys[action]:
			var ev=InputEventKey.new()
			ev.physical_keycode=key
			InputMap.action_add_event(action,ev)
	var pad={"heavy":JOY_BUTTON_X,"rune":JOY_BUTTON_B,"skill":JOY_BUTTON_Y,"dash":JOY_BUTTON_A,"heal":JOY_BUTTON_RIGHT_SHOULDER,"interact":JOY_BUTTON_LEFT_SHOULDER,"pause":JOY_BUTTON_START,"map":JOY_BUTTON_BACK}
	for action in pad:
		var ev=InputEventJoypadButton.new()
		ev.button_index=pad[action]
		InputMap.action_add_event(action,ev)
	for entry in [["move_left",JOY_AXIS_LEFT_X,-1.0],["move_right",JOY_AXIS_LEFT_X,1.0],["move_up",JOY_AXIS_LEFT_Y,-1.0],["move_down",JOY_AXIS_LEFT_Y,1.0],["guard",JOY_AXIS_TRIGGER_LEFT,1.0]]:
		var ev=InputEventJoypadMotion.new()
		ev.axis=entry[1]
		ev.axis_value=entry[2]
		InputMap.action_add_event(entry[0],ev)

func show_title():
	mode="title"
	if is_instance_valid(arena):
		arena.queue_free()
		arena=null
	clear_ui()
	background("res://assets/ermo-camp.png",0.36)
	var m=margin(ui,58,52)
	var v=VBoxContainer.new()
	m.add_child(v)
	v.custom_minimum_size=Vector2(430,0)
	v.alignment=BoxContainer.ALIGNMENT_CENTER
	text_line(v,"COMPANHIA DOS VIGIAS",16,GOLD)
	text_line(v,"Cinzas do Ermo",66,CREAM,true)
	text_line(v,"O Legado dos Vigias",27,GOLD,true)
	text_line(v,"EDIÇÃO NATIVA · PRÉVIA 2.0-NATIVE.1",15,MUTED)
	gap(v,22)
	var rows=VBoxContainer.new()
	rows.size_flags_horizontal=Control.SIZE_SHRINK_BEGIN
	rows.custom_minimum_size=Vector2(360,0)
	v.add_child(rows)
	var play=button(rows,"JOGAR",func(): show_camp("contracts"))
	button(rows,"CONTROLES E OPÇÕES",show_settings)
	button(rows,"IMPORTAR PERFIL WEB (.JSON)",import_dialog)
	button(rows,"SAIR",func(): get_tree().quit())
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
	var m=margin(ui)
	var v=VBoxContainer.new()
	m.add_child(v)
	text_line(v,"Controles da Vigília",36,GOLD,true)
	var table=GridContainer.new()
	table.columns=2
	v.add_child(table)
	for pair in [["Mover","WASD / setas · analógico esquerdo"],["Corte pesado","F · X"],["Runa","Q · B"],["Poder exclusivo","R · Y"],["Esquiva","Espaço · A"],["Guarda / aparo","C · LT"],["Elixir","E · RB"],["Interagir","G · LB"],["Mapa / pausa","M / Esc · View / Start"],["Tela cheia","F11"]]:
		text_line(table,pair[0],19,GOLD)
		text_line(table,pair[1],19)
	gap(v,16)
	var row=HBoxContainer.new()
	v.add_child(row)
	button(row,"Alternar tela cheia",toggle_fullscreen)
	button(row,"Música: "+("ligada" if music.playing else "desligada"),func():
		if music.playing: music.stop()
		else: music.play()
		show_settings())
	button(row,"Voltar",show_title).grab_focus()
	text_line(v,"A edição nativa funciona offline. A importação copia o perfil v7; não modifica o navegador nem acessa o Firebase.",16,MUTED)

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
	title.size_flags_horizontal=Control.SIZE_EXPAND_FILL
	text_line(top,"%s  ·  %d marcas"%[Data.catalog.heroes[Save.profile.character].name,Save.profile.marks],20)
	var back=button(top,"Menu principal",show_title)
	back.size_flags_horizontal=Control.SIZE_SHRINK_END
	var h=HBoxContainer.new()
	root.add_child(h)
	h.size_flags_vertical=Control.SIZE_EXPAND_FILL
	var nav=VBoxContainer.new()
	nav.custom_minimum_size=Vector2(220,0)
	h.add_child(nav)
	for id in ORDER:
		var b=button(nav,("›  " if id==tab else "    ")+NAV[id],func(): show_camp(id))
		if id==tab:
			b.grab_focus()
	var body=VBoxContainer.new()
	body.size_flags_horizontal=Control.SIZE_EXPAND_FILL
	h.add_child(body)
	text_line(body,NAV[tab],30,CREAM,true)
	var scroll=ScrollContainer.new()
	scroll.size_flags_vertical=Control.SIZE_EXPAND_FILL
	scroll.horizontal_scroll_mode=ScrollContainer.SCROLL_MODE_DISABLED
	body.add_child(scroll)
	content=VBoxContainer.new()
	content.size_flags_horizontal=Control.SIZE_EXPAND_FILL
	scroll.add_child(content)
	match tab:
		"contracts": contracts_page()
		"heroes": heroes_page()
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
	text_line(footer,region.name+(" · descida de 3 andares" if deep and region.get("dungeon",false) else ""),18,MUTED).size_flags_horizontal=Control.SIZE_EXPAND_FILL
	var start=button(footer,"⚔  INICIAR CAÇADA",func(): begin_run(false))
	start.custom_minimum_size=Vector2(255,52)

func cards(parent:Node,columns:int=3) -> GridContainer:
	var g=GridContainer.new()
	g.columns=columns
	parent.add_child(g)
	g.size_flags_horizontal=Control.SIZE_EXPAND_FILL
	return g

func contracts_page():
	text_line(content,"Escolhe o destino. Cinco regiões externas, duas masmorras; a descida é opcional.",17,MUTED)
	var g=cards(content,3)
	for id in Data.BIOME_ORDER.slice(0,7):
		var d=Data.catalog.contracts[id]
		var v=panel(g,Color("#253327") if Save.profile.selected==id else PANEL)
		texture(v,Data.ui_art[id],Vector2(0,110),true)
		text_line(v,d.name,22,GOLD,true)
		text_line(v,d.difficulty,14,MUTED)
		text_line(v,d.desc,16)
		text_line(v,"Guardião: "+Data.catalog.monsters[d.boss].name,15,MUTED)
		button(v,"Selecionado" if Save.profile.selected==id else "Escolher",func():
			Save.profile.selected=id
			deep=false
			Save.persist()
			show_camp("contracts"),Save.profile.selected!=id)
		if d.get("dungeon",false):
			button(v,"Descida ativa" if Save.profile.selected==id and deep else "Preparar descida · 3 pisos",func():
				Save.profile.selected=id
				deep=true
				Save.persist()
				show_camp("contracts"),not (Save.profile.selected==id and deep))
	if deep:
		button(content,"Voltar ao contrato normal",func(): deep=false;show_camp("contracts"))

func heroes_page():
	var g=cards(content,3)
	for id in Data.HERO_ORDER:
		var d=Data.catalog.heroes[id]
		var v=panel(g,Color("#26362b") if id==Save.profile.character else PANEL)
		texture(v,Data.hero_texture(id),Vector2(0,155))
		text_line(v,d.name,26,GOLD,true)
		text_line(v,d.title+" · "+d.role,16,MUTED)
		text_line(v,d.passive,15)
		text_line(v,"R · "+d.skill,17,GOLD)
		text_line(v,d.skillDesc,15)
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
		text_line(v,d.name,22,Color(rarity.color),true)
		text_line(v,rarity.name+" · "+d.slot,15,MUTED)
		text_line(v,d.desc,16)
		var stat=[]
		for key in d.stats:
			stat.append("%s %+0.2f"%[key,float(d.stats[key])*rarity.mult])
		text_line(v,", ".join(stat),15)
		var id=item.id
		var equipped=Save.profile.equipped.get(d.slot)==id
		button(v,"Equipado" if equipped else "Equipar",func(): Save.equip(id);show_camp("gear"),not equipped)

func weapons_page():
	var select=HBoxContainer.new()
	content.add_child(select)
	for id in Data.catalog.weaponPaths:
		var b=button(select,Data.catalog.gear[id].name.split(" ")[0],func(): selected_weapon=id;show_camp("weapons"))
		b.add_theme_font_size_override("font_size",15)
	var id=selected_weapon
	var tree=Data.catalog.weaponPaths[id]
	var learned=Save.profile.legado.weapons[id]
	text_line(content,tree.name+"  ·  Patente %d/4"%Save.rank(id),25,GOLD,true)
	text_line(content,"Aprende a raiz e os ramos com marcas. Só um ramo fica ativo por arma.",16,MUTED)
	var g=cards(content,2)
	for node in ["root","a1","a2","b1","b2"]:
		var d=Save.tree_entry(id,node)
		var rule=Data.catalog.pathRequire[node]
		var v=panel(g)
		text_line(v,d[0],21,GOLD,true)
		text_line(v,d[1],16)
		text_line(v,"Patente %d · %d marcas"%[rule.rank,rule.cost],15,MUTED)
		var own=node in learned.nodes
		var available=not own and Save.rank(id)>=rule.rank and Save.profile.marks>=rule.cost and (rule.pre==null or rule.pre in learned.nodes)
		button(v,"Aprendido" if own else "Aprender",func(): Save.learn(id,node);show_camp("weapons"),available)
	for branch in ["a","b"]:
		button(content,"Ramo "+branch.to_upper()+(" · ativo" if learned.path==branch else ""),func(): learned.path=branch;Save.persist();show_camp("weapons"),branch+"1" in learned.nodes and learned.path!=branch)

func alchemy_page():
	var mats=[]
	for mat in Data.catalog.materials:
		mats.append("%s: %d"%[Data.catalog.materials[mat].name,Save.profile.bag[mat]])
	text_line(content,"   ·   ".join(mats),16,MUTED)
	var g=cards(content,2)
	for id in Data.catalog.recipes:
		var d=Data.catalog.recipes[id]
		var v=panel(g)
		text_line(v,d.name,23,GOLD,true)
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
		var d=Data.catalog.monsters[id]
		var v=panel(g)
		texture(v,Data.enemy_texture(id),Vector2(0,105))
		text_line(v,d.name,21,GOLD,true)
		text_line(v,d.family+" · %d abates"%Save.profile.bestiary.get(id,0),14,MUTED)
		text_line(v,d.desc,15)
		var weaknesses=[]
		for k in d.weak:
			weaknesses.append("%s ×%.2f"%[{"steel":"Aço","arcane":"Runa","salt":"Sal","fire":"Fogo","venom":"Veneno"}.get(k,k),d.weak[k]])
		text_line(v,", ".join(weaknesses),14,CREAM)
		text_line(v,d.tip,15,MUTED)

func legacy_page():
	text_line(content,"Conquistas · %d/12"%Save.profile.legado.titles.size(),19,GOLD)
	var g=cards(content,2)
	for id in Data.catalog.titles:
		var d=Data.catalog.titles[id]
		var v=panel(g)
		text_line(v,d.title,21,GOLD,true)
		text_line(v,d.desc,15)
		var earned=id in Save.profile.legado.titles
		button(v,"Título ativo" if Save.profile.legado.title==id else "Equipar título" if earned else "Bloqueado",func():
			Save.profile.legado.title=id if Save.profile.legado.title!=id else null
			Save.persist()
			show_camp("legacy"),earned)
	var finale=panel(content)
	text_line(finale,"O Último Limiar",26,GOLD,true)
	text_line(finale,"Usurpador · três fases · 180 segundos. Requer um dos desfechos da campanha já alcançado na versão web.",16)
	button(finale,"Enfrentar o Usurpador",func():begin_run(true),Save.profile.settlement.ending!=null or not Save.profile.settlement.history.is_empty())

func challenges_page():
	Save.refresh()
	for period in ["daily","weekly"]:
		var d=Save.goal(period)
		var state=Save.profile.legado[period]
		var v=panel(content)
		text_line(v,"DIÁRIO" if period=="daily" else "SEMANAL",16,GOLD)
		text_line(v,d.name,24,CREAM,true)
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
		text_line(v,names[key],22,GOLD,true)
		text_line(v,"Nível %d/5"%lvl,17)
		text_line(v,{"vital":"+8 de vida","steel":"+2 de dano","herbs":"+1 elixir"}[key],16,MUTED)
		var cost=(6 if key=="vital" else 7 if key=="steel" else 9)*(lvl+1)
		button(v,"Aprimorar · %d marcas"%cost,func(): Save.profile.up[key]+=1;Save.profile.marks-=cost;Save.persist();show_camp("village"),lvl<5 and Save.profile.marks>=cost)
	text_line(content,"A campanha, facções, guerra territorial, mercadores, rituais e outros sistemas históricos ficam guardados no perfil importado; a migração jogável deles ainda não foi concluída.",17,MUTED)

func begin_run(finale:bool=false):
	mode="playing"
	clear_ui()
	arena=Arena.new()
	add_child(arena)
	move_child(arena,0)
	arena.upgrade_offered.connect(show_choice)
	arena.completed.connect(show_result)
	arena.notice.connect(notice)
	arena.begin("ruins" if finale else Save.profile.selected,Save.profile.character,deep,finale)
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
	button(right,"Mapa · M",show_map)
	button(right,"Pausa · Esc",show_pause)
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
	hud.actions=text_line(bottom,"",16,GOLD)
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
	hud.time.text="%02d:%02d   ·   %d abates"%[int(a.time)/60,int(a.time)%60,a.kills]
	hud.progress.max_value=a.xp_need
	hud.progress.value=a.xp
	var title=Save.profile.legado.title
	hud.stats.text=Data.catalog.heroes[a.hero_id].name+(" · "+Data.catalog.titles[title].title if title!=null and Data.catalog.titles.has(title) else "")+"   ·   XP %d/%d   ·   %d marcas"%( [a.xp,a.xp_need,a.marks])
	hud.actions.text="F Golpe %s    Q Runa %s    R Vigia %s    Espaço Esquiva %s    C Guarda    E Elixir ×%d    G Interagir"%[cool(a.heavy_clock),cool(a.cast_clock),cool(a.skill_clock),cool(a.dash_clock),a.p.potions]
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
	if is_instance_valid(status_label):
		status_label.text=s
		status_time=3.0

func modal(title:String,description:String) -> VBoxContainer:
	if is_instance_valid(overlay):
		overlay.free()
	overlay=Control.new()
	ui.add_child(overlay)
	full(overlay)
	var dim=ColorRect.new()
	dim.color=Color(0.02,0.04,0.03,0.82)
	overlay.add_child(dim)
	full(dim)
	var center=CenterContainer.new()
	overlay.add_child(center)
	full(center)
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
		text_line(card,item.name,24,GOLD,true)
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
	button(v,"RETOMAR",resume_run).grab_focus()

func resume_run():
	if is_instance_valid(overlay):
		overlay.free()
		overlay=null
	mode="playing"
	arena.paused=false

func show_result(summary:Dictionary):
	mode="result"
	last_result=summary
	if ambience.playing:
		ambience.stop()
	var v=modal("O guardião tombou" if summary.win else "A noite venceu",summary.contract)
	text_line(v,"%02d:%02d   ·   %d abates   ·   nível %d"%[int(summary.time)/60,int(summary.time)%60,summary.kills,summary.level],24,CREAM,true)
	text_line(v,"+%d marcas   ·   %d aparos/esquivas perfeitas"%[summary.marks,summary.reflexes],20,GOLD)
	if not summary.gear.is_empty():
		text_line(v,"%d equipamentos obtidos"%summary.gear.size(),17)
	button(v,"VOLTAR AO ACAMPAMENTO",func():show_camp("contracts")).grab_focus()
	button(v,"MENU PRINCIPAL",show_title)

func toggle_fullscreen():
	DisplayServer.window_set_mode(DisplayServer.WINDOW_MODE_WINDOWED if DisplayServer.window_get_mode()==DisplayServer.WINDOW_MODE_FULLSCREEN else DisplayServer.WINDOW_MODE_FULLSCREEN)

func _process(dt):
	if mode=="playing":
		update_hud()
		if status_time>0:
			status_time-=dt
			if status_time<=0 and is_instance_valid(status_label):
				status_label.text=""
	if Input.is_action_just_pressed("fullscreen"):
		toggle_fullscreen()
	if Input.is_action_just_pressed("pause"):
		if mode=="playing":
			show_pause()
		elif mode in ["pause","map"]:
			resume_run()
	if mode=="playing" and Input.is_action_just_pressed("map"):
		show_map()
