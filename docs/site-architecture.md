# Site and Curriculum Architecture

## Purpose

Waldorf English Pathway is a grade-targeted English-as-a-foreign-language learning site. It begins with Grade 7 and grows only when a new grade has a coherent course map and enough lessons to be genuinely useful.

## Navigation

```
Home
├── How it works
├── Courses
│   ├── Lower Grades — overview
│   ├── Lower Grade Lessons — Grades 1-6
│   ├── Grade 6 — bridge
│   ├── Grade 7 — active
│   ├── Grade 8 — active
│   └── Grade 9 — active
├── Writing Studio
├── My progress
└── About
```

Future grades may be shown in planning documentation and course-plan pages. Public navigation should distinguish complete practice courses from overview or planning pages.

## Reusable content schema

Every lesson should be saved in a consistent format so the website can render any grade without one-off page designs.

```yaml
id: g7-u1-l01
grade: 7
unit: 1
title: Observe & Describe
duration_minutes: 35
level: A2-B1
themes:
  - observation
  - descriptive-writing
learning_objectives:
  - Use precise nouns, colours, sizes, and texture words.
support_levels:
  guided: true
  core: true
  stretch: true
portfolio_item: natural-object-description
```

Lesson sections:

1. Opening
2. Listen / Read
3. Notice
4. Learn
5. Practise
6. Create
7. Check & Reflect

## Grade 7 content outline

| Unit | Working title | Main outcome |
|---|---|---|
| 0 | Start Here | learner profile and placement support |
| 1 | Observe & Describe | precise natural-object description |
| 2 | Wishes & Choices | supported personal-response paragraph |
| 3 | Poetry & Word Pictures | small illustrated poetry collection |
| 4 | Stories with Shape | structured nine-sentence story |
| 5 | Read, Think & Respond | evidence-based literary response |
| 6 | Evidence, Discovery & Clear Writing | factual, historical, and science-context writing |

Unit 1 is the first build target. Grade 7 content remains modular: each unit can be released as it is completed without changing the structure for future grades.

## Grade 8 English course

Grade 8 follows the same lesson pattern as Grade 7 with age-appropriate English language and literature themes: Identity & Individuality; Poetry & the Power of Language; Biography & Extraordinary Lives; Revolution & Social Change; Short Stories & Literature; Grammar & the Art of Expression; Drama & Shakespeare; Creative Writing Studio; Research & Independent Thought. The 54 lessons use a shared data-driven renderer, original short texts, source-labelled classic retellings, bilingual vocabulary, listening, objective practice, speaking and independent writing. Progress and drafts are local to the device (cloud sync is not enabled for these lessons).

The detailed map lives at `content/grade-8/course-map.md`. The former mathematics-based plan has been preserved in the separate mathematics repository.

## Grade 9 English course

Grade 9 has 60 interactive lessons in ten units, with more complex reading, literary criticism, comparative and argumentative writing, media literacy, and academic research. The renderer follows the released Grade 8 lesson structure without changing the Grade 8 storage keys or interactive functionality. Each lesson offers a unique B2+/C1 critical-thinking challenge, four bilingual vocabulary terms, comprehension and grammar checks, speaking, writing and a short model; local progress is clearly identified. The detailed plan and source links are in `content/grade-9/course-map.md`.

## Lower grades overview

The lower-grades page maps Grades 1-6. The lower-grade lessons page gives actual Grades 1-6 lesson outlines:

| Grade band | Emphasis | Site direction |
|---|---|---|
| 1–3 | Oral language, imitation, songs, verses, stories, gesture, games | Teacher-led or parent-supported prompts, audio, picture cards, and printable material |
| 4 | Literacy bridge from known oral material to reading and copywork | First independent lower-grade web practice |
| 5–6 | Connected sentences, grammar in context, retellings, letters, summaries, and reports | Self-paced units using the Grade 7 lesson pattern with lighter language load |

Current lower-grade lesson release:

| Grade | Lesson type | Current release |
|---|---|---|
| 1 | Oral circle, colour, body, weather | 4 teacher-led lesson outlines |
| 2 | Fables, routine, picnic phrases, animal clues | 4 teacher-led lesson outlines |
| 3 | House, farming, directions, professions | 4 teacher-led lesson outlines |
| 4 | Nature reading, animal description, geography, grammar | 4 bridge lesson outlines |
| 5 | Myth retelling, postcard, comparison, biography | 4 independent writing lesson outlines |
| 6 | Paragraphs, biography, science observation, reports | 4 independent bridge lesson outlines plus a course page |

## Shared platform components

- Course map and lesson reader
- Bilingual glossary
- Optional audio and transcript
- Interactive language practice
- Writing Studio with draft and revise flow
- Portfolio
- Progress tracking
- Optional audio recorder

The first release should prioritise the course map, lesson reader, bilingual support, writing studio, portfolio, and basic saved progress. Teacher dashboards and advanced analytics are later work.

## Expansion rule

When adding a grade:

1. Create `content/grade-N/`.
2. Write its `course-map.md`.
3. Reuse the same unit and lesson schema.
4. Add the grade to public navigation only after the introduction and first unit are ready.
5. Reuse components; do not fork the website design per grade.

## Rights and safety

- Use public-domain poetry in full only where jurisdiction and source are verified.
- Prefer short excerpts, paraphrases, original exercises, and attributed source links for copyrighted material.
- Do not collect more student information than is needed for accounts and progress.

## Listening practice across Grades 1–9

Shared `assets/listening-data.js`, `assets/listening.js` and `assets/listening.css` support 70 source-linked activities in 35 blocks. `listening.html` is the complete library. Mounts use `data-listening-block="gN-bN"`; Grade 8/9 lesson pages also mount their current block. External media and official tapescripts remain with publishers. Progress key prefix: `wep:listening:v1:`. No server sync, no copied protected lyrics or transcripts.
