/* Derive navigation metadata from the existing curriculum; never change lesson IDs. */
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const ctx=vm.createContext({window:{}});
for(const f of ['reading-data','reading-extra-1-6','reading-extra-7-8','reading-extra-9','listening-data'])vm.runInContext(fs.readFileSync('assets/'+f+'.js','utf8'),ctx);
const text=s=>s.replace(/<[^>]*>/g,'').replace(/&amp;/g,'&').replace(/&#39;/g,"'").trim();
const catalog={blocks:ctx.window.WEP_LISTENING.blocks,reading:ctx.window.WEP_READING.map(({id,grade,block,title,rank,publisher})=>({id,grade,block,title,rank,publisher})),listening:ctx.window.WEP_LISTENING.items.map(({id,grade,block,title})=>({id,grade,block,title})),lessons:[]};
const lower=fs.readFileSync('lower-lessons.html','utf8');
for(let grade=1;grade<=6;grade++){
 const section=lower.split('id="grade-'+grade+'" class="lower-lesson-grade"')[1].split(/<\/section>/)[0];
 const matches=[...section.matchAll(/<article class="lower-lesson-card[^"]*">[\s\S]*?<h3>(.*?)<\/h3>/g)];
 assert.equal(matches.length,4);
 matches.forEach((m,i)=>catalog.lessons.push({grade,block:grade===6?i+1:1,title:text(m[1]),id:'outline-g'+grade+'-l'+(i+1),href:'lower-lessons.html#outline-g'+grade+'-l'+(i+1),key:'wep:v2:outline:outline-g'+grade+'-l'+(i+1),type:'outline'}));
}
for(let grade=7;grade<=9;grade++){
 const src=fs.readFileSync('grade-'+grade+'.html','utf8');
 for(const m of src.matchAll(/<article class="unit open" id="unit-(\d+)">([\s\S]*?)<\/article>/g)){
  const block=Number(m[1]);
  for(const a of m[2].matchAll(/<li>\s*<a([^>]*?)href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/g)){
   const href=a[2], title=text(a[3].split('<span')[0]);
   if(grade===7&&!href.startsWith('lesson-'))continue;
   if(grade>=8&&!href.includes('lesson='))continue;
   const id=grade===7?href:href.split('lesson=')[1];
   let draftKey;
   if(grade===7){
    const [file,hash]=href.split('#');
    const html=fs.readFileSync(file,'utf8');
    if(!hash&&html.includes('assets/site.js'))draftKey=html.match(/data-draft-key="([^"]+)"/)?.[1]||'g7-u1-l01-draft';
    if([3,4,5].includes(block)){
     const pos=[...m[2].matchAll(/<li>\s*<a[^>]*href="(lesson-[^"]+)"/g)].findIndex(x=>x[1]===href)+1;
     draftKey='g7-u'+block+'-'+block+'.'+pos+'-draft';
    }
    if(block===6){const pos=[...m[2].matchAll(/<li>\s*<a[^>]*href="(lesson-[^"]+)"/g)].findIndex(x=>x[1]===href)+1;draftKey="wep:g7-u6-l"+String(pos).padStart(2,"0")+":draft";}
    if(block===7)draftKey='wep:g7:grammar:#'+hash;
   }
   catalog.lessons.push({grade,block,title,id,href,key:grade===7?'wep:g7:complete:'+href:'wep:g'+grade+':v1:complete:'+id,type:'lesson',...(grade===7?{draftKey}:{draftKey:'wep:g'+grade+':v1:activity:'+id})});
  }
 }
}
assert.equal(catalog.reading.length,105);assert.equal(catalog.listening.length,70);
for(const [grade,count] of [[1,4],[2,4],[3,4],[4,4],[5,4],[6,4],[7,46],[8,54],[9,60]])assert.equal(catalog.lessons.filter(l=>l.grade===grade).length,count,'grade '+grade);
fs.writeFileSync('assets/pathway-v2-data.js','/* Generated from existing course HTML and practice data. */\nwindow.WEP_PATHWAY = '+JSON.stringify(catalog)+';\n');
