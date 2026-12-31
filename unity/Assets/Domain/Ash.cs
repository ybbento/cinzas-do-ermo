using System;
using System.Collections.Generic;
namespace Ermo.Production {
    public static class AshRules {
        public const int Goal=4, SiteReward=10, VictoryReward=18;
        public const float HeatRadius=220, VentRadius=96, VentTrigger=285, VentWind=1.35f,VentCooldown=10, HeatCap=100, HeatThreshold=70;
        public const float EruptionRadius=82;
        public static readonly Point[] Vents={new Point(-900,-440),new Point(840,440),new Point(1460,-650)};
        public static readonly Point[] SitePositions={new Point(-1550,340),new Point(-660,780),new Point(520,-870),new Point(1650,700)};
        public static readonly Point[] Clearings={new Point(-1700,-850),new Point(1500,1040),new Point(630,1050),new Point(-650,-1080)};
        public static readonly string[] LootPool={"spear","mace","runeaxe","plate","moon","ashMantle","ashSigil"};
        public static bool Open(CampaignProgress q)=>q.ruinsCleared;
        public static float TrailY(float x)=>115*(float)Math.Sin(x/470);
        public static string Sector(Point p)=>p.X<-1300?"Caravana calcinada":p.X>1300?"Fornas partidas":Math.Abs(p.Y)>850?"Campo de escória":"Estrada do minério";
        public static bool Hot(Point p)=>Array.Exists(Vents,v=>Shape.Disc(p,v,HeatRadius));
        public static float HeatNext(float heat,bool hot,float resistance,bool mantle)=>Shape.Clamp(heat+Run.Dt*(hot?23*(1-resistance)*(mantle?.65f:1):-28),0,HeatCap);
        public static Point Eruption(Point target,Point aim,int i)=>target+aim.Rotate(1.5707963f)*(i==0?0:i==1?125:-125);
        public static ClueDef Clue(Content c,string id)=>Array.Find(c.ashClues,x=>x.id==id);
        public static bool ValidReport(Content c,string[] ids){
            if(ids==null)return true;
            var seen=new HashSet<string>();if(ids.Length>Goal)return false;
            foreach(var id in ids)if(Clue(c,id)==null||!seen.Add(id))return false;return true;
        }
        public static bool Valid(Content c,CampaignProgress q)=>q.ashSites!=null&&ValidReport(c,q.ashSites)&&q.ashRuns>=0&&q.ashWins>=0&&q.ashWins<=q.ashRuns&&q.ashCleared==(q.ashSites.Length==Goal&&q.ashWins>0)&&(q.ashRuns>0||q.ashSites.Length==0)&&(Open(q)||q.ashRuns==0);
        public static bool ContentValid(Content c)=>c.ash!=null&&c.ash.id=="ash"&&c.ash.duration==270&&c.ash.reward==23&&c.ash.bossId=="ashboss"&&c.ash.waves.Length==4&&c.ashClues!=null&&c.ashClues.Length==Goal&&ValidReport(c,Array.ConvertAll(c.ashClues,x=>x.id))&&c.cinder.ashGoal==Goal&&c.cinder.ashReward==SiteReward&&c.cinder.ashWinReward==VictoryReward&&Array.TrueForAll(c.ash.waves,w=>Array.Exists(c.enemies,e=>e.id==w.id))&&Array.TrueForAll(LootPool,id=>Arsenal.Def(c,id)!=null);
        public static string Objective(CampaignProgress q)=>!Open(q)?"Cumpre o Juramento do Sino":q.ashSites.Length<Goal?"Relíquias entre as cinzas · "+q.ashSites.Length+"/4":!q.ashCleared?"A fornalha ambulante · derrota o Caldeireiro":"A promessa de ferro · Forja Profunda aguarda";
        public static void Settle(Content c,ProfileData p,string[] ids,bool won){
            var q=p.campaign;int before=q.ashSites.Length;var found=new List<string>(q.ashSites);
            foreach(var id in ids)if(!found.Contains(id))found.Add(id);
            q.ashSites=found.ToArray();q.ashRuns++;if(won)q.ashWins++;
            if(before<Goal&&found.Count==Goal){p.marks+=SiteReward;Arsenal.CreditGear(c,p,new GearEntry{template="ashMantle",rarity="rare"});p.lastReport+=" · Relíquias: +10 marcas e Capa de Escória rara";}
            if(!q.ashCleared&&found.Count==Goal&&q.ashWins>0){q.ashCleared=true;p.marks+=VictoryReward;Arsenal.CreditGear(c,p,new GearEntry{template="ashSigil",rarity="epic"});p.lastReport+=" · Fornalha: +18 marcas e Insígnia do Cinábrio épica";}
        }
    }
}
