// Edrik / Guardião de Fronteira, approved 31 December 2026. Original pixel poses.
const colors={
 o:'151824',k:'24232e',d:'33313b',e:'4b3a3c',l:'764936',m:'a66a42',n:'d99859',
 T:'18313c',t:'1e4953',u:'29636a',v:'438788',w:'75ae9e',a:'b0d1ba',
 q:'2d3b51',r:'465b70',s:'6c8699',b:'9db7c0',c:'d4e5dd',f:'fff6cf',
 R:'5c2330',S:'9f342a',U:'d25430',V:'ff8744',Y:'ffcb6c',z:'995d32',g:'db9642',h:'ffe093',
 i:'643838',j:'a46246',p:'db9561',y:'ffc280'
};
const rgba={};for(let [k,v]of Object.entries(colors))rgba[k]=parseInt(v+'ff',16);
const rnd=Math.round,rad=Math.PI/180;
class Art{
 constructor(pad){this.pad=pad;this.size=96+2*pad;this.im={data:Buffer.alloc(this.size*this.size*4)};this.err=0}
 P(x,y,c){x=rnd(x)+this.pad;y=rnd(y)+this.pad;if(x<0||x>=this.size||y<0||y>=this.size){this.err++;return}this.im.data.writeUInt32BE(rgba[c],(x+y*this.size)*4)}
 line(c,x,y,u,v,width=1){let n=Math.max(Math.abs(x-u),Math.abs(y-v),1);for(let i=0;i<=Math.ceil(n);i++){let t=Math.min(i/n,1);for(let dx=-Math.floor((width-1)/2);dx<=width/2;dx++)for(let dy=-Math.floor((width-1)/2);dy<=width/2;dy++)if(Math.hypot(dx,dy)<width*.6+.16)this.P(x+t*(u-x)+dx,y+t*(v-y),c)}}
 poly(c,ps){let min=Math.min(...ps.map(p=>p[1])),max=Math.max(...ps.map(p=>p[1]));for(let y=Math.floor(min);y<=Math.ceil(max);y++){let hits=[];for(let i=0;i<ps.length;i++){let [x0,y0]=ps[i],[x1,y1]=ps[(i+1)%ps.length];if((y0>y)!=(y1>y))hits.push(x0+(y-y0)*(x1-x0)/(y1-y0))}hits.sort((a,b)=>a-b);for(let j=0;j+1<hits.length;j+=2)for(let x=rnd(hits[j]);x<=rnd(hits[j+1]);x++)this.P(x,y,c)}this.path(c,ps.concat([ps[0]]))}
 path(c,p,w=1){for(let i=1;i<p.length;i++)this.line(c,...p[i-1],...p[i],w)}
 at(x=0,y=0,sign=1){let pts=v=>Array.from({length:v.length/2},(_,i)=>[rnd(x+sign*v[i*2]),rnd(y+v[i*2+1])]);let p=(c,...v)=>this.poly(c,pts(v)),l=(c,...v)=>this.path(c,pts(v)),j=(c,...v)=>{p(c,...v);this.path('o',pts(v.concat(v.slice(0,2))))},dot=(c,a,b)=>this.P(x+a*sign,y+b,c);return [j,p,l,dot]}
 finish(){let a=this.im.data,b=Buffer.from(a);let W=this.size;for(let y=0;y<W;y++)for(let x=0;x<W;x++){let i=(y*W+x)*4;if(!b[i+3]&&[i-W*4,i+W*4,i-4,i+4].some(k=>b[k+3]===255))a.writeUInt32BE(rgba.o,i)}return this.im}
}
const actions={idle:[180,140,180,160,160,180],walk:Array(8).fill(90),dash:[50,50,60,70,60,60],cut1:[40,40,60,80,50,50],cut2:[40,40,60,80,50,50],cleave:[40,40,60,80,50,50],lunge:[70,60,60,80,100,110],ward:[50,50,70,70,60,60,50,50],oath:[80,80,60,80,70,70,70,70]};
const names=Object.keys(actions),weapons=['blade','sabre','runeaxe','fang','spear','greatsword','mace'];
// x and y shift of shoulders, sword hand relative to chest, blade angle,
// outward plant, cloak drag, off-hand lift
const curves={
 dash:[[-3,5,14,13,29,3,1,0],[6,10,9,13,154,7,6,5],[11,12,4,11,171,11,15,7],[12,13,2,10,178,12,17,9],[7,9,10,10,142,9,12,6],[2,4,15,13,62,4,7,2]],
 cut1:[[-3,2,12,2,-78,1,1,2],[-5,3,8,-6,-128,3,4,6],[4,2,13,-2,-40,5,5,8],[6,5,15,9,14,5,7,7],[2,6,0,15,148,4,9,3],[0,2,10,15,81,1,3,1]],
 cut2:[[-3,2,8,11,-28,2,2,4],[-5,3,1,8,-14,3,5,7],[5,5,15,6,-8,7,6,8],[9,6,17,5,-4,9,9,9],[5,5,13,9,4,5,6,5],[0,2,14,12,42,2,3,3]],
 cleave:[[-4,4,0,11,167,2,0,5],[-6,5,-9,8,189,5,4,7],[1,6,-2,5,-133,6,7,9],[6,3,16,6,-8,7,12,9],[3,4,10,13,48,5,9,4],[0,2,12,13,80,1,6,1]],
 lunge:[[-3,3,9,1,-89,1,2,4],[-5,5,3,-7,-119,3,5,9],[5,6,14,1,-35,7,6,8],[11,10,15,12,13,11,13,9],[6,8,14,16,24,7,9,5],[1,4,13,16,46,3,4,2]],
 ward:[[-2,1,10,10,-41,1,2,4],[-2,4,6,7,-65,2,3,7],[0,3,10,10,-84,4,5,10],[0,2,10,9,-85,5,9,12],[0,2,9,10,-79,4,7,10],[0,3,9,10,-55,2,4,5],[0,1,11,11,-20,1,3,2],[0,0,13,13,25,0,1,1]],
 oath:[[0,3,8,10,-44,2,1,4],[-2,6,3,8,-70,4,3,10],[-2,0,8,-3,-87,4,7,9],[0,-2,15,-9,-77,5,11,12],[1,-1,15,-8,-75,5,14,11],[0,1,11,-1,-68,4,11,9],[0,3,8,8,-48,3,7,7],[0,2,14,11,20,1,4,2]]
};
function draw(face,key,i,weapon='blade',pad=0){
 let A=new Art(pad),side=face===2,back=face===1,walk=key==='walk',dash=key==='dash',idle=key==='idle',sw=walk?[0,4,6,4,0,-4,-6,-4][i]:0;
 let [dx,dy,hx,hy,angle,plant,drag,lift]=idle?[0,[0,-1,-1,0,1,1][i],side?10:14,14,[61,59,57,58,60,62][i],0,[0,1,2,2,1,0][i],0]:walk?[side?3:0,[1,0,-2,-1,1,0,-2,-1][i],(side?9:14)+rnd(sw*(side?1:.26)),13-Math.abs(sw)/3,56-sw*2,0,[4,6,8,6,5,4,3,3][i],-sw/2]:curves[key][i];
 if(!side&&!idle&&!walk)dx=rnd(dx*.67);
 let x=48+dx,y=37+dy,hip=48+rnd(dx*.42),waist=55+rnd(dy*.5),h=x+(side?3:1)+rnd(dx*.25),v=y-23, bs=back?-1:1;
 let swing=walk?[-9,-5,0,5,9,5,0,-5][i]:0, swingY=walk?[0,0,0,0,0,-4,-7,-4][i]:0;
 let foots=[0,1].map(t=>{let s=t?1:-1;return [walk?48+(side?s*swing:s*7+Math.round(sw/3)):48+s*((side?10:9)+plant),86+(walk?(side?(t?swingY:[0,-4,-7,-4,0,0,0,0][i]):Math.min(0,(t?swing:-swing)*.72)):0)]});
 function cloak(){
  let [J,P,L,D]=A.at(x,y),x0=Math.max(4-x,-27-(side?5:0)-drag),edge=34-Math.round(drag*.8)-Math.round(dy*.6),stretch=side?0:14;
  J('T',-10,-8,7,-7,stretch+1,16,stretch+3,edge-1,stretch,edge-3,stretch-2,edge+2,stretch-8,edge,stretch-10,edge+4,-7,edge+2,-15,edge+5,-15,edge+1,x0+4,edge+5,x0+7,edge,x0-1,edge+1,x0+4,edge-6,x0-1,edge-5,-17,8);
  P('R',-7,1,x0+4,edge-6,x0+1,edge,-16,edge-4,-18,edge+1,-9,edge-2,4,edge-2,3,6);
  P('S',-10,6,x0+4,edge-5,x0+1,edge,-19,edge-7,-21,edge,-12,edge-4);
  P('U',-13,9,x0+5,edge-5,x0+1,edge-2,-19,edge-10,-22,edge-4);
  L('V',x0+3,edge-3,x0+9,edge-8,-17,13);
  P('t',-11,-7,-4,1,-11,13,x0+3,edge-7,x0+7,edge-13,x0+2,edge-10,-19,8);
  P('u',-13,-4,-9,1,-17,14,x0+5,edge-10,-20,10);
  L('v',-14,-2,-19,10,x0+6,edge-12);L('w',-14,-3,-18,6);
  if(back){
    J('t',-12,-6,8,-5,14,7,18,edge,12,edge-3,12,edge+1,5,edge-1,1,edge+3,-6,edge,-13,edge+3,-12,edge-2,x0+10,edge+2,x0+13,edge-3,x0+9,edge-1,-17,8);
    P('u',-11,-4,9,-4,13,9,9,5,11,edge-4,3,16,-1,edge-2,-5,edge-5,-3,11,-16,edge-3,-12,edge-15,-18,edge-9);
    P('v',-10,-4,-3,2,-9,15,-18,edge-10,-12,8);P('T',-9,0,8,0,4,7,-5,10);
    L('w',-13,3,-16,15,-20,edge-6);L('v',1,10,0,edge-5);L('T',7,11,12,edge-4);
    L('v',-14,edge-1,-8,edge-4,-2,edge-2,5,edge-5,11,edge-4);
  }
 }
 function leg(t){
  let [fx,fy]=foots[t];fx=rnd(fx);fy=rnd(fy);let knee=rnd((fx+hip+(t?5:-5))/2)+(side?4:t?1:-1),ky=rnd((waist+fy)/2)+1;
  let start=[hip+(t?5:-5),waist],end=[fx,fy-5]; A.path('o',[start,[knee,ky],end],10);A.path(t?'e':'d',[start,[knee,ky],end],8);
  A.path('k',[[start[0]-2,start[1]],[knee-2,ky+1],[fx-2,fy-3]],3);
  let [J,P,L]=A.at(fx,fy,side||t?1:-1);
  J('d',-4,-11,3,-12,3,-6,7,-3,7,-1,5,0,-5,0,-5,-3,-4,-5);P('e',-3,-8,1,-9,2,-4,5,-2,-2,-3);
  L('m',-3,-7,2,-7);L('r',2,-4,6,-3,6,-2);L('s',4,-3,5,-3);L('o',-4,-1,6,-1);
  let kk=knee-fx,dy=ky-fy; [J,P,L]=A.at(knee,ky);
  J(t?'r':'q',-5,-3,2,-4,5,-2,3,2,-kk+2,-dy-7,-kk-3,-dy-8,-4,2);
  P(t?'s':'r',-4,-2,1,-3,0,0,-kk-2,-dy-8);L(t?'c':'b',-4,-2,0,-3,2,-3);L('q',-3,1,2,0);
 }
 if(!back)cloak();leg(0);leg(1);
 // split gambeson, breastplate and belt
 {let [J,P,L,D]=A.at(hip,waist);
 J('e',-9,-4,9,-4,13,10,8,12,5,11,2,7,-1,13,-8,15,-14,10);
 P('l',-8,0,-3,1,-6,11,-12,9);P('k',-3,0,1,1,0,11,-6,13);P('l',4,0,8,0,11,9,8,10);
 L('m',-9,2,-12,9,-8,11);L('S',0,0,-3,9,-1,12);L('g',6,5,8,9);
 }
 let [J,P,L,D]=A.at(x,y),bh=hip-x,bv=waist-y;
 J('q',-11,-4,10,-4,12,4,bh+8,bv,bh-8,bv,-12,6);
 P('r',-9,-3,7,-2,10,5,bh+5,bv-2,bh-5,bv-2,-8,10);
 P('s',-8,0,3,-3,7,2,2,9,bh-5,bv-4,-8,6);
 P('b',-7,1,3,0,-1,5,-6,7);L('c',-6,3,-2,2);L('b',6,1,7,5,4,9);
 L('q',-6,8,0,11,7,8);L('s',-5,10,0,12,6,10);
 A.line('o',x+8,y-2,hip-7,waist-2,5);A.line('l',x+8,y-2,hip-7,waist-2,3);A.line('m',x+6,y-1,hip-7,waist-3);
 L('h',0,5,2,4);D('g',3,5);
 {let [J,P,L]=A.at(hip,waist);
 J('l',-10,-3,9,-3,10,1,-9,2);L('m',-8,-2,7,-2);J('g',-2,-3,3,-3,3,1,-2,1);L('h',-1,-2,2,-2);L('e',0,-1,1,-1);J('l',-10,-2,-6,-2,-5,4,-10,4);L('m',-9,0,-6,0)}
 if(side&&idle){hy+=3;hx+=2;angle-=12}if(back){angle=180-angle;hx=-hx}let hand=[rnd(x+hx),rnd(y+hy)],off=[rnd(x-(back?-15:side?9:15)-(walk?sw*.65:0)),rnd(y+15-lift)];
 if(key==='ward'||key==='oath')off=[x+(back?6:-6),y+14-lift];
 function arm(t){
  let [ex,ey]=t?hand:off,ax=x+(t?11:-10)*(back?-1:1),ay=y-1,elx=rnd((ex+ax)/2+(t?3:-3)*(back?-1:1)),ely=Math.min(ay+13,rnd((ay+ey)/2)+4);
  let path=[[ax,ay],[elx,ely],[ex,ey]];
  A.path('o',path,9);A.path('e',path,7);A.path('l',[[ax-2,ay],[elx-2,ely]],2);
  A.line('q',elx,ely,ex,ey,6);A.line('s',elx-1,ely-1,ex-1,ey-1,3);A.line('b',elx-2,ely-2,ex-2,ey-2,1);
  let [J,P,L]=A.at(ex,ey);J('e',-3,-3,2,-3,3,-1,3,2,1,3,-2,3,-4,1);L('m',-2,-2,1,-2,2,0);L('l',-2,0,1,1);
 }
 arm(0);arm(1);if(side){let [J,P,L]=A.at(x,y);J("T",-10,-5,2,-5,7,-3,-4,12,-8,23,-16,33,-17,30,-22,32,-18,20,-14,5);P("t",-7,-4,5,-3,-5,10,-13,26,-18,28,-14,15);P("u",-7,1,-2,3,-11,19,-17,24);L("v",-12,7,-15,17,-17,20);L("w",1,-1,-6,10,-10,20,-16,28)}
 if(back)cloak();
 {let [J,P,L,D]=A.at(x,y,back?-1:1);
 // Ridged pauldron, cowl, two tails of wool
 for(let i=2;i>=0;i--){
  let [J,P,L,D]=A.at(x+(back?-1:1)*(10+i),y-7+i*4,back?-1:1);
  J('q',-6,0,-1,-4,3,-4,7,-1,9,4,4,2,0,3,-5,5);
  P(i?'r':'s',-5,0,-1,-3,3,-3,6,0,7,2,3,0,0,1,-4,3);
  L(i?'b':'c',-4,0,0,-3,3,-3,5,-1);L(i?'s':'b',0,2,4,1,7,3);D('h',5,0);
 }
 J('T',-12,-8,4,-8,10,-5,0,2,-9,5,-19,6,-16,0);
 P('t',-11,-7,9,-6,3,-2,-9,3,-16,3,-15,-1);
 P('u',-11,-6,4,-5,-9,0,-15,2);L('v',-15,1,-12,-3,-8,-5);
 L('w',-16,4,-8,2,-2,0,4,-3);
 J('R',-9,-7,4,-9,9,-6,1,-2,-7,-3);L('U',-8,-6,-3,-5,5,-7);L('V',-4,-4,-1,-4);
 let tx=Math.max(3,x-32-drag),ty=y+6-Math.min(13,drag)+(idle?[0,-1,-2,-1,0,1][i]:walk?rnd(swing/4):0);
 if(!back){
  A.poly('R',[[x-9,y-6],[x-19,y+1],[tx+5,ty-3],[tx-1,ty],[tx+6,ty],[x-20,y+5],[x-10,y-1]]);
  A.poly('U',[[x-10,y-5],[x-18,y+1],[tx+6,ty-2],[tx,ty],[tx+7,ty-1],[x-17,y+3]]);
  A.path('V',[[x-12,y-3],[x-18,y+1],[tx+5,ty-2]]);
 }
 }
 {let [J,P,L,D]=A.at(h,v);
 // Angular hood folded back at the crown
 J('T',-15,10,-10,2,-4,-2,2,-3,8,-1,11,5,10,14,13,19,7,18,-1,19,-12,16,-10,9);
 P('t',-13,8,-9,2,-4,-1,3,-2,8,0,7,3,-4,13,-9,16,-8,7);
 P('u',-12,7,-6,0,0,-2,6,0,0,2,-6,8,-8,7);
 P('v',-8,3,-4,0,1,-1,4,0,-2,1);
 L('w',-10,4,-7,1,-2,-2,3,-2,6,-1);L('a',1,-2,4,-2);
 L('u',-7,10,-9,14,-10,15);L('T',-10,6,-5,4,0,3);
 if(back){
  P('t',4,2,8,0,10,5,9,12,6,16,-2,16,4,12);
  L('v',7,2,8,6,6,10);L('u',-7,13,-1,15,3,14);L('T',-7,10,-3,13,3,14);
 } else {
  let z=side?3:0;
  P('o',-7+z,12,-4+z,6,5+z,0,9+z,4,10+z,11,7+z,17,1+z,19,-5+z,16);
  L('v',-8+z,13,-6+z,7,1+z,2,5+z,0,8+z,2);L('a',-6+z,8,0+z,3,6+z,0);
  L('w',-9+z,15,-7+z,11); L('s',-6+z,15,-3+z,18);
  let [j,p,l,d]=A.at(h+z,v);
  p('e',-3,8,2,5,6,5,8,8,8,14,5,17,1,17,-3,14);
  p('i',-3,9,2,6,6,5,8,12,5,14,-1,12);
  p('j',0,9,3,6,6,6,7,8,7,12,3,13,0,11);
  p('p',1,9,3,8,6,10,7,12,4,12,1,11);
  l('o',-2,8,1,8,3,9);l('o',5,9,7,8);l('k',0,9,2,9);
  d('h',2,10);if(!side)d('h',6,9);l('y',4,9,5,11);l('i',2,12,4,12);
  l('k',0,13,3,12,6,13,7,15);l('j',3,14,5,14);l('l',1,15,2,16,5,16);
  if(side){p('T',-7,9,-1,6,1,7,-1,14,-5,17,-7,13);l('u',-6,11,-3,7);l('v',-7,13,-6,9,-3,6);p('p',6,9,9,11,6,11);l('k',5,8,7,8);d('h',6,9);l('o',-4,8,0,6,3,5)}
  if(idle&&i===4){d('k',2,10);d('k',6,9)}
 }
 }
 if(!back){
 let [J,P,L,D]=A.at(x+(side?6:7),y-4);
 J('z',-4,-1,-2,-4,2,-4,4,-2,4,1,2,4,-2,4,-4,2);
 P('o',-2,-1,-1,-2,1,-2,2,-1,2,1,0,2,-2,1);
 L('g',-3,1,-3,-2,-1,-3,2,-3,3,-1,3,1,1,3);L('h',-3,-1,-2,-3,1,-3);D('Y',-2,2);L('o',0,2,0,4);
 }
 function sword(){
  let [X,Y]=hand;
  const a=angle*rad,U=Math.cos(a),V=Math.sin(a),t=weapon,axe=t==='runeaxe',mace=t==='mace',sp=t==='spear',gs=t==='greatsword',sabre=t==='sabre',fang=t==='fang';
  let length=sp?44:gs?39:axe||mace?30:fang?23:34;
  if(back&&(idle||walk))length-=2;
  let available=Math.min((U>=0?90+pad-X:X-5+pad)/(Math.abs(U)+.0001),(V>=0?90+pad-Y:Y-5+pad)/(Math.abs(V)+.0001));
  length=Math.max(10,Math.min(Math.floor(available)-(axe?9:mace?5:0),length));
  let point=(l,w)=>[rnd(X+l*U-w*V),rnd(Y+l*V+w*U)],p=(c,...pairs)=>A.poly(c,pairs.map(([l,w])=>point(l,w))),l=(c,...pairs)=>A.path(c,pairs.map(([l,w])=>point(l,w))),q=(c,...pairs)=>{p(c,...pairs);l('o',...pairs,pairs[0])},L=length;
  if(sp||axe||mace){
   let bot=sp?-17:-7; q('l',[bot,-2],[L,-2],[L,2],[bot,2]);l('m',[bot,0],[L,0]);l('g',[bot,-1],[bot,1]);
   if(sp){
    q('s',[L-13,0],[L-10,-4],[L,0],[L-10,4]);l('c',[L-12,-1],[L-10,-3],[L,0]);l('b',[L-10,0],[L-3,0]);l('g',[L-14,-2],[L-14,2]);l('U',[L-15,1],[L-19,4],[L-21,3]);
   }else if(axe){
    q('r',[L-9,-8],[L-2,-7],[L+3,-10],[L,0],[L+2,8],[L-3,10],[L-10,9],[L-5,3],[L-6,-3]);
    l('c',[L-8,8],[L-3,9],[L+1,7]);l('s',[L-6,6],[L-2,6],[L,4]);l('w',[L-4,4],[L-2,0],[L-5,-4]);l('g',[L-3,-1],[L-3,1]);
   }else{q('r',[L-10,-5],[L-1,-6],[L+3,-3],[L+3,3],[L-1,6],[L-10,5],[L-12,0]);l('c',[L-9,-4],[L-2,-5],[L+1,-3]);l('b',[L-10,0],[L,0],[L+2,1]);l('g',[L-9,3],[L-2,4]);}
  }else{
   let thick=gs?4:2,ww=gs?8:5;
   q('e',[-6,-1],[6,-1],[6,2],[-6,2]);q('g',[-8,-2],[-5,-2],[-5,2],[-8,2]);l('h',[-7,-1],[-6,-1]);
   if(sabre||fang){q(fang?'u':'s',[4,-2],[L*.65,-1],[L,-5],[L-3,0],[L*.7,3],[4,2]);l('c',[5,-1],[L*.65,0],[L-1,-4]);l(fang?'w':'b',[5,0],[L*.68,1],[L-4,-1]);}
   else{q('r',[4,-thick-1],[L-6,-1],[L,0],[L-5,2],[4,thick+1]);p('b',[6,-thick],[L-8,0],[L-1,0],[6,0]);l('f',[5,-thick],[L-9,-1],[L,0]);l('s',[7,1],[L-7,1]);if(gs)l('c',[6,3],[L-9,1]);}
   q('z',[3,-ww],[5,-ww-1],[6,-ww],[6,ww],[4,ww+1],[3,ww]);l('h',[5,-ww],[5,ww-1]);l('g',[4,-3],[4,4]);
  }
  let [J,P,Ln]=A.at(X,Y);J('e',-3,-2,0,-3,3,-2,3,2,1,3,-2,3,-3,1);Ln('m',-2,-1,1,-2,2,-1);Ln('l',-2,1,1,0);
 }
 sword();if(A.err)throw Error([key,i,face,weapon,A.err].join(' '));return A.finish();
}

// Independent of frame rate. Keep the three 60-frame banks adjacent in one texture per weapon.
function buildHero(write){
 const cell=144, columns=20, rows=9, width=columns*cell, height=rows*cell;
 const order=[],clips={};
 for(const key of names){
   clips[key]={start:order.length,ms:actions[key]};
   actions[key].forEach((_,i)=>order.push([key,i]));
 }
 if(order.length!==60)throw Error("Unexpected pose count");
 for(const weapon of weapons){
   const data=Buffer.alloc(width*height*4);
   for(let face=0;face<3;face++)order.forEach(([key,i],n)=>{
     const src=draw(face,key,i,weapon,24).data;
     const index=face*60+n, x=(index%columns)*cell, y=Math.floor(index/columns)*cell;
     for(let row=0;row<cell;row++)src.copy(data,4*((y+row)*width+x),4*row*cell,4*(row+1)*cell);
   });
   write({p:data,w:width,h:height},'edrik-'+weapon+'-144.png');
 }
 return {cell,columns,rows,pivot:[72,111],stride:60,clips,weapons};
}
module.exports={buildHero};
