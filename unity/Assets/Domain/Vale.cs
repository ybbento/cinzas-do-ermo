using System;
namespace Ermo.Production {
    public sealed class Find {
        public Point Pos;
        public string Material, Gear="", Rarity="";
        public int Amount;
        public uint Affix;
    }
    public static partial class ValeRules {
        public static readonly Point Grotto=new Point(440,-888), Refuge=new Point(-1350,840), Stone=new Point(650,350);
        public static bool Reserved(Point q){
            foreach(var p in Spots) if(Shape.Disc(q,p,112))return true;
            foreach(var route in Paths) for(int i=1;i<route.Length;i++)
                if(Shape.Capsule(q,route[i-1],route[i],92))return true;
            return Shape.Disc(q,Grotto,150)||Shape.Disc(q,Refuge,148)||Shape.Disc(q,Stone,175);
        }
        public static string Zone(Point q){
            if(Shape.Disc(q,Grotto,128))return "Gruta da Seiva";
            if(Shape.Disc(q,Refuge,128))return "Abrigo do Vau";
            if(Shape.Disc(q,Stone,150))return "Pedra do Eclipse";
            if(Shape.Disc(q,new Point(-375,-255),206))return "Dois Pilares";
            if(Shape.Disc(q,new Point(0,0),213))return "Fogo do Peregrino";
            if(Shape.Disc(q,new Point(1650,-280),230))return "Última Cancela";
            if(q.X< -935 && q.Y>350)return "Vau das Brumas";
            if(q.Y< -731)return "Franja das Brumas";
            return ForestMap.Sector(q);
        }
        // Never consume encounter, AI, affix or enemy drop randomness.
        struct Stream {
            uint state;
            public Stream(int seed){state=unchecked((uint)seed)^0x51f23a73u;if(state==0)state=1;}
            public uint Next(){state^=state<<13;state^=state>>17;state^=state<<5;return state;}
            public int Pick(int n)=>(int)(Next()%(uint)n);
        }
        public static Find[] Roll(int seed){
            var stream=new Stream(seed);
            var finds=new Find[6];var taken=new bool[Spots.Length];
            int half=Spots.Length/2;
            for(int i=0;i<finds.Length;i++){
                int j;
                do j=i<2?i*half+stream.Pick(half):stream.Pick(Spots.Length);while(taken[j]);
                taken[j]=true;
                var item=new Find{Pos=Spots[j]+new Point(stream.Pick(33)-16,stream.Pick(33)-16),
                    Material=Herbs[stream.Pick(Herbs.Length)],Amount=1+stream.Pick(2)};
                if(i<2&&stream.Pick(100)<35){
                    item.Gear=Equipment[stream.Pick(Equipment.Length)];
                    item.Rarity=stream.Pick(5)==0?"rare":"uncommon";item.Affix=stream.Next();
                }
                finds[i]=item;
            }
            return finds;
        }
    }
    public sealed partial class Run {
        public Find[] ValleyFinds {get;private set;}=Array.Empty<Find>();
        void PopulateValley(){
            ValleyFinds=ValeRules.Roll(Seed);
            if(StoryChoiceId=="")Sites.Add(new Site(Data.story.id,"story",new Point(-125,0)));else InstallSecret();
            for(int i=2;i<ValleyFinds.Length;i++)Sites.Add(new Site("gather-"+i,"gather",ValleyFinds[i].Pos){FindIndex=i});
            Sites.Add(new Site("sap","nook",ValeRules.Grotto));
            Sites.Add(new Site("ford","nook",ValeRules.Refuge));
            Notice("Vale das Brumas · Entrada "+Seed+" · A cancela chamou Edrik pelo nome.");
        }
        public bool VisibleSite(Site s,bool mini=false){
            if(s.Kind=="gather")return !s.Used;
            if(s.Kind=="nook")return s.Used||(!mini&&Shape.Disc(Pos,s.Pos,142));
            if(s.Kind=="secret")return OpenedChests==2||(!mini&&Shape.Disc(Pos,s.Pos,180));
            return true;
        }
        void Gather(Site site){
            var item=ValleyFinds[site.FindIndex];site.Used=true;Damage+=2;
            Loot.AddMaterial(item.Material,item.Amount);
            string what=Array.Find(Data.materials,m=>m.id==item.Material).name+" ×"+item.Amount;
            if(item.Gear!=""){
                Loot.AddGear(Data,item.Gear,item.Rarity,item.Affix);
                what+=" · "+Array.Find(Data.gear,g=>g.id==item.Gear).name;
            }
            if(site.Kind=="chest")what="Baú "+(++OpenedChests)+"/2 · +4 marcas no retorno · "+what;
            Notice(what);
        }
    }
}
