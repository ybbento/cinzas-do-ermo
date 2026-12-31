using System;
using System.Collections.Generic;

namespace Ermo.Production {
    // World geometry is independent of Unity and of visual detail. Coordinates use the native pixel scale.
    public sealed class Prop {
        public readonly string Id; public readonly Point Pos; public readonly float Radius,Height; public readonly int Variant;
        public Prop(string id,float x,float y,float radius,float height,int variant=0){Id=id;Pos=new Point(x,y);Radius=radius;Height=height;Variant=variant;}
    }
    public static class Shape {
        public static float Clamp(float x,float lo,float hi)=>Math.Max(lo,Math.Min(hi,x));
        public static float SegmentDistance2(Point p,Point a,Point b){Point d=b-a;float t=d.Len2<.0001f?0:Clamp((p-a).Dot(d)/d.Len2,0,1);return (p-a-d*t).Len2;}
        public static bool Disc(Point p,Point center,float radius)=> (p-center).Len2<=radius*radius;
        public static bool Capsule(Point p,Point a,Point b,float radius)=>SegmentDistance2(p,a,b)<=radius*radius;
        public static bool Sector(Point p,Point center,Point aim,float radius,float cosine){
            Point d=p-center;return d.Len2<=radius*radius&&(d.Len2<.001f||d.Unit.Dot(aim)>=cosine);
        }
        public static bool Annulus(Point p,Point center,float radius,float halfWidth)=>Math.Abs((p-center).Len-radius)<=halfWidth;
    }
    public sealed class ForestMap {
        public const float HalfWidth=2050,HalfHeight=1300; public const int MaxProps=160;
        public static readonly Point SpawnPoint=new Point(0,0);
        public readonly List<Prop> Props=new List<Prop>();
        private readonly List<Prop> solids=new List<Prop>();
        private uint rng;
        public readonly string Region;public Point[] EventClearings=>Region=="ash"?AshRules.Clearings:Region=="ruins"?RuinsRules.Clearings:Region=="frost"?WinterRules.Clearings:Clearings;
        public float RouteY(float x)=>Region=="ash"?AshRules.TrailY(x):Region=="ruins"?RuinsRules.TrailY(x):Region=="frost"?WinterRules.TrailY(x):TrailY(x);
        public string Zone(Point p)=>Region=="ash"?AshRules.Sector(p):Region=="ruins"?RuinsRules.Sector(p):Region=="crypt"?CryptRules.Sector(p):Region=="frost"?WinterRules.Sector(p):Sector(p);
        public ForestMap(int seed,string region="forest"){
            Region=region;
            rng=(uint)(seed==0?1:seed)^0x9e3779b9u;if(rng==0)rng=1;
            if(region=="frost"){BuildWinter();return;}
            if(region=="crypt"){BuildCrypt();return;}
            if(region=="ruins"){BuildRuins();return;}
            if(region=="ash"){BuildAsh();return;}
            // Authored landmarks from the original forest props: no additional lore.
            Add("shrine",-380,-255,23,96);Add("column",-430,-280,24,103);Add("column",-330,-285,24,95);
            Add("ruin",465,310,46,103);Add("rock",540,263,26,70);Add("stump",-560,190,16,53);
            Add("brazier",-320,-210,0,56);Add("bones",475,371,0,46);Add("deadTree",800,-520,25,137);
            for(int i=0;i<420&&Props.Count<112;i++){
                float x=-1470+Rand()*2940,y=-940+Rand()*1880;
                if(x*x+y*y<240*240||(new Point(x-280,y-280)).Len2<95*95||(new Point(x-420,y+260)).Len2<95*95||(new Point(x-650,y-350)).Len2<120*120||Math.Abs(y-TrailY(x))<125||Math.Abs(x+220)<55)continue;
                float pick=Rand();string id=pick<.41f?"pine":pick<.59f?"rock":pick<.83f?"shrub":pick<.93f?"deadTree":"stump";
                float r=id=="pine"?21:id=="rock"?26:id=="deadTree"?20:id=="stump"?16:0;
                if(r>0&&solids.Count>=44)continue;
                float height=id=="pine"?112+Rand()*40:id=="deadTree"?104+Rand()*24:id=="rock"?59+Rand()*20:id=="stump"?48:42+Rand()*17;
                if(Props.Exists(p=>(p.Pos-new Point(x,y)).Len2<82*82))continue;
                Add(id,x,y,r,height,(int)(Rand()*4));
            }
            Expand();
        }
        // Outer reaches: deterministic additions, preserving the original inner Vale. Wide trail and
        // open clearings keep the new landmarks traversable, irrespective of the seed.
        public static string Sector(Point p)=>p.X< -1500?"Bosque dos Troncos":p.X>1500?"Ruínas do Vigia":Math.Abs(p.Y)>1000?"Franja das Brumas":"Trilha do Vale";
        public static readonly Point[] Clearings={new Point(-1700,-420),new Point(1730,430),new Point(820,1110),new Point(-840,-1110)};
        private void Expand(){
            Add("deadTree",-1795,-665,22,142);Add("column",1755,670,24,105);Add("column",1835,700,24,98);
            Add("ruin",1810,-640,42,106);Add("bones",-1850,390,0,49);Add("brazier",1690,-530,0,57);
            for(int i=0;i<600&&Props.Count<MaxProps;i++){
                float x=-1970+Rand()*3940,y=-1240+Rand()*2480;Point q=new Point(x,y);
                if(Math.Abs(x)<1510&&Math.Abs(y)<980||Math.Abs(y-TrailY(x))<142||Array.Exists(Clearings,c=>(q-c).Len<245)||Props.Exists(p=>(q-p.Pos).Len<88))continue;
                float pick=Rand();string id=x>1500?(pick<.33f?"column":pick<.55f?"ruin":pick<.80f?"rock":"shrub"):(pick<.38f?"deadTree":pick<.60f?"pine":pick<.8f?"rock":"shrub");
                float radius=id=="column"?24:id=="ruin"?38:id=="rock"?26:id=="deadTree"?20:id=="pine"?21:0;
                if(radius>0&&solids.Count>=64)continue;
                Add(id,x,y,radius,id=="pine"?132:id=="deadTree"?125:id=="column"||id=="ruin"?105:id=="rock"?65:46,(int)(Rand()*4));
            }
        }
        private void BuildWinter(){
            // Pass, cliff fields and ice lake pockets. The broad central passage and four
            // event chambers stay free; decoration cannot narrow the actual route.
            Add("winterBeacon",-470,-330,23,108);Add("iceSpire",690,390,28,128);
            Add("snowRuin",1630,-620,44,112);Add("frozenPine",-1730,340,21,142);
            for(int i=0;i<900&&Props.Count<144;i++){
                float x=-1960+Rand()*3920,y=-1210+Rand()*2420;Point q=new Point(x,y);
                if(q.Len<260||Math.Abs(y-RouteY(x))<155||Array.Exists(EventClearings,c=>(q-c).Len<260)||Array.Exists(WinterRules.Patches,c=>(q-c).Len<WinterRules.IceRadius+70)||(q-WinterRules.CachePos).Len<155||Props.Exists(p=>(q-p.Pos).Len<92))continue;
                float v=Rand();string id=Math.Abs(y)>880?(v<.42f?"iceSpire":v<.69f?"snowBoulder":"snowDrift"):x>1100?(v<.5f?"snowRuin":v<.7f?"iceSpire":"snowDrift"):(v<.35f?"frozenPine":v<.57f?"snowBoulder":v<.78f?"iceSpire":"snowDrift");
                float radius=id=="iceSpire"?28:id=="snowRuin"?44:id=="snowBoulder"?30:id=="frozenPine"?21:0;
                if(radius>0&&solids.Count>=58)continue;
                Add(id,x,y,radius,id=="frozenPine"?128+Rand()*22:id=="snowRuin"?108:id=="iceSpire"?100+Rand()*22:id=="snowBoulder"?72:44,(int)(Rand()*4));
            }
        }
        private void BuildAsh(){
            foreach(var p in AshRules.Vents)Add("ashVent",p.X,p.Y,0,50);
            for(int i=0;i<880&&Props.Count<140;i++){
                float x=-1960+Rand()*3920,y=-1210+Rand()*2420;var q=new Point(x,y);
                if(q.Len<260||Math.Abs(y-RouteY(x))<145||Array.Exists(EventClearings,c=>(q-c).Len<260)||Array.Exists(AshRules.Vents,c=>(q-c).Len<330)||Array.Exists(AshRules.SitePositions,c=>(q-c).Len<190)||Props.Exists(p=>(p.Pos-q).Len<88))continue;
                float r=Rand();string id=r<.30f?"ashPillar":r<.60f?"ashSlag":r<.80f?"ashCrucible":"ashMarker";float radius=id=="ashPillar"?22:id=="ashSlag"?27:0;
                if(radius>0&&solids.Count>=56)continue;
                Add(id,x,y,radius,id=="ashPillar"?118:id=="ashSlag"?61:54);
            }
        }
        private void BuildRuins(){
            foreach(var b in RuinsRules.Bells){Add("ruinBell",b.X,b.Y,0,88);Add("ruinArch",b.X-290,b.Y+120,32,106);}
            for(int i=0;i<850&&Props.Count<140;i++){
                float x=-1960+Rand()*3920,y=-1210+Rand()*2420;var q=new Point(x,y);
                if(q.Len<260||Math.Abs(y-RouteY(x))<145||Array.Exists(EventClearings,c=>(q-c).Len<260)||Array.Exists(RuinsRules.Bells,c=>(q-c).Len<290)||(q-RuinsRules.StoryPos).Len<200||Props.Exists(p=>(p.Pos-q).Len<88))continue;
                float r=Rand();string id=r<.26f?"ruinArch":r<.47f?"ruinColumn":r<.65f?"ruinRubble":r<.82f?"ruinCenser":"ruinStandard";
                float radius=id=="ruinArch"?32:id=="ruinColumn"?23:id=="ruinRubble"?27:0;
                if(radius>0&&solids.Count>=56)continue;
                Add(id,x,y,radius,id=="ruinArch"?113:id=="ruinColumn"?105:id=="ruinRubble"?51:id=="ruinCenser"?48:78);
            }
        }
        private void BuildCrypt(){
            // Safe centres/axes and fixed seal combat positions remain clear. Props vary per seed.
            foreach(var q in CryptRules.Traps)Add("cryptTrap",q.X,q.Y,0,45);
            for(int i=0;i<CryptRules.Rooms.Length;i++){
                var c=CryptRules.Rooms[i];
                Add("cryptBrazier",c.X-315,c.Y-205,0,75);Add("cryptBrazier",c.X+315,c.Y-205,0,75);
                for(int j=0;j<9;j++){
                    float x=c.X+(Rand()<.5f?-1:1)*(265+Rand()*100),y=c.Y-200+Rand()*400;var q=new Point(x,y);
                    if(Math.Abs(y-c.Y)<145||Props.Exists(p=>(p.Pos-q).Len<65))continue;
                    string id=Rand()<.4f?"cryptSarcophagus":Rand()<.5f?"cryptPillar":"cryptBones";
                    Add(id,x,y,id=="cryptBones"?0:23,id=="cryptPillar"?104:id=="cryptSarcophagus"?64:42);
                }
            }
        }
        private float Rand(){rng^=rng<<13;rng^=rng>>17;rng^=rng<<5;return (rng&0xffffff)/16777216f;}
        private void Add(string id,float x,float y,float radius,float height,int variant=0){var p=new Prop(id,x,y,radius,height,variant);Props.Add(p);if(radius>0)solids.Add(p);}
        public static float TrailY(float x)=> 105*(float)Math.Sin(x/440)+57*(float)Math.Sin(x/250);
        public static bool Trail(Point p)=>Math.Abs(p.Y-TrailY(p.X))<86||Math.Abs(p.X+220)<48&&p.Y<0&&p.Y>-330;
        public Point Clamp(Point p,float radius)=>new Point(Shape.Clamp(p.X,-HalfWidth+radius,HalfWidth-radius),Shape.Clamp(p.Y,-HalfHeight+radius,HalfHeight-radius));
        public bool Free(Point pos,float radius){
            if(Region=="crypt"&&!CryptRules.Free(pos,radius))return false;
            if(Math.Abs(pos.X)>HalfWidth-radius||Math.Abs(pos.Y)>HalfHeight-radius)return false;
            foreach(var p in solids){float r=p.Radius+radius;if((pos-p.Pos).Len2<r*r)return false;}return true;
        }
        public Point Move(Point pos,Point delta,float radius){
            if(delta.Len2<.000001f)return Clamp(pos,radius);
            // Substeps stop the dash/pounce tunnelling through obstacle silhouettes.
            int n=Math.Max(1,(int)Math.Ceiling(delta.Len/8));Point d=delta*(1f/n);
            for(int i=0;i<n;i++){
                Point full=Clamp(pos+d,radius);
                if(Free(full,radius)){pos=full;continue;}
                Point x=Clamp(pos+new Point(d.X,0),radius);if(Free(x,radius))pos=x;
                Point y=Clamp(pos+new Point(0,d.Y),radius);if(Free(y,radius))pos=y;
            }return pos;
        }
        // Local steering: try tangents if direct movement is obstructed. Stable order alternates by actor ID.
        public Point Steer(Point pos,Point delta,float radius,int uid){
            Point target=Move(pos,delta,radius);
            if((target-pos).Len2>=delta.Len2*.35f)return target;
            float sign=(uid&1)==0?1:-1;Point left=Move(pos,delta.Rotate(sign*1.1f),radius),right=Move(pos,delta.Rotate(-sign*1.1f),radius);
            return (left-pos).Len2>=(right-pos).Len2?left:right;
        }
        public bool Clear(Point from,Point to,float thickness=0){
            if(Region=="crypt"){int n=Math.Max(1,(int)Math.Ceiling((to-from).Len/12));for(int i=0;i<=n;i++)if(!CryptRules.Free(from+(to-from)*(i/(float)n),thickness))return false;}
            foreach(var p in solids)if(Shape.Capsule(p.Pos,from,to,p.Radius+thickness))return false;return true;
        }
        public Point Resolve(Point p,float radius){
            p=Clamp(p,radius);if(Free(p,radius))return p;
            for(int r=12;r<=480;r+=12)for(int i=0;i<24;i++){Point q=Clamp(p+new Point(r,0).Rotate(i*6.2831853f/24),radius);if(Free(q,radius))return q;}
            return SpawnPoint;
        }
        public Point SpawnNear(Point player,float angle,float distance,float radius){
            for(int i=0;i<24;i++){
                Point p=player+new Point(distance,0).Rotate(angle+i*2.3999632f);p=Clamp(p,radius);
                if((p-player).Len2>=360*360&&Free(p,radius))return p;
            }
            return Resolve(Clamp(player+new Point(distance,0).Rotate(angle),radius),radius);
        }
    }
}
