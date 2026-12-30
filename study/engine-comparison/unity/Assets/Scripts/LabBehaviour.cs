using System;
using System.Collections;
using System.Collections.Generic;
using System.IO;
using System.Diagnostics;
using UnityEngine;
using Debug=UnityEngine.Debug;

namespace ErmoBench {
    [Serializable] public sealed class ScenarioSpec{
        public string spec; public int width,height,tick_hz,warmup,samples,repeats;
        public int[] seeds,counts;public string[] fx;
    }
    [Serializable] public sealed class FrameDef{
        public string sheet;public int x,y,w,h;public float cx,cy,cw;
    }
    [Serializable] public sealed class FrameMeta{public FrameDef[] frames;}
    [Serializable] public sealed class Metric{
        public double mean_ms,p50_ms,p95_ms,p99_ms,max_ms;
        public static Metric Of(List<double> source){
            if(source.Count==0)return new Metric();
            var array=source.ToArray();Array.Sort(array);double sum=0;foreach(double x in array)sum+=x;
            return new Metric{mean_ms=sum/array.Length,p50_ms=array[(int)Math.Ceiling(array.Length*.5)-1],p95_ms=array[(int)Math.Ceiling(array.Length*.95)-1],p99_ms=array[(int)Math.Ceiling(array.Length*.99)-1],max_ms=array[array.Length-1]};
        }
    }
    [Serializable] public sealed class ResultRow{
        public string type="result",mode="integrated",engine="Unity",fx;
        public int count,seed,repeat,warmup,samples,steps,checksum,kills,deaths,hits,winds,casts;
        public bool valid;public Metric simulation,frame;
        public long managed_allocated_bytes;
    }
    [Serializable] public sealed class MetaRow{
        public string type="metadata",mode="integrated",engine="Unity",version,platform,renderer,graphics,render_method,spec;
        public int width,height;public bool vsync,quick;
    }
    // Runtime harness intentionally independent of production Godot code.
    public sealed class LabBehaviour:MonoBehaviour{
        private const int W=1280,H=720,MaxActors=500,MaxParticles=220;
        private ScenarioSpec spec;
        private FrameDef[] frames;
        private Sprite[] sprites;
        private Sprite shadowSprite,ringSprite,sparkSprite;
        private readonly SpriteRenderer[] enemyBody=new SpriteRenderer[MaxActors],enemyShadow=new SpriteRenderer[MaxActors],warnings=new SpriteRenderer[MaxActors],particles=new SpriteRenderer[MaxParticles];
        private SpriteRenderer heroBody,heroShadow;
        private Camera cam;
        private LabCore sim;
        private string[] args;
        private bool bench,quick,reduced,finished,pending;
        private string output,captures;
        private StreamWriter outputFile;
        private readonly List<(int count,string fx,int seed)> scenarios=new List<(int,string,int)>();
        private readonly List<double> frameTimes=new List<double>(),stepTimes=new List<double>();
        private int caseIndex,frameIndex,warmup=120,measured=600;
        private int activeCount=-1,activeParticles=-1;
        private readonly int[] bodyFrames=new int[MaxActors];
        private int heroFrame=-1;
        private long previous;
        private double accum;
        private string label="";
        private double nextHud;
        private GUIStyle hudStyle;
        private Texture2D hudBg;
        private static double Ms(long ticks)=>ticks*1000.0/Stopwatch.Frequency;

