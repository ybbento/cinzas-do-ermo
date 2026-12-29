extends Node
## Separate native save; the original web/Firebase profile is never overwritten.
const PATH = "user://perfil-nativo.json"
const BACKUP = "user://perfil-nativo.backup.json"
var profile: Dictionary = {}
var save_error = ""
var test_mode = false

func _ready():
	test_mode = "--native-test" in OS.get_cmdline_user_args()
	reset()
	if not test_mode:
		load_disk()

func reset():
	profile = Data.catalog.defaultProfile.duplicate(true)
	profile["nativeSchema"] = 1

func _restore(base: Variant, value: Variant) -> Variant:
	if base is Dictionary:
		if not value is Dictionary:
			return base.duplicate(true)
		var result = value.duplicate(true)
		for key in base:
			result[key] = _restore(base[key],value.get(key,base[key]))
		return result
	if base is Array:
		return value.duplicate(true) if value is Array else base.duplicate(true)
	if base is bool:
		return value if value is bool else base
	if base is float or base is int:
		return clampf(float(value),0.0,100000000.0) if (value is int or value is float) and is_finite(float(value)) else base
	if base is String:
		return value if value is String else base
	return value

func normalize(raw: Variant) -> Dictionary:
	if not raw is Dictionary or not (raw.get("version") is int or raw.get("version") is float) or int(raw.version) != 7:
		return {}
	var p = _restore(Data.catalog.defaultProfile,raw)
	p.nativeSchema = 1
	for k in ["vital","steel","herbs"]:
		p.up[k]=clampi(int(p.up[k]),0,5)
	if not p.character is String or not Data.catalog.heroes.has(p.character):
		p.character = "edrik"
	if not p.selected is String or not Data.catalog.contracts.has(p.selected):
		p.selected = "forest"
	var valid: Array = []
	var ids = {}
	for item in p.gear:
		if item is Dictionary and item.get("id") is String and item.get("template") is String and item.get("rarity") is String and Data.catalog.gear.has(item.template) and Data.catalog.rarities.has(item.rarity) and not ids.has(item.id):
			item.forge = clampi(int(item.get("forge",0)),0,5)
			valid.append(item)
			ids[item.id] = true
		if valid.size() >= 120:
			break
	p.gear = valid if not valid.is_empty() else Data.catalog.defaultProfile.gear.duplicate(true)
	for slot in ["weapon","armor","charm"]:
		var id = p.equipped.get(slot)
		var found = false
		for item in p.gear:
			if item.id == id and Data.catalog.gear[item.template].slot == slot:
				found = true
		if not found:
			p.equipped[slot] = null
			for item in p.gear:
				if Data.catalog.gear[item.template].slot == slot:
					p.equipped[slot] = item.id
					break
	for id in Data.catalog.contracts:
		var c = p.contracts.get(id,{})
		if not c is Dictionary:
			c = {}
		p.contracts[id] = {"wins":maxi(0,int(c.get("wins",0))),"best":maxi(0,int(c.get("best",0))),"runs":maxi(0,int(c.get("runs",0)))}
	for id in Data.catalog.weaponPaths:
		var tree = p.legado.weapons[id]
		var nodes: Array = []
		for n in ["root","a1","a2","b1","b2"]:
			var pre = Data.catalog.pathRequire[n].pre
			if n in tree.nodes and (pre == null or pre in nodes):
				nodes.append(n)
		tree.nodes = nodes
		if not (tree.path is String and tree.path in ["a","b"] and tree.path+"1" in nodes):
			tree.path = "a" if "a1" in nodes else "b" if "b1" in nodes else null
	p.legado.heroes = p.legado.heroes.filter(func(id): return id is String and id in ["naira","varek"])
	p.legado.titles = p.legado.titles.filter(func(id): return id is String and Data.catalog.titles.has(id))
	if not p.legado.title in p.legado.titles:
		p.legado.title = null
	return p

func load_disk():
	for path in [PATH,BACKUP]:
		if FileAccess.file_exists(path):
			var restored = normalize(JSON.parse_string(FileAccess.get_file_as_string(path)))
			if not restored.is_empty():
				profile = restored
				refresh()
				return
			save_error = "Perfil inválido. Tenta importar uma cópia."
	refresh()

func persist() -> bool:
	if test_mode:
		return true
	save_error = ""
	var tmp = PATH+".tmp"
	var file = FileAccess.open(tmp,FileAccess.WRITE)
	if file == null:
		save_error = "Não foi possível abrir o perfil para escrita."
		return false
	file.store_string(JSON.stringify(profile,"\t"))
	file.flush()
	file.close()
	if FileAccess.file_exists(PATH):
		if FileAccess.file_exists(BACKUP):
			DirAccess.remove_absolute(BACKUP)
		if DirAccess.rename_absolute(PATH,BACKUP) != OK:
			save_error = "Não foi possível criar a cópia de segurança."
			return false
	if DirAccess.rename_absolute(tmp,PATH) != OK:
		if FileAccess.file_exists(BACKUP):
			DirAccess.rename_absolute(BACKUP,PATH)
		save_error = "Falha ao gravar o perfil."
		return false
	return true

