extends Node
## Separate native save; the original web/Firebase profile is never overwritten.
const PATH = "user://perfil-nativo.json"
const BACKUP = "user://perfil-nativo.backup.json"
var profile: Dictionary = {}
var save_error = ""
var test_mode = false
var recovery_notice = ""
# Only tests can redirect writes; the shipped profile path never changes.
var test_storage: Dictionary = {}
const MAX_PROFILE_BYTES = 8 * 1024 * 1024

func _ready():
	test_mode = "--native-test" in OS.get_cmdline_user_args() or "--native-smoke" in OS.get_cmdline_user_args()
	reset()
	if not test_mode:
		load_disk()

func reset():
	profile = Data.catalog.defaultProfile.duplicate(true)
	profile["nativeSchema"] = 3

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
	p.nativeSchema = 3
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
			item.forge = safe_num(item.get("forge",0),5)
			var allowed=[]
			for affix in item.get("affixes",[]) if item.get("affixes",[]) is Array else []:
				if affix is String and Data.catalog.affixes.has(affix) and Data.catalog.affixes[affix].slot==Data.catalog.gear[item.template].slot and not affix in allowed:
					allowed.append(affix)
			item.affixes=allowed.slice(0,2)
			var enchant=item.get("enchant")
			var enchant_id=enchant.get("id") if enchant is Dictionary else enchant
			var enchant_level=safe_num(enchant.get("level",0),3) if enchant is Dictionary else 1
			item.enchant={"id":enchant_id,"level":enchant_level} if enchant_level>0 and enchant_id is String and Data.catalog.enchants.has(enchant_id) and Data.catalog.enchants[enchant_id].slot==Data.catalog.gear[item.template].slot else null
			valid.append(item)
			ids[item.id] = true
		if valid.size() >= 120:
			break
	p.gear = valid if not valid.is_empty() else Data.catalog.defaultProfile.gear.duplicate(true)
	# Recover from old/malformed sequence counters without creating duplicate IDs.
	p.gearSeq=safe_num(p.gearSeq)
	for item in p.gear:
		if item.id.begins_with("g") and item.id.substr(1).is_valid_int():
			p.gearSeq=maxi(p.gearSeq,safe_num(int(item.id.substr(1))))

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
		p.contracts[id] = {"wins":safe_num(c.get("wins",0)),"best":safe_num(c.get("best",0)),"runs":safe_num(c.get("runs",0))}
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
	if not p.legado.title is String or not p.legado.title in p.legado.titles:
		p.legado.title = null
	# Treat nullable fields, future fields and dynamically keyed dictionaries as untrusted data.
	for id in Data.catalog.heroes:
		var m=p.mastery[id]
		m.earned=maxi(1,safe_num(m.earned,10000))
		var nodes=[]
		var spent=0
		for branch in Data.catalog.talents[id]:
			for i in range(branch.size()):
				var cost=2 if i==2 else 1
				if branch[i].id in m.nodes and (i==0 or branch[i-1].id in nodes) and spent+cost<=m.earned:
					nodes.append(branch[i].id)
					spent+=cost
		m.nodes=nodes
		m.points=m.earned-spent
		var sp=p.specialization.get(id)
		if m.earned<3 or not Data.catalog.specializations[id].any(func(x):return x.id==sp):
			p.specialization.erase(id)
		for w in Data.catalog.weaponPaths:
			p.weaponMastery[id][w]=safe_num(p.weaponMastery[id][w],125)
	for id in Data.catalog.buildings:
		p.settlement.buildings[id]=safe_num(p.settlement.buildings[id],3)
	for id in Data.catalog.factions:
		p.settlement.rep[id]=safe_num(p.settlement.rep[id],100)
	p.settlement.rank=safe_num(p.settlement.rank,10)
	for key in ["faction","ending"]:
		if not p.settlement[key] is String or not Data.catalog.factions.has(p.settlement[key]):
			p.settlement[key]=null
	p.settlement.cycle.regions=p.settlement.cycle.regions.filter(func(id):return id is String and Data.catalog.contracts.has(id))
	p.settlement.cycle.regions=unique(p.settlement.cycle.regions)
	p.settlement.history=p.settlement.history.filter(func(id):return id is String and Data.catalog.endings.has(id)).slice(0,10)
	p.endgame.unlocked=clampi(maxi(int(p.endgame.unlocked),int(p.wins>0)),0,3)
	var clears=[]
	for i in range(4):
		clears.append(safe_num(p.endgame.clears[i]) if i<p.endgame.clears.size() else 0)
		if clears[i]>0:
			p.endgame.unlocked=maxi(p.endgame.unlocked,mini(3,i+1))
	p.endgame.clears=clears
	p.endgame.tier=clampi(int(p.endgame.tier),0,int(p.endgame.unlocked))
	p.endgame.curses=unique(p.endgame.curses.filter(func(id):return id is String and Data.catalog.curses.has(id))).slice(0,3)
	p.endgame.owned=unique(p.endgame.owned.filter(func(id):return id is String and Data.catalog.mythics.has(id)))
	if not p.endgame.relic in p.endgame.owned:
		p.endgame.relic=null
	if not p.depths.familiar is String or not Data.catalog.familiars.has(p.depths.familiar) or p.wins<Data.catalog.familiars[p.depths.familiar].wins:
		p.depths.familiar=null
	if not p.night.ritual is String or not Data.catalog.nightRites.has(p.night.ritual):
		p.night.ritual=null
	if not p.night.seal is String or not p.night.seal in ["martyr","fang","veil"] or not p.night.seals[p.night.seal].unlocked:
		p.night.seal=null
	if not p.endgame.ancestor is String or not Data.catalog.ancestors.has(p.endgame.ancestor):
		p.endgame.ancestor=null
	if not p.loadout.oil is String or not p.loadout.oil in ["salt","fire","venom"]:
		p.loadout.oil=null
	for ch in Data.catalog.chains:
		var q=p.campaign[ch.id]
		q.step=safe_num(q.step,ch.quests.size())
		q.progress=safe_num(q.progress,int(ch.quests[q.step].goal)-1) if q.step<ch.quests.size() else 0
	for id in Data.catalog.warTerritories:
		var q=p.war.regions[id]
		q.post=safe_num(q.post,2)
		q.corruption=safe_num(q.corruption,100)
		q.contest=safe_num(q.contest,100)
		if not q.owner in ["iron","ash","veil","wild","watch"]:q.owner="wild"
		if not q.rival in ["iron","ash","veil"] or q.rival==q.owner:q.rival="ash" if q.owner!="ash" else "iron"
		if q.owner=="wild":q.claimed=false
	p.war.threat=safe_num(p.war.threat,100)
	for id in Data.catalog.tradeRoutes:
		p.trade.routes[id].next=mini(int(p.trade.routes[id].next),int(p.war.turn)+2)
		p.frontier.regions[id].pressure=safe_num(p.frontier.regions[id].pressure,100)
		p.night.regions[id]=safe_num(p.night.regions[id],100)
	if not p.oaths.active is String or not Data.catalog.oathOrders.has(p.oaths.active):p.oaths.active=null
	for id in p.legacy.choices.keys():
		if not Data.catalog.stories.has(id) or not Data.catalog.stories[id].choices.any(func(c):return c.id==p.legacy.choices[id]):p.legacy.choices.erase(id)
	for id in p.legacy.discovered.keys():
		if not Data.catalog.secretBosses.has(id) or p.legacy.discovered[id]!=true:p.legacy.discovered.erase(id)
	for period in ["daily","weekly"]:
		var key=p.legado[period].key
		if not key is String or not valid_date(key):
			p.legado[period]={"key":"","progress":0,"claimed":false}
	return p

