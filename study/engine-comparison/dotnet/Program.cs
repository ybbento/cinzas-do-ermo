using System.Diagnostics;
using System.Text.Json;
using ErmoBench;

if(args.Length!=2){Console.Error.WriteLine("Usage: dotnet run -- spec.json out.jsonl");return 2;}
var s=JsonSerializer.Deserialize<Spec>(File.ReadAllText(args[0]),new JsonSerializerOptions{PropertyNameCaseInsensitive=true})!;
using var output=new StreamWriter(args[1]);
void Write(object x){string row=JsonSerializer.Serialize(x);output.WriteLine(row);Console.WriteLine("BENCH "+row);}
Write(new {type="metadata",engine="C# .NET (not Unity)",mode="core",spec=s.spec,version=Environment.Version.ToString(),platform=Environment.OSVersion.ToString(),timer="Stopwatch.GetTimestamp"});
double Ms(long delta)=>delta*1000.0/Stopwatch.Frequency;
object Stats(List<double> a){
    a.Sort();return new {mean_ms=a.Average(),p50_ms=a[(int)Math.Ceiling(a.Count*.50)-1],p95_ms=a[(int)Math.Ceiling(a.Count*.95)-1],p99_ms=a[(int)Math.Ceiling(a.Count*.99)-1],max_ms=a[^1]};
}
// Prime the JIT before timing cases (outside the measured window).
var prime=new LabCore(160,13);for(int i=0;i<1200;i++)prime.StepScripted();
int cases=0,fail=0;
foreach(int count in s.counts)foreach(int seed in s.seeds){
    int expected=-1;
    for(int rep=0;rep<s.repeats;rep++){
        var sim=new LabCore(count,seed);for(int i=0;i<s.warmup;i++)sim.StepScripted();
        var samples=new List<double>(s.samples);
        for(int i=0;i<s.samples;i++){
            long start=Stopwatch.GetTimestamp();sim.StepScripted();samples.Add(Ms(Stopwatch.GetTimestamp()-start));
        }
        int hash=sim.Checksum();bool valid=sim.Valid();
        if(!valid||(rep>0&&hash!=expected)||sim.Casts<30)fail++;
        expected=hash;cases++;
        Write(new{type="result",engine="C# .NET (not Unity)",mode="core",count,seed,fx="none",repeat=rep,warmup=s.warmup,samples=s.samples,
            steps=sim.Tick,checksum=hash,valid,kills=sim.Kills,deaths=sim.Deaths,hits=sim.HitEvents,winds=sim.WindEvents,casts=sim.Casts,
            simulation=Stats(samples),managed_allocated_bytes=GC.GetTotalMemory(false)});
    }
}
Console.WriteLine($"CORE RESULT {(fail==0?"PASS":"FAIL")} cases={cases} invalid={fail}");
return fail==0?0:1;
record Spec(string spec,int warmup,int samples,int repeats,int[] counts,int[] seeds);
