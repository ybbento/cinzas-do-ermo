using System;
namespace Ermo.Production {
    [Serializable] public sealed class RegionDef : Named {
        public string bossId,eliteId,difficulty,recommend; public float duration; public int reward,terrainFrame; public Wave[] waves;
    }
    // Shared rules for the second contract: domain coordinates match terrain art and HUD.
    public static class WinterRules {
        public const int Goal=14,CacheReward=4;
        public const float IceRadius=142,IceMultiplier=.78f;
        public static readonly Point[] Patches={new Point(-910,-400),new Point(380,460),new Point(1110,-460)};
        public static readonly Point[] Clearings={new Point(-1700,-470),new Point(1710,470),new Point(800,1090),new Point(-790,-1090)};
        public static readonly Point CachePos=new Point(-1100,150);
        public static readonly string[] LootPool={"spear","sabre","runeaxe","mantle","cloak","moon","bellcharm"};
        public static float TrailY(float x)=>155*(float)Math.Sin(x/530)-65*(float)Math.Sin(x/230);
        public static bool OnIce(Point p)=>Array.Exists(Patches,q=>Shape.Disc(p,q,IceRadius));
        public static string Sector(Point p)=>p.X< -1450?"Passo dos Ausentes":p.X>1450?"Dentes da Geleira":Math.Abs(p.Y)>920?"Encostas do Inverno":"Estrada do degelo";
        public static bool Open(CampaignProgress q)=>q.Stage>=4;
        public static int Stage(CampaignProgress q)=>!Open(q)?0:q.winterKills<Goal?1:!q.heartCleared?2:3;
        public static bool Target(string id)=>id=="frostling"||id=="snowhound";
        public static Point Crystal(Point target,Point aim,int i)=>target+aim.Rotate(1.5707963f)*((i-1)*125);
        public const float CrystalRadius=70;
        public static int VolleyCount(int phase)=>phase==1?5:phase==2?7:9;
        public static Point VolleyAim(Point aim,int j,int phase)=>aim.Rotate((j-(VolleyCount(phase)-1)*.5f)*.18f);
        public static bool ContentValid(Content c){
            if(c.frost==null||c.frost.id!="frost"||c.frost.duration!=250||c.frost.reward!=20||c.frost.bossId!="frostboss"||c.frost.waves==null||c.frost.waves.Length!=4||c.winterCache==null||c.winterCache.id!="winterCache"||!Array.Exists(c.props,p=>p.id==c.winterCache.prop)||c.chronicle.frozenReward!=10||c.chronicle.heartReward!=16||c.chronicle.frozenGoal!=Goal)return false;
            foreach(var w in c.frost.waves)if(!Array.Exists(c.enemies,e=>e.id==w.id))return false;
            return Array.Exists(c.enemies,e=>e.id==c.frost.bossId)&&Array.Exists(c.enemies,e=>e.id==c.frost.eliteId)&&Array.TrueForAll(LootPool,id=>Array.Exists(c.gear,g=>g.id==id));
        }
        public static void Settle(Content c,ProfileData p,int kills,bool won,bool cache){
            var q=p.campaign;int before=q.winterKills;q.winterKills=Math.Min(Goal,q.winterKills+kills);
            if(before<Goal&&q.winterKills==Goal){p.marks+=c.chronicle.frozenReward;Arsenal.CreditGear(c,p,new GearEntry{template="spear",rarity="rare"});p.lastReport+=" · Mandíbulas do inverno +10 marcas e lança rara";}
            if(won){q.winterWins++;if(q.winterKills==Goal&&!q.heartCleared){q.heartCleared=true;p.marks+=c.chronicle.heartReward;Arsenal.CreditGear(c,p,new GearEntry{template="mantle",rarity="epic"});p.lastReport+=" · Coração congelado +16 marcas e manto épico";}}
            q.winterRuns++;
            if(cache&&!q.winterCache){q.winterCache=true;p.marks+=CacheReward;Arsenal.CreditMaterial(p,"salt",3);p.lastReport+=" · Abrigo dos ausentes +4 marcas, 3 sais";}
        }
        public static string Objective(CampaignProgress q)=>Stage(q)==0?"Conclui o capítulo do Vale para abrir a Cordilheira":Stage(q)==1?"Mandíbulas do inverno · "+q.winterKills+"/14 criaturas de vidro":Stage(q)==2?"O coração congelado · derrota o Coração da Geleira":"Cordilheira concluída · Catacumbas aguardam";
    }
}
