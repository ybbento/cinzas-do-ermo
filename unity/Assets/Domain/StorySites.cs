using System;

namespace Ermo.Production {
    [Serializable] public sealed class StoryStats { public float maxhp,damage,heal,runePower; }
    [Serializable] public sealed class StoryChoice { public string id,title,text,effect,outcome;public StoryStats stats; }
    [Serializable] public sealed class StoryDef { public string id,contract,title,speaker,text;public StoryChoice[] choices; }
    [Serializable] public sealed class SecretDef { public string id,contract,story,title,site,hint,reward,color;public int marks; }
    public sealed class Site {
        public int FindIndex=-1; public string Id,Kind;public Point Pos;public bool Used; public string EventId="";
        public Site(string id,string kind,Point pos){Id=id;Kind=kind;Pos=pos;}
    }
}
