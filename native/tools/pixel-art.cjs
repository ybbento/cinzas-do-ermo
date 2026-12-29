/* Cinzas do Ermo — original native pixel sprites.
 * Pixel primitives, hand-authored silhouettes/palettes and articulated poses.
 * No sampled/generated image pixels, no smoothing, no external dependencies.
 * Regenerate: node native/tools/pixel-art.cjs
 */
const fs=require('node:fs'), path=require('node:path'), zlib=require('node:zlib');
const root=path.resolve(__dirname,'..'), out=path.join(root,'assets/v208');
const cat=require('../data/catalog.json'), S=96, COLS=16;
fs.mkdirSync(out,{recursive:true});
const rgb=h=>[parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16),255];
const tone=(a,b,t)=>'#'+rgb(a).slice(0,3).map((v,i)=>Math.round(v+(rgb(b)[i]-v)*t).toString(16).padStart(2,'0')).join('');
const ink='#181922', leather='#47343a', leatherLight='#805d46', bone='#dfd4b7', gold='#e2b96b', steel='#b6c7c5', black='#231e29';
function ramp(c,d=ink){return [tone(c,d,.72),tone(c,d,.35),c,tone(c,'#fff1d5',.40)];}
// Logical designs remain in the original 48-unit coordinate system. Geometry
// is rasterized directly at double resolution; no image scaling/filtering.
class Art{
 constructor(w=S,h=S,scale=1){this.k=scale;this.w=w*scale;this.h=h*scale;this.p=Buffer.alloc(this.w*this.h*4);}
 rawDot(x,y,c){x=Math.round(x);y=Math.round(y);if(x<0||x>=this.w||y<0||y>=this.h)return;this.p.set(rgb(c),(y*this.w+x)*4);}
 rawRect(x,y,w,h,c){for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++)this.rawDot(i,j,c)}
 dot(x,y,c){this.rawRect(Math.round(x)*this.k,Math.round(y)*this.k,this.k,this.k,c)}
 rect(x,y,w,h,c){this.rawRect(Math.round(x*this.k),Math.round(y*this.k),Math.round(w*this.k),Math.round(h*this.k),c)}
 poly(pts,c){pts=pts.map(p=>p.map(v=>v*this.k+(this.k-1)/2));let lx=Math.floor(Math.min(...pts.map(p=>p[0]))),rx=Math.ceil(Math.max(...pts.map(p=>p[0]))),ly=Math.floor(Math.min(...pts.map(p=>p[1]))),ry=Math.ceil(Math.max(...pts.map(p=>p[1])));for(let y=ly;y<=ry;y++)for(let x=lx;x<=rx;x++){let inP=false;for(let i=0,j=pts.length-1;i<pts.length;j=i++){const [a,b]=pts[i],[u,v]=pts[j];if((b>y+.5)!=(v>y+.5)&&x+.5<(u-a)*(y+.5-b)/(v-b)+a)inP=!inP;}if(inP)this.rawDot(x,y,c)}}
 line(a,b,c,w=1){let [x,y]=a.map(v=>Math.round(v*this.k+(this.k-1)/2)),[u,v]=b.map(v=>Math.round(v*this.k+(this.k-1)/2));w=Math.max(1,Math.round(w*this.k));if(![x,y,u,v].every(Number.isFinite))throw Error(JSON.stringify({a,b,c,w}));let dx=Math.abs(u-x),sx=x<u?1:-1,dy=-Math.abs(v-y),sy=y<v?1:-1,e=dx+dy;for(;;){this.rawRect(x-Math.floor((w-1)/2),y-Math.floor((w-1)/2),w,w,c);if(x===u&&y===v)break;let z=2*e;if(z>=dy){e+=dy;x+=sx}if(z<=dx){e+=dx;y+=sy}}}
 path(pts,c,w=1){for(let i=1;i<pts.length;i++)this.line(pts[i-1],pts[i],c,w)}
 part(pts,c,edge=ink){this.poly(pts,c);this.path([...pts,pts[0]],edge,this.k===2?.5:1);}
 oval(cx,cy,rx,ry,c){cx=cx*this.k+(this.k-1)/2;cy=cy*this.k+(this.k-1)/2;rx*=this.k;ry*=this.k;for(let y=Math.ceil(cy-ry);y<=cy+ry;y++)for(let x=Math.ceil(cx-rx);x<=cx+rx;x++)if(((x-cx)/rx)**2+((y-cy)/ry)**2<=1.01)this.rawDot(x,y,c)}
 paste(src,x,y){for(let j=0;j<src.h;j++)src.p.copy(this.p,((y+j)*this.w+x)*4,j*src.w*4,(j+1)*src.w*4)}
 // Single high-res contact outline; finer than a doubled 48px bitmap.
 outline(){const copy=Buffer.from(this.p);for(let y=1;y<this.h-1;y++)for(let x=1;x<this.w-1;x++){let i=(y*this.w+x)*4;if(copy[i+3])continue;if([i-4,i+4,i-4*this.w,i+4*this.w].some(k=>copy[k+3]))this.rawDot(x,y,ink)}}
}
function shifted(points,x,y){return points.map(([a,b])=>[a+x,b+y]);}
function limb(a,pts,c,w=5,metal=false){a.path(pts,ink,w+2);a.path(pts,c,w);a.path(pts.map(([x,y])=>[x-1,y]),tone(c,'#e8d8b5',.28),Math.max(1,w-3));if(metal)a.rect(pts.at(-1)[0]-1,pts.at(-1)[1]-1,3,2,steel)}
function boot(a,x,y,c,side){a.part([[x-3,y-5],[x+2,y-5],[x+3,y-2],[x+5*(side?1:0)+2,y],[x-3,y]],c);a.line([x-2,y-1],[x+2,y-1],leatherLight)}
function blade(a,hand,tip,metal=steel){let [x,y]=hand,[u,v]=tip;const dx=u-x,dy=v-y,L=Math.hypot(dx,dy)||1,nx=-dy/L,ny=dx/L;const A=(t,o)=>[Math.round(x+dx*t+nx*o),Math.round(y+dy*t+ny*o)];a.part([A(.18,-1),A(.85,-1),A(1,0),A(.85,2),A(.18,2)],metal);a.line(A(.23,0),A(.88,0),'#f2edd2');a.line(A(.13,-3),A(.13,3),gold,2);a.line(A(-.09,0),A(.14,0),leatherLight,2)}
function shield(a,x,y,c,rune){a.part(shifted([[-6,-7],[5,-7],[7,-3],[5,5],[0,9],[-5,5],[-7,-3]],x,y),c);a.path(shifted([[-4,-5],[4,-5],[5,-2],[3,4],[0,6]],x,y),gold);a.line([x,y-5],[x,y+4],tone(c,steel,.8),2);a.line([x-3,y-1],[x+3,y-1],rune)}
function flask(a,x,y,glow,small=false){a.part([[x-1,y-6],[x+1,y-6],[x+1,y-3],[x+4,y],[x+3,y+3],[x-3,y+3],[x-4,y],[x-1,y-3]],'#566b6d');a.rect(x-2,y,5,2,glow);a.dot(x-2,y-1,'#fbe3b8');a.rect(x-1,y-7,3,2,leatherLight);}
function staff(a,x,y,u,v,c,orb=true){a.line([x,y],[u,v],ink,3);a.line([x,y],[u,v],leatherLight,1);if(orb){a.oval(u,v,3,3,ink);a.oval(u,v,2,2,c);a.dot(u-1,v-1,'#fff3cf')}else a.part([[u-2,v+1],[u,v-4],[u+2,v+1],[u,v+3]],steel);}
function hammer(a,hand,tip,c=steel){a.line(hand,tip,ink,4);a.line(hand,tip,leatherLight,2);let [x,y]=tip;a.part([[x-5,y-4],[x+5,y-4],[x+6,y-2],[x+6,y+3],[x+4,y+4],[x-5,y+4],[x-6,y+2],[x-6,y-2]],c);a.line([x-4,y-2],[x+4,y-2],tone(c,'#fff0cb',.55),2);a.rect(x-2,y,4,2,'#e4965f')}
function bow(a,hand,tip,glow){const [x,y]=hand;let u=tip[0];a.path([[x-4,y-9],[x+1,y-8],[x+5,y-4],[x+6,y+1],[x+4,y+5],[x-1,y+9]],ink,3);a.path([[x-4,y-9],[x+1,y-8],[x+5,y-4],[x+6,y+1],[x+4,y+5],[x-1,y+9]],leatherLight);a.line([x-4,y-9],[x-1,y+9],'#b7a99a');a.line([x-6,y],[u,y],glow);a.poly([[u-3,y-2],[u+2,y],[u-3,y+2]],steel)}
// Edrik: weathered human sword-bearer. Hand-authored at the actual 96px
// raster; silhouette, folds, leather and steel have independent pixel clusters.
function edrik(dir,pose){
 const a=new Art(96,96), side=dir===2, back=dir===1;
 const edge='#25251f', c0='#34382d',c1='#444a3a',c2='#555d48',c3='#6f7359',
       l0='#382e28',l1='#544136',l2='#735943',l3='#987b57',
       m0='#424943',m1='#626d66',m2='#86918a',m3='#adb2a0',
       skin0='#795a45',skin1='#aa8260',skin2='#c9a27b',hair='#46382f', brass='#ad9465', blade0='#697875',blade1='#b9c0b2';
 const run=pose==='stepA'||pose==='stepB', step=pose==='stepA'?1:-1, dash=pose==='dash',lunge=pose==='lunge',bowing=pose==='guard'||pose==='ward',attack=['cut1','cut2','cleave','lunge','attack'].includes(pose);
 const x=48+(side&&(dash||lunge)?3:0), y=16+(dash?7:lunge?4:bowing?2:run?1:0);
 const torso=side?10:13,hip=side?7:10,tail=side?(dash?-15:lunge?-8:run?-6:attack?-5:0):0;
 const feet=side?[x-5-(dash?15:lunge?10:run?step*8:0),x+4+(dash?5:lunge?8:run?step*7:0)]:[x-8-(dash?3:0),x+8+(dash?3:0)];
 const floor=[85-(run&&step===1?6:0),85-(run&&step===-1?6:0)];
 const part=(points,col)=>a.part(points,col,edge);
 const L=(p,q,col,w=1)=>a.line(p,q,col,w);
 // Wool cloak behind the body, draped rather than plated.
 part([[x-torso,y+21],[x+torso-1,y+19],[x+torso+3+tail,65],[x+11+tail,75],[x+1+tail,72],[x-5+tail,76],[x-15+tail,73],[x-16,y+37]],c0);
 a.poly([[x-11,y+23],[x-2,y+24],[x-5+tail,69],[x-13+tail,72],[x-12,y+40]],c2);
 a.poly([[x+4,y+24],[x+12,y+25],[x+11+tail,70],[x+4+tail,68]],c1);
 L([x-6,y+28],[x-10+tail,63],c3,2);
 L([x-10+tail,64],[x-12+tail,71],c2);
 L([x+4,y+32],[x+1+tail,64],edge,2);
 // Boot and leg shapes, clearly separated at contact.
 function leg(i,col){
  const fx=feet[i],fy=floor[i],sx=x+(i?hip-3:-hip+3),knee=[Math.round((sx+fx)/2),fy-14];
  a.path([[sx,y+42],knee,[fx,fy-7]],edge,10);a.path([[sx,y+42],knee,[fx,fy-7]],col,7);
  L([knee[0]-2,knee[1]-2],[fx-2,fy-10],l2,2);
  part([[fx-4,fy-11],[fx+3,fy-11],[fx+4,fy-4],[fx+(side?8:5),fy-2],[fx+(side?9:5),fy],[fx-5,fy]],i?l1:l0);
  L([fx-3,fy-2],[fx+(side?6:3),fy-2],l3);L([fx-3,fy-8],[fx+2,fy-8],l2,2);
 }
 leg(0,l0);leg(1,l1);
 // A tapered gambeson and old breastplate contrast with soft cloth.
 part([[x-torso,y+22],[x-6,y+17],[x+6,y+17],[x+torso,y+23],[x+torso-2,y+38],[x+hip,y+48],[x-hip,y+48],[x-torso+2,y+38]],l1);
 if(back){
  part([[x-torso,y+22],[x-6,y+17],[x+7,y+17],[x+torso,y+22],[x+hip+4,y+49],[x+4,y+53],[x-hip-4,y+49]],c1);
  a.poly([[x-8,y+22],[x-3,y+20],[x-4,y+48],[x-10,y+46]],c2);
  a.poly([[x+4,y+23],[x+9,y+22],[x+9,y+47],[x+3,y+49]],c0);
  L([x-1,y+24],[x-2,y+49],c3,1);L([x+5,y+28],[x+3,y+45],c0,2);
  L([x-torso+3,y+22],[x+torso-4,y+22],l2,3);
 }else{
  const q=side?2:0;
  part([[x-torso+2,y+24],[x-5,y+20],[x+6+q,y+21],[x+torso-2,y+25],[x+torso-3,y+35],[x+6,y+40],[x-6,y+39],[x-torso+2,y+35]],m1);
  a.poly([[x-torso+4,y+25],[x-5,y+22],[x+3,y+23],[x+1,y+32],[x-7,y+35],[x-torso+3,y+33]],m2);
  L([x-torso+5,y+25],[x-3,y+23],m3,2);
  L([x+3,y+28],[x+5,y+34],m0,2);
  L([x-7,y+32],[x-3,y+30],m3);L([x-4,y+37],[x+5,y+37],m0);
  // Asymmetric brown baldric, brass clasp and loose cloth hem.
  L([x+8,y+22],[x-7,y+39],edge,6);L([x+8,y+22],[x-7,y+39],l2,4);
  L([x+7,y+22],[x-8,y+38],l3);a.rect(x+3,y+27,4,4,brass);a.rect(x+4,y+28,2,2,l0);
  part([[x-hip,y+41],[x+hip,y+41],[x+hip+1,y+48],[x+3,y+51],[x-hip-1,y+48]],c0);
  a.poly([[x-6,y+44],[x,y+44],[x-1,y+50],[x-7,y+48]],c2);
  // Worn longer split tabard follows the stride rather than covering the boots.
  part([[x-hip,y+44],[x-3,y+44],[feet[0]+1,floor[0]-20],[feet[0]-4,floor[0]-13],[feet[0]-7,floor[0]-18]],c1);
  a.poly([[x-hip+2,y+46],[x-4,y+46],[feet[0]-4,floor[0]-15],[feet[0]-5,floor[0]-19]],c2);
  part([[x+2,y+44],[x+hip,y+44],[feet[1]+6,floor[1]-18],[feet[1]+3,floor[1]-12],[feet[1]-1,floor[1]-22]],c0);
  L([x+hip-2,y+46],[feet[1]+3,floor[1]-16],c2);

 }
 part([[x-hip-1,y+40],[x+hip+1,y+40],[x+hip+1,y+44],[x-hip-1,y+44]],l0);
 a.rect(x-2,y+40,5,4,brass);a.rect(x-1,y+41,3,2,l1);a.rect(x+hip-3,y+45,3,5,l2);
 // Hood; face has skin, eyebrow, nose and short beard rather than a visor.
 part([[x-9,y+5],[x-5,y-1],[x+2,y-3],[x+8,y+1],[x+10,y+7],[x+9,y+14],[x+5,y+20],[x-6,y+20],[x-11,y+13]],c0);
 a.poly([[x-8,y+5],[x-4,y+1],[x+1,y-1],[x+6,y+1],[x+3,y+5],[x-6,y+10]],c2);
 L([x-7,y+4],[x-4,y+2],c3,2);L([x-8,y+6],[x-9,y+11],c1,2);
 if(back){
  a.poly([[x-3,y+2],[x+4,y+2],[x+7,y+10],[x+5,y+17],[x,y+18],[x-4,y+15]],c1);
  L([x+2,y+2],[x+4,y+9],c2,2);L([x+4,y+10],[x+2,y+16],c2);
  L([x-7,y+17],[x+6,y+18],c3);
 }else{
  const f=x+(side?4:0);
  part([[f-6,y+6],[f+4,y+5],[f+6,y+9],[f+(side?7:5),y+12],[f+3,y+16],[f-4,y+16],[f-6,y+13]],skin0);
  a.poly([[f-4,y+7],[f+3,y+6],[f+4,y+10],[f+2,y+13],[f-3,y+12]],skin1);
  a.rect(f+(side?1:-2),y+10,2,2,skin2);
  L([f-4,y+8],[f+4,y+8],hair,2);
  a.dot(f+(side?3:-3),y+9,edge);if(!side)a.dot(f+3,y+9,edge);
  L([f-3,y+13],[f+4,y+13],hair);a.poly([[f-3,y+14],[f+3,y+14],[f+1,y+17],[f-2,y+16]],hair);
  L([f-1,y+14],[f+1,y+14],skin0);
  L([x-7,y+6],[x-8,y+14],c1,3);
 }
 // Arms with separate leather sleeves, steel forearm guards and skin fingers.
 let hr=[x+torso+3,y+37],hl=[x-torso-2,y+38],tip=[x+torso+14,78];
 if(side){hr=[x+12,y+39];hl=[x-12,y+36];tip=[x+20,78];}
 if(back){hr=[x+torso+2,y+37];tip=[x+torso+11,76];}
 switch(pose){
  case 'cut1':hr=[x+17,y+25];hl=[x-torso-4,y+35];tip=[83,y+6];break;
  case 'cut2':hr=[x+15,y+31];hl=[x+3,y+34];tip=[88,y+30];break;
  case 'cleave':hr=[x-20,y+24];hl=[x-6,y+31];tip=[10,y+9];break;
  case 'lunge':hr=[x+20,y+30];hl=[x+4,y+32];tip=[90,y+25];break;
  case 'ward':hr=[x+5,y+30];hl=[x-9,y+28];tip=[x+6,7];break;
  case 'oath':hr=[x+1,y+17];hl=[x-7,y+24];tip=[x+1,4];break;
  case 'attack':hr=[x+20,y+26];tip=[85,y+14];break;
  case 'guard':hr=[x+10,y+27];tip=[x+10,7];break;
  case 'dash':hr=[x+14,y+30];tip=[x-8,Math.min(79,y+49)];break;
  case 'stepA':hl=[x-torso+1,y+40];hr=[x+torso+2,y+35];break;
  case 'stepB':hr=[x+torso+1,y+40];hl=[x-torso-1,y+35];break;
 }
 function arm(k,hand){
  const sh=[x+k*(torso-2),y+25],el=[x+k*(torso+2),y+32];
  if(hand[0]>x&&k===-1)el[0]+=3;
  a.path([sh,el,hand],edge,10);a.path([sh,el,hand],k===1?l2:l1,7);
  L(sh,el,k===1?l3:l2,2);
  let v=[Math.round((el[0]+hand[0])/2),Math.round((el[1]+hand[1])/2)];
  L(v,hand,m0,7);L(v,hand,m1,5);L([v[0]-1,v[1]-1],[hand[0]-1,hand[1]-1],m2,2);
  a.rect(hand[0]-2,hand[1]-2,5,5,l0);a.rect(hand[0]-1,hand[1]-1,3,3,skin1);
  // low, rounded pauldron — no bulky robot shoulders.
  part([[sh[0]-4,sh[1]-5],[sh[0]+3,sh[1]-5],[sh[0]+5,sh[1]-1],[sh[0]+3,sh[1]+3],[sh[0]-4,sh[1]+3]],m0);
  L([sh[0]-3,sh[1]-4],[sh[0]+2,sh[1]-4],m2,2);
 }
 arm(-1,hl);arm(1,hr);
 // Hand-forged sword, two-tone blade and quiet brass crossguard.
 let [hx,hy]=hr,[tx,ty]=tip,dx=tx-hx,dy=ty-hy,len=Math.hypot(dx,dy)||1,nx=-dy/len,ny=dx/len;
 const V=(t,w)=>[Math.round(hx+dx*t+nx*w),Math.round(hy+dy*t+ny*w)];
 part([V(.16,-2),V(.82,-2),V(1,0),V(.82,3),V(.16,3)],blade0);
 L(V(.24,0),V(.92,0),blade1,2);L(V(.24,1),V(.76,1),m2);
 L(V(.13,-5),V(.13,5),edge,4);L(V(.13,-4),V(.13,4),brass,2);
 L(V(-.12,0),V(.10,0),l0,4);L(V(-.10,-1),V(.06,-1),l3);a.rect(hx-1,hy-1,3,3,skin1);
 // A few wear pixels, not procedural noise; all detail follows materials.
 a.outline();return a;
}
function hero(id,dir,pose){
 if(id==='edrik')return edrik(dir,pose);
 const v=cat.heroes[id].visual,a=new Art(48,48,2), [c0,c1,c2,c3]=ramp(v.cape), [m0,m1,m2,m3]=ramp(v.armor),[h0,h1,h2,h3]=ramp(v.hood);
 const side=dir===2,back=dir===1,atk=pose==='attack',guard=pose==='guard',dash=pose==='dash',run=pose==='stepA'||pose==='stepB',step=pose==='stepA'?1:pose==='stepB'?-1:0;
 let cx=side?(dash?26:24):24, y=10+(dash?7:guard?2:run?1:0), heavy=['orun','varek'].includes(id), w=heavy?9:7;
 let feet=side?(run?[cx-5-step*5,cx+2+step*6]:dash?[cx-12,cx+2]:atk?[cx-7,cx+5]:[cx-3,cx+2]):[cx-4,cx+4];
 let y1=43-(run&&step>0?3:0),y2=43-(run&&step<0?3:0);
 // Cape is a single joined silhouette, with folds by facing and motion.
 let tail=side?(dash?-13:run?-5:atk?-5:0):0, hem=run?36+(step===1?1:0):39;
 a.part([[cx-w+1,y+9],[cx+w-1,y+9],[cx+w+tail,hem-2],[cx+2+tail,hem],[cx-1+tail,hem-2],[cx-w-2+tail,hem],[cx-w-3,y+20]],c1);
 a.poly([[cx-w+2,y+12],[cx-2,y+10],[cx-1+tail,hem-3],[cx-w+tail,hem-4]],c2);
 a.path([[cx-w+2,y+14],[cx-w+tail+2,hem-5],[cx-w+tail+5,hem-4]],c3);
 a.path([[cx+3,y+16],[cx+3+tail,hem-4]],c0,2);
 // Far and near boots, knees and articulated legs.
 limb(a,[[cx-4,y+23],[feet[0]+1,Math.min(35,y1-7)],[feet[0],y1-4]],m0,4);
 boot(a,feet[0],y1,leather,side);
 limb(a,[[cx+4,y+23],[feet[1]-1,Math.min(35,y2-7)],[feet[1],y2-4]],m1,4);
 boot(a,feet[1],y2,leather,side);
 // Torso, shoulder silhouette and asymmetric chest.
 a.part([[cx-w,y+10],[cx-3,y+8],[cx+4,y+8],[cx+w,y+11],[cx+w-1,y+19],[cx+5,y+25],[cx-5,y+25],[cx-w,y+19]],m1);
 a.poly([[cx-w+1,y+11],[cx-3,y+9],[cx+2,y+10],[cx+2,y+18],[cx-5,y+21],[cx-w+1,y+18]],m2);
 a.path([[cx-w+2,y+11],[cx-2,y+10],[cx+2,y+11]],m3,2);
 if(back){a.poly([[cx-w+1,y+10],[cx+w-1,y+10],[cx+w-2,y+24],[cx,y+26],[cx-w+1,y+24]],c2);a.path([[cx,y+12],[cx-1,y+24]],c0,2);a.line([cx-4,y+13],[cx-4,y+20],c3);}
 else{a.line([cx-w+3,y+12],[cx+4,y+20],leather,3);a.dot(cx-3,y+13,v.trim);a.rect(cx-5,y+22,11,2,leather);a.rect(cx-1,y+22,3,2,v.trim);a.line([cx+3,y+13],[cx+3,y+17],m0);}
 // Heads have exactly one controlled face geometry, consistent down/back/side.
 if(id==='orun'||id==='varek'){
  a.part([[cx-6,y+1],[cx-3,y-3],[cx+4,y-3],[cx+6,y+1],[cx+6,y+8],[cx+3,y+11],[cx-4,y+10],[cx-6,y+6]],h2);
  a.poly([[cx-5,y+1],[cx-2,y-2],[cx+3,y-2],[cx+3,y+3],[cx-5,y+4]],m2);
  a.line([cx-2,y-1],[cx+2,y-1],m3);
  if(!back){a.rect(cx+(side?0:-4),y+4,side?5:8,2,black);a.rect(cx+(side?3:-3),y+4,side?1:2,1,v.glow);if(!side)a.dot(cx+2,y+4,v.glow);a.rect(cx-2,y+7,4,2,m1);}
  if(id==='varek'){a.line([cx-5,y+2],[cx-7,y-1],c3,2);a.line([cx+5,y+2],[cx+7,y-1],c3,2);}
 }else{
  // Each hood has a strong highlight, face shadow and deliberate eye pixels.
  a.part([[cx-6,y+1],[cx-4,y-3],[cx+1,y-5],[cx+5,y-2],[cx+6,y+2],[cx+6,y+6],[cx+3,y+10],[cx-4,y+9],[cx-6,y+6]],h2);
  a.poly([[cx-5,y+1],[cx-3,y-2],[cx+1,y-4],[cx+3,y-2],[cx-1,y],[cx-4,y+5]],h3);
  if(!back){
   let fx=cx+(side?3:0);
   a.part([[fx-3,y+2],[fx+2,y+2],[fx+3,y+5],[fx+2,y+8],[fx-2,y+8],[fx-3,y+6]],id==='naira'?'#cfc8c2':'#c39978',h0);
   a.rect(fx-2,y+3,side?4:5,2,h0);a.dot(fx+(side?1:-1),y+4,id==='naira'?v.glow:'#e8d8af');if(!side)a.dot(fx+1,y+4,id==='naira'?v.glow:'#e8d8af');
   if(id==='naira')a.rect(fx-2,y+6,5,2,'#ede7d7');
  }else a.path([[cx,y-3],[cx-1,y+2],[cx,y+7]],h1,2);
  if(id==='lys')a.path([[cx-5,y+1],[cx-8,y-2],[cx-7,y+2]],v.trim,2);
  if(id==='maura')a.rect(cx-5,y+7,2,5,c3);
 }
 // Arms are pose-specific and remain physically connected to the shoulders.
 let handR=side?(atk?[cx+12,y+15]:guard?[cx+7,y+10]:dash?[cx+9,y+19]:[cx+8,y+21]):(atk?[cx+10,y+12]:guard?[cx+5,y+16]:[cx+8,y+21]);
 let handL=side?(atk?[cx+3,y+17]:guard?[cx+5,y+16]:[cx-5+(run?step*3:0),y+21]):(atk?[cx-9,y+12]:guard?[cx-6,y+15]:[cx-8,y+21]);
 limb(a,[[cx-w+1,y+12],[cx-w-1,y+17],handL],m1,heavy?5:4,true);
 limb(a,[[cx+w-1,y+12],[cx+w+1,y+16],handR],m2,heavy?5:4,true);
 a.rect(handR[0]-1,handR[1]-1,3,3,leatherLight);a.rect(handL[0]-1,handL[1]-1,3,3,leatherLight);
 if(id==='orun'){shield(a,guard?cx+(side?8:0):cx-9,guard?y+16:y+19,m1,v.glow);blade(a,handR,atk?[44,y+8]:[handR[0]+5,40]);}
 else if(id==='varek'){hammer(a,handR,atk?[39,y+6]:[35,Math.min(39,y+24)],'#897a78');}
 else if(id==='maura'){staff(a,...handL,side?cx-10:cx-11,Math.max(5,y-2),v.glow);flask(a,atk?cx+11:cx+9,y+18,'#a5df85');a.rect(cx-3,y+24,3,4,v.trim);}
 else if(id==='lys'){bow(a,[handR[0],Math.min(36,handR[1])],[44,Math.min(36,handR[1])],v.glow);if(back){a.path([[cx-4,y+24],[cx+5,y+5]],leatherLight,3);a.line([cx+4,y+5],[cx+9,y+1],steel);}}
 else if(id==='naira'){staff(a,...handL,side?cx-9:cx-12,Math.max(6,y-4),v.glow);a.part([[cx-3,y+16],[cx+3,y+16],[cx+3,y+22],[cx-3,y+22]],'#e5e0cf');a.line([cx,y+17],[cx,y+21],c1);a.line([cx-2,y+19],[cx+2,y+19],c1);}
 else blade(a,handR,atk?[44,y+8]:guard?[cx+6,Math.max(3,y-6)]:[Math.min(43,handR[0]+6),Math.min(44,y+33)]);
 // Fine armor/cloak stitching and reflected edges use the 96px grid,
 // not blocks copied from the previous texture.
 a.line([cx-3.5,y+10.5],[cx-0.5,y+9.5],back?c3:m3,.5);
 a.line([cx+2.5,y+22.5],[cx+4.5,y+22.5],back?c0:v.trim,.5);
 if(!back&&!side)a.line([cx+1.5,y+6],[cx+1.5,y+7],h3,.5);
 a.outline();return a;
}
// Families with deliberate silhouettes, not randomly generated meshes.
const defs={
 husk:['revenant','moss'],wolf:['wolf','fur'],shade:['ghost','veil'],brute:['tree','bark'],spider:['spider','venom'],knight:['armor','blade'],elite:['tree','sentinel'],boss:['ghost','horns'],bell:['armor','bell'],
 mire:['tree','roots'],frostling:['armor','ice'],snowhound:['wolf','ice'],frostboss:['armor','glacier'],cinder:['revenant','fire'],ashscorpion:['spider','scorpion'],ashboss:['armor','furnace'],
 cryptwarden:['ghost','bone'],forgemaw:['armor','maw'],eclipse:['stag','moon'],mourner:['ghost','mourner'],slagwyrm:['wyrm','slag'],antlerking:['stag','gold'],crystalqueen:['armor','queen'],
 suneater:['armor','sun'],rootlord:['stag','root'],ironcolossus:['armor','colossus'],paleherald:['ghost','herald'],ironvow:['armor','duelist'],frostveil:['ghost','scythe'],gatecaptain:['armor','chains'],
 thornmatron:['tree','thorns'],cinderknell:['armor','brazier'],veilwarden:['ghost','bell'],moonfang:['wolf','moon'],nightveil:['ghost','night'],rotling:['revenant','fungus'],redharbinger:['wolf','red'],hollowabbot:['ghost','halo'],usurper:['armor','usurper']
};
function monster(id,pose,phase=1){
 const d=cat.monsters[id],[family,feature]=defs[id],a=new Art(48,48,2),r=ramp(d.color,d.dark),[c0,c1,c2,c3]=r;
 const step=pose==='stepA'?1:pose==='stepB'?-1:0,atk=pose==='attack',wind=pose==='wind',y=wind?2:atk?-1:0;
 const glow=feature==='fire'||['furnace','sun','brazier','maw','slag','colossus'].includes(feature)?'#ffba65':feature==='venom'||feature==='fungus'||feature==='roots'||feature==='thorns'?'#b8e170':feature==='red'?'#ffb0a2':feature==='ice'||feature==='glacier'||feature==='queen'?'#e1f6ef':'#f3e4c4';
 if(family==='wolf'||family==='stag'){
  const stag=family==='stag', x=atk?2:wind?-1:0, bodyY=stag?25:29, headY=stag?17:24;
  const leg=(sx,sy,ex,ey,col)=>{limb(a,[[sx,sy],[ex+(ex>sx?-2:2),ey-6],[ex,ey]],col,stag?3:4);a.rect(ex-2,ey,4,2,ink)};
  leg(13+x,bodyY,12+x+step*4,40,c0);leg(29+x,bodyY,28+x-step*4,40,c0);
  a.part([[10+x,bodyY-6],[4+x,bodyY-9],[3+x,bodyY-13],[6+x,bodyY-10],[14+x,bodyY-8],[16+x,bodyY-4]],c1);
  a.part([[9+x,bodyY-6],[17+x,bodyY-9],[30+x,bodyY-8],[35+x,bodyY-4],[31+x,bodyY+5],[18+x,bodyY+5],[9+x,bodyY+1]],c1);
  a.poly([[10+x,bodyY-5],[18+x,bodyY-8],[29+x,bodyY-7],[28+x,bodyY-3],[18+x,bodyY-1],[11+x,bodyY]],c2);
  a.path([[12+x,bodyY-5],[18+x,bodyY-7],[24+x,bodyY-6]],c3,2);
  leg(17+x,bodyY+2,15+x-step*4,42,c2);leg(30+x,bodyY+1,31+x+step*4,42,c1);
  a.part([[27+x,bodyY-6],[30+x,headY-4],[35+x,headY-6],[39+x,headY-3],[39+x,headY],[43+x,headY+2],[42+x,headY+5],[36+x,headY+5],[32+x,headY+2],[30+x,bodyY+3]],c2);
  a.poly([[31+x,headY-3],[35+x,headY-5],[38+x,headY-3],[37+x,headY],[33+x,headY+1]],c3);
  a.dot(37+x,headY,glow);a.rect(41+x,headY+2,2,2,black);
  if(atk){a.poly([[37+x,headY+4],[43+x,headY+4],[41+x,headY+8],[37+x,headY+7]],black);a.dot(40+x,headY+4,bone);a.dot(38+x,headY+5,bone)}
  if(stag){
   a.path([[33+x,headY-4],[29+x,headY-10],[23+x,5]],c0,4);a.path([[33+x,headY-4],[29+x,headY-10],[23+x,5]],c3,2);
   a.path([[29+x,headY-9],[20+x,headY-8],[18+x,7]],c2,2);
   a.path([[36+x,headY-4],[40+x,headY-10],[41+x,4]],c3,2);a.path([[40+x,headY-9],[35+x,5]],c2,2);
   if(feature==='root'){a.poly([[15+x,bodyY-7],[20+x,bodyY-12],[25+x,bodyY-9]],'#77975f');a.line([17+x,bodyY-5],[18+x,bodyY+1],d.dark,2)}
   if(feature==='gold'){a.rect(23+x,bodyY-4,3,4,gold);a.dot(24+x,bodyY-3,'#fff1ad')}
  }else{
   a.part([[30+x,headY-3],[30+x,headY-10],[35+x,headY-5]],c0);
   a.part([[35+x,headY-3],[38+x,headY-10],[39+x,headY-3]],c2);a.dot(38+x,headY-6,c3);
   if(['ice','moon','red'].includes(feature)){for(let i=0;i<4;i++){let q=14+i*4+x;a.poly([[q,bodyY-7],[q+2,bodyY-13-(i%2)],[q+5,bodyY-6]],c3);}}
   if(feature==='red'){a.path([[33+x,headY-3],[34+x,headY],[37+x,headY+1]],'#8e314e',3);}
  }
 }else if(family==='spider'){
  let cy=28+y, sc=feature==='scorpion';
  for(let i=0;i<4;i++){
   let sy=cy-6+i*4, ex=6+(i===0||i===3?3:0), ey=15+i*9+(i%2?step:-step)*2;
   for(const side of [-1,1]){let sx=24+side*7,x=side===-1?ex:48-ex;limb(a,[[sx,sy],[24+side*(13+(i%2)),ey-3],[x,ey]],c1,2);a.dot(x,ey,c3)}
  }
  a.oval(24,cy-4,10,12,c0);a.oval(24,cy-6,8,10,c1);a.poly([[17,cy-9],[23,cy-16],[30,cy-10],[29,cy-4],[19,cy-3]],c2);a.path([[18,cy-9],[22,cy-12],[27,cy-11]],c3,2);
  a.oval(24,cy+6,7,6,c2);a.rect(20,cy+5,2,2,glow);a.rect(26,cy+5,2,2,glow);
  a.path([[19,cy+9],[16-(atk?3:0),cy+13],[20,cy+12]],c3,2);a.path([[29,cy+9],[32+(atk?3:0),cy+13],[28,cy+12]],c3,2);
  if(sc){limb(a,[[24,cy-12],[28,cy-19],[34,cy-22],[39,cy-19],[39,cy-12]],c2,4);a.poly([[37,cy-13],[43,cy-13],[41,cy-8]],glow);}
 }else if(family==='wyrm'){
  let pts=[[8,38],[13,35],[23,38],[29,31],[21,24],[25,16],[35,12],[38,18+(atk?4:0)]];
  pts=pts.map(([x,y],i)=>[x+(i%2?step*2:0),y+(wind?2:0)]);
  a.path(pts,ink,12);a.path(pts,c0,10);a.path(pts,c2,6);
  for(let i=1;i<pts.length-1;i++){let [x,y]=pts[i];a.line([x-4,y-2],[x+3,y+2],c3,2);a.dot(x+2,y+2,glow)}
  let [x,z]=pts.at(-1);a.part([[x-5,z-5],[x+3,z-4],[x+6,z+1],[x+3,z+5],[x-4,z+4]],c1);a.rect(x+1,z-2,2,2,glow);a.line([x+2,z+2],[x+5,z+2],bone);
 }else if(family==='tree'){
  let cy=21+y,w=feature==='sentinel'?11:8;
  for(let k of [-1,1]){limb(a,[[24+k*4,cy+11],[24+k*(7+step*k),36],[24+k*(11+step*k),42]],c1,6);a.path([[24+k*8,39],[24+k*15,43]],c2,2);}
  a.part([[24-w,cy-7],[18,cy-13],[24,cy-15],[31,cy-12],[24+w,cy-3],[30,cy+12],[19,cy+13],[24-w,cy+4]],c1);
  a.poly([[24-w+1,cy-6],[18,cy-10],[21,cy-4],[20,cy+9],[16,cy+5]],c2);
  a.path([[21,cy-9],[21,cy+2],[24,cy+9]],c0,3);a.path([[27,cy-5],[26,cy+2],[28,cy+10]],c3,2);a.rect(21,cy-4,7,4,ink);a.dot(22,cy-3,glow);a.dot(26,cy-3,glow);
  for(let k of [-1,1]){
   let ax=24+k*(atk?16:12),ay=atk?cy-4:wind?cy-12:cy+9;
   limb(a,[[24+k*w,cy-3],[24+k*12,cy+2],[ax,ay]],c2,5);
   a.path([[ax,ay],[ax+k*4,ay-4]],c3,2);a.path([[ax,ay],[ax+k*3,ay+4]],c0,2);
   if(feature!=='bark'){a.path([[24+k*4,cy-11],[24+k*9,cy-17],[24+k*12,5]],c2,3);a.path([[24+k*9,cy-17],[24+k*13,cy-14]],c3,2);}
  }
  if(feature==='roots'||feature==='thorns'){a.poly([[16,cy-11],[15,cy-16],[21,cy-13],[24,cy-18],[26,cy-13],[32,cy-16],[32,cy-10]],'#738c56');a.dot(24,cy-12,glow);}
  if(feature==='sentinel'){shield(a,17,cy+5,c0,glow);a.path([[19,cy-11],[16,cy-16],[13,3]],c3,2);a.path([[29,cy-11],[32,cy-16],[35,3]],c3,2);}
 }else if(family==='ghost'){
  let cy=12+y, sway=step*2+(atk?3:0), w=['horns','halo','bell','bone'].includes(feature)?11:8;
  // Ragged robe hems remain joined. No alpha mist or floating cutout debris.
  a.part([[17,cy+5],[24-w,cy+9],[12+sway,29],[8+sway,39],[15+sway,36],[17+sway,41],[23+sway,37],[27+sway,40],[31+sway,34],[37+sway,37],[34,cy+12],[30,cy+5]],c0);
  a.poly([[18,cy+5],[23,cy+8],[19+sway,28],[14+sway,35],[17+sway,31],[16+sway,38],[12+sway,36]],c2);
  a.poly([[26,cy+6],[31,cy+7],[30+sway,30],[35+sway,35],[29+sway,32],[25+sway,37],[27,25]],c1);
  a.path([[19,cy+9],[17+sway,28],[14+sway,34]],c3,2);
  a.part([[17,cy],[18,cy-5],[23,cy-8],[28,cy-6],[31,cy-1],[30,cy+5],[26,cy+9],[20,cy+7]],c2);
  a.poly([[18,cy],[20,cy-5],[23,cy-7],[25,cy-3],[21,cy+2]],c3);
  a.part([[21,cy],[27,cy],[28,cy+4],[25,cy+6],[22,cy+5]],feature==='bone'?bone:ink);
  a.dot(23,cy+2,glow);a.dot(26,cy+2,glow);
  for(let k of [-1,1]){let x=24+k*(atk?15:10),yy=cy+(atk?7:15);limb(a,[[24+k*6,cy+9],[24+k*9,cy+12],[x,yy]],c1,4);a.path([[x,yy],[x+k*2,yy+3]],c3,2)}
  if(feature==='scythe'){a.line([32,cy+17],[39,cy-7],ink,3);a.line([32,cy+17],[39,cy-7],leatherLight);a.part([[39,cy-7],[33,cy-10],[26,cy-9],[20,cy-5],[29,cy-7],[34,cy-6],[37,cy-4]],c3);}
  if(feature==='herald'||feature==='bone'||feature==='bell'){staff(a,34,cy+18,39,cy-5,glow);if(feature==='bell'){a.part([[35,cy-3],[42,cy-3],[43,cy+3],[34,cy+3]],gold);a.dot(38,cy+4,bone);}}
  if(feature==='halo'||feature==='horns'){a.path([[17,cy],[12,cy-5],[14,cy-9],[20,cy-7]],c3,2);a.path([[30,cy],[35,cy-5],[33,cy-9],[29,cy-7]],c3,2);}
  if(feature==='mourner'){a.poly([[18,cy+6],[22,cy+8],[24,cy+21],[17,cy+17]],bone);a.path([[19,cy+3],[22,cy+10],[26,cy+10]],c3);}
  if(feature==='night'){a.poly([[21,cy+6],[27,cy+6],[26,cy+12],[23,cy+14]],'#8873c1');a.dot(24,cy+9,'#f3e5ff');}
 }else if(family==='revenant'){
  const cy=15+y, x=atk?2:0;
  limb(a,[[21+x,cy+15],[19+step*3,36],[18+step*4,41]],c0,4);boot(a,18+step*4,43,leather,false);
  limb(a,[[27+x,cy+15],[29-step*3,36],[30-step*4,41]],c1,4);boot(a,30-step*4,43,leather,false);
  a.part([[17+x,cy+2],[22+x,cy],[30+x,cy+2],[32+x,cy+9],[28+x,cy+17],[19+x,cy+15],[16+x,cy+8]],c1);
  a.poly([[19+x,cy+3],[23+x,cy+2],[26+x,cy+9],[21+x,cy+13],[19+x,cy+9]],c2);
  a.path([[22+x,cy+5],[26+x,cy+8],[23+x,cy+13]],c0,2);
  let hand=atk?[39,cy+6]:wind?[31,cy-5]:[29+step*2,cy+15];
  limb(a,[[29+x,cy+3],[33+x,cy+8],hand],c2,4);a.path([hand,[hand[0]+3,hand[1]-2]],c3,2);
  limb(a,[[18+x,cy+4],[12+x,cy+10],[12+x-step*2,cy+17]],c1,4);
  a.part([[19+x,cy-6],[23+x,cy-10],[29+x,cy-8],[31+x,cy-3],[28+x,cy+3],[22+x,cy+2],[19+x,cy-1]],c2);
  a.rect(23+x,cy-4,7,2,ink);a.dot(24+x,cy-4,glow);a.dot(28+x,cy-4,glow);a.rect(26+x,cy,3,1,c0);
  if(feature==='fungus'){for(let [x1,y1] of [[17,cy-2],[29,cy-10],[35,cy+4]]){a.rect(x1,y1,2,5,c0);a.oval(x1+1,y1,4,2,c3);a.line([x1-2,y1],[x1+4,y1],c2);}}
  if(feature==='fire'){a.path([[17,cy+5],[22,cy+10],[26,cy+4]],glow,2);a.poly([[21,cy-9],[19,Math.max(3,cy-14)],[25,cy-11],[27,Math.max(3,cy-15)],[30,cy-9]],'#f9a65a');}
 }else{
  // Plate/crystal/golem bodies. Individual armor silhouettes, tools and cores.
  let cy=13+y, x=atk?2:0, bulky=['glacier','furnace','maw','sun','colossus','brazier','usurper'].includes(feature), w=bulky?12:8;
  let top=cy-6, ly=43, xx=24+x;
  limb(a,[[xx-5,cy+17],[xx-6+step*3,36],[xx-7+step*3,40]],c0,bulky?6:5,true);
  boot(a,xx-7+step*3,ly,c0,true);
  limb(a,[[xx+5,cy+17],[xx+6-step*3,36],[xx+6-step*3,40]],c1,bulky?6:5,true);
  boot(a,xx+6-step*3,ly,c1,true);
  a.part([[xx-w+2,cy+5],[xx-4,cy+2],[xx+5,cy+2],[xx+w-2,cy+5],[xx+w,cy+13],[xx+5,cy+21],[xx-6,cy+21],[xx-w,cy+13]],c1);
  a.poly([[xx-w+3,cy+5],[xx-3,cy+3],[xx+3,cy+4],[xx+4,cy+10],[xx-3,cy+13],[xx-w+2,cy+9]],c2);
  a.path([[xx-w+3,cy+6],[xx-3,cy+4],[xx+2,cy+5]],c3,2);a.rect(xx-6,cy+17,12,3,c0);a.rect(xx-2,cy+17,4,2,gold);
  let hx=xx+Math.min(14,w+4),hy=atk?cy+9:wind?cy-1:cy+19;
  limb(a,[[xx-w+2,cy+6],[xx-w-2,cy+12],[xx-w-3,cy+20]],c0,bulky?6:4,true);
  limb(a,[[xx+w-2,cy+6],[xx+w+1,cy+12],[hx,hy]],c2,bulky?6:4,true);
  a.part([[xx-w-3,cy+7],[xx-w-2,cy+2],[xx-w+4,cy+1],[xx-w+6,cy+7],[xx-w,cy+10]],c1);a.path([[xx-w-1,cy+3],[xx-w+3,cy+2]],c3,2);
  a.part([[xx+w-6,cy+7],[xx+w-4,cy+2],[xx+w+1,cy+2],[xx+w+3,cy+8],[xx+w-1,cy+10]],c2);a.line([xx+w-3,cy+4],[xx+w,cy+4],c3);
  a.part([[xx-6,top+3],[xx-3,top],[xx+4,top],[xx+6,top+3],[xx+6,cy+3],[xx+3,cy+6],[xx-3,cy+6],[xx-6,cy+3]],c2);
  a.rect(xx-4,top+3,8,3,c3);a.rect(xx-4,cy,9,2,ink);a.rect(xx-2,cy,2,1,glow);a.dot(xx+2,cy,glow);a.line([xx,cy+2],[xx,cy+4],c0);
  if(feature==='blade'||feature==='duelist'){blade(a,[hx,hy],atk?[44,Math.max(4,cy-2)]:[Math.min(43,hx+4),40]);if(feature==='duelist')blade(a,[xx-w-2,cy+18],[5,cy+7]);else shield(a,xx-w-2,cy+16,c1,glow)}
  if(feature==='chains'){shield(a,xx-w-2,cy+16,c0,gold);a.path([[hx,hy],[40,35],[35,40],[41,43]],c0,3);for(let i=0;i<3;i++)a.rect(35+i*2,37+i*2,2,1,c3);}
  if(feature==='ice'||feature==='glacier'||feature==='queen'){for(let k of [-1,1]){a.part([[xx+k*8,cy+5],[xx+k*(w+2),cy-6],[xx+k*(w+4),cy+5]],c2);a.line([xx+k*(w+2),cy-4],[xx+k*w,cy+4],c3,2);}a.part([[xx-5,top+2],[xx-3,top-4],[xx,top],[xx+3,top-4],[xx+5,top+2]],c3);a.poly([[xx-3,cy+9],[xx,cy+5],[xx+4,cy+9],[xx,cy+14]],glow);if(feature==='queen'){a.path([[xx-6,top+1],[xx-11,4],[xx-6,8],[xx,2],[xx+6,8],[xx+11,4],[xx+6,top+1]],c3,2);a.poly([[xx-6,cy+12],[xx,cy+17],[xx+6,cy+12],[xx,cy+20]],c3);}}
  if(feature==='bell'){a.part([[xx-6,cy+8],[xx-3,cy+4],[xx+3,cy+4],[xx+6,cy+8],[xx+7,cy+15],[xx-7,cy+15]],gold);a.rect(xx-4,cy+14,9,2,c0);a.dot(xx,cy+16,bone);}
  if(['furnace','maw','sun','colossus','brazier'].includes(feature)){a.part([[xx-7,cy+8],[xx-4,cy+5],[xx+4,cy+5],[xx+7,cy+8],[xx+6,cy+15],[xx-6,cy+15]],c0);a.rect(xx-4,cy+8,9,5,'#a34b38');a.rect(xx-2,cy+8,5,4,glow);if(feature==='maw'){a.rect(xx-5,cy+7,11,2,bone);a.rect(xx-5,cy+14,11,2,bone);}if(feature==='sun'){a.path([[xx-7,top+1],[xx-10,top-3],[xx-3,3],[xx+4,3],[xx+11,top-3],[xx+7,top+1]],c3,2);}
  if(feature==='colossus'||feature==='brazier'){hammer(a,[hx,hy],[Math.min(39,hx),Math.max(6,cy-1)],c1);}if(feature==='brazier'){a.poly([[xx-3,top],[xx-4,top-4],[xx,top-2],[xx+2,Math.max(3,top-6)],[xx+5,top]],glow);}if(feature==='furnace'){a.line([xx-7,cy+6],[xx-7,cy+14],glow,2);a.line([xx+7,cy+6],[xx+7,cy+14],glow,2);}
  }
  if(feature==='usurper'){let shade=['#b7acd8','#c5a6e9','#f5b5d7'][phase-1];a.part([[xx-6,top+2],[xx-8,3],[xx-2,top-1],[xx+1,3],[xx+3,top-1],[xx+8,3],[xx+6,top+2]],shade);a.poly([[xx-4,cy+9],[xx,cy+5],[xx+4,cy+9],[xx,cy+15]],shade);blade(a,[hx,hy],atk?[44,cy-3]:[43,41],shade);if(phase>=2)a.path([[xx-8,cy+4],[xx-12,cy-1],[xx-14,cy-8]],shade,2);if(phase===3)a.path([[xx+8,cy+4],[xx+12,cy-1],[xx+14,cy-8]],shade,2);}
 }
 a.outline();return a;
}
// PNG writer: exact RGBA, no hidden matte or lossy/antialiased edges.
const crcTable=Array.from({length:256},(_,n)=>{for(let k=0;k<8;k++)n=(n&1)?0xedb88320^(n>>>1):n>>>1;return n>>>0});
function crc(b){let c=0xffffffff;for(let x of b)c=crcTable[(c^x)&255]^(c>>>8);return(c^0xffffffff)>>>0}
function chunk(name,buf){let type=Buffer.from(name),o=Buffer.alloc(12+buf.length);o.writeUInt32BE(buf.length,0);type.copy(o,4);buf.copy(o,8);o.writeUInt32BE(crc(Buffer.concat([type,buf])),8+buf.length);return o}
function png(a,file){let h=Buffer.alloc(13);h.writeUInt32BE(a.w,0);h.writeUInt32BE(a.h,4);h[8]=8;h[9]=6;let rows=Buffer.alloc((a.w*4+1)*a.h);for(let y=0;y<a.h;y++)a.p.copy(rows,y*(a.w*4+1)+1,y*a.w*4,(y+1)*a.w*4);fs.writeFileSync(file,Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',h),chunk('IDAT',zlib.deflateSync(rows,{level:9})),chunk('IEND',Buffer.alloc(0))]));}
function atlas(frames,name,cols=COLS){const a=new Art(cols*S,Math.ceil(frames.length/cols)*S);frames.forEach((f,i)=>a.paste(f,(i%cols)*S,Math.floor(i/cols)*S));png(a,path.join(out,name));}
const heroes=Object.keys(cat.heroes), ids=Object.keys(cat.monsters).filter(id=>id!=='usurper').concat(['usurper:1','usurper:2','usurper:3']);
const poses=['idle','stepA','stepB','guard','attack','dash'], enemyPoses=['idle','stepA','stepB','wind','attack'];
const hs=heroes.flatMap(id=>[0,1,2].flatMap(dir=>poses.map(p=>hero(id,dir,p))));
const es=ids.flatMap(key=>{let [id,phase]=key.split(':');return enemyPoses.map(p=>monster(id,p,+phase||1))});
atlas(hs,'vigias.png');atlas(es,'criaturas.png');
const edrikPoses=['cut1','cut2','cleave','lunge','ward','oath'];
const edrikFrames=[0,1,2].flatMap(dir=>edrikPoses.map(p=>edrik(dir,p)));
atlas(edrikFrames,'edrik-kit.png');
console.log('Original pixel sprites:',hs.length,'hero keyframes,',es.length,'monster keyframes.');
function measure(a){
 let edges=0,opaque=0,colors=new Set(),minx=S,miny=S,maxx=-1,maxy=-1,visited=new Set(),parts=[];
 const mask=(x,y)=>x>=0&&x<S&&y>=0&&y<S&&a.p[(y*S+x)*4+3]===255;
 for(let y=0;y<S;y++)for(let x=0;x<S;x++)if(mask(x,y)){
  opaque++;colors.add(a.p.readUInt32BE((y*S+x)*4));minx=Math.min(minx,x);miny=Math.min(miny,y);maxx=Math.max(maxx,x);maxy=Math.max(maxy,y);if(x===0||x===(S-1)||y===0||y===(S-1))edges++;
  let n=y*S+x;if(!visited.has(n)){let stack=[n],size=0;visited.add(n);while(stack.length){let k=stack.pop(),xx=k%S,yy=Math.floor(k/S);size++;for(let dy of [-1,0,1])for(let dx of [-1,0,1]){let u=xx+dx,v=yy+dy,j=v*S+u;if(mask(u,v)&&!visited.has(j)){visited.add(j);stack.push(j)}}}parts.push(size)}
 }
 return {edges,opaque,colors:colors.size,bounds:[minx,miny,maxx,maxy],parts:parts.sort((a,b)=>b-a)};
}
for(let [label,frames,keys,num,ps] of [['hero',hs,heroes,18,poses],['enemy',es,ids,5,enemyPoses]]){
 let errors=[];frames.forEach((a,i)=>{const m=measure(a);if(m.edges||m.parts.length>1)errors.push([keys[Math.floor(i/num)],label==='hero'?Math.floor((i%num)/6):'',ps[i%ps.length],m.edges,m.bounds,m.parts]);});console.log(label,'margin/connectivity issues:',errors.length,JSON.stringify(errors));
}
// Environment deliberately muted behind the high-contrast actors. Repeating tile
// seams wrap on the same logical grid; clusters replace photorealistic noise.
const biomes=['forest','ruins','mire','frost','ash','crypt','forge','trail'];
const tiles={
 forest:['#333c31','#3d4936','#29372c','#545641','#62634a'],
 ruins:['#393c39','#4e5049','#2b2d30','#68665a','#353e32'],
 mire:['#303e36','#414f3a','#243333','#4d6043','#5b6750'],
 frost:['#586f78','#687e86','#435862','#a7bdc2','#81989f'],
 ash:['#413635','#4c3d36','#362d30','#6b4b3d','#765547'],
 crypt:['#323539','#42464a','#22282d','#58595d','#3c423e'],
 forge:['#42352f','#55423a','#302b2c','#785548','#644337'],
 trail:['#3c4033','#505044','#30372e','#68624d','#5b603d']
};
function terrainTile(id){
 const size=80,a=new Art(size,size),[base,hi,lo,stone,moss]=tiles[id];
 let seed=243+biomes.indexOf(id)*712;
 const rnd=n=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return (seed>>>12)%n};
 const dot=a.dot.bind(a);a.dot=(x,y,c)=>dot(((x%size)+size)%size,((y%size)+size)%size,c);
 a.rect(0,0,size,size,base);
 if(['ruins','crypt','forge'].includes(id)){
  for(let row=0;row<5;row++)for(let col=0;col<4;col++){
   let x=col*20+(row%2)*10,y=row*16;
   a.rect(x,y,20,16,lo);a.rect(x+1,y+1,18,14,base);
   a.rect(x+2,y+2,16,2,hi);a.rect(x+1,y+3,2,10,hi);
   a.rect(x+3,y+14,15,1,lo);a.rect(x+18,y+3,1,11,lo);
   if(rnd(3)===0){a.path([[x+9,y+3],[x+9,y+7],[x+13,y+9]],lo);}
   if(rnd(2)===0){a.rect(x+2,y+11,5,2,moss);a.rect(x+4,y+10,3,1,moss);}
  }
 }else{
  for(let i=0;i<92;i++){
   let x=rnd(80),y=rnd(80),w=3+rnd(8),h=2+rnd(4),c=i%4===0?lo:hi;
   a.poly([[x,y+1],[x+2,y],[x+w-1,y],[x+w,y+2],[x+w-2,y+h],[x+1,y+h]],c);
  }
  for(let i=0;i<18;i++){
   let x=rnd(80),y=rnd(80);
   if(id==='frost'){a.path([[x,y],[x+3,y+1],[x+5,y+4],[x+10,y+5]],stone);a.dot(x+3,y+2,moss);}
   else if(id==='mire'){a.rect(x,y,5,3,lo);a.rect(x+1,y,3,1,moss);}
   else{a.rect(x,y,3,2,lo);a.rect(x,y,2,1,stone);a.rect(x+5,y-2,2,2,moss);a.dot(x+6,y-3,hi);}
  }
  for(let i=0;i<19;i++){
   const x=rnd(80),y=rnd(80);
   if(id==='forest'||id==='trail'||id==='mire'){a.path([[x-2,y-3],[x,y],[x+3,y-4]],moss);a.dot(x,y+1,lo);}
   else if(id==='ash')a.line([x,y],[x+3,y+1],moss);
  }
 }
 return a;
}
const props=['pine','deadTree','rock','shrub','column','ruin','willow','stump','snowpine','ice','obsidian','charred','chest','openChest','altar','shrine','sarcophagus','brazier','bones','crates','crow','hound','wisp'];
function scenery(id){
 const a=new Art(48,48,2),bark='#674d3b',wood='#8b6c4e',forest='#405d46',leaf='#718758',stone='#676b67',stoneDark='#45494a',stoneHi='#a0a295';
 if(['pine','snowpine'].includes(id)){
  a.part([[20,22],[27,22],[27,42],[22,44],[19,41]],bark);a.line([22,32],[22,41],wood,2);
  for(let i=2;i>=0;i--){let y=4+i*9,w=9+i*4;
   a.part([[24,y],[24-w,y+16],[24-w+5,y+15],[24-w+2,y+19],[24,y+17],[24+w-2,y+19],[24+w-5,y+15],[24+w,y+16]],id==='snowpine'?'#5c7478':forest);
   a.poly([[24,y+2],[24-w+3,y+15],[24-w+8,y+14],[24,y+12],[24+2,y+8]],id==='snowpine'?'#b4c9cb':leaf);
   a.line([24-w+4,y+17],[23,y+14],id==='snowpine'?'#d8e0d7':'#85975f');
  }
 }else if(['deadTree','charred','willow'].includes(id)){
  const c=id==='charred'?'#45403c':bark,l=id==='charred'?'#6b5146':wood;
  a.part([[18,43],[20,25],[18,12],[25,9],[29,24],[28,38],[34,43]],c);a.line([23,13],[23,39],l,3);
  for(let [pts,w] of [[[[22,30],[12,19],[9,9],[5,6]],5],[[[26,23],[34,14],[35,6],[40,3]],4],[[[20,17],[17,7],[20,3]],3],[[[30,20],[41,18],[43,12]],3]]){a.path(pts,ink,w+2);a.path(pts,c,w);a.path(pts,l,1);}
  if(id==='willow'){for(let x=7;x<=39;x+=5){let y=8+(x%3)*2;a.part([[x,y],[x+7,y+3],[x+5,y+18],[x+6,y+25],[x+2,y+20],[x-2,y+10]],forest);a.line([x+1,y+5],[x+1,y+19],leaf,2);}}
 }else if(['rock','ice','obsidian'].includes(id)){
  let [c,l,d]=id==='ice'?['#6e9baa','#c5dfe2','#456871']:id==='obsidian'?['#5b515c','#9a7772','#3e343e']:[stone,stoneHi,stoneDark];
  a.part([[7,34],[11,20],[21,8],[33,13],[41,26],[40,38],[30,43],[15,42]],c);
  a.poly([[11,23],[21,10],[30,14],[27,27],[13,32]],l);a.poly([[29,19],[39,27],[37,37],[27,40],[22,33]],d);
  a.path([[21,10],[17,24],[21,30],[16,39]],d,2);
  if(id!=='rock'){a.part([[24,35],[27,17],[34,6],[40,15],[33,36]],c);a.line([34,8],[29,28],l,2);}
 }else if(id==='shrub'){
  a.part([[6,32],[9,21],[17,15],[22,18],[27,10],[35,14],[39,22],[43,33],[33,41],[15,40]],forest);
  for(let [x,y] of [[9,28],[15,19],[23,23],[29,15],[35,27],[23,34]]){a.poly([[x-4,y],[x,y-4],[x+5,y],[x+1,y+5]],leaf);a.line([x-1,y+2],[x+2,y-1],'#9aa367');}
 }else if(id==='stump'){
  a.part([[12,22],[17,16],[30,16],[35,22],[36,38],[43,43],[25,41],[9,44],[12,35]],bark);a.path([[16,24],[15,37],[12,42]],wood,3);a.oval(24,21,11,5,wood);a.oval(24,21,7,3,'#b48e60');a.path([[20,20],[26,20],[28,22]],bark);
 }else if(['column','ruin','sarcophagus','altar','shrine'].includes(id)){
  if(id==='column'){
   a.part([[11,38],[16,35],[16,6],[32,6],[32,35],[37,38],[37,43],[11,43]],stone);a.rect(19,8,3,28,stoneHi);a.rect(29,8,2,28,stoneDark);a.rect(13,39,21,2,stoneHi);a.path([[17,6],[22,2],[26,5],[29,3],[32,6]],stoneHi,2);
  }else if(id==='ruin'){
   a.part([[5,39],[5,16],[13,13],[13,5],[21,5],[21,12],[29,12],[29,19],[39,18],[43,29],[42,42],[5,42]],stoneDark);
   for(let [x,y,w] of [[7,17,12],[8,28,14],[22,24,15],[26,34,15],[14,7,7],[22,15,6]]){a.rect(x,y,w,8,stone);a.rect(x,y,w,2,stoneHi);}
  }else if(id==='shrine'){
   a.part([[10,40],[13,34],[17,34],[17,11],[24,5],[31,11],[31,34],[35,34],[39,40],[36,43],[10,43]],stone);
   a.line([20,15],[20,33],stoneHi,2);a.poly([[24,12],[28,19],[24,25],[20,19]],'#95d9c0');a.rect(23,15,2,7,'#e3edd3');a.rect(14,37,21,2,stoneHi);
  }else{
   let y=id==='altar'?20:16;
   a.part([[8,y+5],[16,y],[34,y],[41,y+5],[37,41],[10,41]],stoneDark);
   a.part([[8,y+5],[16,y],[34,y],[41,y+5],[33,y+11],[15,y+11]],stone);
   a.line([16,y+2],[33,y+2],stoneHi,2);a.rect(13,y+13,20,3,stone);a.rect(15,37,20,2,stoneHi);
   if(id==='altar'){a.rect(22,y+5,4,2,gold);a.line([24,y+2],[24,y+8],gold);}
   else a.part([[18,y+3],[24,y-1],[31,y+3],[33,y+8],[16,y+8]],stoneHi);
  }
 }else if(['chest','openChest','crates'].includes(id)){
  a.part([[7,22],[15,15],[33,15],[42,22],[42,39],[34,43],[8,39]],bark);a.poly([[8,24],[32,24],[33,40],[8,37]],wood);a.rect(11,26,20,2,'#b5925f');a.rect(11,34,20,2,'#533b32');
  a.part([[8,22],[15,15],[33,15],[42,22],[33,26],[8,25]],id==='openChest'?ink:'#ae8854');a.line([14,18],[33,18],gold,2);a.line([13,25],[13,39],stoneDark,3);a.line([32,26],[32,41],stoneDark,3);
  if(id==='crates'){a.line([11,27],[31,38],bark,3);a.line([31,27],[11,38],bark,3);}
  else{a.rect(20,24,7,7,gold);a.rect(22,26,2,4,ink);}
  if(id==='openChest'){a.part([[9,21],[9,7],[34,7],[42,17],[42,22],[33,17],[15,17]],wood);a.rect(14,10,20,2,gold);}
 }else if(id==='brazier'){
  a.part([[13,21],[36,21],[31,30],[27,33],[28,41],[36,43],[12,43],[21,40],[22,32],[17,29]],stoneDark);a.rect(13,22,22,3,stoneHi);
  a.part([[17,21],[14,14],[21,16],[22,6],[27,3],[27,13],[32,9],[35,19],[29,23]],'#c36c40');a.poly([[21,21],[21,16],[25,11],[26,18],[31,14],[30,21]],'#f8c26d');
 }else if(id==='bones'){
  a.oval(24,27,9,10,bone);a.rect(19,25,4,4,ink);a.rect(26,25,4,4,ink);a.rect(23,31,3,3,ink);a.rect(20,35,9,3,bone);a.line([9,35],[33,43],bone,3);a.line([12,43],[36,35],bone,3);
 }else if(id==='hound'){return monster('wolf','idle');}
 else if(id==='crow'){
  a.part([[6,24],[13,13],[21,21],[25,15],[29,12],[33,15],[41,19],[33,21],[31,29],[25,33],[22,40],[15,33],[10,34]],'#514b69');a.poly([[7,24],[14,16],[20,24],[16,29]],'#756b90');a.rect(29,16,2,2,gold);
 }else if(id==='wisp'){
  a.part([[24,4],[32,14],[36,24],[31,33],[24,43],[16,32],[13,23],[18,12]],'#4a7e79');a.part([[24,10],[29,18],[31,24],[24,35],[18,24],[21,16]],'#9bddc7');a.rect(23,18,3,11,'#e7f6dc');
 }
 a.outline();return a;
}
const terrains=biomes.map(terrainTile),tileAtlas=new Art(4*80,2*80);
terrains.forEach((f,i)=>tileAtlas.paste(f,(i%4)*80,Math.floor(i/4)*80));png(tileAtlas,path.join(out,'terreno.png'));
const sceneryFrames=props.map(scenery);atlas(sceneryFrames,'objetos.png',8);
for(let i=0;i<sceneryFrames.length;i++){const m=measure(sceneryFrames[i]);if(m.edges||m.parts.length!==1)throw Error('Environment component/margin: '+props[i]+' '+JSON.stringify(m));}
let manifest={cell:S,cols:COLS,heroes,heroPoses:poses,enemies:ids,enemyPoses,biomes,terrainCell:80,props,propCols:8};
fs.writeFileSync(path.join(root,'data/pixel-art.json'),JSON.stringify(manifest,null,2)+'\n');
let frames=hs.concat(es),keys=new Set(frames.map(a=>require('node:crypto').createHash('sha256').update(a.p).digest('hex')));
console.log('Keyframes:',frames.length,'unique:',keys.size,'scenery:',props.length,'tiles:',terrains.length);
for(const a of frames){let m=measure(a);if(m.edges||m.parts.length!==1||m.opaque<600||m.colors>32)throw Error('Sprite quality failure: '+JSON.stringify(m));for(let i=3;i<a.p.length;i+=4)if(a.p[i]!==0&&a.p[i]!==255)throw Error('Non-binary alpha');}
if(keys.size!==frames.length)throw Error('Reused frame pixels');
console.log('PIXEL ART PASS: all actor frames opaque-or-transparent, unique, clear margin and one connected silhouette.');
