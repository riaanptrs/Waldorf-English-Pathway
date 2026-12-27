# Waldorf English Pathway

A self-paced, Waldorf-inspired English programme for Brazilian learners.

## Current focus

**Grade 7** is the pilot course. It adapts Waldorf language arts for English as a foreign language (EFL), for learners around ages 12-13. **Lower Grades** now include an overview for Grades 1-6 plus actual lesson outlines for Grades 1-6, growing from oral foundations into written practice. **Grade 6** also has its own bridge course page for paragraph, grammar, biography, observation, and report-writing work. **Grade 8** now offers 54 interactive English language and literature lessons, from identity and poetry to biography, drama, creative writing and research. Mathematics belongs in the separate Waldorf Math Pathway.

The course is designed for independent study, with bilingual support, practical writing guidance, and progress tracking. The site will use GitHub Pages for the public learning experience and Supabase's free tier for learner accounts and saved progress.

## Course model

```
Programme
└── Grade
    └── Course map
        └── Unit
            └── Lesson
                ├── Opening
                ├── Listen / Read
                ├── Notice
                ├── Learn
                ├── Practise
                ├── Create
                └── Check & Reflect
```

The same model will be reused for every future grade. Support levels change the amount of help, not the central topic:

- **Guided (A2):** sentence frames, bilingual glossary, smaller output.
- **Core (B1):** normal Grade-level task.
- **Stretch (B1+/B2):** greater independence and deeper analysis.

## Grade 7 pilot

The 40-practice pilot moves from concrete observation to formal literary and factual writing:

1. Observation & descriptive writing
2. Sentence combining & paragraph flow
3. Wishes, choices & personal response
4. Poetry, imagery & figurative language
5. Storytelling & narrative structure
6. Literature response & progressive essays
7. Evidence, discovery & clear writing through Grade 7 Renaissance, science, astronomy, and geometry themes

The final portfolio brings together descriptive, poetic, narrative, analytical, and factual work. The Grade 7 source curriculum is the main organising context; BNCC-compatible skills such as summaries, biographies, chronology, source awareness, and connected writing are woven in only where they strengthen the English learning.

## Grade 8: Finding Your Voice

The nine-unit course moves from identity, poetry and biography to social change, short stories, grammar, Shakespeare, creative writing and independent research. All 54 lessons share a bilingual glossary, reading, optional browser speech, interactive checks, speaking and writing, model responses and local progress.

See [Grade 8 course map](content/grade-8/course-map.md). For mathematics, use [Waldorf Math Pathway](https://riaanptrs.github.io/waldorf-math-pathway/#practice).

## Grade 9: Finding Your Own Judgment

The [Grade 9 English course](grade-9.html) offers 60 lessons across ten units: identity, polarities, Romantic poetry, novels and short stories, drama, advanced grammar, journalism and media literacy, argumentation, creative writing, and academic research. It progresses from B1+ towards B2, with optional B2+/C1 extension challenges. Each lesson includes Portuguese vocabulary support, reading/listening, interactive checks, speaking, writing, a model and reflection. Progress and drafts remain local to the browser. See [the full course map](content/grade-9/course-map.md).

## Authentic listening library (Grades 1–9)

[Listening Library](listening.html) offers 70 activities, two per existing teaching block. The same accessible overlay appears on each grade course map (and within Grade 8/9 lessons). Gist and detail checks use original questions, with official transcript/lyrics/text links revealed after both checks. Sources open in new tabs and are not copied or embedded. Best scores are local, separate from lesson progress. Grades 1–3 are adult-led; longer or higher-level recordings are marked. See [source audit](docs/listening-sources.md).

## Repository structure

```
/
├── docs/                   # decisions, content standards, course plans
├── content/
│   ├── grade-7/            # first active curriculum
│   │   ├── course-map.md
│   │   └── units/
│   ├── lower-grades/       # overview for Grades 1-6
│   └── grade-8/            # active Grade 8 English course map
├── index.html              # public website home page
├── grade-6.html            # Grade 6 bridge course map and released lessons
├── lower-lessons.html      # actual Grade 1-6 lower-grade lesson outlines
├── grade-7.html            # active Grade 7 course page
├── grade-8.html            # active Grade 8 course page
├── grade-9.html            # active Grade 9 course page
├── lesson-look-closely.html # first interactive Grade 7 lesson
├── assets/                 # shared CSS and browser-based lesson interactions
└── README.md
```

See [the site and curriculum architecture](docs/site-architecture.md) for the expansion rules and build order.

## Build order

1. Learner profile and placement check
2. Grade 7 course map
3. Grade 7 Unit 1: Observe & Describe
4. Writing Studio and portfolio
5. Grade 7 Unit 2: Wishes & Choices
6. Account and progress tracking with Supabase
7. Remaining Grade 7 units
8. Grade 8 English course and interactive lessons
9. Lower Grades practice, beginning with Grade 1-6 lesson outlines and a Grade 4 literacy bridge
10. Additional grades, one complete course at a time

## Content principles

- Waldorf-inspired, not an official Waldorf curriculum.
- EFL-appropriate: language is scaffolded and never assumes native-speaker fluency.
- Age-appropriate, interesting, and suited to independent learners.
- Brazilian context and Portuguese support where it helps learning.
- Use original material, public-domain works, licensed content, or short attributed excerpts only.
