/* Mobile regression tests. Run from the repository root after installing playwright. */
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const http=require('node:http');
const {chromium,webkit,devices}=require('playwright');
const root=path.resolve(__dirname,'..');
const ctx={window:{}};vm.runInNewContext(fs.readFileSync(path.join(root,'assets/listening-data.js'),'utf8'),ctx);
const items=ctx.window.WEP_LISTENING.items;
const server=http.createServer((req,res)=>{
 const file=path.resolve(root,'.'+new URL(req.url,'http://localhost').pathname);
 if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404);return res.end('Not found');}
 const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8'};
 res.writeHead(200,{'Content-Type':types[path.extname(file)]||'application/octet-stream'});fs.createReadStream(file).pipe(res);
});
const isVisible=el=>el.isVisible();
async function run(name,engine,profile,base){
 const browser=await engine.launch({headless:true});
 const context=await browser.newContext(profile);
 const page=await context.newPage();page.setDefaultTimeout(8000);
 const errors=[];
 page.on('pageerror',e=>errors.push(String(e)));
 // Avoid live third-party dependencies in the regression suite. Test actual
 // link destinations and the user's Back path using a local stand-in response.
 await context.route('**/*',route=>{
   const url=route.request().url();
   if(url.startsWith(base))return route.continue();
   if(items.some(i=>i.url===url||i.transcriptUrl===url))return route.fulfill({status:200,contentType:'text/html',body:'<h1>Publisher media (test fixture)</h1>'});
   return route.abort();
 });
 try{
  await page.goto(base+'index.html');
  const shortcut=page.locator('.wep-quick-nav').getByRole('link',{name:'Listening',exact:true});assert.ok(await shortcut.isVisible(),name+' header shortcut hidden');
  await shortcut.tap();await page.waitForURL('**/listening.html');
  assert.equal(await page.locator('[data-listening-id]').count(),70);
  const dialog=page.locator('#wep-listening-dialog');
  for(const item of items){
   await page.goto(base+'listening.html#listen-g'+item.grade+'-b'+item.block);
   await page.locator('[data-listening-id="'+item.id+'"]').tap();
   assert.ok(await isVisible(dialog),item.id+' dialog not visible');
   const geometry=await dialog.evaluate(e=>({width:e.getBoundingClientRect().width,height:e.getBoundingClientRect().height,viewport:window.innerWidth,scroll:e.scrollHeight,client:e.clientHeight}));
   assert.ok(geometry.width<=geometry.viewport+1,item.id+' dialog wider than viewport');
   assert.ok(geometry.scroll>=geometry.client,item.id+' dialog is not scrollable');
   assert.equal(await dialog.locator('[data-source-link]').getAttribute('href'),item.url);
   assert.equal(await dialog.locator('.wep-listen-same-tab').first().getAttribute('href'),item.url);
   assert.equal(await dialog.locator('.wep-listen-same-tab').first().getAttribute('target'),null);
   assert.equal(await dialog.locator('section.wep-listen-stage').nth(1).isVisible(),false);
   assert.equal(await dialog.locator('section.wep-listen-stage').nth(2).isVisible(),false);
   await dialog.locator('input[name="wep-listen-q0"][value="'+item.questions[0].answer+'"]').check();
   await dialog.getByRole('button',{name:'Check gist'}).tap();
   assert.ok(await dialog.locator('section.wep-listen-stage').nth(1).isVisible());
   for(let q=1;q<3;q++)await dialog.locator('input[name="wep-listen-q'+q+'"][value="'+item.questions[q].answer+'"]').check();
   await dialog.getByRole('button',{name:'Check details'}).tap();
   assert.match(await dialog.locator('.wep-listen-result').innerText(),/3\/3 correct/);
   assert.equal(await dialog.locator('[data-transcript-link]').getAttribute('href'),item.transcriptUrl);
   await dialog.getByRole('button',{name:'Close listening practice'}).tap();
   await dialog.waitFor({state:'hidden'});
   assert.match(await page.locator('[data-listening-score="'+item.id+'"]').innerText(),/Completed/);
  }
  await page.reload();assert.equal(await page.getByText('Completed ✓',{exact:true}).count(),70);
  // Simulate a same-tab media visit, returning even when the originating page
  // is reconstructed rather than retained in the back/forward cache.
  const item=items[0];
  await page.goto(base+'listening.html#listen-g'+item.grade+'-b'+item.block);
  await page.locator('[data-listening-id="'+item.id+'"]').tap();
  await dialog.locator('input[name="wep-listen-q0"][value="'+item.questions[0].answer+'"]').check();
  await dialog.getByRole('button',{name:'Check gist'}).tap();
  await dialog.locator('.wep-listen-same-tab').first().tap();
  await page.waitForURL(item.url);
  await page.goBack();
  await page.reload();
  await dialog.waitFor({state:'visible'});
  assert.equal(await dialog.locator('input[name="wep-listen-q0"]:checked').inputValue(),String(item.questions[0].answer));
  assert.ok(await dialog.locator('section.wep-listen-stage').nth(1).isVisible());
  await dialog.getByRole('button',{name:'Close listening practice'}).tap();
  await dialog.waitFor({state:'hidden'});
  assert.ok(!page.url().includes('listen='));
  // Verify the alternative path when the device lacks native dialogs.
  await context.addInitScript(()=>{ if(window.HTMLDialogElement)HTMLDialogElement.prototype.showModal=undefined; });
  await page.reload();
  await page.locator('[data-listening-id="'+item.id+'"]').tap();
  assert.ok(await dialog.isVisible());
  assert.ok(await dialog.evaluate(e=>e.classList.contains('wep-listen-fallback')));
  await dialog.getByRole('button',{name:'Close listening practice'}).tap();
  await dialog.waitFor({state:'hidden'});
  assert.deepEqual(errors,[]);
  console.log(name+': 70 activities, 210 answers, all transcript URLs, return/resume and native-dialog fallback passed.');
 }finally{await context.close();await browser.close();}
}
server.listen(0,'127.0.0.1',async()=>{
 const base='http://127.0.0.1:'+server.address().port+'/';
 try{
  await run('Android Chromium',chromium,devices['Pixel 7'],base);
  await run('iPhone WebKit',webkit,devices['iPhone 13'],base);
 }catch(error){console.error(error);process.exitCode=1;}
 finally{server.close();}
});