func safe_num(value: Variant, cap: int = 100000000) -> int:
	return clampi(int(value),0,cap) if (value is int or value is float) and is_finite(float(value)) else 0

func unique(values: Array) -> Array:
	var out=[]
	for value in values:
		if not value in out: out.append(value)
	return out

func valid_date(value: String) -> bool:
	if value.length()!=10 or value[4]!="-" or value[7]!="-":
		return false
	if not value.substr(0,4).is_valid_int() or not value.substr(5,2).is_valid_int() or not value.substr(8,2).is_valid_int():
		return false
	return int(value.substr(0,4)) in range(1970,2200) and int(value.substr(5,2)) in range(1,13) and int(value.substr(8,2)) in range(1,32)

func decode(text: String) -> Variant:
	var json=JSON.new()
	return json.data if json.parse(text)==OK else null

# Read with a size bound, retaining unknown fields via normalize().
func read_profile(path: String) -> Dictionary:
	var file = FileAccess.open(path,FileAccess.READ)
	if file == null or file.get_length() > MAX_PROFILE_BYTES:
		return {}
	return normalize(decode(file.get_as_text()))

func load_disk(primary: String=PATH,backup: String=BACKUP):
	save_error=""
	recovery_notice=""
	# A temporary file is only a last-resort recovery, not a committed save.
	for path in [primary,backup,primary+".tmp"]:
		if FileAccess.file_exists(path):
			var restored=read_profile(path)
			if not restored.is_empty():
				profile=restored
				refresh()
				if path!=primary:
					recovery_notice="Perfil recuperado da cópia de segurança. Confere teu progresso." if path==backup else "Perfil recuperado de gravação interrompida. Confere teu progresso."
				save_error=""
				return
			save_error="Perfil inválido. Os arquivos serão preservados; importa uma cópia se necessário."
	refresh()

