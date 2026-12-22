/* Optional Chromium smoke, run with Playwright available on Node's module path.
 * APP=rbgGame|FunClock|brick-breaker-game1 BROWSER_EXECUTABLE=/path/to/chromium node test/redesign-smoke.cjs
 * Tests use exact checkout files and an explicit LanguageModel test double; no native inference is claimed.
 */
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {chromium}=require('playwright');
const n=process.env.APP;
assert.ok(['rbgGame','FunClock','brick-breaker-game1'].includes(n),'Set APP.');
const root=path.join(__dirname,'..');
const bytes={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.jpg':'image/jpeg'};
(async()=>{
 const options={headless:true};
 if(process.env.BROWSER_EXECUTABLE)options.executablePath=process.env.BROWSER_EXECUTABLE;
 const browser=await chromium.launch(options);
 try{
  for(const width of [375,1280]){
   const page=await browser.newPage({viewport:{width,height:width===375?900:900},hasTouch:width===375,reducedMotion:'reduce',timezoneId:'UTC'});
   const site='https://candidate.test';const failures=[];
   page.on('pageerror',e=>failures.push(e.message));
   await page.route('**/*',r=>{
     const u=new URL(r.request().url());
     if(u.origin!==site)return r.abort();
     const f=u.pathname==='/'?'index.html':u.pathname.slice(1);
     const source=path.resolve(root,f);assert.ok(source.startsWith(root+path.sep));
     const type=bytes[path.extname(f)]||'application/octet-stream';
     if(!fs.existsSync(source))return r.abort();
     if(n==='brick-breaker-game1'&&f==='src/index.js')return r.fulfill({body:fs.readFileSync(source,'utf8')+'\nwindow.__candidateGame=game;',contentType:type});
     return r.fulfill({path:source,contentType:type});
   });
   await page.addInitScript(testModel=>{
     window.aiCalls=[];window.aiAvailabilityCalls=0;window.aiCreateCalls=0;
     Object.defineProperty(globalThis,'LanguageModel',{configurable:true,value:testModel?{
       availability:async()=>{
         window.aiAvailabilityCalls++;
         if(window.aiAvailabilityCalls===1) return new Promise(()=>{});
         return 'downloadable';
       },
       async create(){
         window.aiCalls.push('create');window.aiCreateCalls++;
         return {prompt:async input=>{window.aiCalls.push(input);if(window.aiCreateCalls===1)return new Promise(()=>{});return '<b>Practice one small step.</b>';},destroy(){}};
       }
     }:undefined});
   },width===1280);
   if(n==='FunClock')await page.clock.install({time:new Date('2026-03-20T11:59:59Z')});
   await page.goto(site);
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
   assert.ok(await page.locator('#ai-check').evaluate(e=>e.getBoundingClientRect().height>=44));
   assert.deepEqual(await page.evaluate(()=>[aiAvailabilityCalls,aiCreateCalls]),[0,0]);
   assert.equal(await page.locator('#ai-run').isHidden(),true);
   if(width===375)assert.equal(await page.locator('#ai-check').isDisabled(),true);
   if(n==='rbgGame'){
     assert.equal(await page.locator('#score-display').innerText(),'Score: 0');
     const options=page.locator('#options-container button');assert.equal(await options.count(),3);
     const target=async()=>await page.locator('#color-display').evaluate(e=>'#'+getComputedStyle(e).backgroundColor.match(/\d+/g).slice(0,3).map(v=>(+v).toString(16).padStart(2,'0')).join(''));
     await options.filter({hasText:await target()}).click();
     assert.equal(await page.locator('#score-display').innerText(),'Score: 1');
     await options.filter({hasText:await target()}).click();
     assert.equal(await page.locator('#score-display').innerText(),'Score: 2');
     const color=await target();await options.filter({hasText:(await options.allTextContents()).find(t=>t!==color)}).click();
     assert.equal(await page.locator('#score-display').innerText(),'Score: 0');
   }else if(n==='FunClock'){
     const angle=()=>page.locator('.hour-hand').evaluate(e=>Number(e.style.transform.match(/rotate\(([-.\d]+)deg\)/)[1]));
     const before=await angle();await page.clock.fastForward(1100);const after=await angle();
     assert.ok(after>before&&after-before<.1);
     await page.getByRole('button',{name:'Start 10 min'}).click();await page.clock.fastForward(1100);
     assert.equal(await page.locator('#focus-countdown').innerText(),'09:59');
     await page.getByRole('button',{name:'Stop',exact:true}).click();assert.equal(await page.locator('#focus-countdown').innerText(),'00:00');
     await page.locator('#focus-goal').fill('Review the outline');
   }else{
     await page.getByRole('button',{name:'Start game'}).click();await page.waitForFunction(()=>__candidateGame.bricks.length);
     const paddle=()=>page.evaluate(()=>__candidateGame.paddle.position.x);
     let before=await paddle();
     await page.keyboard.down('ArrowLeft');await page.waitForFunction(p=>__candidateGame.paddle.position.x<p,before);await page.keyboard.up('ArrowLeft');
     if(width===375){
       before=await paddle();
       await page.locator('canvas').tap({position:{x:270,y:110}});
       assert.ok(await paddle()>before);
     }
     await page.keyboard.press('Escape');await page.waitForFunction(()=>document.getElementById('game-status').textContent==='Paused.');
     await page.getByRole('button',{name:'Resume'}).click();
     await page.waitForFunction(()=>document.getElementById('game-status').textContent==='Run in progress.');
     assert.equal(await page.evaluate(()=>document.activeElement?.id),'gameScreen');
     const resumePosition=await paddle();
     await page.keyboard.down('ArrowLeft');
     await page.waitForFunction(x=>__candidateGame.paddle.position.x<x,resumePosition);
     await page.keyboard.up('ArrowLeft');
     await page.keyboard.press('Escape');
     await page.waitForFunction(()=>document.getElementById('game-status').textContent==='Paused.');
     await page.getByRole('button',{name:'Resume'}).click();
     // Controlled test fixture: select an end-state to exercise replay and the coach.
     await page.evaluate(()=>{__candidateGame.lives=0});
     await page.waitForFunction(()=>document.getElementById('game-status').textContent.includes('Game over'));
   }
   if(process.env.ARTIFACT_DIR){
     if(n==='brick-breaker-game1'){
       await page.getByRole('button',{name:'Play again'}).click();
       await page.waitForFunction(()=>__candidateGame.lives===3);
       await page.screenshot({path:path.join(process.env.ARTIFACT_DIR,n+'-'+width+'.png'),fullPage:true});
       await page.evaluate(()=>{__candidateGame.lives=0});
       await page.waitForFunction(()=>document.getElementById('game-status').textContent.includes('Game over'));
     }else await page.screenshot({path:path.join(process.env.ARTIFACT_DIR,n+'-'+width+'.png'),fullPage:true});
   }
   assert.deepEqual(await page.evaluate(()=>[aiAvailabilityCalls,aiCreateCalls]),[0,0]);
   if(width===1280){
     await page.getByRole('button',{name:'Check local AI',exact:true}).click();
     if(n==='FunClock') await page.clock.fastForward(6100);
     await page.getByRole('button',{name:'Retry local AI check',exact:true}).waitFor();
     assert.deepEqual(await page.evaluate(()=>[aiAvailabilityCalls,aiCreateCalls]),[1,0]);
     assert.equal(await page.locator('#ai-run').isHidden(),true);
     await page.getByRole('button',{name:'Retry local AI check',exact:true}).click();
     await page.getByRole('button',{name:'Download & run',exact:true}).waitFor();
     assert.deepEqual(await page.evaluate(()=>[aiAvailabilityCalls,aiCreateCalls]),[2,0]);
     await page.getByRole('button',{name:'Download & run',exact:true}).click();
     await page.waitForFunction(()=>aiCreateCalls===1 && aiCalls.length===2);
     await page.getByRole('button',{name:'Cancel',exact:true}).click();
     await page.getByText('Suggestion cancelled. Chrome may continue a model download in the background.',{exact:true}).waitFor();
     assert.equal(await page.locator('#ai-output').isHidden(),true);
     await page.getByRole('button',{name:'Download & run',exact:true}).click();
     await page.locator('#ai-output:not([hidden])').waitFor();
     assert.equal(await page.locator('#ai-output').innerText(),'<b>Practice one small step.</b>');
     assert.equal(await page.locator('#ai-output b').count(),0);
     const calls=await page.evaluate(()=>aiCalls);
     assert.equal(calls.length,4);
     assert.deepEqual(await page.evaluate(()=>[aiAvailabilityCalls,aiCreateCalls]),[2,2]);
     if(n==='rbgGame')assert.ok(calls[3].includes('Completed rounds: 3'));
     if(n==='FunClock')assert.ok(calls[3].includes('Review the outline'));
     if(n==='brick-breaker-game1')assert.ok(calls[3].includes('"result":"loss"'));
   }
   if(n==='brick-breaker-game1'){
     await page.getByRole('button',{name:'Play again'}).click();
     await page.waitForFunction(()=>document.getElementById('lives').textContent==='3 lives');
   }
   assert.deepEqual(failures,[]);
   console.log(n+' '+width+'px browser/core/AI '+(width===375?'unsupported':'test-double')+' pass');
   await page.close();
  }
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
