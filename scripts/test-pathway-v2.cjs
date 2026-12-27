const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),http=require('node:http');
const {chromium,webkit,devices}=require('playwright');
const root=path.resolve(__dirname,'..'),ctx={window:{}};vm.runInNewContext(fs.readFileSync(path.join(root,'assets/pathway-v2-data.js'),'utf8'),ctx);const C=ctx.window.WEP_PATHWAY;
const server=http.createServer((req,res)=>{const f=path.resolve(root,'.'+new URL(req.url,'http://localhost').pathname);if(!f.startsWith(root+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile()){res.writeHead(404);return res.end('Not found');}res.writeHead(200,{'Content-Type':({'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.webp':'image/webp'})[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(res);});
async function run(base,profile,engine){
 const browser=await engine.launch(),context=await browser.newContext(profile),page=await context.newPage();page.setDefaultTimeout(8000);
 const errors=[];page.on('pageerror',e=>errors.push(String(e)));await context.route('**/*',route=>route.request().url().startsWith(base)?route.continue():route.abort());
 const saved={'wep:g7:complete:lesson-look-closely.html':JSON.stringify({done:true,confidence:'sure'}),'g7-u1-l01-draft':'Existing grade 7 writing','wep:g8:v1:complete:g8-u1-l1':'true','wep:g8:v1:activity:g8-u1-l1':JSON.stringify({draft:'Existing grade 8 writing'}),'wep:g9:v1:complete:g9-u1-l1':'true','wep:g9:v1:activity:g9-u1-l1':JSON.stringify({draft:'Existing grade 9 writing'}),['wep:reading:v1:'+C.reading[0].id]:JSON.stringify({best:4,draft:'Existing reading response'}),['wep:listening:v1:'+C.listening[0].id]:'3'};
 const equalStorage=async()=>assert.deepEqual(await page.evaluate(keys=>Object.fromEntries(keys.map(k=>[k,localStorage.getItem(k)])),Object.keys(saved)),saved);
 const fit=async()=>{const delta=await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth);assert.ok(delta<=1,page.url()+' horizontal overflow '+delta);};
 try{
  await page.goto(base+'index.html');await page.evaluate(data=>Object.entries(data).forEach(([k,v])=>localStorage.setItem(k,v)),saved);await page.reload();
  assert.equal(await page.locator('.v2-grade-card').count(),9);assert.ok(await page.locator('.v2-resume').isVisible());await fit();
  for(let g=1;g<=9;g++){
   await page.goto(base+'index.html');await page.locator('.v2-grade-card').nth(g-1).click();
   if(g<=5){assert.equal(await page.locator('.lower-lesson-grade:visible').count(),1);assert.ok(await page.locator('#grade-'+g).isVisible());assert.equal(await page.locator('#grade-'+g+' .lower-lesson-card').count(),4);}
   else{assert.equal(await page.locator('.unit:visible').count(),1);for(let b=1;b<=C.blocks[g].length;b++){
    await page.locator('.v2-block-choice select').selectOption(String(b));await page.waitForFunction(b=>document.querySelector('#unit-'+b)&&!document.querySelector('#unit-'+b).hidden,b);
    const u=page.locator('#unit-'+b);assert.equal(await u.locator('.v2-reading-item').count(),3);assert.equal(await u.locator('[data-listening-id]').count(),2);assert.equal(await page.locator('.unit:visible').count(),1);await fit();
   }}
  }
  await page.goto(base+'grade-9.html#unit-8');assert.ok(await page.locator('#unit-8').isVisible());await page.locator('.v2-block-choice select').selectOption('9');await page.waitForURL('**/grade-9.html#unit-9');await page.goBack();assert.ok(await page.locator('#unit-8').isVisible());
  await page.locator('#unit-8 .v2-reading-item').first().click();assert.ok(await page.locator('#wep-reading-practice').isVisible());await fit();
  await page.goto(base+'listening.html#listen-g9-b8');assert.equal(await page.locator('.wep-listen-hub-grade:visible').count(),1);assert.equal(await page.locator('.wep-listen-hub-unit:visible').count(),1);await page.locator('[data-listening-id]:visible').first().click();assert.ok(await page.locator('#wep-listening-dialog').isVisible());await page.locator('#wep-listening-dialog').getByRole('button',{name:'Close listening practice'}).click();
  await page.goto(base+'grade-9-lesson.html?lesson=g9-u1-l1');assert.equal(await page.locator('#g9-draft').inputValue(),'Existing grade 9 writing');if(profile.isMobile)assert.ok(await page.locator('.v2-mobile-stage').isVisible());await fit();
  await page.goto(base+'grade-8-lesson.html?lesson=g8-u1-l1');assert.equal(await page.locator('#g8-draft').inputValue(),'Existing grade 8 writing');await fit();
  await page.goto(base+'lower-lessons.html#outline-g6-l3');assert.ok(await page.locator('#outline-g6-l3 details').evaluate(e=>e.open));await page.locator('#outline-g6-l3 input[type=checkbox]').check();assert.equal(await page.evaluate(()=>localStorage.getItem('wep:v2:outline:outline-g6-l3')),'true');
  await page.goto(base+'progress.html');assert.equal(await page.locator('.v2-report-block').count(),35);assert.match(await page.locator('.v2-metrics').first().innerText(),/4 \/ 184/);await page.locator('.v2-report-tools select').selectOption('9');assert.equal(await page.locator('.v2-report-block').count(),10);assert.match(await page.locator('.v2-metrics').first().innerText(),/1 \/ 60/);await page.locator('.v2-report-block summary').first().click();assert.match(await page.locator('.v2-report-list').first().innerText(),/Draft saved/);await page.evaluate(()=>window.print=()=>{window.__printed=true});await page.getByRole('button',{name:'Print / save PDF'}).click();assert.equal(await page.evaluate(()=>window.__printed),true);await fit();
  await equalStorage();await page.goto(base+'index.html');assert.match(await page.locator('.v2-resume').innerText(),/Continue where you left off/);assert.ok(await page.locator('.v2-skip').count());await equalStorage();
  assert.deepEqual(errors,[]);console.log('PASS: nine grades, 35 block views, course/reading/listening, resume, accessible navigation, print and non-destructive legacy storage.');
 }finally{await browser.close();}
}
server.listen(0,'127.0.0.1',async()=>{const base='http://127.0.0.1:'+server.address().port+'/';try{const label=process.env.PATHWAY_DEVICE||'desktop';await run(base,label==='iphone'?devices['iPhone 13']:label==='android'?devices['Pixel 7']:{viewport:{width:1366,height:900}},label==='iphone'?webkit:chromium);}catch(e){console.error(e);process.exitCode=1;}finally{server.close();}});