func persist() -> bool:
	if test_mode:
		return true if test_storage.is_empty() else persist_to(test_storage.primary,test_storage.backup)
	return persist_to(PATH,BACKUP)

func fail_save(message:String,rejected_tmp:String="") -> bool:
	if not rejected_tmp.is_empty():DirAccess.remove_absolute(rejected_tmp)
	save_error=message
	return false

func persist_to(primary: String,backup: String) -> bool:
	save_error=""
	var tmp=primary+".tmp"
	var backup_tmp=backup+".tmp"
	var payload=JSON.stringify(profile,"\t")
	if payload.to_utf8_buffer().size()>MAX_PROFILE_BYTES:
		return fail_save("Perfil excede o limite de gravação. Teu progresso ainda está nesta sessão.")
	# Never replace an existing valid temporary recovery with a partially written file.
	# The new staging file is verified before it takes the conventional .tmp path.
	var staging=primary+".writing"
	var file=FileAccess.open(staging,FileAccess.WRITE)
	if file==null:
		return fail_save("Não foi possível abrir o perfil para escrita.")
	file.store_string(payload)
	file.flush()
	var error=file.get_error()
	file.close()
	if error!=OK or FileAccess.get_file_as_string(staging)!=payload or read_profile(staging).is_empty():
		return fail_save("A gravação temporária não passou pela verificação.")
	if DirAccess.rename_absolute(staging,tmp)!=OK:
		return fail_save("Não foi possível preparar a gravação do perfil.")
	if FileAccess.file_exists(primary):
		if not read_profile(primary).is_empty():
			# Copy/validate before replacing the backup. The current primary
			# remains intact even if copying or rotating the backup fails.
			if DirAccess.dir_exists_absolute(backup_tmp) or DirAccess.copy_absolute(primary,backup_tmp)!=OK or read_profile(backup_tmp).is_empty():
				return fail_save("Não foi possível verificar a cópia de segurança.",tmp)
			if DirAccess.rename_absolute(backup_tmp,backup)!=OK:
				return fail_save("Não foi possível atualizar a cópia de segurança.",tmp)
		else:
			# Preserve the first invalid original for manual recovery. Never
			# rotate a corrupt primary into the known-good backup.
			var invalid=primary+".invalid"
			if not FileAccess.file_exists(invalid) and DirAccess.copy_absolute(primary,invalid)!=OK:
				return fail_save("Não foi possível preservar o perfil inválido.",tmp)
	# Rename over the existing file (Godot handles file replacement on Windows).
	# On reported failure reject the uncommitted candidate; on interruption
	# the verified .tmp can serve as a last-resort recovery.
	if DirAccess.rename_absolute(tmp,primary)!=OK:
		return fail_save("Falha ao substituir o perfil. A cópia anterior foi preservada.",tmp)
	recovery_notice=""
	return true

