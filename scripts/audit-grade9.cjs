// Run from the repository root: node scripts/audit-grade9.cjs
"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const context = { window: {} }; vm.createContext(context);
vm.runInContext(fs.readFileSync("assets/grade9-data.js","utf8"), context);
const {units,lessons} = context.window.GRADE9_ENGLISH;
const course = fs.readFileSync("grade-9.html","utf8");
const reader = fs.readFileSync("grade-9-lesson.html","utf8");
const renderer = fs.readFileSync("assets/grade9.js","utf8");
const home = fs.readFileSync("index.html","utf8");
assert.equal(units.length,10);
assert.equal(lessons.length,60);
for(const key of ["id","title","reading","prompt","extension","model"]) {
  assert.equal(new Set(lessons.map(l=>l[key])).size,60, "Duplicate "+key);
}
for (const unit of units) {
  assert.equal(lessons.filter(l=>l.unit===unit.id).length,6);
  assert(course.includes(unit.title.replaceAll("&","&amp;")));
}
for(const [i,l] of lessons.entries()) {
  assert.equal(l.id,`g9-u${Math.floor(i/6)+1}-l${i%6+1}`);
  assert.equal(l.unit,Math.floor(i/6)+1);
  assert(l.reading.trim().split(/\s+/).length>=70,l.id+" reading too short");
  assert.equal(l.vocab.length,4);
  assert.equal(new Set(l.vocab.map(v=>v[0])).size,4,l.id+" duplicate English vocabulary");
  assert.equal(new Set(l.vocab.map(v=>v[1])).size,4,l.id+" duplicate Portuguese vocabulary");
  for (const [word,translation] of l.vocab) {
    assert(word.trim()&&translation.trim());
    assert(l.reading.toLowerCase().includes(word.toLowerCase()),l.id+" vocabulary not in text: "+word);
  }
  for(const k of ["comprehension","language"]) {
    const q=l[k];
    assert(q.question.trim()&&q.answer.trim());
    assert.equal(new Set(q.choices).size,3,l.id+" duplicate options");
    assert.equal(q.choices.filter(c=>c===q.answer).length,1,l.id+" ambiguous key");
  }
  assert.equal((l.language.question.match(/___/g)||[]).length,1);
  for(const k of ["prompt","model","extension"])assert(l[k].trim().length>20,l.id+" "+k+" missing");
  assert(course.includes(`data-g9-id="${l.id}" href="grade-9-lesson.html?lesson=${l.id}"`),l.id+" broken course href");
  for(const [label,url] of l.sources||[]) assert(label&&/^https:\/\//.test(url));
}
assert.equal([...course.matchAll(/data-g9-id=/g)].length,60);
assert(course.includes('max="60"'));
assert(reader.includes("assets/grade9-data.js")&&reader.includes("assets/grade9.js"));
assert(renderer.includes('wep:g9:v1:')&&!renderer.includes('wep:g8:'));
assert(home.includes('href="grade-9.html"'));
assert(renderer.includes("lesson.extension"));
assert(renderer.includes('$("#g9-extension").open=route.value==="stretch"'));
console.log("PASS: 60 unique and linked lessons; 10 units × 6; 240 in-context bilingual terms; 120 single-answer objective checks; 60 writing tasks, models and critical-thinking extensions; independent Grade 9 storage.");
