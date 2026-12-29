extends Node
## JSON generated from the v2.0 catalogue; native gameplay uses pure GDScript.
const HERO_ORDER = ["edrik","maura","lys","orun","naira","varek"]
const BIOME_ORDER = ["forest","ruins","mire","frost","ash","crypt","forge","trail"]
const FONT_COLOR = Color("#eadac0")
const GOLD = Color("#d9b77b")
var catalog: Dictionary
var hero_frames: Dictionary = {}
var enemy_frames: Dictionary = {}
var hero_motion: Dictionary = {}
var hero_combat: Dictionary = {}
var enemy_attacks: Dictionary = {}
const EXTRA_ENEMIES=["ironvow","frostveil","gatecaptain","thornmatron","cinderknell","veilwarden","moonfang","nightveil","rotling","redharbinger","hollowabbot","husk"]
const ATTACK_ENEMIES=["husk","wolf","shade","brute","spider","knight","elite","boss","bell","mire","frostling","snowhound"]
var terrain: Dictionary = {}
var final_frames: Array[Texture2D] = []
var ui_art: Dictionary = {}
var icons: Dictionary = {}
var scenery: Dictionary = {}
var loaded_art = false

# Registry shared with the original web artwork (docs/art.js).
const ART_ATLASES = {
	"gear":["gear.webp",4,4,["blade","sabre","runeaxe","fang","leather","plate","mantle","cloak","ashcharm","moon","dusk","bellcharm","satchel","shield","hammer","mark"]],
	"power":["powers.webp",5,5,["blade","tempo","reach","vigor","swift","magnet","bolt","ward","ember","venom","rune","crit","regen","heavy","potion","solar","saltcrown","harpoon","cauldron","rift","silverstorm","sanctuary","voidseal","ascension","compass"]],
	"reagent":["reagents.webp",4,4,["resin","salt","tooth","herb","essence","fungus","fire","saltOil","venom","potion","tonic","hearth","hourglass","star","antler","prism"]],
	"settlement":["settlement.webp",4,4,["forge","walls","chapel","infirmary","tower","iron","ash","veil","crow","hound","wisp","brand","invasion","caravan","salvage","map"]],
	"biome":["biomes.webp",2,4,["forest","ruins","mire","frost","ash","crypt","forge","chronicle"]]
}
const ART_ALIASES = {
	"power:chain":"power:rune","power:stormcrown":"power:voidseal","power:stake":"power:ward","power:thornfort":"power:saltcrown","power:vow":"gear:shield","power:revenge":"power:heavy",
	"gear:spear":"power:reach","gear:greatsword":"power:blade","gear:mace":"gear:hammer",
	"recipe:fire":"reagent:fire","recipe:salt":"reagent:saltOil","recipe:venom":"reagent:venom","recipe:potion":"reagent:potion","recipe:tonic":"reagent:tonic",
	"relic:hearth":"reagent:hearth","relic:hourglass":"reagent:hourglass","relic:star":"reagent:star","relic:antler":"reagent:antler","relic:prism":"reagent:prism","relic:brand":"settlement:brand",
	"skill:edrik":"power:reach","skill:maura":"power:cauldron","skill:lys":"power:silverstorm","skill:orun":"power:saltcrown","skill:naira":"power:voidseal","skill:varek":"power:ember",
	"damage:steel":"power:blade","damage:fire":"power:ember","damage:salt":"power:ward","damage:arcane":"power:rune","damage:venom":"power:venom",
	"camp:vital":"power:vigor","camp:steel":"power:blade","camp:herbs":"gear:satchel",
	"curse:fury":"power:heavy","curse:haste":"power:swift","curse:thirst":"power:vigor","curse:frailty":"power:voidseal",
	"tab:contracts":"power:compass","tab:heroes":"gear:shield","tab:talents":"power:ascension","tab:gear":"gear:satchel","tab:weapons":"gear:hammer","tab:alchemy":"reagent:potion","tab:bestiary":"reagent:tooth","tab:endgame":"reagent:antler","tab:night":"gear:moon","tab:legacy":"reagent:star","tab:challenges":"reagent:hourglass","tab:village":"settlement:forge","tab:war":"settlement:invasion","tab:trade":"settlement:caravan","tab:oaths":"settlement:iron","tab:stories":"settlement:map",
	"site:chest":"gear:satchel","site:herb":"reagent:herb","site:shrine":"power:rune","site:stairs":"settlement:map","site:cursed":"power:voidseal","site:event":"reagent:star","site:world_boss":"reagent:antler","site:lunar":"gear:moon","site:fragment":"reagent:prism","site:story":"settlement:map","site:secret":"power:voidseal","site:cache":"gear:satchel","site:ruin":"settlement:salvage","site:migration":"settlement:invasion",
	"enchant:ember":"power:ember","enchant:shelter":"power:ward","enchant:twilight":"gear:dusk"
}
const STAT_ART = {"damage":"power:blade","range":"power:reach","maxhp":"power:vigor","defense":"power:ward","killHeal":"power:regen","speed":"power:swift","crit":"power:crit","runePower":"power:rune","skillAmp":"power:ascension","cooldown":"power:tempo","attackRate":"power:tempo","potions":"reagent:potion","magnet":"power:magnet"}

