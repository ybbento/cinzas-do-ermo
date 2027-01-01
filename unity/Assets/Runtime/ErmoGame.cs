using System;
using System.Collections.Generic;
using System.IO;
using UnityEngine;

namespace Ermo.Production {
    public sealed partial class ErmoGame : MonoBehaviour {
        private enum ScreenPage { Home, Talents, Bestiary, Codex, Arsenal, Workshop, Chronicle, Contracts, Run, Pause, Result }
        private ScreenPage page; private Content data; private Run run; private Camera cam; private ProfileStore profile; private string receipt; private bool abandoned;
        private Sprite[] sprites; private Sprite[] heroFrames; private Texture2D heroTexture; private string heroWeapon; private Sprite wardArc,oathRing; private Sprite shadow,ring,dot,disc,beam,slash,thrust,lunge,spark,diamond,glow,triangle,cross; private readonly Dictionary<int,Sprite> annuli=new Dictionary<int,Sprite>(); private SpriteRenderer heroBody,heroShadow,heroRing;
        private SpriteRenderer[] bodies,shadows,warnings,ground,pickups,shots,hazards,effects,props,propShadows,marks,ghosts,siteBodies,siteShadows,siteRings,secretRays,bossRings,lights,mist,variantMarks,fragments,objectiveRing;
        private readonly Dictionary<string,int> propFrames=new Dictionary<string,int>(),propVariants=new Dictionary<string,int>(); private bool detailed=true; private Point cameraPoint;
        private Texture2D arrival,portrait,freixo,white,gearArt,weaponIcons,valeMap,winterMap,cryptMap,cryptIcons,ruinsMap,ruinsIcons,ashMap,ashIcons;private AudioSource bellAudio;private AudioClip bellClip;private bool audioOn=true;private int heardBell;private float nextBellSound;private string selectedRegion="forest";private int smokeRegion;
        private int workshopTab,workshopItem,chronicleTab;private string pendingFaction=""; private int arsenalSlot; private string selectedGear="blade"; private Run nowBuild,nextBuild;
        private static readonly string[] Slots={"weapon","armor","charm"};
        private GUIStyle heading,body,muted,small; private readonly Color gold=C("#d9bc82"),cream=C("#e8e0cf"),ink=C("#0e1816"),green=C("#5d8c63");
        private readonly Color panel=C("#172620"),border=C("#485f50"); private int focus,bestiaryPage,runNumber;
        
