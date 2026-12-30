using System;
using System.Collections.Generic;
using System.IO;
using System.Security.Cryptography;
using System.Text;

namespace Ermo.Production {
    [Serializable] public sealed class ProfileData {
        public string format="ermo.unity.preview";
        public int schema=2,revision,runs,wins,kills,earned=1,marks,secretWins;
        public string pilgrimChoice="",lastOutcome="",lastStory="",lastReport="";
        public bool eclipseDiscovered, duskRecorded;
        public string[] nodes=new string[0],receipts=new string[0];
        public GearEntry[] gear=Arsenal.Starter(); public MaterialAmount[] materials=Arsenal.StarterMaterials();
        public string weapon="blade",armor="leather",charm="ashcharm";
        public ProfileData Copy(){
            var p=(ProfileData)MemberwiseClone();p.nodes=(string[])nodes.Clone();p.receipts=(string[])receipts.Clone();p.gear=Array.ConvertAll(gear,g=>g.Copy());p.materials=Array.ConvertAll(materials,m=>m.Copy());return p;
        }
        public int FreePoints(Content c){
            int spent=0;foreach(var id in nodes){int i=Array.FindIndex(c.talents,t=>t.id==id);if(i>=0)spent+=i%3==2?2:1;}return earned-spent;
        }
        public bool Has(string id)=>Array.IndexOf(nodes,id)>=0;
        public bool Valid(Content c){
            if(format!="ermo.unity.preview"||schema!=2||revision<0||runs<0||wins<0||wins>runs||kills<0||earned<1||marks<0||secretWins<0||nodes==null||receipts==null||receipts.Length>32||pilgrimChoice==null||lastOutcome==null||lastStory==null||lastReport==null)return false;
            if(pilgrimChoice!=""&&Array.Find(c.story.choices,x=>x.id==pilgrimChoice)==null)return false;
            if(lastStory!=""&&lastStory!=pilgrimChoice)return false;
            if(lastOutcome!=""&&lastOutcome!="won"&&lastOutcome!="lost"&&lastOutcome!="abandoned")return false;
            if((eclipseDiscovered||secretWins>0||duskRecorded)&&pilgrimChoice=="")return false;
            if(secretWins>0&&(!eclipseDiscovered||!duskRecorded))return false;
            var seen=new HashSet<string>();foreach(var id in nodes){int i=Array.FindIndex(c.talents,x=>x.id==id);if(i<0||!seen.Add(id)||(i%3!=0&&!Has(c.talents[i-1].id)))return false;}
            seen.Clear();foreach(var id in receipts)if(string.IsNullOrEmpty(id)||id.Length>100||!seen.Add(id))return false;
            return FreePoints(c)>=0&&Arsenal.Valid(c,this)&&(!duskRecorded||Arsenal.Get(this,"dusk")!=null);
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
                if(migrate){if(result.schema!=1)return null;result.schema=2;result.gear=Arsenal.Starter();result.materials=Arsenal.StarterMaterials();result.weapon="blade";result.armor="leather";result.charm="ashcharm";if(result.duskRecorded)Arsenal.CreditGear(data,result,new GearEntry{template="dusk",rarity="legendary"});}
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
                    State=legacy;Notice="Perfil anterior importado em memória. A primeira gravação cria o perfil v2; o original permanece intacto.";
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
        public bool Settle(string receipt,bool won,bool abandoned,int kills,int seconds,int chests,int secretWins,bool discovered,string story,LootBundle loot=null){
            if(string.IsNullOrEmpty(receipt)||kills<0||seconds<0||chests<0||chests>2||secretWins<0||secretWins>1||won&&abandoned||loot!=null&&!loot.Valid(data))return false;
            if(Array.IndexOf(State.receipts,receipt)>=0)return true; // safe retry, not a second reward
            return Commit(p=>{
                if((discovered||secretWins>0)&&p.pilgrimChoice=="")return false;
                p.lastOutcome=abandoned?"abandoned":won?"won":"lost";p.lastStory=story??"";
                p.lastReport=seconds+" s · "+kills+" abates · "+chests+" baús · "+secretWins+" guardiões ocultos";
                if(!abandoned){p.runs++;if(won)p.wins++;p.kills+=kills;p.earned+=won?2:seconds>=60||kills>=35?1:0;p.marks+=chests*4+secretWins*data.secret.marks+(won?data.reward:0);p.secretWins+=secretWins;if(secretWins>0){p.duskRecorded=true;if(loot==null||!loot.Gear.Exists(g=>g.template=="dusk"))Arsenal.CreditGear(data,p,new GearEntry{template="dusk",rarity=p.secretWins==1?"legendary":"epic"});}
                    if(loot!=null){foreach(var m in loot.Materials)Arsenal.CreditMaterial(p,m.Key,m.Value);foreach(var g in loot.Gear)Arsenal.CreditGear(data,p,g);p.lastReport+=" · "+loot.Found+" achados, "+loot.MaterialCount+" materiais";}
                }
                p.eclipseDiscovered|=discovered||secretWins>0;
                var list=new List<string>(p.receipts){receipt};if(list.Count>32)list.RemoveAt(0);p.receipts=list.ToArray();return true;
            });
        }
    }
}