        [RuntimeInitializeOnLoadMethod(RuntimeInitializeLoadType.AfterSceneLoad)]
        private static void Bootstrap(){
            if(FindFirstObjectByType<LabBehaviour>()==null)new GameObject("Ermo Engine Lab").AddComponent<LabBehaviour>();
        }
        private bool Has(string value)=>Array.IndexOf(args,value)>=0;
        private string Arg(string prefix,string fallback){foreach(var arg in args)if(arg.StartsWith(prefix,StringComparison.Ordinal))return arg.Substring(prefix.Length);return fallback;}
        private void Start(){
            try{
                args=Environment.GetCommandLineArgs();
                bench=Has("--bench");quick=Has("--quick");
                spec=JsonUtility.FromJson<ScenarioSpec>(Resources.Load<TextAsset>("BenchArt/scenarios").text);
                frames=JsonUtility.FromJson<FrameMeta>(Resources.Load<TextAsset>("BenchArt/frames").text).frames;
                Application.runInBackground=true;
                QualitySettings.vSyncCount=0;Application.targetFrameRate=bench?-1:60;
                if(bench && SystemInfo.graphicsDeviceType==UnityEngine.Rendering.GraphicsDeviceType.Null)throw new InvalidOperationException("Graphical benchmark requires a graphics device");
                if(!Application.isEditor)Screen.SetResolution(W,H,FullScreenMode.Windowed);
                InitVisuals();
                if(bench){
                    foreach(int count in spec.counts)foreach(string fx in spec.fx)foreach(int seed in spec.seeds){
                        scenarios.Add((count,fx,seed));if(quick)break;
                    }
                    warmup=quick?30:spec.warmup;measured=quick?120:spec.samples;
                    output=Arg("--out=",Path.Combine(Application.persistentDataPath,"unity-results.jsonl"));
                    captures=Arg("--captures=","");
                    if(!string.IsNullOrEmpty(captures))Directory.CreateDirectory(captures);
                    Directory.CreateDirectory(Path.GetDirectoryName(Path.GetFullPath(output)));
                    outputFile=new StreamWriter(output,false);outputFile.AutoFlush=true;
                    StartCoroutine(StartAfterResize());
                }else{
                    reduced=Has("--reduced");sim=new LabCore(Mathf.Clamp(int.Parse(Arg("--count=","160")),1,MaxActors),Math.Max(1,int.Parse(Arg("--seed=","1313"))));UpdateVisuals();
                }
            }catch(Exception e){Debug.LogException(e);Fail();}
        }
        private IEnumerator StartAfterResize(){
            yield return null; yield return null; yield return null;
            if(Screen.width!=W||Screen.height!=H){
                Debug.LogError($"Benchmark requires {W}x{H}; actual {Screen.width}x{Screen.height}");Fail();yield break;
            }
            Write(new MetaRow{version=Application.unityVersion,platform=Application.platform.ToString(),
                renderer=SystemInfo.graphicsDeviceName,graphics=SystemInfo.graphicsDeviceType.ToString(),
                render_method="Built-in 2D SpriteRenderer",spec=spec.spec,width=Screen.width,height=Screen.height,vsync=false,quick=quick});
            StartCase();
        }
        private SpriteRenderer NewSprite(string name,Sprite sprite,int order,Color tint){
            var go=new GameObject(name);go.transform.SetParent(transform,false);
            var r=go.AddComponent<SpriteRenderer>();r.sprite=sprite;r.sortingOrder=order;r.color=tint;return r;
        }
        private static Color ColorHex(string value){Color c;ColorUtility.TryParseHtmlString(value,out c);return c;}
        private static Sprite Primitive(string kind){
            int size=kind=="spark"?4:64;
            var tex=new Texture2D(size,size,TextureFormat.RGBA32,false,false){name=kind,filterMode=FilterMode.Point,wrapMode=TextureWrapMode.Clamp};
            var pixels=new Color32[size*size];
            for(int y=0;y<size;y++)for(int x=0;x<size;x++){
                int dx=2*x+1-size,dy=2*y+1-size,d=dx*dx+dy*dy,alpha=0;
                if(kind=="shadow")alpha=d<=1900?120:d<=3969?50:0;
                else if(kind=="ring")alpha=d>=3300&&d<=3969?210:d<=3969?32:0;
                else alpha=230;
                pixels[x+y*size]=new Color32(255,255,255,(byte)alpha);
            }
            tex.SetPixels32(pixels);tex.Apply(false,true);
            return Sprite.Create(tex,new Rect(0,0,size,size),new Vector2(.5f,.5f),1,0,SpriteMeshType.FullRect);
        }
        private void InitVisuals(){
            var cameraObj=new GameObject("BenchmarkCamera");
            cam=cameraObj.AddComponent<Camera>();cam.orthographic=true;cam.orthographicSize=H/2f;
            cam.transform.position=new Vector3(W/2f,-H/2f,-100);cam.backgroundColor=ColorHex("#293c2b");cam.clearFlags=CameraClearFlags.SolidColor;
            cam.allowHDR=false;cam.allowMSAA=false;
            var sheets=new Dictionary<string,Texture2D>();
            foreach(string sheet in new[]{"vigias","criaturas","edrik-kit","terreno"}){
                Texture2D t=Resources.Load<Texture2D>("BenchArt/"+sheet);
                if(t==null)throw new InvalidOperationException("Missing atlas "+sheet);
                t.filterMode=FilterMode.Point;t.wrapMode=TextureWrapMode.Clamp;sheets[sheet]=t;
            }
            sprites=new Sprite[frames.Length];
            for(int i=0;i<frames.Length;i++){
                FrameDef f=frames[i];Texture2D t=sheets[f.sheet];
                sprites[i]=Sprite.Create(t,new Rect(f.x,t.height-f.y-f.h,f.w,f.h),new Vector2(f.cx,1-f.cy),1,0,SpriteMeshType.FullRect);
            }
            shadowSprite=Primitive("shadow");ringSprite=Primitive("ring");sparkSprite=Primitive("spark");
            for(int y=0;y<H;y+=160)for(int x=0;x<W;x+=160){
                var r=NewSprite("Ground",sprites[61],-300,Color.white);
                Place(r,x+80,y+80,2,2);
            }
            for(int i=0;i<MaxActors;i++){
                bodyFrames[i]=-1;
                enemyBody[i]=NewSprite("Enemy",sprites[36],100,Color.white);
                enemyShadow[i]=NewSprite("Contact shadow",shadowSprite,-100,ColorHex("#0a1212"));
                warnings[i]=NewSprite("Telegraph",ringSprite,-200,ColorHex("#f29b79"));
            }
            for(int i=0;i<MaxParticles;i++)particles[i]=NewSprite("Spark",sparkSprite,22000,ColorHex("#d6bb83"));
            heroBody=NewSprite("Edrik",sprites[0],100,Color.white);
            heroShadow=NewSprite("Edrik contact",shadowSprite,-100,ColorHex("#0a1212"));
            hudBg=new Texture2D(1,1,TextureFormat.RGBA32,false);hudBg.SetPixel(0,0,new Color(.04f,.08f,.07f,.85f));hudBg.Apply();
        }
        private static void Place(SpriteRenderer r,float x,float y,float scaleX,float scaleY){
            r.transform.position=new Vector3(x,-y,0);r.transform.localScale=new Vector3(scaleX,scaleY,1);
        }
        private void Body(SpriteRenderer renderer,SpriteRenderer sh,int frame,float x,float y,int height,bool flip,int sort,ref int lastFrame){
            var f=frames[frame];if(lastFrame!=frame){renderer.sprite=sprites[frame];lastFrame=frame;}renderer.flipX=flip;renderer.sortingOrder=sort;
            Place(renderer,x,y,height/(float)f.h,height/(float)f.h);
            float width=Math.Max(12,f.cw*height*1.9f);
            Place(sh,x,y,width/64,8f/64);
        }
        private void UpdateVisuals(){
            float px=sim.Px/10f,py=sim.Py/10f;
            if(activeCount!=sim.N){
                for(int i=0;i<MaxActors;i++){
                    bool v=i<sim.N;enemyBody[i].enabled=v;enemyShadow[i].enabled=v;warnings[i].enabled=false;
                }
                activeCount=sim.N;
            }
            for(int i=0;i<sim.N;i++){
                bool wind=sim.Wind[i]>0;if(warnings[i].enabled!=wind)warnings[i].enabled=wind;
                // Same primary depth ordering by contact Y. Equal-Y actors use index tie break via Z.
                Body(enemyBody[i],enemyShadow[i],sim.EnemyFrame(i),sim.X[i]/10f,sim.Y[i]/10f,LabCore.Sizes[i%5],sim.Px<sim.X[i],1000+sim.Y[i],ref bodyFrames[i]);
                enemyBody[i].transform.position+=new Vector3(0,0,-.0001f*i);
                if(sim.Wind[i]>0)Place(warnings[i],sim.TargetX[i]/10f,sim.TargetY[i]/10f,140f/64,140f/64);
            }
            Body(heroBody,heroShadow,sim.HeroFrame(),px,py,96,sim.Flip,1000+sim.Py,ref heroFrame);
            heroBody.transform.position+=new Vector3(0,0,.0001f);
            int pc=(bench||sim.AttackAnim>0)?(reduced?52:220):0;
            if(pc!=activeParticles){for(int i=0;i<MaxParticles;i++)particles[i].enabled=i<pc;activeParticles=pc;}
            for(int i=0;i<pc;i++){
                int ox=(i*73+sim.Tick*17)%241-120,oy=(i*113+sim.Tick*13)%163-81;
                Place(particles[i],px+ox+1.5f,py+oy-22+1.5f,3f/4,3f/4);
            }
            if(Time.unscaledTimeAsDouble>=nextHud){
                label=$"Ermo Engine Lab · {sim.N} inimigos · FX {(reduced?"reduzido":"completo")} · Vida {sim.Hp} · Abates {sim.Kills} · Tick {sim.Tick}";
                nextHud=Time.unscaledTimeAsDouble+.05;
            }
        }
        private void OnGUI(){
            if(sim==null)return;
            if(hudStyle==null)hudStyle=new GUIStyle(GUI.skin.label){fontSize=18,normal={textColor=ColorHex("#f5e7c8")}};
            GUI.DrawTexture(new Rect(0,0,Screen.width,38),hudBg);
            GUI.Label(new Rect(12,6,Screen.width-24,30),label,hudStyle);
            if(!bench)GUI.Label(new Rect(12,Screen.height-30,Screen.width-24,28),"WASD/setas ou analogico | Espaco/A esquiva | F efeitos | 1/2/3 horda",hudStyle);
        }
        private void StartCase(){
            if(caseIndex>=scenarios.Count){finished=true;outputFile?.Dispose();Debug.Log("GRAPHICS RESULT PASS cases="+scenarios.Count);Application.Quit(0);return;}
            var c=scenarios[caseIndex];sim=new LabCore(c.count,c.seed);reduced=c.fx=="reduced";
            frameIndex=0;frameTimes.Clear();stepTimes.Clear();previous=0;pending=false;nextHud=0;UpdateVisuals();
        }
        private void Update(){
            if(sim==null||finished||pending)return;
            if(bench){
                long now=Stopwatch.GetTimestamp();
                if(frameIndex>warmup&&previous>0)frameTimes.Add(Ms(now-previous));
                previous=now;
                if(frameTimes.Count>=measured){
                    pending=true;StartCoroutine(CompleteCase());return;
                }
                long start=Stopwatch.GetTimestamp();sim.StepScripted();
                if(frameIndex>=warmup)stepTimes.Add(Ms(Stopwatch.GetTimestamp()-start));
                frameIndex++;
            }else{
                if(Input.GetKeyDown(KeyCode.Escape)){Application.Quit();return;}
                if(Input.GetKeyDown(KeyCode.F))reduced=!reduced;
                if(Input.GetKeyDown(KeyCode.Alpha1))sim=new LabCore(160);
                if(Input.GetKeyDown(KeyCode.Alpha2))sim=new LabCore(300);
                if(Input.GetKeyDown(KeyCode.Alpha3))sim=new LabCore(500);
                int mx=(Input.GetKey(KeyCode.D)||Input.GetKey(KeyCode.RightArrow)?1:0)-(Input.GetKey(KeyCode.A)||Input.GetKey(KeyCode.LeftArrow)?1:0);
                int my=(Input.GetKey(KeyCode.S)||Input.GetKey(KeyCode.DownArrow)?1:0)-(Input.GetKey(KeyCode.W)||Input.GetKey(KeyCode.UpArrow)?1:0);
                // The legacy keyboard/joypad axes are part of the generated input settings.
                if(Input.GetJoystickNames().Length>0){
                    float ax=Input.GetAxisRaw("Horizontal"),ay=-Input.GetAxisRaw("Vertical");
                    if(Mathf.Abs(ax)>.3f)mx=Math.Sign(ax);if(Mathf.Abs(ay)>.3f)my=Math.Sign(ay);
                }
                accum+=Math.Min(Time.unscaledDeltaTime,.10);
                while(accum>=1.0/60){sim.Step(mx,my,Input.GetKey(KeyCode.Space)||Input.GetKey(KeyCode.JoystickButton0));accum-=1.0/60;}
            }
            UpdateVisuals();
        }
        private IEnumerator CompleteCase(){
            var c=scenarios[caseIndex];
            var row=new ResultRow{count=c.count,seed=c.seed,fx=c.fx,repeat=0,warmup=warmup,samples=stepTimes.Count,steps=sim.Tick,
                checksum=sim.Checksum(),valid=sim.Valid(),kills=sim.Kills,deaths=sim.Deaths,hits=sim.HitEvents,winds=sim.WindEvents,casts=sim.Casts,
                simulation=Metric.Of(stepTimes),frame=Metric.Of(frameTimes),managed_allocated_bytes=GC.GetTotalMemory(false)};
            Write(row);
            if(!row.valid||row.samples!=measured){Debug.LogError("GRAPHICS RESULT FAIL");Fail();yield break;}
            if(!string.IsNullOrEmpty(captures)){
                yield return new WaitForEndOfFrame();
                Texture2D shot=ScreenCapture.CaptureScreenshotAsTexture();
                File.WriteAllBytes(Path.Combine(captures,$"unity-{c.count}-{c.fx}-{c.seed}.png"),shot.EncodeToPNG());
                Destroy(shot);
            }
            caseIndex++;StartCase();
        }
        private void Write(object value){
            string line=JsonUtility.ToJson(value);Debug.Log("BENCH "+line);outputFile.WriteLine(line);
        }
        private void Fail(){finished=true;outputFile?.Dispose();Application.Quit(2);}
        private void OnDestroy(){outputFile?.Dispose();}
    }
}
