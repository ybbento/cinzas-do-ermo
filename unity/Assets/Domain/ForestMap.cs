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
        public const float HalfWidth=1550,HalfHeight=1000;
        public static readonly Point SpawnPoint=new Point(0,0);
        public readonly List<Prop> Props=new List<Prop>();
        private readonly List<Prop> solids=new List<Prop>();
        private uint rng;
        public ForestMap(int seed){
            rng=(uint)(seed==0?1:seed)^0x9e3779b9u;if(rng==0)rng=1;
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
        }
        private float Rand(){rng^=rng<<13;rng^=rng>>17;rng^=rng<<5;return (rng&0xffffff)/16777216f;}
        private void Add(string id,float x,float y,float radius,float height,int variant=0){var p=new Prop(id,x,y,radius,height,variant);Props.Add(p);if(radius>0)solids.Add(p);}
        public static float TrailY(float x)=> 105*(float)Math.Sin(x/440)+57*(float)Math.Sin(x/250);
        public static bool Trail(Point p)=>Math.Abs(p.Y-TrailY(p.X))<86||Math.Abs(p.X+220)<48&&p.Y<0&&p.Y>-330;
        public Point Clamp(Point p,float radius)=>new Point(Shape.Clamp(p.X,-HalfWidth+radius,HalfWidth-radius),Shape.Clamp(p.Y,-HalfHeight+radius,HalfHeight-radius));
        public bool Free(Point pos,float radius){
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
