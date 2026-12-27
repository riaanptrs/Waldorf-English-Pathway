(function(){
'use strict';
const items=(window.WEP_READING||[]).slice().sort((a,b)=>a.grade-b.grade||a.block-b.block||a.rank-b.rank), stages=['Read & gist','Details','Vocabulary','Grammar','Review & write'];
const key=id=>'wep:reading:v1:'+id;
const memory={};
function get(id){try{return JSON.parse(localStorage.getItem(key(id)))||memory[id]||{};}catch{return memory[id]||{};}}
function save(id,state){memory[id]=state;try{localStorage.setItem(key(id),JSON.stringify(state));return true;}catch{return false;}}
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const course=g=>g<6?'lower-lessons.html#grade-'+g:'grade-'+g+'.html';
function gradeHub(){
 const sections=[...document.querySelectorAll('[data-reading-grade]')];if(!sections.length)return;
 function show(){
  const match=location.hash.match(/^#read-g([1-9])-b(\d+)$/), grade=Number(match?.[1]||location.hash.match(/^#grade-([1-9])$/)?.[1]||1);
  const blocks=items.filter(i=>i.grade===grade).map(i=>i.block), block=blocks.includes(Number(match?.[2]))?Number(match[2]):1;
  sections.forEach(s=>s.hidden=Number(s.dataset.readingGrade)!==grade);
  document.querySelectorAll('[data-reading-block]').forEach(s=>s.hidden=s.dataset.readingBlock!==grade+'-'+block);
  document.querySelectorAll('[data-block-select]').forEach(a=>{if(a.dataset.blockSelect===grade+'-'+block)a.setAttribute('aria-current','true');else a.removeAttribute('aria-current');});
  document.querySelectorAll('[data-grade-select]').forEach(a=>{if(Number(a.dataset.gradeSelect)===grade)a.setAttribute('aria-current','true');else a.removeAttribute('aria-current');});
  for(const it of items){const s=get(it.id),el=document.querySelector('[data-reading-score="'+it.id+'"]');if(el)el.textContent=Number.isInteger(s.best)?'Completed · best '+s.best+'/5':'Not started';}
 }
 window.addEventListener('hashchange',()=>{show();window.scrollTo({top:0,behavior:'instant'});});window.addEventListener('pageshow',show);show();
}
function practice(){
 const root=document.querySelector('#wep-reading-practice');if(!root)return;
 let item,state,step;
 const blockLink=()=> 'reading.html#read-g'+item.grade+'-b'+item.block;
 const siblings=()=>items.filter(i=>i.grade===item.grade&&i.block===item.block);
 const nextReading=()=>siblings().find(i=>i.rank===item.rank+1);
 const stageGroups=[[0],[1,2],[3],[4],[]];
 function renderItem(){
  item=items.find(i=>'#'+i.id===location.hash);
  if(!item){root.innerHTML='<h1>Choose your reading</h1><p><a class="button" href="reading.html">Open the Reading Library</a></p>';return;}
  const old=get(item.id);
  state={answers:{...old.answers},checked:{...old.checked},step:old.step||0,draft:old.draft||'',best:old.best};
  step=Math.min(4,Math.max(0,Number(state.step)||0));render(false);
 }
 function persist(){state.step=step;return save(item.id,state);}
 function qMarkup(n){
  const q=item.questions[n];
  return '<fieldset data-reading-question="'+n+'"><legend>'+esc(q.prompt)+'</legend>'+q.choices.map((c,i)=>'<label class="wep-choice"><input type="radio" name="reading-q'+n+'" value="'+i+'"'+(state.answers[n]===i?' checked':'')+'><span>'+esc(c)+'</span></label>').join('')+'<p class="wep-q-feedback" role="status" id="reading-feedback-'+n+'"></p></fieldset>';
 }
 function feedback(n){
  const el=root.querySelector('#reading-feedback-'+n);if(!el)return;
  const q=item.questions[n];if(state.checked[n]&&Number.isInteger(state.answers[n])){const correct=state.answers[n]===q.answer;el.dataset.correct=correct;el.textContent=correct?'Correct!':'Review the text or lesson. Correct answer: '+q.choices[q.answer];}
  else {el.textContent='';delete el.dataset.correct;}
 }
 function source(){return '<div class="wep-source"><strong>'+esc(item.title)+'</strong><p class="wep-read-meta">'+esc(item.publisher)+'</p><p>'+esc(item.scope)+'</p><div class="wep-source-actions"><a class="button" data-reading-source href="'+esc(item.url)+'" target="_blank" rel="noopener noreferrer">Read original text ↗</a><a class="wep-secondary" data-reading-same-tab href="'+esc(item.url)+'">Open in this tab</a></div><p class="wep-read-meta">Return here to answer. Your answers stay on this device when storage is available.</p></div>';}
 function panel(){
  let content='';
  if(step===0)content='<h2>Read for gist</h2>'+source()+'<p>'+(item.grade<=3?'Read or listen with a grown-up. Point to pictures and familiar words.':'First read for the overall meaning. Don’t stop at every unfamiliar word.')+'</p>'+qMarkup(0);
  if(step===1)content='<h2>Read for details</h2><p>'+(item.grade<=3?'Ask a grown-up to help you find each answer in the reading.':item.grade>=7?'Read again. Find the evidence for each answer and explain why it supports your choice.':'Read again and find the evidence for each answer.')+' <a class="text-link" href="'+esc(item.url)+'" target="_blank" rel="noopener noreferrer">Reopen original text ↗</a></p>'+qMarkup(1)+qMarkup(2);
  if(step===2)content='<h2>Vocabulary in context</h2><p>Study these words and connect them to the text.</p><dl class="wep-vocab">'+item.vocab.map(v=>'<div><dt>'+esc(v.word)+'</dt><dd>'+esc(v.meaning)+'</dd><dd><small lang="pt-BR">Português: '+esc(v.pt)+'</small></dd></div>').join('')+'</dl>'+qMarkup(3);
  if(step===3)content='<h2>'+esc(item.grammar.title)+'</h2><div class="wep-grammar-note"><p>'+esc(item.grammar.rule)+'</p><p><strong>Example:</strong> '+esc(item.grammar.example)+'</p></div>'+qMarkup(4);
  if(step===4){
   const checked=item.questions.filter((q,i)=>state.checked[i]).length;
   const score=item.questions.filter((q,i)=>state.checked[i]&&state.answers[i]===q.answer).length;
   content='<h2>Review &amp; create</h2><p class="wep-result" role="status">'+(checked===5?score+'/5 correct · '+(score===5?'Excellent work!':'Review any missed answers and try again.') :checked+'/5 checked · '+score+' correct. Complete missing steps to get your score.')+'</p><div class="wep-read-toolbar">'+item.questions.map((q,i)=>'<button type="button" data-review-step="'+(i===0?0:i<3?1:i===3?2:3)+'">'+esc(q.type)+' '+(state.checked[i]?(state.answers[i]===q.answer?'✓':'↻'):'○')+'</button>').join('')+'</div><p class="writing-prompt">'+esc(item.writing)+'</p><label for="reading-draft">'+(item.grade<=3?'Optional adult notes / oral response':'Your written response')+'</label><textarea maxlength="10000" id="reading-draft" placeholder="Write here, or use your main lesson book.">'+esc(state.draft)+'</textarea><p class="wep-draft-status" role="status" id="reading-draft-status">Responses are saved locally, not graded automatically.</p><button type="button" class="wep-secondary" data-retry>Try questions again</button>';
  }
  return content;
 }
 function render(move){
  document.title=item.title+' · Reading | Waldorf English Pathway';
  root.innerHTML='<p class="eyebrow">Grade '+item.grade+' · Block '+item.block+' · '+esc(item.theme)+'</p><h1>'+esc(item.title)+'</h1><p class="wep-read-level"><strong>'+esc(item.tier)+' · '+esc(item.level)+'</strong> · '+esc(item.skill)+'</p><div class="wep-block-tools"><a href="'+blockLink()+'">All 3 block readings</a><a href="'+course(item.grade)+(item.grade>=6?'#unit-'+item.block:'')+'">Course block</a><a href="listening.html#listen-g'+item.grade+'-b'+item.block+'">Listening for this block</a></div><nav class="wep-sibling-links" aria-label="Readings in this block">'+siblings().map(i=>'<a href="reading-practice.html#'+i.id+'"'+(i.id===item.id?' aria-current="page"':'')+'>'+esc(i.tier)+'</a>').join('')+'</nav><nav class="wep-read-toolbar" aria-label="Reading steps">'+stages.map((label,i)=>'<button type="button" data-step="'+i+'"'+(step===i?' aria-current="step"':'')+'>'+esc(label)+'</button>').join('')+'</nav><p class="wep-read-meta">Step '+(step+1)+' of 5'+(item.grade<=3?' · work with a parent or teacher':'')+'</p><section class="wep-read-panel" id="reading-panel" tabindex="-1">'+panel()+'<div class="wep-read-navigation">'+(step>0?'<button class="wep-secondary" type="button" data-back>← Back</button>':'<span></span>')+(step<4?'<button type="button" class="button" data-check-step>Check '+(step===0?'gist':step===1?'details':step===2?'vocabulary':'grammar')+'</button><button type="button" class="wep-secondary" data-next>Next →</button>':'<a class="wep-secondary" href="'+blockLink()+'">Back to block</a>'+(nextReading()?'<a class="button" href="reading-practice.html#'+nextReading().id+'">Next reading →</a>':''))+'</div><p role="status" class="wep-q-feedback" id="reading-status"></p></section>';
  for(const n of stageGroups[step])feedback(n);
  if(move){root.querySelector('#reading-panel').focus({preventScroll:true});window.scrollTo({top:0,behavior:'instant'});}
 }
 function go(n){step=Math.min(4,Math.max(0,n));persist();render(true);}
 root.addEventListener('change',e=>{
  if(e.target.matches('input[type=radio]')){const n=Number(e.target.name.split('-').pop().replace('q',''));state.answers[n]=Number(e.target.value);delete state.checked[n];persist();feedback(n);root.querySelector('#reading-status').textContent='';}
 });
 root.addEventListener('input',e=>{
  if(e.target.id==='reading-draft'){state.draft=e.target.value;const saved=persist();root.querySelector('#reading-draft-status').textContent=saved?'Draft saved on this device.':'Storage unavailable; copy your response before leaving.';}
 });
 root.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b||!item)return;
  if(b.hasAttribute('data-step'))return go(Number(b.dataset.step));
  if(b.hasAttribute('data-review-step'))return go(Number(b.dataset.reviewStep));
  if(b.hasAttribute('data-back'))return go(step-1);
  if(b.hasAttribute('data-next'))return go(step+1);
  if(b.hasAttribute('data-retry')){state.answers={};state.checked={};return go(0);}
  if(b.hasAttribute('data-check-step')){
   const ns=stageGroups[step];const missing=ns.filter(n=>!Number.isInteger(state.answers[n]));
   if(missing.length){root.querySelector('#reading-status').textContent='Choose an answer for each question before checking.';return;}
   ns.forEach(n=>{state.checked[n]=true;feedback(n);});
   if(item.questions.every((q,i)=>state.checked[i])){const score=item.questions.filter((q,i)=>state.answers[i]===q.answer).length;state.best=Math.max(state.best??0,score);}
   persist();root.querySelector('#reading-status').textContent='Answers checked. Select Next to continue.';
  }
 });
 window.addEventListener('hashchange',()=>{renderItem();window.scrollTo({top:0,behavior:'instant'});root.querySelector('#reading-panel')?.focus({preventScroll:true});});renderItem();
}
gradeHub();practice();
})();