func _ready():
	var text = FileAccess.get_file_as_string("res://data/catalog.json")
	var payload = JSON.parse_string(text)
	assert(payload is Dictionary and payload.has("defaultProfile"))
	catalog = payload
	_load_art()

func section(key: String) -> Dictionary:
	return catalog[key]

func frame(source: Image, columns: int, rows: int, index: int, cuts: Dictionary = {}, trim: bool = true, clean: bool = false) -> Texture2D:
	var x = index % columns
	var y = floori(float(index) / columns)
	var xs = cuts.get("x", [])
	var ys = cuts.get("y", [])
	var left = roundi(source.get_width() * (float(x) / columns if xs.is_empty() else float(xs[x])))
	var right = roundi(source.get_width() * (float(x+1) / columns if xs.is_empty() else float(xs[x+1])))
	var top = roundi(source.get_height() * (float(y) / rows if ys.is_empty() else float(ys[y])))
	var bottom = roundi(source.get_height() * (float(y+1) / rows if ys.is_empty() else float(ys[y+1])))
	var image = source.get_region(Rect2i(left, top, right-left, bottom-top))
	if clean:
		image.convert(Image.FORMAT_RGBA8)
		var pixels=image.get_data()
		for offset in range(3,pixels.size(),4):
			# Remove nearly invisible matte pixels before bounds calculation.
			if pixels[offset]<30:pixels[offset]=0
		image=Image.create_from_data(image.get_width(),image.get_height(),false,Image.FORMAT_RGBA8,pixels)
	if trim:
		var rect = image.get_used_rect()
		if rect.size.x > 1 and rect.size.y > 1:
			image = image.get_region(rect)
		var ratio = minf(1.0, 256.0 / maxf(image.get_width(), image.get_height()))
		image.resize(maxi(1,roundi(image.get_width()*ratio)), maxi(1,roundi(image.get_height()*ratio)), Image.INTERPOLATE_LANCZOS)
	return ImageTexture.create_from_image(image)

