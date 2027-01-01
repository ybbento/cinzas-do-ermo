using System.Text.Json;
using Ermo.Production;
using Microsoft.CodeAnalysis;
using Microsoft.CodeAnalysis.CSharp;
var data=JsonSerializer.Deserialize<Content>(File.ReadAllText(args[0]),new JsonSerializerOptions{IncludeFields=true});
int checks=0;
ValleyTests.Verify(data,Check);
GuardiansTests.Verify(data,Check);
void Check(bool yes,string label){if(!yes)throw new Exception("FAIL "+label);checks++;Console.WriteLine("PASS "+label);}
Check(data.heroId=="edrik"&&data.regionId=="forest"&&data.duration==210,"canonical identity and contract");
Check(data.heroes.Length==6&&data.regions.Length==7&&data.bestiary.Length==45&&data.bestiary.Select(m=>m.id).Distinct().Count()==45,"full catalog index");
Check(data.frames.Length==268&&data.props.Length==47&&data.enemies.Length==21&&data.talents.Length==6&&data.upgrades.Length==17,"slice content coverage");
Check(data.frames.All(f=>f.cx>=0&&f.cx<=1&&f.cy>=0&&f.cy<=1&&f.cw>0&&f.cw<=1),"valid contact pivots");
var r=new Run(data,4);float before=r.Pos.X;r.Step(new Point(1,0),false);
Check(r.Pos.X>before&&r.Damage==32,"movement and canonical attack stat");
r.Step(new Point(1,0),true);float h=r.Hp;r.Hit(300);
Check(r.DashLeft>0&&r.DashClock>2&&r.Hp==h&&r.Bravery==1,"dash and perfect dodge");
r.Hit(20);Check(r.Reflexes==1,"perfect dodge counted once");
r.Step(new Point(1,0),true);Check(r.DashClock<2.8f,"dash cannot reset on cooldown");
foreach(var region13 in new[]{"forest","frost","crypt","ruins","ash"}){
    foreach(int count13 in new[]{Run.Cap,Run.ReviewCap}){
        var sample13=Run.ReviewHorde(data.ForRegion(region13),count13);
        bool valid13=true;
        for(int j=0;j<Run.ReviewWarmup+Run.ReviewSamples;j++){
            sample13.StepReview();
            valid13&=sample13.State==RunState.Running && sample13.Tick==j+1 && sample13.Enemies.Count==count13 &&
                EdrikMotion.Frame(sample13)>=0 && EdrikMotion.Frame(sample13)<EdrikMotion.Count;
        }
        Check(valid13,"crowd fixture 84 ticks "+region13+" x "+count13);
    }
}
foreach(var weapon13 in data.weaponPaths){
    var scene13=Run.ReviewHorde(data,Run.Cap,weapon13.id);
    for(int j=0;j<Run.ReviewWarmup+Run.ReviewSamples;j++)scene13.StepReview();
    Check(scene13.WeaponId==weapon13.id&&scene13.Tick==84&&EdrikMotion.Frame(scene13)<180,"review weapon "+weapon13.id);
}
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
var impactPoses13=new HashSet<int>();var liveFrames13=new HashSet<int>();bool ward13=false;
int[] starts13={20,26,32,38,44,52};
for(int i=0;i<2500;i++){
    if(combat.State==RunState.Upgrade)combat.Choose(combat.Choices[0].id);
    combat.Step(new Point(0,0),false);
    if(combat.Animation>0){
        int action13=combat.ActionPose;poses.Add(action13);
        int local13=EdrikMotion.Frame(combat)%60;
        liveFrames13.Add(local13);
        if(combat.ImpactVisualLeft==EdrikMotion.ImpactTime){
            if(local13!=starts13[action13]+2||combat.Anticipating)throw new Exception("Impact frame out of sync "+action13);
            impactPoses13.Add(action13);
        }
        if(combat.Anticipating && (local13<starts13[action13]||local13>starts13[action13]+1))
            throw new Exception("Anticipation frame out of sync "+action13);
    }
    ward13|=combat.Effects.Any(x=>x.Kind=="ward"&&x.Radius==142);
    marked|=foe.Mark>0;wind|=foe.Wind>0;echo|=combat.Effects.Any(x=>x.Kind=="oath");
}
Check(impactPoses13.SetEquals(Enumerable.Range(0,6))&&ward13,"all six hits synced to domain and distinct ward at actual radius");
Check(liveFrames13.SetEquals(Enumerable.Range(20,40)),"40 action frames reached by live 60 Hz simulation");
Check(poses.Contains(0)&&poses.Contains(1)&&poses.Contains(2)&&poses.Contains(3)&&poses.Contains(4)&&poses.Contains(5),"all six Edrik action poses exercised");
Check(marked&&echo&&foe.Hp<100000,"marks, oath and damage");
var telegraph=new Run(data,17);var shade=telegraph.Spawn("shade",new Point(215,0));bool sawWind=false,sawShot=false;
for(int i=0;i<200;i++){telegraph.Step(new Point(0,0),false);sawWind|=shade.Wind>0;sawShot|=telegraph.Shots.Count>0;}
Check(sawWind&&sawShot,"ranged enemy telegraphs before firing");
var cap=new Run(data,1);for(int i=0;i<Run.Cap+10;i++)cap.Spawn("husk",new Point(1000,1000));Check(cap.Enemies.Count==Run.Cap,"enemy cap");
var loss=new Run(data,1);loss.Hit(1000);Check(loss.State==RunState.Lost,"defeat");tick=loss.Tick;loss.Step(new Point(0,0),false);Check(loss.Tick==tick,"terminal simulation frozen");
var win=new Run(data,1,enableExploration:false);var boss=win.Spawn("boss",new Point(35,0));boss.Hp=1;win.Step(new Point(0,0),false);
Check(boss.Hp==1&&win.Animation>0&&win.State==RunState.Running,"windup occurs before damage");
for(int i=0;i<40&&win.State==RunState.Running;i++)win.Step(new Point(0,0),false);
Check(win.State==RunState.Won,"boss defeat -> victory");
var map=new ForestMap(1313);var map2=new ForestMap(1313);
Check(map.Props.Count>=50&&map.Props.Count<=ForestMap.MaxProps&&map.Props.Select(p=>(p.Id,p.Pos.X,p.Pos.Y)).SequenceEqual(map2.Props.Select(p=>(p.Id,p.Pos.X,p.Pos.Y))),"seeded forest prop layout");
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
Check(a.Split(':').Length==7&&a!=Sim(1314),"simulation trace contains state and varies with seed");
var timeline=new Run(data,2,enableExploration:false){Defense=.75f,Regen=100};for(int i=0;i<60*211;i++){if(timeline.State==RunState.Upgrade)timeline.Choose(timeline.Choices[0].id);if(timeline.State!=RunState.Running)break;timeline.Step(new Point((float)Math.Cos(i*.01),(float)Math.Sin(i*.01)),i%180==0);}
Check(timeline.Time>=210||timeline.State==RunState.Won,"reach contract boss time");
Check(timeline.Enemies.Any(x=>x.Boss)||timeline.State==RunState.Won,"boss spawned at canonical time");
Check(data.story.id=="pilgrim"&&data.story.choices.Select(c=>c.id).SequenceEqual(new[]{"mercy","bargain"})&&data.secret.id=="eclipse"&&data.secret.reward=="dusk","canonical story and secret IDs");
var storyRun=new Run(data,21);Check(storyRun.Sites.Count==7&&storyRun.Sites.Count(s=>s.Kind=="gather")==4&&storyRun.Sites.Count(s=>s.Kind=="nook")==2&&storyRun.Sites[0].Pos.X==-125,"story landmark at canonical point");
storyRun.Pos=storyRun.Sites[0].Pos;storyRun.Step(new Point(0,0),false);
Check(storyRun.State==RunState.Story,"approach pauses for narrative choice");int storyTick=storyRun.Tick;
storyRun.Step(new Point(1,0),false);Check(storyRun.Tick==storyTick,"story freezes time");
Check(!storyRun.ConfirmStory("invalid")&&storyRun.StoryChoiceId=="","invalid choice leaves encounter intact");
Check(storyRun.DismissSite()&&storyRun.State==RunState.Running,"cancel story");
storyRun.Step(new Point(0,0),false);Check(storyRun.State==RunState.Running,"cancel does not immediately reopen");
storyRun.Pos=new Point(0,0);storyRun.Step(new Point(0,0),false);storyRun.Pos=new Point(-125,0);storyRun.Step(new Point(0,0),false);
Check(storyRun.State==RunState.Story&&storyRun.ConfirmStory("mercy"),"revisit and choose story");
Check(storyRun.MaxHp==100&&storyRun.StoryChoiceId=="mercy"&&storyRun.Sites.Count==10&&!storyRun.ConfirmStory("bargain"),"benefit next run and unique decision");
var mercy=new Run(data,21,storyChoice:"mercy");var bargain=new Run(data,21,storyChoice:"bargain");
Check(mercy.Hp==108&&mercy.MaxHp==108&&mercy.Damage==32&&bargain.Damage==35&&bargain.MaxHp==100,"canonical future stat consequences");
Check(mercy.Sites.Count==9&&mercy.Sites.All(x=>x.Kind!="story"),"persisted choice unlocks sites on future runs");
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
Check(!storyRun.Enemies.Any(e=>e.Def.id==data.bossId)&&storyRun.GuardiansWon==1&&!storyRun.CanChallenge(5),"deer alone cannot unlock the gate after 210 s");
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
Check(data.version=="2.1-unity.15"&&data.terrainFrame==101&&data.trailFrame==101,"versioned art and continuous ground");
Check(data.frames.Take(45).Select(f=>(f.cx,f.cy)).Distinct().Count()==1&&data.frames.Take(45).All(f=>f.sheet=="edrik-blade-144"&&f.w==144&&f.h==144&&Math.Abs(f.cy*144-111)<.001),"hero root fixed across all 45 compatibility aliases");
Check(data.enemies.Select((e,i)=>e.frame==(i<7?45+i*8:i<9?118+(i-7)*8:i<12?141+(i-9)*8:i<15?173+(i-12)*8:i<18?206+(i-15)*8:237+(i-18)*8)&&data.frames.Skip(e.frame).Take(8).Select(f=>(f.cx,f.cy)).Distinct().Count()==1).All(x=>x),"eighteen creature roots fixed across poses");
Check(data.props.Count(p=>p.variantFrame>=0)==3&&data.props.Where(p=>p.variantFrame>=0).All(p=>data.frames[p.frame].cy==data.frames[p.variantFrame].cy),"scenery variant anchors stable");
// Compare the runtime sampling functions to the authored timeline at each frame midpoint.
using(var doc13=JsonDocument.Parse(File.ReadAllText(Path.Combine(Path.GetDirectoryName(args[0]),"art-layout.json")))){
    var hero13=doc13.RootElement.GetProperty("hero");
    Check(hero13.GetProperty("stride").GetInt32()==EdrikMotion.Stride&&hero13.GetProperty("cell").GetInt32()==EdrikMotion.Cell&&
        hero13.GetProperty("pivot")[0].GetInt32()==EdrikMotion.FootX&&hero13.GetProperty("pivot")[1].GetInt32()==EdrikMotion.FootY,"atlas geometry");
    var covered13=new HashSet<int>();
    foreach(var facing in new[]{new Point(0,1),new Point(0,-1),new Point(1,0),new Point(-1,0)}){
        int bank13=(facing.X==0?(facing.Y>0?0:1):2)*60;
        var actor13=new Run(data,42){Direction=facing};
        Check(EdrikMotion.Flip(facing)==(facing.X<0),"only left profile mirrors "+bank13);
        int motion13=-3;
        foreach(var row13 in hero13.GetProperty("clips").EnumerateObject()){
            var ms13=row13.Value.GetProperty("ms").EnumerateArray().Select(x=>x.GetInt32()).ToArray();
            int base13=row13.Value.GetProperty("start").GetInt32();
            int wind13=ms13[0]+ms13[1];
            for(int j=0;j<ms13.Length;j++){
                float at13=ms13.Take(j).Sum()+ms13[j]*.5f;
                actor13.Tick=(int)Math.Round(at13*.06f);
                actor13.Moving=motion13==-2;actor13.StepDistance=j*4.5f;
                actor13.DashLeft=motion13==-1?(350-at13)/1000:0;
                int actual13=motion13<0?EdrikMotion.Frame(actor13):bank13+EdrikMotion.Action(motion13,j<2,at13/wind13,(wind13+140-at13)/1000,(at13-wind13-140)/(ms13.Sum()-wind13-140));
                int expected13=bank13+base13+j;
                if(actual13!=expected13||EdrikMotion.X(actual13)!=expected13%20*144||EdrikMotion.Y(actual13)!=(8-expected13/20)*144)
                    throw new Exception("Unexpected frame "+actual13+" vs "+expected13+" for "+row13.Name);
                covered13.Add(actual13);
            }
            motion13++;
        }
        Check(motion13==6,"9 motion tracks at clip midpoints, facing "+facing.X+","+facing.Y);
    }
    Check(covered13.SetEquals(Enumerable.Range(0,180)),"all frames reachable and mapped to Unity bottom-origin rectangles");
}
var evade13=new Run(data,4);
var dummy13=evade13.Spawn("brute",new Point(50,0));
evade13.Step(new Point(0,0),false);float oldHp13=dummy13.Hp;
Check(evade13.Anticipating,"initial wind-up for dodge cancellation");
var phases13=new HashSet<int>();
for(int i=0;i<20;i++){
    evade13.Step(new Point(-1,0),i==0);
    var pose13=EdrikMotion.Frame(evade13);phases13.Add(pose13);
    if(evade13.Tick%4==0&&evade13.Trails.Last().Frame!=pose13)throw new Exception("Dash ghost out of sync");
}
Check(phases13.SetEquals(Enumerable.Range(134,6))&&!evade13.Anticipating&&evade13.Trails.Count>0&&dummy13.Hp==oldHp13,"dash cancels pending hit and captures six mirrored phases");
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
    var fm=new ForestMap(seed); Check(fm.Free(new Point(0,0),18)&&fm.Free(new Point(-125,0),18)&&ValeRules.Roll(seed).All(t=>fm.Free(t.Pos,35))&&fm.Free(ValeRules.Grotto,35)&&fm.Free(ValeRules.Refuge,35)&&fm.Free(new Point(650,350),18),"seed landmarks accessible "+seed);
}
// Focused combat/AI tests. High vitality in fixtures isolates mechanics;
 // unassisted seeds below retain ordinary stats.
