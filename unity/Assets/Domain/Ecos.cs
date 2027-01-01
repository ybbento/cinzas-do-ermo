using System;
using System.Collections.Generic;
namespace Ermo.Production {
    [Serializable] public sealed class VariantDef : Named { public string color,symbol; }
    [Serializable] public sealed class EncounterDef : Named { public string color;public int reward,time; }
    public sealed class FieldEncounter {
        public const float Circle=138;
        public readonly EncounterDef Def;public readonly Site Site;
        public float Left,Progress;public int Required,Slain;
        public bool Active,Complete,Failed;
        public readonly List<Point> Fragments=new List<Point>(3);
        public FieldEncounter(EncounterDef def,Site site){Def=def;Site=site;Left=def.time;}
        public string Report=>Def.id=="caravan"?((int)Progress)+"/15 s":Def.id=="salvage"?(3-Fragments.Count)+"/3 fragmentos":Slain+"/"+Required+" inimigos";
    }
    public static class EcosRules {
        public const int SiteCap=16,BonusCap=16;
        public static float Speed(string id)=>id=="fury"?1.3f:1;
        public static float Damage(string id)=>id=="fury"?1.35f:1;
        public static float Health(string id)=>id=="iron"?1.65f:1;
        public static float Regeneration(string id,float age,float maxHp)=>id=="regen"&&age>=2.5f?maxHp*.07f:0;
        public static Point BossSeal(Point center,Point aim,int index)=>center+aim.Rotate(index*2.094395102f)*100;
        public const float BossSealRadius=58,VenomRadius=57,VolatileRadius=76;
        public static bool Valid(Content c){
            if(c.variants==null||c.encounters==null||c.variants.Length!=4||c.encounters.Length!=4)return false;
            var ids=new HashSet<string>();foreach(var v in c.variants)if(v==null||!ids.Add(v.id)||v.color==null||v.symbol==null)return false;
            foreach(var id in new[]{"fury","iron","regen","volatile"})if(!ids.Contains(id))return false;
            ids.Clear();foreach(var e in c.encounters)if(e==null||!ids.Add(e.id)||e.time<=0||e.reward<=0)return false;
            return ids.Contains("invasion")&&ids.Contains("caravan")&&ids.Contains("salvage")&&ids.Contains("cursed");
        }
    }
}