func _load_art():
	if loaded_art:
		return
	var heroes: Texture2D = load("res://assets/v20/vigias.webp")
	var img = heroes.get_image()
	for i in range(HERO_ORDER.size()):
		var frames: Array[Texture2D] = []
		for j in range(3):
			frames.append(frame(img, 6, 3, j*6+i,{},true,true))
		hero_frames[HERO_ORDER[i]] = frames
	var motion_a=_load_sheet("vigias-corrida-a.webp",6,3)
	var motion_b=_load_sheet("vigias-corrida-b.webp",6,3)
	var combat=_load_sheet("vigias-combate.webp",6,3,{"y":[0.0,0.344,0.69,1.0]})
	for i in range(HERO_ORDER.size()):
		var id=HERO_ORDER[i]
		hero_motion[id]=[]
		hero_combat[id]=[]
		for facing in range(3):
			var idx=facing*6+i
			var first=motion_a[idx] if motion_a.size()==18 else hero_frames[id][facing]
			var second=motion_b[idx] if motion_b.size()==18 else first
			hero_motion[id].append([first,second])
			hero_combat[id].append(combat[idx] if combat.size()==18 else hero_frames[id][2])
	var material: Texture2D = load("res://assets/v20/terrain.webp")
	img = material.get_image()
	for i in range(BIOME_ORDER.size()):
		terrain[BIOME_ORDER[i]] = frame(img,4,2,i,{},false)
	for sheet in catalog.enemyAtlases:
		var atlas: Texture2D = load("res://"+sheet.file)
		img = atlas.get_image()
		for i in range(sheet.ids.size()):
			enemy_frames[sheet.ids[i]] = frame(img,int(sheet.get("cols",4)),int(sheet.get("rows",3)),i,sheet.get("cuts",{}),true,true)
	var extras=_load_sheet("inimigos-extras.webp",4,3)
	if extras.size()==12:
		for i in range(11):enemy_frames[EXTRA_ENEMIES[i]]=extras[i]
		enemy_attacks["husk"]=extras[11]
	var attacks=_load_sheet("inimigos-ataques.webp",4,3,{"y":[0.0,0.30,0.638,1.0]})
	if attacks.size()==12:
		for i in range(ATTACK_ENEMIES.size()):enemy_attacks[ATTACK_ENEMIES[i]]=attacks[i]
	var boss: Texture2D = load("res://assets/v20/usurper.webp")
	img = boss.get_image()
	for i in range(3):
		final_frames.append(frame(img,3,1,i,{},true,true))
	# AtlasTexture shares the five imported textures rather than allocating a texture per icon.
	for group in ART_ATLASES:
		var sheet=ART_ATLASES[group]
		var atlas:Texture2D=load("res://assets/art/"+sheet[0])
		var cell=atlas.get_size()/Vector2(sheet[1],sheet[2])
		var inset=0.0 if group=="biome" else 0.045
		for i in range(sheet[3].size()):
			var tex=AtlasTexture.new()
			tex.atlas=atlas
			tex.region=Rect2(Vector2(i%int(sheet[1]),floori(float(i)/sheet[1]))*cell+cell*inset,cell*(1.0-2.0*inset))
			tex.filter_clip=true
			icons[group+":"+sheet[3][i]]=tex
			if group=="biome":
				ui_art[sheet[3][i]]=tex
	ui_art["trail"]=ui_art["chronicle"]
	var props_atlas:Texture2D=load("res://assets/ermo-cenarios.png")
	var props_image=props_atlas.get_image()
	var props_ids=["pine","deadTree","rock","shrub","column","ruin","willow","stump","snowpine","ice","obsidian","charred"]
	for i in range(props_ids.size()):
		scenery[props_ids[i]]=frame(props_image,4,3,i,{"y":[0.0,362.0/1086.0,721.0/1086.0,1.0]})
	var object_atlas:Texture2D=load("res://assets/ermo-objetos.png")
	var object_image=object_atlas.get_image()
	var objects=["chest","openChest","altar","shrine","sarcophagus","brazier","bones","crates"]
	for i in range(objects.size()):
		scenery[objects[i]]=frame(object_image,4,2,i)
	loaded_art = true

func _load_sheet(file:String,cols:int,rows:int,cuts:Dictionary={}) -> Array[Texture2D]:
	var result:Array[Texture2D]=[]
	var path="res://assets/v206/"+file
	if not ResourceLoader.exists(path):return result
	var texture:Texture2D=load(path)
	var img=texture.get_image()
	for i in range(cols*rows):result.append(frame(img,cols,rows,i,cuts,true,true))
	return result

# Each hero has two actual gait keyframes in each direction and three battle poses.
func hero_pose(id:String,facing:int,pose:String="idle",stride:int=0) -> Texture2D:
	var hero_id=id if hero_frames.has(id) else "edrik"
	var dir=clampi(facing,0,2)
	if pose=="run" and hero_motion.has(hero_id):return hero_motion[hero_id][dir][posmod(stride,2)]
	if pose in ["guard","attack","dash"] and hero_combat.has(hero_id):
		return hero_combat[hero_id][["guard","attack","dash"].find(pose)]
	return hero_texture(hero_id,dir)

func enemy_pose(id:String,phase:int=1,attack:bool=false) -> Texture2D:
	if attack and enemy_attacks.has(id):return enemy_attacks[id]
	return enemy_texture(id,phase)

func art_texture(key:String) -> Texture2D:
	return icons.get(ART_ALIASES.get(key,key))

func stat_art(stats:Dictionary,fallback:String="power:ascension") -> String:
	for key in stats:
		if STAT_ART.has(key):return STAT_ART[key]
	return fallback

func scenery_texture(id:String) -> Texture2D:
	return scenery.get(id)

func hero_texture(id: String, direction: int = 0) -> Texture2D:
	return hero_frames.get(id,hero_frames["edrik"])[clampi(direction,0,2)]

func enemy_texture(id: String, phase: int = 1) -> Texture2D:
	if id == "usurper":
		return final_frames[clampi(phase-1,0,2)]
	return enemy_frames.get(id,enemy_frames.get("shade"))
