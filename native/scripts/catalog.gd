extends Node
## JSON generated from the v2.0 catalogue; native gameplay uses pure GDScript.
const HERO_ORDER = ["edrik","maura","lys","orun","naira","varek"]
const BIOME_ORDER = ["forest","ruins","mire","frost","ash","crypt","forge","trail"]
const FONT_COLOR = Color("#eadac0")
const GOLD = Color("#d9b77b")
var catalog: Dictionary
var hero_frames: Dictionary = {}
var enemy_frames: Dictionary = {}
var terrain: Dictionary = {}
var final_frames: Array[Texture2D] = []
var ui_art: Dictionary = {}
var loaded_art = false

func _ready():
	var text = FileAccess.get_file_as_string("res://data/catalog.json")
	var payload = JSON.parse_string(text)
	assert(payload is Dictionary and payload.has("defaultProfile"))
	catalog = payload
	_load_art()

func section(key: String) -> Dictionary:
	return catalog[key]

func frame(source: Image, columns: int, rows: int, index: int, cuts: Dictionary = {}, trim: bool = true) -> Texture2D:
	var x = index % columns
	var y = floori(float(index) / columns)
	var xs = cuts.get("x", [])
	var ys = cuts.get("y", [])
	var left = roundi(source.get_width() * (float(x) / columns if xs.is_empty() else float(xs[x])))
	var right = roundi(source.get_width() * (float(x+1) / columns if xs.is_empty() else float(xs[x+1])))
	var top = roundi(source.get_height() * (float(y) / rows if ys.is_empty() else float(ys[y])))
	var bottom = roundi(source.get_height() * (float(y+1) / rows if ys.is_empty() else float(ys[y+1])))
	var image = source.get_region(Rect2i(left, top, right-left, bottom-top))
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
			frames.append(frame(img, 6, 3, j*6+i))
		hero_frames[HERO_ORDER[i]] = frames
	var material: Texture2D = load("res://assets/v20/terrain.webp")
	img = material.get_image()
	for i in range(BIOME_ORDER.size()):
		terrain[BIOME_ORDER[i]] = frame(img,4,2,i,{},false)
	for sheet in catalog.enemyAtlases:
		var atlas: Texture2D = load("res://"+sheet.file)
		img = atlas.get_image()
		for i in range(sheet.ids.size()):
			enemy_frames[sheet.ids[i]] = frame(img,int(sheet.get("cols",4)),int(sheet.get("rows",3)),i,sheet.get("cuts",{}))
	var boss: Texture2D = load("res://assets/v20/usurper.webp")
	img = boss.get_image()
	for i in range(3):
		final_frames.append(frame(img,3,1,i))
	var landscape: Texture2D = load("res://assets/art/biomes.webp")
	img = landscape.get_image()
	for i in range(7):
		ui_art[BIOME_ORDER[i]] = frame(img,3,3,i,{},false)
	loaded_art = true

func hero_texture(id: String, direction: int = 0) -> Texture2D:
	return hero_frames.get(id,hero_frames["edrik"])[clampi(direction,0,2)]

func enemy_texture(id: String, phase: int = 1) -> Texture2D:
	if id == "usurper":
		return final_frames[clampi(phase-1,0,2)]
	return enemy_frames.get(id,enemy_frames.get("shade"))