Run Fixture(int seed=11)=>new Run(data,seed,enableExploration:false){Crit=0,Defense=.75f,Regen=100};
Enemy Training(Run game,string id,Point location,float arc=1){
    var enemy=game.Spawn(id,location);
    enemy.Def=new EnemyDef{id=id,name=id,hp=100000,speed=0,radius=15,damage=0,xp=0,steel=1,salt=1,arcane=arc,attack=id=="shade"?"orb":"claw"};
    enemy.Hp=enemy.MaxHp=100000;enemy.Recover=100;return enemy;
}
void Advance(Run game,int count){for(int j=0;j<count;j++){if(game.State==RunState.Upgrade)game.Choose(game.Choices[0].id);game.Step(new Point(0,0),false);}}
foreach(string evolution in new[]{"rift","voidseal","stormcrown","revenge"}){
    var u=data.upgrades.Single(x=>x.id==evolution);var game=Fixture();
    Check(u.max==1&&u.req.Length==2&&!game.Eligible(u),"locked evolution "+evolution);
    foreach(var req in u.req)game.Levels[req.id]=req.rank;
    Check(game.Eligible(u),"canonical prerequisites "+evolution);
    game.AddXP(game.XPNeed);
    Check(game.Choices.Any(x=>x.id==evolution)&&game.Choices.Select(x=>x.id).Distinct().Count()==game.Choices.Count,"guaranteed distinct evolution offer "+evolution);
    Check(game.Choose(evolution)&&!game.Eligible(u)&&!game.Choose(evolution),"one-shot evolution "+evolution);
}
var missed=Fixture();var missTarget=Training(missed,"brute",new Point(70,0));
Advance(missed,1); // Ward windup; subsequent heavy and first basic.
for(int j=0;j<400&&!(missed.Anticipating&&missed.ActionPose==0);j++)Advance(missed,1);
Check(missed.Anticipating&&missed.ActionPose==0&&missed.Combo==0,"first basic poised");
int bravery=missed.Bravery;missTarget.Pos=new Point(1000,0);
Advance(missed,16);
Check(missed.Combo==0&&missed.Bravery==bravery,"miss cannot advance combo or bravery");
var series=Fixture();Training(series,"husk",new Point(60,0));Advance(series,2400);
Check(series.ComboFinishes>0&&series.MarksConsumed>0,"hit-gated combo and mark consumption");
Check(series.Breaks>0&&series.DamageBySkill.ContainsKey("Estocada"),"pressure and per-skill damage measured");
var chainRun=Fixture();chainRun.Levels["chain"]=1;
var chainA=Training(chainRun,"shade",new Point(180,0),1.25f);
var chainB=Training(chainRun,"husk",new Point(220,0));
var chainC=Training(chainRun,"husk",new Point(233,0));
Advance(chainRun,1);
float power=chainRun.RunePower*.60f;
Check(chainRun.Chains==1&&Math.Abs(100000-chainA.Hp-power*1.25f)<.03f&&Math.Abs(100000-chainB.Hp-power*.82f)<.03f&&chainC.Hp==100000,"chain unique targets, arcane weakness and 18 percent falloff");
Advance(chainRun,24);Check(chainRun.Chains==1,"chain cooldown prevents repeat");
var storm=Fixture();storm.Levels["chain"]=3;storm.Levels["stormcrown"]=1;var stormEnemy=Training(storm,"shade",new Point(180,0));stormEnemy.Wind=1;
Advance(storm,1);
Check(storm.Chains==1&&storm.EvolutionTriggers==1&&stormEnemy.Stagger>0&&stormEnemy.Wind==0&&storm.DamageBySkill.ContainsKey("Coroa da Tormenta"),"storm evolution interrupts common enemy");
var vow=Fixture();vow.Levels["vow"]=1;Training(vow,"brute",new Point(80,0));vow.Step(new Point(0,0),true);vow.Hit(20);vow.Hit(20);
Check(vow.Vows==1&&vow.Reflexes==1&&vow.DamageBySkill.ContainsKey("Voto da Guarda"),"perfect dodge emits only one vow");
var guard=Fixture();guard.Levels["vow"]=3;guard.Levels["revenge"]=1;Training(guard,"brute",new Point(60,0));Advance(guard,12);
Check(guard.Shield>0,"ward active");guard.Hit(20);guard.Hit(20);
Check(guard.Parries==1&&guard.Vows==1,"guard charge counted once");
Advance(guard,80);
Check(guard.Ripostes==1&&guard.Vows==2&&guard.DamageBySkill.ContainsKey("Revanche do Vigia"),"revenge rewards confirmed riposte");
var rift=Fixture();rift.Levels["rift"]=1;Training(rift,"brute",new Point(65,0));Advance(rift,90);
Check(rift.EvolutionTriggers>0&&rift.DamageBySkill.ContainsKey("Fenda do Vigia"),"heavy opens rift");
var seal=Fixture();seal.Levels["voidseal"]=1;Training(seal,"brute",new Point(65,0));Advance(seal,12);
Check(seal.Shield>0&&!seal.DamageBySkill.ContainsKey("Selo do Vazio"),"seal second pulse not immediate");
Advance(seal,50);
Check(seal.EvolutionTriggers==1&&seal.DamageBySkill.ContainsKey("Selo do Vazio")&&seal.Shield>0,"seal delayed pulse and renewed shield");
var ai=Fixture();var shooter=ai.Spawn("shade",new Point(210,0));shooter.Recover=0;ai.Step(new Point(0,0),false);
Point lockedAim=shooter.Target,origin=shooter.Pos;
Check(shooter.Wind>0,"ranged tell begins");for(int j=0;j<10;j++)ai.Step(new Point(0,1),false);
Check((shooter.Target-lockedAim).Len<.001&&(shooter.Pos-origin).Len<.001,"ranged tell stays locked while player moves");
var retreat=Fixture();var ghost=retreat.Spawn("shade",new Point(90,0));ghost.Recover=5;float initial=(ghost.Pos-retreat.Pos).Len;
Advance(retreat,20);Check((ghost.Pos-retreat.Pos).Len>initial,"shade kites at close range");
var flank=Fixture();var wolf=flank.Spawn("wolf",new Point(210,0));wolf.Recover=5;float initialY=wolf.Pos.Y;
Advance(flank,20);Check(Math.Abs(wolf.Pos.Y-initialY)>1,"wolf takes a lateral pursuit path");
var crowd=Fixture();for(int j=0;j<24;j++){var e=crowd.Spawn("husk",new Point(45,0).Rotate(j*.261799f));e.Recover=0;}
Advance(crowd,1);Check(crowd.ActiveThreats<=crowd.ThreatLimit,"simultaneous common attack budget");
Check(Run.SpawnCost("husk")==1&&Run.SpawnCost("wolf")==2&&Run.SpawnCost("shade")==2&&Run.SpawnCost("brute")==3,"weighted director cost");
Check(Run.VolleyCount(1)==5&&Run.VolleyCount(3)==7&&Math.Abs(Run.VolleyAim(new Point(1,0),3,3).Y)<.001,"boss phase volley geometry");
var bossAi=Fixture();bossAi.Damage=0;bossAi.RunePower=0;var cycleBoss=bossAi.Spawn("boss",new Point(100,0));cycleBoss.Recover=0;cycleBoss.BreakLock=100;var seen=new List<int>();
for(int j=0;j<700&&seen.Count<3;j++){bool was=cycleBoss.Wind>0;Advance(bossAi,1);if(!was&&cycleBoss.Wind>0)seen.Add(cycleBoss.Pattern);}
Check(seen.SequenceEqual(new[]{0,1,2}),"boss rotates three attacks instead of random repetition");
foreach(int seed in new[]{11,29,73}){
    var game=new Run(data,seed,enableExploration:false);int peak=0;bool bounds=true;
    for(int j=0;j<60*240;j++){
        if(game.State==RunState.Upgrade)game.Choose(game.Choices.OrderByDescending(x=>x.req?.Length??0).ThenByDescending(x=>x.id=="blade"||x.id=="rune"||x.id=="chain").First().id);
        if(game.State!=RunState.Running)break;game.Step(new Point((float)Math.Cos(j*.012),(float)Math.Sin(j*.012)),j%180==0);
        peak=Math.Max(peak,game.Enemies.Count);bounds&=game.ActiveThreats<=game.ThreatLimit&&game.Enemies.Count<=Run.Cap&&game.Hp>=0&&game.Hp<=game.MaxHp;
    }
    Check(bounds&&game.Tick>0 ,"natural-stats simulation bounds "+seed);
    Console.WriteLine($"SIM seed={seed} time={game.Time:0.0} state={game.State} kills={game.Kills} level={game.Level} peak={peak} HP={game.Hp:0.0} combos={game.ComboFinishes}");
}
// Arsenal: immutable loadout snapshots, loot, atomic equipment/forge and migration.
Check(data.gear.Length==21&&data.gear.Count(g=>g.slot=="weapon")==7&&data.rarities.Select(r=>r.id).SequenceEqual(new[]{"common","uncommon","rare","epic","legendary"}),"canonical arsenal catalog");
Check(data.gear.Select(g=>g.id).Distinct().Count()==21&&data.sets.Length==4&&data.materials.Length==6,"unique gear, sets and materials");
var starter=new ProfileData();Check(starter.Valid(data)&&starter.gear.Length==3&&starter.schema==8,"starter inventory and v8 schema");
var starterRun=new Run(data,1,new[]{"edge"},equipped:starter,enableExploration:false);
Check(starterRun.WeaponId=="blade"&&starterRun.Damage==39&&starterRun.MaxHp==106&&starterRun.RunePower==73&&starterRun.Range==111,"equipped stats plus character talents");
var collection=starter.Copy();foreach(var item in data.gear.Take(15))Arsenal.CreditGear(data,collection,new GearEntry{template=item.id,rarity="rare"});
Check(collection.Valid(data)&&collection.gear.Length==15&&starter.gear.Length==3,"inventory clone and unique canonical templates");
var sample=Arsenal.Get(collection,"blade");sample.forge=2;float mult=Arsenal.Multiplier(data,sample);
Check(Math.Abs(mult-1.65f*1.26f)<.0001f,"rarity and forge multiplier");
Arsenal.CreditGear(data,collection,new GearEntry{template="blade",rarity="epic"});
Check(sample.rarity=="epic"&&sample.forge==2&&collection.gear.Length==15,"higher rarity retains forging");
int salv=Arsenal.Quantity(collection,"resin");Arsenal.CreditGear(data,collection,new GearEntry{template="blade",rarity="common"});
Check(sample.rarity=="epic"&&Arsenal.Quantity(collection,"resin")==salv+1,"weaker duplicate salvaged");
var invalidGear=collection.Copy();invalidGear.weapon="plate";Check(!invalidGear.Valid(data),"reject wrong equipped slot");
invalidGear=collection.Copy();Arsenal.Get(invalidGear,"blade").forge=6;Check(!invalidGear.Valid(data),"reject out-of-range forge");
invalidGear=collection.Copy();Arsenal.Get(invalidGear,"plate").rarity="mythical";Check(!invalidGear.Valid(data),"reject unknown rarity");
var iron=collection.Copy();iron.weapon="blade";iron.armor="plate";iron.charm="bellcharm";
var ironKit=Arsenal.Calculate(data,iron);Check(ironKit.Sets.Contains("iron")&&ironKit.Stats.defense>.05f,"three-piece set combines with rarity");
var comparator=Arsenal.Calculate(data,iron,"leather");Check(!comparator.Sets.Contains("iron")&&iron.armor=="plate","comparison breaks set without changing profile");
var immutable=new Run(data,1,equipped:iron,enableExploration:false);float baseDmg=immutable.Damage;Arsenal.Get(iron,"blade").forge=0;
Check(immutable.Damage==baseDmg,"run snapshot isolated from profile edits");
var bundle=new LootBundle();bundle.AddGear(data,"sabre","common");bundle.AddGear(data,"sabre","rare");bundle.AddGear(data,"sabre","uncommon");
Check(bundle.Valid(data)&&bundle.Found==3&&bundle.Gear.Count==1&&bundle.Gear[0].rarity=="rare"&&bundle.Salvaged==2&&bundle.MaterialCount==3,"loot consolidation and duplicate salvage");
var winLoot=win.Loot;Check(winLoot.Valid(data)&&winLoot.Found==1&&(winLoot.Gear[0].rarity=="epic"||winLoot.Gear[0].rarity=="legendary")&&winLoot.MaterialCount==3,"boss guaranteed epic or legendary gear and material");
Check(storyRun.Loot.Gear.Exists(g=>g.template=="dusk"&&g.rarity=="legendary"),"secret boss grants canonical relic");
string arsenalDir=Path.Combine(Path.GetTempPath(),"ermo-arsenal-"+Guid.NewGuid().ToString("N"));Directory.CreateDirectory(arsenalDir);
try{
    string path2=Path.Combine(arsenalDir,"profile-v2.ermo-profile"),path1=Path.Combine(arsenalDir,"profile-v1.ermo-profile");
    var v1=new ProfileData{schema=1,revision=8,runs=3,wins=1,earned=3,marks=60,kills=90,pilgrimChoice="mercy",lastStory="mercy",eclipseDiscovered=true,duskRecorded=true,secretWins=1,nodes=new[]{"edge"},receipts=new[]{"old-run"}};
    string payload=JsonSerializer.Serialize(v1,opts),hash=Convert.ToHexString(System.Security.Cryptography.SHA256.HashData(System.Text.Encoding.UTF8.GetBytes(payload))).ToLowerInvariant();
    File.WriteAllText(path1,"ERMO-UNITY-PROFILE/1\n"+hash+"\n"+payload);byte[] oldBytes=File.ReadAllBytes(path1);
    ProfileStore Store2()=>new ProfileStore(path2,data,v=>JsonSerializer.Serialize(v,opts),json=>JsonSerializer.Deserialize<ProfileData>(json,opts),path1);
    var migrated=Store2();Check(migrated.State.schema==8&&migrated.State.revision==8&&migrated.State.marks==60&&migrated.State.Has("edge")&&Arsenal.Get(migrated.State,"dusk")?.rarity=="legendary"&&!File.Exists(path2),"legacy migration reads without overwriting");
    Check(migrated.Equip("dusk")&&File.ReadAllBytes(path1).SequenceEqual(oldBytes)&&File.Exists(path2),"migration writes new path only");
    var q=Arsenal.Cost(data,Arsenal.Get(migrated.State,"blade"));int oldMarks=migrated.State.marks,oldResin=Arsenal.Quantity(migrated.State,"resin");
    Check(q.marks==5&&q.count==1&&migrated.Forge("blade")&&migrated.State.marks==oldMarks-q.marks&&Arsenal.Quantity(migrated.State,"resin")==oldResin-q.count&&Arsenal.Get(migrated.State,"blade").forge==1,"forge cost and atomic debit");
    oldMarks=migrated.State.marks;Check(!migrated.Forge("dusk")&&!migrated.Equip("not-owned")&&migrated.State.marks==oldMarks,"reject armor/charm forge and missing gear safely");
    Check(migrated.Forge("blade")&&!migrated.Forge("blade"),"material insufficiency prevents purchase");
    var st=Store2();Check(st.State.charm=="dusk"&&Arsenal.Get(st.State,"blade").forge==2&&st.State.Has("edge"),"loadout and forging reload");
    Check(st.Settle("loot-1",false,false,50,65,0,0,false,"mercy",bundle),"loot commits on defeat");
    int revision=st.State.revision,resin=Arsenal.Quantity(st.State,"resin");
    Check(st.Settle("loot-1",false,false,50,65,0,0,false,"mercy",bundle)&&st.State.revision==revision&&Arsenal.Quantity(st.State,"resin")==resin&&Arsenal.Get(st.State,"sabre").rarity=="rare","loot receipt prevents duplication");
    var abandonedLoot=new LootBundle();abandonedLoot.AddGear(data,"greatsword","legendary");
    Check(st.Settle("loot-abandon",false,true,50,65,0,0,false,"mercy",abandonedLoot)&&Arsenal.Get(st.State,"greatsword")==null,"abandon cannot claim loot");
    Check(!migrated.Equip("ashcharm")&&migrated.Notice.Contains("outra instância"),"stale store cannot overwrite arsenal");
    Check(File.ReadAllBytes(path1).SequenceEqual(oldBytes),"original save unchanged throughout migration");
    var failedArsenal=new ProfileStore(Path.Combine(arsenalDir,"failed.ermo-profile"),data,v=>throw new IOException("fixture"),json=>JsonSerializer.Deserialize<ProfileData>(json,opts),path1);
    int funds=failedArsenal.State.marks;Check(!failedArsenal.Forge("blade")&&failedArsenal.State.marks==funds&&Arsenal.Get(failedArsenal.State,"blade").forge==0,"failed forge rolls back item and materials");
}finally{Directory.Delete(arsenalDir,true);}
var bladeKit=collection.Copy();bladeKit.weapon="blade";
var bladeRun=new Run(data,12,equipped:bladeKit,enableExploration:false);
var sabreKit=collection.Copy();sabreKit.weapon="sabre";var sabreRun=new Run(data,12,equipped:sabreKit,enableExploration:false);
var spearKit=collection.Copy();spearKit.weapon="spear";var spearRun=new Run(data,12,equipped:spearKit,enableExploration:false);
var maceKit=collection.Copy();maceKit.weapon="mace";var maceRun=new Run(data,12,equipped:maceKit,enableExploration:false);
Check(sabreRun.Interval<bladeRun.Interval&&sabreRun.Speed>bladeRun.Speed,"sabre faster attack and movement");
Check(spearRun.Range>bladeRun.Range&&maceRun.Range<bladeRun.Range,"weapon reach tradeoff");
Check(Arsenal.Def(data,"mace").pressure>Arsenal.Def(data,"blade").pressure&&Arsenal.Def(data,"greatsword").attackInterval>1,"pressure and heavy cadence tradeoffs");
var plateKit=collection.Copy();plateKit.armor="plate";Arsenal.Get(plateKit,"plate").rarity="legendary";
var stand=new Run(data,9,equipped:plateKit,enableExploration:false);stand.Hit(10000);Check(stand.State==RunState.Running&&Math.Abs(stand.Hp-stand.MaxHp*.25f)<.001f,"legendary plate prevents one fatal blow");Advance(stand,100);stand.Hit(10000);Check(stand.State==RunState.Lost,"legendary plate single-use");
var legSabre=collection.Copy();legSabre.weapon="sabre";Arsenal.Get(legSabre,"sabre").rarity="legendary";
var quick=new Run(data,9,equipped:legSabre,enableExploration:false);quick.Step(new Point(1,0),true);Check(Math.Abs(quick.DashClock-2)<.001f,"legendary sabre dash cadence");
var hiddenRelic=collection.Copy();hiddenRelic.charm="dusk";Arsenal.Get(hiddenRelic,"dusk").rarity="legendary";Check(new Run(data,1,equipped:hiddenRelic).CriticalMultiplier==2.05f,"legendary relic critical multiplier");
foreach(string weaponId in new[]{"blade","sabre","runeaxe","fang","spear","greatsword","mace"}){
    var setup=new ProfileData();if(weaponId!="blade")Arsenal.CreditGear(data,setup,new GearEntry{template=weaponId,rarity="common"});setup.weapon=weaponId;
    var game=new Run(data,31,setup.nodes,enableExploration:false,equipped:setup){Defense=.75f,Regen=100,Crit=0};var dummyGear=Training(game,"brute",new Point(60,0));
    Advance(game,1800);float dealt=100000-dummyGear.Hp;
    Check(dealt>0&&game.Loot.Valid(data)&&game.State!=RunState.Lost,"weapon combat "+weaponId);
    if(weaponId=="runeaxe")Check(game.WeaponProcs>0&&game.DamageBySkill.ContainsKey("Inscrição do machado"),"runeaxe confirmed combo proc");
    Console.WriteLine($"ARSENAL weapon={weaponId} damage30={dealt:0.0} kills={game.Kills} combos={game.ComboFinishes} breaks={game.Breaks}");
}
foreach(var styleId in new[]{"blade","sabre","runeaxe"}){
    var setup=new ProfileData();if(styleId!="blade")Arsenal.CreditGear(data,setup,new GearEntry{template=styleId,rarity="common"});setup.weapon=styleId;
    var game=new Run(data,29,setup.nodes,enableExploration:false,equipped:setup);
    for(int j=0;j<60*270;j++){if(game.State==RunState.Upgrade)game.Choose(game.Choices.OrderByDescending(x=>x.req?.Length??0).ThenByDescending(x=>x.id=="blade"||x.id=="rune"||x.id=="chain").First().id);if(game.State!=RunState.Running)break;game.Step(new Point((float)Math.Cos(j*.012),(float)Math.Sin(j*.012)),j%180==0);}
    Check(game.Loot.Valid(data)&&game.Tick>0&&game.Hp>=0&&game.Hp<=game.MaxHp,"equipped natural simulation "+styleId);
    Console.WriteLine($"BUILD weapon={styleId} time={game.Time:0.0} state={game.State} kills={game.Kills} HP={game.Hp:0.0} level={game.Level} drops={game.Loot.Found} materials={game.Loot.MaterialCount}");
}
// 2.1-unity.6 — catalog, persistence, real combat hooks and isolated build progression.
Check(data.weaponPaths.Length==7&&data.weaponPaths.All(w=>w.nodes.Length==5)&&data.enchants.Length==3&&data.affixes.Length==9&&data.recipes.Length==5&&data.specializations.Length==2,"ancestral catalog coverage");
Check(new[]{0,11,12,34,35,74,75,124,125}.Select(AncestralForge.Rank).SequenceEqual(new[]{0,0,1,1,2,2,3,3,4}),"canonical mastery thresholds");
foreach(var def in data.gear)foreach(var rar in data.rarities){
    var aff=AncestralForge.Roll(data,def.id,rar.id,141);
    Check(aff.Length==AncestralForge.AffixCount(Arsenal.Rank(data,rar.id))&&aff.Distinct().Count()==aff.Length&&aff.All(id=>data.affixes.Any(a=>a.id==id&&a.slot==def.slot))&&aff.SequenceEqual(AncestralForge.Roll(data,def.id,rar.id,141)),"deterministic slot affixes "+def.id+":"+rar.id);
}
string forgeDir=Path.Combine(Path.GetTempPath(),"ermo-ancestral-"+Guid.NewGuid().ToString("N"));Directory.CreateDirectory(forgeDir);
try{
    string v2Path=Path.Combine(forgeDir,"profile-v2.ermo-profile"),v3Path=Path.Combine(forgeDir,"profile-v3.ermo-profile");
    var prior=collection.Copy();prior.schema=2;prior.revision=19;prior.marks=220;prior.earned=3;prior.weapon="runeaxe";prior.nodes=new[]{"edge"};prior.receipts=new[]{"historic"};foreach(var mat in prior.materials)mat.count=60;
    var payload2=JsonSerializer.Serialize(prior,opts);var hash2=Convert.ToHexString(System.Security.Cryptography.SHA256.HashData(System.Text.Encoding.UTF8.GetBytes(payload2))).ToLowerInvariant();
    File.WriteAllText(v2Path,"ERMO-UNITY-PROFILE/1\n"+hash2+"\n"+payload2);var original=File.ReadAllBytes(v2Path);
    ProfileStore Open3()=>new ProfileStore(v3Path,data,v=>JsonSerializer.Serialize(v,opts),json=>JsonSerializer.Deserialize<ProfileData>(json,opts),v2Path);
    var forge=Open3();
    Check(forge.State.schema==8&&forge.State.revision==19&&forge.State.weapon=="runeaxe"&&forge.State.marks==220&&forge.State.gear.Length==15&&Arsenal.Get(forge.State,"blade").forge==2&&forge.State.Has("edge")&&!File.Exists(v3Path),"v2 migration retains full inventory and learned talents");
    Check(!forge.LearnWeapon("blade","root")&&!forge.LearnWeapon("plate","root"),"no mastery purchase before rank");
    Check(forge.Settle("mastery-earned",false,false,20,50,0,0,false,"",null,"blade",30)&&AncestralForge.Mastery(forge.State,"blade").xp==30,"confirmed mastery rewards on defeat");
    int firstRev=forge.State.revision;Check(forge.Settle("mastery-earned",false,false,20,50,0,0,false,"",null,"blade",30)&&forge.State.revision==firstRev&&AncestralForge.Mastery(forge.State,"blade").xp==30,"mastery receipt idempotence");
    Check(forge.Settle("mastery-abandon",false,true,20,50,0,0,false,"",null,"blade",30)&&AncestralForge.Mastery(forge.State,"blade").xp==30,"no mastery on abandon");
    int beforeMarks=forge.State.marks;Check(forge.LearnWeapon("blade","root")&&forge.State.marks==beforeMarks-8&&!forge.LearnWeapon("blade","a1"),"root consumes canonical marks; next node rank gated");
    Check(forge.Settle("mastery-win",true,false,30,210,0,0,false,"",null,"blade",30)&&AncestralForge.Mastery(forge.State,"blade").xp==68,"win mastery bonus exactly eight");
    Check(forge.LearnWeapon("blade","a1")&&!forge.LearnWeapon("blade","b1")&&!forge.LearnWeapon("blade","a2"),"single branch with prerequisite and rank gating");
    Check(forge.Settle("mastery-next",false,false,20,50,0,0,false,"",null,"blade",30)&&forge.LearnWeapon("blade","a2"),"rank three node unlock");
    Check(forge.Settle("mastery-max",true,false,30,210,0,0,false,"",null,"blade",30)&&AncestralForge.Mastery(forge.State,"blade").xp==125,"mastery clamped");
    var invalid=forge.State.Copy();AncestralForge.Mastery(invalid,"blade").nodes=new[]{"root","a1","b1"};Check(!invalid.Valid(data),"reject corrupted cross-branch profile");
    var snapshot=forge.State.Copy();snapshot.weapon="blade";Check(Math.Abs(Arsenal.Calculate(data,snapshot).Stats.treeDamage-.17f)<.0001f&&Arsenal.Calculate(data,forge.State).Stats.treeDamage==0,"mastery bonuses only equipped weapon");
    var gear=Arsenal.Get(forge.State,"blade");var cost=AncestralForge.EnchantCost(data,gear);int beforeResin=Arsenal.Quantity(forge.State,cost.material);beforeMarks=forge.State.marks;
    Check(forge.Enchant("blade")&&Arsenal.Get(forge.State,"blade").enchant=="ember"&&Arsenal.Get(forge.State,"blade").enchantLevel==1&&forge.State.marks==beforeMarks-cost.marks&&Arsenal.Quantity(forge.State,cost.material)==beforeResin-cost.count,"enchant cost and effect stored");
    Check(forge.Enchant("blade")&&forge.Enchant("blade")&&!forge.Enchant("blade"),"enchant cap +3");
    var oldAff=Arsenal.Get(forge.State,"blade").affixes.ToHashSet();Check(forge.Reforge("blade")&&!oldAff.SetEquals(Arsenal.Get(forge.State,"blade").affixes)&&Arsenal.Get(forge.State,"blade").enchantLevel==3,"reforge changes affix combination without destroying enchant");
    var rankUp=new LootBundle();rankUp.AddGear(data,"blade","legendary",12);
    Check(forge.Settle("rarity-upgrade",false,false,0,1,0,0,false,"",rankUp)&&Arsenal.Get(forge.State,"blade").rarity=="legendary"&&Arsenal.Get(forge.State,"blade").forge==2&&Arsenal.Get(forge.State,"blade").enchantLevel==3,"rarity upgrade preserves enchant and forge");
    Check(forge.Specialize("duelist")&&Arsenal.Calculate(data,forge.State).Specialization=="duelist"&&forge.Specialize("vanguard")&&forge.State.specialization=="vanguard","exclusive Edrik specialization");
    var lockedSpec=new ProfileStore(Path.Combine(forgeDir,"locked-spec"),data,v=>JsonSerializer.Serialize(v,opts),json=>JsonSerializer.Deserialize<ProfileData>(json,opts));Check(!lockedSpec.Specialize("duelist"),"specialization gated by earned points");
    Check(forge.Craft("fire")&&forge.Craft("salt")&&forge.Craft("potion")&&forge.Craft("tonic"),"craft recipes and debit resources");
    Check(forge.SelectSupply("fire")&&forge.SelectSupply("salt")&&forge.State.oil=="salt"&&forge.SelectSupply("potion")&&forge.SelectSupply("tonic"),"exclusive oil and independent tonic/elixir selections");
    Check(forge.BeginRun(out var supplies)&&supplies.Oil=="salt"&&supplies.Tonic&&supplies.Potion&&AncestralForge.Stock(forge.State,"fire")==1&&AncestralForge.Stock(forge.State,"salt")==0&&forge.State.oil==""&&!forge.State.potion&&!forge.State.tonic,"supplies consumed once when run begins");
    Check(forge.BeginRun(out var empty)&&empty.Oil==""&&!empty.Tonic&&!empty.Potion,"next run cannot consume empty stock");
    var live=new Run(data,7,equipped:forge.State,enableExploration:false,supplies:supplies);var unbuffed=new Run(data,7,equipped:forge.State,enableExploration:false);
    Check(live.MaxHp==unbuffed.MaxHp+15&&live.Potions==unbuffed.Potions+1&&live.Oil=="salt","actual starting stat and potion gain");
    live.Hit(10);unbuffed.Hit(10);Check(Math.Abs((live.MaxHp-live.Hp)/(unbuffed.MaxHp-unbuffed.Hp)-.88f)<.001,"tonic reduces actual damage multiplicatively");
    Check(Open3().State.Valid(data)&&Open3().State.specialization=="vanguard"&&Open3().State.mastery.Length==1&&Arsenal.Get(Open3().State,"blade").enchantLevel==3&&File.ReadAllBytes(v2Path).SequenceEqual(original),"v3 reload and v2 unchanged");
    var insufficient=new ProfileStore(Path.Combine(forgeDir,"insufficient"),data,v=>JsonSerializer.Serialize(v,opts),json=>JsonSerializer.Deserialize<ProfileData>(json,opts));Check(!insufficient.Craft("venom")||!insufficient.Craft("venom"),"craft cannot exceed ingredients");
    var fail=new ProfileStore(Path.Combine(forgeDir,"failed"),data,v=>throw new IOException("fixture"),json=>JsonSerializer.Deserialize<ProfileData>(json,opts),v2Path);int oldMaterial=Arsenal.Quantity(fail.State,"resin");
    Check(!fail.Craft("fire")&&AncestralForge.Stock(fail.State,"fire")==0&&Arsenal.Quantity(fail.State,"resin")==oldMaterial,"failed craft rolls back");
}finally{Directory.Delete(forgeDir,true);}
var unlocked=new ProfileData{earned=3,specialization="duelist"};
var vanilla=new Run(data,31,equipped:new ProfileData(),enableExploration:false);var duel=new Run(data,31,equipped:unlocked,enableExploration:false);
unlocked.specialization="vanguard";var vanguard=new Run(data,31,equipped:unlocked,enableExploration:false);
Check(duel.Damage==vanilla.Damage+6&&Math.Abs(duel.Amp-vanilla.Amp-.35f)<.001&&vanguard.MaxHp==vanilla.MaxHp+20&&Math.Abs(vanguard.WardExtra-vanilla.WardExtra-.6f)<.001,"Edrik specialization applies real attributes");
foreach(string oilId in new[]{"fire","salt","venom"}){
    var oily=new Run(data,31,equipped:new ProfileData(),enableExploration:false,supplies:new RunSupplies{Oil=oilId}){Crit=0,Regen=100,Defense=.75f};
    var oilTarget=Training(oily,"brute",new Point(60,0));oilTarget.Def.fire=1.5f;oilTarget.Def.venom=.7f;oilTarget.Def.salt=1.2f;Advance(oily,42);
    string name=data.recipes.Single(r=>r.id==oilId).name;Check(oily.DamageBySkill.TryGetValue(name,out var oilDamage)&&oilDamage>0&&oily.MasteryXP>0&&oily.MasteryXP<=30,"elemental oil damage and actual mastery "+oilId);
    float weaponDamage=oily.DamageBySkill.Where(k=>new[]{"Talho","Estocada","Ceifa","Golpe forte","Contra-ataque"}.Contains(k.Key)).Sum(k=>k.Value);
    Check(Math.Abs(oilDamage/weaponDamage-.45f*(oilId=="fire"?1.5f:oilId=="venom"?.7f:1.2f))<.005,"oil weakness applied to weapon contact "+oilId);
}
// 2.1-unity.7 — seeded map connectivity, encounters, variants, and boss geometry.
Check(EcosRules.Valid(data)&&data.encounters.Sum(e=>e.reward)==36,"Ecos catalogue and reward bounds");
bool EcoReach(ForestMap m){
    // Lattice graph with physical corridor clearance: every event clearing reachable from spawn.
    const int step=70;var ecoSeen=new HashSet<(int,int)>();var queue=new Queue<(int,int)>();queue.Enqueue((0,0));ecoSeen.Add((0,0));
    var dirs=new[]{(1,0),(-1,0),(0,1),(0,-1)};
    while(queue.Count>0){var k=queue.Dequeue();var p=new Point(k.Item1*step,k.Item2*step);
        foreach(var d in dirs){var n=(k.Item1+d.Item1,k.Item2+d.Item2);if(ecoSeen.Contains(n))continue;var q=new Point(n.Item1*step,n.Item2*step);
            if(m.Free(q,18)&&m.Clear(p,q,18)){ecoSeen.Add(n);queue.Enqueue(n);}}
    }
    return m.EventClearings.All(c=>m.Free(c,35)&&ecoSeen.Any(n=>{var q=new Point(n.Item1*step,n.Item2*step);return (q-c).Len<105&&m.Clear(q,c,18);}));
}
for(int es=1;es<=24;es++){var em=new ForestMap(es*7919);Check(em.Props.Count<=ForestMap.MaxProps&&EcoReach(em),"connected clearing seed "+es);}
var ecoIds=new HashSet<string>();
Run EcoFixture(int seed){return new Run(data,seed,storyChoice:"mercy"){Damage=0,RunePower=0,Defense=.75f,Regen=100};}
void EcoAdvance(Run game,int ticks){for(int i=0;i<ticks;i++){if(game.State==RunState.Upgrade)game.Choose(game.Choices[0].id);game.Step(new Point(0,0),false);}}
void EcoEnter(Run game,FieldEncounter f){game.Pos=f.Site.Pos;game.Enemies.Clear();game.Step(new Point(0,0),false);Check(game.State==RunState.Encounter&&game.PendingEncounter==f,"approach "+f.Def.id);}
void EcoSlay(Run game,FieldEncounter f){
    game.Damage=10000;game.RunePower=10000;
    foreach(var unit in game.Enemies.Where(u=>u.Encounter==f.Def.id)){unit.Hp=.01f;unit.Pos=game.Pos+new Point(35,0);unit.Recover=100;}
    EcoAdvance(game,240);
}
for(int es=1;es<=24&&ecoIds.Count<3;es++){
    var er=EcoFixture(es*7919);EcoAdvance(er,1690);var ev=er.Encounters.Single();
    if(!ecoIds.Add(ev.Def.id))continue;
    Check(er.Map.Free(ev.Site.Pos,35)&&ev.Site.EventId==ev.Def.id,"seeded site "+ev.Def.id);
    EcoEnter(er,ev);int frozen=er.Tick;er.Step(new Point(1,0),true);Check(er.Tick==frozen&&er.DismissSite(),"encounter pauses and dismisses "+ev.Def.id);
    er.Step(new Point(0,0),false);Check(er.State==RunState.Running,"no instant reopen");
    er.Pos=new Point(0,0);er.Step(new Point(0,0),false);EcoEnter(er,ev);
    Check(er.ConfirmEncounter()&&!er.ConfirmEncounter()&&ev.Active&&er.Enemies.Count==(ev.Def.id=="invasion"?6:3),"single activation and budget "+ev.Def.id);
    if(ev.Def.id=="caravan"){er.Enemies.Clear();er.Pos=new Point(0,0);EcoAdvance(er,120);Check(ev.Progress==0,"caravan progress outside circle frozen");er.Pos=ev.Site.Pos;EcoAdvance(er,910);}
    else if(ev.Def.id=="salvage"){foreach(var fragment in ev.Fragments.ToArray()){er.Pos=fragment;EcoAdvance(er,1);}}
    else EcoSlay(er,ev);
    Check(ev.Complete&&!ev.Active&&!ev.Failed&&er.EventMarks==10&&er.EncountersWon==1&&er.Loot.Valid(data)&&er.Loot.MaterialCount>=2,"single completed objective reward "+ev.Def.id);
    EcoAdvance(er,10);Check(er.EventMarks==10,"no repeated reward "+ev.Def.id);
}
Check(ecoIds.SetEquals(new[]{"invasion","caravan","salvage"}),"all three seeded objective types exercised");
var ecoCurse=EcoFixture(71881);EcoAdvance(ecoCurse,3610);Check(ecoCurse.Encounters.Count==2&&(ecoCurse.Encounters[0].Site.Pos-ecoCurse.Encounters[1].Site.Pos).Len>200,"two distinct sites at 60 seconds");
var ecoCurseSite=ecoCurse.Encounters.Single(e=>e.Def.id=="cursed");EcoEnter(ecoCurse,ecoCurseSite);Check(ecoCurse.ConfirmEncounter()&&ecoCurse.Enemies.Count==3&&ecoCurse.Enemies.All(e=>e.Variant!=""&&e.Encounter=="cursed"),"cursed guards are three variants");EcoSlay(ecoCurse,ecoCurseSite);
Check(ecoCurseSite.Complete&&ecoCurse.EventMarks==6&&ecoCurse.VariantKills>=3&&ecoCurse.Loot.Valid(data),"curse completion and variant loot");
var ecoTimeout=EcoFixture(471);EcoAdvance(ecoTimeout,1690);var timeout=ecoTimeout.Encounters[0];EcoEnter(ecoTimeout,timeout);
for(int i=0;i<Run.Cap;i++)ecoTimeout.Spawn("husk",new Point(0,0));Check(!ecoTimeout.ConfirmEncounter()&&!timeout.Site.Used,"cap failure leaves site available");ecoTimeout.Enemies.Clear();
Check(ecoTimeout.ConfirmEncounter(),"retry after cap freed");timeout.Left=.01f;ecoTimeout.Pos=new Point(0,0);EcoAdvance(ecoTimeout,2);Check(timeout.Failed&&!timeout.Active&&ecoTimeout.EventMarks==0,"timeout gives no special reward");
var ecoVariants=new Run(data,45,enableExploration:false){Damage=0,RunePower=0,Regen=100,Defense=.75f};
var ecoIron=ecoVariants.Spawn("husk",new Point(120,0),"iron");var ecoFury=ecoVariants.Spawn("wolf",new Point(-120,0),"fury");
Check(Math.Abs(ecoIron.MaxHp/ecoIron.Def.hp-1.65f)<.001&&Math.Abs(ecoFury.AttackDamage/ecoFury.Def.damage-1.35f)<.001&&EcosRules.Speed("fury")==1.3f,"variant physical stats");
var ecoRegen=ecoVariants.Spawn("brute",new Point(250,0),"regen");ecoRegen.Hp=ecoRegen.MaxHp*.5f;ecoRegen.SinceHit=3;float regenStart=ecoRegen.Hp;EcoAdvance(ecoVariants,30);Check(ecoRegen.Hp>regenStart,"regenerating enemy restores actual HP");
var ecoVolatile=new Run(data,28,enableExploration:false){Damage=10000,RunePower=0,Crit=0,Regen=100,Defense=.75f};
var volatileUnit=ecoVolatile.Spawn("husk",new Point(35,0),"volatile");volatileUnit.Hp=.01f;volatileUnit.Recover=100;
for(int j=0;j<90&&ecoVolatile.VariantKills==0;j++)EcoAdvance(ecoVolatile,1);
var volatileZone=ecoVolatile.Hazards.Find(h=>h.Source=="Eco Volátil");
Check(ecoVolatile.VariantKills==1&&volatileZone!=null&&volatileZone.Radius==EcosRules.VolatileRadius&&volatileZone.Left>1,"volatile death creates delayed warning");
var ecoSpider=new Run(data,19,enableExploration:false){Damage=0,RunePower=0,Defense=.75f,Regen=100};
var poisoner=ecoSpider.Spawn("spider",new Point(120,0));poisoner.Recover=0;poisoner.BreakLock=100;EcoAdvance(ecoSpider,2);Check(poisoner.Wind>0&&poisoner.AttackRadius==EcosRules.VenomRadius,"venom telegraph locks radius");EcoAdvance(ecoSpider,45);Check(ecoSpider.Hazards.Any(h=>h.Element=="venom"&&h.Radius==EcosRules.VenomRadius),"venom hazard uses exact warning radius");
var ecoBoss=new Run(data,19,enableExploration:false){Damage=0,RunePower=0,Defense=.75f,Regen=100};var seals=ecoBoss.Spawn("boss",new Point(100,0));seals.Phase=3;seals.Hp=seals.MaxHp*.2f;seals.NextPattern=3;seals.Recover=0;seals.BreakLock=100;EcoAdvance(ecoBoss,2);
Check(seals.Pattern==3&&seals.Wind>0,"phase three seal windup");var sealCenters=Enumerable.Range(0,3).Select(j=>EcosRules.BossSeal(seals.Target,seals.Aim,j)).ToArray();EcoAdvance(ecoBoss,45);
Check(sealCenters.All(c=>ecoBoss.Hazards.Exists(h=>(h.Pos-c).Len<.01f&&h.Radius==EcosRules.BossSealRadius)),"three staggered seal zones match geometry");
string ecoDir=Path.Combine(Path.GetTempPath(),"ermo-ecos-"+Guid.NewGuid().ToString("N"));Directory.CreateDirectory(ecoDir);
try{var ecoProfile=new ProfileStore(Path.Combine(ecoDir,"profile"),data,p=>JsonSerializer.Serialize(p,opts),j=>JsonSerializer.Deserialize<ProfileData>(j,opts));
    Check(ecoProfile.Settle("eco",false,false,0,90,0,0,false,"",eventMarks:16)&&ecoProfile.State.marks==16,"full event reward persists");
    Check(ecoProfile.Settle("eco",false,false,0,90,0,0,false,"",eventMarks:16)&&ecoProfile.State.marks==16,"event receipt idempotent");
    Check(ecoProfile.Settle("abandoned-eco",false,true,0,90,0,0,false,"",eventMarks:16)&&ecoProfile.State.marks==16,"abandon discards marks");
    Check(!ecoProfile.Settle("invalid-eco",false,false,0,90,0,0,false,"",eventMarks:17),"invalid event reward rejected");
}finally{Directory.Delete(ecoDir,true);}

