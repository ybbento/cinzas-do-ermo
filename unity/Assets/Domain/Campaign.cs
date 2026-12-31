using System;
using System.Collections.Generic;
namespace Ermo.Production {
    [Serializable] public sealed class CouncilStats { public float damage,defense,maxhp,heal,runePower,abilityCut,magnet; }
    [Serializable] public sealed class FactionDef : Named { public string symbol,color,perk,speaker,voice,priorities,consequence;public string[] regions;public CouncilStats stats; }
    [Serializable] public sealed class BuildingDef : Named { public string icon,mat,color;public int @base;public CouncilStats stats; }
    [Serializable] public sealed class ClueDef : Named { public string prop,source;public float x; }
    [Serializable] public sealed class ChronicleDef : Named { public string nextName,nextObjective,heartName,archiveName;public int tracksReward,trialReward,frozenGoal,frozenReward,heartReward,archiveReward; }
    [Serializable] public sealed class BuildingLevel { public string id;public int level; public BuildingLevel Copy()=>new BuildingLevel{id=id,level=level}; }
    [Serializable] public sealed class CampaignProgress {
        public string[] clues=new string[0];public string faction="";public int reputation;public bool vigilProven;
        public BuildingLevel[] buildings=new BuildingLevel[0];
        public int winterKills,winterRuns,winterWins;public bool heartCleared,winterCache;
        public int ruinsKills,ruinsRuns,ruinsWins;public bool ruinsCleared;public string bellChoice="";
        public int ashRuns,ashWins;public bool ashCleared;public string[] ashSites=new string[0];
        public int cryptRuns,cryptWins;public bool archiveCleared,archiveCache;
        public CampaignProgress Copy()=>new CampaignProgress{clues=(string[])clues.Clone(),faction=faction,reputation=reputation,vigilProven=vigilProven,buildings=Array.ConvertAll(buildings,b=>b.Copy()),winterKills=winterKills,winterRuns=winterRuns,winterWins=winterWins,heartCleared=heartCleared,winterCache=winterCache,cryptRuns=cryptRuns,cryptWins=cryptWins,archiveCleared=archiveCleared,archiveCache=archiveCache,ruinsKills=ruinsKills,ruinsRuns=ruinsRuns,ruinsWins=ruinsWins,ruinsCleared=ruinsCleared,bellChoice=bellChoice,ashRuns=ashRuns,ashWins=ashWins,ashCleared=ashCleared,ashSites=(string[])ashSites.Clone()};
        public int Level(string id)=>Array.Find(buildings,b=>b.id==id)?.level??0;
        public int TotalLevels{get{int n=0;foreach(var b in buildings)n+=b.level;return n;}}
        public int Stage=>clues.Length<3?0:faction==""?1:!vigilProven?2:TotalLevels==0?3:4;
        public bool HasClue(string id)=>Array.IndexOf(clues,id)>=0;
    }
    public static class CampaignRules {
        public const int MaxLevel=3,RepCap=100;
        public static int Rank(int rep)=>(rep>=10?1:0)+(rep>=30?1:0)+(rep>=60?1:0);
        public static FactionDef Faction(Content c,string id)=>Array.Find(c.factions,f=>f.id==id);
        public static BuildingDef Building(Content c,string id)=>Array.Find(c.buildings,b=>b.id==id);
        public static ClueDef Clue(Content c,string id)=>Array.Find(c.clues,b=>b.id==id);
        public static bool ContentValid(Content c){
            if(c.chronicle==null||c.chronicle.id!="lament"||c.chronicle.tracksReward!=7||c.chronicle.trialReward!=8||c.clues==null||c.clues.Length!=3||c.factions==null||c.factions.Length!=3||c.buildings==null||c.buildings.Length!=5)return false;
            var seen=new HashSet<string>();foreach(var q in c.clues)if(q==null||!seen.Add(q.id)||q.desc==null||q.source==null||Math.Abs(q.x)>1400||!Array.Exists(c.props,p=>p.id==q.prop))return false;
            seen.Clear();foreach(var f in c.factions)if(f==null||!seen.Add(f.id)||f.stats==null||string.IsNullOrEmpty(f.speaker)||string.IsNullOrEmpty(f.consequence)||f.regions==null)return false;
            if(!seen.SetEquals(new[]{"iron","ash","veil"}))return false;
            seen.Clear();foreach(var b in c.buildings)if(b==null||!seen.Add(b.id)||b.stats==null||b.@base<=0||Array.Find(c.materials,m=>m.id==b.mat)==null)return false;
            return seen.SetEquals(new[]{"forge","walls","chapel","infirmary","tower"});
        }
        public static bool Valid(Content c,CampaignProgress p){
            if(p==null||p.clues==null||p.buildings==null||p.faction==null||p.clues.Length>3||p.buildings.Length>5||p.reputation<0||p.reputation>RepCap)return false;
            var seen=new HashSet<string>();foreach(var id in p.clues)if(string.IsNullOrEmpty(id)||Clue(c,id)==null||!seen.Add(id))return false;
            if(p.faction==""){if(p.reputation!=0||p.vigilProven||p.buildings.Length!=0)return false;}
            else if(Faction(c,p.faction)==null||p.clues.Length!=3||p.reputation<10)return false;
            if(!p.vigilProven&&p.buildings.Length>0)return false;
            seen.Clear();foreach(var b in p.buildings)if(b==null||Building(c,b.id)==null||!seen.Add(b.id)||b.level<1||b.level>MaxLevel)return false;
            if(p.winterKills<0||p.winterKills>WinterRules.Goal||p.winterRuns<0||p.winterWins<0||p.winterWins>p.winterRuns||p.heartCleared&&(p.winterKills!=WinterRules.Goal||p.winterWins==0)||p.Stage<4&&(p.winterRuns!=0||p.winterKills!=0||p.winterCache)||p.winterRuns==0&&(p.winterKills>0||p.winterCache))return false;
            if(p.cryptRuns<0||p.cryptWins<0||p.cryptWins>p.cryptRuns||p.archiveCleared!=(p.cryptWins>0)||!p.heartCleared&&(p.cryptRuns>0||p.archiveCache)||p.archiveCache&&p.cryptRuns==0)return false;
            return RuinsRules.Valid(p)&&AshRules.Valid(c,p);
        }
        public static bool Choose(Content c,ProfileData p,string id){
            if(p.campaign.Stage!=1||Faction(c,id)==null)return false;
            p.campaign.faction=id;p.campaign.reputation=10;return true;
        }
        public static bool ValidReport(Content c,string[] clues){
            if(clues==null)return true;if(clues.Length>3)return false;
            var seen=new HashSet<string>();foreach(var id in clues)if(Clue(c,id)==null||!seen.Add(id))return false;return true;
        }
        // Same atomic receipt as loot. No reward for showing UI or re-reading a clue.
        public static void Settle(Content c,ProfileData p,string[] clues,bool won,int eventMarks,string regionId="forest"){
            var q=p.campaign;int before=q.clues.Length;
            var found=new List<string>(q.clues);foreach(var id in clues)if(!found.Contains(id))found.Add(id);q.clues=found.ToArray();
            if(before<3&&q.clues.Length==3){p.marks+=c.chronicle.tracksReward;p.lastReport+=" · Marcas na trilha: concluída (+"+c.chronicle.tracksReward+" marcas)";}
            if(q.clues.Length>before&&q.clues.Length<3)p.lastReport+=" · pistas "+q.clues.Length+"/3";
            if(q.faction!=""){
                var f=Faction(c,q.faction);int completed=eventMarks==16?2:eventMarks>0?1:0;
                int gain=completed*3+(won?(Array.IndexOf(f.regions,regionId)>=0?8:5):0);
                q.reputation=Math.Min(RepCap,q.reputation+gain);
                if(gain>0)p.lastReport+=" · reputação +"+gain;
                if(!q.vigilProven&&(won||completed>0)){q.vigilProven=true;p.marks+=c.chronicle.trialReward;p.lastReport+=" · Prova da vigília concluída (+"+c.chronicle.trialReward+" marcas)";}
            }
        }
        public static ForgeQuote Quote(Content c,ProfileData p,string id){
            var def=Building(c,id);if(def==null)return null;int n=p.campaign.Level(id)+1;return new ForgeQuote{marks=def.@base+n*5+(n-1)*4,count=n+1,material=def.mat};
        }
        public static bool CanBuild(Content c,ProfileData p,string id){
            var q=Quote(c,p,id);return p.campaign.vigilProven&&q!=null&&p.campaign.Level(id)<MaxLevel&&p.marks>=q.marks&&Arsenal.Quantity(p,q.material)>=q.count;
        }
        public static bool Build(Content c,ProfileData p,string id){
            if(!CanBuild(c,p,id))return false;
            var q=Quote(c,p,id);p.marks-=q.marks;Array.Find(p.materials,m=>m.id==q.material).count-=q.count;
            var level=Array.Find(p.campaign.buildings,b=>b.id==id);
            if(level==null){var l=new List<BuildingLevel>(p.campaign.buildings){new BuildingLevel{id=id,level=1}};p.campaign.buildings=l.ToArray();}
            else level.level++;
            return true;
        }
        public static string Objective(CampaignProgress p)=>p.Stage==0?"Marcas na trilha · "+p.clues.Length+"/3 pistas":p.Stage==1?"Escuta o Conselho e firma uma aliança":p.Stage==2?"Prova da vigília · conclui um Eco ou derrota o guardião":p.Stage==3?"Reconstrói uma estrutura da Pedra do Freixo":p.archiveCleared?RuinsRules.Objective(p):p.heartCleared?CryptRules.Objective(p):WinterRules.Objective(p);
    }
}
