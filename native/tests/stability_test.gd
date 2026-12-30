extends Node
# Disk fixtures are isolated from the actual player's user:// profile.
const World=preload("res://scripts/arena.gd")
const Stats=preload("res://scripts/frame_stats.gd")
var checks=0
var failures=0
var root:String
var primary:String
var backup:String
var last_result:Dictionary={}

func check(ok:bool,description:String):
	checks+=1
	if ok:print("PASS STABILITY ",description)
	else:
		failures+=1
		printerr("FAIL STABILITY ",description)

func write(path:String,content:String):
	var f=FileAccess.open(path,FileAccess.WRITE)
	if f!=null:
		f.store_string(content)
		f.close()

func _ready():call_deferred("run")

func run():
	Save.test_mode=true
	Save.reset()
	Save.refresh()
	root="user://native13-qa-"+str(Time.get_ticks_usec())
	DirAccess.make_dir_recursive_absolute(root)
	primary=root+"/profile.json"
	backup=root+"/backup.json"
	Save.test_storage={"primary":primary,"backup":backup}
	Save.profile.marks=19
	Save.profile.futureSystem={"version":2,"flag":"keep"}
	check(Save.persist() and Save.read_profile(primary).marks==19,"first verified save")
	Save.profile.marks=37
	check(Save.persist() and Save.read_profile(primary).marks==37 and Save.read_profile(backup).marks==19,"second save rotates valid backup")
	check(Save.read_profile(primary).futureSystem.flag=="keep","unknown top-level data retained")
	var saved=FileAccess.get_file_as_string(primary)
	var old_backup=FileAccess.get_file_as_string(backup)
	DirAccess.make_dir_absolute(primary+".writing")
	Save.profile.marks=40
	check(not Save.persist() and not Save.save_error.is_empty(),"blocked staging exposes save failure")
	check(FileAccess.get_file_as_string(primary)==saved and FileAccess.get_file_as_string(backup)==old_backup,"failed staging preserves primary and backup")
	DirAccess.remove_absolute(primary+".writing")
	DirAccess.make_dir_absolute(backup+".tmp")
	check(not Save.persist() and not FileAccess.file_exists(primary+".tmp"),"failed backup rejects uncommitted candidate")
	check(FileAccess.get_file_as_string(primary)==saved and FileAccess.get_file_as_string(backup)==old_backup,"failed backup preserves both existing files")
	DirAccess.remove_absolute(backup+".tmp")
	write(primary,"{invalid json")
	Save.reset()
	Save.load_disk(primary,backup)
	check(Save.profile.marks==19 and not Save.recovery_notice.is_empty() and Save.save_error.is_empty(),"recover valid backup and inform player")
	check(Save.persist() and FileAccess.get_file_as_string(primary+".invalid")=="{invalid json" and FileAccess.get_file_as_string(backup)==old_backup,"preserve corrupt primary without rotating it over backup")
	write(primary+".tmp",saved)
	Save.reset()
	Save.load_disk(primary,backup)
	check(Save.profile.marks==19 and Save.recovery_notice.is_empty(),"committed primary preferred over interrupted candidate")
	DirAccess.remove_absolute(primary)
	DirAccess.remove_absolute(backup)
	Save.reset()
	Save.load_disk(primary,backup)
	check(Save.profile.marks==37 and not Save.recovery_notice.is_empty(),"verified candidate last-resort recovery")
	check(Save.persist() and not Save.read_profile(primary).is_empty(),"recovered candidate can be committed")
	var malformed=Save.profile.duplicate(true)
	malformed.night.seal="alien"
	malformed.night.seals.alien=42
	malformed.endgame.ancestor="missing"
	malformed.loadout.oil=99
	var clean=Save.normalize(malformed)
	check(clean.night.seal==null and clean.endgame.ancestor==null and clean.loadout.oil==null,"invalid selected IDs normalized")
	malformed.night.seal="martyr"
	malformed.night.seals.martyr.unlocked=true
	malformed.loadout.oil="salt"
	clean=Save.normalize(malformed)
	check(clean.night.seal=="martyr" and clean.loadout.oil=="salt","valid selections preserved")
	Save.reset()
	Save.refresh()
	Save.persist()
	var world=World.new()
	world.auto_sim=true
	add_child(world)
	world.begin("forest","edrik",false,false,5413)
	var site=world.sites.filter(func(s):return s.type=="story")[0]
	world.p.pos=site.pos
	world.interact()
	check(world.paused and world.story_site.id=="pilgrim","actual story interaction offers permanent choice")
	var before=world.opened
	DirAccess.make_dir_absolute(primary+".writing")
	check(not world.story_choose("mercy") and world.paused and not site.used and world.opened==before and not Save.profile.legacy.choices.has("pilgrim"),"failed permanent choice rolls back and does not consume site")
	DirAccess.remove_absolute(primary+".writing")
	check(world.story_choose("mercy") and not world.paused and site.used and world.opened==before+1,"retry commits choice exactly once")
	check(Save.read_profile(primary).legacy.choices.pilgrim=="mercy" and not world.story_choose("bargain") and not Save.choose_story("pilgrim","bargain"),"choice survives disk reload and cannot be changed")
	DirAccess.make_dir_absolute(primary+".writing")
	world.completed.connect(func(result):last_result=result)
	world.finish(false)
	check(not last_result.get("saved",true) and world.run_done,"result reports actual save failure")
	var runs=Save.profile.runs
	DirAccess.remove_absolute(primary+".writing")
	check(Save.persist() and Save.read_profile(primary).runs==runs,"result retry saves without reapplying rewards")
	world.queue_free()
	var s=Save.profile.settlement
	s.buildings.forge=2
	s.faction="iron"
	s.rep.iron=12
	s.cycle={"regions":["forest","ruins"],"event":true,"boss":true,"dungeon":true,"endgame":true}
	var previous_marks=Save.profile.marks
	DirAccess.make_dir_absolute(primary+".writing")
	check(not Save.seal_ending("iron") and s.ending==null and Save.profile.marks==previous_marks,"failed ending rolls back permanent reward")
	DirAccess.remove_absolute(primary+".writing")
	check(Save.seal_ending("iron") and Save.profile.marks==previous_marks+20 and not Save.seal_ending("ash"),"ending committed and reward unique")
	DirAccess.make_dir_absolute(primary+".writing")
	check(not Save.prestige() and Save.profile.settlement.ending=="iron" and Save.profile.settlement.rank==0 and Save.profile.settlement.history.is_empty(),"failed prestige preserves the crônica")
	DirAccess.remove_absolute(primary+".writing")
	check(Save.prestige() and Save.read_profile(primary).settlement.rank==1 and Save.profile.settlement.history==["iron"],"prestige retry commits once")
	var stats=Stats.new()
	check(stats.snapshot().frames==0,"empty diagnostics safe")
	for i in range(1,181):stats.record(float(i)/1000)
	var report=stats.snapshot()
	check(report.frames==180 and is_equal_approx(report.mean,90.5) and is_equal_approx(report.p95,171.0) and is_equal_approx(report.max,180.0),"rolling sample mean/p95/max")
	stats.record(0.181)
	stats.record(-1)
	stats.record(INF)
	report=stats.snapshot()
	check(report.frames==180 and is_equal_approx(report.mean,91.5) and report.max>=181.0,"rolling eviction and invalid samples")
	stats.reset()
	check(stats.snapshot().frames==0,"diagnostics reset between runs")
	var blocked=root+"/blocked.json"
	DirAccess.make_dir_absolute(blocked)
	Save.test_storage={"primary":blocked,"backup":root+"/nonexistent-backup.json"}
	Save.reset()
	Save.refresh()
	check(not Save.choose_story("pilgrim","mercy") and not FileAccess.file_exists(blocked+".tmp") and not Save.profile.legacy.choices.has("pilgrim"),"failed first save cannot resurrect a rejected narrative choice")
	DirAccess.remove_absolute(blocked)
	Save.test_storage={}
	for f in DirAccess.get_files_at(root):DirAccess.remove_absolute(root+"/"+f)
	DirAccess.remove_absolute(root)
	print("STABILITY RESULT ",checks-failures,"/",checks," checks passed")
	get_tree().quit(0 if failures==0 else 1)
