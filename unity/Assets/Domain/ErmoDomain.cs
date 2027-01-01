using System;
using System.Collections.Generic;

namespace Ermo.Production {
    [Serializable] public class Named { public string id,name,desc; }
    [Serializable] public class EnemyDef { public string id,name,attack,drop; public float hp,speed,radius,damage,xp,steel,salt; public float arcane=1,fire=1,venom=1; public int frame; }
    [Serializable] public class Wave { public string id; public float at,weight; }
    [Serializable] public class Requirement { public string id; public int rank; }
    [Serializable] public class Upgrade : Named { public int max; public string type; public Requirement[] req; }
    [Serializable] public class TalentStats { public float damage,edrikFinish,range,skillAmp,maxhp,edrikWard,defense,edrikWardCut,killHeal; }
    [Serializable] public class Talent : Named { public TalentStats stats; }
    [Serializable] public class Frame { public string sheet; public int x,y,w,h; public float cx,cy,cw; }
    [Serializable] public class PropFrame { public string id; public int frame,variantFrame=-1; }
    [Serializable] public class Content {
        public RegionDef frost,crypt,ruins,ash;public ClueDef[] ashClues;public CinderDef cinder;public StoryDef bellStory;public ClueDef winterCache,archiveCache;
        public Content ForRegion(string id){if(id=="forest"){if(regionId!="forest")throw new InvalidOperationException("Use root content");return this;}var region=id=="frost"?frost:id=="crypt"?crypt:id=="ruins"?ruins:id=="ash"?ash:null;if(region==null)throw new ArgumentException(id);var selected=(Content)MemberwiseClone();selected.regionId=region.id;selected.regionName=region.name;selected.regionDesc=region.desc;selected.duration=region.duration;selected.reward=region.reward;selected.bossId=region.bossId;selected.eliteId=region.eliteId;selected.waves=region.waves;selected.terrainFrame=selected.trailFrame=region.terrainFrame;return selected;}
        public FactionDef[] factions;public BuildingDef[] buildings;public ClueDef[] clues;public ChronicleDef chronicle;
        public string version,heroId,heroName,heroTitle,heroDesc,regionId,regionName,regionDesc,bossId,eliteId;
        public float heroDamage,skillCd,duration; public int reward,terrainFrame,trailFrame; public PropFrame[] props; public StoryDef story; public SecretDef secret;
        public EnemyDef[] enemies; public Wave[] waves; public Upgrade[] upgrades; public Talent[] talents;
        public GearDef[] gear; public RarityDef[] rarities; public MaterialDef[] materials; public SetDef[] sets;
        public AffixDef[] affixes; public EnchantDef[] enchants; public RecipeDef[] recipes; public SpecializationDef[] specializations; public WeaponPath[] weaponPaths;
        public VariantDef[] variants; public EncounterDef[] encounters; public Named[] heroes,regions,bestiary; public Frame[] frames;
    }
    public struct Point {
        public float X,Y;
        public Point(float x,float y){X=x;Y=y;}
        public static Point operator +(Point a,Point b)=>new Point(a.X+b.X,a.Y+b.Y);
        public static Point operator -(Point a,Point b)=>new Point(a.X-b.X,a.Y-b.Y);
        public static Point operator *(Point a,float k)=>new Point(a.X*k,a.Y*k);
        public float Len2=>X*X+Y*Y;
        public float Len=>(float)Math.Sqrt(Len2);
        public Point Unit=>Len2<.00001f?new Point(0,0):this*(1/Len);
        public float Dot(Point b)=>X*b.X+Y*b.Y;
        public Point Rotate(float a)=>new Point(X*(float)Math.Cos(a)-Y*(float)Math.Sin(a),X*(float)Math.Sin(a)+Y*(float)Math.Cos(a));
    }
    public sealed class Enemy {
        public int Guardian; public EnemyDef Def; public Point Pos,Target,Aim; public float Hp,Mark,Wind,Recover,Stagger,Flash,AttackRadius,Pressure,PressureHold,BreakLock; public int NextPattern; public int Uid,Phase=1,Pattern;
        public bool Boss,Secret,Dead; public string Variant="",Encounter=""; public float SinceHit; public float AttackDamage=>Def.damage*EcosRules.Damage(Variant); public float MaxHp; public float WindTotal,StrikeLeft,StepDistance; public Point Previous;
    }
    public sealed class Trail { public Point Pos,Aim; public float Left; public int Frame; }
    public sealed class Pickup { public Point Pos; public float Value; }
    public sealed class Shot { public Point Pos,Vel; public float Life,Damage; public int Owner; public string Source,Element="arcane"; }
    public sealed class Hazard { public Point Pos; public float Radius,Left,Damage,Total; public bool Annulus; public int Owner; public string Source,Element="arcane"; }
    public sealed class Effect { public Point Pos,Aim; public float Radius,Left,Total; public string Kind; public float Cosine; }
    public enum RunState { Running,Upgrade,Story,Secret,Encounter,Evidence,Won,Lost }
    // Clock and randomness belong only to the simulation. No Unity API or save access.
    public sealed partial class Run {
        public const int Cap=160; public const float Dt=1f/60;
        public readonly Content Data; public readonly ForestMap Map;public bool IsWinter=>Data.regionId=="frost";public bool OnIce=>IsWinter&&WinterRules.OnIce(Pos);public int WinterKills{get;private set;}public bool WinterCacheFound{get;private set;}
        public bool IsAsh=>Data.regionId=="ash";public float Heat{get;private set;}public int Eruptions{get;private set;}public int AshProcs{get;private set;}public readonly List<string> AshSites=new List<string>(4);private readonly float[] ventTimers=new float[3];private float heatClock,ashClock;
        public bool IsRuins=>Data.regionId=="ruins";public int RuinsKills{get;private set;}public string BellChoiceId="";public int Resonances{get;private set;}public int BellCue{get;private set;}public int CinderProcs{get;private set;}private float cinderClock;private readonly float[] bellTimers=new float[3];
        public StoryDef PendingStory=>PendingSite!=null&&PendingSite.Id=="bellstory"?Data.bellStory:Data.story;
        public bool IsCrypt=>Data.regionId=="crypt";public bool IsForest=>Data.regionId=="forest";
        public int CryptSeals{get;private set;} public int ActiveSeal{get;private set;}=-1;public int SealRemaining=>ActiveSeal<0?0:Enemies.FindAll(e=>!e.Dead&&e.Encounter=="seal-"+ActiveSeal).Count;
        public bool ArchiveCacheFound{get;private set;}public bool SecretVisited{get;private set;}public int ArchiveProcs{get;private set;}
        private readonly bool[] sealDone=new bool[3];private readonly float[] trapTimers=new float[4];private readonly bool[] roomVisited=new bool[7];private float archiveClock;private bool guardTalent;
        private uint rng,lootRng,ecosRng,layoutRng,variantRng; private readonly HashSet<int> clearedPhaseOwners=new HashSet<int>(); public readonly int Seed; private int weaponHits,materialDrops; private float critHealClock; private bool lastStand;
        public readonly LootBundle Loot=new LootBundle(); public readonly Loadout Kit; public int MasteryXP{get;private set;} public readonly string Oil; public readonly bool Tonic; public string WeaponId=>Kit.Weapon?.id??"blade";
        private bool Legendary(string id)=>Kit.Legendary.Contains(id); private bool Set(string id)=>Kit.Sets.Contains(id);
        private float WeaponPower=>(Kit.Weapon?.attackPower??1)*(1+Kit.Stats.treeDamage); private float WeaponPressure=>(Kit.Weapon?.pressure??1)*(1+Kit.Stats.treePressure); private float WeaponTempo=>Kit.Weapon?.attackInterval??1; private float HeavyReach=>Kit.Weapon?.heavyRange??60;
        public float SteelRes,ArcaneRes,VenomRes,FireRes,AbilityCut; public float CriticalMultiplier=>Legendary("dusk")?2.05f:Set("twilight")?2:1.5f;
        public int WeaponProcs; private int uid; private Point dashAim; private int pendingAction=-1; private float impactLeft,animationTotal; private bool pendingRiposte; private float spawnClock,comboLeft,actionClock,autoClock,heavyClock,wardClock,skillClock,echo,inv,counter;
        private float chainClock,sealEcho,spawnCredits=1; private string waveQueued; private int activeThreats;
        public int ThreatLimit=>4+Math.Min(4,(int)(Time/55)); public int ActiveThreats{get{int n=0;foreach(var e in Enemies)if(!e.Dead&&!e.Boss&&e.Wind>0)n++;return n;}}
        public float ChainCooldown=>chainClock; public float ComboTime=>comboLeft; public Point PlayerVelocity;
        public int ComboFinishes,MarksConsumed,Parries,Ripostes,Chains,Vows,Interrupts,EvolutionTriggers;
        public readonly Dictionary<string,float> DamageBySkill=new Dictionary<string,float>();
        public string LastThreat="";
        public string TopSkill{get{string key="—";float max=0;foreach(var v in DamageBySkill)if(v.Value>max){key=v.Key;max=v.Value;}return key;}}
        private bool wardCharge,eliteSpawned,bossSpawned; private int clearedSecretOwner=-1; private bool winPending;
        public Point Pos,Direction=new Point(0,1),AttackDirection=new Point(0,1);
        public float Hp=100,MaxHp=100,Damage=29,Speed=200,Range=106,Interval=.8f,Magnet=113,Defense,Regen,Crit=.07f,Finish,Amp,WardExtra,WardCut,KillHeal,RunePower=68;
        public float DashLeft,DashClock,Shield,Animation,Time,XP,XPNeed=18,StepDistance,PlayerFlash;
        private float visualWind,visualRecovery;
        public float WindProgress=>visualWind>0?1-impactLeft/visualWind:0;
        public float RecoveryProgress=>visualRecovery>0?Shape.Clamp(1-Animation/visualRecovery,0,1):0;
        public float AttackPhase=>animationTotal<=0?0:1-Animation/animationTotal;
        public bool Anticipating=>pendingAction>=0; public float ImpactVisualLeft{get;private set;}
        public float WardCooldown=>wardClock; public float HeavyCooldown=>heavyClock; public float OathCooldown=>skillClock;
        public int Tick,Combo,Bravery,Kills,Level=1,Potions=2,Reflexes,Breaks,ActionPose=-1;
        public bool Moving,EliteDefeated,SecretActive,EclipseDiscovered; public int OpenedChests,SecretWins;
        public string StoryChoiceId="",StoryOutcome="",ExplorationNotice="";
        public readonly List<string> Clues=new List<string>(3);public readonly CampaignProgress Campaign;
        public bool CampaignEnabled{get;private set;} public ClueDef PendingClue=>PendingSite!=null&&PendingSite.Kind=="clue"?(PendingSite.Id=="winterCache"?Data.winterCache:PendingSite.Id=="archiveCache"?Data.archiveCache:IsAsh?AshRules.Clue(Data,PendingSite.Id):CampaignRules.Clue(Data,PendingSite.Id)):null;
        public float NoticeTime; public Site PendingSite; private Site suppressed; private Point secretSpawn;
        private readonly bool exploration;
        public readonly List<Site> Sites=new List<Site>(EcosRules.SiteCap);
        public readonly List<FieldEncounter> Encounters=new List<FieldEncounter>(2);
        public FieldEncounter ActiveEncounter{get{return Encounters.Find(x=>x.Active);}}
        public FieldEncounter PendingEncounter=>PendingSite==null?null:Encounters.Find(x=>x.Site==PendingSite);
        public int EventMarks{get;private set;} public int EncountersWon{get;private set;} public int VariantKills{get;private set;}
        private bool eventPlaced,chestPlaced; public RunState State=RunState.Running;
        public readonly List<Enemy> Enemies=new List<Enemy>(Cap);
        public readonly List<Trail> Trails=new List<Trail>(6);
        public readonly List<Pickup> Pickups=new List<Pickup>(256);
        public readonly List<Shot> Shots=new List<Shot>(128);
        public readonly List<Hazard> Hazards=new List<Hazard>(64);
        public readonly List<Effect> Effects=new List<Effect>(32);
        public readonly Dictionary<string,int> Levels=new Dictionary<string,int>();
        public readonly List<Upgrade> Choices=new List<Upgrade>(3);
        public Run(Content data,int seed,ICollection<string> talents=null,string storyChoice="",bool enableExploration=true,ProfileData equipped=null,RunSupplies supplies=null,bool enableCampaign=false){
            Data=data;Seed=seed;Map=new ForestMap(seed,data.regionId);ecosRng=unchecked((uint)seed)^0x35a8e1d9u;if(ecosRng==0)ecosRng=1;layoutRng=ecosRng^0x6316dd42u;if(layoutRng==0)layoutRng=1;variantRng=ecosRng^0xb5dc908au;if(variantRng==0)variantRng=1;rng=(uint)(seed==0?1:seed);lootRng=rng^0x7f4a7c15u;if(lootRng==0)lootRng=1;Damage+=data.heroDamage;Kit=equipped==null?new Loadout():Arsenal.Calculate(data,equipped);previousDusk=equipped!=null&&equipped.duskRecorded;
            if(talents!=null)foreach(var t in data.talents)if(talents.Contains(t.id)){
                var s=t.stats;Damage+=s.damage;Range+=s.range;Finish+=s.edrikFinish;Amp+=s.skillAmp;MaxHp+=s.maxhp;WardExtra+=s.edrikWard;Defense+=s.defense;WardCut+=s.edrikWardCut;KillHeal+=s.killHeal;
            }
            StoryChoiceId=storyChoice??"";exploration=enableExploration;guardTalent=talents!=null&&talents.Contains("guard");
            if(StoryChoiceId!=""){var choice=Array.Find(data.story.choices,c=>c.id==StoryChoiceId);if(choice==null)throw new ArgumentException("Unknown story choice");
                MaxHp+=choice.stats.maxhp;Damage+=choice.stats.damage;StoryOutcome=choice.outcome;}
            var g=Kit.Stats;Damage+=g.damage;Range+=g.range+(Kit.Weapon?.reachBonus??0);Speed+=g.speed;RunePower+=g.runePower;Crit=Min(.70f,Crit+g.crit);MaxHp+=g.maxhp;Defense+=g.defense;SteelRes=Min(.60f,g.resSteel);ArcaneRes=Min(.60f,g.resArcane);VenomRes=Min(.60f,g.resVenom);FireRes=Min(.60f,g.resFire);AbilityCut=Min(.5f,g.abilityCut);Interval*=Max(.40f,1-g.intervalCut)*WeaponTempo;Regen+=g.heal;Magnet+=g.magnet;Amp+=g.skillAmp;WardExtra+=g.shieldExtra;
            Campaign=equipped!=null?equipped.campaign.Copy():new CampaignProgress();CampaignEnabled=enableCampaign&&exploration;
            foreach(var b in Campaign.buildings)ApplyCouncil(CampaignRules.Building(data,b.id).stats,b.level);
            if(Campaign.faction!="")ApplyCouncil(CampaignRules.Faction(data,Campaign.faction).stats,CampaignRules.Rank(Campaign.reputation));
            if(Campaign.bellChoice!=""){var b=Array.Find(data.bellStory.choices,x=>x.id==Campaign.bellChoice);Regen+=b.stats.heal;RunePower+=b.stats.runePower;}
            if(Campaign.Level("infirmary")>0)Potions+=Campaign.Level("infirmary")==3?2:1;
            Oil=supplies?.Oil??"";Tonic=supplies?.Tonic??false;if(Tonic)MaxHp+=15;if(supplies?.Potion??false)Potions++;KillHeal+=g.killHeal;if(Kit.Specialization=="vanguard")WardExtra+=.6f;Hp=MaxHp;
            if(exploration&&IsForest)PopulateValley();
            if(CampaignEnabled&&IsAsh)for(int i=0;i<Data.ashClues.Length;i++){var q=Data.ashClues[i];if(Array.IndexOf(Campaign.ashSites,q.id)<0)Sites.Add(new Site(q.id,"clue",AshRules.SitePositions[i]));}
            if(CampaignEnabled&&IsRuins&&Campaign.bellChoice=="")Sites.Add(new Site("bellstory","story",Map.Resolve(RuinsRules.StoryPos,35)));
            if(IsCrypt)for(int i=0;i<3;i++)Sites.Add(new Site("seal-"+i,"cryptseal",CryptRules.Seals[i]));
            if(CampaignEnabled&&IsWinter&&!Campaign.winterCache)Sites.Add(new Site("winterCache","clue",Map.Resolve(WinterRules.CachePos,35)));
            if(CampaignEnabled&&IsForest&&Campaign.Stage==0)foreach(var q in Data.clues)if(!Campaign.HasClue(q.id)){Point pos=new Point(q.x,ForestMap.TrailY(q.x));Sites.Add(new Site(q.id,"clue",Map.Resolve(pos,35)));}
        }
        private void AshStep(){
            if(!IsAsh)return;
            Heat=AshRules.HeatNext(Heat,AshRules.Hot(Pos),FireRes,Legendary("ashMantle"));
            heatClock=Down(heatClock);if(Heat>=AshRules.HeatThreshold&&heatClock<=0){heatClock=1.1f;Hit(12,"Calor extremo","fire");}
            for(int i=0;i<ventTimers.Length;i++){
                ventTimers[i]=Down(ventTimers[i]);var p=AshRules.Vents[i];
                if(ventTimers[i]>0||!Shape.Disc(Pos,p,AshRules.VentTrigger)||Hazards.Count>=64)continue;
                ventTimers[i]=AshRules.VentCooldown;Eruptions++;Hazards.Add(new Hazard{Pos=p,Radius=AshRules.VentRadius,Left=AshRules.VentWind,Total=AshRules.VentWind,Damage=30,Owner=-300-i,Source="Erupção",Element="fire"});
            }
        }
        private void ResonanceStep(){
            if(!IsRuins)return;
            for(int i=0;i<bellTimers.Length;i++){
                bellTimers[i]=Down(bellTimers[i]);var p=RuinsRules.Bells[i];
                if(bellTimers[i]>0||!Shape.Disc(Pos,p,RuinsRules.BellTrigger)||Hazards.Count>61)continue;
                bellTimers[i]=RuinsRules.BellCooldown;Resonances++;BellCue++;
                for(int j=0;j<3;j++){float wind=RuinsRules.FirstWind+j*RuinsRules.RingGap;Hazards.Add(new Hazard{Pos=p,Radius=RuinsRules.RingRadius(j),Left=wind,Total=wind,Damage=18,Annulus=true,Owner=-200-i,Source="Sino rachado"});}
                Notice("Ressonância · três ondas: cruza os anéis entre as badaladas");
            }
        }
        private void CryptStep(){
            if(!IsCrypt)return;
            for(int i=0;i<trapTimers.Length;i++){
                trapTimers[i]=Down(trapTimers[i]);var q=CryptRules.Traps[i];
                if(trapTimers[i]<=0&&Shape.Disc(Pos,q,CryptRules.TrapTrigger)&&Hazards.Count<64){
                    trapTimers[i]=CryptRules.TrapCooldown;Hazards.Add(new Hazard{Pos=q,Radius=CryptRules.TrapRadius,Left=CryptRules.TrapWind,Total=CryptRules.TrapWind,Damage=25,Owner=-100-i,Source="Laje de ossos",Element="steel"});Notice("Armadilha armada · afasta-te da laje");
                }
            }
            int room=CryptRules.Room(Pos);
            if(room==5&&!SecretVisited){
                SecretVisited=true;Notice("Nicho dos Esquecidos · um registro escondido");
                if(CampaignEnabled&&!Campaign.archiveCache)Sites.Add(new Site("archiveCache","clue",CryptRules.Cache));
            }
            if(ActiveSeal>=0&&SealRemaining==0){
                sealDone[ActiveSeal]=true;Sites.Find(s=>s.Id=="seal-"+ActiveSeal).Used=true;CryptSeals++;ActiveSeal=-1;Notice("Selo rompido · "+CryptSeals+"/3"+(CryptSeals==3?" · o Arquivo está aberto":""));
            }
            if(ActiveSeal<0&&!bossSpawned){
                for(int i=0;i<3;i++){
                    if(sealDone[i]||(Pos-CryptRules.Seals[i]).Len>98||Enemies.Count>Cap-6)continue;
                    ActiveSeal=i;for(int j=0;j<6;j++){
                        var foe=Spawn(CryptRules.GuardIds[(j+i+Math.Abs(Seed%6))%6],CryptRules.GuardPosition(CryptRules.Seals[i],j));
                        foe.Encounter="seal-"+i;foe.Recover=1.25f;
                    }
                    Notice("Selo desperto · derrota os seis guardiões");break;
                }
            }
            if(room>=0&&!roomVisited[room]&&room!=0&&room!=6&&Enemies.Count<=Cap-2){
                roomVisited[room]=true;
                // Small one-time patrol: the seal squads remain the principal challenge.
                if(room==2||room==5){var c=CryptRules.Rooms[room];Spawn("scribe",Map.Resolve(c+new Point(-210,-20),18)).Recover=1.4f;Spawn("boneguard",Map.Resolve(c+new Point(210,-20),18)).Recover=1.4f;}
            }
            if(!bossSpawned&&CryptSeals==3&&room==6&&(Pos-CryptRules.BossRoom).Len<245&&Enemies.Count<=Cap-2){
                var c=CryptRules.BossRoom;var q=c+new Point(Pos.X>c.X?-200:200,0);Spawn(Data.bossId,q).Recover=2;Spawn(Data.eliteId,c+new Point(0,-190)).Recover=2;bossSpawned=eliteSpawned=true;Notice("ARQUIVISTA DOS OSSOS · o último epitáfio");
            }
        }
        private void ApplyCouncil(CouncilStats stats,int rank){
            Damage+=stats.damage*rank;Defense=Min(.75f,Defense+stats.defense*rank);MaxHp+=stats.maxhp*rank;Regen+=stats.heal*rank;RunePower+=stats.runePower*rank;AbilityCut=Min(.50f,AbilityCut+stats.abilityCut*rank);Magnet+=stats.magnet*rank;
        }
        public bool ConfirmClue(string id){
            var q=PendingClue;if(IsAsh){if(State!=RunState.Evidence||q==null||q.id!=id||AshSites.Contains(id)||Array.IndexOf(Campaign.ashSites,id)>=0)return false;AshSites.Add(id);PendingSite.Used=true;PendingSite=null;State=RunState.Running;Notice("Vestígio registrado · "+q.name+" · recompensa no retorno");return true;}if(State==RunState.Evidence&&q!=null&&q.id=="winterCache"&&id==q.id&&IsWinter&&!Campaign.winterCache&&!WinterCacheFound){WinterCacheFound=true;PendingSite.Used=true;PendingSite=null;State=RunState.Running;Notice("Abrigo registrado · saque no retorno");return true;}
            if(State==RunState.Evidence&&q!=null&&q.id=="archiveCache"&&id==q.id&&IsCrypt&&!Campaign.archiveCache&&!ArchiveCacheFound){ArchiveCacheFound=true;PendingSite.Used=true;PendingSite=null;State=RunState.Running;Notice("Registro dos esquecidos · recompensa no retorno");return true;}
            if(State!=RunState.Evidence||q==null||q.id!=id||q.id=="archiveCache"||q.id=="winterCache"||Campaign.HasClue(id)||Clues.Contains(id)||Clues.Count>=3)return false;
            Clues.Add(id);PendingSite.Used=true;PendingSite=null;State=RunState.Running;Notice("Pista registrada · "+q.name+" · será salva no retorno");return true;
        }
        private void Notice(string text){ExplorationNotice=text;NoticeTime=3.3f;}
        private void InstallSecret(){
            if(Sites.Exists(s=>s.Kind=="secret"))return;
            for(int i=0;i<2;i++)Sites.Add(new Site(i==0?"chest-a":"chest-b","chest",ValleyFinds[i].Pos){FindIndex=i});
            Sites.Add(new Site(Data.secret.id,"secret",ValeRules.Stone));
        }
        private bool FindSecretSpawn(Site site,out Point pos){
            pos=ValeGuardians.Homes[4];if(Map.Free(pos,30)&&Map.Clear(site.Pos,pos))return true;
            var def=Array.Find(Data.enemies,e=>e.id==Data.secret.id);for(int i=0;i<16;i++){
                Point p=site.Pos+new Point(125,0).Rotate(i*6.2831853f/16);
                if(Map.Free(p,def.radius*.65f)&&Map.Clear(site.Pos,p)){pos=p;return true;}
            }pos=site.Pos;return false;
        }
        private void Explore(){
            if(!exploration||DashLeft>0||State!=RunState.Running)return;
            if(suppressed!=null&&(suppressed.Pos-Pos).Len>90)suppressed=null;
            foreach(var site in Sites){
                if(site.Used||site==suppressed||(site.Pos-Pos).Len>58||!Map.Clear(Pos,site.Pos))continue;
                if(site.Kind=="event"||site.Kind=="cursed"){if(ActiveEncounter!=null||bossSpawned||SecretActive||Guardian!=null||(!ValleyContract&&Time>=Data.duration))continue;PendingSite=site;State=RunState.Encounter;return;}
                if(site.Kind=="clue"){if(ActiveEncounter!=null||bossSpawned||SecretActive||Guardian!=null||!ValleyContract&&!IsCrypt&&Time>=Data.duration)continue;PendingSite=site;State=RunState.Evidence;return;}
                if(site.Kind=="story"){PendingSite=site;State=RunState.Story;return;}
                if(site.Kind=="gather"||site.Kind=="chest"){Gather(site);continue;}
                if(site.Kind=="nook"){
                    site.Used=true;
                    if(site.Id=="sap"){HasSap=true;Range+=26;}
                    else FoundRefuge=true;
                    Notice(site.Id=="sap"?"Gruta da Seiva · +26 de alcance. Uma das marcas parou há onze invernos.":"Abrigo do Vau · Entre os remos, um par de botas pequenas ainda secando.");
                    continue;
                }
                if(site.Kind=="secret"){
                    if(OpenedChests<2){Notice("A Pedra do Eclipse pede dois baús abertos.");suppressed=site;return;}
                    if(bossSpawned||SecretActive||Guardian!=null||ActiveEncounter!=null||!ValleyContract&&Time>=Data.duration){Notice("A pedra permanece selada durante a caçada principal.");suppressed=site;return;}
                    if(Enemies.Count>=Cap||!FindSecretSpawn(site,out secretSpawn)){Notice("Não há espaço para despertar o guardião.");suppressed=site;return;}
                    PendingSite=site;State=RunState.Secret;return;
                }
            }
        }
        public bool ConfirmStory(string id){
            if(State==RunState.Story&&PendingSite!=null&&PendingSite.Id=="bellstory"&&IsRuins&&Campaign.bellChoice==""&&BellChoiceId==""&&RuinsRules.Choice(id)){BellChoiceId=id;PendingSite.Used=true;PendingSite=null;State=RunState.Running;Notice("Memória registrada · efeito nas futuras caçadas");return true;}
            if(State!=RunState.Story||PendingSite==null||PendingSite.Id!="pilgrim"||StoryChoiceId!="")return false;var choice=Array.Find(Data.story.choices,c=>c.id==id);if(choice==null)return false;
            // Called only after a successful profile transaction. Benefits apply next run.
            StoryChoiceId=id;StoryOutcome=choice.outcome;PendingSite.Used=true;PendingSite=null;State=RunState.Running;InstallSecret();Notice(choice.outcome);return true;
        }
        public bool ConfirmSecret(){
            if(State!=RunState.Secret||PendingSite==null||OpenedChests<2||SecretActive||ActiveEncounter!=null||bossSpawned||Enemies.Count>=Cap)return false;
            if(!Awaken(4,secretSpawn))return false;
            PendingSite.Used=true;PendingSite=null;SecretActive=true;EclipseDiscovered=true;State=RunState.Running;
            Notice("GUARDIÃO OCULTO · "+Data.secret.title);return true;
        }
        public bool DismissSite(){
            if(State!=RunState.Story&&State!=RunState.Secret&&State!=RunState.Encounter&&State!=RunState.Evidence)return false;
            suppressed=PendingSite;PendingSite=null;State=RunState.Running;return true;
        }
        private float EcosRand(){ecosRng^=ecosRng<<13;ecosRng^=ecosRng>>17;ecosRng^=ecosRng<<5;return (ecosRng&0xffffff)/16777216f;}
        private float LayoutRand(){layoutRng^=layoutRng<<13;layoutRng^=layoutRng>>17;layoutRng^=layoutRng<<5;return (layoutRng&0xffffff)/16777216f;}
        private float VariantRand(){variantRng^=variantRng<<13;variantRng^=variantRng>>17;variantRng^=variantRng<<5;return (variantRng&0xffffff)/16777216f;}
        private string PickVariant(){return Data.variants[(int)(VariantRand()*Data.variants.Length)].id;}
        private void PlaceEncounters(){
            if(!exploration||IsCrypt)return;
            if(!eventPlaced&&Time>=28){eventPlaced=true;string id=new[]{"invasion","caravan","salvage"}[(int)(LayoutRand()*3)];PlaceEncounter(id,(int)(LayoutRand()*4));}
            if(!chestPlaced&&Time>=60){chestPlaced=true;int j=(int)(LayoutRand()*4);for(int i=0;i<4;i++){int n=(j+i)%4;if(!Encounters.Exists(e=>(e.Site.Pos-Map.EventClearings[n]).Len<200)){PlaceEncounter("cursed",n);break;}}}
        }
        private void PlaceEncounter(string id,int clearing){
            if(ValleyContract&&clearing==0){
                for(int k=1;k<=3;k++)if(!Encounters.Exists(e=>(e.Site.Pos-Map.EventClearings[k]).Len<200)){clearing=k;break;}
            }
            var def=Array.Find(Data.encounters,e=>e.id==id);var p=Map.EventClearings[clearing];
            // Valid clearings are carved into the procedural outer reaches; no invisible obstacles at the marker.
            var site=new Site("eco-"+id,id=="cursed"?"cursed":"event",Map.Resolve(p,35)){EventId=id};Sites.Add(site);Encounters.Add(new FieldEncounter(def,site));Notice("Novo marco no mapa · "+def.name);
        }
        public bool ConfirmEncounter(){
            var e=PendingEncounter;if(State!=RunState.Encounter||e==null||e.Site.Used||ActiveEncounter!=null||SecretActive||bossSpawned||Guardian!=null||!ValleyContract&&Time>=Data.duration)return false;
            int n=e.Def.id=="invasion"?6:e.Def.id=="cursed"?3:3;
            if(Enemies.Count+n>Cap){Notice("A horda está cheia. Recua e tenta novamente.");return false;}
            var points=new List<Point>(n);
            for(int i=0;i<n;i++){
                Point p=Map.Resolve(e.Site.Pos+new Point(190,0).Rotate(i*6.2831853f/n),30);
                if((p-Pos).Len<110||!Map.Free(p,30)||points.Exists(q=>(q-p).Len<50)||(p-e.Site.Pos).Len>230){Notice("Posicionamento bloqueado. Recua e aproxima-te pelo centro.");return false;}points.Add(p);
            }
            e.Required=e.Def.id=="invasion"||e.Def.id=="cursed"?n:0;
            e.Site.Used=true;e.Active=true;e.Left=e.Def.time;PendingSite=null;State=RunState.Running;
            for(int i=0;i<n;i++){string enemy=IsAsh?(e.Def.id=="cursed"?new[]{"knight","cinder","ashscorpion"}[i]:new[]{"cinder","ashscorpion","cinder","knight","ashscorpion","brute"}[i]):IsRuins?(e.Def.id=="cursed"?new[]{"knight","chime","cinderbound"}[i]:new[]{"husk","chime","shade","knight","cinderbound","brute"}[i]):IsWinter?(e.Def.id=="cursed"?new[]{"knight","snowhound","frostling"}[i]:new[]{"frostling","snowhound","shade","knight","frostling","snowhound"}[i]):(e.Def.id=="cursed"?new[]{"knight","spider","wolf"}[i]:new[]{"husk","wolf","shade","knight","spider","brute"}[i]);
                var foe=Spawn(enemy,points[i],e.Def.id=="cursed"?PickVariant():"");foe.Encounter=e.Def.id;foe.Recover=1.1f;}
            if(e.Def.id=="salvage")for(int i=0;i<3;i++)e.Fragments.Add(Map.Resolve(e.Site.Pos+new Point(128,0).Rotate(i*2.0943951f+.5f),18));
            Notice(e.Def.name+" · "+e.Def.desc);return true;
        }
        private void UpdateEncounter(){
            var e=ActiveEncounter;if(e==null)return;
            if(e.Def.id=="caravan"&&(Pos-e.Site.Pos).Len<=FieldEncounter.Circle)e.Progress+=Dt;
            if(e.Def.id=="salvage")e.Fragments.RemoveAll(p=>(Pos-p).Len<=27&&Map.Clear(Pos,p));
            bool done=e.Def.id=="caravan"?e.Progress>=15:e.Def.id=="salvage"?e.Fragments.Count==0:e.Slain>=e.Required;
            if(done){e.Active=false;e.Complete=true;EncountersWon++;EventMarks+=e.Def.reward;
                var item=RegionalGear(EcosRand());string rarity=e.Def.id=="cursed"&&EcosRand()<.35f?"epic":"rare";Loot.AddGear(Data,item.id,rarity,ecosRng);Loot.AddMaterial("essence",e.Def.id=="cursed"?3:2);
                Notice("Eco vencido · "+e.Def.name+" · +"+e.Def.reward+" marcas e "+item.name);
            }else if((e.Left=Max(0,e.Left-Dt))<=0){e.Active=false;e.Failed=true;Notice("Eco encerrado · "+e.Def.name+" · sem recompensa especial");}
        }
        private float LootRand(){lootRng^=lootRng<<13;lootRng^=lootRng>>17;lootRng^=lootRng<<5;return (lootRng&0xffffff)/16777216f;}
        private void RecordLoot(Enemy e){
            if(!string.IsNullOrEmpty(e.Def.drop)&&(e.Boss||e.Def.id==Data.eliteId||e.Variant!=""||LootRand()<.24f)){
                Loot.AddMaterial(e.Def.drop,e.Boss?3:e.Def.id==Data.eliteId||e.Variant!=""?2:1);
                if(Legendary("cloak")&&++materialDrops%3==0)Loot.AddMaterial(e.Def.drop,1);
            }
            bool elite=e.Def.id==Data.eliteId||e.Variant!="";
            if(e.Secret){Loot.AddGear(Data,Data.secret.reward,SecretWins==0&&!previousDusk?"legendary":"epic",lootRng);return;}
            if(e.Boss||elite||Kills%24==0||LootRand()<.012f){
                string rarity;float roll=LootRand();
                if(e.Boss)rarity=roll<.25f?"legendary":"epic";
                else if(elite)rarity=roll<.18f?"epic":"rare";
                else rarity=roll<.01f?"legendary":roll<.06f?"epic":roll<.23f?"rare":roll<.60f?"uncommon":"common";
                var item=RegionalGear(LootRand());Loot.AddGear(Data,item.id,rarity,lootRng);Notice("Achado · "+item.name+" · "+Data.rarities[Arsenal.Rank(Data,rarity)].name);
            }
        }
        private GearDef RegionalGear(float roll)=>IsAsh?Arsenal.Def(Data,AshRules.LootPool[(int)(roll*AshRules.LootPool.Length)]):IsRuins?Arsenal.Def(Data,RuinsRules.LootPool[(int)(roll*RuinsRules.LootPool.Length)]):IsCrypt?Arsenal.Def(Data,CryptRules.LootPool[(int)(roll*CryptRules.LootPool.Length)]):IsWinter?Arsenal.Def(Data,WinterRules.LootPool[(int)(roll*WinterRules.LootPool.Length)]):Data.gear[(int)(roll*15)];
        private bool previousDusk;
        private float Rand(){rng^=rng<<13;rng^=rng>>17;rng^=rng<<5;return (rng&0xffffff)/16777216f;}
        private static float Max(float a,float b)=>Math.Max(a,b);
        private static float Min(float a,float b)=>Math.Min(a,b);
        private static float Down(float a)=>Max(0,a-Dt);
        public int Rank(string id)=>Levels.TryGetValue(id,out var n)?n:0;
        public Enemy Spawn(string id,Point pos,string variant="")=>SpawnLimited(id,pos,variant,Cap);
        private Enemy SpawnLimited(string id,Point pos,string variant,int limit){
            if(Enemies.Count>=limit)return null;
            EnemyDef def=Array.Find(Data.enemies,e=>e.id==id);
            if(def==null)throw new ArgumentException(id);if(variant!=""&&Array.Find(Data.variants,v=>v.id==variant)==null)throw new ArgumentException(variant);if(id==Data.bossId||id==Data.secret.id)variant="";
            pos=Map.Resolve(pos,def.radius*.65f);var foe=new Enemy{Def=def,Pos=pos,Previous=pos,Hp=def.hp*EcosRules.Health(variant),MaxHp=def.hp*EcosRules.Health(variant),Variant=variant,Uid=++uid,Boss=id==Data.bossId||id==Data.secret.id,Secret=id==Data.secret.id,Recover=.3f+Rand()*.7f};
            Enemies.Add(foe);return foe;
        }
        private bool SpawnNear(string id,bool allowVariant=false){
            if(Enemies.Count>=Cap)return false;float a=Rand()*6.283185f;float distance=470+Rand()*170;
            var def=Array.Find(Data.enemies,e=>e.id==id);
            for(int i=0;i<12;i++){Point p=Map.SpawnNear(Pos,a+i*.5235988f,distance,def.radius*.65f);
                if((p-Pos).Len>=360&&Map.Free(p,def.radius*.65f))return Spawn(id,p,allowVariant&&exploration&&Time>=42&&VariantRand()<Math.Min(.16f,.07f+Time*.0004f)&&!Enemies.Exists(e=>!e.Dead&&e.Variant!="")?PickVariant():"")!=null;}return false;
        }
        public static int SpawnCost(string id)=>id=="brute"||id=="knight"||id=="cinderbound"?3:id=="wolf"||id=="shade"||id=="spider"||id=="snowhound"||id=="chime"||id=="ashscorpion"?2:1;
        private string PickWave(){
            float total=0;foreach(var w in Data.waves)if(Time>=w.at&&(IsWinter||IsAsh||exploration||w.id!="spider"&&w.id!="knight"))total+=w.weight;
            float v=Rand()*total;foreach(var w in Data.waves)if(Time>=w.at&&(IsWinter||IsAsh||exploration||w.id!="spider"&&w.id!="knight")){v-=w.weight;if(v<=0)return w.id;}
            return Data.waves[0].id;
        }
        private Enemy Target(float radius){
            Enemy best=null;float score=float.MaxValue;
            foreach(var e in Enemies){if(e.Dead||!Map.Clear(Pos,e.Pos))continue;float d=(e.Pos-Pos).Len;if(d>=radius+e.Def.radius)continue;float s=d-(e.Wind>0?55:0)-(e.Mark>0?20:0);if(s<score){best=e;score=s;}}
            return best;
        }
        private void Fx(string kind,Point pos,float radius,float duration,Point aim,float cosine=-1){
            if(Effects.Count>=32)Effects.RemoveAt(0);
            Effects.Add(new Effect{Kind=kind,Pos=pos,Radius=radius,Left=duration,Total=duration,Aim=aim,Cosine=cosine});
        }
        private void HurtEnemy(Enemy e,float amount,bool salt,float pressure,string source="Aço",bool arcane=false,string element=""){
            if(e.Dead)return;float multiplier=element=="fire"?e.Def.fire:element=="venom"?e.Def.venom:arcane?e.Def.arcane:salt||element=="salt"?e.Def.salt:e.Def.steel;
            if(element==""&&!salt&&!arcane&&Rand()<Crit){amount*=CriticalMultiplier;if(critHealClock<=0&&(Legendary("fang")||Set("twilight"))){Hp=Min(MaxHp,Hp+2);critHealClock=.5f;}}
            float applied=Min(e.Hp,amount*multiplier);
            DamageBySkill[source]=(DamageBySkill.TryGetValue(source,out var previous)?previous:0)+applied;
            e.Hp-=amount*multiplier;if(applied>0)e.SinceHit=0;e.Flash=.12f;Fx("impact",e.Pos,20,.16f,AttackDirection);
            if(e.BreakLock<=0){e.Pressure+=pressure;e.PressureHold=1.7f;}
            if(e.Pressure>=100&&e.Hp>0){e.Pressure=0;e.Stagger=e.Boss?.38f:.7f;e.BreakLock=e.Boss?3.4f:1.1f;if(e.Wind>0)Interrupts++;e.Wind=0;e.Recover=Max(e.Recover,.65f);Breaks++;Fx("break",e.Pos,e.Def.radius+14,.28f,AttackDirection);}
            if(e.Hp<=0){e.Dead=true;Kills++;if(IsWinter&&WinterRules.Target(e.Def.id))WinterKills++;if(IsRuins&&RuinsRules.Target(e.Def.id))RuinsKills++;if(e.Variant!=""){VariantKills++;if(e.Variant=="volatile"&&Hazards.Count<64)Hazards.Add(new Hazard{Pos=e.Pos,Radius=EcosRules.VolatileRadius,Left=1.1f,Total=1.1f,Damage=e.AttackDamage,Owner=e.Uid,Source="Eco Volátil",Element="arcane"});}
                var field=ActiveEncounter;if(field!=null&&e.Encounter==field.Def.id)field.Slain++;RecordLoot(e);if(Legendary("bellcharm"))skillClock=Max(0,skillClock-.5f);Hp=Min(MaxHp,Hp+KillHeal);if(Pickups.Count<400)Pickups.Add(new Pickup{Pos=e.Pos,Value=e.Def.xp});else Pickups[0].Value+=e.Def.xp;
                if(e.Def.id==Data.eliteId)EliteDefeated=true;
                if(e.Guardian!=0)FellGuardian(e);
                else if(e.Secret){SecretWins++;SecretActive=false;Hp=Min(MaxHp,Hp+30);Potions++;clearedSecretOwner=e.Uid;Notice(Data.secret.title+" derrotado · caçada principal continua");}
                else if(e.Boss&&!ValleyContract&&(!IsCrypt||CryptSeals==3)){winPending=true;if(IsCrypt)clearedPhaseOwners.Add(e.Uid);}}
            else if(e.Boss){int old=e.Phase;e.Phase=e.Hp<e.MaxHp*.34f?3:e.Hp<e.MaxHp*.67f?2:1;if(e.Phase>old){e.Wind=0;e.Recover=1.15f;e.NextPattern=0;clearedPhaseOwners.Add(e.Uid);Fx("phase",e.Pos,126,.65f,AttackDirection);}}
        }
        private void WeaponHit(Enemy e,float amount,float pressure,string source){
            if(e.Dead)return;MasteryXP=Math.Min(30,MasteryXP+1);
            HurtEnemy(e,amount,false,pressure,source);
            if(Oil!=""&&!e.Dead){HurtEnemy(e,amount*.45f*(1+Kit.Stats.elementAmp),false,0,Oil=="fire"?"Óleo de Brasa":Oil=="salt"?"Óleo de Sal Pálido":"Óleo de Teia Ácida",false,Oil);}
        }
        private void Pulse(float radius,float power,bool salt,float pressure,string kind,string source="Bastião"){
            foreach(var foe in Enemies)if(!foe.Dead&&(foe.Pos-Pos).Len<=radius+foe.Def.radius&&Map.Clear(Pos,foe.Pos))HurtEnemy(foe,power,salt,pressure,source);
            Fx(kind,Pos,radius,.45f,AttackDirection);
        }
        private void Begin(int p,Point aim,float total,float windup,bool riposte=false){
            if(p<4){float tempo=(float)Math.Sqrt(WeaponTempo);total*=tempo;windup*=tempo;}visualWind=windup;visualRecovery=0;ActionPose=p;ImpactVisualLeft=0;Animation=total;animationTotal=total;actionClock=total;AttackDirection=aim;pendingAction=p;impactLeft=windup;pendingRiposte=riposte;
        }
        private void CancelAction(){pendingAction=-1;impactLeft=0;Animation=0;actionClock=0;ImpactVisualLeft=0;}
        private void Impact(){
            int p=pendingAction;pendingAction=-1;ImpactVisualLeft=EdrikMotion.ImpactTime;visualRecovery=Math.Max(0,Animation-ImpactVisualLeft);
            if(p<3)Basic(p+1,AttackDirection);else if(p==3)Heavy(AttackDirection,pendingRiposte);else if(p==4)Ward();else Oath();
        }
        private void Basic(int form,Point aim){
            float power=(form==1?.85f:form==2?1.05f:1.65f)*WeaponPower;float radius=Range+(form==3?30:form==2?12:0);
            float cosine=WeaponId=="spear"?.60f:WeaponId=="greatsword"&&form==1?-1:form==3?-1:form==2?.60f:-.05f;
            bool hit=false;
            foreach(var foe in Enemies){if(foe.Dead||!Shape.Sector(foe.Pos,Pos,aim,radius+foe.Def.radius,cosine)||!Map.Clear(Pos,foe.Pos))continue;
                bool mark=foe.Mark>0;WeaponHit(foe,Damage*power*(form==2&&mark?(WeaponId=="fang"?1.65f:1.28f):1)*(form==3?1+Finish:1),((form==1?15:form==2?27:50)+(form==2&&mark?18:0))*WeaponPressure,form==1?"Talho":form==2?"Estocada":"Ceifa");
                if(form==2){if(mark){MarksConsumed++;if(Legendary("archiveSeal")&&Rank("chain")>0&&archiveClock<=0){chainClock=Max(0,chainClock-(WeaponId=="fang"?1.8f:1.0f));archiveClock=2.5f;ArchiveProcs++;Fx("salt",Pos,42,.25f,aim);}}foe.Mark=0;}else foe.Mark=4;hit=true;
            }
            if(hit){if(form==3&&Combo==2&&comboLeft>0)ComboFinishes++;Combo=form;comboLeft=3;Bravery=Math.Min(6,Bravery+(form==3?2:1));}
            if(hit){if(form==3&&Kit.Specialization=="duelist")heavyClock=Max(0,heavyClock-.8f);weaponHits++;if(WeaponId=="runeaxe"&&form==3){WeaponProcs++;Pulse(100,RunePower*.32f,true,18,"salt","Inscrição do machado");}
                if(Legendary("blade")&&weaponHits%4==0){WeaponProcs++;Pulse(Range+22,Damage*.60f,false,16,"cleave","Eco da lâmina");}}
            Fx(cosine<-.5f?"cleave":cosine>.5f?"thrust":"slash",Pos,radius,.32f,aim,cosine);autoClock=Max(.22f,Interval*(form==3?1.05f:.92f));
        }
        private void Heavy(Point aim,bool riposte){
            counter=0;bool hit=false;
            heavyClock=Max(.6f,2.65f*WeaponTempo*(float)Math.Pow(.82,Rank("heavy")));
            float heavyRadius=Range+HeavyReach+(riposte&&Legendary("spear")?20:0),heavyCos=WeaponId=="spear"?.60f:WeaponId=="greatsword"?-.05f:.38f;
            foreach(var foe in Enemies){if(foe.Dead||!Shape.Sector(foe.Pos,Pos,aim,heavyRadius+foe.Def.radius,heavyCos)||!Map.Clear(Pos,foe.Pos))continue;
                WeaponHit(foe,Damage*(1+Kit.Stats.treeDamage)*((1.9f+.15f*Rank("heavy"))*(Kit.Weapon?.heavyPower??1)+Kit.Stats.heavyPower+(Legendary("greatsword")?.2f:0))*(riposte?1.5f:1)*(foe.Mark>0?1.12f:1),(66+(riposte?20:0)+(foe.Wind>0?12:0))*WeaponPressure*(Legendary("mace")?1.3f:1),riposte?"Contra-ataque":"Golpe forte");foe.Mark=0;hit=true;
            }
            Fx(heavyCos>.5f?"thrust":heavyCos<0?"slash":"lunge",Pos,heavyRadius,.4f,aim,heavyCos);
            if(Rank("rift")>0){EvolutionTriggers++;Point end=Pos+aim*(Range+100);
                foreach(var foe in Enemies)if(!foe.Dead&&Shape.Capsule(foe.Pos,Pos,end,44+foe.Def.radius)&&Map.Clear(Pos,foe.Pos))HurtEnemy(foe,RunePower*.65f,true,26,"Fenda do Vigia");
                Fx("rift",Pos,(end-Pos).Len,.45f,aim);}
            if(riposte&&hit){if(Legendary("cinderMantle")&&guardTalent&&Rank("vow")>0&&cinderClock<=0){Shield=Max(Shield,1.6f);CinderProcs++;cinderClock=3;Pulse(108,RunePower*.35f,false,18,"vow","Vigília das Brasas");}if(Legendary("archiveVest")&&guardTalent&&WeaponId=="mace"){Shield=Max(Shield,1.4f);Pulse(94,RunePower*.30f,true,18,"salt","Voto do Inventário");ArchiveProcs++;}Ripostes++;Bravery=Math.Min(6,Bravery+2);if(Rank("revenge")>0)Vow();}
        }
        private void Vow(){
            if(Rank("vow")==0)return;Vows++;bool evolved=Rank("revenge")>0;
            if(evolved){EvolutionTriggers++;Shield=Max(Shield,.65f);}
            Pulse((evolved?128:100)+8*Rank("vow"),Damage*(.62f+.18f*Rank("vow"))*(evolved?1.4f:1),false,30+7*Rank("vow"),"vow",evolved?"Revanche do Vigia":"Voto da Guarda");
        }
        private void Chain(){
            int rank=Rank("chain");if(rank==0||chainClock>0||DashLeft>0)return;
            var target=Target(220);if(target==null)return;
            Chains++;bool evolved=Rank("stormcrown")>0;if(evolved)EvolutionTriggers++;
            chainClock=3.6f;Point origin=Pos;var visited=new HashSet<int>();float power=RunePower*(.48f+.12f*rank)*(evolved?1.35f:1);
            for(int i=0;i<rank+1+(evolved?2:0)&&target!=null;i++){
                visited.Add(target.Uid);Point delta=target.Pos-origin;
                Fx("chain",origin,delta.Len,.38f,delta.Unit);
                HurtEnemy(target,power,false,24,evolved?"Coroa da Tormenta":"Corrente Rúnica",true);
                if(i==0&&Legendary("cinderHeart")&&WeaponId=="runeaxe"&&Rank("rune")>=2&&cinderClock<=0){cinderClock=3;CinderProcs++;Pulse(120,RunePower*.30f,true,15,"salt","Eco da badalada");}
                if(evolved&&!target.Boss&&!target.Dead&&target.BreakLock<=0){if(target.Wind>0)Interrupts++;target.Wind=0;target.Stagger=Max(target.Stagger,.28f);target.Recover=Max(target.Recover,.4f);target.BreakLock=1.1f;}
                origin=target.Pos;power*=.82f;target=null;float best=155;
                foreach(var foe in Enemies){float d=(foe.Pos-origin).Len;if(!foe.Dead&&!visited.Contains(foe.Uid)&&d<best&&Map.Clear(origin,foe.Pos)){target=foe;best=d;}}
            }
        }
        private float WardRadius=>142+17*Rank("rune")+(Legendary("runeaxe")?28:0);
        private void Ward(){wardClock=(Set("saltcircle")?7:9)*(1-WardCut);Shield=Max(Shield,1.2f+WardExtra);wardCharge=true;Pulse(WardRadius,RunePower*(.76f+.25f*Rank("rune"))*(Legendary("runeaxe")?1.3f:1),true,44,"ward");if(Legendary("ashcharm"))Hp=Min(MaxHp,Hp+8);if(IsAsh&&Legendary("ashMantle")&&guardTalent){Heat=Max(0,Heat-30);AshProcs++;}if(Legendary("ashSigil")&&Oil=="salt"&&Rank("rune")>=2&&ashClock<=0){ashClock=3;AshProcs++;Pulse(120,RunePower*.35f,true,18,"salt","Fusão do Cinábrio");}if(Rank("voidseal")>0)sealEcho=.55f;}
        private void Oath(){
            int charges=Bravery;Bravery=0;float r=142+9*charges;skillClock=Data.skillCd*(1-AbilityCut);if(Kit.Specialization=="duelist")autoClock=0;if(Kit.Specialization=="vanguard")Shield=Max(Shield,1.2f+charges*.2f);if(Set("iron"))Shield=Max(Shield,2.2f);if(Legendary("mantle"))Shield=Max(Shield,1.8f);
            Pulse(r,Damage*(2.05f+charges*.24f)*(1+Amp),false,65+charges*6,"oath","Juramento");
            if(charges>=4){Pulse(r+25,RunePower*.32f*(1+Amp),true,20,"salt","Juramento");Shield=Max(Shield,.8f);}
            if(charges==6){echo=.65f;heavyClock=Max(0,heavyClock-.8f);}
        }
        private void Auto(){
            if(actionClock>0||DashLeft>0)return;var target=Target(500);if(target==null)return;float dist=(target.Pos-Pos).Len;
            Point aim=(target.Pos-Pos).Unit;
            if(counter>0&&dist<Range+HeavyReach-12+(Legendary("spear")?20:0))Begin(3,aim,.48f,.11f,true);
            else if(skillClock<=0&&dist<142+9*Bravery&&(Bravery>=4||target.Boss||Hp<MaxHp*.35f))Begin(5,aim,.58f,.16f);
            else if(wardClock<=0&&dist<WardRadius)Begin(4,aim,.46f,.10f);
            else if(heavyClock<=0&&dist<Range+HeavyReach-15)Begin(3,aim,.48f,.13f);
            else if(autoClock<=0){var near=Target(Range+20);if(near!=null){int form=comboLeft<=.11f?0:Combo%3;Begin(form,(near.Pos-Pos).Unit,.32f,.08f);}}
        }
        public void Hit(float amount,string source="impacto",string element="steel"){
            if(State!=RunState.Running||amount<=0)return;
            if(DashLeft>0){if(inv>0){Reflexes++;Bravery=Math.Min(6,Bravery+1);counter=1.4f;inv=0;Fx("reflex",Pos,70,.4f,Direction);Vow();}return;}
            if(inv>0)return;inv=.45f;
            if(HasEmber){HasEmber=false;Notice("A brasa absorveu o golpe.");return;}
            PlayerFlash=.25f;
            if(Shield>0){amount*=.28f;if(wardCharge){wardCharge=false;Parries++;counter=1.4f;Bravery=Math.Min(6,Bravery+1);Pulse(95,Damage*.42f,true,18,"salt");Vow();}}
            LastThreat=source;Hp-=amount*(Tonic?.88f:1)*(1-Min(.75f,Defense))*(1-(element=="arcane"?ArcaneRes:element=="venom"?VenomRes:element=="fire"?FireRes:SteelRes));if(Hp<=0){if(Legendary("plate")&&!lastStand){lastStand=true;Hp=MaxHp*.25f;Shield=Max(Shield,1.2f);WeaponProcs++;}else{Hp=0;State=RunState.Lost;}}
        }
        private void Fire(Enemy e,Point aim,float factor,float speed=250,float life=3,string element="arcane"){if(Shots.Count<128)Shots.Add(new Shot{Pos=e.Pos,Vel=aim*speed,Life=life,Damage=e.AttackDamage*factor,Owner=e.Uid,Source=e.Def.name,Element=element});}
        private void Attack(Enemy e){
            if(e.Guardian!=0){
                if(ValeGuardians.Hits(e,Pos))Hit(e.AttackDamage,e.Def.name,e.Guardian==4?"arcane":"steel");
                return;
            }
            string a=e.Def.attack; Point aim=e.Aim;float radius=e.AttackRadius;
            if(e.Secret){int n=e.Phase==3?6:4;for(int i=0;i<n;i++)Fire(e,aim.Rotate(6.2831853f*i/n),1,310,1.7f);
                if(e.Phase>=2&&Hazards.Count<64)Hazards.Add(new Hazard{Pos=e.Target,Radius=82,Left=.6f,Total=.6f,Damage=e.AttackDamage,Annulus=true,Owner=e.Uid,Source=e.Def.name});return;}
            if(a=="chime"){if(Hazards.Count<64)Hazards.Add(new Hazard{Pos=e.Target,Radius=RuinsRules.ChimeRadius,Left=.7f,Total=.7f,Damage=e.AttackDamage,Owner=e.Uid,Source=e.Def.name,Annulus=true});return;}
            if(e.Def.id=="bell"&&e.Pattern==3){for(int j=0;j<3;j++)if(Hazards.Count<64){float wind=.75f+j*.42f;Hazards.Add(new Hazard{Pos=e.Target,Radius=RuinsRules.RingRadius(j),Left=wind,Total=wind,Damage=e.AttackDamage*.86f,Owner=e.Uid,Source=e.Def.name,Annulus=true});}return;}
            if(a=="orb"){Fire(e,aim,.8f);return;}
            if(a=="curse"){if(Hazards.Count<64)Hazards.Add(new Hazard{Pos=e.Target,Radius=CryptRules.CurseRadius,Left=.75f,Total=.75f,Damage=e.AttackDamage,Owner=e.Uid,Source=e.Def.name});return;}
            if(e.Def.id=="cryptwarden"&&e.Pattern==3){for(int j=0;j<3;j++)if(Hazards.Count<64)Hazards.Add(new Hazard{Pos=CryptRules.BoneRune(e.Target,e.Aim,j),Radius=CryptRules.BoneRadius,Left=.85f+.3f*j,Total=.85f+.3f*j,Damage=e.AttackDamage,Owner=e.Uid,Source=e.Def.name});return;}
            if(a=="venom"){if(Hazards.Count<64)Hazards.Add(new Hazard{Pos=e.Target,Radius=EcosRules.VenomRadius,Left=.8f,Total=.8f,Damage=e.AttackDamage,Owner=e.Uid,Source=e.Def.name,Element="venom"});return;}
            if(e.Def.id=="frostboss"&&e.Pattern==3){for(int j=0;j<3;j++)if(Hazards.Count<64)Hazards.Add(new Hazard{Pos=WinterRules.Crystal(e.Target,e.Aim,j),Radius=WinterRules.CrystalRadius,Left=.85f+.24f*j,Total=.85f+.24f*j,Damage=e.AttackDamage,Owner=e.Uid,Source=e.Def.name});return;}
            if(e.Def.id=="ashboss"&&(e.Pattern==1||e.Pattern==3)){int n=e.Pattern==3||e.Phase==3?3:2;for(int j=0;j<n&&Hazards.Count<64;j++){float w=.9f+j*.33f;Hazards.Add(new Hazard{Pos=AshRules.Eruption(e.Target,e.Aim,j),Radius=AshRules.EruptionRadius,Left=w,Total=w,Damage=e.AttackDamage,Owner=e.Uid,Source=e.Def.name,Element="fire"});}return;}
            if(e.Boss&&e.Pattern==3){for(int j=0;j<3;j++)if(Hazards.Count<64)Hazards.Add(new Hazard{Pos=EcosRules.BossSeal(e.Target,e.Aim,j),Radius=EcosRules.BossSealRadius,Left=.65f+.25f*j,Total=.65f+.25f*j,Damage=e.AttackDamage*.9f,Owner=e.Uid,Source=e.Def.name});return;}
            if(e.Boss&&e.Pattern==0){for(int j=0;j<BossVolleyCount(e);j++){if(e.Def.id=="frostboss")Fire(e,BossVolleyAim(e,j),.78f,290,2.4f);else Fire(e,BossVolleyAim(e,j),.78f,element:e.Def.id=="ashboss"?"fire":"arcane");}return;}
            if(e.Boss&&e.Pattern==1){for(int j=0;j<2+(e.Phase==3?1:0);j++)if(Hazards.Count<64)Hazards.Add(new Hazard{Pos=e.Target,Radius=60+j*65,Left=.48f+j*.32f,Total=.48f+j*.32f,Damage=e.AttackDamage*.85f,Annulus=true,Owner=e.Uid,Source=e.Def.name});return;}
            if(a=="pounce"){Point old=e.Pos;e.Pos=e.Target;Point path=e.Pos-old;float t=path.Len2==0?0:Max(0,Min(1,(Pos-old).Dot(path)/path.Len2));if((Pos-(old+path*t)).Len<radius&&Map.Clear(old,Pos))Hit(e.AttackDamage,e.Def.name);return;}
            if(Shape.Disc(Pos,e.Target,radius)&&Map.Clear(e.Pos,Pos))Hit(e.AttackDamage,e.Def.name,e.Def.id=="ashboss"||e.Def.id=="cinder"?"fire":"steel");
            if(e.Boss&&e.Phase>=2&&e.Def.id!="frostboss")for(int j=0;j<6+e.Phase*2;j++)Fire(e,new Point(1,0).Rotate(j*6.283185f/(6+e.Phase*2)),.68f,element:e.Def.id=="ashboss"?"fire":"arcane");
        }
        public static int BossVolleyCount(Enemy e)=>e.Def.id=="frostboss"?WinterRules.VolleyCount(e.Phase):VolleyCount(e.Phase);
        public static Point BossVolleyAim(Enemy e,int j)=>e.Def.id=="frostboss"?WinterRules.VolleyAim(e.Aim,j,e.Phase):VolleyAim(e.Aim,j,e.Phase);
        public static float BossProjectileReach(Enemy e)=>e.Def.id=="frostboss"?696:750;
        public static int VolleyCount(int phase)=>phase==3?7:5;
        public static Point VolleyAim(Point aim,int j,int phase)=>aim.Rotate((j-(VolleyCount(phase)-1)*.5f)*.21f);
        private void EnemyStep(Enemy e){
            if(e.Dead)return;e.SinceHit+=Dt;e.Hp=Min(e.MaxHp,e.Hp+EcosRules.Regeneration(e.Variant,e.SinceHit,e.MaxHp)*Dt);e.Mark=Down(e.Mark);e.Flash=Down(e.Flash);e.StrikeLeft=Down(e.StrikeLeft);e.Previous=e.Pos;e.Recover=Down(e.Recover);e.Stagger=Down(e.Stagger);e.BreakLock=Down(e.BreakLock);e.PressureHold=Down(e.PressureHold);if(e.PressureHold<=0)e.Pressure=Max(0,e.Pressure-18*Dt);
            if(e.Stagger>0)return;
            if(e.Wind>0){e.Wind=Down(e.Wind);if(e.Wind<=0){Attack(e);e.StrikeLeft=.24f;e.Recover=e.Boss?1.0f-.13f*(e.Phase-1):1.3f;}return;}
            if(e.Guardian!=0){GuardianStep(e);return;}
            Point delta=Pos-e.Pos;float reach=e.Def.attack=="chime"?250:e.Def.attack=="curse"?240:e.Def.attack=="venom"?180:e.Def.attack=="orb"?230:e.Def.attack=="pounce"?95:(e.Def.id=="frostboss"||e.Def.id=="cryptwarden"||e.Def.id=="bell"||e.Def.id=="ashboss")?180:e.Boss?125:e.Def.radius+43;
            if(delta.Len<=reach&&e.Recover<=0&&(e.Boss||activeThreats<ThreatLimit)&&Map.Clear(e.Pos,Pos)){
                Point lead=PlayerVelocity*.22f;if(lead.Len>60)lead=lead.Unit*60;
                e.Target=e.Def.attack=="chime"||e.Def.attack=="orb"||e.Def.attack=="pounce"||e.Def.attack=="venom"||e.Def.attack=="curse"?Pos+lead:Pos;
                if(e.Def.attack=="pounce")e.Target=Map.Move(e.Pos,e.Target-e.Pos,e.Def.radius*.65f);
                e.Aim=(e.Target-e.Pos).Unit;if(e.Aim.Len2<.01f)e.Aim=new Point(1,0);
                e.Pattern=e.Boss&&!e.Secret?e.NextPattern++%(e.Phase==3?4:3):0;if(!e.Boss)activeThreats++;
                e.AttackRadius=e.Secret?154+22*(e.Phase-1):e.Def.id=="frostboss"?116:e.Boss?100:e.Def.attack=="curse"?CryptRules.CurseRadius:e.Def.attack=="venom"?EcosRules.VenomRadius:e.Def.attack=="slam"?78:e.Def.attack=="pounce"?34:e.Def.radius+20;
                e.Wind=e.Def.attack=="chime"?1.0f:e.Def.attack=="curse"?.92f:e.Def.attack=="venom"?.72f:e.Def.attack=="pounce"?.48f:e.Def.id=="frostboss"?1.02f-.09f*(e.Phase-1):e.Boss?.86f-.07f*(e.Phase-1):e.Def.attack=="slam"?.66f:.44f;e.WindTotal=e.Wind;if(e.Def.attack=="chime"||e.Def.id=="bell"&&e.Pattern==3)BellCue++;return;
            }
            if(e.StrikeLeft>0||(e.Def.attack=="slam"&&e.Recover>.65f)||e.Boss&&e.Recover>.65f)return;
            bool clear=Map.Clear(e.Pos,Pos);Point steer=new Point(0,0);float sign=e.Uid%2==0?1:-1;
            if(!clear)steer=IsCrypt?(CryptRules.Waypoint(e.Pos,Pos)-e.Pos).Unit:delta.Unit;
            else if(e.Def.attack=="curse"||e.Def.attack=="chime"){if(delta.Len<145)steer=delta.Unit*(-1);else if(delta.Len>205)steer=delta.Unit;else steer=delta.Unit.Rotate(sign*1.57f)*.4f;}
            else if(e.Def.attack=="venom"){if(delta.Len<100)steer=delta.Unit*(-1);else if(delta.Len>165)steer=delta.Unit;else steer=delta.Unit.Rotate(sign*1.57f)*.5f;}
            else if(e.Def.attack=="orb"){if(delta.Len<150)steer=delta.Unit*(-1)+delta.Unit.Rotate(sign*1.57f)*.25f;else if(delta.Len>215)steer=delta.Unit;else steer=delta.Unit.Rotate(sign*1.57f)*.65f;}
            else if(e.Def.attack=="pounce"&&delta.Len>reach*.65f)steer=(delta.Unit+delta.Unit.Rotate(sign*1.57f)*(delta.Len>200?.18f:.48f)).Unit;
            else if(delta.Len>reach*.65f)steer=delta.Unit;
            if(steer.Len2<.00001f)return;e.Pos=Map.Steer(e.Pos,steer*(e.Def.speed*EcosRules.Speed(e.Variant)*Dt*(e.Boss?1+.12f*(e.Phase-1):1)),e.Def.radius*.65f,e.Uid);e.StepDistance+=(e.Pos-e.Previous).Len;
        }
        public bool Eligible(Upgrade u){if(Rank(u.id)>=u.max)return false;if(u.req!=null)foreach(var req in u.req)if(Rank(req.id)<req.rank)return false;return true;}
        public void AddXP(float value){
            XP+=value;if(State!=RunState.Running||XP<XPNeed)return;
            Choices.Clear();var list=new List<Upgrade>();foreach(var u in Data.upgrades)if(Eligible(u))list.Add(u);
            if(list.Count==0)return;
            XP-=XPNeed;Level++;XPNeed=(float)Math.Ceiling(18*Math.Pow(1.21,Level-1)+Level*2);
            var evolution=list.Find(u=>u.req!=null&&u.req.Length>0);if(evolution!=null){Choices.Add(evolution);list.Remove(evolution);}
            for(int i=Choices.Count;i<3&&list.Count>0;i++){int j=(int)(Rand()*list.Count);Choices.Add(list[j]);list.RemoveAt(j);}State=RunState.Upgrade;
        }
        public bool Choose(string id){
            if(State!=RunState.Upgrade||!Choices.Exists(x=>x.id==id&&Eligible(x)))return false;
            Levels[id]=Rank(id)+1;
            switch(id){case "blade":Damage*=1.24f;break;case "tempo":Interval*=.87f;break;case "reach":Range+=18;break;case "vigor":MaxHp+=20;Hp=Min(MaxHp,Hp+30);break;case "swift":Speed*=1.1f;break;case "magnet":Magnet+=47;break;case "crit":Crit=Min(.70f,Crit+.07f);break;case "regen":Regen+=.7f;break;case "potion":Potions++;Hp=Min(MaxHp,Hp+15);break;}
            Choices.Clear();State=RunState.Running;return true;
        }
        public void Step(Point move,bool dash){
            if(State!=RunState.Running)return;Tick++;Time=Tick*Dt;ImpactVisualLeft=Down(ImpactVisualLeft);PlayerFlash=Down(PlayerFlash);NoticeTime=Down(NoticeTime);
            DashClock=Down(DashClock);DashLeft=Down(DashLeft);inv=Down(inv);Shield=Down(Shield);counter=Down(counter);Animation=Down(Animation);comboLeft=Down(comboLeft);actionClock=Down(actionClock);autoClock=Down(autoClock);heavyClock=Down(heavyClock);wardClock=Down(wardClock);skillClock=Down(skillClock);chainClock=Down(chainClock);critHealClock=Down(critHealClock);archiveClock=Down(archiveClock);cinderClock=Down(cinderClock);ashClock=Down(ashClock);if(comboLeft<=0)Combo=0;
            if(Shield<=0)wardCharge=false;
            if(echo>0){echo=Down(echo);if(echo<=0)Pulse(180,Damage*.6f*(1+Amp),false,27,"oath","Juramento");}
            if(sealEcho>0){sealEcho=Down(sealEcho);if(sealEcho<=0){EvolutionTriggers++;Shield=Max(Shield,1.2f);Pulse(142+17*Rank("rune"),RunePower*.7f,true,30,"voidseal","Selo do Vazio");}}
            Moving=move.Len2>.01f;if(Moving&&DashLeft<=0)Direction=move.Unit;
            if(dash&&DashClock<=0){DashLeft=EdrikMotion.DashTime;DashClock=Legendary("sabre")?2:2.8f;inv=.2f;if(Legendary("sabre")||Set("wind"))autoClock=0;if(Legendary("leather")||Set("wind"))Hp=Min(MaxHp,Hp+(Legendary("leather")?9:0)+(Set("wind")?7:0));dashAim=Direction;CancelAction();Fx("dash",Pos,52,.32f,dashAim);}
            Point oldPos=Pos;Pos=Map.Move(Pos,(DashLeft>0?dashAim:move.Len2>1?move.Unit:move)*(Speed*Dt*(DashLeft>0?3.3f:OnIce?WinterRules.IceMultiplier:1)),18);
            for(int i=Trails.Count-1;i>=0;i--){Trails[i].Left-=Dt;if(Trails[i].Left<=0)Trails.RemoveAt(i);}
            if(DashLeft>0&&Tick%4==0){if(Trails.Count>=6)Trails.RemoveAt(0);Trails.Add(new Trail{Pos=oldPos,Aim=dashAim,Left=.28f,Frame=EdrikMotion.Dash(dashAim,DashLeft)});}
            PlayerVelocity=(Pos-oldPos)*(1/Dt);StepDistance+=(Pos-oldPos).Len;Moving=(Pos-oldPos).Len2>.0001f;
            CryptStep();ResonanceStep();AshStep();if(State!=RunState.Running)return;PlaceEncounters();VisitValley();Explore();if(State!=RunState.Running)return;
            if(pendingAction>=0){impactLeft-=Dt;if(impactLeft<=0)Impact();}
            if(Hp<=MaxHp*.36f&&Potions>0){Potions--;Hp=Min(MaxHp,Hp+40+(Legendary("moon")?22:0));Fx("heal",Pos,58,.55f,Direction);}
            Hp=Min(MaxHp,Hp+Regen*Dt);
            Auto();Chain();
            spawnCredits=Min(6,spawnCredits+Dt*(1.15f+Min(Time,210)*.013f));
            spawnClock-=Dt;if(!IsCrypt&&spawnClock<=0&&Enemies.Count<Cap-2){if(waveQueued==null)waveQueued=PickWave();int cost=SpawnCost(waveQueued);
                if(spawnCredits>=cost){if(SpawnNear(waveQueued,true)){spawnCredits-=cost;waveQueued=null;}spawnClock=.15f;}}
            if(!ValleyContract&&!IsCrypt&&!eliteSpawned&&Time>=55)eliteSpawned=SpawnNear(Data.eliteId);
            if(!ValleyContract&&!IsCrypt&&!bossSpawned&&!SecretActive&&ActiveEncounter==null&&Time>=Data.duration)bossSpawned=SpawnNear(Data.bossId);
            activeThreats=ActiveThreats;
            for(int i=0;i<Enemies.Count&&State==RunState.Running;i++)EnemyStep(Enemies[i]);
            // Local separation spread across ticks; bounded, avoids exact overlaps.
            for(int i=Tick%3;i<Enemies.Count;i+=3){var e=Enemies[i];if(e.Dead||e.Guardian!=0||e.Wind>0||e.StrikeLeft>0||e.Stagger>0)continue;for(int j=i+1;j<Enemies.Count;j++){var b=Enemies[j];if(b.Dead||b.Guardian!=0||b.Wind>0||b.StrikeLeft>0||b.Stagger>0)continue;Point d=e.Pos-b.Pos;float min=(e.Def.radius+b.Def.radius)*.75f;if(d.Len2<min*min){Point v=d.Len2<.001f?new Point(1,0):d.Unit;float s=(min-d.Len)*.25f;e.Pos=Map.Move(e.Pos,v*s,e.Def.radius*.65f);b.Pos=Map.Move(b.Pos,v*(-s),b.Def.radius*.65f);}}}
            for(int i=Shots.Count-1;i>=0;i--){var s=Shots[i];if(s.Owner==clearedSecretOwner||clearedPhaseOwners.Contains(s.Owner)){Shots.RemoveAt(i);continue;}Point old=s.Pos;s.Pos+=s.Vel*Dt;s.Life-=Dt;if(!Map.Clear(old,s.Pos,3))s.Life=0;else if(Shape.Capsule(Pos,old,s.Pos,19)){Hit(s.Damage,s.Source,s.Element);s.Life=0;}if(s.Life<=0)Shots.RemoveAt(i);}
            for(int i=Hazards.Count-1;i>=0;i--){var h=Hazards[i];if(h.Owner==clearedSecretOwner||clearedPhaseOwners.Contains(h.Owner)){Hazards.RemoveAt(i);continue;}h.Left-=Dt;if(h.Left<=0){float d=(h.Pos-Pos).Len;if((!(IsCrypt||IsRuins||IsAsh)||Map.Clear(h.Pos,Pos))&&(h.Annulus?Shape.Annulus(Pos,h.Pos,h.Radius,22):Shape.Disc(Pos,h.Pos,h.Radius)))Hit(h.Damage,h.Source,h.Element);Hazards.RemoveAt(i);}}
            if(clearedSecretOwner>=0){Shots.RemoveAll(x=>x.Owner==clearedSecretOwner);Hazards.RemoveAll(x=>x.Owner==clearedSecretOwner);clearedSecretOwner=-1;}
            if(clearedPhaseOwners.Count>0){Shots.RemoveAll(s=>clearedPhaseOwners.Contains(s.Owner));Hazards.RemoveAll(h=>clearedPhaseOwners.Contains(h.Owner));clearedPhaseOwners.Clear();}
            Enemies.RemoveAll(e=>e.Dead);
            for(int i=Effects.Count-1;i>=0;i--){Effects[i].Left-=Dt;if(Effects[i].Left<=0)Effects.RemoveAt(i);}
            if(State==RunState.Lost)return;UpdateEncounter();if(winPending){State=RunState.Won;return;}
            for(int i=Pickups.Count-1;i>=0;i--){var p=Pickups[i];Point d=Pos-p.Pos;float len=d.Len;if(len<Magnet)p.Pos=Map.Move(p.Pos,d.Unit*(Max(200,400-len)*Dt),3);if(len<22){Pickups.RemoveAt(i);AddXP(p.Value);if(State==RunState.Upgrade)break;}}
            if(State==RunState.Running&&XP>=XPNeed)AddXP(0);
        }
    }
}
