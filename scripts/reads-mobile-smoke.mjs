// Exercise actual isolated Next.js output in mobile WebKit, without live credentials.
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { pathToFileURL } from "node:url";
import { setTimeout as delay } from "node:timers/promises";
const {webkit}=await import(pathToFileURL(process.argv[2]).href);
const origin="http://127.0.0.1:3100";
const server=spawn(process.execPath,["scripts/safe-next.mjs","start","3100"],{stdio:"inherit"});
let browser;
try {
  let ready=false;
  for(let i=0;i<90;i++){
    try{const response=await fetch(origin+"/reads",{signal:AbortSignal.timeout(15000)});if(response.ok){ready=true;break;}}catch{}
    await delay(1000);
  }
  assert.ok(ready,"Isolated Reads fixture is ready");
  browser=await webkit.launch({headless:true});
  for(const width of [320,390,430,768,1280]){
    const context=await browser.newContext({viewport:{width,height:844},isMobile:width<768,hasTouch:width<768,deviceScaleFactor:1});
    // External analytics, embeds and media cannot influence fixture layout or receive test traffic.
    await context.route("**/*",route=>route.request().url().startsWith(origin)?route.continue():route.abort());
    const page=await context.newPage();
    for(const path of ["/reads","/reads/podcasts","/reads/books","/reads/team-picks","/reads/partner?type=podcast","/reads/search"]){
      const response=await page.goto(origin+path,{waitUntil:"domcontentloaded",timeout:60000});
      assert.equal(response?.status(),200,path);
      await page.locator("[data-reads-shell]").waitFor();
      await page.evaluate(async()=>{await document.fonts.ready;});
      const size=await page.evaluate(()=>{
        const root=document.documentElement, shell=document.querySelector("[data-reads-shell]");
        const box=shell.getBoundingClientRect();
        return {client:root.clientWidth,scroll:root.scrollWidth,body:document.body.scrollWidth,left:box.left,right:box.right,contentWidth:shell.clientWidth,contentScroll:shell.scrollWidth};
      });
      assert.ok(size.scroll<=size.client+1&&size.body<=size.client+1&&size.left>=-1&&size.right<=size.client+1&&size.contentScroll<=size.contentWidth+1,JSON.stringify({width,path,size}));
      if(path==="/reads"){
        const cards=await page.locator("[data-reads-team-card]").evaluateAll(nodes=>nodes.map(n=>{const box=n.getBoundingClientRect();return {left:box.left,right:box.right,width:box.width};}));
        assert.equal(cards.length,5,"All five team picks are visible");
        assert.ok(cards.every(c=>c.left>=0&&c.right<=width+1&&c.width>0),JSON.stringify({width,cards}));
        const rail=page.locator("nav[data-reads-scroll-rail]");
        const scroll=await rail.evaluate(el=>{el.scrollLeft=el.scrollWidth;return {client:el.clientWidth,scroll:el.scrollWidth,left:el.scrollLeft};});
        if(width<768){assert.ok(scroll.scroll>scroll.client&&scroll.left>0,"Category navigation remains swipeable");}
      }
      console.log("Reads responsive check passed",width,path);
    }
    await context.close();
  }
}finally{
  if(browser)await browser.close();
  server.kill("SIGTERM");
}
