using System.Text.Json;
using Ermo.Production;
using Microsoft.CodeAnalysis;
using Microsoft.CodeAnalysis.CSharp;
var data=JsonSerializer.Deserialize<Content>(File.ReadAllText(args[0]),new JsonSerializerOptions{IncludeFields=true});
int checks=0;
void Check(bool yes,string label){if(!yes)throw new Exception("FAIL "+label);checks++;Console.WriteLine("PASS "+label);}
Check(data.heroId=="edrik"&&data.regionId=="forest"&&data.duration==210,"canonical identity and contract");
Check(data.heroes.Length==6&&data.regions.Length==7&&data.bestiary.Length==39,"full catalog index");
Check(data.frames.Length==118&&data.props.Length==13&&data.enemies.Length==7&&data.talents.Length==6&&data.upgrades.Length==11,"slice content coverage");
Check(data.frames.All(f=>f.cx>=0&&f.cx<=1&&f.cy>=0&&f.cy<=1&&f.cw>0&&f.cw<=1),"valid contact pivots");
var r=new Run(data,4);float before=r.Pos.X;r.Step(new Point(1,0),false);
Check(r.Pos.X>before&&r.Damage==32,"movement and canonical attack stat");
r.Step(new Point(1,0),true);float h=r.Hp;r.Hit(300);
Check(r.DashLeft>0&&r.DashClock>2&&r.Hp==h&&r.Bravery==1,"dash and perfect dodge");
r.Hit(20);Check(r.Reflexes==1,"perfect dodge counted once");
r.Step(new Point(1,0),true);Check(r.DashClock<2.8f,"dash cannot reset on cooldown");
var talent=new Run(data,4,new HashSet<string>{"edge","heart"});
Check(talent.Damage==37&&talent.MaxHp==118&&talent.Hp==118&&Math.Abs(talent.Finish-.2f)<.001,"talent stats applied");
var upgrade=new Run(data,8);upgrade.AddXP(30);
Check(upgrade.State==RunState.Upgrade&&upgrade.Choices.Count==3&&upgrade.Choices.Select(x=>x.id).Distinct().Count()==3,"three distinct upgrades");
int tick=upgrade.Tick;upgrade.Step(new Point(1,0),true);Check(upgrade.Tick==tick,"choice freezes simulation");
Check(!upgrade.Choose("invalid"),"reject invalid choice");string choice=upgrade.Choices[0].id;
Check(upgrade.Choose(choice)&&upgrade.Rank(choice)==1&&!upgrade.Choose(choice),"apply once");
var combat=new Run(data,12);combat.Hp=100;combat.Defense=.75f;combat.Regen=30;
var foe=combat.Spawn("brute",new Point(65,0));foe.Hp=100000;foe.MaxHp=100000;foe.Def=new EnemyDef{id="brute",name="test",hp=100000,radius=17,speed=0,damage=0,xp=0,steel=1,salt=1,attack="slam"};
var poses=new HashSet<int>();bool marked=false,wind=false,echo=false;
for(int i=0;i<2500;i++){if(combat.State==RunState.Upgrade)combat.Choose(combat.Choices[0].id);combat.Step(new Point(0,0),false);if(combat.Animation>0)poses.Add(combat.ActionPose);marked|=foe.Mark>0;wind|=foe.Wind>0;echo|=combat.Effects.Any(x=>x.Kind=="oath");}
Check(poses.Contains(0)&&poses.Contains(1)&&poses.Contains(2)&&poses.Contains(3)&&poses.Contains(4)&&poses.Contains(5),"all six Edrik action poses exercised");
Check(marked&&echo&&foe.Hp<100000,"marks, oath and damage");
var telegraph=new Run(data,17);var shade=telegraph.Spawn("shade",new Point(215,0));bool sawWind=false,sawShot=false;
for(int i=0;i<200;i++){telegraph.Step(new Point(0,0),false);sawWind|=shade.Wind>0;sawShot|=telegraph.Shots.Count>0;}
Check(sawWind&&sawShot,"ranged enemy telegraphs before firing");
var cap=new Run(data,1);for(int i=0;i<Run.Cap+10;i++)cap.Spawn("husk",new Point(1000,1000));Check(cap.Enemies.Count==Run.Cap,"enemy cap");
var loss=new Run(data,1);loss.Hit(1000);Check(loss.State==RunState.Lost,"defeat");tick=loss.Tick;loss.Step(new Point(0,0),false);Check(loss.Tick==tick,"terminal simulation frozen");
var win=new Run(data,1);var boss=win.Spawn("boss",new Point(35,0));boss.Hp=1;win.Step(new Point(0,0),false);
Check(boss.Hp==1&&win.Animation>0&&win.State==RunState.Running,"windup occurs before damage");
for(int i=0;i<40&&win.State==RunState.Running;i++)win.Step(new Point(0,0),false);
Check(win.State==RunState.Won,"boss defeat -> victory");
var map=new ForestMap(1313);var map2=new ForestMap(1313);
Check(map.Props.Count>=50&&map.Props.Count<=112&&map.Props.Select(p=>(p.Id,p.Pos.X,p.Pos.Y)).SequenceEqual(map2.Props.Select(p=>(p.Id,p.Pos.X,p.Pos.Y))),"seeded forest prop layout");
Check(map.Free(ForestMap.SpawnPoint,18)&&ForestMap.Trail(ForestMap.SpawnPoint),"clear starting point on trail");
var obstacle=map.Props.First(p=>p.Radius>0);
Check(!map.Free(obstacle.Pos,18),"obstacle contact is solid");
Point from=map.Resolve(obstacle.Pos+new Point(-100,0),18),destination=map.Move(from,obstacle.Pos-from,18);
Check(map.Free(destination,18)&&(destination-obstacle.Pos).Len>=obstacle.Radius+18-.05,"dash substeps stop at scenery");
Check(!map.Clear(obstacle.Pos+new Point(-100,0),obstacle.Pos+new Point(100,0)),"obstacle occludes line of sight");
for(int i=0;i<24;i++){var spawn=map.SpawnNear(new Point(1490,930),i*.72f,550,23);Check(map.Free(spawn,23),"valid edge spawn "+i);}
Check(Shape.Disc(new Point(30,0),new Point(0,0),40)&&!Shape.Disc(new Point(41,0),new Point(0,0),40),"disc boundaries");
Check(Shape.Sector(new Point(40,0),new Point(0,0),new Point(1,0),60,.6f)&&!Shape.Sector(new Point(-40,0),new Point(0,0),new Point(1,0),60,.6f),"sector direction");
Check(Shape.Capsule(new Point(60,10),new Point(0,0),new Point(100,0),12)&&!Shape.Capsule(new Point(60,20),new Point(0,0),new Point(100,0),12),"line corridor width");
Check(Shape.Annulus(new Point(70,0),new Point(0,0),60,22)&&!Shape.Annulus(new Point(0,0),new Point(0,0),60,22),"annulus hollow center");
var cancel=new Run(data,15);var target=cancel.Spawn("brute",new Point(70,0));float targetHp=target.Hp;
cancel.Step(new Point(0,0),false);Check(cancel.Animation>0&&target.Hp==targetHp,"attack anticipation");
cancel.Step(new Point(-1,0),true);for(int i=0;i<8;i++)cancel.Step(new Point(0,1),false);
Check(target.Hp==targetHp&&cancel.Animation==0&&cancel.DashLeft>0&&cancel.Pos.X<0&&Math.Abs(cancel.Pos.Y)<.05f,"dash cancels windup and locks direction");
Check(cancel.Trails.Count>0&&cancel.Trails.Count<=6,"dash trail bounded");
var props=new HashSet<string>(data.props.Select(p=>p.id));Check(map.Props.All(p=>props.Contains(p.Id)),"all scenery uses canonical frames");
string Sim(int seed){var x=new Run(data,seed,enableExploration:false){Defense=.75f,Regen=100};for(int i=0;i<60*230;i++){if(x.State==RunState.Upgrade)x.Choose(x.Choices[0].id);if(x.State!=RunState.Running)break;x.Step(new Point((float)Math.Cos(i*.008),(float)Math.Sin(i*.008)),i%240==0);}return $"{x.Tick}:{x.State}:{x.Kills}:{x.Enemies.Count}:{x.Hp:R}:{x.Pos.X:R}:{x.Pos.Y:R}";}
var a=Sim(1313);Check(a==Sim(1313),"deterministic 230-second scenario");Console.WriteLine(a);
Check(a=="13800:Running:236:158:120:727.0126:154.02357","same 230-second simulation trace as 2.1-unity.2 (both CI systems)");
var timeline=new Run(data,2,enableExploration:false){Defense=.75f,Regen=100};for(int i=0;i<60*211;i++){if(timeline.State==RunState.Upgrade)timeline.Choose(timeline.Choices[0].id);if(timeline.State!=RunState.Running)break;timeline.Step(new Point((float)Math.Cos(i*.01),(float)Math.Sin(i*.01)),i%180==0);}
Check(timeline.Time>=210||timeline.State==RunState.Won,"reach contract boss time");
Check(timeline.Enemies.Any(x=>x.Boss)||timeline.State==RunState.Won,"boss spawned at canonical time");
Check(data.story.id=="pilgrim"&&data.story.choices.Select(c=>c.id).SequenceEqual(new[]{"mercy","bargain"})&&data.secret.id=="eclipse"&&data.secret.reward=="dusk","canonical story and secret IDs");
var storyRun=new Run(data,21);Check(storyRun.Sites.Count==1&&storyRun.Sites[0].Pos.X==-125,"story landmark at canonical point");
storyRun.Pos=storyRun.Sites[0].Pos;storyRun.Step(new Point(0,0),false);
Check(storyRun.State==RunState.Story,"approach pauses for narrative choice");int storyTick=storyRun.Tick;
storyRun.Step(new Point(1,0),false);Check(storyRun.Tick==storyTick,"story freezes time");
Check(!storyRun.ConfirmStory("invalid")&&storyRun.StoryChoiceId=="","invalid choice leaves encounter intact");
Check(storyRun.DismissSite()&&storyRun.State==RunState.Running,"cancel story");
storyRun.Step(new Point(0,0),false);Check(storyRun.State==RunState.Running,"cancel does not immediately reopen");
storyRun.Pos=new Point(0,0);storyRun.Step(new Point(0,0),false);storyRun.Pos=new Point(-125,0);storyRun.Step(new Point(0,0),false);
Check(storyRun.State==RunState.Story&&storyRun.ConfirmStory("mercy"),"revisit and choose story");
Check(storyRun.MaxHp==100&&storyRun.StoryChoiceId=="mercy"&&storyRun.Sites.Count==4&&!storyRun.ConfirmStory("bargain"),"benefit next run and unique decision");
var mercy=new Run(data,21,storyChoice:"mercy");var bargain=new Run(data,21,storyChoice:"bargain");
Check(mercy.Hp==108&&mercy.MaxHp==108&&mercy.Damage==32&&bargain.Damage==35&&bargain.MaxHp==100,"canonical future stat consequences");
Check(mercy.Sites.Count==3&&mercy.Sites.All(x=>x.Kind!="story"),"persisted choice unlocks sites on future runs");
var altar=storyRun.Sites.Single(x=>x.Kind=="secret");storyRun.Pos=altar.Pos;storyRun.Step(new Point(0,0),false);
Check(storyRun.State==RunState.Running&&storyRun.OpenedChests==0&&!storyRun.ConfirmSecret(),"secret locked before two chests");
foreach(var chest in storyRun.Sites.Where(x=>x.Kind=="chest")){storyRun.Pos=chest.Pos;storyRun.Step(new Point(0,0),false);storyRun.Step(new Point(0,0),false);}
Check(storyRun.OpenedChests==2&&storyRun.Sites.Count(x=>x.Kind=="chest"&&x.Used)==2,"two deterministic chests opened once");
storyRun.Pos=altar.Pos;storyRun.Step(new Point(0,0),false);
Check(storyRun.State==RunState.Secret&&storyRun.ConfirmSecret()&&storyRun.SecretActive,"unlock and summon secret after both keys");
var deer=storyRun.Enemies.Single(x=>x.Secret&&!x.Dead);Check(deer.Def.id=="eclipse"&&deer.Boss&&!storyRun.ConfirmSecret(),"one secret and correct boss role");
storyRun.Tick=(int)(data.duration*60)-1;storyRun.Defense=.75f;storyRun.Regen=100;
storyRun.Step(new Point(0,0),false);
Check(storyRun.Time>=data.duration&&!storyRun.Enemies.Any(e=>e.Def.id==data.bossId),"contract boss waits during secret");
deer.Pos=storyRun.Pos+new Point(35,0);deer.Hp=1;deer.Recover=10;
for(int i=0;i<150&&storyRun.SecretActive;i++){
    if(storyRun.State==RunState.Upgrade)storyRun.Choose(storyRun.Choices[0].id);
    storyRun.Step(new Point(0,0),false);
}
Check(storyRun.SecretWins==1&&!storyRun.SecretActive&&storyRun.State!=RunState.Won,"hidden guardian never ends main contract");
for(int i=0;i<60&&!storyRun.Enemies.Any(e=>e.Def.id==data.bossId);i++){if(storyRun.State==RunState.Upgrade)storyRun.Choose(storyRun.Choices[0].id);storyRun.Step(new Point(0,0),false);}
Check(storyRun.Enemies.Any(e=>e.Def.id==data.bossId),"main boss resumes after hidden guardian");
var opts=new JsonSerializerOptions{IncludeFields=true};
string dir=Path.Combine(Path.GetTempPath(),"ermo-unity-qa-"+Guid.NewGuid().ToString("N"));Directory.CreateDirectory(dir);
try{
    string path=Path.Combine(dir,"profile-v1.ermo-profile");
    ProfileStore Store(string p)=>new ProfileStore(p,data,v=>JsonSerializer.Serialize(v,opts),json=>JsonSerializer.Deserialize<ProfileData>(json,opts));
    var profile=Store(path);Check(profile.State.Valid(data)&&!File.Exists(path)&&profile.CanWrite,"fresh profile isolated");
    Check(!profile.Learn(1)&&profile.Learn(0)&&profile.State.FreePoints(data)==0,"talent prerequisites and points transaction");
    Check(!profile.Story("invalid")&&profile.Story("mercy")&&!profile.Story("bargain"),"exactly one durable story choice");
    var loaded=Store(path);Check(loaded.State.pilgrimChoice=="mercy"&&loaded.State.nodes.SequenceEqual(profile.State.nodes),"roundtrip persistent profile");
    Check(profile.Discover()&&profile.State.eclipseDiscovered,"discovery persists");
    Check(!loaded.Respec()&&loaded.Notice.Contains("outra instância"),"stale profile rejects overwrite");
    Check(profile.Settle("run-1",true,false,44,220,2,1,true,"mercy"),"victory settlement");
    int rev=profile.State.revision;int points=profile.State.FreePoints(data),marks=profile.State.marks;
    Check(profile.State.runs==1&&profile.State.wins==1&&profile.State.secretWins==1&&profile.State.duskRecorded&&marks==32&&points==2,"canonical marks, talent and reward record");
    Check(profile.Settle("run-1",true,false,44,220,2,1,true,"mercy")&&profile.State.revision==rev&&profile.State.marks==marks,"retry does not duplicate rewards");
    Check(profile.Settle("run-2",false,true,90,90,2,1,true,"mercy")&&profile.State.runs==1&&profile.State.marks==marks&&profile.State.lastOutcome=="abandoned","abandon records report without awarding progression");
    Check(profile.Settle("run-3",false,false,36,65,1,0,false,"mercy")&&profile.State.runs==2&&profile.State.earned==4&&profile.State.marks==36,"defeat reward and durable exploration report");
    var broken=new ProfileStore(Path.Combine(dir,"failed.ermo-profile"),data,v=>throw new IOException("test"),json=>JsonSerializer.Deserialize<ProfileData>(json,opts));
    Check(!broken.Story("mercy")&&broken.State.pilgrimChoice==""&&broken.State.revision==0&&!File.Exists(Path.Combine(dir,"failed.ermo-profile")),"failed write rolls back narrative");
    string corrupt="invalid primary fixture";File.WriteAllText(path,corrupt);
    var recovered=Store(path);Check(recovered.CanWrite&&recovered.State.pilgrimChoice=="mercy"&&recovered.Notice.Contains("recuperado"),"valid backup recovery");
    Check(recovered.Respec()&&Directory.GetFiles(dir,"profile-v1.ermo-profile.corrupt.*").Any(f=>File.ReadAllText(f)==corrupt),"recover then preserve corrupted original");
    Check(Store(path).State.Valid(data),"valid after recovery");
    File.WriteAllText(path,"bad primary");File.WriteAllText(path+".bak","bad backup");var locked=Store(path);
    Check(!locked.CanWrite&&!locked.Story("mercy")&&File.ReadAllText(path)=="bad primary","unrecoverable profile stays untouched");
}finally{Directory.Delete(dir,true);}
Check(data.version=="2.1-unity.3"&&data.terrainFrame==101&&data.trailFrame==101,"versioned art and continuous ground");
Check(data.frames.Take(45).Select(f=>(f.cx,f.cy)).Distinct().Count()==1&&data.frames.Take(45).All(f=>f.sheet=="edrik-v3"),"hero root fixed across all 45 poses");
Check(data.enemies.Select((e,i)=>e.frame==45+i*8&&data.frames.Skip(e.frame).Take(8).Select(f=>(f.cx,f.cy)).Distinct().Count()==1).All(x=>x),"seven creature roots fixed across poses");
Check(data.props.Count(p=>p.variantFrame>=0)==3&&data.props.Where(p=>p.variantFrame>=0).All(p=>data.frames[p.frame].cy==data.frames[p.variantFrame].cy),"scenery variant anchors stable");
foreach(var facing in new[]{new Point(0,1),new Point(0,-1),new Point(1,0),new Point(-1,0)}){
    int b=VisualArt.Face(facing)*15;
    Check(new[]{0f,9f,18f,27f}.Select(d=>VisualArt.HeroFrame(facing,false,true,d,0,-1,false,0)).SequenceEqual(new[]{b+2,b+3,b+4,b+5}),"four stride frames "+b);
    Check(VisualArt.HeroFrame(facing,false,false,0,0,-1,false,0)==b&&VisualArt.HeroFrame(facing,false,false,0,30,-1,false,0)==b+1,"idle variation "+b);
    for(int action=0;action<6;action++){
        Check(VisualArt.HeroFrame(facing,false,true,50,23,action,true,0)==b+6&&VisualArt.HeroFrame(facing,false,true,50,24,action,false,.1f)==b+9+action&&VisualArt.HeroFrame(facing,false,false,50,30,action,false,0)==b+7,"action phase "+b+":"+action);
    }
    Check(VisualArt.HeroFrame(facing,true,true,100,20,4,true,.1f)==b+8,"dash overrides action "+b);
}
foreach(var def in data.enemies){
    var e=new Enemy{Def=def,Pos=new Point(0,0),Previous=new Point(0,0)};
    Check(VisualArt.EnemyFrame(e)==def.frame,"idle "+def.id);
    e.Previous=new Point(-1,0);Check(new[]{0f,9f,18f,27f}.Select(d=>{e.StepDistance=d;return VisualArt.EnemyFrame(e);}).SequenceEqual(Enumerable.Range(def.frame+1,4)),"enemy gait "+def.id);
    e.Wind=.2f;Check(VisualArt.EnemyFrame(e)==def.frame+5,"enemy wind "+def.id);
    e.Wind=0;e.StrikeLeft=.2f;Check(VisualArt.EnemyFrame(e)==def.frame+6,"enemy impact "+def.id);
    e.StrikeLeft=.06f;Check(VisualArt.EnemyFrame(e)==def.frame+7,"enemy recovery "+def.id);
}
var anim=new Run(data,133);var dummy=anim.Spawn("husk",new Point(40,0));dummy.Hp=100000;dummy.MaxHp=100000;dummy.Recover=100;
anim.Step(new Point(0,0),false);Check(anim.Anticipating&&anim.ImpactVisualLeft==0&&dummy.Hp==100000,"visual wind begins before damage");
for(int i=0;i<25&&anim.Anticipating;i++)anim.Step(new Point(0,0),false);
Check(!anim.Anticipating&&anim.ImpactVisualLeft>0&&dummy.Hp<100000,"impact marker aligned with actual damage");
anim.Step(new Point(1,0),true);Check(anim.ImpactVisualLeft==0&&!anim.Anticipating&&anim.Animation==0,"dash cancels attack visual");
Check(VisualArt.ShadowWidth(18,true)==35&&VisualArt.ShadowWidth(15)<VisualArt.ShadowWidth(42),"stable shadow width scales with body");
Check(VisualArt.Light(new Point(300,200),false)==1&&Enumerable.Range(-10,21).All(i=>VisualArt.Light(new Point(i*280,i*90),true)>=.90f),"light grade never darkens actor below safe floor");
Check(VisualArt.Warm(new Point(0,0),new Point(0,0),100)==1&&VisualArt.Warm(new Point(200,0),new Point(0,0),100)==0,"local glow falloff");
Check(VisualArt.Visible(new Point(500,0),new Point(0,0),480,360,40)&&!VisualArt.Visible(new Point(550,0),new Point(0,0),480,360,40),"prop culling margin");
Check(VisualArt.Fog(5,600,new Point(40,-20)).X>=-680&&VisualArt.Fog(5,600,new Point(40,-20)).X<=760,"bounded purely visual fog");
foreach(int radius in new[]{60,82,125,190})Check(Math.Abs(VisualArt.AnnulusInner(radius)*(radius+22)-(radius-22))<.0001f,"annulus matches domain thickness "+radius);
foreach(int seed in Enumerable.Range(1,100)){
    var fm=new ForestMap(seed); Check(fm.Free(new Point(0,0),18)&&fm.Free(new Point(-125,0),18)&&fm.Free(new Point(280,280),18)&&fm.Free(new Point(420,-260),18)&&fm.Free(new Point(650,350),18),"seed landmarks accessible "+seed);
}
Console.WriteLine($"DOMAIN PASSED: {checks} checks");

var unityRoot=Path.GetFullPath(Path.Combine(Path.GetDirectoryName(args[0]),"../../.."));
var files=Directory.GetFiles(Path.Combine(unityRoot,"Assets"),"*.cs",SearchOption.AllDirectories);
foreach(var file in files){
    var errors=CSharpSyntaxTree.ParseText(File.ReadAllText(file),new CSharpParseOptions(LanguageVersion.CSharp9)).GetDiagnostics().Where(d=>d.Severity==DiagnosticSeverity.Error).ToArray();
    if(errors.Length>0)throw new Exception(Path.GetFileName(file)+": "+string.Join(" | ",errors.Select(e=>e.ToString())));
}
Console.WriteLine("SYNTAX PASS: "+files.Length+" C# files (including Unity runtime/editor; syntax only)");
