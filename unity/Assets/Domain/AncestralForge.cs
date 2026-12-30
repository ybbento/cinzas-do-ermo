using System;
using System.Collections.Generic;
namespace Ermo.Production {
    [Serializable] public sealed class AffixDef : Named { public string slot; public GearStats stats; }
    [Serializable] public sealed class EnchantDef : Named { public string slot,mat; public GearStats stats; }
    [Serializable] public sealed class RecipeDef : Named { public string kind,type; public MaterialAmount[] cost; }
    [Serializable] public sealed class SpecializationDef : Named { public string role; public GearStats stats; }
    [Serializable] public sealed class WeaponNode : Named { public int rank,cost; public string pre; public GearStats stats; }
    [Serializable] public sealed class WeaponPath : Named { public WeaponNode[] nodes; }
    [Serializable] public sealed class MasteryEntry {
        public string weapon; public int xp; public string[] nodes=new string[0];
        public MasteryEntry Copy()=>new MasteryEntry{weapon=weapon,xp=xp,nodes=(string[])nodes.Clone()};
    }
    public sealed class RunSupplies { public string Oil=""; public bool Potion,Tonic; }
    public static class AncestralForge {
        public const int MasteryCap=125,StockCap=99;
        public static MasteryEntry Mastery(ProfileData p,string id)=>Array.Find(p.mastery,x=>x.weapon==id);
        public static int Rank(int xp)=>(xp>=12?1:0)+(xp>=35?1:0)+(xp>=75?1:0)+(xp>=125?1:0);
        public static int Next(int xp)=>xp<12?12:xp<35?35:xp<75?75:125;
        public static void CreditMastery(ProfileData p,string weapon,int xp){
            if(xp<=0)return;var m=Mastery(p,weapon);
            if(m==null){m=new MasteryEntry{weapon=weapon};var a=new List<MasteryEntry>(p.mastery){m};p.mastery=a.ToArray();}
            m.xp=(int)Math.Min(MasteryCap,(long)m.xp+xp);
        }
        public static WeaponPath Path(Content c,string id)=>Array.Find(c.weaponPaths,w=>w.id==id);
        public static bool CanLearn(Content c,ProfileData p,string weapon,string id){
            var path=Path(c,weapon);var m=Mastery(p,weapon);if(path==null||m==null||Arsenal.Get(p,weapon)==null)return false;
            var n=Array.Find(path.nodes,x=>x.id==id);return n!=null&&Rank(m.xp)>=n.rank&&p.marks>=n.cost&&!Has(m,id)&&(string.IsNullOrEmpty(n.pre)||Has(m,n.pre))&&!Conflicts(m,id);
        }
        public static bool Has(MasteryEntry m,string id)=>m!=null&&Array.IndexOf(m.nodes,id)>=0;
        static bool Conflicts(MasteryEntry m,string id)=>id!="root"&&Array.Exists(m.nodes,x=>x!="root"&&x[0]!=id[0]);
        public static int AffixCount(int rank)=>rank<2?0:rank==2?1:2;
        public static uint Stable(string s){uint h=2166136261u;foreach(char x in s)h=unchecked((h^x)*16777619u);return h;}
        public static string[] Roll(Content c,string id,string rarity,uint seed=0){
            var pool=Array.FindAll(c.affixes,a=>a.slot==Arsenal.Def(c,id).slot);
            int n=AffixCount(Arsenal.Rank(c,rarity));var selected=new string[n];
            uint key=Stable(id+"/"+rarity)^seed;
            for(int i=0;i<n;i++){key=unchecked(key*1664525u+1013904223u);int pick=(int)(key%(uint)(pool.Length-i));selected[i]=pool[pick].id;pool[pick]=pool[pool.Length-i-1];}
            return selected;
        }
        public static EnchantDef EnchantFor(Content c,string item)=>Array.Find(c.enchants,e=>e.slot==Arsenal.Def(c,item).slot);
        public static ForgeQuote EnchantCost(Content c,GearEntry g){int n=g.enchantLevel+1;return new ForgeQuote{marks=6+n*4+Arsenal.Rank(c,g.rarity)*2,count=n+1,material=EnchantFor(c,g.template).mat};}
        public static bool CanEnchant(Content c,ProfileData p,string item){var g=Arsenal.Get(p,item);if(g==null||g.enchantLevel>=3)return false;var q=EnchantCost(c,g);return p.marks>=q.marks&&Arsenal.Quantity(p,q.material)>=q.count;}
        public static bool CanReforge(Content c,ProfileData p,string item){var g=Arsenal.Get(p,item);return g!=null&&g.affixes.Length>0&&p.marks>=4&&Arsenal.Quantity(p,"essence")>=1;}
        public static void Reforge(Content c,GearEntry g){
            var pool=Array.FindAll(c.affixes,a=>a.slot==Arsenal.Def(c,g.template).slot);
            // Deterministic cycle through the three possibilities; never pay for identical affixes.
            int start=Array.FindIndex(pool,a=>a.id==g.affixes[0]);int n=g.affixes.Length;
            if(n==1)g.affixes=new[]{pool[(start+1)%pool.Length].id};
            else{int missing=Array.FindIndex(pool,a=>Array.IndexOf(g.affixes,a.id)<0);g.affixes=new[]{pool[missing].id,pool[(missing+1)%pool.Length].id};}
        }
        public static int Stock(ProfileData p,string id)=>Array.Find(p.supplies,x=>x.id==id)?.count??0;
        public static bool Selected(ProfileData p,string id)=>p.oil==id||id=="potion"&&p.potion||id=="tonic"&&p.tonic;
        public static bool CanCraft(Content c,ProfileData p,string id){var r=Array.Find(c.recipes,x=>x.id==id);return r!=null&&Stock(p,id)<StockCap&&Array.TrueForAll(r.cost,m=>Arsenal.Quantity(p,m.id)>=m.count);}
        public static void SetStock(ProfileData p,string id,int count){var s=Array.Find(p.supplies,m=>m.id==id);if(s!=null)s.count=count;else {var a=new List<MaterialAmount>(p.supplies){new MaterialAmount{id=id,count=count}};p.supplies=a.ToArray();}}
        public static bool Valid(Content c,ProfileData p){
            if(p.mastery==null||p.supplies==null||p.oil==null||p.specialization==null)return false;
            if(p.specialization!=""&&(p.earned<3||Array.Find(c.specializations,s=>s.id==p.specialization)==null))return false;
            var seen=new HashSet<string>();foreach(var m in p.mastery){if(m==null||!seen.Add(m.weapon)||m.xp<0||m.xp>MasteryCap||m.nodes==null||Arsenal.Get(p,m.weapon)==null)return false;var path=Path(c,m.weapon);if(path==null)return false;
                var nodes=new HashSet<string>();foreach(var id in m.nodes){var n=Array.Find(path.nodes,x=>x.id==id);if(n==null||!nodes.Add(id)||Rank(m.xp)<n.rank||!string.IsNullOrEmpty(n.pre)&&!Has(m,n.pre)||Conflicts(m,id))return false;}}
            seen.Clear();foreach(var s in p.supplies)if(s==null||!seen.Add(s.id)||s.count<0||s.count>StockCap||Array.Find(c.recipes,r=>r.id==s.id)==null)return false;
            if(p.oil!=""&&(Array.Find(c.recipes,r=>r.id==p.oil&&r.kind=="oil")==null||Stock(p,p.oil)==0)||p.potion&&Stock(p,"potion")==0||p.tonic&&Stock(p,"tonic")==0)return false;
            return true;
        }
        public static bool ValidGear(Content c,GearEntry g){
            var d=Arsenal.Def(c,g.template);if(g.affixes==null||g.affixes.Length!=AffixCount(Arsenal.Rank(c,g.rarity))||g.enchant==null||g.enchantLevel<0||g.enchantLevel>3)return false;
            var seen=new HashSet<string>();foreach(var id in g.affixes)if(!seen.Add(id)||Array.Find(c.affixes,a=>a.id==id&&a.slot==d.slot)==null)return false;
            return g.enchantLevel==0?g.enchant=="":g.enchant==EnchantFor(c,g.template).id;
        }
        public static void Apply(Content c,ProfileData p,Loadout l){
            var m=Mastery(p,l.Weapon?.id);if(m!=null){var path=Path(c,m.weapon);foreach(var n in path.nodes)if(Has(m,n.id))l.Stats.Add(n.stats);}
            var spec=Array.Find(c.specializations,s=>s.id==p.specialization);if(spec!=null){l.Specialization=spec.id;l.Stats.Add(spec.stats);}
        }
    }
}