// 2.1-unity.8 — real clues, irreversible council, settlements and v3 preservation.
Check(CampaignRules.ContentValid(data)&&data.chronicle.id=="lament"&&data.chronicle.tracksReward==7,"campaign canonical data");
Check(new[]{0,9,10,29,30,59,60,100}.Select(CampaignRules.Rank).SequenceEqual(new[]{0,0,1,1,2,2,3,3}),"canonical faction rank thresholds");
for(int cs=1;cs<=24;cs++){
    var walk=new Run(data,cs*1103,enableCampaign:true);
    var clueSites=walk.Sites.Where(z=>z.Kind=="clue").ToArray();
    Check(clueSites.Length==3&&clueSites.All(z=>walk.Map.Free(z.Pos,35)&&ForestMap.Trail(z.Pos))&&clueSites.Select(z=>z.Id).Distinct().Count()==3,"three reachable trail clues seed "+cs);
}
var campaignRun=new Run(data,11,storyChoice:"mercy",enableCampaign:true);
var trailClue=campaignRun.Sites.Single(z=>z.Id=="ledger");
campaignRun.Pos=trailClue.Pos;campaignRun.Step(new Point(0,0),false);int evidenceTick=campaignRun.Tick;
Check(campaignRun.State==RunState.Evidence&&campaignRun.PendingClue.id=="ledger","clue opens its own narrative scene");
campaignRun.Step(new Point(1,0),true);Check(campaignRun.Tick==evidenceTick&&!campaignRun.ConfirmClue("stake")&&campaignRun.Clues.Count==0,"evidence freezes and rejects another ID");
Check(campaignRun.DismissSite()&&campaignRun.Clues.Count==0&&!trailClue.Used,"defer evidence changes no facts");
campaignRun.Step(new Point(0,0),false);Check(campaignRun.State==RunState.Running,"defer does not instantly reopen");
campaignRun.Pos=new Point(0,0);campaignRun.Step(new Point(0,0),false);campaignRun.Pos=trailClue.Pos;campaignRun.Step(new Point(0,0),false);
Check(campaignRun.State==RunState.Evidence&&campaignRun.ConfirmClue("ledger")&&!campaignRun.ConfirmClue("ledger")&&campaignRun.Clues.SequenceEqual(new[]{"ledger"}),"revisit and record unique clue");
Check(campaignRun.Campaign.clues.Length==0,"run evidence not silently persisted");
foreach(var q in campaignRun.Sites.Where(z=>z.Kind=="clue"&&!z.Used).ToArray()){campaignRun.Pos=q.Pos;campaignRun.Step(new Point(0,0),false);Check(campaignRun.PendingClue?.id==q.Id&&campaignRun.ConfirmClue(q.Id),"collect actual scene "+q.Id);}
Check(campaignRun.Clues.Count==3,"run evidence three unique clues");
string campaignDir=Path.Combine(Path.GetTempPath(),"ermo-campaign-"+Guid.NewGuid().ToString("N"));Directory.CreateDirectory(campaignDir);
try{
    var campaignPath=Path.Combine(campaignDir,"p4");ProfileStore OpenCampaign(string priorPath=null)=>new ProfileStore(campaignPath,data,p=>JsonSerializer.Serialize(p,opts),j=>JsonSerializer.Deserialize<ProfileData>(j,opts),priorPath);
    var journal=OpenCampaign();
    Check(journal.State.schema==8&&journal.State.campaign.Stage==0&&!journal.ChooseFaction("iron")&&!journal.Build("forge"),"fresh campaign gates all durable choices");
    Check(!journal.Settle("bad-evidence",false,false,0,20,0,0,false,"",clues:new[]{"bogus"})&&!journal.Settle("repeat-evidence",false,false,0,20,0,0,false,"",clues:new[]{"ledger","ledger"}),"invalid run evidence rejected");
    Check(journal.Settle("abandon-evidence",false,true,0,20,0,0,false,"",clues:campaignRun.Clues.ToArray())&&journal.State.campaign.clues.Length==0,"abandon cannot persist evidence");
    Check(journal.Settle("evidence-one",false,false,0,20,0,0,false,"",clues:new[]{"ledger"})&&journal.State.campaign.clues.Length==1&&journal.State.marks==0,"defeat carries knowledge without victory");
    Check(journal.Settle("evidence-two",false,false,0,20,0,0,false,"",clues:new[]{"ledger","seal","stake"})&&journal.State.campaign.Stage==1&&journal.State.marks==7,"first quest completes once across runs");
    int chapterRevision=journal.State.revision;Check(journal.Settle("evidence-two",false,false,0,20,0,0,false,"",clues:new[]{"ledger","seal","stake"})&&journal.State.revision==chapterRevision&&journal.State.marks==7,"receipt retry cannot repeat chapter reward");
    Check(journal.Settle("evidence-repeat",false,false,0,20,0,0,false,"",clues:new[]{"ledger"})&&journal.State.marks==7,"previous clue never awards again");
    var noCluesRun=new Run(data,11,equipped:journal.State,enableCampaign:true);Check(!noCluesRun.Sites.Any(z=>z.Kind=="clue"),"recorded clues no longer spawn");
    Check(!journal.ChooseFaction("nope")&&journal.ChooseFaction("ash")&&!journal.ChooseFaction("iron")&&journal.State.campaign.Stage==2&&journal.State.campaign.reputation==10,"single permanent allegiance and starting rank");
    var councilBase=new Run(data,11,equipped:new ProfileData());var councilBuff=new Run(data,11,equipped:journal.State);
    Check(councilBuff.MaxHp==councilBase.MaxHp+8&&Math.Abs(councilBuff.Regen-councilBase.Regen-.2f)<.0001f,"ash faction modifies actual stats");
    Check(journal.Settle("no-proof",false,false,0,20,0,0,false,"",clues:new string[0])&&!journal.State.campaign.vigilProven,"ordinary defeat not proof");
    Check(journal.Settle("abandon-proof",false,true,0,70,0,0,false,"",eventMarks:10,clues:new string[0])&&!journal.State.campaign.vigilProven&&journal.State.campaign.reputation==10,"abandon excludes reputation and proof");
    Check(journal.Settle("proof",false,false,0,70,0,0,false,"",eventMarks:10,clues:new string[0])&&journal.State.campaign.Stage==3&&journal.State.marks==25&&journal.State.campaign.reputation==13,"completed Eco unlocks proof even on defeat");
    Check(journal.Settle("proof-second",false,false,0,70,0,0,false,"",eventMarks:6,clues:new string[0])&&journal.State.marks==31&&journal.State.campaign.reputation==16,"proof bonus cannot repeat");
    Check(journal.Settle("forest-victory",true,false,0,210,0,0,false,"",clues:new string[0])&&journal.State.campaign.reputation==24,"home faction territory victory grants eight");
    Check(journal.Commit(p=>{Array.Find(p.materials,m=>m.id=="resin").count=0;return true;}),"test empties building material");
    Check(!journal.Build("forge"),"building insufficient material rejects");
    Check(journal.Commit(p=>{p.marks=1000;foreach(var mat in p.materials)mat.count=30;return true;}),"test grants materials");
    foreach(var b in data.buildings){
        for(int level=1;level<=3;level++){var quote=CampaignRules.Quote(data,journal.State,b.id);int preMarks=journal.State.marks,preMaterial=Arsenal.Quantity(journal.State,b.mat);
            Check(quote.marks==b.@base+level*5+(level-1)*4&&quote.count==level+1&&journal.Build(b.id)&&journal.State.campaign.Level(b.id)==level&&journal.State.marks==preMarks-quote.marks&&Arsenal.Quantity(journal.State,b.mat)==preMaterial-quote.count,"canonical debit "+b.id+" "+level);}
        Check(!journal.Build(b.id),"building cap "+b.id);
    }
    Check(journal.State.campaign.TotalLevels==15&&journal.State.campaign.Stage==4&&OpenCampaign().State.campaign.TotalLevels==15,"chapter completed and building state reloads");
    var builtRun=new Run(data,11,equipped:journal.State);Check(builtRun.Damage==councilBase.Damage+9&&builtRun.MaxHp==councilBase.MaxHp+32&&builtRun.RunePower==councilBase.RunePower+18&&builtRun.Potions==councilBase.Potions+2&&builtRun.Magnet==councilBase.Magnet+36&&Math.Abs(builtRun.Defense-councilBase.Defense-.075f)<.0001f,"all five constructions apply true next-run bonuses");
    var copyCampaign=journal.State.Copy();copyCampaign.campaign.buildings[0].level=99;Check(!copyCampaign.Valid(data)&&journal.State.campaign.Level("forge")==3,"deep campaign copy and invalid building validation");
    for(int i=0;i<20;i++)Check(journal.Settle("rep-"+i,true,false,0,210,0,0,false,"",eventMarks:16,clues:new string[0]),"rep increment "+i);
    Check(journal.State.campaign.reputation==100&&CampaignRules.Rank(journal.State.campaign.reputation)==3,"reputation bounded at 100");
    // Verify v3 migration retains existing equipment, mastery, oils and receipt history.
    string previousPath=Path.Combine(campaignDir,"old3"),newPath=Path.Combine(campaignDir,"new4");
    var oldCampaign=collection.Copy();oldCampaign.schema=3;oldCampaign.revision=70;oldCampaign.marks=142;oldCampaign.runs=8;oldCampaign.wins=3;oldCampaign.receipts=new[]{"old-receipt"};
    oldCampaign.mastery=new[]{new MasteryEntry{weapon="blade",xp=12,nodes=new[]{"root"}}};
    string oldPayload=JsonSerializer.Serialize(oldCampaign,opts);string oldHash=Convert.ToHexString(System.Security.Cryptography.SHA256.HashData(System.Text.Encoding.UTF8.GetBytes(oldPayload))).ToLowerInvariant();
    File.WriteAllText(previousPath,"ERMO-UNITY-PROFILE/1\n"+oldHash+"\n"+oldPayload);var oldBytes=File.ReadAllBytes(previousPath);
    var restoredCampaign=new ProfileStore(newPath,data,p=>JsonSerializer.Serialize(p,opts),j=>JsonSerializer.Deserialize<ProfileData>(j,opts),previousPath);
    Check(restoredCampaign.CanWrite&&restoredCampaign.State.schema==8&&restoredCampaign.State.revision==70&&restoredCampaign.State.marks==142&&restoredCampaign.State.gear.Length==oldCampaign.gear.Length&&AncestralForge.Mastery(restoredCampaign.State,"blade").xp==12&&restoredCampaign.State.receipts.Contains("old-receipt")&&restoredCampaign.State.campaign.Stage==0&&!File.Exists(newPath),"v3 migration preserves progression without retroactive campaign");
    Check(restoredCampaign.Settle("new-receipt",false,false,0,23,0,0,false,"",clues:new[]{"ledger"})&&File.ReadAllBytes(previousPath).SequenceEqual(oldBytes)&&File.Exists(newPath),"v4 commit leaves v3 byte-exact");
}finally{Directory.Delete(campaignDir,true);}
foreach(string factionId in new[]{"iron","ash","veil"}){
    var pledged=new ProfileData();pledged.campaign.clues=data.clues.Select(q=>q.id).ToArray();pledged.campaign.faction=factionId;pledged.campaign.reputation=60;
    var full=new Run(data,11,equipped:pledged);var neutral=new Run(data,11,equipped:new ProfileData());
    var f=CampaignRules.Faction(data,factionId);Check(pledged.Valid(data)&&Math.Abs(full.Damage-neutral.Damage-f.stats.damage*3)<.001f&&Math.Abs(full.MaxHp-neutral.MaxHp-f.stats.maxhp*3)<.001f&&Math.Abs(full.RunePower-neutral.RunePower-f.stats.runePower*3)<.001f&&Math.Abs(full.AbilityCut-neutral.AbilityCut-f.stats.abilityCut*3)<.001f&&Math.Abs(full.Defense-neutral.Defense-f.stats.defense*3)<.001f,"actual rank three bonuses "+factionId);
}

