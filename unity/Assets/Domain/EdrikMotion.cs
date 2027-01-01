using System;

namespace Ermo.Production {
    /// <summary>Animation reads simulation clocks. It cannot advance combat or consume gameplay RNG.</summary>
    public static class EdrikMotion {
        public const int Cell=144, Columns=20, Rows=9, Stride=60, Count=Stride*3;
        public const int FootX=72, FootY=111, LegacySlots=45;
        public const float DashTime=.35f, ImpactTime=.14f;
        public const float StepLength=4.5f; // keep the old 36-unit gait
        private static readonly int[] Starts={20,26,32,38,44,52};
        public static int X(int frame)=>frame%Columns*Cell;
        public static int Y(int frame)=>(Rows-1-frame/Columns)*Cell;
        public static bool Flip(Point dir)=>dir.X<0 && VisualArt.Face(dir)==2;
        public static Point Facing(Run run)=>run.Animation>0 && run.DashLeft<=0 ? run.AttackDirection : run.Direction;
        public static int Idle(int tick){
            int ms=Math.Max(0,tick%60)*1000/60;
            return ms<180?0:ms<320?1:ms<500?2:ms<660?3:ms<820?4:5;
        }
        public static int Dash(Point dir,float left){
            int ms=(int)Math.Round(1000*(DashTime-left));
            return VisualArt.Face(dir)*Stride+14+(ms<50?0:ms<100?1:ms<160?2:ms<230?3:ms<290?4:5);
        }
        // Recovery time is the actual remainder after the impact window. It scales with
        // weapon tempo, and accounts for the earlier impact of a successful riposte.
        public static int Action(int action,bool anticipating,float windProgress,float impactLeft,float recoveryProgress){
            if((uint)action>=Starts.Length)throw new ArgumentOutOfRangeException(nameof(action));
            int start=Starts[action];
            if(anticipating)return start+(windProgress<(action==3?70f/130:.5f)?0:1);
            if(impactLeft>0)return start+(ImpactTime-impactLeft<(action==4?.07f:.06f)?2:3);
            if(action==4)return start+(recoveryProgress<6f/22?4:recoveryProgress<12f/22?5:recoveryProgress<17f/22?6:7);
            if(action==5)return start+4+Math.Min(3,(int)(Math.Max(0,recoveryProgress)*4));
            return start+(recoveryProgress<(action==3?10f/21:.5f)?4:5);
        }
        public static int Frame(Run run){
            Point dir=Facing(run);
            if(run.DashLeft>0)return Dash(dir,run.DashLeft);
            int bank=VisualArt.Face(dir)*Stride;
            if(run.Animation>0 && run.ActionPose>=0)
                return bank+Action(run.ActionPose,run.Anticipating,run.WindProgress,run.ImpactVisualLeft,run.RecoveryProgress);
            return bank+(run.Moving?6+(int)(Math.Max(0,run.StepDistance)/StepLength)%8:Idle(run.Tick));
        }
    }
}
