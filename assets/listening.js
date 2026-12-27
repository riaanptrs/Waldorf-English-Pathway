/* Grade 1–9 listening: the external player stays on its publisher's site. */
(function () {
  'use strict';
  const data = window.WEP_LISTENING;
  if (!data) return;
  const keyPrefix = 'wep:listening:v1:';
  const itemMap = new Map(data.items.map(item => [item.id,item]));
  const make = (tag, className, text) => {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text != null) element.textContent = text;
    return element;
  };
  const ext = (url,text) => {
    const a=make('a','text-link wep-listen-external',text);
    a.href=url; a.target='_blank'; a.rel='noopener noreferrer';
    return a;
  };
  const button = (text, cls='button button-small') => {
    const b=make('button',cls,text); b.type='button'; return b;
  };
  function getScore(id) {
    try { return Math.max(0,Math.min(3,Number(localStorage.getItem(keyPrefix+id))||0)); }
    catch { return 0; }
  }
  function saveScore(id, score) {
    try { localStorage.setItem(keyPrefix+id,String(Math.max(score,getScore(id)))); return true; }
    catch { return false; }
  }
  function countFor(grade,block) {
    return data.items.filter(i=>i.grade===grade&&(!block||i.block===block)&&getScore(i.id)===3).length;
  }
  function refresh() {
    document.querySelectorAll('[data-listening-score]').forEach(el=>{
      const score=getScore(el.dataset.listeningScore);
      el.textContent=score===3?'Completed ✓':score?('Best: '+score+'/3'):'Not started';
    });
    document.querySelectorAll('[data-listening-progress]').forEach(el=>{
      const [g,b]=el.dataset.listeningProgress.split(':').map(Number);
      const total=data.items.filter(i=>i.grade===g&&(!b||i.block===b)).length;
      el.textContent=countFor(g,b)+' of '+total+' complete';
    });
  }
  const dialog=make('dialog','wep-listen-dialog');
  dialog.id='wep-listening-dialog';
  dialog.setAttribute('aria-labelledby','wep-listening-title');
  const shell=make('div','wep-listen-dialog-inner');
  const close=button('Close ×','wep-listen-close');
  close.setAttribute('aria-label','Close listening practice');
  const heading=make('h2','wep-listen-title'); heading.id='wep-listening-title';
  const content=make('div','wep-listen-content');
  shell.append(close,heading,content); dialog.append(shell); document.body.append(dialog);
  let opener=null;
  function closeDialog() { if (dialog.open) dialog.close(); }
  close.addEventListener('click',closeDialog);
  dialog.addEventListener('close',()=>{ if(opener&&opener.isConnected)opener.focus(); opener=null; });
  dialog.addEventListener('click',e=>{ if(e.target===dialog)closeDialog(); });
  function buildQuestion(q,index) {
    const fs=make('fieldset','wep-listen-question');
    const legend=make('legend','',q.question); fs.append(legend);
    q.choices.forEach((option,i)=>{
      const label=make('label','wep-listen-option'), radio=make('input');
      radio.type='radio'; radio.name='wep-listen-q'+index; radio.value=String(i);
      radio.setAttribute('aria-label',option); label.append(radio,make('span','',option)); fs.append(label);
    });
    const feedback=make('p','wep-listen-feedback'); feedback.setAttribute('aria-live','polite');
    fs.append(feedback);
    return {fs,q,feedback, selected:()=>fs.querySelector('input:checked')};
  }
  function openItem(item,trigger) {
    if (!item||dialog.open) return;
    opener=trigger;
    heading.textContent=item.title;
    content.replaceChildren();
    const meta=make('p','wep-listen-meta','Grade '+item.grade+' · '+data.blocks[item.grade][item.block-1]+' · '+item.format+' · '+item.publisher);
    const note=make('p','wep-listen-note',item.grade<=3?'Adult/parent: read the questions aloud, keep listening short, and let the child point, act or answer orally.':'Listen at your own pace. Use the vocabulary as a warm-up; avoid subtitles and the transcript until after checking both parts.');
    const vocab=make('p','wep-listen-vocab','Before you listen: '+item.vocab.join(' · '));
    const sourceBox=make('div','wep-listen-source');
    const source=ext(item.url,'Open original listening ↗'); source.className='button wep-listen-external';
    source.dataset.sourceLink=item.id;
    sourceBox.append(source,make('p','',item.sourceNote),make('p','wep-listen-muted','Opens the publisher in a new tab. Return here to answer. External sites may show adverts, cookies or their own subtitles.'));
    const form=make('form','wep-listen-form'); form.addEventListener('submit',e=>e.preventDefault());
    const first=make('section','wep-listen-stage');
    const firstTitle=make('h3','','1. First listening — gist');
    const firstInstruction=make('p','','Listen for the main idea. Choose one answer without reading the tapescript.');
    const questions=item.questions.map(buildQuestion);
    const gistCheck=button('Check gist');
    const gistStatus=make('p','wep-listen-feedback'); gistStatus.setAttribute('role','status');
    first.append(firstTitle,firstInstruction,questions[0].fs,gistCheck,gistStatus);
    const second=make('section','wep-listen-stage');
    second.hidden=true;
    const detailTitle=make('h3','','2. Second listening — details');
    const detailCheck=button('Check details');
    const detailStatus=make('p','wep-listen-feedback'); detailStatus.setAttribute('role','status');
    second.append(detailTitle,make('p','','Listen again for the specific information in these questions.'),questions[1].fs,questions[2].fs,detailCheck,detailStatus);
    const last=make('section','wep-listen-stage'); last.hidden=true;
    const result=make('p','wep-listen-result'); result.setAttribute('role','status');
    const tape=ext(item.transcriptUrl,'Open official tapescript / lyrics / poem text ↗');
    tape.dataset.transcriptLink=item.id;
    const answerKey=make('details','wep-listen-answers');
    const answers=make('ol'); item.questions.forEach(q=>answers.append(make('li','',q.choices[q.answer])));
    answerKey.append(make('summary','','Reveal answer key'),answers);
    last.append(make('h3','','3. Review & respond'),result,tape,make('p','wep-listen-muted',item.sourceNote),answerKey,make('p','wep-listen-post',item.post));
    form.append(first,second,last);
    const attempted=[false,false,false];
    function check(indexes,status) {
      if(indexes.some(i=>!questions[i].selected())) {status.textContent='Choose an answer for each question first.';return false;}
      indexes.forEach(i=>{
        const obj=questions[i], correct=Number(obj.selected().value)===obj.q.answer;
        attempted[i]=true;
        obj.feedback.textContent=correct?'Correct.':'Not quite. Listen again, then try another answer.';
        obj.feedback.classList.toggle('wep-listen-correct',correct);
        obj.feedback.classList.toggle('wep-listen-incorrect',!correct);
      });
      status.textContent='';
      return true;
    }
    function finishIfReady() {
      if(!attempted.every(Boolean))return;
      const score=questions.filter(({selected,q})=>selected()&&Number(selected().value)===q.answer).length;
      const saved=saveScore(item.id,score);
      result.textContent=score+'/3 correct. '+(score===3?'Well done! Listening activity complete.':'Review the source and try again.')+(saved?' Best score saved on this device.':' Progress could not be saved on this device.');
      last.hidden=false; refresh();
    }
    gistCheck.addEventListener('click',()=>{
      if(check([0],gistStatus)){second.hidden=false;finishIfReady();}
    });
    detailCheck.addEventListener('click',()=>{
      if(check([1,2],detailStatus))finishIfReady();
    });
    questions.forEach((q,i)=>q.fs.addEventListener('change',()=>{
      attempted[i]=false;
      q.feedback.textContent='';
      // Any changed answer must be rechecked before a new score can be saved.
      last.hidden=true;
      if(i===0){gistStatus.textContent='Check gist again to update your score.';}
      else {detailStatus.textContent='Check details again to update your score.';}
    }));
    content.append(meta,note,vocab,sourceBox,form);
    dialog.showModal();
    dialog.scrollTop=0;
    close.focus();
  }
  function renderMount(mount,grade,block) {
    const items=data.items.filter(i=>i.grade===grade&&i.block===block);
    if(!items.length)return;
    const section=make('section','wep-listen-block');
    const head=make('div','wep-listen-block-head');
    const title=make('h4','','Listening practice');
    const score=make('span','wep-listen-block-progress');
    score.dataset.listeningProgress=grade+':'+block;
    head.append(title,score); section.append(head);
    items.forEach(item=>{
      const row=make('div','wep-listen-row');
      const name=make('div','wep-listen-info');
      name.append(make('strong','',item.title),make('span','wep-listen-meta',item.format+' · '+item.publisher));
      const actions=make('div','wep-listen-row-actions');
      const status=make('span','wep-listen-score');status.dataset.listeningScore=item.id;
      const launch=button('Start listening →','wep-listen-launch');
      launch.dataset.listeningId=item.id;
      launch.setAttribute('aria-label','Start listening: '+item.title);
      launch.addEventListener('click',()=>openItem(item,launch));
      actions.append(status,launch);row.append(name,actions);section.append(row);
    });
    mount.replaceChildren(section);
  }
  document.querySelectorAll('[data-listening-block]').forEach(mount=>{
    const m=mount.dataset.listeningBlock.match(/^g(\d+)-b(\d+)$/);
    if(m)renderMount(mount,Number(m[1]),Number(m[2]));
  });
  document.querySelectorAll('[data-listening-lesson-grade]').forEach(mount=>{
    const g=Number(mount.dataset.listeningLessonGrade);
    const id=new URLSearchParams(location.search).get('lesson');
    const match=id&&id.match(/^g([89])-u(\d+)-l[1-6]$/);
    if(!id)renderMount(mount,g,1);
    else if(match&&Number(match[1])===g)renderMount(mount,g,Number(match[2]));
  });
  refresh();
})();
