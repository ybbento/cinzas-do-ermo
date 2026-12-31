using System;
using System.Collections.Generic;
using System.IO;
using System.Security.Cryptography;
using System.Text;

namespace Ermo.Production {
    [Serializable] public sealed class ProfileData {
        public string format="ermo.unity.preview";
        public int schema=8,revision,runs,wins,kills,earned=1,marks,secretWins;
        public string pilgrimChoice="",lastOutcome="",lastStory="",lastReport="";
        public bool eclipseDiscovered, duskRecorded;
        public string[] nodes=new string[0],receipts=new string[0];
        public GearEntry[] gear=Arsenal.Starter(); public MaterialAmount[] materials=Arsenal.StarterMaterials();
        public MasteryEntry[] mastery=new MasteryEntry[0]; public MaterialAmount[] supplies=new MaterialAmount[0]; public string oil="",specialization=""; public bool potion,tonic;
        public CampaignProgress campaign=new CampaignProgress();
        public string weapon="blade",armor="leather",charm="ashcharm";
        public ProfileData Copy(){
            var p=(ProfileData)MemberwiseClone();p.nodes=(string[])nodes.Clone();p.receipts=(string[])receipts.Clone();p.gear=Array.ConvertAll(gear,g=>g.Copy());p.materials=Array.ConvertAll(materials,m=>m.Copy());p.mastery=Array.ConvertAll(mastery,m=>m.Copy());p.supplies=Array.ConvertAll(supplies,m=>m.Copy());p.campaign=campaign.Copy();return p;
        }
        public int FreePoints(Content c){
            int spent=0;foreach(var id in nodes){int i=Array.FindIndex(c.talents,t=>t.id==id);if(i>=0)spent+=i%3==2?2:1;}return earned-spent;
        }
        public bool Has(string id)=>Array.IndexOf(nodes,id)>=0;
        public bool Valid(Content c){
            if(format!="ermo.unity.preview"||schema!=8||revision<0||runs<0||wins<0||wins>runs||kills<0||earned<1||marks<0||secretWins<0||nodes==null||receipts==null||receipts.Length>32||pilgrimChoice==null||lastOutcome==null||lastStory==null||lastReport==null)return false;
            if(pilgrimChoice!=""&&Array.Find(c.story.choices,x=>x.id==pilgrimChoice)==null)return false;
            if(lastStory!=""&&lastStory!=pilgrimChoice)return false;
            if(lastOutcome!=""&&lastOutcome!="won"&&lastOutcome!="lost"&&lastOutcome!="abandoned")return false;
            if((eclipseDiscovered||secretWins>0||duskRecorded)&&pilgrimChoice=="")return false;
            if(secretWins>0&&(!eclipseDiscovered||!duskRecorded))return false;
            var seen=new HashSet<string>();foreach(var id in nodes){int i=Array.FindIndex(c.talents,x=>x.id==id);if(i<0||!seen.Add(id)||(i%3!=0&&!Has(c.talents[i-1].id)))return false;}
            seen.Clear();foreach(var id in receipts)if(string.IsNullOrEmpty(id)||id.Length>100||!seen.Add(id))return false;
            return FreePoints(c)>=0&&Arsenal.Valid(c,this)&&AncestralForge.Valid(c,this)&&(!duskRecorded||Arsenal.Get(this,"dusk")!=null)&&CampaignRules.Valid(c,campaign)&&campaign.winterRuns+campaign.cryptRuns+campaign.ruinsRuns+campaign.ashRuns<=runs&&campaign.winterWins+campaign.cryptWins+campaign.ruinsWins+campaign.ashWins<=wins;
        }
    }
    // Dedicated Unity-only file. Checksummed payload, validated schema, atomic replacement, last valid backup.
    // No reference to Godot paths, Firebase, credentials, or legacy profile formats.
    public sealed class ProfileStore {
        const string Magic="ERMO-UNITY-PROFILE/1";
        private readonly string path,legacyPath;private readonly Content data;private readonly Func<ProfileData,string> encode;private readonly Func<string,ProfileData> decode;
        private string fingerprint;private bool recovered,readOnly;
        public ProfileData State{get;private set;}
        public string Notice{get;private set;}="";
        public bool CanWrite=>!readOnly;
        public ProfileStore(string path,Content data,Func<ProfileData,string> encode,Func<string,ProfileData> decode,string legacyPath=null){
            this.path=path;this.legacyPath=legacyPath;this.data=data;this.encode=encode;this.decode=decode;State=new ProfileData();Load();
        }
        private static string Hash(byte[] bytes){using(var sha=SHA256.Create())return BitConverter.ToString(sha.ComputeHash(bytes)).Replace("-","").ToLowerInvariant();}
        private static string FileHash(string p)=>File.Exists(p)?Hash(File.ReadAllBytes(p)):"missing";
        private ProfileData Read(string p,bool migrate=false){
            if(!File.Exists(p))return null;
            try{
                string raw=File.ReadAllText(p,Encoding.UTF8);int i=raw.IndexOf('\n'),j=raw.IndexOf('\n',i+1);
                if(i<0||j<0||raw.Substring(0,i)!=Magic)return null;string payload=raw.Substring(j+1);
                if(raw.Substring(i+1,j-i-1)!=Hash(Encoding.UTF8.GetBytes(payload)))return null;
                var result=decode(payload);
                if(result==null)return null;
                if(migrate){
                    if(result.schema!=1&&result.schema!=2&&result.schema!=3&&result.schema!=4&&result.schema!=5&&result.schema!=6&&result.schema!=7)return null;
                    if(result.schema<=2){
                    if(result.schema==1){result.gear=Arsenal.Starter();result.materials=Arsenal.StarterMaterials();result.weapon="blade";result.armor="leather";result.charm="ashcharm";if(result.duskRecorded)Arsenal.CreditGear(data,result,new GearEntry{template="dusk",rarity="legendary"});}
                    result.mastery=new MasteryEntry[0];result.supplies=new MaterialAmount[0];result.oil="";result.specialization="";result.potion=false;result.tonic=false;
                    foreach(var g in result.gear){g.affixes=AncestralForge.Roll(data,g.template,g.rarity);g.enchant="";g.enchantLevel=0;}
                    }
                    if(result.schema<4)result.campaign=new CampaignProgress();
                    else if(result.schema==4&&result.campaign!=null){result.campaign.winterKills=0;result.campaign.winterRuns=0;result.campaign.winterWins=0;result.campaign.heartCleared=false;result.campaign.winterCache=false;}
                    if(result.schema<6&&result.campaign!=null){result.campaign.cryptRuns=0;result.campaign.cryptWins=0;result.campaign.archiveCleared=false;result.campaign.archiveCache=false;}
                    if(result.schema<7&&result.campaign!=null){result.campaign.ruinsKills=0;result.campaign.ruinsRuns=0;result.campaign.ruinsWins=0;result.campaign.ruinsCleared=false;result.campaign.bellChoice="";}
                    if(result.campaign!=null){result.campaign.ashRuns=0;result.campaign.ashWins=0;result.campaign.ashCleared=false;result.campaign.ashSites=new string[0];}
                    result.schema=8;
                }
                return result.Valid(data)?result:null;
            }catch{return null;}
        }
        private void Load(){
            try{
                fingerprint=FileHash(path);var current=Read(path);if(current!=null){State=current;return;}
                var backup=Read(path+".bak");if(backup!=null){State=backup;recovered=true;Notice="Perfil recuperado da cópia de segurança; original preservado na próxima gravação.";return;}
                if(File.Exists(path)||File.Exists(path+".bak")){readOnly=true;Notice="Perfil inválido sem cópia válida. Progresso bloqueado para preservar os arquivos.";return;}
                if(legacyPath!=null&&(File.Exists(legacyPath)||File.Exists(legacyPath+".bak"))){
                    var legacy=Read(legacyPath,true)??Read(legacyPath+".bak",true);
                    if(legacy==null){readOnly=true;Notice="Perfil anterior inválido; nenhum arquivo substituído.";return;}
                    State=legacy;Notice="Perfil anterior importado em memória. A primeira gravação cria o perfil v7; o original permanece intacto.";
                }
            }catch{readOnly=true;Notice="Não foi possível ler o perfil. Progresso bloqueado.";}
        }
        public bool Commit(Func<ProfileData,bool> edit){
            if(readOnly){Notice="Perfil protegido: nenhuma gravação realizada.";return false;}
            string temp=null;
            try{
                var next=State.Copy();if(!edit(next))return false;
                checked{next.revision++;}
                if(!next.Valid(data)){Notice="Alteração inválida; perfil preservado.";return false;}
                string parent=Path.GetDirectoryName(Path.GetFullPath(path));Directory.CreateDirectory(parent);
                using(var guard=new FileStream(path+".lock",FileMode.OpenOrCreate,FileAccess.ReadWrite,FileShare.None)){
                    if(FileHash(path)!=fingerprint){Notice="Perfil alterado por outra instância; reinicia o jogo para sincronizar.";return false;}
                    string payload=encode(next);string raw=Magic+"\n"+Hash(Encoding.UTF8.GetBytes(payload))+"\n"+payload;
                    temp=path+".tmp."+Guid.NewGuid().ToString("N");
                    byte[] bytes=Encoding.UTF8.GetBytes(raw);
                    using(var f=new FileStream(temp,FileMode.CreateNew,FileAccess.Write,FileShare.None)){f.Write(bytes,0,bytes.Length);f.Flush(true);}
                    if(Read(temp)==null){Notice="Falha de integridade antes de gravar.";return false;}
                    if(File.Exists(path)){
                        string backup=recovered?path+".corrupt."+Guid.NewGuid().ToString("N"):path+".bak";
                        File.Replace(temp,path,backup);
                    }else File.Move(temp,path);
                    fingerprint=Hash(bytes);State=next;recovered=false;Notice="";return true;
                }
            }catch(Exception e){Notice="Não foi possível gravar o perfil ("+e.GetType().Name+"). Alteração não aplicada.";return false;}
            finally{if(temp!=null&&File.Exists(temp))try{File.Delete(temp);}catch{}}
        }
        public bool ChooseFaction(string id)=>Commit(p=>CampaignRules.Choose(data,p,id));
        public bool Build(string id)=>Commit(p=>CampaignRules.Build(data,p,id));
        public bool Learn(int i){
            if(i<0||i>=data.talents.Length)return false;string id=data.talents[i].id;
            return Commit(p=>{int cost=i%3==2?2:1;if(p.Has(id)||p.FreePoints(data)<cost||(i%3!=0&&!p.Has(data.talents[i-1].id)))return false;
                var nodes=new List<string>(p.nodes){id};p.nodes=nodes.ToArray();return true;});
        }
        public bool Respec()=>Commit(p=>{if(p.nodes.Length==0)return false;p.nodes=new string[0];return true;});
        public bool Story(string id)=>Commit(p=>{if(p.pilgrimChoice!=""||Array.Find(data.story.choices,x=>x.id==id)==null)return false;p.pilgrimChoice=id;p.lastStory=id;return true;});
        public bool Discover()=>State.eclipseDiscovered||Commit(p=>{if(p.pilgrimChoice=="")return false;p.eclipseDiscovered=true;return true;});
        public bool Equip(string id)=>Commit(p=>{var item=Arsenal.Get(p,id);if(item==null)return false;var slot=Arsenal.Def(data,id).slot;if(Arsenal.Equipped(p,slot)==id)return false;if(slot=="weapon")p.weapon=id;else if(slot=="armor")p.armor=id;else p.charm=id;return true;});
        public bool Forge(string id)=>Commit(p=>{if(!Arsenal.CanForge(data,p,id))return false;var item=Arsenal.Get(p,id);var q=Arsenal.Cost(data,item);p.marks-=q.marks;Array.Find(p.materials,m=>m.id==q.material).count-=q.count;item.forge++;return true;});
        public bool LearnWeapon(string weapon,string id)=>Commit(p=>{if(!AncestralForge.CanLearn(data,p,weapon,id))return false;var m=AncestralForge.Mastery(p,weapon);var n=Array.Find(AncestralForge.Path(data,weapon).nodes,x=>x.id==id);var list=new List<string>(m.nodes){id};m.nodes=list.ToArray();p.marks-=n.cost;return true;});
        public bool Specialize(string id)=>Commit(p=>{if(p.specialization==id||id==null||id!=""&&(p.earned<3||Array.Find(data.specializations,s=>s.id==id)==null))return false;p.specialization=id;return true;});
        public bool Enchant(string id)=>Commit(p=>{if(!AncestralForge.CanEnchant(data,p,id))return false;var g=Arsenal.Get(p,id);var q=AncestralForge.EnchantCost(data,g);p.marks-=q.marks;Array.Find(p.materials,m=>m.id==q.material).count-=q.count;g.enchant=AncestralForge.EnchantFor(data,id).id;g.enchantLevel++;return true;});
        public bool Reforge(string id)=>Commit(p=>{if(!AncestralForge.CanReforge(data,p,id))return false;p.marks-=4;Array.Find(p.materials,m=>m.id=="essence").count--;AncestralForge.Reforge(data,Arsenal.Get(p,id));return true;});
        public bool Craft(string id)=>Commit(p=>{if(!AncestralForge.CanCraft(data,p,id))return false;var r=Array.Find(data.recipes,x=>x.id==id);foreach(var m in r.cost)Array.Find(p.materials,x=>x.id==m.id).count-=m.count;AncestralForge.SetStock(p,id,AncestralForge.Stock(p,id)+1);return true;});
        public bool SelectSupply(string id)=>Commit(p=>{var r=Array.Find(data.recipes,x=>x.id==id);if(r==null||AncestralForge.Stock(p,id)==0)return false;bool on=!AncestralForge.Selected(p,id);if(r.kind=="oil")p.oil=on?id:"";else if(r.kind=="potion")p.potion=on;else p.tonic=on;return true;});
        public bool BeginRun(out RunSupplies supplies){
            var planned=new RunSupplies{Oil=State.oil,Potion=State.potion,Tonic=State.tonic};supplies=planned;
            if(planned.Oil==""&&!planned.Potion&&!planned.Tonic)return true;
            return Commit(p=>{foreach(var r in data.recipes)if(AncestralForge.Selected(p,r.id)){int n=AncestralForge.Stock(p,r.id);if(n<=0)return false;AncestralForge.SetStock(p,r.id,n-1);if(n==1){if(r.kind=="oil")p.oil="";else if(r.kind=="potion")p.potion=false;else p.tonic=false;}}return true;});
        }
        public bool Settle(string receipt,bool won,bool abandoned,int kills,int seconds,int chests,int secretWins,bool discovered,string story,LootBundle loot=null,string masteryWeapon=null,int masteryXP=0,int eventMarks=0,string[] clues=null,string region="forest",int winterKills=0,bool winterCache=false,int cryptSeals=0,bool archiveCache=false,int ruinsKills=0,string bellChoice="",string[] ashSites=null){
            if(!AshRules.ValidReport(data,ashSites)||region!="ash"&&(ashSites!=null&&ashSites.Length>0||loot!=null&&loot.Gear.Exists(g=>g.template=="ashMantle"||g.template=="ashSigil"))||region=="ash"&&(!AshRules.Open(State.campaign)||chests!=0||secretWins!=0||discovered||clues!=null&&clues.Length!=0))return false;
            if(ruinsKills<0||ruinsKills>kills||bellChoice==null||bellChoice!=""&&!RuinsRules.Choice(bellChoice)||region!="ruins"&&(ruinsKills!=0||bellChoice!=""||loot!=null&&loot.Gear.Exists(g=>g.template=="cinderMantle"||g.template=="cinderHeart"))||region=="ruins"&&(!RuinsRules.Open(State.campaign)||chests!=0||secretWins!=0||discovered||clues!=null&&clues.Length!=0||bellChoice!=""&&State.campaign.bellChoice!=""&&State.campaign.bellChoice!=bellChoice))return false;
            if((region!="crypt"&&loot!=null&&loot.Gear.Exists(g=>g.template=="archiveSeal"||g.template=="archiveVest"))||(region!="forest"&&region!="frost"&&region!="crypt"&&region!="ruins"&&region!="ash")||cryptSeals<0||cryptSeals>3||region!="crypt"&&(cryptSeals!=0||archiveCache)||region=="crypt"&&(!CryptRules.Open(State.campaign)||won&&cryptSeals!=3||eventMarks!=0||chests!=0||secretWins!=0||discovered||clues!=null&&clues.Length!=0)||region!="frost"&&(winterKills!=0||winterCache)||winterKills<0||winterKills>kills||region=="forest"&&(winterKills!=0||winterCache)||region=="frost"&&(!WinterRules.Open(State.campaign)||chests!=0||secretWins!=0||discovered||clues!=null&&clues.Length!=0)||!CampaignRules.ValidReport(data,clues)||eventMarks!=0&&eventMarks!=6&&eventMarks!=10&&eventMarks!=16||masteryXP<0||masteryXP>30||masteryXP>0&&masteryWeapon==null||masteryWeapon!=null&&(AncestralForge.Path(data,masteryWeapon)==null||Arsenal.Get(State,masteryWeapon)==null)||string.IsNullOrEmpty(receipt)||kills<0||seconds<0||chests<0||chests>2||secretWins<0||secretWins>1||won&&abandoned||loot!=null&&!loot.Valid(data))return false;
            if(Array.IndexOf(State.receipts,receipt)>=0)return true; // safe retry, not a second reward
            return Commit(p=>{
                if((discovered||secretWins>0)&&p.pilgrimChoice=="")return false;
                p.lastOutcome=abandoned?"abandoned":won?"won":"lost";p.lastStory=story??"";
                p.lastReport=(region=="ash"?"Ermos de Cinábrio · ":region=="ruins"?"Ruínas do Sino · ":region=="crypt"?"Catacumbas · ":region=="frost"?"Cordilheira · ":"")+seconds+" s · "+kills+" abates · "+chests+" baús · "+secretWins+" guardiões ocultos";
                if(!abandoned){if(masteryWeapon!=null&&Arsenal.Get(p,masteryWeapon)!=null)AncestralForge.CreditMastery(p,masteryWeapon,masteryXP+(won?8:0));p.runs++;if(won)p.wins++;p.kills+=kills;p.earned+=won?2:seconds>=60||kills>=35?1:0;p.marks+=eventMarks+chests*4+secretWins*data.secret.marks+(won?data.ForRegion(region).reward:0);p.secretWins+=secretWins;if(secretWins>0){p.duskRecorded=true;if(loot==null||!loot.Gear.Exists(g=>g.template=="dusk"))Arsenal.CreditGear(data,p,new GearEntry{template="dusk",rarity=p.secretWins==1?"legendary":"epic"});}
                    if(clues!=null||region!="forest")CampaignRules.Settle(data,p,clues??new string[0],won,eventMarks,region);
                    if(region=="frost")WinterRules.Settle(data,p,winterKills,won,winterCache);
                    if(region=="crypt")CryptRules.Settle(data,p,won,archiveCache);
                    if(region=="ruins")RuinsRules.Settle(data,p,ruinsKills,won,bellChoice);
                    if(region=="ash")AshRules.Settle(data,p,ashSites??new string[0],won);
                    if(eventMarks>0)p.lastReport+=" · ecos +"+eventMarks+" marcas";if(loot!=null){foreach(var m in loot.Materials)Arsenal.CreditMaterial(p,m.Key,m.Value);foreach(var g in loot.Gear)Arsenal.CreditGear(data,p,g);p.lastReport+=" · "+loot.Found+" achados, "+loot.MaterialCount+" materiais";}
                }
                p.eclipseDiscovered|=discovered||secretWins>0;
                var list=new List<string>(p.receipts){receipt};if(list.Count>32)list.RemoveAt(0);p.receipts=list.ToArray();return true;
            });
        }
    }
}