func import_web(path: String) -> bool:
	var file = FileAccess.open(path,FileAccess.READ)
	if file == null or file.get_length() > 1048576:
		return false
	var restored = normalize(JSON.parse_string(file.get_as_text()))
	if restored.is_empty():
		return false
	var old = profile
	profile = restored
	refresh()
	if not persist():
		profile = old
		return false
	return true

func unlocked(id: String) -> bool:
	return id not in ["naira","varek"] or id in profile.legado.heroes

func owned(slot: String) -> Dictionary:
	for item in profile.gear:
		if item.id == profile.equipped.get(slot):
			return item
	return {}

func weapon_id() -> String:
	return owned("weapon").get("template","blade")

func rank(id: String, hero: String = "") -> int:
	var xp = int(profile.weaponMastery[profile.character if hero.is_empty() else hero].get(id,0))
	return int(xp>=12)+int(xp>=35)+int(xp>=75)+int(xp>=125)

func tree_entry(id: String,node: String) -> Array:
	var t = Data.catalog.weaponPaths[id]
	return t.root if node == "root" else t[node[0]][int(node[1])-1]

func learn(id: String,node: String) -> bool:
	if not Data.catalog.weaponPaths.has(id) or not Data.catalog.pathRequire.has(node):
		return false
	var t = profile.legado.weapons[id]
	var rule = Data.catalog.pathRequire[node]
	if node in t.nodes or rank(id)<rule.rank or profile.marks<rule.cost or (rule.pre != null and rule.pre not in t.nodes):
		return false
	t.nodes.append(node)
	profile.marks -= rule.cost
	if node != "root" and t.path == null:
		t.path = node[0]
	refresh()
	persist()
	return true

func equip(item_id: String) -> bool:
	for item in profile.gear:
		if item.id == item_id:
			profile.equipped[Data.catalog.gear[item.template].slot] = item_id
			persist()
			return true
	return false

func craft(id: String) -> bool:
	if not Data.catalog.recipes.has(id):
		return false
	var recipe = Data.catalog.recipes[id]
	for key in recipe.cost:
		if profile.bag.get(key,0)<recipe.cost[key]:
			return false
	for key in recipe.cost:
		profile.bag[key] -= recipe.cost[key]
	profile.stock[id] += 1
	persist()
	return true

func period_keys(now: float = -1) -> Dictionary:
	if now < 0:
		now = Time.get_unix_time_from_system()
	var day_seconds = floori((now-10800.0)/86400.0)*86400
	var d = Time.get_date_dict_from_unix_time(day_seconds)
	var monday = day_seconds - ((int(d.weekday)+6)%7)*86400
	return {"daily":Time.get_date_string_from_unix_time(day_seconds),"weekly":Time.get_date_string_from_unix_time(monday)}

func goal(period: String) -> Dictionary:
	var key = str(profile.legado[period].key)
	var day = floori(Time.get_unix_time_from_datetime_string(key+"T00:00:00")/86400.0)
	var pool = Data.catalog[period]
	return pool[posmod(day if period == "daily" else floori(day/7.0),pool.size())]

func refresh():
	var p = profile
	if int(p.contracts.get("crypt",{}).get("wins",0))>0 or int(p.depths.get("clears",{}).get("crypt",0))>0:
		if "naira" not in p.legado.heroes:
			p.legado.heroes.append("naira")
	for val in p.night.bosses.values():
		if val is float or val is int:
			if val>0 and "varek" not in p.legado.heroes:
				p.legado.heroes.append("varek")
	if not unlocked(p.character):
		p.character = "edrik"
	var contract_wins = 0
	for c in p.contracts.values():
		if c is Dictionary and int(c.get("wins",0))>0:
			contract_wins += 1
	var roots = 0
	for w in p.legado.weapons.values():
		if "root" in w.nodes:
			roots += 1
	var buildings = 0
	for v in p.settlement.buildings.values():
		buildings += int(v)
	var lunar = 0
	for v in p.night.bosses.values():
		lunar += int(v>0)
	var checks = {"first":p.wins>=1,"hunter":p.kills>=1000,"cartographer":p.exploration.discovered>=75,"realms":contract_wins>=7,"luna":lunar>=2,"stronghold":buildings>=15,"deep":p.legado.descents.crypt+p.legado.descents.forge>0,"weapons":roots>=7,"finale":p.legado.finale>0,"prestige":p.settlement.rank>0,"timebound":p.legado.claims>=5,"technique":p.legado.reflexes>=30}
	for id in checks:
		if checks[id] and id not in p.legado.titles:
			p.legado.titles.append(id)
	var periods = period_keys()
	for period in periods:
		if str(p.legado[period].key)<periods[period]:
			p.legado[period]={"key":periods[period],"progress":0,"claimed":false}

func claim(period: String) -> bool:
	refresh()
	var g = goal(period)
	var pc = profile.legado[period]
	if pc.claimed or pc.progress<g.goal or pc.key!=period_keys()[period]:
		return false
	pc.claimed = true
	profile.marks += g.marks
	profile.legado.claims += 1
	refresh()
	persist()
	return true
