const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),http=require('node:http');
const {chromium,webkit,devices}=require('playwright');
const root=path.resolve(__dirname,'..'),ctx={window:{}};
for(const f of ['reading-data.js','reading-extra-1-6.js','reading-extra-7-8.js','reading-extra-9.js'])vm.runInNewContext(fs.readFileSync(path.join(root,'assets',f),'utf8'),ctx);
const items=ctx.window.WEP_READING;
const server=http.createServer((req,res)=>{
 const f=path.resolve(root,'.'+new URL(req.url,'http://localhost').pathname);
 if(!f.startsWith(root+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile()){res.writeHead(404);return res.end('not found');}
 res.writeHead(200,{'Content-Type':({'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8'})[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(res);
});
async function run(label,engine,profile,base){
 const browser=await engine.launch(process.env.CHROMIUM_EXECUTABLE&&engine===chromium?{executablePath:process.env.CHROMIUM_EXECUTABLE,args:['--no-sandbox']}:{});const context=await browser.newContext(profile);const page=await context.newPage();page.setDefaultTimeout(8000);
 const errors=[];page.on('pageerror',e=>errors.push(String(e)));
 await context.route('**/*',route=>{
  const u=route.request().url();if(u.startsWith(base))return route.continue();
  if(items.some(i=>i.url.split('#')[0]===u.split('#')[0]))return route.fulfill({status:200,contentType:'text/html',body:'<h1>Publisher source (test fixture)</h1>'});
  return route.abort();
 });
 try{
 await page.goto(base+'index.html');
 await page.locator('.wep-quick-nav').getByRole('link',{name:'Reading',exact:true}).tap();
 await page.waitForURL('**/reading.html');assert.equal(await page.locator('[data-reading-grade]:visible').count(),1);
 for(let g=1;g<=9;g++){
  await page.locator('.v2-library-picker select').first().selectOption(String(g));await page.waitForURL('**/reading.html#grade-'+g);
  assert.equal(await page.locator('[data-reading-grade]:visible').count(),1);
  assert.equal(await page.locator('[data-reading-grade="'+g+'"] .wep-read-card:visible').count(),3);
 }
 for(const item of items){
  await page.goto(base+'reading.html#read-g'+item.grade+'-b'+item.block);
  assert.equal(await page.locator('[data-reading-block]:visible').count(),1);assert.equal(await page.locator('.wep-read-card:visible').count(),3);
  const open=page.locator('[data-reading-grade="'+item.grade+'"] a.button[href="reading-practice.html#'+item.id+'"]');await open.tap();
  await page.waitForURL('**/reading-practice.html#'+item.id);
  assert.equal(await page.locator('[data-reading-source]').getAttribute('href'),item.url);
  assert.match(await page.locator('.wep-read-level').innerText(),new RegExp(item.tier));
  assert.equal(await page.locator('.wep-sibling-links a').count(),3);
  assert.equal(await page.locator('[data-reading-source]').getAttribute('target'),'_blank');
  assert.equal(await page.locator('[data-reading-same-tab]').getAttribute('href'),item.url);
  const overflow=await page.evaluate(()=>document.documentElement.scrollWidth-window.innerWidth);assert.ok(overflow<=1,item.id+' horizontal overflow '+overflow);
  for(const [step,indices] of [[0,[0]],[1,[1,2]],[2,[3]],[3,[4]]]){
   for(const n of indices){assert.ok(await page.locator('[data-reading-question="'+n+'"]').isVisible());await page.locator('input[name="reading-q'+n+'"][value="'+item.questions[n].answer+'"]').check();}
   await page.locator('[data-check-step]').click();for(const n of indices)assert.equal(await page.locator('#reading-feedback-'+n).innerText(),'Correct!');
   await page.locator('[data-next]').click();
  }
  assert.match(await page.locator('.wep-result').innerText(),/5\/5 correct/);
  await page.locator('#reading-draft').fill('Test response '+item.id);
  await page.reload();
  assert.equal(await page.locator('#reading-draft').inputValue(),'Test response '+item.id);
  assert.match(await page.locator('.wep-result').innerText(),/5\/5 correct/);
  await page.getByRole('link',{name:'Back to block',exact:true}).tap();
  await page.waitForURL('**/reading.html#read-g'+item.grade+'-b'+item.block);
  assert.match(await page.locator('[data-reading-score="'+item.id+'"]').innerText(),/Completed · best 5\/5/);
 }
 // Check wrong and unanswered states, return from publisher, retry persistence.
 const first=items[0];await page.goto(base+'reading-practice.html#'+first.id);
 const sibling=items.find(i=>i.grade===first.grade&&i.block===first.block&&i.id!==first.id);
 await page.locator('.wep-sibling-links a[href="reading-practice.html#'+sibling.id+'"]').tap();await page.waitForURL('**/reading-practice.html#'+sibling.id);assert.equal(await page.locator('h1').innerText(),sibling.title);
 await page.locator('.wep-sibling-links a[href="reading-practice.html#'+first.id+'"]').tap();await page.waitForURL('**/reading-practice.html#'+first.id);
 await page.locator('[data-retry]').tap();await page.locator('[data-check-step]').click();
 assert.match(await page.locator('#reading-status').innerText(),/Choose an answer/);
 await page.locator('input[name="reading-q0"][value="'+((first.questions[0].answer+1)%3)+'"]').check();
 await page.locator('[data-check-step]').click();assert.match(await page.locator('#reading-feedback-0').innerText(),/Correct answer:/);
 await page.locator('[data-reading-same-tab]').tap();await page.waitForURL(first.url);
 await page.goBack();await page.reload();
 assert.equal(await page.locator('input[name="reading-q0"]:checked').inputValue(),String((first.questions[0].answer+1)%3));
 assert.match(await page.locator('#reading-feedback-0').innerText(),/Correct answer:/);
 // Direct course -> block -> reading and listening anchors, plus lesson routing.
 await page.goto(base+'grade-9.html');await page.locator('.v2-block-choice select').selectOption('8');
 assert.ok(await page.locator('#unit-8').isVisible());await page.locator('#unit-8 a[href="reading.html#read-g9-b8"]').first().tap();
 await page.waitForURL('**/reading.html#read-g9-b8');
 assert.equal(await page.locator('.wep-read-card:visible').count(),3);
 await page.locator('a.button[href="reading-practice.html#r9-8"]').tap();await page.waitForURL('**/reading-practice.html#r9-8');
 await page.getByRole('link',{name:'Listening for this block',exact:true}).tap();
 await page.waitForURL('**/listening.html#listen-g9-b8');assert.ok(await page.locator('#listen-g9-b8').isVisible());
 for(const g of [8,9]){
  await page.goto(base+'grade-'+g+'-lesson.html?lesson=g'+g+'-u3-l1');
  assert.equal(await page.locator('[data-reading-lesson-grade]').getAttribute('href'),'reading.html#read-g'+g+'-b3');
 }
 assert.deepEqual(errors,[]);console.log(label+': 105/105 reading lessons, all 525 answers, persistence, publisher return and grade/block shortcuts passed.');
 }finally{await browser.close();}
}
server.listen(0,'127.0.0.1',async()=>{
 const base='http://127.0.0.1:'+server.address().port+'/';
 try{if(process.env.READING_DEVICE!=='iphone')await run('Android Chrome',chromium,devices['Pixel 7'],base);if(process.env.READING_DEVICE!=='android')await run('iPhone Safari',webkit,devices['iPhone 13'],base);}
 catch(e){console.error(e);process.exitCode=1;}finally{server.close();}
});

