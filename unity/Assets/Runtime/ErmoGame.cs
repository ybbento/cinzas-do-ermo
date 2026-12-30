using System;
using System.Collections.Generic;
using UnityEngine;

namespace Ermo.Production {
    public sealed class ErmoGame : MonoBehaviour {
        private enum ScreenPage { Home, Talents, Bestiary, Run, Pause, Result }
        private ScreenPage page; private Content data; private Run run; private Camera cam;
        private Sprite[] sprites; private Sprite shadow,ring,dot; private SpriteRenderer heroBody,heroShadow,heroRing;
        private SpriteRenderer[] bodies,shadows,warnings,ground,pickups,shots,hazards,effects;
        private Texture2D portrait,freixo,white;
        private GUIStyle heading,body,muted,small; private readonly Color gold=C("#d9bc82"),cream=C("#e8e0cf"),ink=C("#0e1816"),green=C("#5d8c63");
        private readonly Color panel=C("#172620"),border=C("#485f50"); private int focus,bestiaryPage,runNumber,runs,wins,kills,earned=1,points=1;
        private readonly HashSet<string> learned=new HashSet<string>();
        private float accumulator,nextNav; private bool dashQueued,settled; private string error;
        private float scale=1,offsetX,offsetY; private int buttons;
        private static Color C(string html){ColorUtility.TryParseHtmlString(html,out var c);return c;}
        [RuntimeInitializeOnLoadMethod(RuntimeInitializeLoadType.AfterSceneLoad)]
        private static void Boot(){if(FindFirstObjectByType<ErmoGame>()==null)new GameObject("Cinzas do Ermo").AddComponent<ErmoGame>();}
        private void Start(){
            try{
                data=JsonUtility.FromJson<Content>(Resources.Load<TextAsset>("ErmoContent/slice").text);
                if(data==null||data.version!="2.1-unity.0"||data.enemies.Length!=6)throw new InvalidOperationException("Conteúdo de produção inválido.");
                Application.targetFrameRate=60;QualitySettings.vSyncCount=0;
                var existing=Camera.main;if(existing!=null)existing.gameObject.SetActive(false);
                cam=new GameObject("Ermo Camera").AddComponent<Camera>();cam.orthographic=true;cam.orthographicSize=360;cam.backgroundColor=C("#293c2b");cam.allowHDR=false;cam.allowMSAA=false;
                cam.transform.position=new Vector3(0,0,-100);cam.clearFlags=CameraClearFlags.SolidColor;
                var textures=new Dictionary<string,Texture2D>();foreach(var name in new[]{"vigias","criaturas","edrik-kit","terreno"}){
                    var t=Resources.Load<Texture2D>("ErmoContent/"+name);if(t==null)throw new InvalidOperationException("Atlas ausente: "+name);
                    t.filterMode=FilterMode.Point;t.wrapMode=TextureWrapMode.Clamp;textures[name]=t;
                }
                sprites=new Sprite[data.frames.Length];for(int i=0;i<sprites.Length;i++){var f=data.frames[i];var t=textures[f.sheet];sprites[i]=Sprite.Create(t,new Rect(f.x,t.height-f.y-f.h,f.w,f.h),new Vector2(f.cx,1-f.cy),1,0,SpriteMeshType.FullRect);}
                portrait=Resources.Load<Texture2D>("ErmoContent/edrik-portrait");freixo=Resources.Load<Texture2D>("ErmoContent/freixo");white=Texture2D.whiteTexture;
                shadow=Primitive(0);ring=Primitive(1);dot=Primitive(2);
                ground=Pool(15*9,sprites[data.terrainFrame],-300,"Terreno");bodies=Pool(Run.Cap,sprites[36],100,"Criatura");shadows=Pool(Run.Cap,shadow,-100,"Sombra");warnings=Pool(Run.Cap,ring,-200,"Aviso");
                pickups=Pool(400,dot,-80,"Éter");shots=Pool(128,dot,20000,"Orbe");hazards=Pool(64,ring,-190,"Zona");effects=Pool(32,ring,20001,"Habilidade");
                heroBody=NewSprite(sprites[0],100,"Edrik");heroShadow=NewSprite(shadow,-100,"Sombra de Edrik");heroRing=NewSprite(ring,-95,"Identificador");HideWorld();
            }catch(Exception ex){error=ex.Message;Debug.LogException(ex);}
        }
        private Sprite Primitive(int kind){
            int size=kind==2?8:64;var t=new Texture2D(size,size,TextureFormat.RGBA32,false,false){filterMode=FilterMode.Point,wrapMode=TextureWrapMode.Clamp};
            var a=new Color32[size*size];for(int y=0;y<size;y++)for(int x=0;x<size;x++){int dx=2*x+1-size,dy=2*y+1-size,d=dx*dx+dy*dy;
                int alpha=kind==0?(d<=1900?120:d<=3969?50:0):kind==1?(d>=3300&&d<=3969?220:d<=3969?26:0):(d<=size*size?255:0);
                a[x+y*size]=new Color32(255,255,255,(byte)alpha);}
            t.SetPixels32(a);t.Apply(false,true);return Sprite.Create(t,new Rect(0,0,size,size),new Vector2(.5f,.5f),1,0,SpriteMeshType.FullRect);
        }
        private SpriteRenderer NewSprite(Sprite s,int order,string name){var go=new GameObject(name);go.transform.SetParent(transform,false);var r=go.AddComponent<SpriteRenderer>();r.sprite=s;r.sortingOrder=order;r.enabled=false;return r;}
        private SpriteRenderer[] Pool(int count,Sprite s,int order,string name){var rs=new SpriteRenderer[count];for(int i=0;i<count;i++)rs[i]=NewSprite(s,order,name);return rs;}
        private void HideWorld(){foreach(var pool in new[]{ground,bodies,shadows,warnings,pickups,shots,hazards,effects})foreach(var r in pool)r.enabled=false;heroBody.enabled=heroShadow.enabled=heroRing.enabled=false;}
        private void Place(SpriteRenderer r,Point p,float sx,float sy,Color color){r.enabled=true;r.transform.position=new Vector3(p.X,-p.Y,0);r.transform.localScale=new Vector3(sx,sy,1);r.color=color;}
        private void Actor(SpriteRenderer bodyRenderer,SpriteRenderer sh,int f,Point p,float height,bool flip,Color tint){
            var frame=data.frames[f];if(bodyRenderer.sprite!=sprites[f])bodyRenderer.sprite=sprites[f];bodyRenderer.flipX=flip;
            // Pivot and shadow share the same floor contact, even after flip and animation.
            bodyRenderer.sortingOrder=10000+Mathf.RoundToInt(p.Y*4);
            Place(bodyRenderer,p,height/frame.h,height/frame.h,tint);Place(sh,p,Mathf.Max(12,frame.cw*height*1.9f)/64f,8f/64f,C("#0a1212"));
        }
        private void Visuals(){
            if(run==null)return;cam.transform.position=new Vector3(run.Pos.X,-run.Pos.Y,-100);float width=720*cam.aspect;
            float tile=Mathf.Max(160,Mathf.Ceil(width/15/80)*80);
            int gx=Mathf.FloorToInt(run.Pos.X/tile),gy=Mathf.FloorToInt(run.Pos.Y/tile);
            for(int i=0;i<ground.Length;i++)Place(ground[i],new Point((gx+i%15-7)*tile,(gy+i/15-4)*tile),tile/80,tile/80,Color.white);
            for(int i=0;i<bodies.Length;i++){bool active=i<run.Enemies.Count;bodies[i].enabled=shadows[i].enabled=active;warnings[i].enabled=false;if(!active)continue;var e=run.Enemies[i];
                int f=e.Def.frame+(e.Wind>0?3:e.Recover>1.1f?4:e.Stagger>0?0:1+(run.Tick/10+e.Uid)%2);
                Actor(bodies[i],shadows[i],f,e.Pos,e.Def.radius*(e.Boss?2.65f:2.45f),run.Pos.X<e.Pos.X,e.Flash>0?C("#ffd7b5"):Color.white);
                if(e.Wind>0)Place(warnings[i],e.Target,e.AttackRadius/32,e.AttackRadius/32,C("#e98d64"));
            }
            Point dir=run.Animation>0&&run.DashLeft<=0?run.AttackDirection:run.Direction;
            int face=Mathf.Abs(dir.X)>Mathf.Abs(dir.Y)?2:dir.Y<0?1:0;
            int fhero=face*6+(run.DashLeft>0?5:run.Moving?1+run.Tick/9%2:0);
            if(run.Animation>0&&run.DashLeft<=0&&run.ActionPose>=0)fhero=18+face*6+run.ActionPose;
            Actor(heroBody,heroShadow,fhero,run.Pos,96,dir.X<0&&(face==2||run.Animation>0),run.DashLeft>0?C("#c8e9ff"):Color.white);
            Place(heroRing,run.Pos,44f/64,25f/64,run.Shield>0?C("#f1db9c"):C("#9cccac"));
            for(int i=0;i<pickups.Length;i++){pickups[i].enabled=i<run.Pickups.Count;if(pickups[i].enabled)Place(pickups[i],run.Pickups[i].Pos,1,1,C("#91c5bd"));}
            for(int i=0;i<shots.Length;i++){shots[i].enabled=i<run.Shots.Count;if(shots[i].enabled)Place(shots[i],run.Shots[i].Pos,1.6f,1.6f,C("#cbb9ed"));}
            for(int i=0;i<hazards.Length;i++){hazards[i].enabled=i<run.Hazards.Count;if(hazards[i].enabled){var h=run.Hazards[i];Place(hazards[i],h.Pos,h.Radius/32,h.Radius/32,C("#db9dcd"));}}
            for(int i=0;i<effects.Length;i++){effects[i].enabled=i<run.Effects.Count;if(effects[i].enabled){var e=run.Effects[i];var tint=e.Kind=="heal"?green:e.Kind=="salt"?C("#f7ebcc"):gold;tint.a=Mathf.Clamp01(e.Left/e.Total);float r=e.Radius/32*Mathf.Lerp(.6f,1,1-e.Left/e.Total);Place(effects[i],e.Pos,r,r,tint);}}
        }
        private Point Move(){
            float x=Input.GetAxisRaw("Horizontal"),y=-Input.GetAxisRaw("Vertical");
            if(Input.GetKey(KeyCode.A)||Input.GetKey(KeyCode.LeftArrow))x=-1;if(Input.GetKey(KeyCode.D)||Input.GetKey(KeyCode.RightArrow))x=1;
            if(Input.GetKey(KeyCode.W)||Input.GetKey(KeyCode.UpArrow))y=-1;if(Input.GetKey(KeyCode.S)||Input.GetKey(KeyCode.DownArrow))y=1;return new Point(x,y);
        }
        private bool Confirm()=>Input.GetKeyDown(KeyCode.Return)||Input.GetKeyDown(KeyCode.Space)||Input.GetKeyDown(KeyCode.JoystickButton0);
        private bool Back()=>Input.GetKeyDown(KeyCode.Escape)||Input.GetKeyDown(KeyCode.JoystickButton1)||Input.GetKeyDown(KeyCode.JoystickButton7);
        private void SetPage(ScreenPage p){page=p;focus=0;nextNav=Time.unscaledTime+.22f;}
        private void StartRun(){run=new Run(data,1313 + ++runNumber,learned);accumulator=0;dashQueued=false;settled=false;SetPage(ScreenPage.Run);Visuals();}
        private void Camp(){HideWorld();run=null;SetPage(ScreenPage.Home);}
        private void Settle(){if(settled)return;settled=true;runs++;kills+=run.Kills;if(run.State==RunState.Won)wins++;int add=run.State==RunState.Won?2:run.Time>=60||run.Kills>=35?1:0;earned+=add;points+=add;SetPage(ScreenPage.Result);}
        private bool Ready(int i){int cost=i%3==2?2:1;return !learned.Contains(data.talents[i].id)&&points>=cost&&(i%3==0||learned.Contains(data.talents[i-1].id));}
        private void Learn(int i){if(!Ready(i))return;learned.Add(data.talents[i].id);points-=i%3==2?2:1;}
        private int Count(){if(page==ScreenPage.Home)return 3;if(page==ScreenPage.Talents)return 8;if(page==ScreenPage.Bestiary)return 3;if(page==ScreenPage.Pause||page==ScreenPage.Result)return 2;if(page==ScreenPage.Run&&run.State==RunState.Upgrade)return run.Choices.Count;return 0;}
        private void Act(int i){
            switch(page){
                case ScreenPage.Home:if(i==0)StartRun();else if(i==1)SetPage(ScreenPage.Talents);else SetPage(ScreenPage.Bestiary);break;
                case ScreenPage.Talents:if(i<6)Learn(i);else if(i==6){learned.Clear();points=earned;}else SetPage(ScreenPage.Home);break;
                case ScreenPage.Bestiary:if(i==0)bestiaryPage=Math.Max(0,bestiaryPage-1);else if(i==1)bestiaryPage=Math.Min((data.bestiary.Length-1)/6,bestiaryPage+1);else SetPage(ScreenPage.Home);break;
                case ScreenPage.Pause:if(i==0)SetPage(ScreenPage.Run);else Camp();break;
                case ScreenPage.Result:if(i==0)Camp();else StartRun();break;
                case ScreenPage.Run:if(run.State==RunState.Upgrade&&i<run.Choices.Count){run.Choose(run.Choices[i].id);focus=0;}break;
            }
        }
        private void Update(){
            if(error!=null||data==null)return;
            if(page==ScreenPage.Run&&run.State==RunState.Running){
                if(Back()){SetPage(ScreenPage.Pause);return;}
                dashQueued|=Input.GetKeyDown(KeyCode.Space)||Input.GetKeyDown(KeyCode.JoystickButton0);
                accumulator=Mathf.Min(accumulator+Time.unscaledDeltaTime,.1f);Point move=Move();
                while(accumulator>=Run.Dt&&run.State==RunState.Running){run.Step(move,dashQueued);dashQueued=false;accumulator-=Run.Dt;}
                Visuals();if(run.State==RunState.Won||run.State==RunState.Lost)Settle();else if(run.State==RunState.Upgrade){focus=0;accumulator=0;nextNav=Time.unscaledTime+.18f;}return;
            }
            if(Back()){if(page==ScreenPage.Pause)SetPage(ScreenPage.Run);else if(page==ScreenPage.Talents||page==ScreenPage.Bestiary)SetPage(ScreenPage.Home);else if(page==ScreenPage.Result)Camp();return;}
            int n=Count();if(n==0)return;Point axis=Move();
            if(Time.unscaledTime>=nextNav&&(Mathf.Abs(axis.Y)>.5f||Mathf.Abs(axis.X)>.5f)){int d=Mathf.Abs(axis.Y)>.5f?(axis.Y>0?1:-1):(axis.X>0?1:-1);focus=(focus+d+n)%n;nextNav=Time.unscaledTime+.18f;}
            if(Confirm())Act(focus);
        }
        private void Box(Rect r,Color c){GUI.color=c;GUI.DrawTexture(r,white);GUI.color=Color.white;}
        private void Label(float x,float y,float w,float h,string s,GUIStyle style){GUI.Label(new Rect(x,y,w,h),s,style);}
        private void Btn(float x,float y,float w,float h,string label,int i,bool available=true){
            var r=new Rect(x,y,w,h);bool selected=focus==i;Box(r,selected?gold:border);Box(new Rect(x+2,y+2,w-4,h-4),selected?C("#33473a"):panel);
            Label(x+16,y+5,w-32,h-10,label,available?body:muted);
            if(available&&Event.current.type==EventType.MouseDown&&r.Contains(Event.current.mousePosition)){focus=i;Act(i);Event.current.Use();}
        }
        private void OnGUI(){
            if(error!=null){GUI.Label(new Rect(20,20,Screen.width-40,100),"Falha ao iniciar: "+error);return;}if(data==null)return;
            if(heading==null){heading=new GUIStyle(GUI.skin.label){fontSize=36,wordWrap=true,normal={textColor=gold}};body=new GUIStyle(GUI.skin.label){fontSize=22,wordWrap=true,normal={textColor=cream}};muted=new GUIStyle(body){fontSize=18,normal={textColor=C("#a9b5a3")}};small=new GUIStyle(body){fontSize=16};}
            scale=Mathf.Min(Screen.width/1280f,Screen.height/720f);offsetX=(Screen.width-1280*scale)/2;offsetY=(Screen.height-720*scale)/2;
            var old=GUI.matrix;GUI.matrix=Matrix4x4.TRS(new Vector3(offsetX,offsetY,0),Quaternion.identity,new Vector3(scale,scale,1));
            if(page==ScreenPage.Run||page==ScreenPage.Pause||page==ScreenPage.Result){Hud();if(page==ScreenPage.Run&&run.State==RunState.Upgrade)UpgradePanel();if(page==ScreenPage.Pause||page==ScreenPage.Result)Overlay();}else Menu();
            GUI.matrix=old;
        }
        private void Menu(){
            Box(new Rect(0,0,1280,720),ink);if(freixo!=null){GUI.color=new Color(1,1,1,.3f);GUI.DrawTexture(new Rect(0,0,1280,720),freixo,ScaleMode.ScaleAndCrop);GUI.color=Color.white;}
            Box(new Rect(38,32,1204,656),new Color(.035f,.065f,.055f,.91f));
            Label(64,48,1100,55,page==ScreenPage.Home?"Cinzas do Ermo · Pedra do Freixo":page==ScreenPage.Talents?"Talentos · Edrik":"Bestiário do Ermo",heading);
            if(page==ScreenPage.Home){
                if(portrait!=null)GUI.DrawTexture(new Rect(66,120,390,510),portrait,ScaleMode.ScaleToFit);
                Label(486,126,720,52,data.heroName+" · "+data.heroTitle,heading);Label(486,190,720,80,data.heroDesc,body);
                Label(486,285,720,45,data.regionName,heading);Label(486,340,700,76,data.regionDesc,body);
                Btn(486,433,690,63,"Iniciar contrato · Vale das Brumas",0);Btn(486,507,334,58,"Talentos",1);Btn(832,507,344,58,"Bestiário",2);
                Label(486,582,720,64,$"Prévia de produção · {data.version} • {runs} incursões / {wins} vitórias\nOutros vigias e regiões ainda em migração. Progresso somente nesta sessão.",muted);
            }else if(page==ScreenPage.Talents){
                Label(65,105,1100,40,$"{points} pontos livres • {earned} conquistados • dois ramos originais",body);
                for(int i=0;i<6;i++){int branch=i/3,order=i%3;float x=65+branch*590,y=162+order*137;var t=data.talents[i];
                    Box(new Rect(x,y,562,128),panel);Label(x+12,y+6,538,34,t.name,body);Label(x+12,y+39,538,42,t.desc,muted);
                    Btn(x+12,y+83,538,39,learned.Contains(t.id)?"Aprendido":Ready(i)?"Aprender · "+(order==2?2:1)+" ponto(s)":"Bloqueado",i,Ready(i));}
                Btn(65,590,562,56,"Redistribuir",6);Btn(655,590,562,56,"Voltar",7);
            }else{
                int start=bestiaryPage*6;for(int i=0;i<6&&start+i<data.bestiary.Length;i++){var m=data.bestiary[start+i];float x=66+(i%2)*590,y=124+(i/2)*148;Box(new Rect(x,y,562,136),panel);Label(x+14,y+9,530,35,m.name,body);Label(x+14,y+46,530,83,m.desc,muted);}
                Btn(66,590,310,55,"Anterior",0);Btn(390,590,310,55,"Próxima",1);Btn(714,590,500,55,"Voltar",2);
                Label(795,105,420,30,$"{bestiaryPage+1}/{(data.bestiary.Length+5)/6} · catálogo original",small);
            }
            Label(66,653,1140,32,"Setas / analógico: selecionar    Enter / A: confirmar    Esc / B: voltar",small);
        }
        private void Bar(float x,float y,float w,float h,float value,Color fill){Box(new Rect(x,y,w,h),C("#263b31"));Box(new Rect(x,y,w*Mathf.Clamp01(value),h),fill);}
        private void Hud(){
            if(run==null)return;Box(new Rect(0,0,1280,90),new Color(.035f,.065f,.055f,.93f));
            Label(22,8,400,32,$"Edrik    Vida {Mathf.CeilToInt(run.Hp)}/{Mathf.CeilToInt(run.MaxHp)}",body);Bar(22,43,320,11,run.Hp/run.MaxHp,C("#ac6960"));
            Label(22,58,340,28,$"Nível {run.Level} · Elixires {run.Potions} · {run.Kills} abates",small);Bar(360,43,250,10,run.XP/run.XPNeed,C("#82b7ad"));
            string goal=run.Time>=data.duration?"Derrota o Vigia do Breu":$"Guardião em {Mathf.CeilToInt(data.duration-run.Time)} s";
            Label(380,8,620,32,goal,body);Label(635,43,400,32,$"Bravura {run.Bravery}/6  ·  Esquiva {(run.DashClock<=0?"pronta":run.DashClock.ToString("0.0")+"s")}",small);
            float x=1160;for(int i=0;i<6;i++)Box(new Rect(x+i*14,16,10,19),i<run.Bravery?gold:border);
            foreach(var e in run.Enemies)if(e.Boss){Label(420,96,450,28,e.Def.name+" · fase "+e.Phase,body);Bar(420,129,440,12,e.Hp/e.MaxHp,C("#ac6960"));break;}
            Box(new Rect(0,686,1280,34),new Color(.035f,.065f,.055f,.75f));Label(18,689,1250,28,"WASD / setas / analógico · Espaço / A: esquiva · Esc / B: pausa · habilidades automáticas",small);
        }
        private void UpgradePanel(){
            Box(new Rect(0,0,1280,720),new Color(0,0,0,.75f));Box(new Rect(145,170,990,380),ink);Label(173,185,920,55,"Escolhe uma melhoria",heading);
            for(int i=0;i<run.Choices.Count;i++){var u=run.Choices[i];float x=173+i*316;Box(new Rect(x,264,300,228),panel);Label(x+12,278,276,52,u.name,body);Label(x+12,338,276,90,u.desc,muted);Btn(x+12,433,276,44,"Escolher · "+(run.Rank(u.id)+1),i);}
        }
        private void Overlay(){
            Box(new Rect(0,0,1280,720),new Color(0,0,0,.78f));Box(new Rect(334,181,612,360),ink);
            bool pause=page==ScreenPage.Pause;Label(360,210,560,65,pause?"Incursão pausada":run.State==RunState.Won?"Contrato concluído":"Fim da incursão",heading);
            if(!pause)Label(360,282,560,110,$"{run.Kills} abates · {Mathf.FloorToInt(run.Time)}s sobrevividos\n{run.Reflexes} esquivas perfeitas · {run.Breaks} rupturas\nRelato de sessão · {points} pontos livres",body);
            Btn(360,398,560,52,pause?"Continuar":"Voltar a Pedra do Freixo",0);Btn(360,462,560,52,pause?"Abandonar contrato":"Jogar novamente",1);
        }
    }
}
