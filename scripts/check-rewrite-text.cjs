const { readdirSync } = require('node:fs');
const { join } = require('node:path');

const directory = join(__dirname, '../assets/rewrites');
const batches = readdirSync(directory).filter(name => /^batch-[a-z0-9-]+\.js$/.test(name)).sort();
const spans = new Map();
const sentences = new Map();
const openings = new Map();
const fusionSpans = new Map();

function record(index, text, id) {
  if (!index.has(text)) index.set(text, new Set());
  index.get(text).add(id);
}

function inspect(id, strings, lead) {
  if (lead) {
    const opening = [...lead.replace(/[\p{P}\s]/gu, '')].slice(0, 5).join('');
    if (opening.length === 5) record(openings, opening, id);
  }
  for (const value of strings) {
    for (const segment of value.split(/[。！？；!?;\n]/u)) {
      const sentence = segment.replace(/[\p{P}\s]/gu, '');
      const points = [...sentence];
      if (points.length >= 8) record(sentences, sentence, id);
      for (let i = 0; i + 15 <= points.length; i++) {
        record(spans, points.slice(i, i + 15).join(''), id);
      }
    }
  }
}

for (const batch of batches) {
  const { courses = {}, fusions = {} } = require(join(directory, batch));
  for (const [id, { title, summary, practices, outline, forumPlan }] of Object.entries(courses)) {
    inspect(id, [title, summary, ...practices, ...outline?.objectives || [], ...outline?.lessons.flatMap(([title, , activity]) => [title, activity]) || [],
      ...outline?.materials || [], ...outline?.assessment || [], ...outline?.safety || [], ...forumPlan?.adaptation || []].filter(Boolean), summary);
  }
  for (const [id, fusion] of Object.entries(fusions)) {
    if (!fusion) continue;
    const { name, task, product, phaseTasks, roles } = fusion;
    const texts = [name, task, product, ...Object.values(phaseTasks || {}),
      ...roles.flatMap(role => [role.work, role.followUp]).filter(Boolean)];
    inspect(id, texts, task);
    if (process.argv.includes('--fusion-phrases')) {
      for (const value of texts) {
        for (const [run] of value.matchAll(/[\p{Script=Han}]{8,}/gu)) {
          const chars = [...run];
          for (let i = 0; i + 8 <= chars.length; i++) record(fusionSpans, chars.slice(i, i + 8).join(''), id);
        }
      }
    }
  }
}

if (process.argv.includes('--fusion-phrases')) {
  const matches = [...fusionSpans].filter(([, ids]) => ids.size > 1).sort((a, b) => b[1].size - a[1].size);
  console.log(`${matches.length} shared eight-character fusion fragments (review for context; citations excluded).`);
  for (const [phrase, ids] of matches) console.log(`${phrase}: ${[...ids].join(' / ')}`);
}

for (const [label, index, minimum] of [['sentence', sentences, 2], ['15-character span', spans, 2], ['opening', openings, 3]]) {
  const repeated = [...index].filter(([, ids]) => ids.size >= minimum);
  if (repeated.length) {
    process.exitCode = 1;
    console.error(`${label}: ${repeated.length} repeated`);
    for (const [text, ids] of repeated.slice(0, 30)) console.error(`${[...ids].join(' / ')}: ${text}`);
  }
}
if (!process.exitCode) console.log(`Unique sentences, 15-character spans and opening prefixes across ${batches.length} rewrite batches.`);
