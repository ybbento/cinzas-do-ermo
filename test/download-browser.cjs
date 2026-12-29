// Real Chromium layout and input test. The target of each click is intercepted
// to avoid downloading 57 MB seven times. The published URL is checked separately.
const {chromium}=require("playwright"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),http=require("node:http");
const root=path.resolve(__dirname,"../docs"),manifest=JSON.parse(fs.readFileSync(path.resolve(__dirname,"../distribution/windows/release.json")));
const releaseURL="https://github.com/ybbento/cinzas-do-ermo/releases/download/"+manifest.version+"/"+manifest.asset;
const mime={".html":"text/html; charset=utf-8",".js":"application/javascript; charset=utf-8",".css":"text/css; charset=utf-8",".png":"image/png",".webp":"image/webp",".jpg":"image/jpeg",".mp3":"audio/mpeg",".json":"application/json",".svg":"image/svg+xml"};
const server=http.createServer((req,res)=>{
 try{
  const relative=decodeURIComponent(new URL(req.url,"http://localhost").pathname).replace(/^\/+/, "")||"index.html";
  const filename=path.resolve(root,relative);
  if(!filename.startsWith(root+path.sep)||!fs.statSync(filename).isFile()){res.writeHead(404).end();return}
  res.writeHead(200,{"content-type":mime[path.extname(filename)]||"application/octet-stream"});
  fs.createReadStream(filename).pipe(res);
 }catch{res.writeHead(404).end()}
});
(async()=>{
 await new Promise((resolve,reject)=>server.listen(0,"127.0.0.1",resolve).on("error",reject));
 let browser;
 try{
  browser=await chromium.launch({headless:true});
  for(const [w,h] of [[1280,720],[2560,1080],[960,540],[390,844],[320,568],[844,390],[568,320]]){
   const page=await browser.newPage({viewport:{width:w,height:h},acceptDownloads:true,hasTouch:w<=844});
   const errors=[];page.on("pageerror",e=>errors.push(e.message));
   await page.route("https://**/*",r=>{
    if(r.request().url()===releaseURL)return r.fulfill({status:200,headers:{"content-type":"application/zip","content-disposition":"attachment; filename="+manifest.asset},body:"test download stub"});
    return r.abort();
   });
   await page.goto("http://127.0.0.1:"+server.address().port+"/",{waitUntil:"domcontentloaded"});
   const btn=page.locator("#downloadPcBtn");
   await btn.scrollIntoViewIfNeeded({timeout:5000});
   assert.equal(await btn.getAttribute("href"),releaseURL);
   assert(await btn.isVisible());
   await btn.focus();
   const rect=await btn.boundingBox();
   assert(rect.width>=100&&rect.height>=38&&rect.x>=-1&&rect.x+rect.width<=w+1,`${w}x${h} horizontal clipping: ${JSON.stringify(rect)}`);
   assert(rect.y>=-1&&rect.y+rect.height<=h+1,`${w}x${h} button outside viewport: ${JSON.stringify(rect)}`);
   const before=await page.evaluate(()=>({mode,save:JSON.stringify(profile),focusable:padTargets().includes(document.getElementById("downloadPcBtn"))}));
   assert.equal(before.mode,"title");assert(before.focusable);
   assert.equal(await page.evaluate(()=>document.activeElement.id),"downloadPcBtn");
   const dlPromise=page.waitForEvent("download",{timeout:10000});
   if(w===1280)await page.keyboard.press("Enter");
   else if(w===390)await btn.tap();
   else await btn.click();
   const dl=await dlPromise;
   assert.equal(dl.suggestedFilename(),manifest.asset);
   assert.equal(await page.evaluate(()=>mode),"title");
   assert.equal(await page.evaluate(()=>JSON.stringify(profile)),before.save);
   assert.equal(errors.length,0,errors.join("\n"));
   console.log("PASS browser",w,h,"button visible, keyboard/click/touch attachment, profile intact");
   await page.close();
  }
 }finally{if(browser)await browser.close();await new Promise(resolve=>server.close(resolve))}
})().catch(e=>{console.error(e);process.exitCode=1});
