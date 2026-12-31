using System;
namespace Ermo.Production {
    [Serializable] public sealed class CinderDef : Named { public int goal,reward,ashGoal,ashReward,ashWinReward;public string quest,nextName,nextObjective,ashQuest,ashWinQuest,forgeName,forgeObjective; }
    public static class RuinsRules {
        public const int Goal=12,QuestReward=7;
        public const float BellTrigger=280,BellCooldown=9,FirstWind=1.1f,RingGap=.45f,ChimeRadius=82;
        public static readonly Point[] Bells={new Point(-780,-420),new Point(810,390),new Point(1500,-700)};
        public static readonly Point StoryPos=new Point(-380,380);
        public static readonly Point[] Clearings={new Point(-1700,-620),new Point(1710,540),new Point(640,1090),new Point(-650,-1090)};
        public static readonly string[] LootPool={"spear","mace","runeaxe","plate","bellcharm","cinderMantle","cinderHeart"};
        public static float TrailY(float x)=>85*(float)Math.Sin(x/420)-65*(float)Math.Sin(x/250);
        public static string Sector(Point p)=>p.X<-1300?"Claustro dos Silêncios":p.X>1300?"Torre Partida":Math.Abs(p.Y)>850?"Pátios de Cinza":"Nave dos Juramentos";
        public static bool Open(CampaignProgress q)=>q.archiveCleared;
        public static bool Target(string id)=>id=="knight"||id=="shade";
        public static bool Choice(string id)=>id=="silence"||id=="ring";
        public static float RingRadius(int i)=>72+76*i;
        public static string Objective(CampaignProgress q)=>!Open(q)?"Conclui o Arquivo dos Mortos":q.ruinsKills<Goal?"O metal que canta · "+q.ruinsKills+"/12":!q.ruinsCleared?"Derrota o Sineiro Sem Rosto":"Relíquias entre as cinzas · Ermos de Cinábrio aguardam";
        public static bool ContentValid(Content c)=>c.ruins!=null&&c.ruins.id=="ruins"&&c.ruins.duration==225&&c.ruins.reward==13&&c.ruins.bossId=="bell"&&c.ruins.waves.Length==6&&c.cinder!=null&&c.cinder.id=="cinder"&&c.cinder.goal==Goal&&c.cinder.reward==QuestReward&&c.bellStory!=null&&c.bellStory.id=="bellstory"&&c.bellStory.choices.Length==2&&Array.TrueForAll(c.bellStory.choices,q=>Choice(q.id))&&Array.TrueForAll(c.ruins.waves,w=>Array.Exists(c.enemies,e=>e.id==w.id))&&Array.Exists(c.enemies,e=>e.id=="bell")&&Array.TrueForAll(LootPool,id=>Arsenal.Def(c,id)!=null);
        public static bool Valid(CampaignProgress q)=>q.ruinsKills>=0&&q.ruinsKills<=Goal&&q.ruinsRuns>=0&&q.ruinsWins>=0&&q.ruinsWins<=q.ruinsRuns&&q.bellChoice!=null&&(q.bellChoice==""||Choice(q.bellChoice))&&(!q.ruinsCleared||q.ruinsKills==Goal&&q.ruinsWins>0)&&(q.ruinsRuns>0||q.ruinsKills==0&&q.bellChoice=="")&&(Open(q)||q.ruinsRuns==0);
        public static void Settle(Content c,ProfileData p,int kills,bool won,string choice){
            var q=p.campaign;int before=q.ruinsKills;q.ruinsKills=Math.Min(Goal,q.ruinsKills+kills);q.ruinsRuns++;
            if(before<Goal&&q.ruinsKills==Goal){p.marks+=c.cinder.reward;p.lastReport+=" · O metal que canta +7 marcas";}
            if(choice!=""&&q.bellChoice==""){q.bellChoice=choice;p.lastReport+=" · "+Array.Find(c.bellStory.choices,x=>x.id==choice).outcome;}
            if(won)q.ruinsWins++;
            if(q.ruinsWins>0&&q.ruinsKills==Goal&&!q.ruinsCleared){q.ruinsCleared=true;Arsenal.CreditGear(c,p,new GearEntry{template="cinderHeart",rarity="legendary"});p.lastReport+=" · Juramento do Sino: Coração da Badalada lendário";}
        }
    }
}