func import_web(path: String) -> bool:
	var file = FileAccess.open(path,FileAccess.READ)
	if file == null or file.get_length() > 1048576:
		return false
	var restored = normalize(decode(file.get_as_text()))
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
	p.endgame.unlocked=maxi(int(p.endgame.unlocked),int(p.wins>0))
	if int(p.contracts.get("crypt",{}).get("wins",0))>0 or int(p.depths.get("clears",{}).get("crypt",0))>0:
		if "naira" not in p.legado.heroes:
			p.legado.heroes.append("naira")
	for id in Data.catalog.nightBosses:
		if safe_num(p.night.bosses[id])>0 and "varek" not in p.legado.heroes:
			p.legado.heroes.append("varek")
	if not unlocked(p.character):
		p.character = "edrik"
	var contract_wins = 0
	for c in p.contracts.values():
		if c is Dictionary and safe_num(c.get("wins",0))>0:
			contract_wins += 1
	var roots = 0
	for id in Data.catalog.weaponPaths:
		if "root" in p.legado.weapons[id].nodes:
			roots += 1
	var buildings = 0
	for id in Data.catalog.buildings:
		buildings += safe_num(p.settlement.buildings[id])
	var lunar = 0
	for id in Data.catalog.nightBosses:
		lunar += int(safe_num(p.night.bosses[id])>0)
	var checks = {"first":p.wins>=1,"hunter":p.kills>=1000,"cartographer":p.exploration.discovered>=75,"realms":contract_wins>=7,"luna":lunar>=2,"stronghold":buildings>=15,"deep":p.legado.descents.crypt+p.legado.descents.forge>0,"weapons":roots>=7,"finale":p.legado.finale>0,"prestige":p.settlement.rank>0,"timebound":p.legado.claims>=5,"technique":p.legado.reflexes>=30}
	for id in checks:
		if checks[id] and id not in p.legado.titles:
			p.legado.titles.append(id)
	var periods = period_keys()
	for period in periods:
		if not valid_date(str(p.legado[period].key)) or str(p.legado[period].key)<periods[period]:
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

# Native permanent systems recovered from the original catalogue.
func talent_ready(hero_id: String,id: String) -> bool:
	var m=profile.mastery[hero_id]
	for branch in Data.catalog.talents[hero_id]:
		for i in range(branch.size()):
			if branch[i].id==id:
				return not id in m.nodes and m.points>=(2 if i==2 else 1) and (i==0 or branch[i-1].id in m.nodes)
	return false

func learn_talent(hero_id: String,id: String) -> bool:
	if not talent_ready(hero_id,id): return false
	var m=profile.mastery[hero_id]
	for branch in Data.catalog.talents[hero_id]:
		for i in range(branch.size()):
			if branch[i].id==id:
				m.nodes.append(id)
				m.points-=2 if i==2 else 1
				persist()
				return true
	return false

func respec(hero_id: String):
	var m=profile.mastery[hero_id]
	m.points=m.earned
	m.nodes=[]
	persist()

func spec(hero_id: String,id: Variant) -> bool:
	if id!=null and (profile.mastery[hero_id].earned<3 or not Data.catalog.specializations[hero_id].any(func(d):return d.id==id)):return false
	profile.specialization[hero_id]=id
	persist()
	return true

func forge_cost(item: Dictionary) -> Dictionary:
	var n=int(item.get("forge",0))+1
	var rank=["common","uncommon","rare","epic","legendary"].find(item.rarity)
	return {"marks":3+n*2+rank*2,"mat":"salt" if item.template=="runeaxe" else "tooth" if item.template=="fang" else "resin","count":n}

func can_forge(item: Dictionary) -> bool:
	var c=forge_cost(item)
	return Data.catalog.gear[item.template].slot=="weapon" and int(item.get("forge",0))<5 and profile.marks>=c.marks and profile.bag[c.mat]>=c.count

func forge(item: Dictionary) -> bool:
	if not can_forge(item):return false
	var c=forge_cost(item)
	profile.marks-=c.marks
	profile.bag[c.mat]-=c.count
	item.forge=int(item.get("forge",0))+1
	persist()
	return true

func enchant_level(item:Dictionary,id:String) -> int:
	var e=item.get("enchant")
	return int(e.level) if e is Dictionary and e.id==id else 0

func enchant_cost(item:Dictionary,id:String) -> Dictionary:
	var n=enchant_level(item,id)+1
	return {"marks":6+n*4+["common","uncommon","rare","epic","legendary"].find(item.rarity)*2,"count":n+1}