        private bool smoke; private int smokeFrames; private float accumulator,nextNav; private bool dashQueued,settled; private string error;
        private float scale=1,offsetX,offsetY; private int click=-1;
        private static Color C(string html){ColorUtility.TryParseHtmlString(html,out var c);return c;}
        [RuntimeInitializeOnLoadMethod(RuntimeInitializeLoadType.AfterSceneLoad)]
        private static void Boot(){if(FindFirstObjectByType<ErmoGame>()==null)new GameObject("Cinzas do Ermo").AddComponent<ErmoGame>();}
        private void Start(){
            var args=System.Environment.GetCommandLineArgs();
            reviewing=!Application.isEditor&&Array.IndexOf(args,"-ermoRevisao")>=0;
            smoke=reviewing||(!Application.isEditor&&Array.IndexOf(args,"-ermoSmoke")>=0);
            int capacity=reviewing?Run.ReviewCap:Run.Cap;
            try{
                data=JsonUtility.FromJson<Content>(Resources.Load<TextAsset>("ErmoContent/slice").text);
                if(data==null||data.version!="2.1-unity.15"||data.gear.Length!=21||data.frames.Length!=VisualArt.FrameCount||data.enemies.Length!=21||!EcosRules.Valid(data)||!CampaignRules.ContentValid(data)||!WinterRules.ContentValid(data)||!CryptRules.ContentValid(data)||!RuinsRules.ContentValid(data)||!AshRules.ContentValid(data))throw new InvalidOperationException("Conteúdo de produção inválido.");
                string legacyFile=smoke?null:Path.Combine(Application.persistentDataPath,"UnityPreview21","profile-v1.ermo-profile");
                if(!smoke){string v2=Path.Combine(Application.persistentDataPath,"UnityPreview21","profile-v2.ermo-profile");if(File.Exists(v2)||File.Exists(v2+".bak"))legacyFile=v2;string v3=Path.Combine(Application.persistentDataPath,"UnityPreview21","profile-v3.ermo-profile");if(File.Exists(v3)||File.Exists(v3+".bak"))legacyFile=v3;string v4=Path.Combine(Application.persistentDataPath,"UnityPreview21","profile-v4.ermo-profile");if(File.Exists(v4)||File.Exists(v4+".bak"))legacyFile=v4;string v5=Path.Combine(Application.persistentDataPath,"UnityPreview21","profile-v5.ermo-profile");if(File.Exists(v5)||File.Exists(v5+".bak"))legacyFile=v5;string v6=Path.Combine(Application.persistentDataPath,"UnityPreview21","profile-v6.ermo-profile");if(File.Exists(v6)||File.Exists(v6+".bak"))legacyFile=v6;string v7=Path.Combine(Application.persistentDataPath,"UnityPreview21","profile-v7.ermo-profile");if(File.Exists(v7)||File.Exists(v7+".bak"))legacyFile=v7;}
                string profileFile=smoke?Path.Combine(Application.temporaryCachePath,"ErmoSmoke-"+Guid.NewGuid().ToString("N")+".ermo-profile"):Path.Combine(Application.persistentDataPath,"UnityPreview21","profile-v8.ermo-profile");
                profile=new ProfileStore(profileFile,data,p=>JsonUtility.ToJson(p),json=>JsonUtility.FromJson<ProfileData>(json),legacyFile);
                audioOn=PlayerPrefs.GetInt("Ermo.Unity21.BellSfx",1)==1;bellClip=Resources.Load<AudioClip>("ErmoContent/bell-warning");if(bellClip==null)throw new InvalidOperationException("Áudio de ressonância ausente.");bellAudio=gameObject.AddComponent<AudioSource>();bellAudio.playOnAwake=false;bellAudio.spatialBlend=0;bellAudio.volume=.28f;
                detailed=smoke||PlayerPrefs.GetInt("Ermo.Unity21.ArtDetail",1)==1;
                Application.targetFrameRate=60;QualitySettings.vSyncCount=0;
                var existing=Camera.main;if(existing!=null)existing.gameObject.SetActive(false);
                cam=new GameObject("Ermo Camera").AddComponent<Camera>();cam.orthographic=true;cam.orthographicSize=360;cam.backgroundColor=C("#293c2b");cam.allowHDR=false;cam.allowMSAA=false;
                cam.gameObject.AddComponent<AudioListener>();cam.transform.position=new Vector3(0,0,-100);cam.clearFlags=CameraClearFlags.SolidColor;
                var textures=new Dictionary<string,Texture2D>();foreach(var name in new[]{"creatures-v3","props-v3","vale-ground","ecos-props","narrative-props","winter-creatures","winter-props","frost-ground","crypt-creatures","crypt-props","crypt-ground","ruins-creatures","ruins-props","ruins-ground","ash-creatures","ash-props","ash-ground"}){
                    var t=Resources.Load<Texture2D>("ErmoContent/"+name);if(t==null)throw new InvalidOperationException("Atlas ausente: "+name);
                    t.filterMode=FilterMode.Point;t.wrapMode=TextureWrapMode.Clamp;textures[name]=t;
                }
                valeMap=textures["vale-ground"];winterMap=textures["frost-ground"];cryptMap=textures["crypt-ground"];ruinsMap=textures["ruins-ground"];ashMap=textures["ash-ground"];
                sprites=new Sprite[data.frames.Length];for(int i=EdrikMotion.LegacySlots;i<sprites.Length;i++){var f=data.frames[i];var t=textures[f.sheet];sprites[i]=Sprite.Create(t,new Rect(f.x,t.height-f.y-f.h,f.w,f.h),new Vector2(f.cx,1-f.cy),1,0,SpriteMeshType.FullRect);}
                portrait=Resources.Load<Texture2D>("ErmoContent/edrik-portrait");
                if(portrait==null||portrait.width!=1024||portrait.height!=1536)throw new InvalidOperationException("Retrato de Edrik ausente ou redimensionado.");
                freixo=Resources.Load<Texture2D>("ErmoContent/freixo");white=Texture2D.whiteTexture;gearArt=Resources.Load<Texture2D>("ErmoContent/gear-catalog");weaponIcons=Resources.Load<Texture2D>("ErmoContent/weapon-icons");cryptIcons=Resources.Load<Texture2D>("ErmoContent/crypt-icons");ruinsIcons=Resources.Load<Texture2D>("ErmoContent/ruins-icons");ashIcons=Resources.Load<Texture2D>("ErmoContent/ash-icons");if(gearArt==null||weaponIcons==null||cryptIcons==null||ruinsIcons==null||ashIcons==null)throw new InvalidOperationException("Arsenal sem atlas.");
                foreach(var p in data.props){propFrames[p.id]=p.frame;if(p.variantFrame>=0)propVariants[p.id]=p.variantFrame;}
                shadow=Primitive(0);ring=Primitive(1);dot=Primitive(2);disc=Primitive(3);beam=Primitive(4);slash=Primitive(5);thrust=Primitive(6);lunge=Primitive(7);spark=Primitive(8);diamond=Primitive(9);glow=Primitive(10);triangle=Primitive(11);cross=Primitive(12);wardArc=Primitive(13);oathRing=Primitive(14);
                foreach(int radius in new[]{60,82,125,190})annuli[radius]=AnnulusSprite(radius);
                ground=Pool(1,sprites[data.terrainFrame],-300,"Mapa contínuo");lights=Pool(EcosRules.SiteCap+2,glow,-270,"Luz ambiental");mist=Pool(6,glow,-265,"Bruma baixa");props=Pool(ValeLayout.Objects.GetLength(0),sprites[data.props[0].frame],1000,"Cenário");propShadows=Pool(ForestMap.MaxProps,shadow,-110,"Sombra do cenário");marks=Pool(capacity,diamond,19000,"Marca");ghosts=Pool(6,null,9000,"Rastro");bodies=Pool(capacity,sprites[45],100,"Criatura");shadows=Pool(capacity,shadow,-100,"Sombra");warnings=Pool(capacity,ring,17500,"Aviso");
                pickups=Pool(400,dot,-80,"Éter");shots=Pool(128,dot,20000,"Orbe");hazards=Pool(64,ring,17400,"Zona");effects=Pool(32,ring,16500,"Habilidade");
                heroBody=NewSprite(null,100,"Edrik");heroShadow=NewSprite(shadow,-100,"Sombra de Edrik");heroRing=NewSprite(ring,-95,"Identificador");
                siteBodies=Pool(EcosRules.SiteCap,sprites[data.props[0].frame],1000,"Marco");siteShadows=Pool(EcosRules.SiteCap,shadow,-105,"Sombra do marco");siteRings=Pool(EcosRules.SiteCap,ring,-190,"Alcance do marco");secretRays=Pool(12,beam,17501,"Raios do chefe");bossRings=Pool(3,ring,17501,"Anéis do chefe");
                variantMarks=Pool(capacity,diamond,19001,"Variante");fragments=Pool(3,sprites[propFrames["fragment"]],16000,"Fragmento");objectiveRing=Pool(1,ring,-180,"Defesa da caravana");
                LoadVale();HideWorld();
                if(reviewing){StartCoroutine(ReviewAll());return;}
                if(smoke){
                    foreach(var path in data.weaponPaths){
                        LoadHero(path.id);
                        foreach(var sprite in heroFrames)if(sprite==null||sprite.pivot!=new Vector2(EdrikMotion.FootX,EdrikMotion.Cell-EdrikMotion.FootY))
                            throw new InvalidOperationException("Pivô incorreto na arma "+path.id);
                    }
                    StartRun();if(run==null)return;run.Defense=.75f;run.Regen=100;
                }
            }catch(Exception ex){error=ex.Message;Debug.LogException(ex);if(smoke)Application.Quit(2);}
        }
        private Sprite Primitive(int kind){
            int size=kind==2||kind==9||kind==11||kind==12?16:kind==8?32:64;var t=new Texture2D(size,size,TextureFormat.RGBA32,false,false){filterMode=FilterMode.Point,wrapMode=TextureWrapMode.Clamp};
            var a=new Color32[size*size];for(int y=0;y<size;y++)for(int x=0;x<size;x++){int dx=2*x+1-size,dy=2*y+1-size,d=dx*dx+dy*dy;
                float u=dx/(float)size,v=dy/(float)size,len=Mathf.Sqrt(u*u+v*v);
                int alpha=0;
                if(kind==0)alpha=d<=1600?170:d<=2850?105:d<=3969?38:0;
                else if(kind==1)alpha=d>=3300&&d<=3969?220:d<=3969?18:0;
                else if(kind==2)alpha=d<=size*size?255:0;
                else if(kind==3)alpha=len<=1?(len>.88f?200:((x+y)%7==0?75:35)):0;
                else if(kind==4)alpha=Mathf.Abs(v)<.8f?(Mathf.Abs(v)>.62f?200:((x+y)%10<2?100:34)):0;
                else if(kind>=5&&kind<=7){float cosine=kind==5?-.05f:kind==6?.60f:.38f;
                    if(len<=1&&u>=cosine*len){alpha=len>.90f?230:len>.68f?125:((x+y)%13<2?62:15);}}
                else if(kind==8)alpha=(Mathf.Abs(dx)<3||Mathf.Abs(dy)<3||Mathf.Abs(Mathf.Abs(dx)-Mathf.Abs(dy))<2)&&len<.95f?235:0;
                else if(kind==9)alpha=Mathf.Abs(u)+Mathf.Abs(v)<.86f?255:0;
                else if(kind==10)alpha=(int)(Mathf.Pow(Mathf.Clamp01(1-len),2)*255);
                else if(kind==11)alpha=v>=-.8f&&v<=.8f&&Mathf.Abs(u)<=(.8f-v)*.55f?255:0;
                else if(kind==15)alpha=(x==0||y==0||x==size-1||y==size-1)?235:((x+y)%9<2?117:76);
                else if(kind==12)alpha=(Mathf.Abs(u)<.27f&&Mathf.Abs(v)<.85f||Mathf.Abs(v)<.27f&&Mathf.Abs(u)<.85f)?255:0;
                // The thin circle marks the actual area. The stronger arc faces the target.
                else if(kind==13 && len<=1)alpha=len>.93f?(u>.28f?255:125):u>.4f&&len>.83f?168:0;
                else if(kind==14 && len<=1 && (v>0||Mathf.Abs(u)>.12f))
                    alpha=len>.93f?255:len>.80f&&len<.85f?132:Mathf.Abs(u)<.045f&&v>.66f?220:0;
                a[x+y*size]=new Color32(255,255,255,(byte)alpha);}
            t.SetPixels32(a);t.Apply(false,true);return Sprite.Create(t,new Rect(0,0,size,size),new Vector2(.5f,.5f),1,0,SpriteMeshType.FullRect);
        }
        private Sprite AnnulusSprite(int radius){
            const int size=96;var t=new Texture2D(size,size,TextureFormat.RGBA32,false,false){filterMode=FilterMode.Point,wrapMode=TextureWrapMode.Clamp};
            var a=new Color32[size*size];float inner=VisualArt.AnnulusInner(radius);
            for(int y=0;y<size;y++)for(int x=0;x<size;x++){float dx=(2*x+1-size)/(float)size,dy=(2*y+1-size)/(float)size,r=Mathf.Sqrt(dx*dx+dy*dy);
                byte alpha=(byte)(r>1||r<inner?0:r> .965f||r<inner+.035f?216:((x+y)%9==0?100:43));a[x+y*size]=new Color32(255,255,255,alpha);}
            t.SetPixels32(a);t.Apply(false,true);return Sprite.Create(t,new Rect(0,0,size,size),new Vector2(.5f,.5f),1,0,SpriteMeshType.FullRect);
        }
        private void HazardRing(SpriteRenderer renderer,Point center,float radius,Color tint){
            int key=Mathf.RoundToInt(radius);if(!annuli.TryGetValue(key,out Sprite s)){s=AnnulusSprite(key);annuli[key]=s;}
            renderer.sprite=s;float size=(radius+22)*2/96f;Place(renderer,center,size,size,tint);
        }
        private SpriteRenderer NewSprite(Sprite s,int order,string name){var go=new GameObject(name);go.transform.SetParent(transform,false);var r=go.AddComponent<SpriteRenderer>();r.sprite=s;r.sortingOrder=order;r.enabled=false;return r;}
        private SpriteRenderer[] Pool(int count,Sprite s,int order,string name){var rs=new SpriteRenderer[count];for(int i=0;i<count;i++)rs[i]=NewSprite(s,order,name);return rs;}
        private void HideWorld(){foreach(var pool in new[]{valeStandby,valeLights,ground,bodies,shadows,warnings,pickups,shots,hazards,effects,props,propShadows,marks,ghosts,siteBodies,siteShadows,siteRings,secretRays,bossRings,lights,mist,variantMarks,fragments,objectiveRing})foreach(var r in pool)r.enabled=false;heroBody.enabled=heroShadow.enabled=heroRing.enabled=false;}
        private void Place(SpriteRenderer r,Point p,float sx,float sy,Color color){r.enabled=true;r.transform.position=new Vector3(p.X,-p.Y,0);r.transform.localScale=new Vector3(sx,sy,1);r.transform.localRotation=Quaternion.identity;r.color=color;}
        // These textures are independent of the enemy/terrain index table. Retain only the
        // equipped sheet between runs. A failed load must not debit the player's supplies.
        private void LoadHero(string weapon){
            if(heroFrames!=null && weapon==heroWeapon)return;
            var t=Resources.Load<Texture2D>("ErmoContent/edrik-"+weapon+"-144");
            const int cell=EdrikMotion.Cell;
            if(t==null||t.width!=EdrikMotion.Columns*cell||t.height!=EdrikMotion.Rows*cell)
                throw new InvalidOperationException("Atlas de Edrik ausente ou redimensionado para "+weapon);
            t.filterMode=FilterMode.Point;t.wrapMode=TextureWrapMode.Clamp;
            var pivot=new Vector2((float)EdrikMotion.FootX/cell,1f-(float)EdrikMotion.FootY/cell);
            var incoming=new Sprite[EdrikMotion.Count];
            try{
                for(int i=0;i<incoming.Length;i++){
                    var rect=new Rect(EdrikMotion.X(i),EdrikMotion.Y(i),cell,cell);
                    incoming[i]=Sprite.Create(t,rect,pivot,1,0,SpriteMeshType.FullRect);
                    if(incoming[i]==null)throw new InvalidOperationException("Quadro inválido de Edrik "+i);
                }
            }catch{foreach(var frame in incoming)if(frame!=null)Destroy(frame);Resources.UnloadAsset(t);throw;}
            ReleaseHero();
            heroTexture=t;heroFrames=incoming;heroWeapon=weapon;
        }
        private void ReleaseHero(){
            if(heroFrames==null)return;
            if(heroBody!=null)heroBody.sprite=null;
            if(ghosts!=null)foreach(var g in ghosts)if(g!=null)g.sprite=null;
            foreach(var old in heroFrames)if(old!=null)Destroy(old);
            if(heroTexture!=null)Resources.UnloadAsset(heroTexture);
            heroFrames=null;heroTexture=null;heroWeapon=null;
        }
        private void OnDestroy(){ReleaseHero();}
        private void Actor(SpriteRenderer bodyRenderer,SpriteRenderer sh,int f,Point p,float height,bool flip,Color tint,float shadowWidth=0,Sprite variant=null){
            var chosen=variant??sprites[f];if(bodyRenderer.sprite!=chosen)bodyRenderer.sprite=chosen;bodyRenderer.flipX=flip;
            // Pivot and shadow share the same floor contact, even after flip and animation.
            bodyRenderer.sortingOrder=10000+Mathf.RoundToInt(p.Y*4);
            float grade=VisualArt.Light(p,detailed);float warm=detailed&&run!=null&&run.IsForest?VisualArt.Warm(p,new Point(-320,-210),235)*.09f:0;
            tint=new Color(Mathf.Min(1,tint.r*grade+warm),tint.g*grade,tint.b*grade,tint.a);
            float scale=variant!=null?1f:height/data.frames[f].h;
            Place(bodyRenderer,p,scale,scale,tint);
            Place(sh,p,(shadowWidth>0?shadowWidth:Mathf.Max(16,height*.37f))/64f,Mathf.Max(7,height*.105f)/64f,C("#0a1212"));
        }
        private void Aim(SpriteRenderer r,Point direction){r.transform.localRotation=Quaternion.Euler(0,0,Mathf.Atan2(-direction.Y,direction.X)*Mathf.Rad2Deg);}
        private void Corridor(SpriteRenderer r,Point start,Point end,float radius,Color tint){
            r.sprite=beam;Point d=end-start;Place(r,start+d*.5f,Mathf.Max(1,d.Len+radius*2)/64f,radius/32f,tint);Aim(r,d);
        }
        private bool forestVisible;
        private void Environment(){
            ground[0].sprite=sprites[run.Data.terrainFrame];cam.backgroundColor=run.IsAsh?C("#3e2926"):run.IsCrypt?C("#191b23"):run.IsWinter?C("#354b58"):C("#293c2b");
            Place(ground[0],new Point(0,0),2,2,Color.white);
            for(int i=0;i<lights.Length;i++){
                lights[i].enabled=detailed;if(!detailed)continue;
                Point p=i==0?run.Pos:i==1?(run.IsWinter?new Point(-470,-330):new Point(-320,-210)):i-2<run.Sites.Count?run.Sites[i-2].Pos:run.Pos;
                if(i>=2&&(i-2>=run.Sites.Count||run.Sites[i-2].Used||!run.VisibleSite(run.Sites[i-2]))){lights[i].enabled=false;continue;}
                Color c=run.IsCrypt?new Color(.54f,.78f,.69f,.17f):run.IsWinter?new Color(.66f,.82f,.92f,i==1?.20f:.13f):i==0?new Color(.55f,.73f,.68f,.20f):i==1?new Color(.98f,.72f,.35f,.38f):new Color(.79f,.72f,.42f,.25f);
                float size=i==0?6:i==1?7:4.5f;Place(lights[i],p,size,size*.75f,c);
            }
            for(int i=0;i<mist.Length;i++){
                mist[i].enabled=detailed;if(!detailed)continue;
                Place(mist[i],VisualArt.Fog(i,run.Tick,cameraPoint),12,2.6f,run.IsCrypt?new Color(.64f,.58f,.74f,.085f):run.IsWinter?new Color(.72f,.84f,.90f,.11f):new Color(.58f,.70f,.65f,.115f));
            }
            if(run.IsForest){
                if(!forestVisible){
                    foreach(var r in propShadows)r.enabled=false;
                    foreach(var r in props)r.enabled=false;
                    forestVisible=true;
                }
                ValeProps();return;
            }
            if(forestVisible){
                foreach(var r in valeStandby)r.enabled=false;
                foreach(var r in valeLights)r.enabled=false;
                foreach(var r in props)r.enabled=false;
                forestVisible=false;valeVisible=0;
            }
            for(int i=0;i<propShadows.Length;i++){
                bool active=i<run.Map.Props.Count;props[i].enabled=propShadows[i].enabled=active;if(!active)continue;
                var prop=run.Map.Props[i];
                if(!VisualArt.Visible(prop.Pos,cameraPoint,360*cam.aspect,360,prop.Height+36)||!propFrames.TryGetValue(prop.Id,out int frame)){props[i].enabled=propShadows[i].enabled=false;continue;}
                if((prop.Variant&2)!=0&&propVariants.TryGetValue(prop.Id,out int alternate))frame=alternate;
                Actor(props[i],propShadows[i],frame,prop.Pos,prop.Height,(prop.Variant&1)==1,Color.white,VisualArt.ShadowWidth(prop.Radius));
                if(prop.Radius==0)propShadows[i].enabled=false;
                if(prop.Id=="pine"||prop.Id=="deadTree"||prop.Id=="ruin"||prop.Id=="frozenPine"||prop.Id=="snowRuin"||prop.Id=="iceSpire"){
                    Point delta=run.Pos-prop.Pos;if(Mathf.Abs(delta.X)<prop.Height*.46f&&delta.Y<0&&delta.Y> -prop.Height){Color c=props[i].color;c.a=.42f;props[i].color=c;}
                }
                if(prop.Id=="bones")props[i].sortingOrder=-90;
            }
        }
        private void Visuals(){
            if(run==null)return;
            float halfW=Mathf.Min(ForestMap.HalfWidth-40,360*cam.aspect);float x=Mathf.Clamp(run.Pos.X,-ForestMap.HalfWidth+halfW,ForestMap.HalfWidth-halfW),y=Mathf.Clamp(run.Pos.Y,-ForestMap.HalfHeight+360,ForestMap.HalfHeight-360);
            cameraPoint=new Point(x,y);cam.transform.position=new Vector3(x,-y,-100);Environment();foreach(var ray in secretRays)ray.enabled=false;foreach(var ringWarning in bossRings)ringWarning.enabled=false;
            for(int i=0;i<siteBodies.Length;i++){
                bool active=i<run.Sites.Count&&run.VisibleSite(run.Sites[i]);siteBodies[i].enabled=siteShadows[i].enabled=siteRings[i].enabled=active;if(!active)continue;
                var site=run.Sites[i];string id=site.Kind=="gather"?"fragment":site.Kind=="nook"?"surveyStake":site.Kind=="cryptseal"?(site.Used?"cryptSealOpen":"cryptSeal"):site.Kind=="clue"?(site.Id=="winterCache"?data.winterCache:site.Id=="archiveCache"?data.archiveCache:run.IsAsh?AshRules.Clue(data,site.Id):CampaignRules.Clue(data,site.Id)).prop:site.Kind=="story"?(site.Id=="bellstory"?"ruinBell":"shrine"):site.Kind=="chest"?(site.Used?"openChest":"chest"):site.Kind=="cursed"?(site.Used?"openChest":"cursedChest"):site.Kind=="event"?(site.EventId=="caravan"?"caravan":site.EventId=="invasion"?"banner":"fragment"):"altar";
                if(run.IsForest&&(site.Kind=="story"||site.Kind=="secret"||site.Kind=="nook")){
                    siteBodies[i].enabled=siteShadows[i].enabled=false;
                }else if(run.IsForest&&!site.Used&&(site.Kind=="chest"||site.Kind=="gather")){
                    var body=siteBodies[i];body.sprite=valeTiles[site.Kind=="chest"?19:site.FindIndex%2==1?12:14];
                    float size=(site.Kind=="chest"?47:30)/body.sprite.rect.height;
                    body.sortingOrder=10000+Mathf.RoundToInt(site.Pos.Y*4);body.flipX=false;
                    Place(body,site.Pos,size,size,Color.white);Place(siteShadows[i],site.Pos,.55f,.15f,C("#0a1212"));
                }else Actor(siteBodies[i],siteShadows[i],propFrames[id],site.Pos,site.Kind=="secret"?108:72,false,site.Used?new Color(.7f,.72f,.7f):Color.white);
                if(!site.Used)Place(siteRings[i],site.Pos,58f/32,58f/32,site.Kind=="secret"?C("#ba9fdf"):site.Kind=="cursed"?C("#d89bef"):site.Kind=="event"?C("#9cdbca"):site.Kind=="clue"?C("#a9d3e1"):C("#c7b780"));else siteRings[i].enabled=false;
            }
            var field=run.ActiveEncounter;objectiveRing[0].enabled=field!=null&&field.Def.id=="caravan";
            if(objectiveRing[0].enabled)Place(objectiveRing[0],field.Site.Pos,FieldEncounter.Circle/32,FieldEncounter.Circle/32,C("#9ee0b9"));
            for(int i=0;i<fragments.Length;i++){fragments[i].enabled=field!=null&&field.Def.id=="salvage"&&i<field.Fragments.Count;if(fragments[i].enabled)Place(fragments[i],field.Fragments[i],.55f,.55f,Color.white);}
            for(int i=0;i<bodies.Length;i++){
                bool active=i<run.Enemies.Count;bodies[i].enabled=shadows[i].enabled=active;warnings[i].enabled=marks[i].enabled=variantMarks[i].enabled=false;if(!active)continue;var e=run.Enemies[i];
                int f=VisualArt.EnemyFrame(e);
                float height=e.Def.radius*(e.Boss?2.65f:2.45f);Color tint=e.Flash>0?C("#ffd7b5"):e.Stagger>0?C("#eee0b5"):Color.white;
                if(e.Variant!=""){var v=Array.Find(data.variants,z=>z.id==e.Variant);if(v!=null){Color vc=C(v.color);tint=Color.Lerp(tint,vc,.23f);variantMarks[i].sprite=e.Variant=="volatile"?spark:e.Variant=="regen"?cross:e.Variant=="iron"?diamond:triangle;float sz=e.Variant=="volatile"?.34f:.65f;Place(variantMarks[i],e.Pos+new Point(0,-height*.95f),sz,sz,vc);}}
                bool flip=(e.Wind>0||e.StrikeLeft>0?e.Aim.X:run.Pos.X-e.Pos.X)<0;
                if(!run.IsForest||!ValeBody(i,e,tint,flip))
                    Actor(bodies[i],shadows[i],f,e.Pos,height,flip,tint,VisualArt.ShadowWidth(e.Def.radius));
                if(e.Mark>0){marks[i].sprite=diamond;Place(marks[i],e.Pos+new Point(0,-height*.82f),.6f,.6f,C("#d7a956"));}
                if(e.Wind>0){
                    float progress=1-e.Wind/Mathf.Max(.001f,e.WindTotal);var color=new Color(.97f,.48f,.29f,.35f+.55f*progress);
                    if(e.Guardian!=0)ValeWarning(e,color);
                    else if(e.Secret){int n=e.Phase==3?6:4;for(int j=0;j<n;j++){Point aim=e.Aim.Rotate(j*6.2831853f/n);Corridor(secretRays[j],e.Pos,e.Pos+aim*527,19,color);}
                        if(e.Phase>=2)HazardRing(warnings[i],e.Target,82,color);}
                    else if(e.Def.attack=="pounce"){Point end=e.Target;Corridor(warnings[i],e.Pos,end,e.AttackRadius,color);}
                    else if(e.Def.attack=="orb"){Corridor(warnings[i],e.Pos,e.Pos+e.Aim*750,19,color);}
                    else if(e.Def.attack=="chime"){HazardRing(warnings[i],e.Target,RuinsRules.ChimeRadius,color);}
                    else if(e.Def.attack=="curse"){warnings[i].sprite=disc;Place(warnings[i],e.Target,CryptRules.CurseRadius/32,CryptRules.CurseRadius/32,color);}
                    else if(e.Def.attack=="venom"){warnings[i].sprite=disc;Place(warnings[i],e.Target,EcosRules.VenomRadius/32,EcosRules.VenomRadius/32,new Color(.62f,.93f,.31f,.45f+.5f*progress));}
                    else if(e.Def.id=="ashboss"&&(e.Pattern==1||e.Pattern==3)){int n=e.Pattern==3||e.Phase==3?3:2;for(int j=0;j<n;j++){bossRings[j].sprite=disc;Place(bossRings[j],AshRules.Eruption(e.Target,e.Aim,j),AshRules.EruptionRadius/32,AshRules.EruptionRadius/32,color);}}
                    else if(e.Def.id=="frostboss"&&e.Pattern==3){for(int j=0;j<3;j++){bossRings[j].sprite=disc;Place(bossRings[j],WinterRules.Crystal(e.Target,e.Aim,j),WinterRules.CrystalRadius/32,WinterRules.CrystalRadius/32,color);}}
                    else if(e.Def.id=="bell"&&e.Pattern==3){for(int j=0;j<3;j++)HazardRing(bossRings[j],e.Target,RuinsRules.RingRadius(j),color);}
                    else if(e.Def.id=="cryptwarden"&&e.Pattern==3){for(int j=0;j<3;j++){bossRings[j].sprite=disc;Place(bossRings[j],CryptRules.BoneRune(e.Target,e.Aim,j),CryptRules.BoneRadius/32,CryptRules.BoneRadius/32,color);}}
                    else if(e.Boss&&e.Pattern==3){for(int j=0;j<3;j++){bossRings[j].sprite=disc;Place(bossRings[j],EcosRules.BossSeal(e.Target,e.Aim,j),EcosRules.BossSealRadius/32,EcosRules.BossSealRadius/32,color);}}
                    else if(e.Boss&&e.Pattern==0){for(int j=0;j<Run.BossVolleyCount(e);j++)Corridor(secretRays[j],e.Pos,e.Pos+Run.BossVolleyAim(e,j)*Run.BossProjectileReach(e),19,color);}
                    else if(e.Boss&&e.Pattern==1){for(int j=0;j<2+(e.Phase==3?1:0);j++)HazardRing(bossRings[j],e.Target,60+j*65,color);}
                    else {warnings[i].sprite=disc;Place(warnings[i],e.Target,e.AttackRadius/32,e.AttackRadius/32,color);
                        if(e.Boss&&e.Phase>=2&&e.Def.id!="frostboss"){int n=6+e.Phase*2;for(int j=0;j<n;j++)Corridor(secretRays[j],e.Pos,e.Pos+new Point(1,0).Rotate(j*6.283185f/n)*750,19,color);}}
                }
            }
            if(heroWeapon!=run.WeaponId)LoadHero(run.WeaponId);
            Point dir=EdrikMotion.Facing(run);
            int fhero=EdrikMotion.Frame(run);
            Color heroTint=run.DashLeft>0?C("#c8e9ff"):run.PlayerFlash>0?C("#ffc2ac"):Color.white;
            Actor(heroBody,heroShadow,0,run.Pos,96,EdrikMotion.Flip(dir),heroTint,VisualArt.ShadowWidth(18,true),heroFrames[fhero]);
            heroRing.sprite=ring;Place(heroRing,run.Pos,44f/64,25f/64,run.Shield>0?C("#f1db9c"):C("#9cccac"));
            for(int i=0;i<ghosts.Length;i++){
                ghosts[i].enabled=detailed&&i<run.Trails.Count;if(!ghosts[i].enabled)continue;
                var g=run.Trails[i];ghosts[i].sprite=heroFrames[g.Frame];ghosts[i].flipX=EdrikMotion.Flip(g.Aim);
                ghosts[i].sortingOrder=9990+Mathf.RoundToInt(g.Pos.Y*4);Place(ghosts[i],g.Pos,1,1,new Color(.63f,.81f,.82f,g.Left/.28f*.40f));
            }
            for(int i=0;i<pickups.Length;i++){pickups[i].enabled=i<run.Pickups.Count;if(pickups[i].enabled){pickups[i].sprite=diamond;Place(pickups[i],run.Pickups[i].Pos,.65f,.65f,C("#91c5bd"));}}
            for(int i=0;i<shots.Length;i++){shots[i].enabled=i<run.Shots.Count;if(shots[i].enabled){shots[i].sprite=dot;Place(shots[i],run.Shots[i].Pos,1.4f,.65f,run.Shots[i].Element=="fire"?C("#ff9651"):run.IsWinter?C("#bee7f1"):C("#cbb9ed"));Aim(shots[i],run.Shots[i].Vel);}}
            for(int i=0;i<hazards.Length;i++){hazards[i].enabled=i<run.Hazards.Count;if(hazards[i].enabled){var h=run.Hazards[i];var tint=h.Element=="fire"?new Color(1,.49f,.15f,.5f+.5f*(1-h.Left/Mathf.Max(.001f,h.Total))):h.Element=="venom"?new Color(.62f,.93f,.31f,.75f):new Color(.86f,.57f,.8f,.45f+.55f*(1-h.Left/Mathf.Max(.001f,h.Total)));if(h.Annulus)HazardRing(hazards[i],h.Pos,h.Radius,tint);else{hazards[i].sprite=disc;Place(hazards[i],h.Pos,h.Radius/32,h.Radius/32,tint);}}}
            for(int i=0;i<effects.Length;i++){
                effects[i].enabled=i<run.Effects.Count;if(!effects[i].enabled)continue;var e=run.Effects[i];float progress=1-e.Left/e.Total;
                var tint=e.Kind=="ward"?C("#a4edff"):e.Kind=="oath"?C("#efb56d"):e.Kind=="heal"?green:e.Kind=="chain"||e.Kind=="voidseal"?C("#c9b6f1"):e.Kind=="salt"||e.Kind=="rift"?C("#f7ebcc"):e.Kind=="dash"||e.Kind=="reflex"?C("#b1e1d6"):gold;tint.a=Mathf.Clamp01(e.Left/e.Total)*(detailed?.76f:.45f);
                if(e.Kind=="chain"||e.Kind=="rift"){Corridor(effects[i],e.Pos,e.Pos+e.Aim*e.Radius,e.Kind=="chain"?5:44,tint);continue;}
                if(e.Kind=="ward"||e.Kind=="oath"){
                    bool ward=e.Kind=="ward";var renderer=effects[i];
                    renderer.sprite=ward?wardArc:oathRing;
                    // Only the already-landed oath pulse expands. It never exceeds the damage radius.
                    float size=e.Radius/32f*(ward||!detailed?1f:Mathf.Lerp(.35f,1f,Mathf.Clamp01(progress*4)));
                    tint.a=Mathf.Clamp01(1-progress)*(detailed?.92f:.72f);
                    Place(renderer,e.Pos,size,size,tint);if(ward)Aim(renderer,e.Aim);
                    continue;
                }
                Sprite fx=e.Kind=="slash"?slash:e.Kind=="thrust"?thrust:e.Kind=="lunge"?lunge:e.Kind=="impact"?spark:ring;effects[i].sprite=fx;
                float r=e.Radius/(fx==spark?16:32);Place(effects[i],e.Pos,r,r,tint);if(fx==slash||fx==thrust||fx==lunge)Aim(effects[i],e.Aim);
            }
        }
        private Point Move(){
            float x=Input.GetAxisRaw("Horizontal"),y=-Input.GetAxisRaw("Vertical");
            if(Input.GetKey(KeyCode.A)||Input.GetKey(KeyCode.LeftArrow))x=-1;if(Input.GetKey(KeyCode.D)||Input.GetKey(KeyCode.RightArrow))x=1;
            if(Input.GetKey(KeyCode.W)||Input.GetKey(KeyCode.UpArrow))y=-1;if(Input.GetKey(KeyCode.S)||Input.GetKey(KeyCode.DownArrow))y=1;return new Point(x,y);
        }
        private bool Confirm()=>Input.GetKeyDown(KeyCode.Return)||Input.GetKeyDown(KeyCode.Space)||Input.GetKeyDown(KeyCode.JoystickButton0);
        private bool Back()=>Input.GetKeyDown(KeyCode.Escape)||Input.GetKeyDown(KeyCode.JoystickButton1)||Input.GetKeyDown(KeyCode.JoystickButton7);
        private void SetPage(ScreenPage p){page=p;focus=0;nextNav=Time.unscaledTime+.22f;if(p==ScreenPage.Chronicle){chronicleTab=0;pendingFaction="";}if(p==ScreenPage.Workshop){workshopTab=0;workshopItem=0;}if(p==ScreenPage.Arsenal){arsenalSlot=0;selectedGear=profile.State.weapon;RefreshBuild();}}
        private List<GearEntry> GearList(){var entries=new List<GearEntry>();foreach(var g in data.gear){if(g.slot!=Slots[arsenalSlot])continue;var owned=Arsenal.Get(profile.State,g.id);if(owned!=null)entries.Add(owned);}return entries;}
        private void RefreshBuild(){
            var p=profile.State;nowBuild=new Run(data,1,p.nodes,p.pilgrimChoice,false,p);
            var copy=p.Copy();if(arsenalSlot==0)copy.weapon=selectedGear;else if(arsenalSlot==1)copy.armor=selectedGear;else copy.charm=selectedGear;
            nextBuild=new Run(data,1,copy.nodes,copy.pilgrimChoice,false,copy);
        }
        private string BuildCompare(string label,float a,float b,string format="0.0")=>label+"  "+a.ToString(format)+" → "+b.ToString(format);
        private void DrawGearIcon(GearDef d,Rect rect){if(d.icon==-6||d.icon==-7){GUI.DrawTextureWithTexCoords(rect,ashIcons,new Rect(d.icon==-6?0:.5f,0,.5f,1));return;}if(d.icon==-4||d.icon==-5){GUI.DrawTextureWithTexCoords(rect,ruinsIcons,new Rect(d.icon==-4?0:.5f,0,.5f,1));return;}if(d.icon==-2||d.icon==-3){GUI.DrawTextureWithTexCoords(rect,cryptIcons,new Rect(d.icon==-2?0:.5f,0,.5f,1));return;}if(d.icon<0){int index=d.id=="spear"?0:d.id=="greatsword"?1:2;GUI.DrawTextureWithTexCoords(rect,weaponIcons,new Rect(index/3f,0,1/3f,1));return;}int col=d.icon%4,row=d.icon/4;GUI.DrawTextureWithTexCoords(rect,gearArt,new Rect(col*.25f,(3-row)*.25f,.25f,.25f));}
        private void ArsenalPage(){
            string[] labels={"Armas","Armaduras","Amuletos"};for(int i=0;i<3;i++)Btn(66+i*174,114,166,43,labels[i]+(arsenalSlot==i?" ·":""),
                i);
            var list=GearList();for(int i=0;i<list.Count;i++){var entry=list[i];var def=Arsenal.Def(data,entry.template);var rarity=data.rarities[Arsenal.Rank(data,entry.rarity)];float y=165+i*53;
                Box(new Rect(66,y,500,50),entry.template==selectedGear?C("#33473a"):panel);Box(new Rect(66,y,5,50),C(rarity.color));DrawGearIcon(def,new Rect(77,y+3,44,44));Btn(125,y+2,440,46,(entry.template==Arsenal.Equipped(profile.State,def.slot)?"✓ ":"")+def.name+(entry.forge>0?" +"+entry.forge:""),3+i);}
            var g=Arsenal.Get(profile.State,selectedGear);var d=Arsenal.Def(data,g.template);var rr=data.rarities[Arsenal.Rank(data,g.rarity)];
            Box(new Rect(584,114,632,442),panel);DrawGearIcon(d,new Rect(603,130,108,108));Label(726,130,470,42,d.name+(g.forge>0?" +"+g.forge:""),body);
            GUI.color=C(rr.color);Label(726,172,470,30,rr.name+" · "+labels[arsenalSlot],body);GUI.color=Color.white;
            Label(726,204,470,55,d.behavior!=""?d.behavior:d.desc,muted);
            Label(603,263,586,58,Arsenal.Stats(data,g).Describe(),small);
            Label(603,324,586,31,"Atributos iniciais · equipado → selecionado",body);
            Label(603,361,291,110,BuildCompare("Dano",nowBuild.Damage,nextBuild.Damage)+"\n"+BuildCompare("Vida",nowBuild.MaxHp,nextBuild.MaxHp)+"\n"+BuildCompare("Alcance",nowBuild.Range,nextBuild.Range)+"\n"+BuildCompare("Intervalo (s)",nowBuild.Interval,nextBuild.Interval,"0.00"),small);
            Label(899,361,295,110,BuildCompare("Poder rúnico",nowBuild.RunePower,nextBuild.RunePower)+"\n"+BuildCompare("Defesa (%)",nowBuild.Defense*100,nextBuild.Defense*100)+"\n"+BuildCompare("Crítico (%)",nowBuild.Crit*100,nextBuild.Crit*100)+"\n"+BuildCompare("Velocidade",nowBuild.Speed,nextBuild.Speed),small);
            string special=g.rarity=="legendary"?d.legendName+" · "+d.legendDesc:"Lendário: "+d.legendName+" (não ativo)";
            foreach(var st in data.sets)if(Array.IndexOf(st.pieces,g.template)>=0){var p=profile.State;int n=0;foreach(var id in st.pieces){var sd=Arsenal.Def(data,id);if(id==(sd.slot==d.slot?g.template:Arsenal.Equipped(p,sd.slot)))n++;}special+="\n"+st.name+" · "+n+"/3 peças";break;}
            Label(603,474,590,74,special,muted);
            int action=3+list.Count;
            Btn(66,568,320,48,Arsenal.Equipped(profile.State,d.slot)==g.template?"Equipado":"Equipar",action,profile.CanWrite&&Arsenal.Equipped(profile.State,d.slot)!=g.template);
            string forgeText="Forja · somente armas";if(d.slot=="weapon"){var q=Arsenal.Cost(data,g);forgeText=g.forge>=5?"Forja máxima +5":"Forjar +"+(g.forge+1)+" · "+q.marks+" marcas + "+q.count+" "+Array.Find(data.materials,m=>m.id==q.material).name;}
            Btn(398,568,602,48,forgeText,action+1,profile.CanWrite&&Arsenal.CanForge(data,profile.State,g.template));Btn(1012,568,204,48,"Voltar",action+2);
            var inventory=profile.State;string mats="Marcas "+inventory.marks;foreach(var m in data.materials)mats+=" · "+m.name+" "+Arsenal.Quantity(inventory,m.id);
            Label(66,621,1148,29,mats,small);Label(66,647,1148,24,"* Resistências de gelo reservado a futuras ameaças; fogo e veneno ativos. Equipamentos persistem; melhorias de nível reiniciam.",small);
        }
        private List<GearEntry> WorkshopItems(){
            var list=new List<GearEntry>();foreach(var d in data.gear){if(workshopTab==0&&d.slot!="weapon")continue;var g=Arsenal.Get(profile.State,d.id);if(g!=null)list.Add(g);}return list;
        }
        private int WorkshopCount()=>workshopTab==0?12:workshopTab==1?9:workshopTab==2?15:8;
        private void WorkshopAction(int i){
            if(i<4){workshopTab=i;workshopItem=0;focus=i;return;}
            if(i==WorkshopCount()-1){SetPage(ScreenPage.Home);return;}
            var p=profile.State;
            if(workshopTab<2){
                var list=WorkshopItems();if(i==4||i==5){workshopItem=(workshopItem+(i==4?-1:1)+list.Count)%list.Count;return;}
                var id=list[workshopItem].template;
                if(workshopTab==0){var path=AncestralForge.Path(data,id);if(i>=6&&i<11)profile.LearnWeapon(id,path.nodes[i-6].id);}
                else if(i==6)profile.Enchant(id);else if(i==7)profile.Reforge(id);
            }else if(workshopTab==2){if(i>=4&&i<9)profile.Craft(data.recipes[i-4].id);else if(i>=9&&i<14)profile.SelectSupply(data.recipes[i-9].id);}
            else if(i>=4&&i<=6)profile.Specialize(i==6?"":data.specializations[i-4].id);
        }
        private string MaterialName(string id)=>Array.Find(data.materials,m=>m.id==id)?.name??id;
        private void WorkshopPage(){
            var p=profile.State;string[] tabs={"Maestria","Encantamentos","Alquimia","Especialização"};
            for(int i=0;i<4;i++)Btn(66+i*290,106,280,46,(workshopTab==i?"◆ ":"")+tabs[i],i);
            string mats="Marcas "+p.marks;foreach(var m in data.materials)mats+=" · "+m.name+" "+Arsenal.Quantity(p,m.id);
            Label(66,628,1140,43,mats,small);
            Btn(1000,574,216,46,"Voltar",WorkshopCount()-1);
            if(workshopTab<2){
                var list=WorkshopItems();workshopItem=Mathf.Clamp(workshopItem,0,list.Count-1);
                var g=list[workshopItem];var d=Arsenal.Def(data,g.template);
                Btn(66,165,130,47,"Anterior",4,list.Count>1);Btn(1086,165,130,47,"Próximo",5,list.Count>1);
                Label(208,172,860,38,d.name+" · "+(workshopItem+1)+"/"+list.Count+" · "+data.rarities[Arsenal.Rank(data,g.rarity)].name,body);
                if(workshopTab==0){
                    var m=AncestralForge.Mastery(p,d.id);int xp=m?.xp??0;var path=AncestralForge.Path(data,d.id);
                    Label(67,218,1140,37,path.name+" · Maestria "+AncestralForge.Rank(xp)+"/4 · "+xp+"/125 XP"+(xp<125?" · próximo "+AncestralForge.Next(xp):" · máxima"),body);
                    Label(68,254,1140,28,"Acertos confirmados: até 30 XP por incursão; vitória +8. Escolhe apenas uma das duas ramificações.",small);
                    for(int n=0;n<path.nodes.Length;n++){var node=path.nodes[n];float x=n==0?66:n<3?66:650,y=n==0?288:361+((n-1)%2)*100,w=n==0?1150:566,h=n==0?67:94;
                        Box(new Rect(x,y,w,h),panel);Label(x+11,y+4,w-220,30,(n==0?"Raiz · ":n<3?"Ramo A · ":"Ramo B · ")+node.name,body);Label(x+11,y+34,w-220,h-34,node.desc,small);
                        bool learned=AncestralForge.Has(m,node.id),ready=profile.CanWrite&&AncestralForge.CanLearn(data,p,d.id,node.id);Btn(x+w-208,y+9,196,49,learned?"Aprendido":ready?"Aprender · "+node.cost:"MA "+node.rank+" · "+node.cost+" marcas",6+n,ready);}
                }else{
                    var seal=AncestralForge.EnchantFor(data,d.id);var q=AncestralForge.EnchantCost(data,g);
                    Box(new Rect(66,226,560,330),panel);DrawGearIcon(d,new Rect(80,244,90,90));Label(186,246,424,46,seal.name+" · "+g.enchantLevel+"/3",body);
                    Label(186,296,424,54,"Por nível: "+seal.stats.Describe(),small);Label(82,358,527,72,"Atributos do item: "+Arsenal.Stats(data,g).Describe(),small);
                    Btn(82,462,527,64,g.enchantLevel==3?"Encantamento completo":"Encantar · "+q.marks+" marcas + "+q.count+" "+MaterialName(q.material),6,profile.CanWrite&&AncestralForge.CanEnchant(data,p,d.id));
                    Box(new Rect(640,226,576,330),panel);Label(656,242,540,46,"Afixos",body);string stats=g.affixes.Length==0?"Disponíveis a partir da raridade rara.":"";
                    foreach(var id in g.affixes){var a=Array.Find(data.affixes,x=>x.id==id);stats+=a.name+" · "+a.stats.Describe()+"\n";}
                    Label(656,289,540,95,stats,body);Label(656,386,540,54,"Reconfiguração alterna afixos válidos do mesmo tipo, sem repetir o conjunto.",small);
                    Btn(656,462,544,64,"Reforjar · 4 marcas + 1 essência",7,profile.CanWrite&&AncestralForge.CanReforge(data,p,d.id));
                }
            }else if(workshopTab==2){
                Label(66,160,1140,37,"Equipa um óleo, um tônico e um elixir. Movimentação e esquiva manuais; ataques e cura automáticos.",muted);
                for(int i=0;i<data.recipes.Length;i++){var r=data.recipes[i];float y=202+i*71;
                    Box(new Rect(66,y,1150,67),panel);Label(79,y+3,365,29,r.name+" · "+AncestralForge.Stock(p,r.id)+" em estoque",body);Label(79,y+30,665,37,r.desc,small);
                    string cost="";foreach(var m in r.cost)cost+=(cost==""?"":" + ")+m.count+" "+MaterialName(m.id);
                    Btn(752,y+6,255,55,"Criar · "+cost,4+i,profile.CanWrite&&AncestralForge.CanCraft(data,p,r.id));
                    Btn(1018,y+6,185,55,AncestralForge.Selected(p,r.id)?"Equipado ✓":"Equipar",9+i,profile.CanWrite&&AncestralForge.Stock(p,r.id)>0);
                }
            }else{
                Label(67,165,1140,51,p.earned<3?"Bloqueado: conquista 3 pontos de talento totais para especializar Edrik.":"Uma especialização ativa por vez. Troca gratuitamente entre incursões.",body);
                for(int i=0;i<data.specializations.Length;i++){var spec=data.specializations[i];float x=66+584*i;Box(new Rect(x,230,566,314),panel);Label(x+16,245,534,52,spec.name,heading);Label(x+16,304,534,38,spec.role,muted);Label(x+16,350,534,100,spec.desc,body);Btn(x+16,470,534,56,p.specialization==spec.id?"Ativa ✓":"Escolher",4+i,profile.CanWrite&&p.earned>=3&&p.specialization!=spec.id);}
                Btn(66,574,400,46,"Sem especialização",6,profile.CanWrite&&p.specialization!="");
            }
        }
        private void StartRun(){
            if(selectedRegion=="frost"&&!WinterRules.Open(profile.State.campaign)||selectedRegion=="crypt"&&!CryptRules.Open(profile.State.campaign)||selectedRegion=="ruins"&&!RuinsRules.Open(profile.State.campaign)||selectedRegion=="ash"&&!AshRules.Open(profile.State.campaign))return;
            try{LoadHero(profile.State.weapon);}
            catch(Exception ex){error=ex.Message;Debug.LogException(ex);if(smoke)Application.Quit(2);return;}
            if(!profile.BeginRun(out var supplies))return;
            int seed=unchecked(1313+profile.State.runs*7919+ ++runNumber);
            if(selectedRegion=="forest"&&!smoke)seed=1+(int)(unchecked((uint)Guid.NewGuid().GetHashCode())%2147483646u);
            run=new Run(data.ForRegion(selectedRegion),seed,profile.State.nodes,profile.State.pilgrimChoice,true,profile.State,supplies,true);
            heardBell=0;receipt=Guid.NewGuid().ToString("N");accumulator=0;dashQueued=false;settled=false;abandoned=false;SetPage(ScreenPage.Run);Visuals();
        }
        private void Camp(){HideWorld();run=null;SetPage(ScreenPage.Home);}
        private void Settle(){
            if(settled)return;
            settled=profile.Settle(receipt,run.State==RunState.Won,abandoned,run.Kills,Mathf.FloorToInt(run.Time),run.OpenedChests,run.SecretWins,run.EclipseDiscovered,run.StoryChoiceId,run.Loot,run.WeaponId,run.MasteryXP,run.EventMarks,run.Clues.ToArray(),run.Data.regionId,run.WinterKills,run.WinterCacheFound,run.CryptSeals,run.ArchiveCacheFound,run.RuinsKills,run.BellChoiceId,run.AshSites.ToArray());
            SetPage(ScreenPage.Result);
        }
        private bool Ready(int i){
            int cost=i%3==2?2:1;return profile.CanWrite&&!profile.State.Has(data.talents[i].id)&&profile.State.FreePoints(data)>=cost&&(i%3==0||profile.State.Has(data.talents[i-1].id));
        }
        private int Count(){
            if(page==ScreenPage.Home)return 7;if(page==ScreenPage.Contracts)return 6;if(page==ScreenPage.Chronicle)return CouncilCount();if(page==ScreenPage.Workshop)return WorkshopCount();if(page==ScreenPage.Arsenal)return 6+GearList().Count;if(page==ScreenPage.Talents)return 8;if(page==ScreenPage.Bestiary)return 3;if(page==ScreenPage.Codex)return 1;
            if(page==ScreenPage.Pause)return 4;if(page==ScreenPage.Result)return 2;
            if(page==ScreenPage.Run){if(run.State==RunState.Upgrade)return run.Choices.Count;if(run.State==RunState.Story)return 3;if(run.State==RunState.Secret||run.State==RunState.Encounter||run.State==RunState.Evidence)return 2;}return 0;
        }
        private void Act(int i){
            switch(page){
                case ScreenPage.Home:if(i==0)SetPage(ScreenPage.Contracts);else if(i==1)SetPage(ScreenPage.Talents);else if(i==2)SetPage(ScreenPage.Bestiary);else if(i==3)SetPage(ScreenPage.Codex);else if(i==4)SetPage(ScreenPage.Arsenal);else if(i==5)SetPage(ScreenPage.Workshop);else SetPage(ScreenPage.Chronicle);break;
                case ScreenPage.Contracts:if(i==5)SetPage(ScreenPage.Home);else if(i>=0&&i<5&&RegionOpen(i,profile.State.campaign)){selectedRegion=RegionIds[i];StartRun();}break;
                case ScreenPage.Chronicle: CouncilAction(i);break;
                case ScreenPage.Workshop:WorkshopAction(i);break;
                case ScreenPage.Arsenal:
                    if(i<3){arsenalSlot=i;selectedGear=Arsenal.Equipped(profile.State,Slots[i]);focus=i;RefreshBuild();}
                    else{var list=GearList();int action=3+list.Count;if(i<action){selectedGear=list[i-3].template;RefreshBuild();}
                        else if(i==action){if(profile.Equip(selectedGear))RefreshBuild();}
                        else if(i==action+1){if(profile.Forge(selectedGear))RefreshBuild();}
                        else SetPage(ScreenPage.Home);}break;
                case ScreenPage.Talents:if(i<6){if(Ready(i))profile.Learn(i);}else if(i==6)profile.Respec();else SetPage(ScreenPage.Home);break;
                case ScreenPage.Bestiary:if(i==0)bestiaryPage=Math.Max(0,bestiaryPage-1);else if(i==1)bestiaryPage=Math.Min((data.bestiary.Length-1)/6,bestiaryPage+1);else SetPage(ScreenPage.Home);break;
                case ScreenPage.Codex:SetPage(ScreenPage.Home);break;
                case ScreenPage.Pause:if(i==0)SetPage(ScreenPage.Run);else if(i==1)ToggleArt();else if(i==2){audioOn=!audioOn;PlayerPrefs.SetInt("Ermo.Unity21.BellSfx",audioOn?1:0);PlayerPrefs.Save();if(!audioOn)bellAudio.Stop();}else {abandoned=true;Settle();}break;
                case ScreenPage.Result:
                    if(!settled){if(i==0)Settle();else Camp();}else if(i==0)Camp();else StartRun();break;
                case ScreenPage.Run:
                    if(run.State==RunState.Upgrade&&i<run.Choices.Count){run.Choose(run.Choices[i].id);focus=0;}
                    else if(run.State==RunState.Story){
                        var story=run.PendingStory;if(i>=story.choices.Length)run.DismissSite();
                        else if(profile.CanWrite&&(story.id=="bellstory"||profile.Story(story.choices[i].id)))run.ConfirmStory(story.choices[i].id);
                        focus=0;
                    }else if(run.State==RunState.Evidence){if(i==1)run.DismissSite();else if(run.PendingClue!=null)run.ConfirmClue(run.PendingClue.id);focus=0;}else if(run.State==RunState.Encounter){if(i==1)run.DismissSite();else run.ConfirmEncounter();focus=0;}else if(run.State==RunState.Secret){if(i==1)run.DismissSite();else if(profile.Discover())run.ConfirmSecret();focus=0;}
                    break;
            }
        }
        private void ToggleArt(){
            detailed=!detailed;if(!smoke){PlayerPrefs.SetInt("Ermo.Unity21.ArtDetail",detailed?1:0);PlayerPrefs.Save();}
            if(run!=null)Visuals();
        }
        private void Smoke(){
            try{
                smokeFrames++;
                for(int i=0;i<8;i++){if(run.State==RunState.Upgrade)run.Choose(run.Choices[0].id);if(run.State==RunState.Story)run.ConfirmStory(run.IsRuins?"silence":"mercy");if(run.State==RunState.Secret||run.State==RunState.Encounter||run.State==RunState.Evidence)run.DismissSite();
                    if(run.State!=RunState.Running)break;
                    float t=run.Tick*.025f;run.Step(new Point(Mathf.Cos(t),Mathf.Sin(t)),run.Tick%180==0);}
                Visuals();
                if(run.State==RunState.Lost||run.State==RunState.Won)throw new InvalidOperationException("Smoke terminou antes do previsto.");
                if(run.Tick>=720&&smokeFrames>=90){
                    if(heroWeapon!=run.WeaponId||heroBody.sprite!=heroFrames[EdrikMotion.Frame(run)]||heroBody.transform.localScale!=Vector3.one||heroBody.flipX!=EdrikMotion.Flip(EdrikMotion.Facing(run)))
                        throw new InvalidOperationException("Falha de escala, arma ou direção de Edrik.");
                    if(!heroBody.enabled||run.Map.Props.Count<(run.IsCrypt?15:50)||!Array.Exists(props,p=>p.enabled)||sprites.Length!=VisualArt.FrameCount||ground.Length!=1||!ground[0].enabled||heroShadow.transform.position!=heroBody.transform.position||!run.Map.Free(run.Pos,18))throw new InvalidOperationException("Validação visual estrutural falhou.");
                    if(smokeRegion==0){smokeRegion=1;run=new Run(data.ForRegion("frost"),27133,enableExploration:true,enableCampaign:true);run.Defense=.75f;run.Regen=100;smokeFrames=0;return;}
                    if(smokeRegion==1){if(!run.IsWinter||ground[0].sprite!=sprites[data.frost.terrainFrame])throw new InvalidOperationException("Terreno glacial não carregado.");smokeRegion=2;run=new Run(data.ForRegion("crypt"),27134,enableExploration:true,enableCampaign:true);run.Defense=.75f;run.Regen=100;smokeFrames=0;return;}
                    if(smokeRegion==2){if(!run.IsCrypt||ground[0].sprite!=sprites[data.crypt.terrainFrame])throw new InvalidOperationException("Terreno da cripta não carregado.");smokeRegion=3;run=new Run(data.ForRegion("ruins"),27135,enableExploration:true,enableCampaign:true);run.Defense=.75f;run.Regen=100;smokeFrames=0;return;}
                    if(smokeRegion==3){if(!run.IsRuins||ground[0].sprite!=sprites[data.ruins.terrainFrame])throw new InvalidOperationException("Terreno das ruínas não carregado.");smokeRegion=4;run=new Run(data.ForRegion("ash"),27136,enableExploration:true,enableCampaign:true);run.Defense=.75f;run.Regen=100;smokeFrames=0;return;}
                    if(!run.IsAsh||ground[0].sprite!=sprites[data.ash.terrainFrame])throw new InvalidOperationException("Terreno vulcânico não carregado.");
                    Debug.Log("ERMO_SMOKE_PASS: Vale + Cordilheira + Catacumbas + Ruínas + Cinábrio; tick="+run.Tick+" frames="+smokeFrames+" props="+run.Map.Props.Count);Application.Quit(0);
                }
            }catch(Exception e){Debug.LogException(e);Application.Quit(2);}
        }
        private void Update(){
            if(error!=null||data==null||reviewing)return;if(smoke){Smoke();return;}if(click>=0){int selected=click;click=-1;Act(selected);return;}
            if(page==ScreenPage.Run&&run.State==RunState.Running){
                if(Back()){SetPage(ScreenPage.Pause);return;}
                if(Input.GetKeyDown(KeyCode.F)||Input.GetKeyDown(KeyCode.JoystickButton3))ToggleArt();
                dashQueued|=Input.GetKeyDown(KeyCode.Space)||Input.GetKeyDown(KeyCode.JoystickButton0);
                accumulator=Mathf.Min(accumulator+Time.unscaledDeltaTime,.1f);Point move=Move();
                while(accumulator>=Run.Dt&&run.State==RunState.Running){run.Step(move,dashQueued);dashQueued=false;accumulator-=Run.Dt;}
                if(heardBell!=run.BellCue){heardBell=run.BellCue;if(audioOn&&Time.unscaledTime>=nextBellSound){bellAudio.PlayOneShot(bellClip);nextBellSound=Time.unscaledTime+.7f;}}
                Visuals();if(run.State==RunState.Won||run.State==RunState.Lost)Settle();else if(run.State!=RunState.Running){focus=0;accumulator=0;dashQueued=false;nextNav=Time.unscaledTime+.18f;}return;
            }
            if(Back()){if(page==ScreenPage.Chronicle&&pendingFaction!=""){pendingFaction="";focus=0;return;}if(page==ScreenPage.Pause)SetPage(ScreenPage.Run);else if(page==ScreenPage.Talents||page==ScreenPage.Bestiary||page==ScreenPage.Codex||page==ScreenPage.Arsenal||page==ScreenPage.Workshop||page==ScreenPage.Chronicle||page==ScreenPage.Contracts)SetPage(ScreenPage.Home);else if(page==ScreenPage.Result&&settled)Camp();else if(page==ScreenPage.Run&&(run.State==RunState.Story||run.State==RunState.Secret||run.State==RunState.Encounter||run.State==RunState.Evidence))run.DismissSite();return;}
            int n=Count();if(n==0)return;Point axis=Move();
            if(Time.unscaledTime>=nextNav&&(Mathf.Abs(axis.Y)>.5f||Mathf.Abs(axis.X)>.5f)){int d=Mathf.Abs(axis.Y)>.5f?(axis.Y>0?1:-1):(axis.X>0?1:-1);focus=(focus+d+n)%n;nextNav=Time.unscaledTime+.18f;}
            if(Confirm())Act(focus);
        }
        private void Box(Rect r,Color c){GUI.color=c;GUI.DrawTexture(r,white);GUI.color=Color.white;}
        private void Label(float x,float y,float w,float h,string s,GUIStyle style){GUI.Label(new Rect(x,y,w,h),s,style);}
        private void Btn(float x,float y,float w,float h,string label,int i,bool available=true){
            var r=new Rect(x,y,w,h);bool selected=focus==i;Box(r,selected?gold:border);Box(new Rect(x+2,y+2,w-4,h-4),selected?C("#33473a"):panel);
            Label(x+16,y+5,w-32,h-10,label,available?body:muted);
            if(available&&Event.current.type==EventType.MouseDown&&r.Contains(Event.current.mousePosition)){focus=i;click=i;Event.current.Use();}
        }
        private void OnGUI(){
            if(error!=null){GUI.Label(new Rect(20,20,Screen.width-40,100),"Falha ao iniciar: "+error);return;}if(data==null)return;
            if(heading==null){heading=new GUIStyle(GUI.skin.label){fontSize=36,wordWrap=true,normal={textColor=gold}};body=new GUIStyle(GUI.skin.label){fontSize=22,wordWrap=true,normal={textColor=cream}};muted=new GUIStyle(body){fontSize=18,normal={textColor=C("#a9b5a3")}};small=new GUIStyle(body){fontSize=16};}
            scale=Mathf.Min(Screen.width/1280f,Screen.height/720f);offsetX=(Screen.width-1280*scale)/2;offsetY=(Screen.height-720*scale)/2;
            var old=GUI.matrix;GUI.matrix=Matrix4x4.TRS(new Vector3(offsetX,offsetY,0),Quaternion.identity,new Vector3(scale,scale,1));
            if(page==ScreenPage.Run||page==ScreenPage.Pause||page==ScreenPage.Result){Hud();if(page==ScreenPage.Run&&run.State==RunState.Upgrade)UpgradePanel();else if(page==ScreenPage.Run&&(run.State==RunState.Story||run.State==RunState.Secret))StoryPanel();else if(page==ScreenPage.Run&&run.State==RunState.Encounter)EncounterPanel();else if(page==ScreenPage.Run&&run.State==RunState.Evidence)EvidencePanel();if(page==ScreenPage.Pause||page==ScreenPage.Result)Overlay();}else Menu();
            if(profile!=null&&profile.Notice!=""&&page!=ScreenPage.Run){Box(new Rect(40,681,1200,33),new Color(.18f,.09f,.06f,.96f));Label(53,686,1174,25,profile.Notice,small);}
            GUI.matrix=old;
        }
        private void Menu(){
            Box(new Rect(0,0,1280,720),ink);if(freixo!=null){GUI.color=new Color(1,1,1,.3f);GUI.DrawTexture(new Rect(0,0,1280,720),freixo,ScaleMode.ScaleAndCrop);GUI.color=Color.white;}
            Box(new Rect(38,32,1204,656),new Color(.035f,.065f,.055f,.91f));
            Label(64,48,1100,55,page==ScreenPage.Home?"Cinzas do Ermo · Pedra do Freixo":page==ScreenPage.Talents?"Talentos · Edrik":page==ScreenPage.Contracts?"Contratos do Ermo":page==ScreenPage.Codex?"Códice do Ermo":page==ScreenPage.Arsenal?"Arsenal dos Vigias":page==ScreenPage.Workshop?"A Forja Ancestral":page==ScreenPage.Chronicle?"Os Sussurros do Ermo":"Bestiário do Ermo",heading);
            if(page==ScreenPage.Home){
                if(portrait!=null)GUI.DrawTexture(new Rect(66,120,390,510),portrait,ScaleMode.ScaleToFit);
                Label(486,126,720,52,data.heroName+" · "+data.heroTitle,heading);Label(486,190,720,80,data.heroDesc,body);
                Label(486,280,720,45,"Contratos do Ermo",heading);Label(486,333,700,69,WinterRules.Open(profile.State.campaign)?"Escolhe teu destino. Novas regiões são abertas pela crônica.":"Vale das Brumas disponível. A crônica abre o caminho para a Cordilheira.",body);
                Label(486,405,700,45,CampaignRules.Objective(profile.State.campaign),muted);
                Btn(486,465,340,58,"Escolher contrato",0);Btn(836,465,340,58,"Crônica e Freixo",6);
                Btn(486,534,130,50,"Talentos",1);Btn(624,534,130,50,"Bestiário",2);Btn(762,534,130,50,"Códice",3);Btn(900,534,130,50,"Arsenal",4);Btn(1038,534,138,50,"Forja",5);
                Label(486,594,720,58,$"{profile.State.runs} incursões · {profile.State.wins} vitórias · {profile.State.marks} marcas\n{(profile.CanWrite?"Perfil Unity local":"Perfil protegido — sem gravação")} · {data.version}",muted);
            }else if(page==ScreenPage.Contracts){ContractsPage();return;}else if(page==ScreenPage.Chronicle){CouncilPage();return;}else if(page==ScreenPage.Workshop){WorkshopPage();return;}else if(page==ScreenPage.Arsenal){ArsenalPage();return;}else if(page==ScreenPage.Talents){
                Label(65,105,1100,40,$"{profile.State.FreePoints(data)} pontos livres • {profile.State.earned} conquistados",body);
                for(int i=0;i<6;i++){int branch=i/3,order=i%3;float x=65+branch*590,y=162+order*137;var t=data.talents[i];
                    Box(new Rect(x,y,562,128),panel);Label(x+12,y+6,538,34,t.name,body);Label(x+12,y+39,538,42,t.desc,muted);
                    Btn(x+12,y+83,538,39,profile.State.Has(t.id)?"Aprendido":Ready(i)?"Aprender · "+(order==2?2:1)+" ponto(s)":"Bloqueado",i,Ready(i));}
                Btn(65,590,562,56,"Redistribuir",6,profile.CanWrite);Btn(655,590,562,56,"Voltar",7);
            }else if(page==ScreenPage.Codex){
                var p=profile.State;var choice=Array.Find(data.story.choices,c=>c.id==p.pilgrimChoice);
                Box(new Rect(65,128,1150,200),panel);Label(83,142,1110,45,data.story.title,heading);
                if(choice==null){Label(83,197,1110,120,"Ainda não encontrado. Procura o peregrino durante a caçada no Vale.",body);}
                else {Label(83,197,1110,45,choice.title+" · "+choice.effect,body);Label(83,247,1110,70,choice.outcome,muted);}
                Box(new Rect(65,344,1150,166),panel);Label(83,357,1110,42,p.eclipseDiscovered?data.secret.title:"Pedra do Eclipse",heading);
                Label(83,411,1110,70,choice==null?"O segredo permanece desconhecido.":p.eclipseDiscovered?$"Descoberto · {p.secretWins} vitórias no guardião oculto. "+(p.duskRecorded?"Gema do Crepúsculo disponível no Arsenal.":"") :data.secret.hint,body);
                Label(83,534,1110,46,p.lastReport==""?"Nenhum relato de incursão.":"Último relato · "+p.lastReport,muted);
                Btn(65,590,1150,56,"Voltar a Pedra do Freixo",0);
            }else{
                int start=bestiaryPage*6;for(int i=0;i<6&&start+i<data.bestiary.Length;i++){var m=data.bestiary[start+i];float x=66+(i%2)*590,y=124+(i/2)*148;Box(new Rect(x,y,562,136),panel);Label(x+14,y+9,530,35,m.name,body);Label(x+14,y+46,530,83,m.desc,muted);}
                Btn(66,590,310,55,"Anterior",0);Btn(390,590,310,55,"Próxima",1);Btn(714,590,500,55,"Voltar",2);
                Label(795,105,420,30,$"{bestiaryPage+1}/{(data.bestiary.Length+5)/6} · bestiário",small);
            }
            Label(66,653,1140,32,"Setas / analógico: selecionar    Enter / A: confirmar    Esc / B: voltar",small);
        }
        private static readonly string[] RegionIds={"forest","frost","crypt","ruins","ash"};
        private static bool RegionOpen(int i,CampaignProgress q)=>i==0||i==1&&WinterRules.Open(q)||i==2&&CryptRules.Open(q)||i==3&&RuinsRules.Open(q)||i==4&&AshRules.Open(q);
        private void ContractsPage(){
            if(arrival==null)arrival=Resources.Load<Texture2D>("BrumasChegada");
            var p=profile.State;var maps=new[]{valeMap,winterMap,cryptMap,ruinsMap,ashMap};
            for(int i=0;i<5;i++){
                float x=65+(i%3)*387,y=122+(i/3)*228;string id=RegionIds[i];bool open=RegionOpen(i,p.campaign);var region=data.ForRegion(id);var guard=Array.Find(data.enemies,e=>e.id==region.bossId);
                Box(new Rect(x,y,375,217),panel);
                GUI.DrawTexture(new Rect(x+10,y+10,95,88),maps[i],ScaleMode.ScaleAndCrop);
                if(i==0)GUI.DrawTextureWithTexCoords(new Rect(x+15,y+11,85,85),valeFoes[160].texture,new Rect(0,.15f,.1f,.05f),true);
                else {var f=data.frames[guard.frame];var t=sprites[guard.frame].texture;GUI.DrawTextureWithTexCoords(new Rect(x+20,y+15,75,75),t,new Rect(f.x/(float)t.width,1-(f.y+f.h)/(float)t.height,f.w/(float)t.width,f.h/(float)t.height),true);}
                Label(x+115,y+8,250,49,region.regionName,body);
                Label(x+115,y+60,250,46,guard.name+" · "+(i==0?"5 guardiões":i==2?"3 selos":region.duration+" s")+" · "+region.reward+" marcas",small);
                Label(x+12,y+106,351,55,open?region.regionDesc:i==1?"Reconstrói o Vale.":i==2?"Derrota o Coração.":i==3?"Conclui as Catacumbas.":"Cumpre o Juramento do Sino.",small);
                Btn(x+12,y+165,351,42,open?"Partir":"Bloqueado",i,profile.CanWrite&&open);
            }
            if(focus==0&&arrival!=null){
                Box(new Rect(839,350,375,217),panel);
                GUI.DrawTexture(new Rect(847,358,359,111),arrival,ScaleMode.ScaleAndCrop);
                Label(851,473,348,90,"O peregrino costura um mapa rasgado. De cada furo cai uma gota de água escura. Na encosta, a cancela bate outra vez.",small);
            }
            Btn(65,590,1150,50,"Voltar ao Freixo",5);
            Label(66,653,1140,32,"Setas / analógico: selecionar    Enter / A: confirmar    Esc / B: voltar",small);
        }
        private void Bar(float x,float y,float w,float h,float value,Color fill){Box(new Rect(x,y,w,h),C("#263b31"));Box(new Rect(x,y,w*Mathf.Clamp01(value),h),fill);}
        private string Cooldown(float t)=>t<=0?"pronto":t.ToString("0.0")+"s";
        private void Hud(){
            if(run==null)return;
            if(reviewing){
                Box(new Rect(0,0,1280,54),ink);
                Label(24,9,1240,40,$"Revisão de Edrik  ·  {run.Data.regionName}  ·  {run.Enemies.Count} inimigos  ·  FX {(detailed?"completo":"reduzido")}  ·  Quadro {run.Tick}",body);
                return;
            }
            Box(new Rect(0,0,1280,90),new Color(.035f,.065f,.055f,.93f));
            Label(22,8,400,32,$"Edrik    Vida {Mathf.CeilToInt(run.Hp)}/{Mathf.CeilToInt(run.MaxHp)}",body);Bar(22,43,320,11,run.Hp/run.MaxHp,C("#ac6960"));
            Label(22,58,340,28,$"Nível {run.Level} · Elixires {run.Potions} · {run.Kills} abates",small);Bar(360,43,250,10,run.XP/run.XPNeed,C("#82b7ad"));
            string goal=run.ValleyContract?run.GuardiansWon+"/5 · "+run.ValeGoal:run.IsCrypt?(run.CryptSeals==3?"Derrota o Arquivista dos Ossos":"Rompe os selos · "+run.CryptSeals+"/3"):run.SecretActive?"Guardião oculto · Cervo do Eclipse":run.Time>=run.Data.duration?"Derrota "+Array.Find(data.enemies,e=>e.id==run.Data.bossId).name:$"Guardião em {Mathf.CeilToInt(run.Data.duration-run.Time)} s";
            Label(380,8,440,32,goal,body);Label(635,43,210,28,$"Bravura {run.Bravery}/6  ·  Esquiva {(run.DashClock<=0?"pronta":run.DashClock.ToString("0.0")+"s")}",small);
            Label(845,7,310,27,$"Combo {run.Combo}/3 · {(run.Combo==1?"Talho":run.Combo==2?"Estocada":run.Combo==3?"Ceifa":"—")}   Forte {Cooldown(run.HeavyCooldown)}",small);
            Label(845,32,390,27,$"Bastião {Cooldown(run.WardCooldown)}   Juramento {Cooldown(run.OathCooldown)}",small);
            Bar(845,62,168,8,1-run.WardCooldown/9,gold);Bar(1025,62,168,8,1-run.OathCooldown/data.skillCd,gold);if(run.Rank("chain")>0)Label(365,58,245,28,"Corrente "+Cooldown(run.ChainCooldown),small);else Label(365,58,245,28,"Achados "+run.Loot.Found+" · materiais "+run.Loot.MaterialCount,small);
            float x=1160;for(int i=0;i<6;i++)Box(new Rect(x+i*14,16,10,19),i<run.Bravery?gold:border);
            foreach(var e in run.Enemies)if(e.Boss){Label(420,96,450,28,e.Def.name+" · fase "+e.Phase,body);Bar(420,129,440,12,e.Hp/e.MaxHp,C("#ac6960"));break;}
            MiniMap();
            var eco=run.ActiveEncounter;
            if(eco!=null){Box(new Rect(18,146,350,112),new Color(.035f,.065f,.055f,.92f));Label(28,151,330,32,eco.Def.name,body);Label(28,187,330,28,eco.Report+" · "+Mathf.CeilToInt(eco.Left)+" s",small);Bar(28,224,330,8,eco.Left/eco.Def.time,C(eco.Def.color));Label(28,234,330,23,"Recompensa: +"+eco.Def.reward+" marcas",small);}
            foreach(var foe in run.Enemies){if(foe.Variant==""||(foe.Pos-run.Pos).Len>240)continue;var v=Array.Find(data.variants,z=>z.id==foe.Variant);if(v!=null){Box(new Rect(18,273,330,82),new Color(.035f,.065f,.055f,.86f));Label(28,276,310,28,v.name+" · "+v.symbol,small);Label(28,300,310,49,v.desc,small);}break;}
            if(run.Oil!=""||run.Tonic||run.Kit.Specialization!=""){string active=(run.Oil!=""?Array.Find(data.recipes,r=>r.id==run.Oil).name+" · ":"")+(run.Tonic?"Tônico ativo · ":"")+(run.Kit.Specialization!=""?Array.Find(data.specializations,z=>z.id==run.Kit.Specialization).name:"");Label(18,101,380,38,active,small);}
            if(run.IsCrypt){Box(new Rect(1024,392,230,80),new Color(.045f,.045f,.065f,.94f));Label(1032,398,214,42,run.ActiveSeal>=0?"Guardiões restantes: "+run.SealRemaining:run.CryptSeals==3?"Arquivo desbloqueado":"Selos rompidos "+run.CryptSeals+"/3",small);Label(1032,446,214,24,"Memória · "+run.ArchiveProcs+" procs",small);}
            if(run.IsAsh){Box(new Rect(1024,392,230,92),new Color(.10f,.045f,.03f,.94f));Label(1032,396,214,25,"Calor "+Mathf.RoundToInt(run.Heat)+"/100 · "+(run.Heat>=AshRules.HeatThreshold?"PERIGO":"°"),small);Bar(1034,426,210,10,run.Heat/100,C("#e89149"));Label(1032,444,214,34,"Vestígios "+(run.Campaign.ashSites.Length+run.AshSites.Count)+"/4 · erupções "+run.Eruptions,small);}
            if(run.IsRuins){Box(new Rect(1024,392,230,86),new Color(.065f,.055f,.04f,.94f));Label(1032,398,214,45,"Metal que canta · "+Math.Min(12,run.Campaign.ruinsKills+run.RuinsKills)+"/12",small);Label(1032,446,214,27,"Badaladas "+run.Resonances+" · ecos "+run.CinderProcs,small);}
            if(run.IsWinter){Box(new Rect(1024,392,230,80),new Color(.035f,.065f,.085f,.94f));Label(1032,398,214,45,run.Campaign.winterKills<14?"Mandíbulas · "+Math.Min(14,run.Campaign.winterKills+run.WinterKills)+"/14":run.Campaign.heartCleared?"Cordilheira concluída":"Derrota o Coração",small);Label(1032,446,214,24,run.OnIce?"Gelo · caminhada −22%":"Gelo azul desacelera",small);}
            if(run.IsForest&&run.CampaignEnabled&&run.Campaign.Stage<3){Box(new Rect(1024,416,230,52),new Color(.035f,.065f,.055f,.92f));Label(1032,421,214,44,run.Campaign.Stage==0?"Pistas registradas "+(run.Campaign.clues.Length+run.Clues.Count)+"/3":run.Campaign.Stage==2?"Prova da vigília · "+(run.EncountersWon>0?"Eco vencido":"vence um Eco"):"Conselho no Freixo",small);}
            if(run.ValleyContract){
                Box(new Rect(1024,375,230,37),panel);
                Label(1032,380,218,28,"Baús "+run.OpenedChests+"/2"+(run.HasEmber?" · Brasa":"")+(run.HasSap?" · Seiva":""),small);
            }
            if(run.NoticeTime>0){Box(new Rect(290,626,700,51),new Color(.035f,.065f,.055f,.92f));Label(306,633,668,39,run.ExplorationNotice,muted);}
            Box(new Rect(0,686,1280,34),new Color(.035f,.065f,.055f,.75f));Label(18,689,1250,28,"WASD / setas / analógico · Espaço / A: esquiva · Esc / B: pausa · F / Y: visual · aproxima-te dos marcos",small);
        }
        private void MiniMap(){
            const float x=1024,y=507,w=230,h=142;
            Box(new Rect(x,y-25,w,h+49),new Color(.04f,.07f,.055f,.87f));Label(x+8,y-24,w-16,25,run.Map.Zone(run.Pos),small);
            Box(new Rect(x+8,y+3,w-16,h-9),C(run.IsCrypt?"#202129":run.IsWinter?"#3c515e":"#263b2d"));
            Point MapCoord(Point p)=>new Point(x+8+(p.X+ForestMap.HalfWidth)/(ForestMap.HalfWidth*2)*(w-16),y+3+(p.Y+ForestMap.HalfHeight)/(ForestMap.HalfHeight*2)*(h-9));
            if(run.IsForest){
                GUI.DrawTexture(new Rect(x+8,y+3,w-16,h-9),valeMap);
                float half=Mathf.Min(ForestMap.HalfWidth-40,360*cam.aspect);
                Point top=MapCoord(cameraPoint-new Point(half,360)),bot=MapCoord(cameraPoint+new Point(half,360));
                Box(new Rect(top.X,top.Y,bot.X-top.X,1),gold);Box(new Rect(top.X,bot.Y,bot.X-top.X,1),gold);
                Box(new Rect(top.X,top.Y,1,bot.Y-top.Y),gold);Box(new Rect(bot.X,top.Y,1,bot.Y-top.Y),gold);
            }
            else if(run.IsCrypt){
                for(int i=0;i<CryptRules.Rooms.Length;i++){if(i==5&&!run.SecretVisited)continue;var center=CryptRules.Rooms[i];var a=MapCoord(center-new Point(445,300));var b=MapCoord(center+new Point(445,300));Box(new Rect(a.X,a.Y,b.X-a.X,b.Y-a.Y),C("#6b6973"));}
                void Link(Point a,Point b){var m=MapCoord(a);var n=MapCoord(b);Box(new Rect(Mathf.Min(m.X,n.X)-2,Mathf.Min(m.Y,n.Y)-2,Mathf.Abs(m.X-n.X)+4,Mathf.Abs(m.Y-n.Y)+4),C("#595761"));}
                Link(CryptRules.Rooms[1],CryptRules.Rooms[2]);Link(CryptRules.Rooms[1],CryptRules.Rooms[3]);Link(CryptRules.Rooms[2],CryptRules.Rooms[4]);if(run.SecretVisited)Link(CryptRules.Rooms[1],CryptRules.Rooms[5]);Link(CryptRules.Rooms[2],CryptRules.Rooms[6]);
                foreach(var t in CryptRules.Traps){Point q=MapCoord(t);Box(new Rect(q.X-2,q.Y-2,4,4),C("#d29b58"));}
            }else for(int i=0;i<18;i++){float wx=-ForestMap.HalfWidth+i*ForestMap.HalfWidth*2/17;Point q=MapCoord(new Point(wx,run.Map.RouteY(wx)));Box(new Rect(q.X-2,q.Y-2,5,5),C("#797761"));}
            if(run.IsAsh)foreach(var vent in AshRules.Vents){Point q=MapCoord(vent);Box(new Rect(q.X-4,q.Y-4,8,8),C("#f69c4b"));}
            if(run.IsRuins)foreach(var bell in RuinsRules.Bells){Point q=MapCoord(bell);Box(new Rect(q.X-4,q.Y-4,8,8),C("#d3a76b"));}
            if(run.IsWinter)foreach(var ice in WinterRules.Patches){Point q=MapCoord(ice);Box(new Rect(q.X-4,q.Y-4,8,8),C("#86b9c9"));}
            foreach(var site in run.Sites){if(!run.VisibleSite(site,true))continue;Point q=MapCoord(site.Pos);Color c=site.Kind=="nook"?C("#b2c8fa"):site.Kind=="gather"?C("#85edbf"):site.Used?border:site.Kind=="secret"?C("#bd9cdf"):site.Kind=="event"?C("#9cdbca"):site.Kind=="cursed"?C("#d89bef"):site.Kind=="clue"?C("#a9d3e1"):gold;Box(new Rect(q.X-3,q.Y-3,7,7),c);}
            if(run.ValleyContract){
                for(int i=1;i<=5;i++){
                    if(run.Beaten(i)||run.Guardian?.Guardian==i||i==4&&run.OpenedChests<2)continue;
                    Point q=MapCoord(ValeGuardians.Sites[i]);
                    Box(new Rect(q.X-5,q.Y-5,11,11),ink);Box(new Rect(q.X-4,q.Y-4,9,9),run.CanChallenge(i)?C("#ed9169"):border);
                }
                // Draw the two quest chests last. One drop anchor is beside the gate.
                foreach(var s in run.Sites)if(s.Kind=="chest"&&!s.Used){
                    Point c=MapCoord(s.Pos);Box(new Rect(c.X-3,c.Y-3,7,7),ink);Box(new Rect(c.X-2,c.Y-2,5,5),gold);
                }
                Point camp=MapCoord(ValeGuardians.Camp);Box(new Rect(camp.X-2,camp.Y-2,5,5),gold);
            }
            foreach(var e in run.Enemies)if(e.Boss){Point q=MapCoord(e.Pos);Box(new Rect(q.X-3,q.Y-3,7,7),C("#d47764"));}
            Point player=MapCoord(run.Pos);Box(new Rect(player.X-3,player.Y-3,7,7),C("#c9edd5"));Label(x+5,y+h-1,w-10,25,"Seed "+run.Seed+(run.IsCrypt?" · Selos "+run.CryptSeals+"/3":" · Ecos "+run.EncountersWon+"/2"),small);
        }
        private void EvidencePanel(){
            var clue=run.PendingClue;if(clue==null)return;
            Box(new Rect(0,0,1280,720),new Color(0,0,0,.85f));Box(new Rect(190,140,900,440),ink);
            Label(220,160,840,57,clue.name,heading);Label(220,223,840,39,clue.source,muted);
            Label(220,267,840,112,clue.desc,body);
            Btn(220,408,840,58,"Registrar no caderno da incursão",0);Btn(220,478,840,58,"Adiar e voltar à caçada",1);
            Label(220,540,840,30,"Registros confirmados somente na vitória ou derrota; abandono descarta.",small);
        }
        private int CouncilCount()=>pendingFaction!=""?2:chronicleTab==0?4:chronicleTab==1?7:9;
        private void CouncilAction(int i){
            if(pendingFaction!=""){if(i==0&&profile.ChooseFaction(pendingFaction)){pendingFaction="";focus=0;}else if(i==1){pendingFaction="";focus=0;}return;}
            if(i<3){chronicleTab=i;focus=i;return;}
            if(chronicleTab==1&&i<6){if(profile.CanWrite&&profile.State.campaign.Stage==1){pendingFaction=data.factions[i-3].id;focus=1;}return;}
            if(chronicleTab==2&&i<8){profile.Build(data.buildings[i-3].id);return;}
            SetPage(ScreenPage.Home);
        }
        private void CouncilPage(){
            var p=profile.State;var q=p.campaign;
            if(pendingFaction!=""){
                var f=CampaignRules.Faction(data,pendingFaction);
                Box(new Rect(65,120,1150,490),panel);Label(86,145,1100,55,"Firmar aliança · "+f.name,heading);
                Label(86,210,1100,80,f.consequence,body);Label(86,300,1100,60,"Patente inicial 1 · "+f.perk,body);
                Label(86,373,1100,68,"Decisão permanente deste perfil. As outras facções continuam no Conselho, mas seus bônus não serão ativos.",muted);
                Btn(86,472,1100,52,"Confirmar aliança definitiva",0,profile.CanWrite);Btn(86,536,1100,52,"Voltar ao Conselho",1);return;
            }
            Btn(65,112,375,48,"Crônica",0);Btn(452,112,375,48,"Conselho",1);Btn(839,112,375,48,"Reconstrução",2);
            if(chronicleTab==0&&q.ruinsCleared){
                Label(65,175,1150,45,data.cinder.name,heading);Label(65,224,1150,43,AshRules.Objective(q),body);
                for(int i=0;i<4;i++){var clue=data.ashClues[i];float x=65+i*291;Box(new Rect(x,278,278,160),panel);Label(x+12,285,254,45,clue.name,body);Label(x+12,333,254,93,Array.IndexOf(q.ashSites,clue.id)>=0?clue.desc:"Vestígio não registrado",small);}
                Label(65,446,1150,42,data.cinder.ashQuest+" · "+q.ashSites.Length+"/4 · 10 marcas + Capa rara",body);
                Label(65,490,1150,42,data.cinder.ashWinQuest+" · "+(q.ashCleared?"Concluída":"Caldeireiro · aguardando conclusão")+" · 18 marcas + Insígnia épica",small);
                Label(65,535,1150,55,q.ashCleared?data.cinder.forgeName+" · "+data.cinder.forgeObjective+" (região futura)":"O Juramento do Sino foi cumprido · retorna com os registros e a inscrição da fornalha.",muted);
            }else if(chronicleTab==0&&q.archiveCleared){
                Label(65,175,1150,48,data.cinder.name,heading);Label(65,230,1150,45,RuinsRules.Objective(q),body);
                Box(new Rect(65,285,558,205),panel);Label(80,298,528,40,data.cinder.quest,body);Label(80,344,528,75,"Guardiões Carcomidos e Umbrais · "+q.ruinsKills+"/12 · prêmio 7 marcas",muted);Label(80,420,528,58,q.ruinsCleared?"Juramento cumprido · relíquia lendária registrada":"Derrota o Sineiro para recuperar a inscrição.",small);
                Box(new Rect(638,285,576,205),panel);Label(654,298,544,40,data.bellStory.title,body);var chosen=Array.Find(data.bellStory.choices,c=>c.id==q.bellChoice);Label(654,344,544,126,chosen==null?"A sineira espera nas ruínas. Uma escolha de memória será consolidada no retorno.":chosen.outcome+" · "+chosen.effect,muted);
                Label(65,512,1150,75,"Próximo: "+data.cinder.nextName+" · "+data.cinder.nextObjective+" (região futura)",muted);
            }else if(chronicleTab==0){
                Label(65,175,1140,45,data.chronicle.name,heading);Label(65,225,1140,41,CampaignRules.Objective(q),body);
                for(int i=0;i<data.clues.Length;i++){var clue=data.clues[i];float x=65+i*387;Box(new Rect(x,278,375,200),panel);Label(x+12,289,350,42,clue.name,body);Label(x+12,334,350,35,q.HasClue(clue.id)?clue.source:"Pista não confirmada",muted);Label(x+12,373,350,95,q.HasClue(clue.id)?clue.desc:"Explora a trilha do Vale e procura os marcos azulados. O caderno guarda o que foi encontrado em cada incursão concluída.",small);}
                Label(65,491,1150,53,q.Stage>=4?(q.winterCache?"Registro do abrigo: as vozes vinham da geleira.":q.heartCleared?"O fragmento abre o caminho para as Catacumbas.":"Segue a inscrição até a Cordilheira. O Conselho aguarda teu relato."):q.Stage==0?"Prêmio único: 7 marcas ao confirmar as três pistas.":q.Stage==1?"Os três relatos chegam ao Conselho. Escolhe quem liderará a investigação.":q.Stage==2?"Cumpre um Eco ou derrota o guardião. Prêmio único de 8 marcas.":"Usa marcas e materiais para reconstruir a vila.",body);
                Label(65,551,1150,48,q.Stage>=4?(q.heartCleared?CryptRules.Objective(q):WinterRules.Objective(q)):"Próxima região · Cordilheira do Inverno · termina a reconstrução inicial",muted);
            }else if(chronicleTab==1){
                Label(65,171,1150,47,q.Stage<1?"O Conselho aguarda os três vestígios da trilha.":q.faction==""?"Uma decisão permanente · três perspectivas sobre as mesmas pistas.":"Aliança confirmada · reputação e patente mudam com teus feitos.",body);
                for(int i=0;i<data.factions.Length;i++){var f=data.factions[i];float x=65+i*387;bool selected=q.faction==f.id;int rep=selected?q.reputation:0;
                    Box(new Rect(x,225,375,345),panel);Box(new Rect(x,225,375,5),C(f.color));Label(x+12,236,350,42,f.name,body);Label(x+12,281,350,30,f.speaker,muted);Label(x+12,318,350,98,f.voice,small);Label(x+12,419,350,42,f.priorities,small);Label(x+12,464,350,40,f.perk,small);
                    Btn(x+12,512,350,46,selected?"Patente "+CampaignRules.Rank(rep)+" · "+rep+"/100":q.faction!=""?"Sem aliança":q.Stage==1?"Ouvir proposta":"Bloqueado",3+i,profile.CanWrite&&q.Stage==1);}
                if(q.faction!=""){var f=CampaignRules.Faction(data,q.faction);Label(65,576,1150,37,f.consequence,small);}
            }else{
                Label(65,171,1150,43,"Marcas "+p.marks+" · "+q.TotalLevels+"/15 níveis · "+(q.vigilProven?"Reconstrução autorizada":"Conclui a Prova da Vigília"),body);
                for(int i=0;i<data.buildings.Length;i++){var b=data.buildings[i];int lvl=q.Level(b.id);var cost=CampaignRules.Quote(data,p,b.id);float y=221+i*72;Box(new Rect(65,y,1150,66),panel);Box(new Rect(65,y,5,66),C(b.color));Label(79,y+7,275,45,b.name+" · "+lvl+"/3",body);Label(365,y+8,405,48,b.desc,small);Btn(790,y+7,414,52,lvl>=3?"Nível máximo":cost.marks+" marcas · "+cost.count+" "+MaterialName(cost.material)+" ("+Arsenal.Quantity(p,cost.material)+")",3+i,profile.CanWrite&&CampaignRules.CanBuild(data,p,b.id));}
            }
            Btn(65,616,1150,46,"Voltar à Pedra do Freixo",CouncilCount()-1);
        }
        private void EncounterPanel(){
            var e=run.PendingEncounter;if(e==null)return;
            Box(new Rect(0,0,1280,720),new Color(0,0,0,.82f));Box(new Rect(190,140,900,440),ink);
            Label(220,160,840,62,e.Def.name,heading);Label(220,230,840,98,e.Def.desc,body);
            Label(220,329,840,58,"Risco: horda adicional · "+e.Def.time+" s · Recompensa: "+e.Def.reward+" marcas, equipamento e essência.",muted);
            Btn(220,403,840,58,"Aceitar o desafio",0);Btn(220,476,840,58,"Recuar",1);
            if(run.NoticeTime>0)Label(220,540,840,30,run.ExplorationNotice,small);
        }
        private void StoryPanel(){
            Box(new Rect(0,0,1280,720),new Color(0,0,0,.82f));Box(new Rect(104,100,1072,520),ink);
            bool story=run.State==RunState.Story;var tale=run.PendingStory;
            Label(130,121,1020,55,story?tale.title:data.secret.site,heading);
            if(story){
                Label(130,180,1020,102,tale.speaker+" · "+tale.text,body);
                for(int i=0;i<tale.choices.Length;i++){
                    var c=tale.choices[i];float x=130+i*510;Box(new Rect(x,292,490,216),panel);
                    Label(x+14,303,462,38,c.title,body);Label(x+14,348,462,68,c.text,muted);Label(x+14,417,462,40,c.effect,small);
                    Btn(x+14,460,462,43,"Confirmar escolha",i,profile.CanWrite);
                }
                Btn(130,524,1000,48,"Recuar · voltar à caçada",2);
            }else{
                Label(130,195,1020,105,data.secret.hint,body);Label(130,320,1020,60,"Dois baús abertos. O guardião oculto pode ser despertado.",body);
                Btn(130,404,1000,60,"Despertar "+data.secret.title,0,profile.CanWrite||profile.State.eclipseDiscovered);
                Btn(130,479,1000,60,"Recuar",1);
            }
            if(profile.Notice!="")Label(130,578,1020,35,profile.Notice,small);
        }
        private void UpgradePanel(){
            Box(new Rect(0,0,1280,720),new Color(0,0,0,.75f));Box(new Rect(145,170,990,380),ink);Label(173,185,920,55,"Escolhe uma melhoria",heading);
            for(int i=0;i<run.Choices.Count;i++){var u=run.Choices[i];float x=173+i*316;Box(new Rect(x,264,300,228),panel);Label(x+12,278,276,37,u.name,body);Label(x+12,338,276,90,u.desc,muted);if(u.req!=null&&u.req.Length>0)Label(x+12,313,276,26,"EVOLUÇÃO · requisitos atendidos",small);Btn(x+12,433,276,44,"Escolher · "+(run.Rank(u.id)+1),i);}
        }
        private void Overlay(){
            Box(new Rect(0,0,1280,720),new Color(0,0,0,.82f));Box(new Rect(275,140,730,440),ink);
            bool pause=page==ScreenPage.Pause;Label(300,162,680,55,pause?"Incursão pausada":abandoned?"Contrato abandonado":run.State==RunState.Won?"Contrato concluído":"Fim da incursão",heading);
            if(!pause){
                Label(300,225,680,112,$"{run.Kills} abates · {Mathf.FloorToInt(run.Time)} s · {run.Reflexes} esquivas perfeitas\n{run.OpenedChests}/2 baús · {run.SecretWins} guardião oculto derrotado\n{(settled?"Relato registrado · "+profile.State.FreePoints(data)+" pontos livres":"Falha ao gravar · progresso ainda não aplicado")}",body);
                Label(300,322,680,58,$"Combos {run.ComboFinishes} · Aparos {run.Parries} · Maior dano: {run.TopSkill}\n"+(abandoned?"Saques descartados (abandono)":$"{run.Loot.Found} achados · {run.Loot.MaterialCount} materiais · {run.Loot.Salvaged} duplicados convertidos"),muted);Label(300,375,680,25,abandoned?"Maestria não registrada":$"Maestria: {run.MasteryXP+(run.State==RunState.Won?8:0)} XP · Ecos {run.EncountersWon}/2 · variantes {run.VariantKills} · +{run.EventMarks} marcas",small);
            }
            if(pause){
                Btn(300,300,680,52,"Continuar",0);
                Btn(300,360,680,52,"Visual · "+(detailed?"Detalhado":"Leve")+" (alternar)",1);
                Btn(300,420,680,52,"Áudio das badaladas · "+(audioOn?"Ligado":"Desligado"),2);
                Btn(300,480,680,52,"Abandonar contrato",3);
            }else{
                Label(300,400,680,36,abandoned?"Crônica: pistas desta incursão descartadas":settled?"Crônica: "+CampaignRules.Objective(profile.State.campaign):"Crônica: progresso pendente de gravação",small);
                Btn(300,444,680,49,settled?"Voltar a Pedra do Freixo":"Tentar gravar novamente",0);
                Btn(300,502,680,49,settled?"Jogar novamente":"Voltar sem gravar o relato",1);
            }
        }
    }
}
