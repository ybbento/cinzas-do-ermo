using System;
namespace ErmoBench {
    // Same fixed-point algorithm and constants as Godot core.gd; pure managed code.
    public sealed class LabCore {
        public const int Width=12800, Height=7200, Cols=40, Rows=23, Cell=320, Modulus=2147483647;
        public static readonly int[] Speeds={11,17,11,9,7}, Health={34,42,55,115,139},
            Damages={10,13,13,20,22}, Sizes={37,42,47,56,66};
        public readonly int N;
        public int Seed, Tick, Px=6400, Py=3600, Hp=100, Kills, Deaths, HitEvents, WindEvents,
            Casts, Inv, Dash, DashCd, AttackAnim, Face, Dx=1, Dy=0;
        public bool Flip;
        public readonly int[] X, Y, EnemyHp, Wind, Recover, TargetX, TargetY;
        private readonly int[] grid=new int[Cols*Rows];
        public LabCore(int count=160,int initialSeed=1313) {
            N=count;Seed=initialSeed;
            X=new int[N];Y=new int[N];EnemyHp=new int[N];Wind=new int[N];Recover=new int[N];TargetX=new int[N];TargetY=new int[N];
            for(int i=0;i<N;i++)Spawn(i,false);
        }
        private int NextRand(int limit) {
            Seed=(int)((long)Seed*48271%Modulus);
            return Seed%limit;
        }
        private static int Clamp(int value,int min,int max)=>Math.Min(max,Math.Max(min,value));
        private void Spawn(int i,bool edge) {
            X[i]=220+NextRand(Width-440);Y[i]=220+NextRand(Height-440);
            if(edge) switch(NextRand(4)) {
                case 0:X[i]=220;break;case 1:X[i]=Width-220;break;
                case 2:Y[i]=220;break;default:Y[i]=Height-220;break;
            }
            EnemyHp[i]=Health[i%5];Wind[i]=0;Recover[i]=20+i%60;TargetX[i]=X[i];TargetY[i]=Y[i];
        }
        private int CellIndex(int a,int b)=>Clamp(a/Cell,0,Cols-1)+Clamp(b/Cell,0,Rows-1)*Cols;
        private int GridAt(int c,int ox,int oy) {
            int q=c%Cols+ox,r=c/Cols+oy;
            return q>=0&&q<Cols&&r>=0&&r<Rows?grid[q+r*Cols]:10000;
        }
        private static int Dist2(int a,int b,int c,int d) {
            int ex=a-c,ey=b-d;return ex*ex+ey*ey;
        }
        private void DamageEnemy(int i,int amount) {
            EnemyHp[i]-=amount;if(EnemyHp[i]<=0){Kills++;Spawn(i,true);}
        }
        public void StepScripted() {
            int direction=Tick/125%4;
            int mx=direction==0?1:direction==2?-1:0;
            int my=direction==1?1:direction==3?-1:0;
            Step(mx,my,Tick%180==0);
        }
        public void Step(int mx,int my,bool wantsDash) {
            Tick++;
            Inv=Math.Max(0,Inv-1);DashCd=Math.Max(0,DashCd-1);AttackAnim=Math.Max(0,AttackAnim-1);
            if(mx!=0||my!=0){Dx=mx;Dy=my;Face=mx!=0?2:my<0?1:0;Flip=mx<0;}
            if(wantsDash&&DashCd==0){Dash=8;DashCd=90;Inv=Math.Max(Inv,8);}
            int speed=Dash>0?64:24,divisor=Math.Abs(mx)+Math.Abs(my)>1?2:1;
            if(Dash>0){
                int dd=Math.Abs(Dx)+Math.Abs(Dy)>1?2:1;
                Px+=Dx*speed/dd;Py+=Dy*speed/dd;Dash--;
            }else{Px+=mx*speed/divisor;Py+=my*speed/divisor;}
            Px=Clamp(Px,500,Width-500);Py=Clamp(Py,500,Height-500);
            Array.Clear(grid,0,grid.Length);
            for(int i=0;i<N;i++)grid[CellIndex(X[i],Y[i])]++;
            for(int i=0;i<N;i++){
                int kind=i%5;
                if(Wind[i]>0){
                    Wind[i]--;
                    if(Wind[i]==0){
                        Recover[i]=30+kind*4;
                        if(Inv==0&&Dist2(Px,Py,TargetX[i],TargetY[i])<=700*700){
                            Hp-=Damages[kind];HitEvents++;Inv=25;
                            if(Hp<=0){Hp=100;Deaths++;Inv=60;}
                        }
                    }
                    continue;
                }
                if(Recover[i]>0)Recover[i]--;
                int vx=Px-X[i],vy=Py-Y[i],denom=Math.Max(Math.Abs(vx),Math.Abs(vy));
                if(Recover[i]==0&&denom<950){
                    Wind[i]=24+kind*3;TargetX[i]=Px;TargetY[i]=Py;WindEvents++;continue;
                }
                if(denom>320){
                    int sx=vx*Speeds[kind]/denom,sy=vy*Speeds[kind]/denom,c=CellIndex(X[i],Y[i]);
                    if(grid[c]>3){int l=GridAt(c,-1,0),r=GridAt(c,1,0),u=GridAt(c,0,-1),d=GridAt(c,0,1);
                        sx+=Math.Sign(l-r)*6;sy+=Math.Sign(u-d)*6;}
                    X[i]=Clamp(X[i]+sx,220,Width-220);Y[i]=Clamp(Y[i]+sy,220,Height-220);
                }
            }
            if(Tick%22==0){
                Casts++;AttackAnim=11;int best=-1,score=1650*1650;
                for(int i=0;i<N;i++){int v=Dist2(Px,Py,X[i],Y[i]);if(v<score){best=i;score=v;}}
                if(best>=0)DamageEnemy(best,48);
            }
            if(Tick%75==0){
                Casts++;AttackAnim=20;
                for(int i=0;i<N;i++)if(Dist2(Px,Py,X[i],Y[i])<1250*1250)DamageEnemy(i,26);
            }
        }
        private static long Hash(long h,int v){long r=(h*65599+v)%Modulus;return r<0?r+Modulus:r;}
        public int Checksum(){
            long h=17;int[] header={N,Seed,Tick,Px,Py,Hp,Kills,Deaths,HitEvents,WindEvents,Casts,Inv,Dash,DashCd,AttackAnim,Face,Flip?1:0,Dx,Dy};
            foreach(int v in header)h=Hash(h,v);
            for(int i=0;i<N;i++){h=Hash(h,X[i]);h=Hash(h,Y[i]);h=Hash(h,EnemyHp[i]);h=Hash(h,Wind[i]);h=Hash(h,Recover[i]);h=Hash(h,TargetX[i]);h=Hash(h,TargetY[i]);}
            return (int)h;
        }
        public bool Valid(){
            if(Hp<1||Hp>100||Px<500||Px>Width-500||Py<500||Py>Height-500)return false;
            for(int i=0;i<N;i++)if(X[i]<220||X[i]>Width-220||Y[i]<220||Y[i]>Height-220||EnemyHp[i]<=0||Wind[i]<0||Recover[i]<0)return false;
            return true;
        }
        public int HeroFrame()=>Dash>0?Face*6+5:AttackAnim>0?18+Face*6+(AttackAnim>11?5:(Tick/22)%3):Face*6+1+Tick/9%2;
        public int EnemyFrame(int i)=>36+i%5*5+(Wind[i]>0?3:Recover[i]>22?4:1+(Tick+i)/10%2);
    }
}
