using System;
using UnityEngine;

namespace Ermo.Production {
    public sealed partial class ErmoGame {
        [Serializable] private sealed class ValeFrames {public Frame[] frames=Array.Empty<Frame>();}
        private Sprite[] valeTiles,valeMobs,valeFoes;
        private SpriteRenderer[] valeStandby,valeLights;
        private Sprite valeArea;
        private int valeVisible;
        private static readonly int[] ValeHeight={0,161,174,174,186,198};
        private static readonly int[] MobHeight={94,110,100,135,95,112};
        private static readonly Point[] GlowPoints={new Point(26,-110),new Point(1572,-466),new Point(1728,-466),
            new Point(440,-946),new Point(660,231),new Point(-1272,758)};
        private Texture2D ValeTexture(string name,int w,int h){
            var t=Resources.Load<Texture2D>("Vale15/"+name);
            if(!t||t.width!=w||t.height!=h)throw new InvalidOperationException("Vale · atlas ausente ou reduzido: "+name);
            t.filterMode=FilterMode.Point;t.wrapMode=TextureWrapMode.Clamp;return t;
        }
        private Sprite[] ValeActors(string name,int count){
            var t=ValeTexture(name,1440,count*576);
            var frames=new Sprite[40*count];
            for(int i=0;i<frames.Length;i++){
                var rect=new Rect(i%10*144,t.height-(i/10+1)*144,144,144);
                frames[i]=Sprite.Create(t,rect,new Vector2(.5f,28f/144f),1,0,SpriteMeshType.FullRect);
            }
            return frames;
        }
        private void LoadVale(){
            var t=ValeTexture("forest",2048,2048);
            var f=JsonUtility.FromJson<ValeFrames>(Resources.Load<TextAsset>("Vale15/frames").text).frames;
            if(f.Length!=27)throw new InvalidOperationException("Vale · recortes de cenário inválidos");
            valeTiles=new Sprite[f.Length];
            for(int i=0;i<f.Length;i++){
                Frame s=f[i];
                valeTiles[i]=Sprite.Create(t,new Rect(s.x,t.height-s.y-s.h,s.w,s.h),new Vector2(.5f,0),1,0,SpriteMeshType.FullRect);
            }
            valeMap=ValeTexture("overview",820,520);
            valeFoes=ValeActors("foes",5);valeMobs=ValeActors("mob",6);
            valeArea=Primitive(15);
            valeStandby=Pool(5,null,10000,"Guardiões do Vale");
            valeLights=Pool(GlowPoints.Length,glow,16550,"Luzes do Vale");
        }
        private void ValeProps(){
            // Recycle the visible subset. No object or texture allocations per frame.
            var a=ValeLayout.Objects;
            int slot=0;float half=360*cam.aspect;
            for(int i=0;i<a.GetLength(0);i++){
                Point p=new Point(a[i,1],a[i,2]);
                int h=a[i,3],k=a[i,0];
                if(p.Y<cameraPoint.Y-360||p.Y>cameraPoint.Y+360+h||Mathf.Abs(p.X-cameraPoint.X)>half+h)continue;
                var body=props[slot++];var tile=valeTiles[k];
                body.sprite=tile;body.flipX=a[i,4]!=0;
                float scale=h/tile.rect.height;
                bool veil=Occludes(p,run.Pos,h,tile.rect.width*scale);
                if(run.Guardian!=null)veil|=Occludes(p,run.Guardian.Pos,h,tile.rect.width*scale);
                if(k==7&&run.Beaten(5))veil=true;
                Place(body,p,scale,scale,veil?new Color(1,1,1,.32f):Color.white);
                body.sortingOrder=10000+Mathf.RoundToInt(p.Y*4);
            }
            for(int j=slot;j<valeVisible;j++)props[j].enabled=false;
            valeVisible=slot;
            for(int i=1;i<=5;i++){
                var r=valeStandby[i-1];var pos=ValeGuardians.Homes[i];
                if(!run.ValleyContract||run.Beaten(i)||run.Guardian?.Guardian==i||!VisualArt.Visible(pos,cameraPoint,half,360,200)){
                    r.enabled=false;continue;
                }
                r.sprite=valeFoes[(i-1)*40+run.Tick/10%6];r.flipX=run.Pos.X<pos.X;
                r.sortingOrder=10000+Mathf.RoundToInt(pos.Y*4);
                float size=ValeHeight[i]/144f;
                Place(r,pos,size,size,run.CanChallenge(i)?Color.white:new Color(.62f,.62f,.81f,.42f));
            }
            for(int i=0;i<valeLights.Length;i++){
                var r=valeLights[i];Point p=GlowPoints[i];
                if(!detailed||!VisualArt.Visible(p,cameraPoint,half,360,115)){r.enabled=false;continue;}
                float size=(i==0?3.1f:2.4f)+Mathf.Sin(run.Tick*.094f+i)*.24f;
                Place(r,p,size,size,i==3?new Color(.32f,1,.74f,.46f):i==4?new Color(.8f,.48f,1,.47f):new Color(1,.53f,.12f,.55f));
            }
        }
        private static bool Occludes(Point tree,Point actor,float h,float w){
            Point d=tree-actor;
            return d.Y>0&&d.Y<h+56&&Mathf.Abs(d.X)<w*.46f+20;
        }
        private bool ValeBody(int i,Enemy e,Color tint,bool flip){
            int k=e.Guardian;
            int m=e.Def.id=="husk"?0:e.Def.id=="wolf"?1:e.Def.id=="shade"?2:e.Def.id=="brute"?3:e.Def.id=="spider"?4:e.Def.id=="knight"?5:-1;
            if(k==0&&m<0)return false;
            int n=e.Wind>0?14+Mathf.Clamp((int)((1-e.Wind/e.WindTotal)*6),0,5):
                e.StrikeLeft>0?20+Mathf.Clamp((int)((.24f-e.StrikeLeft)*16),0,3):
                (e.Pos-e.Previous).Len2>.001f?6+(int)(e.StepDistance/9)%8:run.Tick/10%6;
            var r=bodies[i];r.sprite=k>0?valeFoes[(k-1)*40+n]:valeMobs[m*40+n];
            r.flipX=flip;r.sortingOrder=10000+Mathf.RoundToInt(e.Pos.Y*4);
            float size=(k>0?ValeHeight[k]:MobHeight[m])/144f;
            Place(r,e.Pos,size,size,tint);
            Place(shadows[i],e.Pos,VisualArt.ShadowWidth(e.Def.radius)/64f,k>0?.27f:.15f,C("#0a1212"));
            return true;
        }
        private void ValeWarning(Enemy e,Color c){
            if(e.Guardian==2){HazardRing(bossRings[0],e.Pos,e.AttackRadius,c);return;}
            if(e.Guardian==5){
                float gap=ValeGuardians.Gap(e);
                for(int j=0;j<2;j++){
                    float a=j==0?e.Pos.X-ValeGuardians.Span:gap+ValeGuardians.HalfGap;
                    float b=j==0?gap-ValeGuardians.HalfGap:e.Pos.X+ValeGuardians.Span;
                    var r=secretRays[j];r.sprite=valeArea;
                    Place(r,new Point((a+b)*.5f,e.Pos.Y),(b-a)/64f,ValeGuardians.GateHeight/32f,c);
                }
                return;
            }
            for(int j=0;j<ValeGuardians.Rays(e.Guardian);j++){
                var r=secretRays[j];r.sprite=valeArea;
                Point d=ValeGuardians.End(e,j)-e.Pos;
                Place(r,e.Pos+d*.5f,d.Len/64f,ValeGuardians.HalfBand/32f,c);Aim(r,d);
            }
        }
    }
}
