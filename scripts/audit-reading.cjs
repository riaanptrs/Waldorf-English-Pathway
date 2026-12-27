const assert=require('node:assert/strict'),fs=require('node:fs'), path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'..'),read=p=>fs.readFileSync(path.join(root,p),'utf8');
const ctx={window:{}};for(const f of ['reading-data.js','reading-extra-1-6.js','reading-extra-7-8.js','reading-extra-9.js'])vm.runInNewContext(read('assets/'+f),ctx);
const items=ctx.window.WEP_READING;
assert.equal(items.length,105);assert.equal(new Set(items.map(x=>x.id)).size,105);
assert.deepEqual(Array.from({length:9},(_,i)=>items.filter(x=>x.grade===i+1).length),[3,3,3,3,3,12,21,27,30]);
const groups=new Map();for(const x of items){const k=x.grade+'-'+x.block;(groups.get(k)||groups.set(k,[]).get(k)).push(x);assert.ok(x.level&&x.skill);assert.equal(x.tier,['Guided','Core','Stretch'][x.rank-1]);}
assert.equal(groups.size,35);for(const [k,g] of groups){assert.equal(g.length,3,k);assert.deepEqual(g.map(x=>x.rank).sort(),[1,2,3]);}
const hub=read('reading.html'),listening=read('listening.html'),answerFreq=[0,0,0];
for(const x of items){
 assert.ok(/^https:\/\//.test(x.url),x.id);assert.equal(x.vocab.length,3);assert.equal(x.questions.length,5);
 assert.ok(x.grammar.rule&&x.grammar.example&&x.writing&&x.scope&&x.publisher);
 assert.equal(x.questions.map(q=>q.type).join(','),'Gist,Detail,Detail,Vocabulary,Grammar');
 for(const q of x.questions){assert.equal(q.choices.length,3);assert.equal(new Set(q.choices).size,3);assert.ok(q.answer>=0&&q.answer<3);answerFreq[q.answer]++;}
 const course=x.grade<=5?'lower-lessons.html':'grade-'+x.grade+'.html';
 const html=read(course),link='reading-practice.html#'+x.id;
 assert.ok(hub.includes(link),x.id+' hub link missing');const blockLink='reading.html#read-g'+x.grade+'-b'+x.block;assert.ok(html.includes(blockLink),x.id+' course link missing');
 assert.ok(listening.includes('id="listen-g'+x.grade+'-b'+x.block+'"'),x.id+' listening anchor missing');
 assert.ok(listening.includes(blockLink),x.id+' listening-to-reading link missing');
 if(x.grade>=6)assert.ok(html.includes('id="unit-'+x.block+'"')&&html.includes('href="#unit-'+x.block+'"'),x.id+' unit link missing');
}
for(const f of ['index.html','lower-grades.html','lower-lessons.html','grade-6.html','grade-7.html','grade-8.html','grade-9.html','grade-8-lesson.html','grade-9-lesson.html','listening.html','reading.html','reading-practice.html']){
 const h=read(f);assert.ok(h.includes('wep-quick-nav'),f+' nav missing');assert.ok(h.includes('assets/pathway-nav.css'),f+' CSS missing');
 const ids=[...h.matchAll(/\sid="([^"]+)"/g)].map(m=>m[1]);assert.equal(new Set(ids).size,ids.length,f+' duplicate IDs');
 for(const m of h.matchAll(/href="(reading-practice\.html|reading\.html|listening\.html|grade-[6-9]\.html|lower-lessons\.html)(#[^"]+)"/g)){
  const [,target,hash]=m;if(target==='reading-practice.html'){assert.ok(items.some(x=>'#'+x.id===hash),f+' invalid practice '+hash);}
  else assert.ok(read(target).includes('id="'+hash.slice(1)+'"'),f+' broken link '+target+hash);
 }
}
assert.ok(hub.includes('reading-library.html'),'Grade 7 classics link missing');
console.log('PASS: 105 readings, 525 questions, 315 glossary terms, 105 grammar lessons; all new grade and block links resolve. Answer positions '+answerFreq.join('/'));
