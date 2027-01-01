using System.Text.Json;
using Ermo.Production;

static class GuardiansTests {
    static void Require(bool state,string msg){if(!state)throw new Exception(msg);}
    static void Step(Run r){
        if(r.State==RunState.Upgrade)Require(r.Choose(r.Choices[0].id),"upgrade");
        r.Step(default,false);
    }
    static void Visit(Run r,Point p){r.Pos=p;Step(r);}
    static void Offer(Run r,int i){
        Visit(r,ValeGuardians.Sites[i]);
        if(i==4)Require(r.State==RunState.Secret&&r.ConfirmSecret(),"confirm eclipse");
        Require(r.Guardian?.Guardian==i&&r.Enemies.Count(e=>e.Boss&&!e.Dead)==1,"one guardian "+i);
    }
    static void Keys(Run run){
        foreach(var s in run.Sites.Where(s=>s.Kind=="chest"))Visit(run,s.Pos);
        Require(run.OpenedChests==2,"keys");
    }
    static IEnumerable<int[]> Permute(params int[] ids){
        if(ids.Length==0)yield return Array.Empty<int>();
        foreach(int i in ids)foreach(var suffix in Permute(ids.Where(j=>j!=i).ToArray()))
            yield return new[]{i}.Concat(suffix).ToArray();
    }
    static void Settle(Content data,Run r){
        var path=Path.Combine(Path.GetTempPath(),"vale-"+Guid.NewGuid().ToString("N"));
        Directory.CreateDirectory(path);
        try {
            var opts=new JsonSerializerOptions{IncludeFields=true};
            ProfileStore Load()=>new ProfileStore(Path.Combine(path,"vale.ermo-profile"),data,
                v=>JsonSerializer.Serialize(v,opts),j=>JsonSerializer.Deserialize<ProfileData>(j,opts));
            var p=Load();
            Require(p.Story(r.StoryChoiceId),"story");
            bool Save()=>p.Settle("fifteen",true,false,r.Kills,(int)r.Time,r.OpenedChests,r.SecretWins,
                r.EclipseDiscovered,r.StoryChoiceId,r.Loot,r.WeaponId,r.MasteryXP);
            Require(Save(),"settlement");int rev=p.State.revision;
            Require(Save()&&p.State.revision==rev,"duplicate settlement");
            var q=Load().State;
            Require(q.schema==8&&q.Valid(data)&&q.wins==1&&q.secretWins==1&&q.duskRecorded,"profile reload");
        } finally {Directory.Delete(path,true);}
    }
    public static void Verify(Content data,Action<bool,string> check){
        int cases=0;
        foreach(var perm in Permute(1,2,3,4)){
            var r=new Run(data,271+cases,storyChoice:"mercy"){Damage=3000,RunePower=3000,Regen=50};
            r.Tick=60*230;
            Visit(r,ValeGuardians.Sites[5]);
            Require(r.Guardian==null&&!r.CanChallenge(5),"early gate");
            Keys(r);
            int n=0;
            foreach(int i in perm.Append(5)){
                Require(r.CanChallenge(5)==(n==4),"wrong gate mask");
                Offer(r,i);var foe=r.Guardian;
                Require(!r.CanChallenge(i)&&foe.Def.name==ValeGuardians.Names[i],"identity");
                for(int k=0;k<180&&r.Guardian!=null;k++){
                    r.Pos=foe.Pos+new Point(48,0);Step(r);
                }
                Require(r.Beaten(i)&&r.GuardiansWon==++n&&foe.Dead,"kill "+i);
                if(n<5){Visit(r,ValeGuardians.Sites[i]);Require(r.Guardian==null&&r.State!=RunState.Won,"repeat");}
            }
            Require(r.State==RunState.Won&&r.SecretWins==1&&r.Loot.Found>=5&&r.Loot.Valid(data),"final reward");
            if(cases==0)Settle(data,r);
            cases++;
        }
        check(cases==24,"all 24 orders, late ritual, five unique kills, gate and v8 replay protection");
        var retry=new Run(data,271,storyChoice:"mercy");
        Keys(retry);
        for(int i=1;i<=4;i++){
            Offer(retry,i);int loot=retry.Loot.Found;Visit(retry,new Point(0,920));
            Require(!retry.Beaten(i)&&!retry.SecretActive&&retry.Guardian==null&&loot==retry.Loot.Found,"retreat");
        }
        Offer(retry,4);
        check(retry.Guardian.Guardian==4&&retry.GuardiansWon==0,"retreat and retry do not pay or strand the altar");
        var a=new Run(data,44,storyChoice:"mercy");
        Visit(a,ValeGuardians.Camp);float hp=a.Hp;
        a.Hit(20);Require(!a.HasEmber&&a.Hp==hp,"brasa");
        Step(a);Require(!a.HasEmber,"infinite fire");
        float reach=a.Range;
        Visit(a,ValeRules.Grotto);Step(a);Visit(a,ValeRules.Refuge);
        check(a.HasSap&&a.FoundRefuge&&a.Range==reach+26,"sap once, shelter and one-hit ember");
        for(int i=1;i<=5;i++){
            var e=new Enemy{Guardian=i,Pos=default,Aim=new Point(1,0),Target=new Point(120,0),AttackRadius=120};
            Require(ValeGuardians.Hits(e,e.Target),"attack target "+i);
            if(i==5)Require(!ValeGuardians.Hits(e,new Point(ValeGuardians.Gap(e),0)),"gate safety");
            else if(i==2)Require(!ValeGuardians.Hits(e,new Point(40,0)),"safe inside");
            else {
                Require(!ValeGuardians.Hits(e,new Point(220,0).Rotate(.47f)),"gap "+i);
                for(int j=0;j<ValeGuardians.Rays(i);j++)Require(ValeGuardians.Hits(e,ValeGuardians.End(e,j)*.75f),"ray");
            }
            var fight=new Run(data,271,storyChoice:"mercy"){Damage=0,RunePower=0,Potions=0};
            Keys(fight);Offer(fight,i==5?1:i);
            if(i==5){
                // Gate geometry near the east edge, including a lateral dodge.
                e.Pos=ValeGuardians.Homes[5];e.Target=e.Pos+new Point(93,0);
                Require(ValeGuardians.Hits(e,e.Target)&&!ValeGuardians.Hits(e,new Point(ValeGuardians.Gap(e),e.Pos.Y)),"gate at boundary");
            }
            var unit=fight.Guardian;
            unit.Recover=0;fight.Pos=unit.Pos+new Point(90,0);Step(fight);
            Require(unit.Wind>0,"warning");
            unit.Wind=.001f;float life=fight.Hp;fight.Step(new Point(0,1),true);
            Require(fight.Hp==life&&fight.Reflexes>0,"dodge");
        }
        check(true,"five distinct warning geometries, evasions and a reachable gate opening");
        var points=ValeGuardians.Homes.Skip(1).Concat(ValeGuardians.Sites.Skip(1)).Concat(ValeRules.Spots)
            .Concat(new[]{ValeGuardians.Camp,ValeRules.Grotto,ValeRules.Refuge,new Point(-125,0),new Point(-840,-1110),new Point(-590,-142)}).ToArray();
        var m=a.Map;var seen=new HashSet<(int,int)>{(0,0)};var queue=new Queue<(int,int)>(seen);
        var dirs=new[]{(-1,0),(1,0),(0,1),(0,-1)};
        while(queue.TryDequeue(out var k)){
            Point p=new Point(k.Item1*40,k.Item2*40);
            foreach(var d in dirs){
                var n=(k.Item1+d.Item1,k.Item2+d.Item2);if(seen.Contains(n))continue;
                Point q=new Point(n.Item1*40,n.Item2*40);
                if(m.Free(q,18)&&m.Clear(p,q,18)){seen.Add(n);queue.Enqueue(n);}
            }
        }
        foreach(Point q in points)Require(m.Free(q,18)&&seen.Any(k=>{Point p=new Point(k.Item1*40,k.Item2*40);return (q-p).Len<58&&m.Clear(p,q,18);}),"blocked landmark "+q.X+","+q.Y);
        check(true,"spawn connected to all "+points.Length+" approaches, homes and loot anchors");
        var anchors=new HashSet<int>();
        for(int seed=1;seed<=10000;seed++){
            var items=ValeRules.Roll(seed);
            foreach(var item in items){
                int j=Array.FindIndex(ValeRules.Spots,p=>Math.Abs(p.X-item.Pos.X)<=16&&Math.Abs(p.Y-item.Pos.Y)<=16);
                Require(j>=0&&m.Free(item.Pos,36),"anchor "+seed);anchors.Add(j);
            }
        }
        check(anchors.Count==24,"10000 seeds, 60000 accessible finds and all 24 anchors");
    }
}