// 2.1-unity.11 — second region, ice, unique boss, canonical chain and v4 migration.
var winterContent=data.ForRegion("frost");
Check(WinterRules.ContentValid(data)&&winterContent.regionId=="frost"&&winterContent.duration==250&&winterContent.reward==20&&winterContent.bossId=="frostboss"&&data.regionId=="forest"&&data.duration==210,"region selection is isolated and canonical");
Check(winterContent.waves.Select(w=>w.id).SequenceEqual(new[]{"frostling","snowhound","shade","knight"}),"canonical winter roster");
Check(Array.Find(data.enemies,e=>e.id=="frostboss").hp==1840&&Array.Find(data.enemies,e=>e.id=="frostling").fire==1.7f&&Array.Find(data.enemies,e=>e.id=="snowhound").fire==1.55f,"winter stats and fire weaknesses");
for(int w9=1;w9<=24;w9++){
    var winterMap=new ForestMap(w9*16777,"frost");var winterTwin=new ForestMap(w9*16777,"frost");
    Check(winterMap.Props.Count<=144&&winterMap.Props.Count(p=>p.Radius>0)<=58&&winterMap.Free(new Point(0,0),35)&&EcoReach(winterMap),"winter reach and cap seed "+w9);
    Check(winterMap.Props.Select(p=>(p.Id,p.Pos.X,p.Pos.Y,p.Radius)).SequenceEqual(winterTwin.Props.Select(p=>(p.Id,p.Pos.X,p.Pos.Y,p.Radius))),"winter deterministic seed "+w9);
    Check(WinterRules.Patches.All(p=>winterMap.Free(p,35)&&WinterRules.OnIce(p))&&winterMap.Free(WinterRules.CachePos,35)&&Enumerable.Range(-19,39).All(i=>winterMap.Free(new Point(i*100,winterMap.RouteY(i*100)),35)),"winter ice cache and passage seed "+w9);
}
var winterIceRun=new Run(winterContent,71,enableExploration:false);
winterIceRun.Pos=WinterRules.Patches[0];var iceOrigin=winterIceRun.Pos;winterIceRun.Step(new Point(1,0),false);
Check(winterIceRun.OnIce&&Math.Abs((winterIceRun.Pos-iceOrigin).Len-winterIceRun.Speed*Run.Dt*.78f)<.001f,"ice slows walking 22 percent");
var winterRoadRun=new Run(winterContent,71,enableExploration:false);winterRoadRun.Step(new Point(1,0),false);
Check(!winterRoadRun.OnIce&&Math.Abs(winterRoadRun.Pos.Len-winterRoadRun.Speed*Run.Dt)<.001f,"normal passage full speed");
iceOrigin=winterIceRun.Pos;winterIceRun.Step(new Point(1,0),true);Check(Math.Abs((winterIceRun.Pos-iceOrigin).Len-winterIceRun.Speed*Run.Dt*3.3f)<.001f,"dodge unaffected by ice");
Check(!WinterRules.OnIce(WinterRules.Patches[0]+new Point(143,0))&&WinterRules.OnIce(WinterRules.Patches[0]+new Point(141,0)),"ice footprint exact boundary");
var winterStoryRun=new Run(winterContent,82,storyChoice:"mercy",enableCampaign:true);
Check(winterStoryRun.Sites.Count==1&&winterStoryRun.Sites[0].Id=="winterCache"&&!winterStoryRun.Sites.Any(s=>s.Kind=="story"||s.Kind=="secret"),"winter does not spawn forest secrets");
winterStoryRun.Pos=winterStoryRun.Sites[0].Pos;winterStoryRun.Step(new Point(0,0),false);int winterEvidenceTick=winterStoryRun.Tick;
Check(winterStoryRun.State==RunState.Evidence&&winterStoryRun.PendingClue.id=="winterCache","buried shelter opens evidence");
winterStoryRun.Step(new Point(1,0),true);Check(winterStoryRun.Tick==winterEvidenceTick&&!winterStoryRun.ConfirmClue("ledger")&&winterStoryRun.ConfirmClue("winterCache")&&!winterStoryRun.ConfirmClue("winterCache")&&winterStoryRun.WinterCacheFound&&winterStoryRun.Clues.Count==0,"shelter unique paused report");
var winterFight=new Run(winterContent,111,enableExploration:false){Damage=9999,RunePower=9999,Defense=.75f,Regen=100};
foreach(var wk in new[]{"frostling","snowhound","shade"}){var wfoe=winterFight.Spawn(wk,new Point(50,0));wfoe.Hp=1;wfoe.Recover=100;}
for(int wi=0;wi<28;wi++){if(winterFight.State==RunState.Upgrade)winterFight.Choose(winterFight.Choices[0].id);winterFight.Step(new Point(0,0),false);}
Check(winterFight.Kills==3&&winterFight.WinterKills==2&&winterFight.Loot.Gear.All(g=>WinterRules.LootPool.Contains(g.template)),"only target glass creatures count in actual combat");
var winterBossRun=new Run(winterContent,91,enableExploration:false){Damage=0,RunePower=0,Defense=.75f,Regen=100};var winterBoss=winterBossRun.Spawn("frostboss",new Point(150,0));
winterBoss.Phase=3;winterBoss.Hp=winterBoss.MaxHp*.2f;winterBoss.BreakLock=100;winterBoss.Recover=0;winterBoss.NextPattern=0;
winterBossRun.Step(new Point(0,0),false);
Check(winterBoss.Boss&&winterBoss.Wind>0&&winterBoss.Pattern==0&&Run.BossVolleyCount(winterBoss)==9&&Run.BossProjectileReach(winterBoss)==696,"frost boss phase three volley telegraph");
for(int wi=0;wi<90&&winterBoss.Wind>0;wi++)winterBossRun.Step(new Point(0,0),false);
var winterVolley=winterBossRun.Shots.Where(s=>s.Owner==winterBoss.Uid).ToArray();
Check(winterVolley.Length==9&&winterVolley.All(s=>Math.Abs(s.Vel.Len-290)<.01f)&&winterVolley.Select((s,i)=>(s.Vel.Unit-Run.BossVolleyAim(winterBoss,i)).Len<.001f).All(x=>x),"frost projectile geometry matches telegraph");
winterBossRun.Shots.Clear();winterBoss.Wind=Run.Dt*.5f;winterBoss.Pattern=3;winterBoss.Aim=new Point(1,0);winterBoss.Target=new Point(0,0);winterBossRun.Step(new Point(0,0),false);
var winterCrystals=winterBossRun.Hazards.Where(h=>h.Owner==winterBoss.Uid).ToArray();
Check(winterCrystals.Length==3&&winterCrystals.Select((h,i)=>(h.Pos-WinterRules.Crystal(winterBoss.Target,winterBoss.Aim,i)).Len<.001f&&h.Radius==WinterRules.CrystalRadius).All(x=>x)&&winterCrystals[0].Left<winterCrystals[1].Left&&winterCrystals[1].Left<winterCrystals[2].Left,"three staggered crystals match warning footprints");
var winterWinRun=new Run(winterContent,19,enableExploration:false){Damage=9999,RunePower=9999,Defense=.75f,Regen=100};var winterVictim=winterWinRun.Spawn("frostboss",new Point(50,0));winterVictim.Hp=1;winterVictim.Recover=100;
for(int wi=0;wi<30&&winterWinRun.State!=RunState.Won;wi++){if(winterWinRun.State==RunState.Upgrade)winterWinRun.Choose(winterWinRun.Choices[0].id);winterWinRun.Step(new Point(0,0),false);}
Check(winterWinRun.State==RunState.Won&&winterWinRun.Loot.Gear.Count==1&&WinterRules.LootPool.Contains(winterWinRun.Loot.Gear[0].template),"regional boss victory and guaranteed equipment");
string winterTestDir=Path.Combine(Path.GetTempPath(),"ermo-winter-"+Guid.NewGuid().ToString("N"));Directory.CreateDirectory(winterTestDir);
try{
    string winterOldPath=Path.Combine(winterTestDir,"p4"),winterNewPath=Path.Combine(winterTestDir,"p5");
    ProfileStore WinterOpen(string destination,string previous=null)=>new ProfileStore(destination,data,p=>JsonSerializer.Serialize(p,opts),j=>JsonSerializer.Deserialize<ProfileData>(j,opts),previous);
    var winterLocked=WinterOpen(Path.Combine(winterTestDir,"locked"));Check(!WinterRules.Open(winterLocked.State.campaign)&&!winterLocked.Settle("locked",true,false,14,250,0,0,false,"",region:"frost",winterKills:14),"reject locked contract report");
    var winterLegacy=new ProfileData{schema=4,runs=4,wins=1,marks=30,revision=22,receipts=new[]{"prior4"}};
    winterLegacy.campaign.clues=data.clues.Select(x=>x.id).ToArray();winterLegacy.campaign.faction="veil";winterLegacy.campaign.reputation=30;winterLegacy.campaign.vigilProven=true;winterLegacy.campaign.buildings=new[]{new BuildingLevel{id="forge",level=1}};
    string winterPayload=JsonSerializer.Serialize(winterLegacy,opts);string winterHash=Convert.ToHexString(System.Security.Cryptography.SHA256.HashData(System.Text.Encoding.UTF8.GetBytes(winterPayload))).ToLowerInvariant();
    File.WriteAllText(winterOldPath,"ERMO-UNITY-PROFILE/1\n"+winterHash+"\n"+winterPayload);byte[] winterLegacyBytes=File.ReadAllBytes(winterOldPath);
    var winterJournal=WinterOpen(winterNewPath,winterOldPath);
    Check(winterJournal.CanWrite&&winterJournal.State.schema==8&&winterJournal.State.revision==22&&winterJournal.State.campaign.Stage==4&&WinterRules.Open(winterJournal.State.campaign)&&winterJournal.State.campaign.faction=="veil"&&winterJournal.State.campaign.Level("forge")==1&&winterJournal.State.receipts.Contains("prior4")&&!File.Exists(winterNewPath),"v4 campaign and unlock preserved");
    Check(!winterJournal.Settle("bad-frost",false,false,2,20,0,0,false,"",region:"frost",winterKills:3)&&!winterJournal.Settle("bad-region",false,false,2,20,0,0,false,"",region:"crypt")&&!winterJournal.Settle("bad-forest",false,false,2,20,0,0,false,"",winterKills:2)&&!winterJournal.Settle("bad-chest",false,false,2,20,1,0,false,"",region:"frost"),"cross-region report validation");
    Check(winterJournal.Settle("leave-winter",false,true,9,90,0,0,false,"",region:"frost",winterKills:9,winterCache:true)&&winterJournal.State.campaign.winterKills==0&&!winterJournal.State.campaign.winterCache&&winterJournal.State.marks==30,"abandon does not register glass or shelter");
    Check(winterJournal.Settle("glass-part",false,false,8,70,0,0,false,"",region:"frost",winterKills:8,winterCache:true)&&winterJournal.State.campaign.winterKills==8&&winterJournal.State.campaign.winterCache&&winterJournal.State.marks==34&&Arsenal.Quantity(winterJournal.State,"salt")==6,"defeat records partial objective and one-time shelter");
    var noShelter=new Run(winterContent,44,equipped:winterJournal.State,enableCampaign:true);Check(!noShelter.Sites.Any(s=>s.Id=="winterCache"),"recorded shelter no longer spawns");
    Check(winterJournal.Settle("glass-finish",true,false,6,250,0,0,false,"",region:"frost",winterKills:6,winterCache:true)&&winterJournal.State.campaign.winterKills==14&&winterJournal.State.campaign.heartCleared&&winterJournal.State.campaign.winterWins==1&&winterJournal.State.marks==80&&winterJournal.State.campaign.reputation==38&&Arsenal.Get(winterJournal.State,"spear")?.rarity=="rare"&&Arsenal.Get(winterJournal.State,"mantle")?.rarity=="epic","two canonical quest rewards and regional reputation in one victory");
    int winterRevision=winterJournal.State.revision;Check(winterJournal.Settle("glass-finish",true,false,6,250,0,0,false,"",region:"frost",winterKills:6)&&winterJournal.State.revision==winterRevision&&winterJournal.State.marks==80,"retry cannot repeat winter rewards");
    Check(winterJournal.Settle("again",true,false,20,250,0,0,false,"",region:"frost",winterKills:20,winterCache:true)&&winterJournal.State.marks==100&&winterJournal.State.campaign.winterWins==2&&winterJournal.State.campaign.winterKills==14,"subsequent victory gives contract only");
    Check(WinterRules.Stage(WinterOpen(winterNewPath).State.campaign)==3&&File.ReadAllBytes(winterOldPath).SequenceEqual(winterLegacyBytes),"persistent winter progression and byte-exact v4");
}finally{Directory.Delete(winterTestDir,true);}
// Whole-run natural smoke: real gear and faction bonuses, no boosted defense or damage.
foreach(int winterSeed in new[]{17,47}){
    var winterP=new ProfileData();winterP.campaign.clues=data.clues.Select(x=>x.id).ToArray();winterP.campaign.faction="ash";winterP.campaign.reputation=10;winterP.campaign.vigilProven=true;winterP.campaign.buildings=new[]{new BuildingLevel{id="forge",level=1}};
    var winterNatural=new Run(winterContent,winterSeed,equipped:winterP,enableCampaign:true);
    bool winterBounded=true;int nextUpgrade=0;
    for(int frame9=0;frame9<60*300&&winterNatural.State!=RunState.Won&&winterNatural.State!=RunState.Lost;frame9++){
        if(winterNatural.State==RunState.Upgrade){var take=winterNatural.Choices.FirstOrDefault(u=>u.id=="regen"||u.id=="vigor")??winterNatural.Choices[nextUpgrade++%winterNatural.Choices.Count];winterNatural.Choose(take.id);}
        if(winterNatural.State==RunState.Evidence){winterNatural.ConfirmClue(winterNatural.PendingClue.id);}
        if(winterNatural.State==RunState.Encounter)winterNatural.DismissSite();
        float angle9=frame9*.012f;winterNatural.Step(new Point((float)Math.Cos(angle9),(float)Math.Sin(angle9)),frame9%180==0);
        if(frame9%120==0)winterBounded&=winterNatural.Map.Free(winterNatural.Pos,18)&&winterNatural.Enemies.Count<=Run.Cap&&winterNatural.Shots.Count<=128&&winterNatural.Hazards.Count<=64;
    }
    Check(winterBounded&&winterNatural.Tick>60&&winterNatural.WinterKills<=winterNatural.Kills,"winter natural run bounds seed "+winterSeed);
    Console.WriteLine($"WINTER TRACE seed={winterSeed} state={winterNatural.State} seconds={winterNatural.Time:F2} kills={winterNatural.Kills} glass={winterNatural.WinterKills} hp={winterNatural.Hp:F2}");
}
// Archive: geometry, seal gates, trap timing, curses and atomic migration / exclusivity.
var cryptData=data.ForRegion("crypt");
Check(CryptRules.ContentValid(data)&&cryptData.duration==0&&cryptData.reward==19&&cryptData.bossId=="cryptwarden"&&data.regionId=="forest","crypt canonical contract and isolated selection");
for(int seed10=1;seed10<=24;seed10++){
    var map10=new ForestMap(seed10*9871,"crypt");var twin10=new ForestMap(seed10*9871,"crypt");
    Check(map10.Props.Count==twin10.Props.Count&&map10.Props.Select(p=>(p.Id,p.Pos.X,p.Pos.Y)).SequenceEqual(twin10.Props.Select(p=>(p.Id,p.Pos.X,p.Pos.Y))),"crypt deterministic decor "+seed10);
    Check(CryptRules.Rooms.All(p=>map10.Free(p,35))&&map10.Clear(CryptRules.Rooms[1],CryptRules.Rooms[2],36),"crypt central spine free "+seed10);
    Check(new[]{(1,3),(1,5),(2,4),(2,6)}.All(pair=>map10.Clear(CryptRules.Rooms[pair.Item1],CryptRules.Rooms[pair.Item2],36)),"crypt branch connectivity "+seed10);
    Check(!map10.Free(new Point(500,400),18)&&!map10.Clear(new Point(0,0),CryptRules.Rooms[3],18)&&map10.Move(new Point(0,250),new Point(0,300),18).Y<=282.01f,"crypt walls block movement and line of sight "+seed10);
}
var cryptGate=new Run(cryptData,13,enableExploration:false){Damage=10000,RunePower=10000,Defense=.75f,Regen=20};
cryptGate.Pos=CryptRules.BossRoom;cryptGate.Step(new Point(0,0),false);
Check(!cryptGate.Enemies.Any(e=>e.Boss)&&cryptGate.CryptSeals==0,"boss gated by all three seals");
for(int sealIndex10=0;sealIndex10<3;sealIndex10++){
    cryptGate.Pos=CryptRules.Seals[sealIndex10];cryptGate.Step(new Point(0,0),false);
    Check(cryptGate.ActiveSeal==sealIndex10&&cryptGate.SealRemaining==6&&cryptGate.Enemies.Count(e=>e.Encounter=="seal-"+sealIndex10)==6,"seal launches six guards "+sealIndex10);
    foreach(var e in cryptGate.Enemies){e.Pos=cryptGate.Pos+new Point(45,0);e.Hp=1;e.Recover=100;}
    for(int f10=0;f10<1200&&cryptGate.CryptSeals<=sealIndex10;f10++){if(cryptGate.State==RunState.Upgrade)cryptGate.Choose(cryptGate.Choices[0].id);cryptGate.Step(new Point(0,0),false);}
    Check(cryptGate.CryptSeals==sealIndex10+1&&cryptGate.Sites[sealIndex10].Used,"seal completes after guard deaths "+sealIndex10);
}
cryptGate.Pos=CryptRules.BossRoom;
for(int f10=0;f10<60&&!cryptGate.Enemies.Any(e=>e.Boss);f10++){if(cryptGate.State==RunState.Upgrade)cryptGate.Choose(cryptGate.Choices[0].id);cryptGate.Step(new Point(0,0),false);}
Check(cryptGate.Enemies.Any(e=>e.Boss&&e.Def.id=="cryptwarden"),"crypt boss activates at last chamber");
var cryptVictim=cryptGate.Enemies.Find(e=>e.Boss);cryptVictim.Pos=cryptGate.Pos+new Point(45,0);cryptVictim.Hp=1;cryptVictim.Recover=100;
for(int f10=0;f10<1200&&cryptGate.State!=RunState.Won;f10++){if(cryptGate.State==RunState.Upgrade)cryptGate.Choose(cryptGate.Choices[0].id);cryptGate.Step(new Point(0,0),false);}
Check(cryptGate.State==RunState.Won&&cryptGate.Loot.Valid(data)&&cryptGate.Loot.Gear.All(g=>CryptRules.LootPool.Contains(g.template)),"defeating boss after seals wins and gives only regional loot");
var trap10=new Run(cryptData,19,enableExploration:false){Pos=CryptRules.Traps[1],Damage=0,RunePower=0};
trap10.Step(new Point(0,0),false);float trapHp=trap10.Hp;Check(trap10.Hazards.Count==1&&trap10.Hazards[0].Radius==CryptRules.TrapRadius&&trap10.Hp==trapHp,"trap warns before damage");
for(int f10=0;f10<80;f10++)trap10.Step(new Point(0,0),false);
Check(trap10.Hp<trapHp&&trap10.LastThreat=="Laje de ossos"&&trap10.Hazards.Count==0,"trap damages once then cools");
var flee10=new Run(cryptData,19,enableExploration:false){Pos=CryptRules.Traps[1],Damage=0,RunePower=0};flee10.Step(new Point(0,0),false);
for(int f10=0;f10<80;f10++)flee10.Step(new Point(0,-1),f10==0);
Check(flee10.Hp==flee10.MaxHp&&flee10.Hazards.Count==0,"trap can be escaped");
var spell10=new Run(cryptData,19,enableExploration:false){Damage=0,RunePower=0,Defense=.75f,Regen=100};
var scribe10=spell10.Spawn("scribe",new Point(210,0));scribe10.Recover=0;scribe10.BreakLock=10;spell10.Step(new Point(0,0),false);
Check(scribe10.Wind>0&&scribe10.AttackRadius==CryptRules.CurseRadius,"scribe casts readable curse");
for(int f10=0;f10<90&&!spell10.Hazards.Any(h=>h.Owner==scribe10.Uid);f10++)spell10.Step(new Point(0,0),false);
Check(spell10.Hazards.Any(h=>h.Owner==scribe10.Uid&&h.Radius==CryptRules.CurseRadius&&h.Element=="arcane"),"scribe curse creates matching hazard");
var boss10=new Run(cryptData,29,enableExploration:false){Damage=0,RunePower=0,Defense=.75f,Regen=100};
var keeper10=boss10.Spawn("cryptwarden",new Point(155,0));keeper10.Hp=keeper10.MaxHp*.2f;keeper10.Phase=3;keeper10.BreakLock=100;keeper10.NextPattern=3;keeper10.Recover=0;
boss10.Step(new Point(0,0),false);
Check(keeper10.Wind>0&&keeper10.Pattern==3&&keeper10.Phase==3,"archive boss third-phase rune warning");
var runePositions10=Enumerable.Range(0,3).Select(j=>CryptRules.BoneRune(keeper10.Target,keeper10.Aim,j)).ToArray();
for(int f10=0;f10<100&&!boss10.Hazards.Any(h=>h.Owner==keeper10.Uid);f10++)boss10.Step(new Point(0,0),false);
var runeHazards10=boss10.Hazards.Where(h=>h.Owner==keeper10.Uid).ToArray();
Check(runeHazards10.Length==3&&runeHazards10.All(h=>h.Radius==CryptRules.BoneRadius)&&runePositions10.All(q=>runeHazards10.Any(h=>(h.Pos-q).Len<.001f))&&runeHazards10.Select(h=>h.Total).Distinct().Count()==3,"archive rune detonation positions and warning geometry agree");
var archiveRun=new Run(cryptData,52,enableCampaign:true);archiveRun.Pos=CryptRules.Cache;archiveRun.Step(new Point(0,0),false);
Check(archiveRun.SecretVisited&&archiveRun.State==RunState.Evidence&&archiveRun.PendingClue.id=="archiveCache"&&archiveRun.ConfirmClue("archiveCache")&&archiveRun.ArchiveCacheFound&&!archiveRun.ConfirmClue("archiveCache"),"secret branch discovered and recorded once");
string archiveDir=Path.Combine(Path.GetTempPath(),"ermo-archive-"+Guid.NewGuid().ToString("N"));Directory.CreateDirectory(archiveDir);
try{
    string old10=Path.Combine(archiveDir,"profile-v5"),new10=Path.Combine(archiveDir,"profile-v6");
    var prior10=new ProfileData{schema=5,runs=5,wins=2,marks=40,revision=71};
    prior10.campaign.clues=data.clues.Select(x=>x.id).ToArray();prior10.campaign.faction="veil";prior10.campaign.reputation=30;prior10.campaign.vigilProven=true;prior10.campaign.buildings=new[]{new BuildingLevel{id="forge",level=1}};prior10.campaign.winterKills=14;prior10.campaign.winterRuns=2;prior10.campaign.winterWins=1;prior10.campaign.heartCleared=true;
    var payload10=JsonSerializer.Serialize(prior10,opts);var hash10=Convert.ToHexString(System.Security.Cryptography.SHA256.HashData(System.Text.Encoding.UTF8.GetBytes(payload10))).ToLowerInvariant();File.WriteAllText(old10,"ERMO-UNITY-PROFILE/1\n"+hash10+"\n"+payload10);var previous10=File.ReadAllBytes(old10);
    ProfileStore ArchiveStore()=>new ProfileStore(new10,data,v=>JsonSerializer.Serialize(v,opts),json=>JsonSerializer.Deserialize<ProfileData>(json,opts),old10);
    var store10=ArchiveStore();
    Check(store10.CanWrite&&store10.State.schema==8&&store10.State.campaign.heartCleared&&store10.State.campaign.winterWins==1&&CryptRules.Open(store10.State.campaign)&&!File.Exists(new10),"v5 migration preserves winter progress");
    Check(!store10.Settle("too-early",true,false,12,120,0,0,false,"",region:"crypt",cryptSeals:2),"cannot settle victory without three seals");
    Check(store10.Settle("abandon10",false,true,12,120,0,0,false,"",region:"crypt",archiveCache:true)&&!store10.State.campaign.archiveCache&&store10.State.marks==40,"archive abandonment discards secret");
    Check(store10.Settle("secret10",false,false,12,120,0,0,false,"",region:"crypt",archiveCache:true)&&store10.State.campaign.archiveCache&&store10.State.marks==45&&Arsenal.Get(store10.State,"archiveVest")?.rarity=="epic","archive secret reward on returned defeat");
    Check(store10.Settle("win10",true,false,24,180,0,0,false,"",region:"crypt",cryptSeals:3)&&store10.State.campaign.archiveCleared&&store10.State.marks==86&&Arsenal.Get(store10.State,"archiveSeal")?.rarity=="legendary"&&store10.State.campaign.reputation==38,"archive win and quest reward plus regional reputation");
    int rev10=store10.State.revision;Check(store10.Settle("win10",true,false,24,180,0,0,false,"",region:"crypt",cryptSeals:3)&&store10.State.revision==rev10&&store10.State.marks==86,"archive receipt idempotent");
    Check(ArchiveStore().State.campaign.archiveCleared&&File.ReadAllBytes(old10).SequenceEqual(previous10),"v5 unchanged byte for byte with v7 archive");
}finally{Directory.Delete(archiveDir,true);}
var synergyProfile=collection.Copy();Arsenal.CreditGear(data,synergyProfile,new GearEntry{template="archiveSeal",rarity="legendary"});synergyProfile.charm="archiveSeal";synergyProfile.weapon="fang";
var synergyRun=new Run(cryptData,30,equipped:synergyProfile,enableExploration:false){Defense=.75f,Regen=100};synergyRun.Levels["chain"]=1;var synergyDummy=synergyRun.Spawn("boneguard",new Point(50,0));synergyDummy.Hp=synergyDummy.MaxHp=100000;synergyDummy.Recover=100000;
for(int f10=0;f10<1800&&synergyRun.ArchiveProcs==0;f10++)synergyRun.Step(new Point(0,0),false);
Check(synergyRun.ArchiveProcs>0&&synergyRun.MarksConsumed>0,"archive seal and chain synergy triggers from marked weapon hit");
var vestProfile=collection.Copy();Arsenal.CreditGear(data,vestProfile,new GearEntry{template="archiveVest",rarity="legendary"});vestProfile.armor="archiveVest";vestProfile.weapon="mace";
var vestRun=new Run(cryptData,31,new[]{"heart","guard"},equipped:vestProfile,enableExploration:false){Defense=.75f,Regen=100};var vestDummy=vestRun.Spawn("boneguard",new Point(45,0));vestDummy.Hp=vestDummy.MaxHp=100000;vestDummy.Recover=100000;
vestRun.Step(new Point(1,0),true);vestRun.Hit(20);
for(int f10=0;f10<90&&vestRun.ArchiveProcs==0;f10++){vestRun.Step(new Point(-1,0),false);if(vestRun.DashLeft<=0){vestRun.Pos=new Point(0,0);vestDummy.Pos=new Point(45,0);}}
Check(vestRun.ArchiveProcs>0&&vestRun.DamageBySkill.ContainsKey("Voto do Inventário"),"archive vest with mace and guard talent triggers riposte pulse");
// Walk actual corridors with a normal progressed build, no fixture HP or damage override. Hold for each seal.
foreach(int seed10 in new[]{25,73}){
    var normal10=collection.Copy();normal10.weapon="runeaxe";normal10.armor="mantle";normal10.charm="ashcharm";normal10.nodes=new[]{"edge","heart","guard"};normal10.earned=5;normal10.campaign.clues=data.clues.Select(x=>x.id).ToArray();normal10.campaign.faction="veil";normal10.campaign.reputation=30;normal10.campaign.vigilProven=true;normal10.campaign.buildings=new[]{new BuildingLevel{id="forge",level=1}};
    var natural10=new Run(cryptData,seed10,normal10.nodes,equipped:normal10,enableCampaign:true);
    int waypoint=0;var route=new[]{CryptRules.Rooms[1],CryptRules.Rooms[3],CryptRules.Rooms[1],CryptRules.Rooms[0],CryptRules.Rooms[2],CryptRules.Rooms[4],CryptRules.Rooms[2],CryptRules.Rooms[6]};
    bool bounded10=true;
    for(int f10=0;f10<60*240&&natural10.State!=RunState.Lost&&natural10.State!=RunState.Won;f10++){
        if(natural10.State==RunState.Upgrade)natural10.Choose((natural10.Choices.FirstOrDefault(x=>x.id=="regen"||x.id=="rune"||x.id=="vigor")??natural10.Choices[0]).id);
        if(natural10.State==RunState.Evidence)natural10.ConfirmClue(natural10.PendingClue.id);
        Point delta10=route[Math.Min(waypoint,route.Length-1)]-natural10.Pos;
        var liveTargets=natural10.Enemies.Where(e=>!e.Dead&&(natural10.ActiveSeal>=0&&e.Encounter=="seal-"+natural10.ActiveSeal||natural10.CryptSeals==3&&e.Boss||waypoint>=4&&(e.Pos-natural10.Pos).Len<270)).OrderBy(e=>(e.Pos-natural10.Pos).Len-(e.Def.id=="scribe"?60:0)).ToArray();
        if(delta10.Len<35&&natural10.ActiveSeal<0&&waypoint<route.Length-1){waypoint++;delta10=route[waypoint]-natural10.Pos;}
        var drive10=delta10.Len<25?new Point(0,0):delta10.Unit;bool evade10=false;
        if(liveTargets.Length>0){var enemy10=liveTargets[0];Point pursuit10=enemy10.Pos-natural10.Pos;
            if(pursuit10.Len>78)drive10=natural10.Map.Clear(natural10.Pos,enemy10.Pos,18)?pursuit10.Unit:(CryptRules.Waypoint(natural10.Pos,enemy10.Pos)-natural10.Pos).Unit;
            else drive10=pursuit10.Unit.Rotate(1.57f)*.35f;
        }
        var danger10=natural10.Hazards.FirstOrDefault(h=>h.Left<.43f&&(natural10.Pos-h.Pos).Len<h.Radius+35);
        if(danger10!=null){var escape10=(natural10.Pos-danger10.Pos).Unit;if(escape10.Len2<.01f)escape10=new Point(1,0);
            if(!natural10.Map.Free(natural10.Pos+escape10*100,18))escape10=escape10.Rotate(1.57f);
            if(!natural10.Map.Free(natural10.Pos+escape10*100,18))escape10=escape10.Rotate(3.14159f);
            drive10=escape10;evade10=natural10.DashClock<=0;
        }
        natural10.Step(drive10,evade10);
        if(f10%120==0)bounded10&=natural10.Map.Free(natural10.Pos,18)&&natural10.Enemies.Count<=Run.Cap&&natural10.Hazards.Count<=64;
    }
    Check(bounded10&&natural10.Tick>60&&natural10.CryptSeals<=3,"natural crypt run bounds "+seed10);
    Console.WriteLine($"CRYPT TRACE seed={seed10} state={natural10.State} seconds={natural10.Time:F2} seals={natural10.CryptSeals} kills={natural10.Kills} hp={natural10.Hp:F2} last={natural10.LastThreat}");
}
// Ruins: fourth contract, deterministic environment, sound counter, story and persistent second arc.
var ruins11=data.ForRegion("ruins");
Check(RuinsRules.ContentValid(data)&&ruins11.duration==225&&ruins11.reward==13&&ruins11.bossId=="bell"&&data.regionId=="forest","ruins content and canonical contract");
Check(ruins11.waves.Select(w=>w.id).SequenceEqual(new[]{"husk","knight","shade","brute","chime","cinderbound"})&&Array.Find(data.enemies,e=>e.id=="bell").hp==1490,"canonical roster plus two authored foes");
foreach(int seed11 in Enumerable.Range(1,24)){
    var m11=new ForestMap(seed11*7919,"ruins");var twin11=new ForestMap(seed11*7919,"ruins");
    Check(m11.Props.Count<=140&&m11.Props.Count(p=>p.Radius>0)<=56&&EcoReach(m11),"ruins connected clearings "+seed11);
    Check(m11.Props.Select(p=>(p.Id,p.Pos.X,p.Pos.Y)).SequenceEqual(twin11.Props.Select(p=>(p.Id,p.Pos.X,p.Pos.Y)))&&RuinsRules.Bells.All(p=>m11.Free(p,35))&&m11.Free(RuinsRules.StoryPos,35),"ruins deterministic safe landmarks "+seed11);
    Check(Enumerable.Range(-19,39).All(i=>m11.Free(new Point(i*100,m11.RouteY(i*100)),35)),"ruins central route "+seed11);
}
var resonance11=new Run(ruins11,11,enableExploration:false){Damage=0,RunePower=0,Pos=RuinsRules.Bells[0]+new Point(72,0)};
resonance11.Step(new Point(0,0),false);
Check(resonance11.Resonances==1&&resonance11.BellCue==1&&resonance11.Hazards.Count==3&&resonance11.Hazards.Select(h=>h.Radius).SequenceEqual(new[]{72f,148f,224f})&&resonance11.Hazards.All(h=>h.Annulus&&h.Source=="Sino rachado"),"three announced environmental rings and audible event");
for(int i11=0;i11<72;i11++)resonance11.Step(new Point(0,0),false);
Check(resonance11.Hp<100&&resonance11.LastThreat=="Sino rachado"&&resonance11.Resonances==1,"first ring damages and cooldown prevents immediate repeat");
var safe11=new Run(ruins11,11,enableExploration:false){Damage=0,RunePower=0,Pos=RuinsRules.Bells[0]};
for(int i11=0;i11<145;i11++)safe11.Step(new Point(0,0),false);
Check(safe11.Hp==100&&safe11.Resonances==1&&safe11.Hazards.All(h=>h.Owner>=0),"resonance safe central pocket");
var chime11=new Run(ruins11,81,enableExploration:false){Damage=0,RunePower=0,Regen=100};
var chanter11=chime11.Spawn("chime",new Point(200,0));chanter11.Recover=0;chanter11.BreakLock=100;
chime11.Step(new Point(0,0),false);Check(chanter11.Wind>0&&chime11.BellCue==1,"chanter has distinct windup and cue");
for(int i11=0;i11<65;i11++)chime11.Step(new Point(0,0),false);
Check(chime11.Hazards.Any(h=>h.Owner==chanter11.Uid&&h.Annulus&&h.Radius==RuinsRules.ChimeRadius&&(h.Pos-chanter11.Target).Len<.001f),"chanter attack uses announced annulus");
var bell11=new Run(ruins11,81,enableExploration:false){Damage=0,RunePower=0,Defense=.75f,Regen=100};
var boss11=bell11.Spawn("bell",new Point(150,0));boss11.Hp=boss11.MaxHp*.2f;boss11.Phase=3;boss11.NextPattern=3;boss11.Recover=0;boss11.BreakLock=100;
bell11.Step(new Point(0,0),false);Check(boss11.Wind>0&&boss11.Pattern==3&&bell11.BellCue==1,"bell boss final resonance pattern");
for(int i11=0;i11<49;i11++)bell11.Step(new Point(0,0),false);
Check(bell11.Hazards.Where(h=>h.Owner==boss11.Uid).Select(h=>h.Radius).SequenceEqual(new[]{72f,148f,224f}),"boss delayed ring geometry matches visual warning");
var story11=new Run(ruins11,22,enableCampaign:true);story11.Pos=RuinsRules.StoryPos;story11.Step(new Point(0,0),false);
Check(story11.State==RunState.Story&&story11.PendingStory.id=="bellstory"&&!story11.ConfirmStory("mercy"),"separate bell story");
int tick11=story11.Tick;story11.Step(new Point(1,0),false);Check(story11.Tick==tick11&&story11.ConfirmStory("ring")&&story11.BellChoiceId=="ring"&&story11.StoryChoiceId==""&&!story11.ConfirmStory("silence"),"story freezes and records one choice");
string dir11=Path.Combine(Path.GetTempPath(),"ermo-ruins-"+Guid.NewGuid().ToString("N"));Directory.CreateDirectory(dir11);
try{
    string v6File11=Path.Combine(dir11,"profile-v6"),v7File11=Path.Combine(dir11,"profile-v7");
    var old11=new ProfileData{schema=6,runs=8,wins=3,marks=100,revision=80};
    old11.campaign.clues=data.clues.Select(x=>x.id).ToArray();old11.campaign.faction="veil";old11.campaign.reputation=38;old11.campaign.vigilProven=true;old11.campaign.buildings=new[]{new BuildingLevel{id="forge",level=1}};old11.campaign.winterKills=14;old11.campaign.winterRuns=2;old11.campaign.winterWins=1;old11.campaign.heartCleared=true;old11.campaign.cryptRuns=2;old11.campaign.cryptWins=1;old11.campaign.archiveCleared=true;old11.campaign.archiveCache=true;
    var opts11=new JsonSerializerOptions{IncludeFields=true};string payload11=JsonSerializer.Serialize(old11,opts11);
    string hash11=Convert.ToHexString(System.Security.Cryptography.SHA256.HashData(System.Text.Encoding.UTF8.GetBytes(payload11))).ToLowerInvariant();File.WriteAllText(v6File11,"ERMO-UNITY-PROFILE/1\n"+hash11+"\n"+payload11);byte[] bytes11=File.ReadAllBytes(v6File11);
    ProfileStore Store11()=>new ProfileStore(v7File11,data,p=>JsonSerializer.Serialize(p,opts11),s=>JsonSerializer.Deserialize<ProfileData>(s,opts11),v6File11);
    var journal11=Store11();Check(journal11.CanWrite&&journal11.State.schema==8&&journal11.State.campaign.archiveCleared&&journal11.State.campaign.archiveCache&&RuinsRules.Open(journal11.State.campaign)&&!File.Exists(v7File11),"v6 migration preserves archive and unlocks ruins");
    Check(!journal11.Settle("wrong11",false,false,5,20,0,0,false,"",region:"forest",ruinsKills:5)&&!journal11.Settle("bad11",false,false,5,20,0,0,false,"",region:"ruins",ruinsKills:6)&&!journal11.Settle("badchoice11",false,false,5,20,0,0,false,"",region:"ruins",bellChoice:"mercy"),"invalid cross-region reports rejected");
    Check(journal11.Settle("abandon11",false,true,12,80,0,0,false,"",region:"ruins",ruinsKills:12,bellChoice:"silence")&&journal11.State.marks==100&&journal11.State.campaign.ruinsKills==0&&journal11.State.campaign.bellChoice=="","abandon discards quest and bell decision");
    Check(journal11.Settle("partial11",false,false,7,70,0,0,false,"",region:"ruins",ruinsKills:7,bellChoice:"ring")&&journal11.State.campaign.ruinsKills==7&&journal11.State.campaign.bellChoice=="ring"&&journal11.State.marks==100,"partial progress and bell choice");
    var withStory11=new Run(data,12,equipped:journal11.State,enableExploration:false);var noStory11=journal11.State.Copy();noStory11.campaign.bellChoice="";var without11=new Run(data,12,equipped:noStory11,enableExploration:false);Check(Math.Abs(withStory11.RunePower-without11.RunePower-8)<.001f,"ring adds eight rune power on future runs");
    noStory11.campaign.bellChoice="silence";var silence11=new Run(data,12,equipped:noStory11,enableExploration:false);Check(Math.Abs(silence11.Regen-without11.Regen-.18f)<.001f,"silence adds regeneration");
    Check(!journal11.Settle("switch11",false,false,3,70,0,0,false,"",region:"ruins",ruinsKills:3,bellChoice:"silence"),"cannot revise settled bell choice");
    Check(journal11.Settle("victory11",true,false,12,225,0,0,false,"",region:"ruins",ruinsKills:5)&&journal11.State.campaign.ruinsCleared&&journal11.State.campaign.ruinsKills==12&&journal11.State.marks==120&&Arsenal.Get(journal11.State,"cinderHeart")?.rarity=="legendary","quest and boss reward once");
    int rev11=journal11.State.revision;Check(journal11.Settle("victory11",true,false,12,225,0,0,false,"",region:"ruins",ruinsKills:5)&&journal11.State.revision==rev11&&journal11.State.marks==120,"idempotent reward");
    Check(Store11().State.campaign.ruinsCleared&&File.ReadAllBytes(v6File11).SequenceEqual(bytes11),"persist ruins while preserving prior file");
}finally{Directory.Delete(dir11,true);}
var heart11=collection.Copy();Arsenal.CreditGear(data,heart11,new GearEntry{template="cinderHeart",rarity="legendary"});heart11.weapon="runeaxe";heart11.charm="cinderHeart";
var combo11=new Run(ruins11,30,equipped:heart11,enableExploration:false){Defense=.75f,Regen=100};combo11.Levels["chain"]=1;combo11.Levels["rune"]=2;
var dummy11=combo11.Spawn("cinderbound",new Point(70,0));dummy11.Hp=dummy11.MaxHp=100000;dummy11.Recover=100000;combo11.Step(new Point(0,0),false);
Check(combo11.CinderProcs==1&&combo11.DamageBySkill.ContainsKey("Eco da badalada"),"canonical rune axe build triggers bounded relic");
var garment11=collection.Copy();Arsenal.CreditGear(data,garment11,new GearEntry{template="cinderMantle",rarity="legendary"});garment11.armor="cinderMantle";garment11.weapon="mace";
var guard11=new Run(ruins11,31,new[]{"heart","guard"},equipped:garment11,enableExploration:false){Defense=.75f,Regen=100};guard11.Levels["vow"]=1;var dummyG11=guard11.Spawn("cinderbound",new Point(45,0));dummyG11.Hp=dummyG11.MaxHp=100000;dummyG11.Recover=100000;
guard11.Step(new Point(1,0),true);guard11.Hit(20);
for(int i11=0;i11<90&&guard11.CinderProcs==0;i11++){guard11.Step(new Point(-1,0),false);if(guard11.DashLeft<=0){guard11.Pos=new Point(0,0);dummyG11.Pos=new Point(45,0);}}
Check(guard11.CinderProcs>0&&guard11.DamageBySkill.ContainsKey("Vigília das Brasas"),"guard build triggers mantle riposte");
foreach(int seed11 in new[]{31,83}){
    var build11=collection.Copy();build11.weapon="runeaxe";build11.armor="mantle";build11.charm="ashcharm";build11.nodes=new[]{"edge","heart","guard"};build11.earned=5;
    var natural11=new Run(ruins11,seed11,build11.nodes,equipped:build11,enableCampaign:true);
    bool bounded11=true;
    for(int i11=0;i11<60*300&&natural11.State!=RunState.Won&&natural11.State!=RunState.Lost;i11++){
        if(natural11.State==RunState.Upgrade)natural11.Choose((natural11.Choices.FirstOrDefault(x=>x.id=="regen"||x.id=="rune"||x.id=="vigor")??natural11.Choices[0]).id);
        if(natural11.State==RunState.Story)natural11.ConfirmStory("ring");
        if(natural11.State==RunState.Encounter)natural11.DismissSite();
        var foe11=natural11.Enemies.Where(e=>!e.Dead&&natural11.Map.Clear(natural11.Pos,e.Pos,18)).OrderBy(e=>(e.Pos-natural11.Pos).Len-(e.Boss?150:0)).FirstOrDefault();
        var drive11=foe11==null?(RuinsRules.Bells[(int)(natural11.Time/30)%3]-natural11.Pos).Unit:((foe11.Pos-natural11.Pos).Len>95?(foe11.Pos-natural11.Pos).Unit:(foe11.Pos-natural11.Pos).Unit.Rotate(1.57f)*.55f);
        var danger11=natural11.Hazards.FirstOrDefault(h=>h.Left<.4f&&(h.Annulus?Math.Abs((natural11.Pos-h.Pos).Len-h.Radius)<45:(natural11.Pos-h.Pos).Len<h.Radius+25));
        bool dash11=danger11!=null&&natural11.DashClock<=0;
        if(danger11!=null){drive11=(natural11.Pos-danger11.Pos).Unit;if(!natural11.Map.Free(natural11.Pos+drive11*100,18))drive11=drive11.Rotate(1.57f);}
        natural11.Step(drive11,dash11);
        if(i11%120==0)bounded11&=natural11.Map.Free(natural11.Pos,18)&&natural11.Enemies.Count<=Run.Cap&&natural11.Hazards.Count<=64&&natural11.Shots.Count<=128;
    }
    Check(bounded11&&natural11.Tick>60&&natural11.Loot.Gear.All(g=>RuinsRules.LootPool.Contains(g.template)),"natural ruins simulation bounds "+seed11);
    Console.WriteLine($"RUINS TRACE seed={seed11} state={natural11.State} seconds={natural11.Time:F2} kills={natural11.Kills} quest={natural11.RuinsKills} resonance={natural11.Resonances} hp={natural11.Hp:F2} last={natural11.LastThreat}");
}
// 2.1-unity.12 — ash: heat footprint, staggered eruptions, fifth region, rewards and v7 migration.
var ash12=data.ForRegion("ash");
Check(AshRules.ContentValid(data)&&ash12.duration==270&&ash12.reward==23&&ash12.bossId=="ashboss","ash content contract");
Check(ash12.waves.Select(w=>w.id).SequenceEqual(new[]{"cinder","ashscorpion","brute","knight"})&&Array.Find(data.enemies,e=>e.id=="ashboss").hp==1960,"canonical volcanic enemies");
for(int n12=1;n12<=16;n12++){
    var map12=new ForestMap(n12*7919,"ash");
    Check(EcoReach(map12)&&map12.Props.Count<=140&&map12.Props.Count(p=>p.Radius>0)<=56,"ash connected clearings "+n12);
    Check(AshRules.Vents.All(p=>map12.Free(p,35)&&AshRules.Hot(p))&&AshRules.SitePositions.All(p=>map12.Free(p,35))&&Enumerable.Range(-19,39).All(i=>map12.Free(new Point(i*100,map12.RouteY(i*100)),35)),"ash safe landmarks "+n12);
}
Check(AshRules.HeatNext(100,true,0,false)==100&&AshRules.HeatNext(0,false,0,false)==0&&AshRules.HeatNext(40,true,.4f,true)<AshRules.HeatNext(40,true,0,false),"heat cap cooling and insulation");
var hot12=new Run(ash12,12,enableExploration:false){Pos=AshRules.Vents[0],Damage=0,RunePower=0};
hot12.Step(new Point(0,0),false);
Check(hot12.Eruptions==1&&hot12.Hazards.Any(h=>h.Source=="Erupção"&&h.Radius==96&&h.Element=="fire")&&hot12.Hp==hot12.MaxHp,"vent warns before fire damage");
for(int i12=0;i12<95;i12++){hot12.Enemies.Clear();hot12.Step(new Point(0,0),false);}
Check(hot12.Hp<hot12.MaxHp&&hot12.LastThreat=="Erupção"&&hot12.Heat>20,"vent detonation and heat accumulation");
for(int i12=0;i12<220;i12++){hot12.Enemies.Clear();hot12.Step(new Point(0,0),false);}
Check(hot12.Heat>=70&&hot12.LastThreat=="Calor extremo","standing in hot area inflicts extra heat damage");
hot12.Pos=new Point(0,0);for(int i12=0;i12<300;i12++){hot12.Enemies.Clear();hot12.Step(new Point(0,0),false);}
Check(hot12.Heat==0,"heat dissipates off footprint");
var fireA12=new Run(ash12,13,enableExploration:false);var fireB12=new Run(ash12,13,enableExploration:false){FireRes=.4f};
fireA12.Hit(40,"teste","fire");fireB12.Hit(40,"teste","fire");
Check(Math.Abs((fireA12.MaxHp-fireA12.Hp)*.6f-(fireB12.MaxHp-fireB12.Hp))<.001f,"fire resistance applied");
var erupt12=new Run(ash12,21,enableExploration:false){Damage=0,RunePower=0,Defense=.75f,Regen=100};
var cal12=erupt12.Spawn("ashboss",new Point(100,0));cal12.Recover=0;cal12.BreakLock=100;cal12.Phase=3;cal12.Hp=cal12.MaxHp*.2f;cal12.NextPattern=3;
EcoAdvance(erupt12,72);
var h12=erupt12.Hazards.Where(h=>h.Owner==cal12.Uid).ToArray();
Check(h12.Length==3&&Enumerable.Range(0,3).All(i=>h12.Any(h=>(h.Pos-AshRules.Eruption(cal12.Target,cal12.Aim,i)).Len<.01f&&h.Radius==AshRules.EruptionRadius&&h.Element=="fire")),"boss eruption telegraph matches three fire discs");
var explore12=new Run(ash12,23,enableCampaign:true);
foreach(var clue12 in data.ashClues){var site12=explore12.Sites.Single(s=>s.Id==clue12.id);explore12.Pos=site12.Pos;explore12.Step(new Point(0,0),false);Check(explore12.State==RunState.Evidence&&explore12.PendingClue.id==clue12.id&&explore12.ConfirmClue(clue12.id)&&!explore12.ConfirmClue(clue12.id),"unique ash site "+clue12.id);}
Check(explore12.AshSites.Count==4&&explore12.Clues.Count==0,"ash evidence isolated from forest");
string dir12=Path.Combine(Path.GetTempPath(),"ermo-ash-"+Guid.NewGuid().ToString("N"));Directory.CreateDirectory(dir12);
try{
    var prior12=new ProfileData{schema=7,runs=10,wins=4,marks=100,revision=91};
    var q12=prior12.campaign;q12.clues=data.clues.Select(x=>x.id).ToArray();q12.faction="veil";q12.reputation=38;q12.vigilProven=true;q12.buildings=new[]{new BuildingLevel{id="forge",level=1}};q12.winterKills=14;q12.winterRuns=2;q12.winterWins=1;q12.heartCleared=true;q12.cryptRuns=2;q12.cryptWins=1;q12.archiveCleared=true;q12.archiveCache=true;q12.ruinsKills=12;q12.ruinsRuns=2;q12.ruinsWins=1;q12.ruinsCleared=true;q12.bellChoice="ring";
    var opts12=new JsonSerializerOptions{IncludeFields=true};string oldFile12=Path.Combine(dir12,"v7"),newFile12=Path.Combine(dir12,"v8");
    string payload12=JsonSerializer.Serialize(prior12,opts12),hash12=Convert.ToHexString(System.Security.Cryptography.SHA256.HashData(System.Text.Encoding.UTF8.GetBytes(payload12))).ToLowerInvariant();
    File.WriteAllText(oldFile12,"ERMO-UNITY-PROFILE/1\n"+hash12+"\n"+payload12);var bytes12=File.ReadAllBytes(oldFile12);
    ProfileStore Store12()=>new ProfileStore(newFile12,data,p=>JsonSerializer.Serialize(p,opts12),s=>JsonSerializer.Deserialize<ProfileData>(s,opts12),oldFile12);
    var st12=Store12();var ids12=data.ashClues.Select(c=>c.id).ToArray();
    Check(st12.CanWrite&&st12.State.schema==8&&AshRules.Open(st12.State.campaign)&&st12.State.campaign.bellChoice=="ring"&&st12.State.campaign.ruinsWins==1&&!File.Exists(newFile12),"v7 migration preserves ruins progress");
    Check(!st12.Settle("wrong12",false,false,0,20,0,0,false,"",region:"forest",ashSites:ids12)&&!st12.Settle("dup12",false,false,0,20,0,0,false,"",region:"ash",ashSites:new[]{ids12[0],ids12[0]}),"reject wrong region and duplicate sites");
    Check(st12.Settle("abandon12",false,true,0,20,0,0,false,"",region:"ash",ashSites:ids12)&&st12.State.campaign.ashSites.Length==0&&st12.State.marks==100,"abandon discards sites");
    Check(st12.Settle("win12",true,false,50,270,0,0,false,"",region:"ash",ashSites:ids12.Take(2).ToArray())&&!st12.State.campaign.ashCleared&&st12.State.marks==123,"win before evidence retained");
    Check(st12.Settle("sites12",false,false,4,60,0,0,false,"",region:"ash",ashSites:ids12.Skip(2).ToArray())&&st12.State.campaign.ashCleared&&st12.State.marks==151&&Arsenal.Get(st12.State,"ashMantle")?.rarity=="rare"&&Arsenal.Get(st12.State,"ashSigil")?.rarity=="epic","four sites and victory settle both rewards");
    int rev12=st12.State.revision;
    Check(st12.Settle("sites12",false,false,4,60,0,0,false,"",region:"ash",ashSites:ids12.Skip(2).ToArray())&&st12.State.revision==rev12&&st12.State.marks==151,"receipt prevents duplicates");
    Check(Store12().State.campaign.ashCleared&&File.ReadAllBytes(oldFile12).SequenceEqual(bytes12),"save ash without modifying v7");
}finally{Directory.Delete(dir12,true);}
var build12=collection.Copy();Arsenal.CreditGear(data,build12,new GearEntry{template="ashSigil",rarity="legendary"});Arsenal.CreditGear(data,build12,new GearEntry{template="ashMantle",rarity="legendary"});build12.charm="ashSigil";build12.armor="ashMantle";
var fusion12=new Run(ash12,35,new[]{"heart","guard"},equipped:build12,supplies:new RunSupplies{Oil="salt"},enableExploration:false){Damage=0,Defense=.75f,Regen=100};
fusion12.Levels["rune"]=2;var dummy12=fusion12.Spawn("cinder",new Point(110,0));dummy12.Hp=dummy12.MaxHp=100000;dummy12.Recover=100000;
EcoAdvance(fusion12,60);
Check(fusion12.AshProcs>=2&&fusion12.DamageBySkill.ContainsKey("Fusão do Cinábrio"),"guard and oil rune synergies");
foreach(int seed12 in new[]{41,97}){
    var natural12=new Run(ash12,seed12,build12.nodes,equipped:build12,enableCampaign:true);
    bool bound12=true;
    for(int i12=0;i12<60*340&&natural12.State!=RunState.Won&&natural12.State!=RunState.Lost;i12++){
        if(natural12.State==RunState.Upgrade)natural12.Choose((natural12.Choices.FirstOrDefault(u=>u.id=="rune"||u.id=="regen"||u.id=="vigor")??natural12.Choices[0]).id);
        if(natural12.State==RunState.Evidence)natural12.ConfirmClue(natural12.PendingClue.id);
        if(natural12.State==RunState.Encounter)natural12.DismissSite();
        var foe12=natural12.Enemies.Where(e=>!e.Dead&&natural12.Map.Clear(natural12.Pos,e.Pos,18)).OrderBy(e=>(e.Pos-natural12.Pos).Len-(e.Boss?150:0)).FirstOrDefault();
        var drive12=foe12==null?(AshRules.SitePositions[(int)(natural12.Time/35)%4]-natural12.Pos).Unit:((foe12.Pos-natural12.Pos).Len>105?(foe12.Pos-natural12.Pos).Unit:(foe12.Pos-natural12.Pos).Unit.Rotate(1.57f)*.55f);
        var danger12=natural12.Hazards.FirstOrDefault(h=>h.Left<.45f&&(natural12.Pos-h.Pos).Len<h.Radius+25);
        if(danger12!=null)drive12=(natural12.Pos-danger12.Pos).Unit;
        if(!natural12.Map.Free(natural12.Pos+drive12*80,18))drive12=drive12.Rotate(1.57f);
        natural12.Step(drive12,danger12!=null&&natural12.DashClock<=0);
        if(i12%120==0)bound12&=natural12.Map.Free(natural12.Pos,18)&&natural12.Enemies.Count<=Run.Cap&&natural12.Hazards.Count<=64&&natural12.Shots.Count<=128&&natural12.Heat>=0&&natural12.Heat<=100;
    }
    Check(bound12&&natural12.Tick>60&&natural12.Loot.Gear.All(g=>AshRules.LootPool.Contains(g.template)),"natural ash simulation bounds "+seed12);
    Console.WriteLine($"ASH TRACE seed={seed12} state={natural12.State} seconds={natural12.Time:F2} kills={natural12.Kills} sites={natural12.AshSites.Count} eruptions={natural12.Eruptions} hp={natural12.Hp:F2}");
}
Console.WriteLine($"DOMAIN PASSED: {checks} checks");

var unityRoot=Path.GetFullPath(Path.Combine(Path.GetDirectoryName(args[0]),"../../.."));
var files=Directory.GetFiles(Path.Combine(unityRoot,"Assets"),"*.cs",SearchOption.AllDirectories);
foreach(var file in files){
    var errors=CSharpSyntaxTree.ParseText(File.ReadAllText(file),new CSharpParseOptions(LanguageVersion.CSharp9)).GetDiagnostics().Where(d=>d.Severity==DiagnosticSeverity.Error).ToArray();
    if(errors.Length>0)throw new Exception(Path.GetFileName(file)+": "+string.Join(" | ",errors.Select(e=>e.ToString())));
}
Console.WriteLine("SYNTAX PASS: "+files.Length+" C# files (including Unity runtime/editor; syntax only)");