func can_enchant(item: Dictionary,id: String) -> bool:
	var d=Data.catalog.enchants[id]
	var c=enchant_cost(item,id)
	return Data.catalog.gear[item.template].slot==d.slot and enchant_level(item,id)<3 and profile.marks>=c.marks and profile.bag[d.mat]>=c.count

func enchant(item: Dictionary,id: String) -> bool:
	if not can_enchant(item,id):return false
	var c=enchant_cost(item,id)
	var n=enchant_level(item,id)+1
	profile.marks-=c.marks
	profile.bag[Data.catalog.enchants[id].mat]-=c.count
	item.enchant={"id":id,"level":n}
	persist()
	return true

func building_cost(id: String) -> Dictionary:
	var d=Data.catalog.buildings[id]
	var n=int(profile.settlement.buildings[id])+1
	return {"marks":int(d.base)+n*5+(n-1)*4,"mat":d.mat,"count":n+1}

func can_build(id: String) -> bool:
	var c=building_cost(id)
	return profile.settlement.buildings[id]<3 and profile.marks>=c.marks and profile.bag[c.mat]>=c.count

func build(id: String) -> bool:
	if not can_build(id):return false
	var d=building_cost(id)
	profile.marks-=d.marks
	profile.bag[d.mat]-=d.count
	profile.settlement.buildings[id]+=1
	refresh()
	persist()
	return true

func faction_rank(id: String) -> int:
	var n=profile.settlement.rep[id]
	return int(n>=10)+int(n>=30)+int(n>=60)

func chronicle() -> Array:
	var s=profile.settlement
	var n=0
	for id in Data.catalog.buildings:n+=s.buildings[id]
	return [n>=2 and s.faction!=null,s.faction!=null and s.rep[s.faction]>=12 and s.cycle.regions.size()>=2,s.cycle.event and s.cycle.boss and s.cycle.dungeon]

func seal_ending(id: String) -> bool:
	if not Data.catalog.endings.has(id) or profile.settlement.ending!=null or false in chronicle():return false
	profile.settlement.ending=id
	profile.marks+=20
	if not persist():
		profile.settlement.ending=null
		profile.marks-=20
		return false
	return true

func prestige() -> bool:
	var s=profile.settlement
	if s.ending==null or not s.cycle.endgame or s.rank>=10:return false
	var previous=profile.duplicate(true)
	s.history.append(s.ending)
	s.ending=null
	s.rank+=1
	s.cycle={"regions":[],"event":false,"boss":false,"dungeon":false,"endgame":false}
	refresh()
	if not persist():
		profile=previous
		return false
	return true

func post_cost(id: String) -> Dictionary:
	var n=int(profile.war.regions[id].post)+1
	return {"marks":12+n*8,"count":n+2,"mat":Data.catalog.warTerritories[id].mat}

func can_post(id: String) -> bool:
	var q=profile.war.regions[id]
	var c=post_cost(id)
	return q.claimed and q.post<2 and profile.marks>=c.marks and profile.bag[c.mat]>=c.count

func build_post(id: String) -> bool:
	if not can_post(id):return false
	var c=post_cost(id)
	profile.marks-=c.marks
	profile.bag[c.mat]-=c.count
	profile.war.regions[id].post+=1
	persist()
	return true

func trade_info(id: String) -> Dictionary:
	var w=profile.war
	var t=profile.trade
	var owned=0
	var corrupt=false
	for region in Data.catalog.warTerritories:
		if Data.catalog.warTerritories[region].mat==id:
			var q=w.regions[region]
			owned=int(q.post)+1 if q.claimed else 0
			corrupt=q.corruption>=60
			break
	var base=int(Data.catalog.tradeGoods[id])
	var stock=3+owned+mini(2,int(t.deliveries/3))
	var reset=t.marketTurn!=w.turn
	return {"buy":maxi(2,base+(2 if w.enabled and w.supplyBroken else 0)+(2 if w.enabled and corrupt else 0)-owned),"sell":maxi(1,int(base*0.45)),"left":maxi(0,stock-(0 if reset else safe_num(t.bought.get(id,0),12))),"demand":maxi(0,4-(0 if reset else safe_num(t.sold.get(id,0),12)))}

