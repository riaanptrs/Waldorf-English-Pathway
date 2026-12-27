/* Shared navigation, non-destructive local progress, and responsive course workspaces. */
(() => {
  'use strict';
  const C=window.WEP_PATHWAY, main=document.querySelector('main');
  if(!C||!main)return;
  // Signed-in guardian diagnostics are optional. Pages without the account shell
  // load the same client only while an opt-in exists in this tab.
  try { if(sessionStorage.getItem('wep:diagnostics:v1')) import('./supabase-client.js').catch(()=>{}); } catch {}
  const page=location.pathname.split('/').pop()||'index.html';
  const $=(q,p=document)=>p.querySelector(q), $$=(q,p=document)=>Array.from(p.querySelectorAll(q));
  const el=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e;};
  const link=(href,text,cls='')=>{const a=el('a',cls,text);a.href=href;return a;};
  const read=k=>{try{return localStorage.getItem(k)}catch{return null}};
  const json=k=>{try{return JSON.parse(read(k))}catch{return null}};
  const put=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));return true}catch{return false}};
  const gradeCourse=g=>g<6?'lower-lessons.html#grade-'+g:'grade-'+g+'.html';
  const blockCourse=(g,b)=>g<6?gradeCourse(g):'grade-'+g+'.html#unit-'+b;
  const rUrl=(g,b)=>'reading.html#read-g'+g+'-b'+b;
  const lUrl=(g,b)=>'listening.html#listen-g'+g+'-b'+b;
  const gradeNames=['','Rhythm & joyful speech','Verses & fables','Practical life & language','Stories & grammar','Myths & description','Clear expression','Discovery & imagination','Finding your voice','Independent judgment'];
  const isLesson=l=>l.type==='outline'?json(l.key)===true:l.grade===7?!!json(l.key)?.done:json(l.key)===true;
  const rBest=r=>{const n=json('wep:reading:v1:'+r.id)?.best;return Number.isInteger(n)&&n>=0&&n<=5?n:null};
  const lBest=l=>Math.max(0,Math.min(3,Number(read('wep:listening:v1:'+l.id))||0));
  const nonempty=v=>typeof v==='string'&&v.trim().length>0;
  const hasDraft=l=>l.draftKey&&nonempty(l.grade===7?read(l.draftKey):json(l.draftKey)?.draft);
  const counts=(g,b)=>{const filter=x=>(!g||x.grade===g)&&(!b||x.block===b),lessons=C.lessons.filter(filter),reading=C.reading.filter(filter),listening=C.listening.filter(filter);return {lessons,reading,listening,ld:lessons.filter(isLesson).length,rd:reading.filter(r=>rBest(r)!==null).length,ad:listening.filter(l=>lBest(l)===3).length};};
  const routes=[...C.lessons.map(l=>({grade:l.grade,block:l.block,href:l.href,title:l.title})),...C.reading.map(r=>({grade:r.grade,block:r.block,href:'reading-practice.html#'+r.id,title:r.title})),...C.listening.map(l=>({grade:l.grade,block:l.block,href:lUrl(l.grade,l.block),title:'Listening: '+l.title}))];
  const resumeKey='wep:v2:resume';
  function currentResume(g){const saved=json(resumeKey);return saved&&routes.find(r=>r.href===saved.href&&r.title===saved.title&&(!g||r.grade===g));}
  function remember(r){if(r)put(resumeKey,{href:r.href,title:r.title});}
  function activityRoute(){
    const lesson=new URLSearchParams(location.search).get('lesson');
    if(lesson)return routes.find(r=>r.href===page+'?lesson='+lesson);
    if(page==='reading-practice.html'||page.startsWith('lesson-')||page==='lower-lessons.html')return routes.find(r=>r.href===page+location.hash)||routes.find(r=>r.href===page);
  }
  function context(){
    const a=activityRoute();if(a)return [a.grade,a.block];
    const h=location.hash.match(/^#(?:read-|listen-)?g([1-9])-b(\d+)$/)||location.hash.match(/^#grade-([1-9])$/);
    const g=Number(page.match(/^grade-([6-9])(?:-lesson)?\.html$/)?.[1]||h?.[1]||new URLSearchParams(location.search).get('grade')||0);
    const b=Number(location.hash.match(/^#unit-(\d+)$/)?.[1]||h?.[2]||0);
    return C.blocks[g]?[g,b]:[0,0];
  }
  function select(label,items,value,onchange){const wrap=el('label','v2-select'),s=el('select');wrap.append(el('span','',label),s);for(const [v,t] of items){const o=el('option','',t);o.value=v;s.append(o);}s.value=String(value);s.addEventListener('change',()=>onchange(s.value));return {wrap,s};}
  function gotoHash(hash){if(location.hash===hash){document.dispatchEvent(new Event('wep:refresh'));return;}location.hash=hash;}
  function nav(){
    const [g,b]=context();
    let n=$('#quick-access');
    if(!n){n=el('nav','wep-quick-nav');n.id='quick-access';main.before(n);}
    n.setAttribute('aria-label','Quick access');
    const entries=[['index.html','Home',page==='index.html'],['index.html#courses','Grades',false],[g?(b?blockCourse(g,b):gradeCourse(g)):'index.html#courses','Lessons',page.startsWith('grade-')||page.startsWith('lower-')||page.startsWith('lesson-')],[g?(b?rUrl(g,b):'reading.html#grade-'+g):'reading.html','Reading',page.startsWith('reading')],[g?(b?lUrl(g,b):'listening.html#grade-'+g):'listening.html','Listening',page==='listening.html'],['progress.html'+(g?'?grade='+g:''),'Progress',page==='progress.html']];
    n.replaceChildren(...entries.map(([href,title,cur])=>{const a=link(href,title);if(cur)a.setAttribute('aria-current','page');return a;}));
  }
  document.body.classList.add('wep-v2');
  if(!main.id)main.id='wep-main';
  main.tabIndex=-1;
  const skip=link('#'+main.id,'Skip to main content','v2-skip');
  skip.addEventListener('click',e=>{e.preventDefault();main.focus();main.scrollIntoView({block:'start'});});
  document.body.prepend(skip);nav();
  const refreshResume=()=>{for(const d of $$('[data-v2-resume]')){
    const g=Number(d.dataset.v2Resume)||0,r=currentResume(g),next=r||C.lessons.find(l=>(!g||l.grade===g)&&!isLesson(l));
    d.replaceChildren(el('strong','',r?'Continue where you left off':'Ready to practise?'),el('p','',next?(r?'Grade '+r.grade+' · '+r.title:'Choose your next activity: '+next.title):'Review a lesson or explore the reading library.'),link(next?.href||'reading.html',r?'Resume activity →':'Start learning →','button button-small'));
  }};
  const metric=(name,done,total)=>{const d=el('div','v2-metric');d.append(el('span','',name),el('strong','',done+' / '+total),el('progress'));d.lastChild.max=total||1;d.lastChild.value=done;d.lastChild.setAttribute('aria-label',name+' completed');return d;};
  function gradeStats(g){const s=counts(g),row=el('div','v2-metrics');row.append(metric(g&&g<=6?'Lesson outlines':'Lessons',s.ld,s.lessons.length),metric('Reading',s.rd,s.reading.length),metric('Listening',s.ad,s.listening.length));return row;}
  function home(){
    const old=$('.hero',main);if(!old)return;
    const hero=el('section','v2-home-hero');const copy=el('div');copy.append(el('p','eyebrow','Waldorf English Pathway'),el('h1','','A little English, every day.'),el('p','lead','Read, listen, speak and write at your own pace. Choose your grade and build on what you learn in class.'),link('#courses','Choose a grade ↓','button'));
    const resume=el('aside','v2-resume');resume.dataset.v2Resume='0';
    hero.append(copy,resume);old.replaceWith(hero);
    const courses=$('#courses');if(!courses)return;
    const oldChildren=[...courses.children],details=el('details','v2-more');details.append(el('summary','','Course descriptions and additional resources'),...oldChildren);
    const heading=el('div','v2-heading');heading.append(el('h2','','Choose your grade'),el('p','','Grades 1–3: practise with an adult. Grades 4–9: grow towards independent learning.'));
    const grid=el('div','v2-grade-grid');
    for(let g=1;g<=9;g++){const a=link(gradeCourse(g),'','v2-grade-card'),art=el('div','v2-grade-art art-'+(g<=3?1:g<=5?2:g<=7?3:4)),body=el('div','v2-grade-copy'),c=counts(g);art.setAttribute('aria-hidden','true');body.append(el('strong','','Grade '+g),el('span','',gradeNames[g]),el('small','',c.ld+' of '+c.lessons.length+' '+(g<=6?'outlines':'lessons')+' complete'));a.append(art,body);grid.append(a);}
    const library=el('div','v2-library-links');library.append(link('reading.html','Reading library · 105 activities →'),link('listening.html','Listening library · 70 activities →'),link('progress.html','My progress & parent report →'),link('https://riaanptrs.github.io/waldorf-math-pathway/#practice','Math pathway →'));
    courses.append(heading,grid,library,el('p','source-note','Free supplementary practice · Portuguese support where needed · Optional guardian portfolio for supported activities.'),details);
    hero.after(courses);
    const jump=$('body > .wep-jump');if(jump)jump.hidden=true;
  }
  function readingPanel(g,b){
    const panel=el('section','v2-reading-panel');panel.append(el('h4','','Reading practice'));
    const items=C.reading.filter(r=>r.grade===g&&r.block===b).sort((a,b)=>a.rank-b.rank);
    for(const r of items){const a=link('reading-practice.html#'+r.id,'','v2-reading-item');const name=el('span');name.append(el('strong','',r.title),el('small','',(['','Guided','Core','Stretch'][r.rank]||'Reading')+' · '+r.publisher));a.append(name,el('span','v2-item-status',rBest(r)!==null?'Best '+rBest(r)+'/5':'Start →'));panel.append(a);}
    panel.append(link(rUrl(g,b),'Open reading block →','v2-sub-link'));return panel;
  }
  function course(g){
    const units=$$('article.unit[id^="unit-"]',main);if(!units.length)return;
    const parent=units[0].parentElement, jump=$('.wep-unit-jump');
    const panel=el('section','v2-course-overview'),head=el('div','v2-overview-top');
    head.append(el('h2','','Your learning pathway'),link('progress.html?grade='+g,'View progress →','v2-sub-link'));
    const stats=gradeStats(g);panel.append(head,stats); const resume=el('div','v2-course-resume');resume.dataset.v2Resume=String(g);panel.append(resume);
    const picker=select('Choose a teaching block',C.blocks[g].map((t,i)=>[i+1,(i+1)+'. '+t]),1,v=>gotoHash('#unit-'+v));
    const choice=el('div','v2-block-choice');choice.append(picker.wrap);
    const prev=link('#unit-1','← Previous','v2-prev'),next=link('#unit-2','Next →','v2-next');choice.append(prev,next);
    panel.append(choice);
    if(jump){jump.classList.add('v2-block-links');jump.querySelector('strong')?.remove();panel.append(jump);}
    // Preserve original introductions, support routes and progress controls in an expandable section.
    const more=el('details','v2-more v2-course-more');more.append(el('summary','','Course guidance and original progress tools'));
    for(const node of [...parent.children]){if(node===units[0])break;if(node.id==='grade-'+g+'-units'){panel.id=node.id;node.removeAttribute('id');}more.append(node);}
    parent.prepend(panel);parent.append(more);
    for(const u of units){const b=Number(u.id.split('-')[1]),inner=u.lastElementChild,list=$('ol,ul',inner),listen=$('[data-listening-block]',inner);
      if(list){const h=el('h4','v2-lessons-heading',g===6?'Released lesson and planned topics':'Lessons');list.before(h);if(listen)listen.before(h,list);}
      if(g===6&&list){const a=$('a[href^="lower-lessons"]',list);if(a)a.href='lower-lessons.html#outline-g6-l'+b;}
      if(listen)listen.before(readingPanel(g,b));else inner.append(readingPanel(g,b));
      const sequence=el('p','v2-sequence','Learn → Read → Listen → Practise → Speak → Write → Reflect');const h=$('h3',inner);h?.after(sequence);
    }
    function show(){
      let b=Number(location.hash.match(/^#unit-(\d+)$/)?.[1]||1);if(!units[b-1])b=1;
      units.forEach((u,i)=>u.hidden=i+1!==b);picker.s.value=String(b);
      for(const a of $$('a[href^="#unit-"]',jump||panel)){if(a.getAttribute('href')==='#unit-'+b)a.setAttribute('aria-current','true');else a.removeAttribute('aria-current');}
      prev.href='#unit-'+Math.max(1,b-1);next.href='#unit-'+Math.min(units.length,b+1);prev.hidden=b===1;next.hidden=b===units.length;
      nav();
    }
    const updateStats=()=>{stats.replaceChildren(...gradeStats(g).children);refreshResume();};window.addEventListener('hashchange',show);window.addEventListener('pageshow',()=>{show();updateStats();});document.addEventListener('click',()=>setTimeout(updateStats,100));document.addEventListener('wep:refresh',show);show();
  }
  function lower(){
    const sections=$$('.lower-lesson-grade',main);if(!sections.length)return;
    const parent=sections[0].parentElement, picker=select('Choose your grade',Array.from({length:6},(_,i)=>[i+1,'Grade '+(i+1)+' · '+gradeNames[i+1]]),1,v=>gotoHash('#grade-'+v));
    const panel=el('section','v2-course-overview');panel.append(picker.wrap);parent.prepend(panel);
    const top=$('body > .wep-jump');if(top)top.hidden=true;
    const j=$('.grade-jump',parent);if(j)j.hidden=true;
    const intro=$(':scope > .section-intro',parent);if(intro){const more=el('details','v2-more');more.append(el('summary','','Guidance for teachers and families'),intro);parent.append(more);}
    sections.forEach((s,i)=>{const g=i+1;
      const list=el('div','v2-outline-list');
      for(const [index,a] of $$('.lower-lesson-card',s).entries()){
        const l=C.lessons.find(l=>l.id==='outline-g'+g+'-l'+(index+1));if(!l)continue;
        a.id=l.id;const inner=a.lastElementChild,h=$('h3',inner),details=el('details','v2-outline-detail'),summary=el('summary','',h.textContent);details.append(summary);h.hidden=true;for(const child of [...inner.children])if(child!==h)details.append(child);inner.append(details);
        const mark=el('label','v2-outline-check'),input=el('input');input.type='checkbox';input.checked=isLesson(l);const status=el('span','','Mark outline practised');mark.append(input,status);inner.append(mark);
        input.addEventListener('change',()=>{if(!put(l.key,input.checked)){input.checked=!input.checked;status.textContent='Storage unavailable.';}else status.textContent=input.checked?'Outline practised':'Mark outline practised';});
        if(input.checked)status.textContent='Outline practised';
        list.append(a);
      }
      const mount=$('[data-listening-block]',s);if(g<=5&&mount)mount.before(readingPanel(g,1));
      if(g===6){const div=el('div','v2-library-links');for(let b=1;b<=4;b++)div.append(link(blockCourse(g,b),'Block '+b+' reading, listening & lessons →'));s.append(div);}
      const anchor=$('.wep-block-tools',s);if(anchor)anchor.after(list);else s.prepend(list);
    });
    function show(){const match=location.hash.match(/^#outline-g([1-6])-l([1-4])$/),g=Number(match?.[1]||location.hash.match(/^#grade-([1-6])$/)?.[1]||1);sections.forEach((s,i)=>s.hidden=i+1!==g);picker.s.value=String(g);if(match){const a=document.getElementById(location.hash.slice(1));$('details',a)?.setAttribute('open','');remember(activityRoute());requestAnimationFrame(()=>a?.scrollIntoView({block:'start'}));}nav();}
    addEventListener('hashchange',show);addEventListener('pageshow',show);show();
  }
  function library(isReading){
    const groups=isReading?$$('[data-reading-grade]',main):$$('.wep-listen-hub-grade',main);if(!groups.length)return;
    const content=isReading?main:groups[0].parentElement;
    const panel=el('section','v2-library-picker'),grade=select('Grade',Array.from({length:9},(_,i)=>[i+1,'Grade '+(i+1)]),1,v=>gotoHash('#grade-'+v));
    const block=select('Teaching block',[],1,v=>gotoHash('#'+(isReading?'read':'listen')+'-g'+grade.s.value+'-b'+v));panel.append(grade.wrap,block.wrap);groups[0].before(panel);
    if(!isReading){const j=$('#grade-picker');if(j)j.hidden=true;const top=$('body > .wep-jump');if(top)top.hidden=true;}
    function show(){
      const match=location.hash.match(/^#(?:read|listen)-g([1-9])-b(\d+)$/),saved=!isReading&&C.listening.find(l=>l.id===new URLSearchParams(location.search).get('listen')),g=Number(saved?.grade||match?.[1]||location.hash.match(/^#grade-([1-9])$/)?.[1]||1),requested=Number(saved?.block||match?.[2]),b=C.blocks[g][requested-1]?requested:1;
      grade.s.value=String(g);block.s.replaceChildren(...C.blocks[g].map((t,i)=>{const o=el('option','',(i+1)+'. '+t);o.value=i+1;return o;}));block.s.value=String(b);
      if(!isReading){groups.forEach((s,i)=>{s.hidden=i+1!==g;$$('.wep-listen-hub-unit',s).forEach((u,j)=>u.hidden=j+1!==b);});}
      panel.querySelectorAll('select').forEach(s=>s.disabled=false);
      nav();
    }
    addEventListener('hashchange',show);addEventListener('pageshow',show);show();
  }
  function lesson(){
    const stage=$('.lesson-nav',main);if(stage){const anchors=$$('a[href^="#"]',stage).filter(a=>document.getElementById(a.hash.slice(1)));if(anchors.length){
      const options=[['','Choose a step'],...anchors.map(a=>[a.hash,a.textContent.trim()])];
      const picker=select('Jump to lesson step',options,'',v=>{if(v){const target=document.getElementById(v.slice(1));target?.scrollIntoView({block:'start'});}});picker.wrap.classList.add('v2-mobile-stage');stage.before(picker.wrap);
    }}
    const r=activityRoute();if(r){remember(r);const a=link(blockCourse(r.grade,r.block),'← Grade '+r.grade+' · Block '+r.block,'v2-lesson-back');main.prepend(a);}
  }
  function progress(){
    const root=$('#v2-progress');if(!root)return;
    let g=Number(new URLSearchParams(location.search).get('grade'))||0;if(g&&!C.blocks[g])g=0;
    const filters=el('div','v2-report-tools');const p=select('Show progress',[[0,'All grades'],...Array.from({length:9},(_,i)=>[i+1,'Grade '+(i+1)])],g,v=>{g=Number(v);const u=new URL(location.href);if(g)u.searchParams.set('grade',g);else u.searchParams.delete('grade');history.replaceState(null,'',u);render();nav();});
    const print=el('button','button','Print / save PDF');print.type='button';print.onclick=()=>window.print();filters.append(p.wrap,print);root.append(filters);
    const content=el('div','v2-report-content');root.append(content);
    function render(){
      content.replaceChildren(el('h2','',g?'Grade '+g+' progress':'Progress across all nine grades'),gradeStats(g));
      const grades=g?[g]:[1,2,3,4,5,6,7,8,9];
      for(const grade of grades){
        const group=el('section','v2-report-grade');group.append(el('h3','','Grade '+grade+' · '+gradeNames[grade]));
        for(const [i,title] of C.blocks[grade].entries()){
          const b=i+1,s=counts(grade,b),d=el('details','v2-report-block'),sum=el('summary');sum.append(el('span','',title),el('small','',s.ld+'/'+s.lessons.length+' lessons · '+s.rd+'/'+s.reading.length+' read · '+s.ad+'/'+s.listening.length+' listen'));d.append(sum);
          const controls=el('div','v2-library-links');controls.append(link(blockCourse(grade,b),'Course block'),link(rUrl(grade,b),'Reading'),link(lUrl(grade,b),'Listening'));d.append(controls);
          const ul=el('ul','v2-report-list');
          for(const l of s.lessons){const li=el('li');li.append(link(l.href,l.title),el('span','',(isLesson(l)?'Complete':'Not complete')+(hasDraft(l)?' · Draft saved':'')));ul.append(li);}
          for(const r of s.reading){const li=el('li');li.append(link('reading-practice.html#'+r.id,r.title),el('span','',(rBest(r)!==null?'Reading best '+rBest(r)+'/5':'Reading not completed')+(nonempty(json('wep:reading:v1:'+r.id)?.draft)?' · Draft saved':'')));ul.append(li);}
          for(const l of s.listening){const li=el('li');li.append(link(lUrl(grade,b),l.title),el('span','',lBest(l)?'Listening best '+lBest(l)+'/3':'Listening not completed'));ul.append(li);}
          d.append(ul);group.append(d);
        }content.append(group);
      }
    }
    render();addEventListener('pageshow',render);addEventListener('storage',render);
  }
  if(page==='index.html')home();
  else if(/^grade-[6-9]\.html$/.test(page))course(Number(page[6]));
  else if(page==='lower-lessons.html')lower();
  else if(page==='reading.html')library(true);
  else if(page==='listening.html')library(false);
  else if(page==='progress.html')progress();
  else if(page==='reading-practice.html'||page.includes('lesson'))lesson();
  refreshResume();addEventListener('pageshow',refreshResume);
  addEventListener('hashchange',()=>{nav();if(page==='reading-practice.html')remember(activityRoute());});
  document.body.dataset.wepV2Ready='true';
  document.addEventListener('click',e=>{const t=e.target.closest?.('[data-listening-id]');if(t){const item=C.listening.find(l=>l.id===t.dataset.listeningId);if(item)remember({href:lUrl(item.grade,item.block),title:'Listening: '+item.title});}});
})();
