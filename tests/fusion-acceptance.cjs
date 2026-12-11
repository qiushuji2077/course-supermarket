const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const engine = require('../assets/fusion-engine.js');
const tags = require('../assets/fusion-tags.js');
const table = require('../assets/fusion-pairs.js');
const reviewedKeys = require('../scripts/fusion-reviewed-keys.json');
const reviewedLegacyManualOnly = [
  'DY-001', 'DY-038', 'DY-039', 'DY-047', 'DY-048', 'DY-051', 'DY-052', 'DY-057',
  'JX-004', 'JX-005', 'JX-006', 'JX-007', 'JX-009', 'JX-010', 'JX-012', 'JX-015',
  'KX-049', 'KX-052', 'KX-053', 'TY-041', 'XK-020', 'XK-041',
  'YW-047', 'ZH-025', 'ZH-026'
];

const context = vm.createContext({ window: {} });
const floors = Array.from({ length: 6 }, (_, index) => 'f' + (index + 1));
for (const file of ['design-catalog', 'forum-catalog', 'outline-catalog',
  ...floors.map(floor => 'outlines/' + floor), ...floors.map(floor => 'expansion/' + floor)]) {
  vm.runInContext(fs.readFileSync(path.join(__dirname, '../assets', file + '.js'), 'utf8'), context);
}
const { COURSE_MARKET_CATALOG, COURSE_MARKET_FORUM, COURSE_MARKET_OUTLINES, COURSE_MARKET_EXPANSION } = context.window;
const legacyRows = COURSE_MARKET_CATALOG.concat(COURSE_MARKET_FORUM.additions);
const legacyIds = new Set(legacyRows.map(row => row[2]));
const byId = new Map();
for (const [row, outline] of [
  ...legacyRows.map(row => [row, COURSE_MARKET_OUTLINES.items[row[2]]]),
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
  const recommendations = new Map(library.map(({ course }) => [course.id, engine.rankCandidates(course.id, library, [], 3)]));
  const empty = [...recommendations.values()].filter(results => !results.length).length;
  const recommended = new Set([...recommendations.values()].flatMap(results => results.map(result => result.id)));
  const failures = [];
  const unannotated = [...byId.keys()].filter(id => !Object.hasOwn(tags.items, id)).sort();
  const unannotatedLegacy = unannotated.filter(id => legacyIds.has(id));
  if (JSON.stringify(unannotatedLegacy) !== JSON.stringify(reviewedLegacyManualOnly)) {
    failures.push('Unannotated legacy courses differ from the reviewed manual-only list: ' + unannotatedLegacy.join(', '));
  }
  if (empty / byId.size > 0.10) failures.push(empty + ' anchors without suggestions');
  for (const id of ['XK-109', 'YW-002', 'YY-115', 'LD-036', 'LD-034', 'XL-162']) {
    if (!recommendations.get(id).length) failures.push(id + ' needs an alternative');
  }
  const books = ['YY-012', 'YY-090', 'YY-111', 'YY-112'];
  for (const ids of [
    ['XK-101', 'XK-107'], ['LD-034', 'LD-038', 'LD-042'], ['XK-014', 'XK-015'],
    ['LD-009', 'LD-014'], ['XL-004', 'DY-028'],
    ['YS-002', 'YS-039'], ...books.flatMap((book, i) => books.slice(i + 1).map(other => [book, other]))
  ]) {
    const plan = engine.buildCandidatePlan(ids.map(id => byId.get(id)));
    if (!plan?.phases?.length || plan.manual) failures.push(ids.join('/'));
  }
  // 古诗吟唱不接收现代私人诗稿；朗读也不等于共同练习格律。
  const poetry = ['YW-012', 'YW-027'];
  const poetryKey = table.key(poetry);
  if (table.items.has(poetryKey) || reviewedKeys.includes(poetryKey)) {
    failures.push(poetryKey + ' must be unreviewed and unlisted');
  }
  for (const order of [poetry, [...poetry].reverse()]) {
    const courses = order.map(id => byId.get(id));
    const plan = engine.generate(courses);
    if (!plan?.manual || plan.phases !== undefined) failures.push(order.join('/') + ' must stay manual');
    if (!engine.buildCandidatePlan(courses).manual ||
        engine.rankCandidates(order[0], library, [], byId.size).some(result => result.id === order[1])) {
      failures.push(order.join('/') + ' lacks an evidenced shared task or handoff');
    }
  }
  // 班级家长课与家长减压沙龙面向家长，不得把家长活动推荐给学生。
  for (const id of ['JX-012', 'JX-015']) {
    if (recommendations.get(id).length || recommended.has(id)) failures.push(id + ' must not be recommended to students');
  }
  const parents = engine.buildCandidatePlan(['JX-012', 'JX-015'].map(id => byId.get(id)));
  if (!parents.manual || parents.phases) failures.push('Parent courses must not generate a student project');
  console.log('Annotated: ' + (byId.size - unannotated.length) + '/' + byId.size);
  console.log('旧课已审核回退名单（仅手动组合）: ' + unannotatedLegacy.length);
  console.log('新课未标注: ' + (unannotated.length - unannotatedLegacy.length));
  console.log('家长课不向学生推荐: JX-012/JX-015（活动面向家长，不属于学生融合分工）');
  console.log('No offline candidate: ' + empty + '/' + byId.size + ' (' + (100 * empty / byId.size).toFixed(1) + '%)');
  console.log('Distinct offline candidates: ' + recommended.size);
  const unpaired = library.filter(({ course }) => !engine.recommend(course.id, library).length).length;
  console.log('No reviewed partner (production coverage): ' + unpaired + '/' + byId.size);
  assert.deepEqual(failures, []);
}
