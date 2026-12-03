const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const engine = require('../assets/fusion-engine.js');
const tags = require('../assets/fusion-tags.js');

const context = vm.createContext({ window: {} });
const floors = Array.from({ length: 6 }, (_, index) => 'f' + (index + 1));
for (const file of ['design-catalog', 'forum-catalog', 'outline-catalog',
  ...floors.map(floor => 'outlines/' + floor), ...floors.map(floor => 'expansion/' + floor)]) {
  vm.runInContext(fs.readFileSync(path.join(__dirname, '../assets', file + '.js'), 'utf8'), context);
}
const { COURSE_MARKET_CATALOG, COURSE_MARKET_FORUM, COURSE_MARKET_OUTLINES, COURSE_MARKET_EXPANSION } = context.window;
const byId = new Map();
for (const [row, outline] of [
  ...COURSE_MARKET_CATALOG.concat(COURSE_MARKET_FORUM.additions).map(row => [row, COURSE_MARKET_OUTLINES.items[row[2]]]),
  ...COURSE_MARKET_EXPANSION
]) {
  const [floor, subject, id, name, stageKeys, , grade, , intro, steps] = row;
  const forumPlan = COURSE_MARKET_FORUM.enrichments[id]?.plan;
  byId.set(id, { floor, subject, id, name, stageKeys, grade, intro, steps, outline, forumPlan, forumSteps: forumPlan?.steps });
}

if (process.argv[2] === '--list-unreviewed') {
  console.log(JSON.stringify([...byId.keys()].filter(id => !Object.hasOwn(tags.items, id)).sort()));
} else if (process.argv[2] === '--read') {
  const ids = process.argv.slice(3);
  for (const id of ids) assert.ok(byId.has(id), 'Unknown course ID: ' + id);
  const drafts = ids.length ? ids.map(id => byId.get(id)) :
    [...byId.values()].filter(course => !Object.hasOwn(tags.items, course.id)).slice(0, 50);
  for (const { id, name, grade, intro, steps, outline, forumPlan } of drafts) {
    console.log([id + ' ' + name + '｜' + grade, intro, steps, JSON.stringify(outline || { source: 'forum', ...forumPlan })].join('\n'));
  }
} else {
  const library = engine.prepare([...byId.values()]);
  const empty = library.filter(({ course }) => !engine.recommend(course.id, library).length);
  const failures = [];
  if (byId.size !== 1000 || [...byId.keys()].some(id => !Object.hasOwn(tags.items, id))) {
    failures.push(Object.keys(tags.items).length + '/' + byId.size + ' reviewed courses');
  }
  if (empty.length > 100) failures.push(empty.length + ' anchors without suggestions');
  for (const id of ['XK-109', 'YW-002', 'YY-115', 'LD-036', 'LD-034', 'XL-162']) {
    if (!engine.recommend(id, library).length) failures.push(id + ' needs an alternative');
  }
  const books = ['YY-012', 'YY-090', 'YY-111', 'YY-112'];
  for (const ids of [
    ['XK-101', 'XK-107'], ['LD-034', 'LD-038', 'LD-042'], ['XK-014', 'XK-015'],
    ['YW-012', 'YW-027'], ['LD-009', 'LD-014'], ['JX-012', 'JX-015'], ['XL-004', 'DY-028'],
    ['YS-002', 'YS-039'], ...books.flatMap((book, i) => books.slice(i + 1).map(other => [book, other]))
  ]) {
    const plan = engine.buildPlan(ids.map(id => byId.get(id)));
    if (!plan?.phases?.length || plan.manual) failures.push(ids.join('/'));
  }
  console.log('No default recommendation: ' + empty.length + '/' + byId.size);
  assert.deepEqual(failures, []);
}
