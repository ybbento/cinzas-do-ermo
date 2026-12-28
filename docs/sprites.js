"use strict";
/* Shared sprite-atlas decoder: decode each cell once, keep the main cutout,
   constrain cached resolution, and pre-bake hit flashes. No per-frame pixel reads. */
function alphaBounds(data,w,h){let minX=w,minY=h,maxX=-1,maxY=-1;for(let i=0;i<w*h;i++)if(data[i*4+3]>28){const x=i%w,y=(i/w)|0;minX=Math.min(minX,x);minY=Math.min(minY,y);maxX=Math.max(maxX,x);maxY=Math.max(maxY,y)}return maxX>=0?{x:minX,y:minY,w:maxX-minX+1,h:maxY-minY+1}:null}
function decodeAtlasCell(data,w,h){
 let transparent=0,n=0;for(let x=0;x<w;x+=Math.max(1,Math.floor(w/28))){for(const y of [0,h-1]){n++;if(data[(y*w+x)*4+3]<30)transparent++}}for(let y=0;y<h;y+=Math.max(1,Math.floor(h/28))){for(const x of [0,w-1]){n++;if(data[(y*w+x)*4+3]<30)transparent++}}
 if(transparent/n<.04)decodeHeroMatte(data,w,h);
 // Drop minute detached matte flecks and cell-edge fragments. Keep meaningful
 // detached components such as claws, frost and cloth above 1% of the main body.
 const visited=new Uint8Array(w*h),q=new Int32Array(w*h),chunks=[];let biggest=0;
 for(let i=0;i<w*h;i++){if(visited[i]||data[i*4+3]<=28)continue;let a=0,b=0;visited[i]=1;q[b++]=i;let minX=w,minY=h,maxX=0,maxY=0;
  while(a<b){const j=q[a++],x=j%w,y=(j/w)|0;minX=Math.min(minX,x);minY=Math.min(minY,y);maxX=Math.max(maxX,x);maxY=Math.max(maxY,y);
   for(const k of [x>0?j-1:-1,x<w-1?j+1:-1,y>0?j-w:-1,y<h-1?j+w:-1])if(k>=0&&!visited[k]&&data[k*4+3]>28){visited[k]=1;q[b++]=k}
  }
  const pixels=q.slice(0,b);chunks.push({pixels,minX,minY,maxX,maxY});biggest=Math.max(biggest,b)
 }
 for(const a of chunks){const center=(a.minX+a.maxX)*.5,cy=(a.minY+a.maxY)*.5,isEdge=a.minX<w*.045||a.maxX>w*.955||a.minY<h*.045||a.maxY>h*.955||center<w*.13||center>w*.87||cy<h*.12||cy>h*.88;if(a.pixels.length<Math.max(8,biggest*(isEdge?.15:.026)))for(const i of a.pixels)data[i*4+3]=0}
 return alphaBounds(data,w,h)
}
function spriteCanvas(im,sx,sy,sw,sh,max=256){
 const cell=document.createElement("canvas");cell.width=sw;cell.height=sh;
 const cc=cell.getContext("2d",{willReadFrequently:true});cc.drawImage(im,sx,sy,sw,sh,0,0,sw,sh);
 const pixels=cc.getImageData(0,0,sw,sh),box=decodeAtlasCell(pixels.data,sw,sh);if(!box||box.w<sw*.17||box.h<sh*.22)return null;
 cc.putImageData(pixels,0,0);const frame=document.createElement("canvas"),scale=Math.min(1,max/Math.max(box.w,box.h));
 frame.width=Math.max(1,Math.round(box.w*scale));frame.height=Math.max(1,Math.round(box.h*scale));const c=frame.getContext("2d");c.imageSmoothingQuality="high";c.drawImage(cell,box.x,box.y,box.w,box.h,0,0,frame.width,frame.height);return frame
}
function readAtlas(url,cols,rows,max,onDone,cuts=null){
 if(typeof Image!=="function")return;
 const im=new Image();im.onload=()=>{const frames=[];try{for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){const x=Math.round(im.naturalWidth*(cuts?.x?.[i]??i/cols)),y=Math.round(im.naturalHeight*(cuts?.y?.[j]??j/rows)),w=Math.round(im.naturalWidth*(cuts?.x?.[i+1]??(i+1)/cols))-x,h=Math.round(im.naturalHeight*(cuts?.y?.[j+1]??(j+1)/rows))-y;frames.push(spriteCanvas(im,x,y,w,h,max))}onDone(frames)}catch{onDone([])}};im.onerror=()=>onDone([]);im.src=url
}
function hitSprite(frame,color="#ffe8ba"){const a=document.createElement("canvas");a.width=frame.width;a.height=frame.height;const c=a.getContext("2d");c.drawImage(frame,0,0);c.globalCompositeOperation="source-atop";c.fillStyle=color;c.globalAlpha=.48;c.fillRect(0,0,a.width,a.height);c.globalCompositeOperation="source-over";c.globalAlpha=1;return a}
