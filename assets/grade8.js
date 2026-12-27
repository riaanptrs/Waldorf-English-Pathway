(() => {
  "use strict";
  const prefix = "wep:g8:v1:";
  const $ = (q, parent = document) => parent.querySelector(q);
  const $$ = (q, parent = document) => Array.from(parent.querySelectorAll(q));
  const escape = value => String(value).replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;");
  const lessonUrl = id => "grade-8-lesson.html?lesson=" + encodeURIComponent(id);
  let storageAvailable = true;
  function get(key, fallback) {
    try { return JSON.parse(localStorage.getItem(prefix + key) || "null") ?? fallback; }
    catch { storageAvailable = false; return fallback; }
  }
  function put(key, value) {
    try { localStorage.setItem(prefix + key, JSON.stringify(value)); return true; }
    catch { storageAvailable = false; return false; }
  }
  function done(id) { return get("complete:" + id, false) === true; }
  const courseLinks = $$("[data-g8-id]");
  if (courseLinks.length) {
    let complete = 0;
    for (const a of courseLinks) {
      if (done(a.dataset.g8Id)) {
        complete++;
        $("span", a).textContent = "Completed ✓";
      }
    }
    $("#g8-progress-count").textContent = complete + " of " + courseLinks.length + " lessons completed";
    $("#g8-progress").max = courseLinks.length;
    $("#g8-progress").value = complete;
    const next = courseLinks.find(a => !done(a.dataset.g8Id));
    $("#g8-continue").href = (next || courseLinks[0]).href;
    if (!next) $("#g8-continue").textContent = "Review your lessons →";
    if (!storageAvailable) $("#g8-progress-count").textContent += " · local storage is unavailable";
  }
  const root = $("#g8-lesson-root");
  if (!root) return;
  const data = window.GRADE8_ENGLISH;
  const id = new URLSearchParams(location.search).get("lesson");
  const lesson = data?.lessons.find(item => item.id === id);
  if (!lesson) {
    root.innerHTML = '<h1>Choose a lesson</h1><p>This lesson could not be found.</p><a class="button" href="grade-8.html#grade-8-units">Open all Grade 8 lessons</a>';
    return;
  }
  const e = escape;
  const idx = data.lessons.indexOf(lesson);
  const unit = data.units.find(u => u.id === lesson.unit);
  const prev = data.lessons[idx-1], next = data.lessons[idx+1];
  const progress = get("activity:" + id, {});
  const initialRoute = ["guided","core","stretch"].includes(progress.route) ? progress.route : "core";
  const qMarkup = (q, name, title) => '<fieldset class="g8-choice"><legend>'+e(title)+'</legend><p>'+e(q.question)+'</p>'+q.choices.map((word,i)=>'<label><input type="radio" name="'+name+'" value="'+i+'"><span>'+e(word)+'</span></label>').join("")+'<button class="button button-small" type="button" data-check="'+name+'">Check my answer</button><p class="g8-status" role="status" id="'+name+'-feedback"></p></fieldset>';
  const translations = lesson.vocab.map(v=>v[1]);
  const ordered = translations.slice(1).concat(translations.slice(0,1));
  const glossaryMarkup = lesson.vocab.map(([word,pt])=>'<li><strong>'+e(word)+'</strong> — <span lang="pt-BR">'+e(pt)+'</span> <button type="button" class="pt-help-button" data-say="'+e(word)+'" aria-label="Hear '+e(word)+'">Listen</button></li>').join("");
  const vocabMarkup = lesson.vocab.map(([word],i)=>'<label>'+e(word)+'<select data-vocab="'+i+'"><option value="">Choose the meaning</option>'+ordered.map(t=>'<option value="'+e(t)+'">'+e(t)+'</option>').join("")+'</select></label>').join("");
  const frames = [
    "At first, I thought… / Later, I realised… / This matters because…",
    "The image of… suggests… / I chose this word because…",
    "Initially… / Later… / This person's contribution matters because…",
    "In my view… / One reason is… / However… / Therefore…",
    "The character… / One detail is… / This suggests that…",
    "Although… / When… / This happened because…",
    "I think… / What if… / The character seems to…",
    "At first… / Suddenly… / As a result… / Finally…",
    "My question is… / For example… / This evidence suggests…"
  ];
  const literatureSource = lesson.sources ? '<p class="g8-source">'+lesson.sources.map(([label,href])=>'<a class="text-link" href="'+e(href)+'" target="_blank" rel="noopener noreferrer">'+e(label)+'</a>').join(" · ")+'</p>' : "";
  const readingText = lesson.reading.replaceAll(" / ","\n");
  document.title = lesson.title + " | Grade 8 English Pathway";
  root.className = "g8-lesson-root";
  root.innerHTML = '<div class="lesson-top"><div><p class="eyebrow">Unit '+unit.id+' · Lesson '+(idx%6+1)+' of 6</p><h1>'+e(lesson.title)+'</h1><p class="lead">'+e(unit.outcome)+'</p></div><aside><strong>20–55 minutes</strong><span>Guided B1 · Core B1+ · Stretch B2</span><span>'+e(unit.title)+'</span></aside></div>'+
    '<div class="lesson-layout"><aside class="lesson-nav"><p>IN THIS LESSON</p><a href="#opening">1. Recall</a><a href="#reading">2. Read & listen</a><a href="#vocabulary">3. Vocabulary</a><a href="#practice">4. Practise</a><a href="#speaking">5. Speak</a><a href="#writing">6. Write</a><a href="#reflect">7. Check & reflect</a></aside><article class="lesson-content">'+
    '<section id="opening"><p class="eyebrow">1. Recall</p><h2>Get ready</h2><p>Read the title. Say what you already know about this topic in two English sentences. What do you want to find out?</p><div class="g8-tools"><label for="g8-route">Practice route</label><select id="g8-route"><option value="guided">Guided · 20–30 min</option><option value="core">Core · 30–40 min</option><option value="stretch">Stretch · 40–55 min</option></select></div><p id="g8-route-note" class="g8-route"></p></section>'+
    '<section id="reading"><p class="eyebrow">2. Read & listen</p><h2>'+e(lesson.title)+'</h2><p class="g8-reading" id="g8-reading-text">'+e(readingText)+'</p>'+literatureSource+'<div class="g8-tools"><button type="button" id="g8-listen">▶ Listen in English</button><button type="button" id="g8-stop">Stop</button><label for="g8-speed">Speed</label><select id="g8-speed"><option value="0.8">Slow</option><option value="1" selected>Natural</option></select></div><p class="g8-status" id="g8-audio-status" role="status">Audio uses your browser’s English text-to-speech voice when available.</p><p>Read a second time. Find one detail that supports the main idea.</p></section>'+
    '<section id="vocabulary"><p class="eyebrow">3. Learn the words</p><h2>Vocabulary in context</h2><p>Try to explain each word from the reading before opening the translation.</p><details class="g8-vocab"><summary>Portuguese glossary & pronunciation</summary><ul>'+glossaryMarkup+'</ul></details><div class="g8-match">'+vocabMarkup+'</div><button type="button" class="button button-small" id="g8-vocab-check">Check meanings</button><p class="g8-status" role="status" id="g8-vocab-feedback"></p></section>'+
    '<section id="practice"><p class="eyebrow">4. Practise</p><h2>Understand the reading</h2>'+qMarkup(lesson.comprehension,"comprehension","Reading comprehension")+'<h2>Language focus</h2><div class="translation">'+e(lesson.language.note)+'</div>'+qMarkup(lesson.language,"language","Choose the correct English form")+'</section>'+
    '<section id="speaking"><p class="eyebrow">5. Say it aloud</p><h2>Speak in your own words</h2><p>Without reading the answer choices, answer: <strong>'+e(lesson.comprehension.question)+'</strong></p><p>Explain your answer with a detail from the passage. Then use one new vocabulary word in a sentence of your own. Listen to yourself and repeat once more clearly.</p><p class="source-note">No microphone or recording is required.</p></section>'+
    '<section id="writing"><p class="eyebrow">6. Create & revise</p><h2>Your writing task</h2><p>'+e(lesson.prompt)+'</p><div class="g8-route" id="g8-writing-route"></div><details id="g8-frames"><summary>Sentence starters / ajuda para começar</summary><p>'+e(frames[lesson.unit-1])+'</p><p lang="pt-BR">Planeje a resposta em tópicos. Escreva primeiro em inglês e revise depois, usando o glossário quando necessário.</p></details><label class="writing-label" for="g8-draft">Your draft</label><textarea class="g8-draft" id="g8-draft" rows="10" placeholder="Write your response here…"></textarea><div class="draft-tools"><span id="g8-count">0 words</span><button class="button button-small" id="g8-save" type="button">Save on this device</button></div><p id="g8-draft-status" class="g8-status" role="status"></p><details class="model-reveal"><summary>Compare with a short model response</summary><div class="model-box"><p>'+e(lesson.model)+'</p><p>Extend or adapt this model; your own ideas and words matter. For open writing, more than one response can be valid.</p></div></details></section>'+
    '<section id="reflect"><p class="eyebrow">7. Check & reflect</p><h2>Before you finish</h2><label class="check-row"><input type="checkbox" id="g8-read-check"> I read or listened and explained my answer aloud.</label><label class="check-row"><input type="checkbox" id="g8-paper"> I completed the written task here or in my notebook.</label><label class="check-row"><input type="checkbox" id="g8-revise"> I compared my work with the model and revised one detail.</label><details class="model-reveal"><summary>Answer key & explanations</summary><div class="model-box"><p><strong>Vocabulary:</strong> '+lesson.vocab.map(v=>e(v.join(" = "))).join(" · ")+'</p><p><strong>Comprehension:</strong> '+e(lesson.comprehension.answer)+'</p><p><strong>Language:</strong> '+e(lesson.language.question.replace("___",lesson.language.answer))+'</p><p>'+e(lesson.language.note)+'</p></div></details><div class="g8-tools"><button class="button" id="g8-complete" type="button">Mark lesson complete</button><button type="button" id="g8-uncomplete" hidden>Mark as not complete</button></div><p class="g8-status" role="status" id="g8-completion-status"></p><p class="source-note">Objective activities can be checked automatically. Speaking and writing are self-assessed; they are not graded by AI or sent to a server.</p></section>'+
    '<nav class="g8-lesson-nav" aria-label="Lesson navigation">'+(prev?'<a class="text-link" href="'+lessonUrl(prev.id)+'">← '+e(prev.title)+'</a>':'<a class="text-link" href="grade-8.html">← Course map</a>')+(next?'<a class="button button-small" href="'+lessonUrl(next.id)+'">'+e(next.title)+' →</a>':'<a class="button button-small" href="grade-8.html">Return to Grade 8 →</a>')+'</nav></article></div>';
  const route = $("#g8-route");
  const draft = $("#g8-draft");
  const state = {route:initialRoute, draft:typeof progress.draft === "string" ? progress.draft : "", vocab:Array.isArray(progress.vocab)?progress.vocab:[], choices:progress.choices||{}, checks:progress.checks||{}, reflection:progress.reflection||{}};
  const save = () => put("activity:"+id,state);
  function status(selector,message,error=false) {const el=$(selector);el.textContent=message;el.classList.toggle("error",error);}
  function applyRoute() {
    state.route=route.value;
    const descriptions={guided:"Open the glossary and sentence starters. Aim for 60–100 words for prose, or follow the requested line count for poems and dialogue.",core:"Aim for 100–160 words for prose. Use the language focus and one or more new words. For poems and dialogue, follow the task's requested length.",stretch:"Aim for 160–250 words for prose or an extended creative piece. Add detail, a second perspective or textual evidence, and explain one revision choice."};
    $("#g8-route-note").textContent=descriptions[route.value];
    $("#g8-writing-route").textContent=descriptions[route.value];
    $("#g8-frames").open=route.value==="guided";
  }
  route.value=initialRoute;applyRoute();route.addEventListener("change",()=>{applyRoute();save();});
  let utterance;
  const speech = "speechSynthesis" in window && "SpeechSynthesisUtterance" in window;
  function speak(text) {
    if (!speech) return;
    window.speechSynthesis.cancel();
    utterance = new SpeechSynthesisUtterance(text);
    utterance.lang="en-GB";utterance.rate=Number($("#g8-speed").value);
    const voices=window.speechSynthesis.getVoices();
    const voice=voices.find(v=>v.lang==="en-GB")||voices.find(v=>v.lang.startsWith("en"));
    if(voice) utterance.voice=voice;
    utterance.onstart=()=>status("#g8-audio-status","Playing English audio…");
    utterance.onend=()=>status("#g8-audio-status","Finished. Listen again or read aloud.");
    utterance.onerror=event=>{if(event.error!=="interrupted"&&event.error!=="canceled")status("#g8-audio-status","Audio is unavailable on this device. The full reading is above.",true);};
    window.speechSynthesis.speak(utterance);
  }
  if(speech){
    $("#g8-listen").addEventListener("click",()=>speak(readingText));
    $("#g8-stop").addEventListener("click",()=>{window.speechSynthesis.cancel();status("#g8-audio-status","Audio stopped.");});
    $$("[data-say]").forEach(b=>b.addEventListener("click",()=>speak(b.dataset.say)));
    window.addEventListener("pagehide",()=>window.speechSynthesis.cancel());
  } else {
    [$("#g8-listen"),$("#g8-stop"),...$$("[data-say]")].forEach(b=>b.disabled=true);
    status("#g8-audio-status","Your browser does not provide speech synthesis. Read the full text aloud instead.");
  }
  const vocabSelects=$$("[data-vocab]");
  vocabSelects.forEach((select,i)=>{
    select.value=state.vocab[i]||"";
    select.addEventListener("change",()=>{state.vocab=vocabSelects.map(el=>el.value);state.checks.vocab=false;status("#g8-vocab-feedback","");save();});
  });
  function checkVocab() {
    const correct=vocabSelects.filter((select,i)=>select.value===lesson.vocab[i][1]).length;
    state.checks.vocab=correct===lesson.vocab.length;
    status("#g8-vocab-feedback",correct+" of "+lesson.vocab.length+" correct. "+(state.checks.vocab?"Well done!":"Reopen the glossary and check each meaning."),!state.checks.vocab);
    save();
  }
  $("#g8-vocab-check").addEventListener("click",checkVocab);
  for(const name of ["comprehension","language"]){
    const q=lesson[name]; const inputs=$$('input[name="'+name+'"]');
    const chosen=state.choices[name];
    if(Number.isInteger(chosen)&&inputs[chosen])inputs[chosen].checked=true;
    inputs.forEach(input=>input.addEventListener("change",()=>{state.choices[name]=Number(input.value);state.checks[name]=false;status("#"+name+"-feedback","");save();}));
    $('[data-check="'+name+'"]').addEventListener("click",()=>{
      const selected=inputs.find(input=>input.checked);
      if(!selected){status("#"+name+"-feedback","Choose an answer first.",true);return;}
      const correct=q.choices[Number(selected.value)]===q.answer;
      state.checks[name]=correct;state.choices[name]=Number(selected.value);save();
      status("#"+name+"-feedback",correct?"Correct. "+(name==="language"?q.note:q.answer):name==="language"?"Not quite. Read the language focus, then try again.":"Not quite. Reread the passage and look for supporting details.",!correct);
    });
  }
  draft.value=state.draft;
  function updateCount(){const count=draft.value.trim()?draft.value.trim().split(/\s+/).length:0;$("#g8-count").textContent=count+" "+(count===1?"word":"words");}
  updateCount();
  draft.addEventListener("input",()=>{state.draft=draft.value;updateCount();status("#g8-draft-status",save()?"Draft saved on this device.":"Unable to save locally. Copy your draft before leaving.",!storageAvailable);});
  $("#g8-save").addEventListener("click",()=>{state.draft=draft.value;status("#g8-draft-status",save()?"Saved on this device.":"Unable to save locally. Copy your draft before leaving.",!storageAvailable);});
  for(const key of ["read-check","paper","revise"]){
    const el=$("#g8-"+key);el.checked=state.reflection[key]===true;
    el.addEventListener("change",()=>{state.reflection[key]=el.checked;save();});
  }
  const mark=$("#g8-complete"),unmark=$("#g8-uncomplete");
  function completionUI(){const isDone=done(id);mark.disabled=isDone;mark.textContent=isDone?"Lesson completed ✓":"Mark lesson complete";unmark.hidden=!isDone;if(isDone)status("#g8-completion-status","Completion saved on this device.");}
  completionUI();
  mark.addEventListener("click",()=>{
    if(!["vocab","comprehension","language"].every(k=>state.checks[k])){status("#g8-completion-status","Complete all three objective checks first.",true);return;}
    if(!["read-check","paper","revise"].every(key=>$("#g8-"+key).checked)){status("#g8-completion-status","Check each reflection item when you have finished it.",true);return;}
    if(!put("complete:"+id,true)){status("#g8-completion-status","Completion could not be saved. Local storage is unavailable.",true);return;}
    save();completionUI();
  });
  unmark.addEventListener("click",()=>{if(put("complete:"+id,false)){completionUI();status("#g8-completion-status","Lesson marked as not complete. Your draft is retained.");}else status("#g8-completion-status","Unable to update progress.",true);});
})();
