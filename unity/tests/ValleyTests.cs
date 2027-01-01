using Ermo.Production;
static class ValleyTests {
    public static void Verify(Content data,Action<bool,string> check){
        var draws=new HashSet<string>();int gearCount=0;var kinds=new HashSet<string>();
        var clear=ForestMap.Clearings.Append(ValeRules.Grotto).Append(ValeRules.Refuge).Append(ValeRules.Stone).Append(new Point(-125,0)).Concat(data.clues.Select(c=>new Point(c.x,ForestMap.TrailY(c.x)))).ToArray();
        for(int k=1;k<=1000;k++){
            var run=new Run(data,k,storyChoice:"mercy",enableCampaign:true);
            var items=run.ValleyFinds;
            if(items.Length!=6||items[0].Pos.Y>=0||items[1].Pos.Y<=0||run.Sites.Count+2>EcosRules.SiteCap)throw new Exception("Invalid roll "+k);
            var repeat=ValeRules.Roll(k);
            if(k==3||k==777||k==908)Console.WriteLine("VALE "+k+" "+String.Join(";",items.Select(a=>$"{a.Pos.X},{a.Pos.Y},{a.Material},{a.Amount},{a.Gear},{a.Rarity},{a.Affix}")));
            for(int i=0;i<items.Length;i++){
                var a=items[i];var b=repeat[i];var p=a.Pos;
                if((p-b.Pos).Len>0||a.Material!=b.Material||a.Amount!=b.Amount||a.Gear!=b.Gear||a.Affix!=b.Affix||a.Rarity!=b.Rarity)throw new Exception("Desynced "+k);
                if(!run.Map.Free(p,36)||clear.Any(q=>(q-p).Len<120)||items.Take(i).Any(t=>(t.Pos-p).Len<140))throw new Exception($"Blocked find {k} {p.X} {p.Y}");
                if(!data.materials.Any(q=>q.id==a.Material)||a.Amount<1||a.Amount>2)throw new Exception("Bad material");
                if(a.Gear!=""){gearCount++;if(i>1||!data.gear.Any(q=>q.id==a.Gear)||a.Rarity!="rare"&&a.Rarity!="uncommon")throw new Exception("Bad gear");}
                kinds.Add(a.Material);
            }
            draws.Add(String.Join(";",items.Select(a=>$"{a.Pos.X},{a.Pos.Y}")));
            foreach(var p in clear)if(!run.Map.Free(p,22))throw new Exception($"Blocked landmark {p.X} {p.Y}");
            if(k<=50){
                foreach(var route in ValeRules.Paths)for(int i=1;i<route.Length;i++){
                    var diff=route[i]-route[i-1];for(float t=0;t<=1;t+=8f/diff.Len)
                        if(!run.Map.Free(route[i-1]+diff*t,18))throw new Exception($"Blocked path near {route[i].X} {route[i].Y}");
                }
                foreach(var site in run.Sites.Where(s=>s.Kind=="gather"||s.Kind=="chest"||s.Kind=="nook")){
                    run.Pos=site.Pos;
                    run.Step(new Point(0,0),false);
                    if(!site.Used)throw new Exception("Missed site "+site.Id);
                    var before=run.Loot.Materials.Values.Sum()+run.Loot.Found;
                    run.Step(new Point(0,0),false);
                    if(before!=run.Loot.Materials.Values.Sum()+run.Loot.Found)throw new Exception("Double collection");
                }
                if(run.OpenedChests!=2||run.Loot.Found!=items.Count(a=>a.Gear!="")||run.Loot.Materials.Values.Sum()<items.Sum(a=>a.Amount))throw new Exception("Valley pickup tally");
            }
        }
        check(draws.Count==1000&&kinds.Count==6&&gearCount>500&&gearCount<900,"Valley 1000 distinct rolls, 6000 free spawns, six materials, "+gearCount+" gear rolls, all 11 path branches and 50 interaction runs");
        check(new Run(data.ForRegion("frost"),31).ValleyFinds.Length==0&&new Run(data,31,enableExploration:false).ValleyFinds.Length==0,"Valley isolated from other maps and simulation mode");
    }
}
