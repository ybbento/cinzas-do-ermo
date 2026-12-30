using System;

namespace Ermo.Production {
    // Rendering-only decisions: deterministic, no gameplay RNG, no changes to run timings.
    public static class VisualArt {
        public const int HeroStride=15, EnemyStride=8, FrameCount=138;
        public static int Face(Point dir)=>Math.Abs(dir.X)>Math.Abs(dir.Y)?2:dir.Y<0?1:0;
        public static int HeroFrame(Point dir,bool dash,bool moving,float distance,int tick,int action,bool anticipating,float impactLeft){
            int face=Face(dir)*HeroStride;
            if(dash)return face+8;
            if(action>=0&&action<6)return face+(anticipating?6:impactLeft>0?9+action:7);
            return face+(moving?2+(int)(Math.Max(0,distance)/9)%4:(tick/30)%2);
        }
        public static int EnemyFrame(Enemy e){
            int p=e.Wind>0?5:e.StrikeLeft>.12f?6:e.StrikeLeft>0?7:e.Stagger>0?0:(e.Pos-e.Previous).Len2>.001f?1+(int)(e.StepDistance/9)%4:0;
            return e.Def.frame+p;
        }
        public static float ShadowWidth(float radius,bool hero=false)=>hero?35:Math.Max(18,Math.Min(80,radius*1.65f));
        public static bool Visible(Point p,Point camera,float halfW,float halfH,float margin)=>Math.Abs(p.X-camera.X)<=halfW+margin&&Math.Abs(p.Y-camera.Y)<=halfH+margin;
        // Restrained light grade; actors remain readable even far from warm landmarks.
        public static float Light(Point p,bool detailed){
            if(!detailed)return 1;
            float wave=.5f+.5f*(float)Math.Sin(p.X/460+p.Y/600);
            return .91f+.09f*wave;
        }
        public static float Warm(Point p,Point center,float radius)=>Shape.Clamp(1-(p-center).Len/Math.Max(1,radius),0,1);
        public static Point Fog(int index,int tick,Point camera){
            // Off-floor texture only, fixed wrap avoids unbounded positions, freezes on pause.
            float x=((index*191+tick*.22f)%1440)-720;
            float y=((index*133+tick*.035f)%760)-380;
            return camera+new Point(x,y);
        }
        // Alpha shape matches the domain hazard width of +/- 22 world units.
        public static float AnnulusInner(float radius)=>Math.Max(0,(radius-22)/(radius+22));
    }
}
