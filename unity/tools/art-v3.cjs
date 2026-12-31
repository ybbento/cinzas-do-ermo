/* Cinzas do Ermo — Unity 2.1.3 original pilot art, derived from the project-owned native pixel-art.cjs.
 * Pixel primitives, hand-authored silhouettes/palettes and articulated poses.
 * No sampled/generated image pixels, no smoothing, no external dependencies.
 * Regenerate: node native/tools/pixel-art.cjs
 */
const fs=require('node:fs'), path=require('node:path'), zlib=require('node:zlib');
const root=path.resolve(process.argv[2]), out=path.resolve(process.argv[3]);
const cat=require(path.join(root,'data/catalog.json')), S=96, COLS=16;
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
function edrik(dir,pose,weapon="blade"){
 const a=new Art(96,96), side=dir===2, back=dir===1;
 const edge='#25251f', c0='#253b35',c1='#37554a',c2='#4d6b58',c3='#78947a',
       l0='#382e28',l1='#544136',l2='#735943',l3='#987b57',
       m0='#3c4c52',m1='#687b80',m2='#9baeb0',m3='#cbd4c9',
       skin0='#795a45',skin1='#aa8260',skin2='#c9a27b',hair='#46382f', brass='#c2a368', blade0='#7a9499',blade1='#e0dfce';
 const run=pose.startsWith('step'), passing=pose==='stepC'||pose==='stepD', step=pose==='stepA'||pose==='stepC'?1:-1, dash=pose==='dash',lunge=pose==='lunge',bowing=pose==='guard'||pose==='ward',attack=['cut1','cut2','cleave','lunge','attack'].includes(pose);
 const x=48+(side&&(dash||lunge)?3:0), y=16+(dash?7:lunge?4:bowing?2:run?(passing?0:2):pose==='idleB'?1:pose==='recover'?3:0);
 const torso=side?10:13,hip=side?7:10,tail=side?(dash?-15:lunge?-8:run?(passing?-3:-6):attack?-5:pose==='idleB'?-2:0):0;
 const feet=side?[x-5-(dash?15:lunge?10:run?step*(passing?3:8):0),x+4+(dash?5:lunge?8:run?step*(passing?3:7):0)]:[x-8-(dash?3:0)+(run&&passing?step*2:0),x+8+(dash?3:0)-(run&&passing?step*2:0)];
 const floor=[85-(run&&step===1?(passing?3:7):0),85-(run&&step===-1?(passing?3:7):0)];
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
 // Split brass belt clasp and understated repair stitches.
 a.rect(x-4,y+40,2,4,l3);a.rect(x+4,y+40,2,4,l3);
 if(!back){L([x-hip+3,y+34],[x-hip+5,y+36],m3,1);L([x+hip-5,y+34],[x+hip-3,y+36],m0,1);}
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
  case 'recover':hr=[x+12,y+39];hl=[x-10,y+32];tip=[x+28,76];break;
  case 'stepC':hl=[x-torso,y+38];hr=[x+torso,y+37];break;
  case 'stepD':hr=[x+torso+1,y+37];hl=[x-torso,y+39];break;
  case 'stepA':hl=[x-torso+1,y+40];hr=[x+torso+2,y+35];break;
  case 'stepB':hr=[x+torso+1,y+40];hl=[x-torso-1,y+35];break;
 }
 // Weapon-specific hand paths in combat: the same stance/cape/boots preserve the contact anchor.
 if(weapon!=="blade"){
  if(weapon==="spear"){
   if(pose==="guard"){hr=[x+9,y+38];hl=[x+1,y+29];tip=[x+26,y+12];}
   if(pose==="cut1"||pose==="cut2"||pose==="lunge"){hr=[x+15,y+31];hl=[x+4,y+35];tip=[89,y+27];}
   if(pose==="cleave"){hr=[x-13,y+27];hl=[x-3,y+34];tip=[7,y+26];}
  }else if(weapon==="greatsword"){
   if(pose==="guard"){hr=[x+7,y+21];hl=[x+2,y+26];tip=[x+2,5];}
   if(pose==="cut1"){hr=[x+16,y+18];hl=[x+8,y+24];tip=[83,y+4];}
   if(pose==="cut2"||pose==="lunge"){hr=[x+18,y+30];hl=[x+9,y+33];tip=[87,y+22];}
   if(pose==="cleave"){hr=[x-17,y+25];hl=[x-8,y+30];tip=[8,y+15];}
  }else if(weapon==="runeaxe"){
   if(pose==="guard"){hr=[x+9,y+18];hl=[x+4,y+26];tip=[x+23,8];}
   if(pose==="cut1"||pose==="lunge"){hr=[x+18,y+24];hl=[x+8,y+31];tip=[85,y+12];}
   if(pose==="cleave"){hr=[x-17,y+31];hl=[x-5,y+34];tip=[12,y+20];}
  }else if(weapon==="mace"){
   if(pose==="guard"){hr=[x+14,y+17];tip=[x+27,9];}
   if(pose==="cut1"){hr=[x+17,y+23];tip=[86,y+12];}
   if(pose==="cut2"||pose==="lunge"){hr=[x+16,y+34];tip=[88,y+42];}
  }else if(weapon==="fang"){
   if(pose==="guard"){hr=[x+9,y+32];tip=[x+18,y+17];}
   if(pose==="cut1"||pose==="cut2"){hr=[x+14,y+28];tip=[x+29,y+17];}
   if(pose==="cleave"){hr=[x-14,y+29];tip=[x-30,y+21];}
  }else if(weapon==="sabre"){
   if(pose==="guard"){hr=[x+11,y+25];tip=[x+25,y+8];}
   if(pose==="cut1"){hr=[x+18,y+23];tip=[84,y+5];}
   if(pose==="cut2"){hr=[x+14,y+35];tip=[86,y+48];}
  }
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
 if(weapon==="blade"){
 const V=(t,w)=>[Math.round(hx+dx*t+nx*w),Math.round(hy+dy*t+ny*w)];
 part([V(.16,-2),V(.82,-2),V(1,0),V(.82,3),V(.16,3)],blade0);
 L(V(.24,0),V(.92,0),blade1,2);L(V(.24,1),V(.76,1),m2);
 L(V(.13,-5),V(.13,5),edge,4);L(V(.13,-4),V(.13,4),brass,2);
 L(V(-.12,0),V(.10,0),l0,4);L(V(-.10,-1),V(.06,-1),l3);a.rect(hx-1,hy-1,3,3,skin1);
 }else{
  // Original silhouettes, all use the exact same hand and floor contact as the base pose.
  // Keep the complete weapon within the 96px cell in every wind-up/strike direction.
  let nx0=dx/len,ny0=dy/len;
  const maxLen={sabre:24,fang:19,runeaxe:27,spear:39,greatsword:34,mace:25}[weapon];
  let length=maxLen;
  while(length>9&&(hx+nx0*length<10||hx+nx0*length>85||hy+ny0*length<10||hy+ny0*length>77))length--;
  const V=(t,w)=>[Math.max(2,Math.min(93,Math.round(hx+nx0*length*t+nx*w))),Math.max(2,Math.min(80,Math.round(hy+ny0*length*t+ny*w)))];
  const shaft=(end=1)=>{L(V(-.14,0),V(end,0),edge,5);L(V(-.14,0),V(end,0),l2,3);L(V(.18,-1),V(end,-1),l3);};
  if(weapon==="sabre"){
   shaft(.20);part([V(.18,-2),V(.65,-3),V(1,-6),V(.90,0),V(.52,3),V(.18,2)],blade0);L(V(.25,-1),V(.67,-2),blade1,2);L(V(.67,-2),V(.98,-5),blade1);L(V(.12,-4),V(.12,4),brass,3);
  }else if(weapon==="fang"){
   shaft(.23);part([V(.20,-3),V(.48,-4),V(.61,-2),V(.83,-4),V(1,0),V(.68,2),V(.50,5),V(.20,3)],"#718a69");L(V(.28,-1),V(.89,0),"#bfdb99",2);L(V(.12,-4),V(.12,4),brass,2);
  }else if(weapon==="spear"){
   shaft(.85);part([V(.62,-4),V(1,0),V(.62,4),V(.71,0)],blade0);L(V(.72,0),V(.96,0),blade1,2);L(V(.60,-3),V(.60,3),brass,2);
  }else if(weapon==="greatsword"){
   shaft(.23);part([V(.17,-5),V(.78,-5),V(1,0),V(.78,5),V(.17,5)],blade0);L(V(.25,-2),V(.82,-2),blade1,2);L(V(.24,1),V(.85,1),m2,2);L(V(.12,-7),V(.12,7),brass,3);
  }else if(weapon==="runeaxe"){
   shaft(.96);part([V(.56,-2),V(.54,-8),V(.75,-10),V(1,-7),V(.93,-2),V(.95,4),V(.68,4)],m1);L(V(.58,-7),V(.75,-9),blade1,2);L(V(.75,-9),V(.97,-7),blade1,2);L(V(.70,-4),V(.86,-1),"#b7d7cc",2);L(V(.66,-1),V(.86,-4),"#b7d7cc",2);
  }else{
   shaft(.9);part([V(.65,-5),V(.91,-6),V(1,-3),V(1,3),V(.91,6),V(.65,5),V(.58,2),V(.58,-2)],m1);L(V(.70,-4),V(.92,-4),blade1,2);L(V(.70,3),V(.93,3),m0,2);L(V(.79,-4),V(.79,4),brass,2);
  }
  a.rect(hx-1,hy-1,3,3,skin1);
 }
 // A few wear pixels, not procedural noise; all detail follows materials.
 a.outline();return a;
}
const defs={
 husk:['revenant','moss'],wolf:['wolf','fur'],shade:['ghost','veil'],brute:['tree','bark'],spider:['spider','venom'],knight:['armor','blade'],elite:['tree','sentinel'],boss:['ghost','horns'],bell:['armor','bell'],
 mire:['tree','roots'],frostling:['armor','ice'],snowhound:['wolf','ice'],frostboss:['armor','glacier'],cinder:['revenant','fire'],ashscorpion:['spider','scorpion'],ashboss:['armor','furnace'],
 cryptwarden:['ghost','bone'],forgemaw:['armor','maw'],eclipse:['stag','moon'],mourner:['ghost','mourner'],slagwyrm:['wyrm','slag'],antlerking:['stag','gold'],crystalqueen:['armor','queen'],
 suneater:['armor','sun'],rootlord:['stag','root'],ironcolossus:['armor','colossus'],paleherald:['ghost','herald'],ironvow:['armor','duelist'],frostveil:['ghost','scythe'],gatecaptain:['armor','chains'],
 thornmatron:['tree','thorns'],cinderknell:['armor','brazier'],veilwarden:['ghost','bell'],moonfang:['wolf','moon'],nightveil:['ghost','night'],rotling:['revenant','fungus'],redharbinger:['wolf','red'],hollowabbot:['ghost','halo'],usurper:['armor','usurper']
};
function monster(id,pose,phase=1){
 const original=cat.monsters[id], artColors={husk:['#8dba82','#354d36'],wolf:['#b9a17e','#493d32'],shade:['#a9c5cd','#44596f'],brute:['#927954','#40392b'],elite:['#b9a06e','#53432f'],boss:['#b4a9c6','#40364e'],eclipse:['#ded1ee','#4a3b5d'],spider:['#a68f66','#514f31'],knight:['#9e9c96','#474a45']}, d={...original,color:artColors[id][0],dark:artColors[id][1]},[family,feature]=defs[id],a=new Art(48,48,2),r=ramp(d.color,d.dark),[c0,c1,c2,c3]=r;
 const step=pose==='stepA'?1:pose==='stepB'?-1:pose==='stepC'?0:pose==='stepD'?0:0,atk=pose==='attack',wind=pose==='wind',recover=pose==='recover',y=wind?3:atk?-2:recover?2:pose==='stepC'?1:pose==='stepD'?-1:pose==='idleB'?1:0;
 const glow=feature==='fire'||['furnace','sun','brazier','maw','slag','colossus'].includes(feature)?'#ffba65':feature==='venom'||feature==='fungus'||feature==='roots'||feature==='thorns'?'#b8e170':feature==='red'?'#ffb0a2':feature==='ice'||feature==='glacier'||feature==='queen'?'#e1f6ef':'#f3e4c4';
 if(family==='wolf'||family==='stag'){
  const stag=family==='stag', x=atk?2:wind?-2:recover?-1:0, bodyY=(stag?25:29)+y, headY=(stag?17:24)+y;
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
  a.path([[12+x,bodyY-5],[17+x,bodyY-3],[21+x,bodyY-5]],c0,1);a.path([[25+x,bodyY-5],[28+x,bodyY-3],[30+x,bodyY-5]],c3,1);
  if(atk){a.poly([[37+x,headY+4],[43+x,headY+4],[41+x,headY+8],[37+x,headY+7]],black);a.dot(40+x,headY+4,bone);a.dot(38+x,headY+5,bone)}
  if(stag){
   a.poly([[19+x,bodyY-6],[24+x,bodyY-8],[27+x,bodyY-3],[23+x,bodyY+1]],'#796b94');a.line([23+x,bodyY-6],[25+x,bodyY-3],'#ede0f5',1);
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
  if(feature==='bark'){a.path([[16,cy-4],[18,cy+2],[15,cy+6]],'#64734a',2);a.path([[28,cy-7],[29,cy-1],[31,cy+1]],c0,2);}
  if(feature==='sentinel'){a.rect(18,cy+5,12,2,gold);shield(a,17,cy+5,c0,glow);a.path([[19,cy-11],[16,cy-16],[13,3]],c3,2);a.path([[29,cy-11],[32,cy-16],[35,3]],c3,2);}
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
  if(feature==='horns'){a.part([[19,cy+10],[24,cy+8],[29,cy+10],[24,cy+16]],c1);a.line([24,cy+10],[24,cy+14],'#d4b5e5',2);}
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
  if(feature==='moss'){a.path([[20+x,cy+1],[22+x,cy+3],[24+x,cy+1]],'#657b52',2);a.path([[18+x,cy+9],[21+x,cy+12]],c3,1);}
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
function scenery(id,variant=0){
 const a=new Art(48,48,2),bark='#674d3b',wood='#8b6c4e',forest='#304e3e',leaf='#5f7957',stone='#626b62',stoneDark='#384b45',stoneHi='#8a9684';
 if(['pine','snowpine'].includes(id)){
  a.part([[20,22],[27,22],[27,42],[22,44],[19,41]],bark);a.line([22,32],[22,41],wood,2);
  for(let i=2;i>=0;i--){let y=4+i*9,w=9+i*4+(variant===1?(i===1?2:-1):0);
   a.part([[24,y],[24-w,y+16],[24-w+5,y+15],[24-w+2,y+19],[24,y+17],[24+w-2,y+19],[24+w-5,y+15],[24+w,y+16]],id==='snowpine'?'#5c7478':forest);
   a.poly([[24,y+2],[24-w+3,y+15],[24-w+8,y+14],[24,y+12],[24+2,y+8]],id==='snowpine'?'#b4c9cb':leaf);
   a.line([24-w+4,y+17],[23,y+14],id==='snowpine'?'#d8e0d7':'#718c62');
   a.poly([[25,y+4],[24+w-2,y+15],[24+w-7,y+14],[24,y+12]],'#294638');a.path([[24-w+7,y+14],[24-w+10,y+11],[24-w+12,y+11]],'#4b6b4d');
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
  if(id==='rock'){a.poly([[11,28],[14,26],[18,29],[16,32],[11,32]],'#556d46');a.poly([[26,37],[30,34],[35,37],[32,40]],'#4e6648');if(variant===1){a.poly([[15,19],[22,14],[26,16],[24,22],[17,25]],'#58734d');a.path([[26,21],[24,27],[29,31]],d,1);}}
  if(id!=='rock'){a.part([[24,35],[27,17],[34,6],[40,15],[33,36]],c);a.line([34,8],[29,28],l,2);}
 }else if(id==='shrub'){
  a.part([[6,32],[9,21],[17,15],[22,18],[27,10],[35,14],[39,22],[43,33],[33,41],[15,40]],forest);
  for(let [x,y] of (variant===1?[[10,30],[15,23],[22,18],[29,25],[34,18],[36,29],[22,34]]:[[9,28],[15,19],[23,23],[29,15],[35,27],[23,34]])){a.poly([[x-5,y],[x-3,y-3],[x+1,y-5],[x+4,y-2],[x+5,y+1],[x+1,y+4],[x-3,y+3]],leaf);a.line([x-2,y+1],[x+1,y-2],'#829266');a.dot(x+2,y+2,'#405b43');}
 }else if(id==='stump'){
  a.part([[12,22],[17,16],[30,16],[35,22],[36,38],[43,43],[25,41],[9,44],[12,35]],bark);a.path([[16,24],[15,37],[12,42]],wood,3);a.oval(24,21,11,5,wood);a.oval(24,21,7,3,'#b48e60');a.path([[16,29],[18,32],[17,38]],'#59784b',2);a.path([[20,20],[26,20],[28,22]],bark);
 }else if(['column','ruin','sarcophagus','altar','shrine'].includes(id)){
  if(id==='column'){
   a.part([[11,38],[16,35],[16,6],[32,6],[32,35],[37,38],[37,43],[11,43]],stone);a.rect(19,8,3,28,stoneHi);a.rect(29,8,2,28,stoneDark);a.rect(13,39,21,2,stoneHi);a.path([[17,6],[22,2],[26,5],[29,3],[32,6]],stoneHi,2);
  }else if(id==='ruin'){
   a.part([[5,39],[5,16],[13,13],[13,5],[21,5],[21,12],[29,12],[29,19],[39,18],[43,29],[42,42],[5,42]],stoneDark);
   for(let [x,y,w] of [[7,17,12],[8,28,14],[22,24,15],[26,34,15],[14,7,7],[22,15,6]]){a.rect(x,y,w,8,stone);a.rect(x,y,w,2,stoneHi);a.rect(x+2,y+5,Math.min(w-3,5),1,'#526f4c');}
  }else if(id==='shrine'){
   a.part([[10,40],[13,34],[17,34],[17,11],[24,5],[31,11],[31,34],[35,34],[39,40],[36,43],[10,43]],stone);
   a.line([20,15],[20,33],stoneHi,2);a.poly([[24,12],[28,19],[24,25],[20,19]],'#95d9c0');a.rect(23,15,2,7,'#e3edd3');a.rect(14,37,21,2,stoneHi);a.path([[17,32],[17,34],[21,36]],'#57764c',2);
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
 }else if(id==="cursedChest"){
  a.part([[7,22],[15,15],[33,15],[42,22],[41,39],[32,43],[8,39]],"#3f344a");
  a.part([[8,22],[15,15],[33,15],[42,22],[32,26],[8,25]],"#6b536e");
  a.line([12,26],[12,39],"#9c849f",3);a.line([33,26],[33,40],"#9c849f",3);
  a.part([[19,25],[24,21],[29,25],[24,33]],"#c095da");a.line([24,24],[24,29],"#f1c7f2",2);
  a.path([[9,30],[16,31],[19,35],[27,35],[32,37],[40,33]],"#84599c",1);
 }else if(id==="caravan"){
  a.part([[5,19],[10,11],[31,11],[40,18],[41,32],[6,32]],"#705d44");
  a.part([[8,19],[14,9],[29,9],[36,19],[34,27],[8,27]],"#b7a47c");
  a.line([17,10],[15,26],"#e3ce9d",2);a.line([29,10],[31,26],"#755d49",2);
  a.rect(6,28,34,5,"#785539");a.line([40,29],[45,26],wood,2);
  for(let x of [13,34]){a.oval(x,35,6,7,ink);a.oval(x,35,4,5,wood);a.line([x-3,35],[x+3,35],gold);a.line([x,31],[x,39],gold);}
 }else if(id==="banner"){
  a.line([21,43],[21,6],ink,4);a.line([21,43],[21,6],wood,2);a.part([[23,7],[38,10],[36,25],[29,20],[23,23]],"#845c52");a.line([24,10],[35,12],"#c29a73",2);a.part([[25,13],[30,11],[33,16],[29,20]],"#d2b78a");
  a.part([[14,43],[17,38],[26,38],[29,43]],stoneDark);
 }else if(id==="fragment"){
  a.part([[14,39],[11,29],[18,13],[27,7],[36,19],[32,34],[25,42]],"#6b6580");
  a.part([[18,29],[23,13],[27,10],[30,22],[25,35]],"#ba9bd2");a.line([23,17],[24,31],"#ebe0f1",2);a.line([14,36],[21,38],"#8c75ad",2);
 }else if(id==="wayLedger"){
  a.part([[6,38],[9,29],[35,27],[42,35],[38,43],[10,43]],stoneDark);
  a.part([[9,27],[14,15],[36,15],[40,28],[34,36],[12,35]],"#574639");
  a.part([[12,26],[15,17],[25,19],[25,32],[12,31]],"#ccbb91");
  a.part([[25,19],[35,17],[37,27],[34,32],[25,32]],"#ab9b7d");a.line([25,20],[25,31],"#776952",1);
  for(let y of [22,25,28]){a.line([16,y],[22,y],"#665e4d");a.line([28,y],[34,y],"#71604e");}a.line([20,18],[20,32],"#9e654b",1);
 }else if(id==="brokenSeal"){
  a.part([[9,38],[16,32],[32,32],[40,38],[38,43],[10,43]],stoneDark);
  a.part([[12,35],[12,13],[21,7],[32,10],[37,18],[34,37],[28,40],[16,39]],stone);
  a.path([[15,33],[15,15],[22,11],[31,14],[34,19]],stoneHi,2);
  a.part([[18,22],[24,15],[31,22],[26,29],[20,28]],"#b1a683");
  a.path([[26,11],[23,19],[28,24],[21,30],[24,38]],ink,2);a.line([28,29],[31,33],"#a9d3e1",2);
 }else if(id==="surveyStake"){
  a.part([[7,41],[13,36],[34,36],[40,41],[37,44],[11,44]],stoneDark);
  a.part([[20,41],[20,8],[26,5],[29,9],[27,41]],wood);
  a.part([[9,14],[13,10],[38,12],[40,17],[35,23],[11,21]],bark);
  a.path([[13,14],[35,16],[31,19]],"#c9ae7f",2);a.part([[18,26],[23,23],[30,27],[27,33],[20,32]],"#607b86");
  a.line([22,27],[26,27],"#a9d3e1",2);a.line([23,9],[23,40],"#b59b72",1);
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

const heroPoses=['idle','idleB','stepA','stepC','stepB','stepD','guard','recover','dash','cut1','cut2','cleave','lunge','ward','oath'];
const enemyPoses=['idle','stepA','stepC','stepB','stepD','wind','attack','recover'];
const enemyIds=['husk','wolf','shade','brute','elite','boss','eclipse','spider','knight'];
const props=['pine','deadTree','rock','shrub','column','ruin','stump','shrine','brazier','bones','chest','openChest','altar'];
const heroFrames=[0,1,2].flatMap(dir=>heroPoses.map(p=>edrik(dir,p)));
function anchorFeet(a){
 let bottom=0,top=a.h;for(let y=0;y<a.h;y++)for(let x=0;x<a.w;x++)if(a.p[(y*a.w+x)*4+3]){bottom=Math.max(bottom,y+1);top=Math.min(top,y);}
 const shift=92-bottom;if(top+shift<1)throw Error("Creature pivot would clip");const b=new Art(96,96);
 for(let y=top;y<bottom;y++)a.p.copy(b.p,(y+shift)*a.w*4,y*a.w*4,(y+1)*a.w*4);return b;
}
const monsterFrames=enemyIds.flatMap(id=>enemyPoses.map(p=>['spider','knight'].includes(id)?anchorFeet(monster(id,p)):monster(id,p)));
const propVariants=['pine','rock','shrub'];
const propFrames=props.map(id=>scenery(id)).concat(propVariants.map(id=>scenery(id,1)));
atlas(heroFrames,'edrik-v3.png',15);
for(const weapon of ['sabre','runeaxe','fang','spear','greatsword','mace'])atlas([0,1,2].flatMap(dir=>heroPoses.map(p=>edrik(dir,p,weapon))),'edrik-'+weapon+'.png',15);atlas(monsterFrames,'creatures-v3.png',8);atlas(propFrames,'props-v3.png',8);
const eventProps=['cursedChest','caravan','banner','fragment'];atlas(eventProps.map(id=>scenery(id)),'ecos-props.png',4);
const narrativeProps=['wayLedger','brokenSeal','surveyStake'];atlas(narrativeProps.map(id=>scenery(id)),'narrative-props.png',3);
// Dedicated arsenal icons for the three previously text-only weapon categories.
function weaponIcon(id){
 const a=new Art(96,96),L=(p,q,c,w=1)=>a.line(p,q,c,w),golden="#c2a368",metal="#7a9499",hi="#e0dfce";
 if(id==="spear"){L([24,81],[65,29],ink,8);L([24,81],[65,29],leatherLight,5);a.part([[56,31],[78,12],[75,39],[67,32]],metal);L([63,30],[75,16],hi,2);L([57,35],[70,45],golden,4);}
 else if(id==="greatsword"){L([23,77],[40,58],ink,11);L([23,77],[40,58],leatherLight,7);a.part([[36,56],[65,17],[83,10],[81,27],[50,67]],metal);L([44,55],[77,15],hi,3);L([36,47],[58,66],ink,9);L([36,47],[58,66],golden,5);}
 else {L([27,77],[62,37],ink,12);L([27,77],[62,37],leatherLight,7);a.part([[49,33],[62,16],[80,22],[86,39],[75,53],[57,49]],metal);L([58,25],[77,31],hi,4);L([65,20],[77,48],golden,3);}
 a.outline();return a;
}
atlas(["spear","greatsword","mace"].map(weaponIcon),"weapon-icons.png",3);
function hash(x,y,seed=0){let n=Math.imul(x+13001,374761393)^Math.imul(y+17003,668265263)^Math.imul(seed+97,1274126177);n=Math.imul(n^(n>>>13),1274126177);return (n^(n>>>16))>>>0;}
const ground=new Art(2050,1300);
function noise(x,y,size,seed){const i=Math.floor(x/size),j=Math.floor(y/size),sx=x/size-i,sy=y/size-j;
 const f=sx*sx*(3-2*sx),g=sy*sy*(3-2*sy),v=(u,v)=>(hash(u,v,seed)%1000)/999;
 const a=v(i,j)*(1-f)+v(i+1,j)*f,b=v(i,j+1)*(1-f)+v(i+1,j+1)*f;return a*(1-g)+b*g;}

const grass=['#2b3b32','#304035','#344438','#38483b','#3c4b3c'], dirt=['#4f5145','#545447','#59574a','#5f5a4b','#645e4f'];
const grassL=['#46604a','#536b50','#3b5942'], dirtL=['#736d57','#68644f','#494c40'];
 const ruined=['#353d3b','#3a4341','#424a46','#484e49','#4d554e'], dead=['#393b30','#3e4134','#444638','#48493b','#4d4c3f'], fog=['#2c3938','#31423e','#354744','#3d4c47','#41504b'];
function road(x,y){const wx=x*2-2050,wy=y*2-1300,center=105*Math.sin(wx/440)+57*Math.sin(wx/250);return Math.min(Math.abs(wy-center)-86,wy<0&&wy>-330?Math.abs(wx+220)-48:500);}
for(let y=0;y<ground.h;y++)for(let x=0;x<ground.w;x++){
 let detail=hash(x,y,5), distance=road(x,y)+(noise(x,y,12,3)-.5)*13;
 let shade=noise(x,y,32,1)*.55+noise(x,y,95,9)*.30+noise(x,y,9,6)*.15;
 let onRoad=distance< -5 || distance<8&&detail%13>distance+5;
 let wx=x*2-2050,wy=y*2-1300;
 let pal=onRoad?dirt:wx>1500?ruined:wx< -1500?dead:Math.abs(wy)>1000?fog:grass, color=pal[Math.min(4,Math.floor(shade*5))];
 if(onRoad&&Math.abs(distance)<6)color='#485244';
 if(detail%59===0)color=onRoad?dirtL[detail%3]:grassL[detail%3];
 ground.rawDot(x,y,color);
}
// Low-contrast coherent clusters; no new collision or gameplay geography.
for(let y=8;y<ground.h-7;y+=7)for(let x=8;x<ground.w-7;x+=7){
 let r=hash(x,y,23);if(r%100>35)continue;let px=x+(r>>>8)%6,py=y+(r>>>16)%6,onRoad=road(px,py)<4;
 if(onRoad){if(r%5===0){ground.poly([[px-2,py],[px+1,py-2],[px+4,py],[px+2,py+1]],'#6c6655');ground.line([px-1,py+1],[px+3,py+1],'#49493d');}
 else if(r%6===0){ground.line([px-2,py],[px+2,py+1],'#514d41');}}
 else {let c=grassL[r%3];ground.path([[px-2,py-2],[px,py],[px,py-3]],c);if(r%4===0)ground.path([[px,py],[px+3,py-3]],'#52644c');if(r%13===0){ground.rect(px+2,py+2,2,1,'#737558');}}
}
png(ground,path.join(out,'vale-ground.png'));
// Cordilheira: three original actor silhouettes and six regional props.
// Draw at the 48-logical pixel scale directly to 96 physical pixels.
function frozenActor(id,pose){
 const a=new Art(48,48,2),walk=pose.startsWith('step'),step=pose==='stepA'||pose==='stepC'?1:-1,pass=pose==='stepC'||pose==='stepD',wind=pose==='wind',atk=pose==='attack',rec=pose==='recover';
 const shift=wind?-2:atk?2:rec?1:walk&&pass?-1:0, stride=walk?step*(pass?2:5):atk?4:0;
 const dark='#283c50',mid='#52788a',ice='#8fb5c2',hi='#d0e4e3',glow='#dff6ed',blue='#70a5b1';
 if(id==='snowhound'){
  const bx=24+shift,by=wind?25:atk?21:rec?26:walk?24+(pass?0:1):24;
  // Far legs and tail attach to the trunk; angular crystal plates read against snow.
  for(const [x,t] of [[bx-10,-1],[bx+8,1]]){limb(a,[[x,by+3],[x+t*stride,by+10],[x+t*stride,42-(walk&&t*step>0?3:0)]],dark,3);}
  a.part([[bx-14,by+2],[bx-20,by-3],[bx-21,by-10],[bx-16,by-6],[bx-10,by-5]],mid);
  a.part([[bx-15,by-5],[bx-7,by-10],[bx+7,by-9],[bx+13,by-4],[bx+12,by+6],[bx+4,by+9],[bx-8,by+8],[bx-15,by+4]],ice);
  a.poly([[bx-13,by-5],[bx-7,by-9],[bx+5,by-8],[bx+2,by-3],[bx-7,by-1]],hi);
  a.part([[bx-6,by-8],[bx-1,by-14],[bx+3,by-7],[bx+7,by-12],[bx+9,by-5]],blue);
  for(const [x,t] of [[bx-9,1],[bx+8,-1]]){limb(a,[[x,by+4],[x+t*stride,by+11],[x+t*stride+t,44-(walk&&t*step>0?2:0)]],mid,4,true);}
  const hx=bx+(atk?9:10),hy=by+(wind?0:-5);
  a.part([[hx-5,hy-2],[hx-5,hy-11],[hx,hy-7],[hx+3,hy-10],[hx+6,hy-4],[hx+9,hy],[hx+8,hy+4],[hx+1,hy+5],[hx-4,hy+3]],mid);
  a.poly([[hx-4,hy-2],[hx,hy-6],[hx+5,hy-2],[hx+6,hy+1]],hi);a.rect(hx+2,hy-1,2,2,glow);a.rect(hx+7,hy+1,2,2,dark);
 }else if(id==='frostling'){
  const x=24+shift,y=wind?10:atk?13:rec?14:walk&&pass?11:12;
  for(const [sign,z] of [[-1,0],[1,1]]){const fx=x+sign*(7+stride),fy=44-(walk&&step===sign?3:0);
   a.part([[x+sign*4,y+18],[x+sign*9,y+16],[fx,fy-5],[fx+sign*4,fy],[fx-sign*4,fy]],mid);a.line([x+sign*6,y+19],[fx,fy-3],ice,2);}
  a.part([[x-11,y+4],[x-5,y],[x+5,y+1],[x+10,y+7],[x+7,y+19],[x,y+25],[x-8,y+19]],mid);
  a.poly([[x-10,y+6],[x-4,y+1],[x+1,y+4],[x-1,y+15],[x-7,y+18]],ice);
  a.part([[x-6,y+3],[x-5,y-6],[x-1,y-10],[x+5,y-5],[x+7,y+4],[x+1,y+9]],ice);
  a.poly([[x-4,y-5],[x-1,y-9],[x+1,y-2],[x-2,y+3]],hi);
  a.rect(x+1,y+1,3,2,dark);a.rect(x+2,y+1,1,1,glow);
  for(const sign of [-1,1]){
   const hx=x+sign*(atk?15:wind?14:11),hy=y+(wind?1:atk?10:rec?19:15+sign*stride*.5);
   a.part([[x+sign*6,y+5],[x+sign*12,y+6],[hx+sign*2,hy-3],[hx+sign*4,hy+1],[hx,hy+5],[hx-sign*4,hy+1]],mid);
   a.line([x+sign*9,y+7],[hx,hy],hi,2);}
  a.part([[x-2,y+8],[x+4,y+10],[x+2,y+16],[x-3,y+13]],blue);a.line([x-1,y+9],[x+1,y+13],glow);
 }else{
  const x=24+shift,y=wind?13:atk?14:rec?15:walk&&pass?13:14;
  // Broad asymmetrical elemental: stepped crown, faceted shoulders, suspended heart inset.
  for(const sign of [-1,1]){
   const fx=x+sign*(9+stride*.4),fy=44-(walk&&step===sign?2:0);
   a.part([[x+sign*4,y+18],[x+sign*11,y+18],[fx+sign*5,fy-3],[fx+sign*6,fy],[fx-sign*6,fy],[fx-sign*7,fy-5]],dark);
   a.poly([[x+sign*7,y+20],[fx+sign*4,fy-4],[fx-sign*2,fy-4]],ice);}
  a.part([[x-14,y+4],[x-9,y-3],[x+7,y-3],[x+14,y+4],[x+12,y+16],[x+5,y+26],[x-7,y+25],[x-13,y+17]],mid);
  a.poly([[x-13,y+5],[x-8,y],[x-1,y+4],[x-4,y+15],[x-11,y+18]],ice);
  a.poly([[x+1,y+2],[x+10,y+2],[x+11,y+15],[x+3,y+21]],blue);
  a.part([[x-9,y+2],[x-10,y-6],[x-5,y-11],[x-1,y-7],[x+2,y-11],[x+8,y-5],[x+9,y+3],[x+2,y+7],[x-4,y+6]],ice);
  a.poly([[x-7,y-5],[x-4,y-10],[x-3,y-1],[x-7,y+1]],hi);
  a.rect(x+1,y,4,2,dark);a.rect(x+2,y,2,1,glow);a.rect(x-6,y,3,2,dark);a.rect(x-5,y,1,1,glow);
  for(const sign of [-1,1]){
   const hx=x+sign*(atk?16:wind?17:16),hy=y+(wind?3:atk?14:rec?24:21+sign*stride*.6);
   a.part([[x+sign*9,y+4],[x+sign*15,y+1],[x+sign*18,y+6],[hx+sign*4,hy-5],[hx+sign*4,hy+4],[hx-sign*3,hy+7],[hx-sign*6,hy+1],[x+sign*10,y+12]],mid);
   a.poly([[x+sign*14,y+3],[x+sign*17,y+6],[hx+sign*3,hy-4],[hx-sign*2,hy]],ice);
   a.line([x+sign*14,y+5],[hx+sign*2,hy-4],hi,2);}
  a.part([[x,y+7],[x+5,y+12],[x+3,y+19],[x,y+22],[x-5,y+16],[x-4,y+10]],dark);
  a.part([[x,y+9],[x+3,y+13],[x,y+19],[x-3,y+14]],wind||atk?glow:blue);a.line([x,y+10],[x,y+15],hi,1);
 }
 a.outline();return anchorFeet(a);
}
function winterProp(id){
 const a=new Art(48,48,2),edge='#233541',dark='#3d5968',mid='#688692',ice='#b2cbd0',snow='#d4dfd9';
 if(id==='iceSpire'){
  a.part([[8,41],[5,31],[13,17],[20,27],[22,17],[25,3],[32,14],[35,31],[41,22],[43,40],[30,45],[18,44]],dark);
  a.poly([[25,4],[31,16],[29,37],[23,42],[21,18]],mid);a.poly([[25,4],[26,26],[23,38],[21,18]],ice);
  a.poly([[14,17],[18,29],[18,40],[9,37]],ice);a.poly([[41,22],[40,37],[33,41],[35,31]],mid);a.line([26,8],[27,22],snow,1);
 }else if(id==='frozenPine'){
  a.part([[19,44],[20,32],[9,34],[4,28],[13,23],[9,19],[19,12],[24,4],[29,12],[39,20],[35,22],[43,31],[29,34],[29,44]],dark);
  a.poly([[24,6],[20,14],[11,19],[23,17],[30,19],[37,20],[28,12]],snow);a.poly([[21,20],[10,26],[5,28],[22,26],[29,27],[38,29],[33,23]],ice);
  a.rect(22,34,5,10,'#665e58');
 }else if(id==='snowBoulder'){
  a.part([[4,37],[8,24],[18,18],[30,19],[38,25],[44,37],[38,43],[14,44]],dark);
  a.poly([[8,24],[17,18],[30,19],[38,25],[34,29],[24,26],[17,28],[11,33]],snow);a.poly([[14,34],[22,28],[35,30],[38,40],[26,42]],mid);
 }else if(id==='snowRuin'){
  a.part([[6,43],[6,17],[13,10],[20,14],[27,8],[36,12],[41,24],[42,43],[29,44],[29,28],[19,27],[18,44]],dark);
  a.poly([[6,17],[13,10],[20,14],[27,8],[36,12],[39,19],[32,18],[27,16],[20,22],[13,20],[8,24]],snow);
  a.rect(9,27,8,6,mid);a.rect(31,30,8,6,mid);a.line([19,16],[17,25],edge,2);
 }else if(id==='winterBeacon'){
  a.part([[12,43],[16,22],[13,14],[24,8],[35,14],[32,22],[36,43]],dark);
  a.part([[16,14],[22,5],[29,8],[32,16],[27,21],[20,21]],mid);a.poly([[22,6],[27,9],[28,15],[23,18],[19,14]],ice);
  a.rect(21,25,6,12,'#b9a175');a.rect(23,26,2,7,snow);
 }else if(id==='snowDrift'){
  a.part([[3,35],[10,28],[18,25],[27,26],[36,23],[43,31],[45,39],[34,43],[16,43],[6,40]],mid);a.poly([[4,35],[13,28],[25,31],[36,24],[43,32],[37,36],[23,35],[15,39]],snow);
 }else{
  a.part([[5,43],[6,27],[13,15],[19,10],[37,13],[43,28],[42,43]],dark);
  a.poly([[6,27],[13,15],[19,10],[37,13],[43,28],[31,23],[22,21],[13,29]],snow);
  a.part([[12,40],[14,30],[22,28],[31,32],[34,41]],'#5b4a40');a.rect(16,32,13,3,'#a28965');a.rect(22,33,4,7,'#c5aa77');a.rect(19,37,9,2,ice);
 }
 a.outline();return a;
}
const winterEnemyIds=['frostling','snowhound','frostboss'],winterProps=['iceSpire','frozenPine','snowBoulder','snowRuin','winterBeacon','snowDrift','buriedCache'];
atlas(winterEnemyIds.flatMap(id=>enemyPoses.map(p=>frozenActor(id,p))),'winter-creatures.png',8);
atlas(winterProps.map(winterProp),'winter-props.png',7);
const snowGround=new Art(2050,1300),winterIce=[[-910,-400],[380,460],[1110,-460]];
const snowPal=['#3c515e','#425864','#475d69','#4d646f','#546a75'],pathPal=['#626b6b','#677272','#707b79','#77817e','#7d8783'],icePal=['#547b8a','#5a8493','#63909d','#6e9ea7','#7baab2'];
function frostRoute(x){return 155*Math.sin(x/530)-65*Math.sin(x/230);}
for(let y=0;y<snowGround.h;y++)for(let x=0;x<snowGround.w;x++){
 const wx=x*2-2050,wy=y*2-1300,onIce=winterIce.some(([a,b])=>(wx-a)**2+(wy-b)**2<=142*142),roadDist=Math.abs(wy-frostRoute(wx));
 const v=noise(x,y,45,89)*.60+noise(x,y,13,37)*.18+noise(x,y,110,43)*.22,ix=Math.min(4,Math.floor(v*5));
 let pal=onIce?icePal:roadDist<111?pathPal:snowPal;
 if(onIce&&winterIce.some(([a,b])=>Math.abs(Math.hypot(wx-a,wy-b)-142)<5))pal=['#8eaeb4','#8eaeb4','#8eaeb4','#8eaeb4','#8eaeb4'];
 snowGround.rawDot(x,y,pal[ix]);
}
for(let y=7;y<snowGround.h-8;y+=9)for(let x=7;x<snowGround.w-8;x+=9){let r=hash(x,y,92);if(r%100>44)continue;let wx=x*2-2050,wy=y*2-1300,icy=winterIce.some(([a,b])=>(wx-a)**2+(wy-b)**2<138*138);if(icy&&r%3===0)snowGround.path([[x-3,y-1],[x,y],[x+4,y-2]],'#a6bac0');else if(!icy&&r%5===0)snowGround.path([[x-2,y],[x+2,y],[x+3,y-1]],'#77888a');}
png(snowGround,path.join(out,'frost-ground.png'));
// The Archive: silhouettes authored for the original Ermo, not reused from another game.
const cryptEnemyIds=['scribe','boneguard','cryptwarden'],cryptProps=['cryptPillar','cryptSarcophagus','cryptBones','cryptBrazier','cryptTrap','cryptSeal','cryptSealOpen','archiveChest'];
function boneActor(id,pose){
 const a=new Art(48,48,2),walk=pose.startsWith('step'),pass=pose==='stepC'||pose==='stepD',step=pose==='stepA'||pose==='stepC'?1:-1,wind=pose==='wind',atk=pose==='attack',rec=pose==='recover';
 const x=24+(walk?step*(pass?1:2):atk?2:0),y=wind?13:atk?14:rec?15:walk&&pass?14:13;
 const deep='#34303e',cloth='#62566c',lit='#9983a1',ivory='#d2c6ab',pale='#ebdec0',boneDark='#827866',gold='#bfa06f',glow='#8bbdb3';
 if(id==='scribe'){
  a.part([[x-7,y+4],[x+7,y+4],[x+12,y+21],[x+10,43],[x+3,41],[x-2,44],[x-12,42],[x-9,y+20]],deep);
  a.poly([[x-6,y+8],[x-1,y+9],[x-3,40],[x-9,41]],cloth);a.poly([[x+2,y+9],[x+6,y+8],[x+8,40],[x+3,39]],cloth);
  a.part([[x-8,y+4],[x-6,y-5],[x,y-9],[x+6,y-5],[x+8,y+6],[x,y+10]],cloth);
  a.part([[x-4,y-2],[x+5,y-2],[x+4,y+5],[x+1,y+7],[x-4,y+4]],ivory);a.rect(x-3,y,2,2,deep);a.rect(x+2,y,2,2,deep);
  a.rect(x-3,y,1,1,glow);a.rect(x+2,y,1,1,glow);
  const hand=[x-12,y+(wind?3:atk?10:18)],book=[x+9,y+(wind?1:atk?6:14)];
  limb(a,[[x-6,y+9],[x-9,y+12],hand],cloth,4);staff(a,hand[0],hand[1],x-14,y+(wind?-6:atk?0:3),glow,true);
  limb(a,[[x+6,y+9],[x+9,y+13],book],lit,4);
  a.part([[book[0]-5,book[1]-5],[book[0],book[1]-3],[book[0]+5,book[1]-5],[book[0]+5,book[1]+3],[book[0],book[1]+5],[book[0]-5,book[1]+3]],gold);
  a.line([book[0],book[1]-3],[book[0],book[1]+4],deep);a.line([book[0]-4,book[1]-1],[book[0]-1,book[1]],pale);
 }else{
  const boss=id==='cryptwarden',w=boss?11:8;
  for(let sign of [-1,1]){
   let fx=x+sign*(w+(walk?step*sign*2:0)),fy=42-(walk&&step===sign?3:0);
   limb(a,[[x+sign*5,y+20],[x+sign*(w-1),y+25],[fx,fy]],boneDark,boss?6:4);a.rect(fx-3,fy-2,6,2,ivory);
  }
  a.part([[x-w-3,y+4],[x-5,y],[x+5,y],[x+w+3,y+4],[x+w,y+20],[x,y+25],[x-w,y+20]],deep);
  for(let j=0;j<4;j++){let yy=y+5+j*4;a.line([x-w+2,yy],[x-2,yy+2],ivory,2);a.line([x+2,yy+2],[x+w-2,yy],ivory,2);}
  a.line([x,y+5],[x,y+23],boneDark,3);
  a.part([[x-6,y-5],[x-3,y-9],[x+4,y-9],[x+7,y-5],[x+6,y+2],[x+3,y+5],[x-3,y+5],[x-6,y+2]],ivory);
  a.poly([[x-5,y-5],[x-2,y-8],[x+2,y-8],[x+1,y-4]],pale);a.rect(x-4,y-2,3,2,deep);a.rect(x+2,y-2,3,2,deep);a.dot(x-3,y-1,glow);a.dot(x+3,y-1,glow);a.rect(x-2,y+2,4,2,boneDark);
  if(boss){
   a.part([[x-8,y-5],[x-9,y-9],[x-4,y-8],[x,y-9],[x+4,y-8],[x+9,y-9],[x+8,y-5]],gold);
   a.part([[x-w-4,y+3],[x-w-6,y+11],[x-w+2,y+15],[x-w+5,y+5]],cloth);a.part([[x+w+4,y+3],[x+w+6,y+11],[x+w-2,y+15],[x+w-5,y+5]],cloth);
   a.part([[x-3,y+9],[x+3,y+9],[x+5,y+14],[x,y+19],[x-5,y+14]],gold);a.rect(x-1,y+11,3,5,glow);
  }
  for(let sign of [-1,1]){const hx=Math.max(8,Math.min(38,x+sign*(boss?(atk?16:wind?15:15):(atk?13:wind?13:11)))),hy=y+(wind?1:atk?11:rec?23:19+sign*(walk?step*2:0));
   limb(a,[[x+sign*w,y+6],[x+sign*(w+3),y+13],[hx,hy]],ivory,boss?5:4);
   if(sign===1)hammer(a,[hx,hy],[hx+1,hy-(wind?6:atk?2:5)],boss?gold:boneDark);
   else if(boss)a.part([[hx-4,hy-4],[hx+3,hy-4],[hx+4,hy+4],[hx,hy+7],[hx-4,hy+4]],cloth);
  }
 }
 a.outline();try{return anchorFeet(a);}catch(e){console.error(id,pose);throw e;}
}
function cryptProp(id){
 const a=new Art(48,48,2),dark='#35343d',mid='#62636a',hi='#95938c',light='#c6bda7',g='#a98d61',r='#9db7b3';
 if(id==='cryptPillar'){a.part([[12,44],[9,39],[14,35],[15,10],[11,6],[18,3],[32,4],[36,9],[31,13],[32,36],[37,40],[34,44]],mid);a.rect(18,13,5,23,hi);a.rect(14,38,20,3,hi);a.rect(26,12,3,23,dark);}
 else if(id==='cryptSarcophagus'){a.part([[7,40],[7,23],[16,8],[33,8],[42,23],[42,40],[33,44],[15,44]],dark);a.part([[10,33],[10,23],[18,10],[31,10],[39,23],[38,32],[31,37],[18,37]],mid);a.line([14,22],[19,13],hi,2);a.line([19,14],[30,14],hi);a.rect(21,22,6,9,light);a.rect(17,25,14,3,light);}
 else if(id==='cryptBones'){a.part([[6,39],[10,32],[19,28],[30,30],[39,35],[43,41],[33,44],[15,44]],dark);a.line([12,34],[32,40],light,4);a.line([18,41],[33,33],hi,4);a.oval(24,32,7,6,light);a.rect(20,31,2,2,dark);a.rect(26,31,2,2,dark);}
 else if(id==='cryptBrazier'){a.part([[12,43],[18,24],[10,21],[9,16],[39,16],[38,22],[30,25],[36,43]],dark);a.rect(18,37,12,4,hi);a.oval(24,16,15,5,mid);a.part([[13,17],[15,11],[20,10],[23,3],[28,9],[33,4],[36,16],[27,20],[18,19]],'#72a89f');a.poly([[20,17],[22,12],[26,9],[29,17]],'#c2d9b7');}
 else if(id==='cryptTrap'){a.part([[5,23],[14,15],[34,15],[43,23],[43,36],[34,43],[14,43],[5,36]],dark);a.part([[8,25],[14,18],[34,18],[40,25],[40,34],[32,40],[16,40],[8,34]],mid);for(let i=0;i<3;i++){a.line([14+i*10,34],[18+i*10,22],g,2);}}
 else if(id==='cryptSeal'||id==='cryptSealOpen'){a.part([[9,42],[10,22],[17,18],[19,8],[29,8],[31,18],[38,22],[39,42]],dark);a.oval(24,26,13,12,mid);a.oval(24,26,10,9,id==='cryptSeal'?g:r);a.oval(24,26,7,6,dark);a.line([24,18],[24,34],id==='cryptSeal'?'#c9a86e':r,2);a.line([18,26],[30,26],id==='cryptSeal'?'#c9a86e':r,2);if(id==='cryptSealOpen')a.line([19,17],[29,35],dark,3);}
 else {a.part([[7,42],[7,24],[12,18],[15,11],[32,10],[38,18],[42,25],[42,42]],dark);a.rect(10,25,28,14,mid);a.rect(16,19,16,7,g);a.rect(19,25,10,8,light);a.rect(23,27,3,3,r);a.line([10,38],[38,38],hi);}
 a.outline();return a;
}
atlas(cryptEnemyIds.flatMap(id=>enemyPoses.map(p=>boneActor(id,p))),'crypt-creatures.png',8);
atlas(cryptProps.map(cryptProp),'crypt-props.png',8);
const cryptIcons=[new Art(48,48,2),new Art(48,48,2)];
cryptIcons[0].part([[10,10],[18,6],[23,11],[26,11],[31,6],[39,10],[44,24],[36,29],[32,20],[34,43],[14,43],[16,20],[11,29],[4,24]],'#6b627b');
cryptIcons[0].line([24,12],[24,38],'#bca779',3);cryptIcons[0].line([14,37],[32,37],'#a89680',2);cryptIcons[0].outline();
cryptIcons[1].oval(24,24,18,18,'#48444e');cryptIcons[1].oval(24,24,15,15,'#bba477');cryptIcons[1].oval(24,24,11,11,'#3d4750');cryptIcons[1].line([24,13],[24,35],'#b0d7c5',3);cryptIcons[1].line([16,24],[32,24],'#b0d7c5',3);cryptIcons[1].outline();
atlas(cryptIcons,'crypt-icons.png',2);
const cryptGround=new Art(2050,1300),cryptRooms=[[0,0],[-1160,0],[1160,0],[-1160,-810],[1160,-810],[-1160,810],[1160,810]];
function cryptFloor(x,y){return cryptRooms.some(([a,b])=>Math.abs(x-a)<=445&&Math.abs(y-b)<=300)||(Math.abs(x)<=1160&&Math.abs(y)<=115)||(Math.abs(x+1160)<=115&&Math.abs(y)<=810)||(Math.abs(x-1160)<=115&&Math.abs(y)<=810);}
const floorPal=['#41444b','#454951','#4a4d54','#49464d','#505058'],wallPal=['#171a21','#1b1d23','#1d2027'];
for(let y=0;y<cryptGround.h;y++)for(let x=0;x<cryptGround.w;x++){
 const wx=x*2-2050,wy=y*2-1300,on=cryptFloor(wx,wy);
 if(!on){cryptGround.rawDot(x,y,wallPal[hash(x>>4,y>>4,145)%3]);continue;}
 const edge=!cryptFloor(wx-10,wy)||!cryptFloor(wx+10,wy)||!cryptFloor(wx,wy-10)||!cryptFloor(wx,wy+10);
 const tileX=Math.floor((x+(Math.floor(y/32)%2)*16)/32),tileY=Math.floor(y/32);
 let col=edge?'#77736a':x%32===0||y%32===0?'#33353c':floorPal[hash(tileX,tileY,151)%floorPal.length];
 cryptGround.rawDot(x,y,col);
}
png(cryptGround,path.join(out,'crypt-ground.png'));
// Ruins: oxidised bronze, damaged ceremonial armour and warm cinders.
const ruinsEnemyIds=['chime','cinderbound','bell'],ruinsProps=['ruinBell','ruinArch','ruinColumn','ruinRubble','ruinCenser','ruinStandard'];
function bellShape(a,x,y,w,h){
 a.part([[x-w+2,y+h],[x-w,y+h-3],[x-w+3,y+3],[x-3,y],[x+3,y],[x+w-3,y+3],[x+w,y+h-3],[x+w-2,y+h]],'#806347');
 a.poly([[x-w+4,y+h-4],[x-w+5,y+4],[x-2,y+2],[x-1,y+h-3]],'#c2a16b');
 a.line([x-w+1,y+h-2],[x+w-1,y+h-2],'#d6b378',2);a.line([x+1,y+3],[x-2,y+h-4],'#39484a',2);a.rect(x-2,y+h-1,4,4,'#a68152');
}
function ruinActor(id,pose){
 const a=new Art(48,48,2),walk=pose.startsWith('step'),pass=pose==='stepC'||pose==='stepD',step=pose==='stepA'||pose==='stepC'?1:-1,wind=pose==='wind',atk=pose==='attack',rec=pose==='recover';
 const boss=id==='bell',chanter=id==='chime',x=24+(walk?step*(pass?1:2):atk?2:0),y=wind?12:atk?14:rec?15:walk&&pass?14:13;
 const dark='#344447',iron='#647776',hi='#a5b3a2',bronze='#987950',ember='#e2a36b',cloth='#684b43';
 if(chanter){
   a.part([[x-6,y+4],[x+6,y+4],[x+11,y+21],[x+8,42],[x+2,40],[x-2,43],[x-11,41],[x-8,y+21]],cloth);
   a.poly([[x-5,y+8],[x-1,y+11],[x-4,39],[x-8,40]],'#95715a');
   a.part([[x-6,y+4],[x-7,y-3],[x,y-9],[x+7,y-2],[x+6,y+5]],dark);a.rect(x-4,y-3,8,5,bronze);a.rect(x-3,y-2,6,2,'#202f32');a.dot(x,y-1,ember);
   let hx=x+10,hy=y+(wind?5:atk?7:16);limb(a,[[x+5,y+8],[x+9,y+11],[hx,hy]],iron,4);bellShape(a,hx,hy-5,5,9);
   limb(a,[[x-5,y+8],[x-8,y+12],[x-11,y+(atk?9:18)]],cloth,4);
 }else{
   const w=boss?11:8;
   for(let side of [-1,1]){let fx=x+side*(w+(walk?step*side*2:0)),fy=42-(walk&&step===side?3:0);limb(a,[[x+side*5,y+19],[x+side*(w-1),y+25],[fx,fy]],dark,boss?6:5);a.rect(fx-3,fy-2,6,2,iron);}
   a.part([[x-w-3,y+3],[x-5,y],[x+5,y],[x+w+3,y+3],[x+w,y+20],[x,y+25],[x-w,y+20]],dark);
   a.poly([[x-w-1,y+4],[x-2,y+2],[x-2,y+18],[x-w,y+17]],iron);
   a.poly([[x+2,y+2],[x+w+1,y+4],[x+w,y+17],[x+2,y+18]],bronze);
   a.part([[x-7,y-4],[x-4,y-8],[x+5,y-8],[x+7,y-4],[x+5,y+4],[x-5,y+4]],iron);
   a.rect(x-4,y-4,8,5,dark);a.line([x-4,y-4],[x+3,y-4],hi,1);a.rect(x-1,y-3,2,2,ember);
   if(boss){bellShape(a,x,y+4,9,15);a.part([[x-12,y+3],[x-16,y+4],[x-16,y+12],[x-9,y+14],[x-7,y+7]],bronze);a.part([[x+8,y+2],[x+15,y+4],[x+15,y+11],[x+9,y+14]],bronze);}
   else {a.line([x-6,y+5],[x+6,y+17],ember,2);a.line([x+5,y+5],[x-3,y+18],bronze,2);}
   for(let side of [-1,1]){let hx=Math.max(11,Math.min(36,x+side*(boss?14:atk?14:11))),hy=y+(wind?6:atk?10:rec?22:18+side*(walk?step*2:0));limb(a,[[x+side*w,y+5],[x+side*(w+1),y+12],[hx,hy]],iron,boss?5:4);if(side===1)hammer(a,[hx,hy],[hx,hy-(wind?5:4)],bronze);else if(!boss)shield(a,hx,hy,bronze,ember);}
 }
 a.outline();try{return anchorFeet(a);}catch(e){console.error(id,pose);throw e;}
}
function ruinProp(id){
 const a=new Art(48,48,2),stone='#56635f',mid='#778078',hi='#a7a99a',base='#343e3e',br='#aa845b';
 if(id==='ruinBell'){a.part([[5,43],[6,12],[12,5],[36,5],[42,12],[43,43],[35,43],[35,14],[13,14],[13,43]],stone);a.line([8,12],[12,8],hi,2);a.line([13,11],[34,11],base,2);a.line([24,12],[24,18],br,3);bellShape(a,24,18,10,15);}
 else if(id==='ruinArch'){a.part([[5,43],[6,19],[12,11],[19,7],[24,9],[25,15],[15,20],[14,43]],stone);a.part([[34,43],[33,28],[31,22],[38,17],[42,26],[43,43]],stone);a.line([8,25],[11,41],hi,2);a.line([17,13],[22,11],hi,2);a.rect(36,29,4,10,mid);a.rect(12,40,22,3,base);}
 else if(id==='ruinColumn'){a.part([[13,44],[10,38],[15,33],[15,12],[12,8],[16,5],[32,6],[36,10],[31,14],[32,34],[37,38],[34,44]],stone);a.rect(19,14,4,20,hi);a.line([27,15],[27,33],base,2);a.rect(13,38,23,3,mid);}
 else if(id==='ruinRubble'){a.part([[4,42],[7,31],[16,27],[21,33],[28,25],[39,29],[44,40],[38,44],[10,44]],base);a.poly([[7,32],[16,29],[20,35],[11,39]],mid);a.poly([[24,35],[29,28],[38,31],[40,38],[28,41]],stone);a.line([30,29],[37,32],hi,2);}
 else if(id==='ruinCenser'){a.part([[15,43],[20,27],[12,23],[10,18],[38,18],[36,25],[28,28],[33,43]],base);a.oval(24,18,14,5,br);a.part([[15,18],[20,13],[21,7],[26,13],[30,8],[33,18],[25,21]],'#a96e48');a.poly([[20,18],[24,12],[28,18]],'#eed0a0');a.rect(19,39,10,3,mid);}
 else{a.part([[13,43],[20,39],[20,7],[24,4],[28,7],[28,39],[35,43]],base);a.part([[24,10],[37,10],[35,28],[30,25],[25,30]],'#735443');a.line([29,13],[29,23],br,2);a.rect(19,39,10,3,hi);}
 a.outline();return a;
}
atlas(ruinsEnemyIds.flatMap(id=>enemyPoses.map(p=>ruinActor(id,p))),'ruins-creatures.png',8);
atlas(ruinsProps.map(ruinProp),'ruins-props.png',6);
const ruinsIcons=[new Art(48,48,2),new Art(48,48,2)];
ruinsIcons[0].part([[6,12],[17,6],[24,12],[31,6],[42,12],[36,28],[31,24],[34,43],[14,43],[17,24],[12,28]],'#7a5148');ruinsIcons[0].line([24,12],[24,39],'#b28b57',3);ruinsIcons[0].poly([[18,25],[24,16],[29,25],[24,32]],'#d9b27a');ruinsIcons[0].outline();
ruinsIcons[1].oval(24,24,19,19,'#475454');ruinsIcons[1].oval(24,24,15,15,'#8b7754');bellShape(ruinsIcons[1],24,12,10,18);ruinsIcons[1].outline();
atlas(ruinsIcons,'ruins-icons.png',2);
const ruinsGround=new Art(2050,1300), ruinBells=[[-780,-420],[810,390],[1500,-700]],rPal=['#333f3d','#374440','#3c4843','#414b45','#454e48'],pPal=['#62665a','#67695d','#6c6c60','#707167','#76766b'];
for(let y=0;y<ruinsGround.h;y++)for(let x=0;x<ruinsGround.w;x++){
 const wx=x*2-2050,wy=y*2-1300,road=Math.abs(wy-(85*Math.sin(wx/420)-65*Math.sin(wx/250)))<110,plaza=ruinBells.some(([a,b])=>Math.hypot(wx-a,wy-b)<282);
 const ix=hash(Math.floor((x+(Math.floor(y/24)%2)*12)/24),Math.floor(y/24),155)%5;
 let col=road||plaza?(x%24===0||y%24===0?'#4c514a':pPal[ix]):rPal[hash(x>>3,y>>3,166)%5];
 if(ruinBells.some(([a,b])=>Math.abs(Math.hypot(wx-a,wy-b)-280)<3))col='#897d5d';
 ruinsGround.rawDot(x,y,col);
}
for(let y=8;y<ruinsGround.h-8;y+=15)for(let x=8;x<ruinsGround.w-8;x+=15){const r=hash(x,y,169);if(r%7===0)ruinsGround.path([[x-3,y],[x,y+1],[x+3,y-2]],'#53594d');}
png(ruinsGround,path.join(out,'ruins-ground.png'));
const ashEnemyIds=['cinder','ashscorpion','ashboss'],ashProps=['ashVent','ashPillar','ashSlag','ashCrucible','ashMarker','ashCache'];
function ashActor(id,pose){
 const a=new Art(48,48,2),walk=pose.startsWith('step'),pass=pose==='stepC'||pose==='stepD',step=pose==='stepA'||pose==='stepC'?1:-1,wind=pose==='wind',atk=pose==='attack',rec=pose==='recover';
 const boss=id==='ashboss',scorp=id==='ashscorpion',x=24+(walk?step*(pass?1:2):atk?1:0),y=wind?12:atk?15:rec?16:walk&&pass?14:13;
 const coal='#3c3030',iron='#77524a',red='#a45339',glow='#e88545',bright='#f6c577',ash='#aa8f79';
 if(scorp){
   const cy=y+12;
   for(let side of [-1,1])for(let j=0;j<3;j++){let lx=x+side*(13+j%2*2),ly=cy-3+j*5+(walk?step*side*(j%2?1:-2):0);limb(a,[[x+side*5,cy-3+j*4],[lx,ly],[lx+side*2,ly+7]],iron,3);}
   a.part([[x-9,cy-5],[x-5,cy-8],[x+6,cy-7],[x+10,cy-3],[x+8,cy+9],[x+1,cy+13],[x-7,cy+8]],coal);
   for(let j=0;j<3;j++){a.part([[x-7,cy-5+j*5],[x,cy-8+j*5],[x+7,cy-5+j*5],[x+6,cy-1+j*5],[x-6,cy-1+j*5]],j%2?red:iron);}
   limb(a,[[x,cy-6],[x+4,cy-14],[x+1,cy-20],[x-6+(atk?-2:wind?2:rec?3:0),cy-17]],red,4);
   a.part([[x-9+(atk?-2:rec?3:0),cy-19],[x-3+(rec?3:0),cy-19],[x-4+(rec?3:0),cy-13]],glow);
   for(let side of [-1,1]){let hx=Math.max(7,Math.min(40,x+side*(atk?17:wind?12:14)));limb(a,[[x+side*5,cy+7],[x+side*10,cy+11],[hx,cy+10]],iron,4);a.part([[hx-side*2,cy+7],[hx+side*4,cy+7],[hx+side*3,cy+11],[hx,cy+14],[hx-side*3,cy+12]],red);}
   a.rect(x-4,cy+7,2,2,bright);a.rect(x+2,cy+7,2,2,bright);
 }else{
   const w=boss?12:6;
   for(let side of [-1,1]){let fx=x+side*(w+(walk?step*side*2:0)),fy=42-(walk&&step===side?3:0);limb(a,[[x+side*4,y+18],[x+side*(w-1),y+25],[fx,fy]],coal,boss?7:4);a.rect(fx-3,fy-2,6,2,iron);}
   a.part([[x-w-3,y+3],[x-5,y],[x+5,y],[x+w+3,y+2],[x+w,y+20],[x,y+25],[x-w,y+20]],coal);
   if(boss){
     a.part([[x-13,y+4],[x-8,y],[x+8,y],[x+13,y+4],[x+11,y+18],[x-11,y+18]],iron);
     a.part([[x-7,y+5],[x+7,y+5],[x+7,y+16],[x-7,y+16]],red);
     a.rect(x-5,y+7,10,7,glow);a.rect(x-3,y+9,6,3,bright);
     for(let j=0;j<3;j++)a.rect(x-5+j*4,y+6,2,11,coal);
     a.part([[x-6,y-3],[x-6,y-8],[x-2,y-8],[x-1,y-5],[x+4,y-5],[x+4,y-7],[x+8,y-7],[x+7,y+2],[x-5,y+3]],iron);
     a.rect(x-4,y-3,8,3,coal);a.rect(x-3,y-2,6,1,bright);
   }else{
     a.part([[x-6,y+1],[x-7,y-3],[x-3,y-8],[x+2,y-6],[x+7,y-2],[x+5,y+5]],red);
     a.rect(x-4,y-1,2,2,bright);a.rect(x+2,y-1,2,2,bright);a.path([[x-5,y+6],[x-1,y+10],[x-4,y+13],[x+3,y+18]],glow);
     a.poly([[x+2,y+6],[x+6,y+8],[x+5,y+18]],iron);
   }
   for(let side of [-1,1]){let hx=Math.max(7,Math.min(40,x+side*(boss?14:atk?15:11))),hy=y+(wind?3:atk?9:rec?20:17+(walk?step*side*2:0));limb(a,[[x+side*w,y+5],[x+side*(w+1),y+12],[hx,hy]],iron,boss?6:4);
      if(boss){a.part([[hx-4,hy-4],[hx+4,hy-4],[hx+5,hy+4],[hx-4,hy+5]],red);a.rect(hx-3,hy-2,6,2,glow);}
      else{a.line([hx,hy],[hx+side*2,hy+3],glow,2);a.line([hx,hy],[hx,hy+4],ash,1);}
   }
 }
 a.outline();try{return anchorFeet(a);}catch(e){console.error(id,pose);throw e;}
}
function ashProp(id){
 const a=new Art(48,48,2),coal='#3c3030',stone='#665052',mid='#8b6b5c',glow='#e88545',bright='#f6c577';
 if(id==='ashVent'){a.part([[5,38],[7,29],[16,23],[33,23],[41,30],[43,38],[33,43],[12,43]],coal);a.oval(24,33,15,7,stone);a.oval(24,32,11,4,'#a45339');a.line([15,32],[32,32],glow,2);a.line([21,32],[27,32],bright,2);a.path([[7,37],[16,36],[19,40]],mid);}
 else if(id==='ashPillar'){a.part([[9,44],[11,32],[15,11],[21,4],[28,9],[35,27],[39,42],[32,44]],coal);a.poly([[16,16],[21,6],[24,14],[20,37],[13,41]],stone);a.poly([[25,13],[34,30],[35,39],[26,36]],mid);a.path([[23,17],[26,22],[23,29],[25,39]],glow);}
 else if(id==='ashSlag'){a.part([[5,39],[12,29],[21,26],[28,29],[34,23],[43,33],[42,42],[12,44]],coal);a.poly([[10,37],[16,30],[24,30],[22,39]],stone);a.poly([[26,37],[35,26],[40,34],[37,40]],mid);a.path([[12,39],[24,36],[29,41],[37,38]],glow);}
 else if(id==='ashCrucible'){a.part([[10,22],[38,22],[34,36],[28,39],[34,43],[14,43],[20,39],[14,35]],stone);a.oval(24,23,14,5,'#a45339');a.oval(24,22,10,2,bright);a.rect(18,31,12,2,mid);}
 else if(id==='ashMarker'){a.part([[13,43],[19,37],[19,11],[24,5],[29,11],[29,37],[35,43]],coal);a.rect(22,13,4,24,mid);a.part([[20,16],[35,12],[40,17],[35,22],[20,22]],stone);a.line([25,17],[35,16],glow,2);}
 else{a.part([[7,28],[12,18],[36,18],[41,27],[40,42],[8,42]],stone);a.rect(11,28,26,10,coal);a.rect(10,26,28,3,mid);a.rect(18,19,3,21,glow);a.rect(29,19,3,21,glow);a.rect(23,28,4,5,bright);}
 a.outline();return a;
}
atlas(ashEnemyIds.flatMap(id=>enemyPoses.map(p=>ashActor(id,p))),'ash-creatures.png',8);
atlas(ashProps.map(ashProp),'ash-props.png',6);
const ashIcons=[new Art(48,48,2),new Art(48,48,2)];
ashIcons[0].part([[9,8],[18,5],[24,11],[30,5],[39,8],[40,22],[34,29],[37,43],[11,43],[14,29],[8,22]],'#514347');ashIcons[0].path([[18,9],[23,15],[18,28],[24,38],[30,26],[27,15],[30,9]],'#df8d58');ashIcons[0].outline();
ashIcons[1].oval(24,24,18,18,'#5c4846');ashIcons[1].part([[24,9],[39,25],[24,38],[9,25]],'#aa5941');ashIcons[1].poly([[24,13],[31,24],[24,34],[17,24]],'#e8aa6a');ashIcons[1].rect(22,21,4,6,'#fff0b4');ashIcons[1].outline();
atlas(ashIcons,'ash-icons.png',2);
const ashGround=new Art(2050,1300), ashVents=[[-900,-440],[840,440],[1460,-650]],ashPal=['#46332e','#4b3733','#503a30','#3e2c29','#493932'],heatPal=['#794232','#84492e','#8d4d31','#995430'];
for(let y=0;y<ashGround.h;y++)for(let x=0;x<ashGround.w;x++){
 const wx=x*2-2050,wy=y*2-1300,road=Math.abs(wy-115*Math.sin(wx/470))<110;
 const d=Math.min(...ashVents.map(([a,b])=>Math.hypot(wx-a,wy-b)));
 let col=d<=220?heatPal[hash(x>>3,y>>3,190)%4]:road?['#695244','#70584a','#775e4c'][hash(x>>3,y>>3,191)%3]:ashPal[hash(x>>3,y>>3,192)%5];
 if(Math.abs(d-220)<3)col='#e19a55';
 ashGround.rawDot(x,y,col);
}
for(let y=10;y<ashGround.h-10;y+=17)for(let x=10;x<ashGround.w-10;x+=17){let r=hash(x,y,193);let d=Math.min(...ashVents.map(([a,b])=>Math.hypot(x*2-2050-a,y*2-1300-b)));if(r%6===0&&Math.abs(d-220)>12)ashGround.path([[x-3,y],[x,y+3],[x+4,y-2]],d<220?'#c87542':'#654b40');}
png(ashGround,path.join(out,'ash-ground.png'));
fs.writeFileSync(path.join(out,'art-layout.json'),JSON.stringify({version:3,cell:96,heroCols:15,heroPoses,enemyCols:8,enemyPoses,enemyIds,propCols:8,props,propVariants,eventProps,narrativeProps,winterEnemyIds,winterProps,cryptEnemyIds,cryptProps,ruinsEnemyIds,ruinsProps,ashEnemyIds,ashProps,ground:[2050,1300]},null,2)+'\n');
console.log('Unity art:',heroFrames.length,monsterFrames.length,propFrames.length,'ground',ground.w,ground.h);
