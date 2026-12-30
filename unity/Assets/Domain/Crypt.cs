using System;
using System.Collections.Generic;
namespace Ermo.Production {
    // Seven authored chambers, linked by wide traversable corridors. Layout and floor art use the same rectangles.
    public static class CryptRules {
        public const int SealGoal=3,CacheReward=5;
        public const float TrapRadius=82,TrapTrigger=65,TrapWind=.95f,TrapCooldown=8,CurseRadius=64;
        public static readonly Point[] Rooms={new Point(0,0),new Point(-1160,0),new Point(1160,0),new Point(-1160,-810),new Point(1160,-810),new Point(-1160,810),new Point(1160,810)};
        public static readonly Point[] Seals={Rooms[1],Rooms[3],Rooms[4]};
        public static readonly Point[] Traps={new Point(-860,100),new Point(-1160,-405),new Point(1160,-405),new Point(1160,405)};
        public static readonly Point Cache=Rooms[5],BossRoom=Rooms[6];
        public static readonly string[] LootPool={"runeaxe","fang","mace","mantle","bellcharm","archiveVest","archiveSeal"};
        public static readonly string[] GuardIds={"boneguard","scribe","shade","husk","knight","boneguard"};
        public static bool Open(CampaignProgress q)=>q.heartCleared;
        public static string Objective(CampaignProgress q)=>!Open(q)?"Derrota o Coração da Geleira":q.archiveCleared?"O Eco sob as Neves · crônica concluída":"O arquivo dos mortos · rompe três selos e derrota o Arquivista";
        public static bool InRect(Point p,float x,float y,float hw,float hh)=>Math.Abs(p.X-x)<=hw&&Math.Abs(p.Y-y)<=hh;
        public static bool Floor(Point p){
            foreach(var room in Rooms)if(InRect(p,room.X,room.Y,445,300))return true;
            return InRect(p,0,0,1160,115)||InRect(p,-1160,0,115,810)||InRect(p,1160,0,115,810);
        }
        public static bool Free(Point p,float r){
            return Floor(p)&&Floor(new Point(p.X-r,p.Y-r))&&Floor(new Point(p.X+r,p.Y-r))&&Floor(new Point(p.X-r,p.Y+r))&&Floor(new Point(p.X+r,p.Y+r));
        }
        public static int Room(Point p){for(int i=0;i<Rooms.Length;i++)if(InRect(p,Rooms[i].X,Rooms[i].Y,445,300))return i;return -1;}
        public static string Sector(Point p){int i=Room(p);return i<0?"Corredores do ossário":new[]{"Vestíbulo","Câmara do Nome","Galeria das Cinzas","Câmara da Memória","Câmara da Vigília","Nicho dos Esquecidos","Arquivo dos Ossos"}[i];}
        // Route toward the central spine, then along the correct branch. Only used when direct LOS is blocked.
        public static Point Waypoint(Point from,Point to){
            int a=Room(from),b=Room(to);
            if(a==b&&a>=0)return to;
            if(Math.Abs(from.Y)>105){if(Math.Abs(from.X)>1060&&Math.Abs(from.X)<1260)return new Point(Math.Abs(from.Y)<=145&&Math.Abs(to.Y)<105?from.X:from.X<0?-1160:1160,0);return new Point(from.X<0?-1160:1160,from.Y);}
            if(Math.Abs(to.Y)>105){float x=to.X<0?-1160:1160;if(Math.Abs(from.X-x)>70)return new Point(x,0);return new Point(x,to.Y);}
            return to;
        }
        public static Point GuardPosition(Point center,int i)=>center+new Point(195,0).Rotate(i*1.04719755f);
        public static Point BoneRune(Point target,Point aim,int i)=>target+aim.Rotate(i*2.0943951f+1.04719755f)*110;
        public const float BoneRadius=66;
        public static bool ContentValid(Content c){
            return c.crypt!=null&&c.crypt.id=="crypt"&&c.crypt.duration==0&&c.crypt.reward==19&&c.crypt.bossId=="cryptwarden"&&c.chronicle.archiveReward==22&&c.archiveCache!=null&&Array.Exists(c.props,p=>p.id==c.archiveCache.prop)&&Array.TrueForAll(GuardIds,id=>Array.Exists(c.enemies,e=>e.id==id))&&Array.TrueForAll(LootPool,id=>Arsenal.Def(c,id)!=null);
        }
        public static void Settle(Content c,ProfileData p,bool won,bool cache){
            var q=p.campaign;q.cryptRuns++;if(won){q.cryptWins++;if(!q.archiveCleared){q.archiveCleared=true;p.marks+=c.chronicle.archiveReward;Arsenal.CreditGear(c,p,new GearEntry{template="archiveSeal",rarity="legendary"});p.lastReport+=" · Arquivo concluído +22 marcas e Selo do Arquivista lendário";}}
            if(cache&&!q.archiveCache){q.archiveCache=true;p.marks+=CacheReward;Arsenal.CreditGear(c,p,new GearEntry{template="archiveVest",rarity="epic"});p.lastReport+=" · Nicho dos esquecidos +5 marcas e Veste do Inventário épica";}
        }
    }
}
