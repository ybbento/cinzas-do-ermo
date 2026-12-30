using System.Text.Json;
using Ermo.Production;
var data=JsonSerializer.Deserialize<Content>(File.ReadAllText(args[0]),new JsonSerializerOptions{IncludeFields=true});
int checks=0;
void Check(bool yes,string label){if(!yes)throw new Exception("FAIL "+label);checks++;Console.WriteLine("PASS "+label);}
Check(data.heroId=="edrik"&&data.regionId=="forest"&&data.duration==210,"canonical identity and contract");
Check(data.heroes.Length==6&&data.regions.Length==7&&data.bestiary.Length==39,"full catalog index");
Check(data.frames.Length==67&&data.enemies.Length==6&&data.talents.Length==6&&data.upgrades.Length==11,"slice content coverage");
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
var win=new Run(data,1);var boss=win.Spawn("boss",new Point(35,0));boss.Hp=1;win.Step(new Point(0,0),false);Check(win.State==RunState.Won,"boss defeat -> victory");
string Sim(int seed){var x=new Run(data,seed){Defense=.75f,Regen=100};for(int i=0;i<60*230;i++){if(x.State==RunState.Upgrade)x.Choose(x.Choices[0].id);if(x.State!=RunState.Running)break;x.Step(new Point((float)Math.Cos(i*.008),(float)Math.Sin(i*.008)),i%240==0);}return $"{x.Tick}:{x.State}:{x.Kills}:{x.Enemies.Count}:{x.Hp:R}:{x.Pos.X:R}:{x.Pos.Y:R}";}
var a=Sim(1313);Check(a==Sim(1313),"deterministic 230-second scenario");Console.WriteLine(a);
var timeline=new Run(data,2){Defense=.75f,Regen=100};for(int i=0;i<60*211;i++){if(timeline.State==RunState.Upgrade)timeline.Choose(timeline.Choices[0].id);if(timeline.State!=RunState.Running)break;timeline.Step(new Point((float)Math.Cos(i*.01),(float)Math.Sin(i*.01)),i%180==0);}
Check(timeline.Time>=210||timeline.State==RunState.Won,"reach contract boss time");
Check(timeline.Enemies.Any(x=>x.Boss)||timeline.State==RunState.Won,"boss spawned at canonical time");
Console.WriteLine($"DOMAIN PASSED: {checks} checks");
