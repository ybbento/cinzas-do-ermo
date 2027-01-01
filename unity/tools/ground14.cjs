// Distances in world units. The same polylines carve out collision-free corridors.
const {routes}=require('./vale14.json');
function paths(g){
 const w=g.w,h=g.h,D=new Float32Array(w*h).fill(500);
 for(const points of routes)for(let i=1;i<points.length;i++){
   const [x,y]=points[i-1],[u,v]=points[i],dx=u-x,dy=v-y,r=(dx*dx+dy*dy);
   for(let j=Math.floor((Math.min(y,v)+1160)/2);j<=(Math.max(y,v)+1440)/2;j++)
   for(let k=Math.floor((Math.min(x,u)+1910)/2);k<=(Math.max(x,u)+2190)/2;k++){
     let a=k*2-2050-x,b=j*2-1300-y,t=Math.max(0,Math.min(1,(a*dx+b*dy)/r));
     D[j*w+k]=Math.min(D[j*w+k],Math.hypot(a-dx*t,b-dy*t)-52);
   }
 }
 return D;
}
function paint(g,hash,noise){
 const stones=['#6c6956','#606456','#575f52','#797260'],marsh=['#253b39','#2b4140','#324947','#395351','#435c55'];
 // Low water. Narrow banks and fords preserve the same move speed as the main path.
 for(let y=796;y<1285;y++)for(let x=2;x<600;x++){
   let v=((x-218)/296)**2+((y-1035)/202)**2+noise(x,y,56,22)*.54+noise(x,y,11,12)*.13;
   if(v>1.23)continue;
   let h=hash(x,y,88),s=Math.floor(noise(x,y,24,78)*4.3);
   if(v<1.015)g.dot(x,y,marsh[s]);
   if(v<1&&h%147===2)g.line([x,y],[x+2+h%12,y],marsh[Math.min(4,s+1)]);
   if(v>1&&h%44===2){
    g.path([[x-2,y-4],[x,y],[x+2,y-6]],'#6a7450');g.line([x,y],[x-1,y-8],'#878052');
    if(h%7===0)g.rect(x-2,y-8,2,3,'#b26346');
   }
 }
 // Laid beams over the wet hollow, cut posts and rope fastenings.
 for(let x=251;x<498;x+=7){
   let y=1070-Math.round((x-350)*.353),o=hash(x,y,46);
   g.rect(x-1,y-22,8,50,'#252f2a');g.rect(x,y-21,6,45+o%4,['#61513d','#6b5b47','#706048'][o%3]);
   g.line([x+1,y-20],[x+1,y+19],'#897454');g.line([x+4,y-10],[x+4,y+20],'#4d4337');
   for(let j of [-17,19]){g.rect(x+2,y+j,2,2,'#32312c');if((x-251)%42===0){
    g.rect(x-2,y+j-7,7,11,'#302d28');g.oval(x+1,y+j-7,4,2,'#a2875c');g.rect(x-2,y+j-3,7,2,'#876537');}}
 }
 // Slate approaches to the gate. Darker settlements at the paths' origins.
 for(let y=434;y<620;y+=8)for(let x=1732+(y%16);x<2010;x+=16){
   let h=hash(x,y,52);if(Math.abs((y-510)+.82*(x-1850))>48+h%23||h%6==0)continue;
   g.rect(x,y,15,7,'#354039');g.rect(x+1,y,13,6,stones[h%3]);g.rect(x+2,y,9,1,'#78765e');
 }
 function ring(x,y,rx,ry,n){
   for(let i=0;i<n;i++){
    let t=i*Math.PI*2/n,a=x+Math.round(rx*Math.cos(t)),b=y+Math.round(ry*Math.sin(t));
    let c=hash(i,x,y),u=3+c%4;
    g.oval(a,b+2,u+1,u*.68,'#292e28');g.oval(a,b,u,u*.7,stones[c%4]);g.line([a-u+2,b-2],[a+1,b-2],'#948869');
   }
 }
 ring(838,523,55,39,32);ring(1038,606,23,15,14);ring(1350,825,93,69,53);ring(1350,825,63,45,20);
 for(let i=0;i<2;i++){
   let c=i?'#9b91a1':'#37373f';let x=1350,y=825+i;
   g.path([[x-48,y-18],[x-20,y-14],[x,y+19],[x+20,y-14],[x+48,y-18]],c,3-i);
   for(const a of [-1,1])g.path([[x+32*a,y-32],[x+27*a,y-15],[x+24*a,y-4],[x+a*14,y+1]],c,3-i);
 }
 // Birch bark waymarks and a small pilgrim's shelter. All details lie below the actors.
 for(let i=0;i<10;i++){
   let x=1200+i*5,y=251-i*4;g.oval(x,y,3,2,'#37362e');g.oval(x,y-2,2,2,'#a89a74');
 }
 g.oval(1245,182,46,17,'#323831');g.oval(1245,181,34,12,'#232d28');
 for(let a=0;a<14;a++){
   let x=1245+Math.round(41*Math.cos(a*Math.PI/13)),y=183-Math.round(18*Math.sin(a*Math.PI/13));
   g.oval(x,y,7,6,'#343831');g.oval(x,y-2,6,4,stones[a%3]);
   if(a%3===0)g.path([[x-3,y],[x,y+8],[x+3,y+11]],'#896442',2);
 }
 for(let a=0;a<4;a++){
   const y=391+a*9;g.line([132,y],[184,y-15],'#241e1c',9);g.line([132,y-1],[184,y-16],'#664d37',6);
   g.line([134,y-3],[184,y-17],'#826847',1);g.oval(132,y,3,4,'#ab8962');
 }
 g.oval(982,594,43,11,'#303328');
 g.part([[949,590],[973,553],[1003,558],[1012,596],[982,595]],'#816043','#262320');
 g.part([[949,590],[973,553],[983,595]],'#a88352','#392f24');g.poly([[958,590],[973,558],[976,593]],'#342b27');
 g.path([[942,595],[973,553],[1003,558],[1020,597]],'#bca576');
 g.path([[979,565],[983,587],[987,590]],'#614431',2);
 g.line([951,603],[964,600],'#a38147',2);
 for(let i=0;i<68;i++){let a=hash(i,196,96),x=918+a%135,y=569+(a>>>9)%64; if(y>601||x<944)g.rect(x,y,2,1,'#907035');}
}
module.exports={paths,paint};
