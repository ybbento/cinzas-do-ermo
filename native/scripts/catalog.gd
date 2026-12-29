extends Node
## JSON generated from the v2.0 catalogue; native gameplay uses pure GDScript.
const HERO_ORDER = ["edrik","maura","lys","orun","naira","varek"]
const BIOME_ORDER = ["forest","ruins","mire","frost","ash","crypt","forge","trail"]
const FONT_COLOR = Color("#eadac0")
const GOLD = Color("#d9b77b")
var catalog: Dictionary
var hero_frames: Dictionary = {}
var edrik_kit: Dictionary = {}
var hero_portraits: Dictionary = {}
var enemy_frames: Dictionary = {}
var hero_motion: Dictionary = {}
var hero_combat: Dictionary = {}
var enemy_attacks: Dictionary = {}
var enemy_animation: Dictionary = {}
var pixel_actor_frames: Array[Texture2D] = []
var pixel_cell_size: int = 96
var contact_cache: Dictionary = {}
const EXTRA_ENEMIES=["ironvow","frostveil","gatecaptain","thornmatron","cinderknell","veilwarden","moonfang","nightveil","rotling","redharbinger","hollowabbot","husk"]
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

# Native 96x96 frames: fixed cell, precomputed contact and no resampling.
func pixel_cell(source:Image,columns:int,size:int,index:int,trim:bool=false) -> Texture2D:
	var image=source.get_region(Rect2i(index%columns*size,floori(float(index)/columns)*size,size,size))
	if trim:
		var bounds=image.get_used_rect()
		if bounds.size.x>1 and bounds.size.y>1:image=image.get_region(bounds)
	var tex=ImageTexture.create_from_image(image)
	# Cache the silhouette contact band once, not in the per-frame draw loop.
	# The lowest opaque pixels define Y; a narrow band above them defines the
	# supporting width. The contact center follows the pose and mirrored art.
	var bounds=image.get_used_rect()
	var right=-1
	var left=image.get_width()
	var bottom=bounds.end.y
	var band=maxi(2,ceili(bounds.size.y*0.13))
	for y in range(maxi(bounds.position.y,bottom-band),bottom):
		for x in range(bounds.position.x,bounds.end.x):
			if image.get_pixel(x,y).a>0.5:
				left=mini(left,x)
				right=maxi(right,x)
	if right>=left:
		contact_cache[tex]=Vector3((left+right+1)*0.5/image.get_width(),float(bottom)/image.get_height(),float(right-left+1)/image.get_width())
	return tex

func sprite_contact(tex:Texture2D) -> Vector3:
	return contact_cache.get(tex,Vector3(0.5,1.0,0.45))

func _load_art():
	if loaded_art:return
	var layout=JSON.parse_string(FileAccess.get_file_as_string("res://data/pixel-art.json"))
	assert(layout.cell==96 and layout.heroPoses==["idle","stepA","stepB","guard","attack","dash"])
	var columns=int(layout.cols)
	var size=int(layout.cell)
	pixel_cell_size=size
	var img:Image=load("res://assets/v208/vigias.png").get_image()
	for i in range(layout.heroes.size()):
		var id:String=layout.heroes[i]
		hero_frames[id]=[]
		hero_motion[id]=[]
		hero_combat[id]=[]
		for dir in range(3):
			var poses:Array[Texture2D]=[]
			for f in range(6):
				var tex=pixel_cell(img,columns,size,(i*3+dir)*6+f)
				poses.append(tex)
				pixel_actor_frames.append(tex)
			hero_frames[id].append(poses[0])
			hero_motion[id].append([poses[1],poses[2]])
			hero_combat[id].append([poses[3],poses[4],poses[5]])
	hero_portraits["edrik"]=load("res://assets/portraits/edrik.webp")
	img=load("res://assets/v208/edrik-kit.png").get_image()
	var edrik_poses=["cut1","cut2","cleave","lunge","ward","oath"]
	for index in range(edrik_poses.size()):
		edrik_kit[edrik_poses[index]]=[]
		for dir in range(3):
			edrik_kit[edrik_poses[index]].append(pixel_cell(img,columns,size,dir*edrik_poses.size()+index))
	img=load("res://assets/v208/criaturas.png").get_image()
	for i in range(layout.enemies.size()):
		var key:String=layout.enemies[i]
		var poses:Array[Texture2D]=[]
		for f in range(5):
			var tex=pixel_cell(img,columns,size,i*5+f)
			poses.append(tex)
			pixel_actor_frames.append(tex)
		enemy_animation[key]=poses
		if key.begins_with("usurper:"):
			final_frames.append(poses[0])
			enemy_attacks["usurper"]=poses[4]
		else:
			enemy_frames[key]=poses[0]
			enemy_attacks[key]=poses[4]
	img=load("res://assets/v208/terreno.png").get_image()
	for i in range(layout.biomes.size()):
		terrain[layout.biomes[i]]=pixel_cell(img,4,int(layout.terrainCell),i)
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
	img=load("res://assets/v208/objetos.png").get_image()
	for i in range(layout.props.size()):
		scenery[layout.props[i]]=pixel_cell(img,int(layout.propCols),size,i,true)
	loaded_art=true

# Each direction now has idle, two strides and three distinct combat poses.
func hero_pose(id:String,facing:int,pose:String="idle",stride:int=0) -> Texture2D:
	var hero_id=id if hero_frames.has(id) else "edrik"
	var dir=clampi(facing,0,2)
	if hero_id=="edrik" and edrik_kit.has(pose):return edrik_kit[pose][dir]
	if pose=="run":return hero_motion[hero_id][dir][posmod(stride,2)]
	if pose in ["guard","attack","dash"]:
		return hero_combat[hero_id][dir][["guard","attack","dash"].find(pose)]
	return hero_texture(hero_id,dir)

func enemy_pose(id:String,phase:int=1,attack:bool=false,pose:String="idle",stride:int=0) -> Texture2D:
	var key="usurper:"+str(clampi(phase,1,3)) if id=="usurper" else id
	var frames=enemy_animation.get(key,enemy_animation["shade"])
	if attack:return frames[4]
	if pose=="wind":return frames[3]
	if pose=="run":return frames[1+posmod(stride,2)]
	return frames[0]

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
