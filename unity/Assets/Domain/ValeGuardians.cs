using System;

namespace Ermo.Production {
    // One-based slots shared by the map, combat geometry and animation atlas.
    public static class ValeGuardians {
        public static readonly Point[] Sites={default,new Point(-380,-255),new Point(-1700,-420),
            new Point(-1110,736),ValeRules.Stone,new Point(1650,-280)};
        public static readonly Point[] Homes={default,new Point(-509,-185),new Point(-1820,-365),
            new Point(-988,711),new Point(788,416),new Point(1783,-220)};
        public static readonly string[] Names={"","Sentinela Oca","Oitavo Passo","Barqueira do Fio Rubro","Cervo do Eclipse","Vigia do Breu"};
        public static readonly string[] Moves={"","Escudo da bifurcação","Anéis do corte","Laço de travessia","Galhada de névoa","Queda da grade"};
        public static readonly Point Camp=new Point(26,-89);
        public const float Span=540,HalfGap=74,HalfBand=29,GateHeight=355;
        public static int Rays(int i)=>i==4?5:i==1?2:1;
        public static Point End(Enemy e,int j)=>e.Pos+e.Aim.Rotate(j*(e.Guardian==1?.94f:1.25663706f))*Span;
        // Pin the opening inside the playable portion even along the world boundary.
        public static float Gap(Enemy e){
            float left=Math.Max(-ForestMap.HalfWidth,e.Pos.X-Span)+HalfGap+32;
            float right=Math.Min(ForestMap.HalfWidth,e.Pos.X+Span)-HalfGap-32;
            return Shape.Clamp(e.Target.X+(e.Target.X>e.Pos.X?-133:133),left,right);
        }
        public static bool Hits(Enemy e,Point p){
            if(e.Guardian==5)return Math.Abs(p.Y-e.Pos.Y)<=GateHeight&&Math.Abs(p.X-e.Pos.X)<=Span&&Math.Abs(p.X-Gap(e))>=HalfGap;
            if(e.Guardian==2)return Shape.Annulus(p,e.Pos,e.AttackRadius,22);
            for(int j=0;j<Rays(e.Guardian);j++)if(Shape.Capsule(p,e.Pos,End(e,j),HalfBand))return true;
            return false;
        }
        public static EnemyDef Make(int i){
            if(i<1||i>5)throw new ArgumentOutOfRangeException(nameof(i));
            return new EnemyDef{
                id=new[]{"","elite","stride","boat","eclipse","boss"}[i], name=Names[i],
                hp=new[]{0,465,620,540,1030,1280}[i],speed=new[]{0,61,51,73,67,50}[i],
                radius=new[]{0,31,45,35,42,43}[i],damage=new[]{0,21,27,23,30,35}[i],
                xp=new[]{0,48,59,57,105,100}[i],drop=new[]{"","resin","tooth","salt","essence","essence"}[i],
                attack="warden",steel=i==2?.78f:i==1?.85f:i==4?.82f:i==5?.8f:1,
                salt=i==4?1.7f:i>=3?1.5f:1,fire=i==2?1.6f:i==1?1.4f:i==4?.72f:1,
                arcane=i==1?1.2f:1,venom=i==5?.6f:i==4?1.35f:1,frame=i==4?93:i==5?85:77};
        }
    }
    public sealed partial class Run {
        public bool ValleyContract=>IsForest&&exploration;
        public bool HasEmber{get;private set;}
        public bool HasSap{get;private set;}
        public bool FoundRefuge{get;private set;}
        public int GuardiansWon{get;private set;}
        public int GuardianMask{get;private set;}
        public Enemy Guardian{get;private set;}
        public bool Beaten(int i)=>(GuardianMask&(1<<i))!=0;
        private bool atFire;
        public bool CanChallenge(int i)=>ValleyContract&&i>=1&&i<=5&&!Beaten(i)&&Guardian==null&&
            ActiveEncounter==null&&(i!=4||OpenedChests==2)&&(i!=5||(GuardianMask&30)==30);
        public string ValeGoal {
            get {
                if(Guardian!=null)return ValeGuardians.Moves[Guardian.Guardian];
                if(GuardiansWon==5)return "A cancela se abriu";
                if(StoryChoiceId=="")return "Fala com o peregrino a oeste";
                if(OpenedChests<2)return "Procura os baús · "+OpenedChests+"/2";
                if(!Beaten(4))return "Ritual · Pedra do Eclipse";
                return !Beaten(1)?"Vai aos Dois Pilares":!Beaten(2)?"Bosque dos Troncos":!Beaten(3)?"Vau das Brumas":"Segue até a Última Cancela";
            }
        }
        private bool Awaken(int i,Point p){
            if(!CanChallenge(i)||Enemies.Count>=Cap)return false;
            var d=ValeGuardians.Make(i);
            p=Map.Resolve(p,d.radius*.65f);
            var e=new Enemy{Guardian=i,Def=d,Uid=++uid,Pos=p,Previous=p,Hp=d.hp,MaxHp=d.hp,Boss=true,Secret=i==4,Recover=1.2f};
            Guardian=e;Enemies.Add(e);bossSpawned=i==5;
            Notice(d.name+" · "+ValeGuardians.Moves[i]);return true;
        }
        private void VisitValley(){
            if(!ValleyContract||State!=RunState.Running)return;
            bool near=Shape.Disc(Pos,ValeGuardians.Camp,55);
            if(!near)atFire=false;
            if(Guardian!=null){
                int slot=Guardian.Guardian;
                // Leaving the glade resets only this encounter, without a death or reward.
                if(!Guardian.Dead&&!Shape.Disc(Pos,ValeGuardians.Sites[slot],620)){
                    Guardian.Dead=true;Guardian=null;bossSpawned=false;
                    if(slot==4){SecretActive=false;var altar=Sites.Find(s=>s.Kind=="secret");if(altar!=null)altar.Used=false;}
                    Notice("Afastaste-te da clareira. O guardião voltou ao seu posto.");
                }
                return;
            }
            if(DashLeft>0||ActiveEncounter!=null)return;
            if(near&&!atFire){atFire=true;HasEmber=true;Notice("Brasa do peregrino · o próximo golpe será absorvido");}
            for(int i=1;i<=5;i++){
                if(i==4||!CanChallenge(i)||!Shape.Disc(Pos,ValeGuardians.Sites[i],142))continue;
                if(Awaken(i,ValeGuardians.Homes[i]))return;
            }
        }
        private void FellGuardian(Enemy e){
            int i=e.Guardian;
            if(e!=Guardian||Beaten(i))return;
            Guardian=null;GuardianMask|=1<<i;GuardiansWon++;
            if(i==4){SecretWins++;SecretActive=false;Potions++;}
            Hp=Min(MaxHp,Hp+(i==4?30:16));
            if(i==5)winPending=true;
            Notice(e.Def.name+" derrotado · "+GuardiansWon+"/5"+(GuardiansWon==4?" · A Última Cancela te espera":""));
        }
        private void GuardianStep(Enemy e){
            Point delta=Pos-e.Pos;
            if(e.Recover<=0&&delta.Len<=265&&Map.Clear(e.Pos,Pos)){
                e.Target=Pos;e.Aim=delta.Len<.01f?new Point(1,0):delta.Unit;
                e.AttackRadius=Math.Max(32,8*(int)Math.Round(delta.Len/8f));
                e.WindTotal=e.Wind=1.12f-(e.Phase-1)*.105f;
                return;
            }
            if(delta.Len>86&&e.StrikeLeft<=0){
                e.Pos=Map.Steer(e.Pos,delta.Unit*(e.Def.speed*Dt),e.Def.radius*.65f,e.Uid);
                e.StepDistance+=(e.Pos-e.Previous).Len;
            }
        }
    }
}
