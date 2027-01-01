using System;

namespace Ermo.Production {
    // Isolated crowd fixture. The normal spawn director and campaign retain Run.Cap.
    public sealed partial class Run {
        public const int ReviewCap=500, ReviewWarmup=24, ReviewSamples=60;
        public static Run ReviewHorde(Content region,int count,string weapon="blade"){
            if(count!=Cap&&count!=ReviewCap)throw new ArgumentOutOfRangeException(nameof(count));
            var kit=new ProfileData();
            if(weapon!="blade")Arsenal.CreditGear(region,kit,new GearEntry{template=weapon,rarity="common"});
            kit.weapon=weapon;
            var test=new Run(region,131313,enableExploration:false,equipped:kit){Defense=.75f,Regen=100};
            if(test.WeaponId!=weapon)throw new InvalidOperationException("Unknown weapon");
            test.Hp=test.MaxHp=10000;
            // Reproducible distribution in camera space. Enemies use their usual AI, but
            // extra health keeps the same number of actors in both passes of the test.
            for(int i=0;i<count;i++){
                double a=i*2.399963229728653, r=Math.Sqrt((i+.5)/count);
                var delta=new Point((float)(Math.Cos(a)*(64+524*r)),(float)(Math.Sin(a)*(64+226*r)));
                var id=region.waves[i%region.waves.Length].id;
                var enemy=test.SpawnLimited(id,test.Pos+delta,"",count);
                enemy.MaxHp=enemy.Hp=100000;
            }
            return test;
        }
        public void StepReview(){
            // Same inputs and simulation ticks for both detail levels, even at low FPS.
            Step(Tick<30?new Point(0,-1):Tick<55?new Point(-1,0):new Point(1,0),Tick==32);
        }
    }
}