func exchange(id: String,buy: bool) -> bool:
	var q=trade_info(id)
	if buy and (q.left<=0 or profile.marks<q.buy):return false
	if not buy and (q.demand<=0 or profile.bag[id]<1):return false
	var t=profile.trade
	if t.marketTurn!=profile.war.turn:
		t.marketTurn=profile.war.turn
		t.bought={}
		t.sold={}
	if buy:
		t.bought[id]=safe_num(t.bought.get(id,0))+1
		profile.marks-=q.buy
		profile.bag[id]+=1
	else:
		t.sold[id]=safe_num(t.sold.get(id,0))+1
		profile.marks+=q.sell
		profile.bag[id]-=1
	persist()
	return true

func war_advance(region: String,won: bool,mission: String):
	var w=profile.war
	if not w.enabled:return
	w.turn+=1
	var ids=Data.catalog.warTerritories.keys()
	var id=ids[(int(w.turn)-1)%ids.size()]
	if mission in ["siege","escort"] and id==region:id=ids[int(w.turn)%ids.size()]
	var q=w.regions[id]
	q.contest=mini(100,int(q.contest)+20-(int(q.post)*6 if q.claimed else 0))
	q.corruption=mini(100,int(q.corruption)+8)
	var actor=q.rival
	var outcome="press"
	if q.contest>=(80 if q.claimed else 60):
		outcome="lost" if q.claimed else "shift"
		q.owner=actor
		q.claimed=false
		q.contest=0
		var rivals=Data.catalog.factions.keys().filter(func(f):return f!=q.owner)
		q.rival=rivals[int(w.turn)%rivals.size()]
	w.last={"type":outcome,"region":id,"actor":actor}
	if won and mission=="contract" and w.regions.has(region):
		w.regions[region].corruption=maxi(0,int(w.regions[region].corruption)-10)
		w.regions[region].contest=maxi(0,int(w.regions[region].contest)-8)
	if not (mission=="defense" and won):w.threat=mini(100,int(w.threat)+14+(3 if q.corruption>=60 else 0))
	if w.threat>=90:w.supplyBroken=true

func escort_plan(id: String) -> Dictionary:
	if not Data.catalog.tradeRoutes.has(id):return {}
	var w=profile.war
	var q=w.regions[id]
	var route=profile.trade.routes[id]
	if (id!="forest" and not q.claimed) or w.turn<route.next:return {}
	return {"risk":clampi(int((q.corruption+q.contest*0.5)/30),0,3),"post":int(q.post) if q.claimed else 0,"first":route.delivered==0,"owner":w.regions[id].owner}

func depth_modifiers(region:String,sequence:int) -> Array:
	var pool=Data.catalog.depthMods.keys()
	var random=RandomNumberGenerator.new()
	random.seed=(sequence+17)*19231+(931 if region=="forge" else 113)
	var first=pool.pop_at(random.randi_range(0,pool.size()-1))
	return [first,pool[random.randi_range(0,pool.size()-1)]]

func oath_offer(id:String) -> Dictionary:
	if not Data.catalog.oathOrders.has(id):return {}
	var d=Data.catalog.oathOrders[id].duplicate(true)
	var seq=safe_num(profile.oaths.done[id],1000000)
	var tier=mini(3,1+int(seq/3))
	var regions=["forest","ruins","mire","frost","ash"]
	d.merge({"id":id,"seq":seq,"tier":tier,"region":regions[(seq+int(d.offset))%5],"marks":d.marks+3*(tier-1),"count":2+tier,"rarity":"epic" if tier==3 else "rare"},true)
	var goals={}
	for task in d.tasks:
		goals[task[0]]=int(task[1])+(7*(tier-1) if task[0]=="kills" else 0 if task[0]=="elite" else tier-1)
	d.tasks=goals
	return d

func choose_story(id:String,choice:String) -> bool:
	if not Data.catalog.stories.has(id) or profile.legacy.choices.has(id):return false
	if not Data.catalog.stories[id].choices.any(func(c):return c.id==choice):return false
	profile.legacy.choices[id]=choice
	if not persist():
		profile.legacy.choices.erase(id)
		return false
	return true
