using System;
using System.Collections.Generic;
using System.Globalization;
namespace Ermo.Production {
    [Serializable] public sealed class GearStats {
        public float damage,range,intervalCut,speed,runePower,crit,maxhp,defense,resSteel,resVenom,resFire,resArcane,resFrost,abilityCut,heal,magnet,skillAmp,shieldExtra,treeDamage,treePressure,heavyPower,elementAmp,killHeal;
        public void Add(GearStats s,float k=1){
            if(s==null)return;damage+=s.damage*k;range+=s.range*k;intervalCut+=s.intervalCut*k;speed+=s.speed*k;runePower+=s.runePower*k;crit+=s.crit*k;maxhp+=s.maxhp*k;defense+=s.defense*k;resSteel+=s.resSteel*k;resVenom+=s.resVenom*k;resFire+=s.resFire*k;resArcane+=s.resArcane*k;resFrost+=s.resFrost*k;abilityCut+=s.abilityCut*k;heal+=s.heal*k;magnet+=s.magnet*k;skillAmp+=s.skillAmp*k;shieldExtra+=s.shieldExtra*k;treeDamage+=s.treeDamage*k;treePressure+=s.treePressure*k;heavyPower+=s.heavyPower*k;elementAmp+=s.elementAmp*k;killHeal+=s.killHeal*k;
        }
        public string Describe(){
            var v=new List<string>();void A(string label,float n,bool pct=false){if(Math.Abs(n)>.00001f)v.Add(label+" "+(n>0?"+":"")+(n*(pct?100:1)).ToString("0.##",CultureInfo.InvariantCulture)+(pct?"%":""));}
            A("Dano",damage);A("Alcance",range);A("Cadência",intervalCut,true);A("Velocidade",speed);A("Runa",runePower);A("Crítico",crit,true);A("Vida",maxhp);A("Defesa",defense,true);A("Res. aço",resSteel,true);A("Res. arcano",resArcane,true);A("Res. fogo*",resFire,true);A("Res. gelo*",resFrost,true);A("Res. veneno*",resVenom,true);A("Recarga Juramento",abilityCut,true);A("Cura/s",heal);A("Coleta",magnet);A("Juramento",skillAmp,true);A("Escudo (s)",shieldExtra);A("Dano de arma",treeDamage,true);A("Pressão",treePressure,true);A("Golpe forte",heavyPower);A("Elemental",elementAmp,true);A("Cura/abate",killHeal);return v.Count==0?"Sem bônus":string.Join(" · ",v);
        }
    }
    [Serializable] public sealed class GearDef : Named {
        public string slot,behavior,legendName,legendDesc; public GearStats stats; public int icon=-1;
        public float attackPower=1,attackInterval=1,pressure=1,heavyPower=1,reachBonus,heavyRange=60;
    }
    [Serializable] public sealed class RarityDef { public string id,name,color; public float mult; }
    [Serializable] public sealed class MaterialDef { public string id,name,color; }
    [Serializable] public sealed class SetDef : Named { public string[] pieces; public GearStats two,three; public string twoDesc,threeDesc; }
    [Serializable] public sealed class GearEntry {
        public string template,rarity; public int forge,enchantLevel; public string enchant=""; public string[] affixes=new string[0];
        public GearEntry Copy()=>new GearEntry{template=template,rarity=rarity,forge=forge,enchant=enchant,enchantLevel=enchantLevel,affixes=(string[])affixes.Clone()};
    }
    [Serializable] public sealed class MaterialAmount { public string id; public int count; public MaterialAmount Copy()=>new MaterialAmount{id=id,count=count}; }
    public sealed class ForgeQuote { public int marks,count; public string material; }
    public sealed class Loadout {
        public GearDef Weapon; public string Specialization=""; public GearStats Stats=new GearStats();
        public readonly HashSet<string> Legendary=new HashSet<string>(),Sets=new HashSet<string>();
    }
    public sealed class LootBundle {
        public readonly List<GearEntry> Gear=new List<GearEntry>();
        public readonly Dictionary<string,int> Materials=new Dictionary<string,int>();
        public int Found,Salvaged;
        public void AddMaterial(string id,int count){if(string.IsNullOrEmpty(id)||count<=0)return;Materials[id]=Math.Min(Arsenal.MaterialCap,(Materials.TryGetValue(id,out int n)?n:0)+count);}
        public void AddGear(Content data,string template,string rarity,uint seed=0){
            var incoming=new GearEntry{template=template,rarity=rarity,affixes=AncestralForge.Roll(data,template,rarity,seed)};Found++;
            var old=Gear.Find(g=>g.template==template);
            if(old==null){Gear.Add(incoming);return;}
            string mat=Arsenal.SalvageMaterial(Arsenal.Def(data,template));int oldRank=Arsenal.Rank(data,old.rarity),rank=Arsenal.Rank(data,rarity);
            AddMaterial(mat,1+Math.Min(rank,oldRank));Salvaged++;
            if(rank>oldRank){old.rarity=rarity;old.affixes=incoming.affixes;}
        }
        public int MaterialCount{get{int n=0;foreach(var v in Materials)n+=v.Value;return n;}}
        public bool Valid(Content data){
            if(Gear.Count>data.gear.Length||Found<Gear.Count||Salvaged<0||Found-Gear.Count!=Salvaged)return false;
            var seen=new HashSet<string>();foreach(var g in Gear)if(g==null||Arsenal.Def(data,g.template)==null||Arsenal.Rank(data,g.rarity)<0||g.forge!=0||g.enchantLevel!=0||!AncestralForge.ValidGear(data,g)||!seen.Add(g.template))return false;
            foreach(var m in Materials)if(m.Value<0||m.Value>Arsenal.MaterialCap||Array.Find(data.materials,x=>x.id==m.Key)==null)return false;return true;
        }
    }
    public static class Arsenal {
        public const int MaterialCap=5000;
        public static GearDef Def(Content c,string id)=>Array.Find(c.gear,g=>g.id==id);
        public static int Rank(Content c,string id)=>Array.FindIndex(c.rarities,r=>r.id==id);
        public static GearEntry Get(ProfileData p,string id)=>Array.Find(p.gear,x=>x.template==id);
        public static string Equipped(ProfileData p,string slot)=>slot=="weapon"?p.weapon:slot=="armor"?p.armor:p.charm;
        public static GearEntry[] Starter()=>new[]{new GearEntry{template="blade",rarity="common"},new GearEntry{template="leather",rarity="common"},new GearEntry{template="ashcharm",rarity="common"}};
        public static MaterialAmount[] StarterMaterials()=>new[]{new MaterialAmount{id="resin",count=3},new MaterialAmount{id="salt",count=3},new MaterialAmount{id="tooth",count=2},new MaterialAmount{id="herb",count=4},new MaterialAmount{id="essence",count=1},new MaterialAmount{id="fungus",count=2}};
        public static int Quantity(ProfileData p,string id)=>Array.Find(p.materials,x=>x.id==id)?.count??0;
        public static float Multiplier(Content c,GearEntry g)=>c.rarities[Rank(c,g.rarity)].mult*(1+.13f*g.forge);
        public static GearStats Stats(Content c,GearEntry entry){var s=new GearStats();s.Add(Def(c,entry.template).stats,Multiplier(c,entry));foreach(var id in entry.affixes)s.Add(Array.Find(c.affixes,a=>a.id==id)?.stats);if(entry.enchantLevel>0)s.Add(AncestralForge.EnchantFor(c,entry.template).stats,entry.enchantLevel);return s;}
        public static Loadout Calculate(Content c,ProfileData p,string candidate=null){
            var result=new Loadout();var selected=new HashSet<string>();var change=candidate==null?null:Def(c,candidate);
            foreach(string slot in new[]{"weapon","armor","charm"}){
                var id=change!=null&&change.slot==slot?candidate:Equipped(p,slot);var item=Get(p,id);if(item==null)continue;
                var def=Def(c,id);if(slot=="weapon")result.Weapon=def;
                selected.Add(id);result.Stats.Add(Stats(c,item));if(item.rarity=="legendary")result.Legendary.Add(id);
            }
            foreach(var set in c.sets){int n=0;foreach(var id in set.pieces)if(selected.Contains(id))n++;
                if(n>=2)result.Stats.Add(set.two);if(n==3){result.Stats.Add(set.three);result.Sets.Add(set.id);}}
            AncestralForge.Apply(c,p,result);return result;
        }
        public static ForgeQuote Cost(Content c,GearEntry g){int n=g.forge+1;return new ForgeQuote{marks=3+n*2+Rank(c,g.rarity)*2,count=n,material=SalvageMaterial(Def(c,g.template))};}
        public static string SalvageMaterial(GearDef d)=>d.slot=="armor"?"herb":d.slot=="charm"?"essence":d.id=="runeaxe"?"salt":d.id=="fang"?"tooth":"resin";
        public static bool CanForge(Content c,ProfileData p,string id){var g=Get(p,id);if(g==null||Def(c,id).slot!="weapon"||g.forge>=5)return false;var q=Cost(c,g);return p.marks>=q.marks&&Quantity(p,q.material)>=q.count;}
        public static bool Valid(Content c,ProfileData p){
            if(p.gear==null||p.materials==null||p.gear.Length<3||p.gear.Length>c.gear.Length||p.materials.Length!=c.materials.Length)return false;
            var seen=new HashSet<string>();foreach(var g in p.gear){if(g==null||string.IsNullOrEmpty(g.template)||!seen.Add(g.template))return false;var d=Def(c,g.template);if(d==null||Rank(c,g.rarity)<0||g.forge<0||g.forge>5||g.forge>0&&d.slot!="weapon"||!AncestralForge.ValidGear(c,g))return false;}
            seen.Clear();foreach(var m in p.materials)if(m==null||!seen.Add(m.id)||Array.Find(c.materials,x=>x.id==m.id)==null||m.count<0||m.count>MaterialCap)return false;
            foreach(string slot in new[]{"weapon","armor","charm"}){string id=Equipped(p,slot);if(Get(p,id)==null||Def(c,id).slot!=slot)return false;}
            return true;
        }
        public static void CreditMaterial(ProfileData p,string id,int n){var m=Array.Find(p.materials,x=>x.id==id);if(m!=null)m.count=Math.Min(MaterialCap,m.count+n);}
        public static void CreditGear(Content c,ProfileData p,GearEntry reward){
            reward=reward.Copy();if(reward.affixes.Length!=AncestralForge.AffixCount(Rank(c,reward.rarity)))reward.affixes=AncestralForge.Roll(c,reward.template,reward.rarity);var g=Get(p,reward.template);if(g==null){var list=new List<GearEntry>(p.gear){reward.Copy()};p.gear=list.ToArray();return;}
            int old=Rank(c,g.rarity),next=Rank(c,reward.rarity);CreditMaterial(p,SalvageMaterial(Def(c,g.template)),1+Math.Min(old,next));if(next>old){g.rarity=reward.rarity;g.affixes=reward.affixes;}
        }
    }
}
