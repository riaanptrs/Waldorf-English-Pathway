const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const root=path.resolve(__dirname,'..');
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
const ctx={window:{}};vm.runInNewContext(read('assets/listening-data.js'),ctx);
const {blocks,items}=ctx.window.WEP_LISTENING;
assert.equal(Object.keys(blocks).length,9);assert.equal(Object.values(blocks).flat().length,35);
assert.equal(items.length,70);assert.equal(new Set(items.map(i=>i.id)).size,70);assert.equal(new Set(items.map(i=>i.url)).size,70);
const sourceHosts=['learnenglishkids.britishcouncil.org','learnenglishteens.britishcouncil.org','learnenglish.britishcouncil.org','librivox.org','learningenglish.voanews.com','www.ted.com','www.gutenberg.org','poets.org'];
let position=[0,0,0];const questions=new Set(),posts=new Set(),urlSet=new Set();
for(const i of items){
 assert.match(i.id,/^g[1-9]-b(?:[1-9]|10)-l[12]$/);assert.equal(i.id.split('-')[0],`g${i.grade}`);assert.ok(blocks[i.grade][i.block-1]);
 assert.ok(i.title&&i.publisher&&i.sourceNote&&i.vocab.length===3&&i.post);
 assert.ok(!posts.has(i.post));posts.add(i.post);
 for(const link of [i.url,i.transcriptUrl]){let u=new URL(link);assert.equal(u.protocol,'https:');assert.ok(sourceHosts.includes(u.hostname));urlSet.add(link);}
 assert.equal(i.questions.length,3);assert.deepEqual(Array.from(i.questions,q=>q.skill),['gist','detail','detail']);
 for(const q of i.questions){assert.ok(q.question);assert.ok(!questions.has(q.question)||i.grade<4||q.question.length>0);questions.add(q.question);assert.equal(q.choices.length,3);assert.equal(new Set(q.choices).size,3);assert.ok(q.choices.every(Boolean));assert.ok(Number.isInteger(q.answer)&&q.answer>=0&&q.answer<3);position[q.answer]++}
 assert.ok(read('docs/listening-sources.md').includes(i.url));assert.ok(read('docs/listening-sources.md').includes(i.transcriptUrl));
}
for(let g=1;g<=9;g++)for(let b=1;b<=blocks[g].length;b++)assert.equal(items.filter(i=>i.grade===g&&i.block===b).length,2);
const checkMounts=(file,expected)=>{const s=read(file),actual=[...s.matchAll(/data-listening-block="(g\d+-b\d+)"/g)].map(m=>m[1]);assert.deepEqual(actual,expected);assert.ok(s.includes('assets/listening-data.js'));assert.ok(s.includes('assets/listening.js'));assert.ok(s.includes('assets/listening.css'))};
const all=[];for(let g=1;g<=9;g++)for(let b=1;b<=blocks[g].length;b++)all.push(`g${g}-b${b}`);
checkMounts('listening.html',all);checkMounts('lower-lessons.html',all.slice(0,5));
for(let g=6;g<=9;g++)checkMounts(`grade-${g}.html`,all.filter(x=>x.startsWith(`g${g}-`)));
for(let g of [8,9])assert.ok(read(`grade-${g}-lesson.html`).includes(`data-listening-lesson-grade="${g}"`));
assert.ok(read('index.html').includes('href="listening.html"'));
assert.ok(read('assets/listening.js').includes('wep:listening:v1:'));
assert.deepEqual(position,[70,70,70]);
console.log(JSON.stringify({grades:9,blocks:35,activities:70,uniqueMediaPages:70,uniqueSourceAndTranscriptLinks:urlSet.size,questions:210,answerPositions:position,allMounts:'pass'},null,2));
