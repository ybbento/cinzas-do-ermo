using System;
using System.Collections.Generic;

namespace Ermo.Production {
    [Serializable] public class Named { public string id,name,desc; }
    [Serializable] public class EnemyDef { public string id,name,attack; public float hp,speed,radius,damage,xp,steel,salt; public int frame; }
    [Serializable] public class Wave { public string id; public float at,weight; }
    [Serializable] public class Upgrade : Named { public int max; }
    [Serializable] public class TalentStats { public float damage,edrikFinish,range,skillAmp,maxhp,edrikWard,defense,edrikWardCut,killHeal; }
    [Serializable] public class Talent : Named { public TalentStats stats; }
    [Serializable] public class Frame { public string sheet; public int x,y,w,h; public float cx,cy,cw; }
    [Serializable] public class Content {
        public string version,heroId,heroName,heroTitle,heroDesc,regionId,regionName,regionDesc,bossId,eliteId;
        public float heroDamage,skillCd,duration; public int reward,terrainFrame;
        public EnemyDef[] enemies; public Wave[] waves; public Upgrade[] upgrades; public Talent[] talents;
        public Named[] heroes,regions,bestiary; public Frame[] frames;
    }
    public struct Point {
        public float X,Y;
        public Point(float x,float y){X=x;Y=y;}
        public static Point operator +(Point a,Point b)=>new Point(a.X+b.X,a.Y+b.Y);
        public static Point operator -(Point a,Point b)=>new Point(a.X-b.X,a.Y-b.Y);
        public static Point operator *(Point a,float k)=>new Point(a.X*k,a.Y*k);
        public float Len2=>X*X+Y*Y;
        public float Len=>(float)Math.Sqrt(Len2);
        public Point Unit=>Len2<.00001f?new Point(0,0):this*(1/Len);
        public float Dot(Point b)=>X*b.X+Y*b.Y;
        public Point Rotate(float a)=>new Point(X*(float)Math.Cos(a)-Y*(float)Math.Sin(a),X*(float)Math.Sin(a)+Y*(float)Math.Cos(a));
    }
    public sealed class Enemy {
        public EnemyDef Def; public Point Pos,Target,Aim; public float Hp,Mark,Wind,Recover,Stagger,Flash,AttackRadius,Pressure; public int Uid,Phase=1,Pattern;
        public bool Boss,Dead; public float MaxHp;
    }
    public sealed class Pickup { public Point Pos; public float Value; }
    public sealed class Shot { public Point Pos,Vel; public float Life,Damage; }
    public sealed class Hazard { public Point Pos; public float Radius,Left,Damage; public bool Annulus; }
    public sealed class Effect { public Point Pos,Aim; public float Radius,Left,Total; public string Kind; }
    public enum RunState { Running,Upgrade,Won,Lost }
    // Clock and randomness belong only to the simulation. No Unity API or save access.
    public sealed class Run {
        public const int Cap=160; public const float Dt=1f/60;
        public readonly Content Data;
        private uint rng; private int uid; private float spawnClock,comboLeft,actionClock,autoClock,heavyClock,wardClock,skillClock,echo,inv,counter;
        private bool wardCharge,eliteSpawned,bossSpawned; private bool winPending;
        public Point Pos,Direction=new Point(0,1),AttackDirection=new Point(0,1);
        public float Hp=100,MaxHp=100,Damage=29,Speed=200,Range=106,Interval=.8f,Magnet=113,Defense,Regen,Crit=.07f,Finish,Amp,WardExtra,WardCut,KillHeal,RunePower=68;
        public float DashLeft,DashClock,Shield,Animation,Time,XP,XPNeed=18;
        public int Tick,Combo,Bravery,Kills,Level=1,Potions=2,Reflexes,Breaks,ActionPose=-1;
        public bool Moving,EliteDefeated; public RunState State=RunState.Running;
        public readonly List<Enemy> Enemies=new List<Enemy>(Cap);
        public readonly List<Pickup> Pickups=new List<Pickup>(256);
        public readonly List<Shot> Shots=new List<Shot>(128);
        public readonly List<Hazard> Hazards=new List<Hazard>(64);
        public readonly List<Effect> Effects=new List<Effect>(32);
        public readonly Dictionary<string,int> Levels=new Dictionary<string,int>();
        public readonly List<Upgrade> Choices=new List<Upgrade>(3);
        public Run(Content data,int seed,ICollection<string> talents=null){
            Data=data;rng=(uint)(seed==0?1:seed);Damage+=data.heroDamage;
            if(talents!=null)foreach(var t in data.talents)if(talents.Contains(t.id)){
                var s=t.stats;Damage+=s.damage;Range+=s.range;Finish+=s.edrikFinish;Amp+=s.skillAmp;MaxHp+=s.maxhp;WardExtra+=s.edrikWard;Defense+=s.defense;WardCut+=s.edrikWardCut;KillHeal+=s.killHeal;
            }
            Hp=MaxHp;
        }
        private float Rand(){rng^=rng<<13;rng^=rng>>17;rng^=rng<<5;return (rng&0xffffff)/16777216f;}
        private static float Max(float a,float b)=>Math.Max(a,b);
        private static float Min(float a,float b)=>Math.Min(a,b);
        private static float Down(float a)=>Max(0,a-Dt);
        public int Rank(string id)=>Levels.TryGetValue(id,out var n)?n:0;
        public Enemy Spawn(string id,Point pos){
            if(Enemies.Count>=Cap)return null;
            EnemyDef def=Array.Find(Data.enemies,e=>e.id==id);
            if(def==null)throw new ArgumentException(id);
            var foe=new Enemy{Def=def,Pos=pos,Hp=def.hp,MaxHp=def.hp,Uid=++uid,Boss=id==Data.bossId,Recover=.3f+Rand()*.7f};
            Enemies.Add(foe);return foe;
        }
        private void SpawnNear(string id){float a=Rand()*6.283185f;Spawn(id,Pos+new Point((float)Math.Cos(a),(float)Math.Sin(a))*(470+Rand()*170));}
        private string PickWave(){
            float total=0;foreach(var w in Data.waves)if(Time>=w.at)total+=w.weight;
            float v=Rand()*total;foreach(var w in Data.waves)if(Time>=w.at){v-=w.weight;if(v<=0)return w.id;}
            return Data.waves[0].id;
        }
        private Enemy Target(float radius){
            Enemy best=null;float score=float.MaxValue;
            foreach(var e in Enemies){if(e.Dead)continue;float d=(e.Pos-Pos).Len;if(d>=radius+e.Def.radius)continue;float s=d-(e.Wind>0?55:0)-(e.Mark>0?20:0);if(s<score){best=e;score=s;}}
            return best;
        }
        private void Fx(string kind,Point pos,float radius,float duration,Point aim){
            if(Effects.Count>=32)Effects.RemoveAt(0);
            Effects.Add(new Effect{Kind=kind,Pos=pos,Radius=radius,Left=duration,Total=duration,Aim=aim});
        }
        private void HurtEnemy(Enemy e,float amount,bool salt,float pressure){
            if(e.Dead)return;float multiplier=salt?e.Def.salt:e.Def.steel;
            if(!salt&&Rand()<Crit)amount*=1.5f;
            e.Hp-=amount*multiplier;e.Flash=.12f;e.Pressure+=pressure;
            if(e.Pressure>=100){e.Pressure=0;e.Stagger=.7f;e.Wind=0;Breaks++;}
            if(e.Hp<=0){e.Dead=true;Kills++;Hp=Min(MaxHp,Hp+KillHeal);if(Pickups.Count<400)Pickups.Add(new Pickup{Pos=e.Pos,Value=e.Def.xp});else Pickups[0].Value+=e.Def.xp;
                if(e.Def.id==Data.eliteId)EliteDefeated=true;if(e.Boss)winPending=true;}
            else if(e.Boss)e.Phase=e.Hp<e.MaxHp*.34f?3:e.Hp<e.MaxHp*.67f?2:1;
        }
        private void Pulse(float radius,float power,bool salt,float pressure,string kind){
            foreach(var foe in Enemies)if(!foe.Dead&&(foe.Pos-Pos).Len<=radius+foe.Def.radius)HurtEnemy(foe,power,salt,pressure);
            Fx(kind,Pos,radius,.45f,AttackDirection);
        }
        private void Pose(int p,Point aim,float t){ActionPose=p;Animation=t;actionClock=t;AttackDirection=aim;}
        private void Basic(Enemy e){
            if(comboLeft<=0)Combo=0;Combo=Combo%3+1;comboLeft=3;
            Point aim=(e.Pos-Pos).Unit;float power=Combo==1?.85f:Combo==2?1.05f:1.65f;float radius=Range+(Combo==3?30:Combo==2?12:0);
            bool hit=false;Pose(Combo-1,aim,.32f);
            foreach(var foe in Enemies){Point delta=foe.Pos-Pos;if(foe.Dead||delta.Len>radius+foe.Def.radius||(Combo!=3&&delta.Unit.Dot(aim)<(Combo==2?.60f:-.05f)))continue;
                bool mark=foe.Mark>0;HurtEnemy(foe,Damage*power*(Combo==2&&mark?1.28f:1)*(Combo==3?1+Finish:1),false,(Combo==1?15:Combo==2?27:50)+(Combo==2&&mark?18:0));
                if(Combo==2)foe.Mark=0;else foe.Mark=4;hit=true;
            }
            if(hit)Bravery=Math.Min(6,Bravery+(Combo==3?2:1));
            Fx("steel",Pos,radius,.32f,aim);autoClock=Max(.22f,Interval*(Combo==3?1.05f:.92f));
        }
        private void Heavy(Enemy e){
            Point aim=(e.Pos-Pos).Unit;bool riposte=counter>0;counter=0;
            if(riposte)Bravery=Math.Min(6,Bravery+2);
            Pose(3,aim,.48f);heavyClock=Max(.6f,2.65f*(float)Math.Pow(.82,Rank("heavy")));
            foreach(var foe in Enemies){Point delta=foe.Pos-Pos;if(foe.Dead||delta.Len>Range+60+foe.Def.radius||delta.Unit.Dot(aim)<.38f)continue;
                HurtEnemy(foe,Damage*(1.9f+.15f*Rank("heavy"))*(riposte?1.5f:1)*(foe.Mark>0?1.12f:1),false,66+(riposte?20:0)+(foe.Wind>0?12:0));foe.Mark=0;
            }
            Fx("steel",Pos,Range+60,.48f,aim);
        }
        private void Ward(){Pose(4,Direction,.46f);wardClock=9*(1-WardCut);Shield=Max(Shield,1.2f+WardExtra);wardCharge=true;Pulse(142+17*Rank("rune"),RunePower*(.76f+.22f*Rank("rune")),true,44,"salt");}
        private void Oath(){
            int charges=Bravery;Bravery=0;float r=142+9*charges;Pose(5,Direction,.58f);skillClock=Data.skillCd;
            Pulse(r,Damage*(2.05f+charges*.24f)*(1+Amp),false,65+charges*6,"oath");
            if(charges>=4){Pulse(r+25,RunePower*.32f*(1+Amp),true,20,"salt");Shield=Max(Shield,.8f);}
            if(charges==6){echo=.65f;heavyClock=Max(0,heavyClock-.8f);}
        }
        private void Auto(){
            if(actionClock>0||DashLeft>0)return;var target=Target(500);if(target==null)return;float dist=(target.Pos-Pos).Len;
            if(counter>0&&dist<Range+48)Heavy(target);
            else if(skillClock<=0&&dist<142+9*Bravery&&(Bravery>=4||target.Boss||Hp<MaxHp*.35f))Oath();
            else if(wardClock<=0&&dist<142+17*Rank("rune"))Ward();
            else if(heavyClock<=0&&dist<Range+45)Heavy(target);
            else if(autoClock<=0){var near=Target(Range+20);if(near!=null)Basic(near);}
        }
        public void Hit(float amount){
            if(State!=RunState.Running)return;
            if(DashLeft>0){if(inv>0){Reflexes++;Bravery=Math.Min(6,Bravery+1);counter=1.4f;inv=0;}return;}
            if(inv>0)return;inv=.45f;
            if(Shield>0){amount*=.28f;if(wardCharge){wardCharge=false;Bravery=Math.Min(6,Bravery+1);Pulse(95,Damage*.42f,true,18,"salt");}}
            Hp-=amount*(1-Min(.75f,Defense));if(Hp<=0){Hp=0;State=RunState.Lost;}
        }
        private void Fire(Enemy e,Point aim,float factor){if(Shots.Count<128)Shots.Add(new Shot{Pos=e.Pos,Vel=aim*250,Life=3,Damage=e.Def.damage*factor});}
        private void Attack(Enemy e){
            string a=e.Def.attack; Point aim=e.Aim;float radius=e.AttackRadius;
            if(a=="orb"){Fire(e,aim,.8f);return;}
            if(e.Boss&&e.Pattern==0){for(int j=-2;j<=2;j++)Fire(e,aim.Rotate(j*.21f),.78f);return;}
            if(e.Boss&&e.Pattern==1){for(int j=0;j<2+(e.Phase==3?1:0);j++)if(Hazards.Count<64)Hazards.Add(new Hazard{Pos=e.Target,Radius=60+j*65,Left=.48f+j*.32f,Damage=e.Def.damage*.85f,Annulus=true});return;}
            if(a=="pounce"){Point old=e.Pos;e.Pos=e.Target;Point path=e.Pos-old;float t=path.Len2==0?0:Max(0,Min(1,(Pos-old).Dot(path)/path.Len2));if((Pos-(old+path*t)).Len<radius)Hit(e.Def.damage);return;}
            if((e.Target-Pos).Len<radius)Hit(e.Def.damage);
            if(e.Boss&&e.Phase>=2)for(int j=0;j<6+e.Phase*2;j++)Fire(e,new Point(1,0).Rotate(j*6.283185f/(6+e.Phase*2)),.68f);
        }
        private void EnemyStep(Enemy e){
            if(e.Dead)return;e.Mark=Down(e.Mark);e.Flash=Down(e.Flash);e.Recover=Down(e.Recover);e.Stagger=Down(e.Stagger);
            if(e.Stagger>0)return;
            if(e.Wind>0){e.Wind=Down(e.Wind);if(e.Wind<=0){Attack(e);e.Recover=e.Boss?.85f:1.3f;}return;}
            Point delta=Pos-e.Pos;float reach=e.Def.attack=="orb"?230:e.Def.attack=="pounce"?95:e.Boss?125:e.Def.radius+43;
            if(delta.Len<=reach&&e.Recover<=0){
                e.Aim=delta.Unit;e.Target=Pos;e.Pattern=e.Boss?(int)(Rand()*3):0;
                e.AttackRadius=e.Boss?100:e.Def.attack=="slam"?78:e.Def.attack=="pounce"?34:e.Def.radius+20;
                e.Wind=e.Def.attack=="pounce"?.48f:e.Boss?.8f:e.Def.attack=="slam"?.66f:.44f;return;
            }
            if(delta.Len>reach*.65f)e.Pos+=delta.Unit*(e.Def.speed*Dt);
        }
        public void AddXP(float value){
            XP+=value;if(State!=RunState.Running||XP<XPNeed)return;
            Choices.Clear();var list=new List<Upgrade>();foreach(var u in Data.upgrades)if(Rank(u.id)<u.max)list.Add(u);
            if(list.Count==0)return;
            XP-=XPNeed;Level++;XPNeed=(float)Math.Ceiling(18*Math.Pow(1.21,Level-1)+Level*2);
            for(int i=0;i<3&&list.Count>0;i++){int j=(int)(Rand()*list.Count);Choices.Add(list[j]);list.RemoveAt(j);}State=RunState.Upgrade;
        }
        public bool Choose(string id){
            if(State!=RunState.Upgrade||!Choices.Exists(x=>x.id==id))return false;
            Levels[id]=Rank(id)+1;
            switch(id){case "blade":Damage*=1.24f;break;case "tempo":Interval*=.87f;break;case "reach":Range+=18;break;case "vigor":MaxHp+=20;Hp=Min(MaxHp,Hp+30);break;case "swift":Speed*=1.1f;break;case "magnet":Magnet+=47;break;case "crit":Crit+=.07f;break;case "regen":Regen+=.7f;break;case "potion":Potions++;Hp=Min(MaxHp,Hp+15);break;}
            Choices.Clear();State=RunState.Running;return true;
        }
        public void Step(Point move,bool dash){
            if(State!=RunState.Running)return;Tick++;Time=Tick*Dt;
            DashClock=Down(DashClock);DashLeft=Down(DashLeft);inv=Down(inv);Shield=Down(Shield);counter=Down(counter);Animation=Down(Animation);comboLeft=Down(comboLeft);actionClock=Down(actionClock);autoClock=Down(autoClock);heavyClock=Down(heavyClock);wardClock=Down(wardClock);skillClock=Down(skillClock);
            if(Shield<=0)wardCharge=false;
            if(echo>0){echo=Down(echo);if(echo<=0)Pulse(180,Damage*.6f*(1+Amp),false,27,"oath");}
            Moving=move.Len2>.01f;if(Moving&&DashLeft<=0)Direction=move.Unit;
            if(dash&&DashClock<=0){DashLeft=.35f;DashClock=2.8f;inv=.2f;}
            Pos+=(DashLeft>0?Direction:move.Len2>1?move.Unit:move)*(Speed*Dt*(DashLeft>0?3.3f:1));
            Pos=new Point(Max(-1550,Min(1550,Pos.X)),Max(-1000,Min(1000,Pos.Y)));
            if(Hp<=MaxHp*.36f&&Potions>0){Potions--;Hp=Min(MaxHp,Hp+40);Fx("heal",Pos,58,.55f,Direction);}
            Hp=Min(MaxHp,Hp+Regen*Dt);
            Auto();
            spawnClock-=Dt;if(spawnClock<=0){spawnClock=Max(.15f,1.11f-Time*.004f);if(Enemies.Count<Cap-2)SpawnNear(PickWave());if(Time>110&&Enemies.Count<Cap-2)SpawnNear(PickWave());}
            if(!eliteSpawned&&Time>=55){eliteSpawned=true;SpawnNear(Data.eliteId);}
            if(!bossSpawned&&Time>=Data.duration){bossSpawned=true;SpawnNear(Data.bossId);}
            for(int i=0;i<Enemies.Count&&State==RunState.Running;i++)EnemyStep(Enemies[i]);
            // Local separation spread across ticks; bounded, avoids exact overlaps.
            for(int i=Tick%3;i<Enemies.Count;i+=3){var e=Enemies[i];if(e.Dead||e.Wind>0)continue;for(int j=i+1;j<Enemies.Count;j++){var b=Enemies[j];if(b.Dead||b.Wind>0)continue;Point d=e.Pos-b.Pos;float min=(e.Def.radius+b.Def.radius)*.75f;if(d.Len2<min*min){Point v=d.Len2<.001f?new Point(1,0):d.Unit;float s=(min-d.Len)*.25f;e.Pos+=v*s;b.Pos-=v*s;}}}
            for(int i=Shots.Count-1;i>=0;i--){var s=Shots[i];s.Pos+=s.Vel*Dt;s.Life-=Dt;if((s.Pos-Pos).Len2<19*19){Hit(s.Damage);s.Life=0;}if(s.Life<=0)Shots.RemoveAt(i);}
            for(int i=Hazards.Count-1;i>=0;i--){var h=Hazards[i];h.Left-=Dt;if(h.Left<=0){float d=(h.Pos-Pos).Len;if(h.Annulus?Math.Abs(d-h.Radius)<22:d<h.Radius)Hit(h.Damage);Hazards.RemoveAt(i);}}
            Enemies.RemoveAll(e=>e.Dead);
            for(int i=Effects.Count-1;i>=0;i--){Effects[i].Left-=Dt;if(Effects[i].Left<=0)Effects.RemoveAt(i);}
            if(State==RunState.Lost)return;if(winPending){State=RunState.Won;return;}
            for(int i=Pickups.Count-1;i>=0;i--){var p=Pickups[i];Point d=Pos-p.Pos;float len=d.Len;if(len<Magnet)p.Pos+=d.Unit*(Max(200,400-len)*Dt);if(len<22){Pickups.RemoveAt(i);AddXP(p.Value);if(State==RunState.Upgrade)break;}}
            if(State==RunState.Running&&XP>=XPNeed)AddXP(0);
        }
    }
}
