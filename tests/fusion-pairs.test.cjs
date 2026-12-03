const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const engine = require('../assets/fusion-engine.js');
const table = require('../assets/fusion-pairs.js');
const {loadCatalog, candidates} = require('../scripts/fusion-pair-candidates.cjs');

const catalog = loadCatalog();
const library = engine.prepare([...catalog.values()]);
const [sample] = table.items.values();
const sampleCourses = sample.roles.map(role => catalog.get(role.id));

test('reviewed pairs cite distinct catalog courses and exact eligible lesson fragments at the stated grades', () => {
  for (const [key, record] of table.items) {
    assert.equal(key, table.key(record.roles.map(role => role.id)));
    assert.deepEqual(engine.pairRecordErrors(record, catalog), [], key);
  }
  const errorsWith = edit => {
    const record = structuredClone(sample);
    edit(record);
    return engine.pairRecordErrors(record, catalog).join(' ');
  };
  assert.match(errorsWith(record => { record.roles[0].id = 'missing'; }), /unknown/);
  assert.match(errorsWith(record => { record.roles[0].lesson = 100; }), /invalid source lesson/);
  assert.match(errorsWith(record => { record.roles[0].quote = '不在原文中'; }), /not eligible student evidence/);
  assert.match(errorsWith(record => { record.grades = [5]; }), /not eligible student evidence/);
  assert.match(errorsWith(record => { record.roles[0].source = 'forum'; }), /invalid source lesson/);
  assert.match(errorsWith(record => {
    record.grades = [5];
    record.roles[0] = {id: 'KX-004', lesson: 2, quote: '测试不同形状纸桥的承重', work: '核对承重试验。'};
  }), /KX-004: quote is not eligible/);
});

test('recommendations and automatic plans match the reviewed table, not shared tags', () => {
  const [anchor, partner] = sampleCourses;
  const other = catalog.get('YW-002');
  const recommendations = engine.recommend(anchor.id, library, [], library.length);
  assert.ok(recommendations.some(row => row.id === partner.id && row.reason === sample.task));
  assert.ok(recommendations.every(row => table.items.has(table.key([anchor.id, row.id]))));
  assert.ok(!engine.recommend(anchor.id, library, [partner.id]).some(row => row.id === partner.id));
  assert.deepEqual(engine.recommend(anchor.id, library, [], 3, [other.id]), []);
  for (const courses of [[anchor, other], [anchor, partner, other], [anchor, {...partner, outline: {lessons: []}}]]) {
    const plan = engine.generate(courses);
    assert.equal(plan.connection, engine.noReviewedCombination);
    assert.equal(plan.manual, true);
    assert.equal(plan.phases, undefined);
  }
  const plan = engine.generate([partner, anchor]);
  assert.deepEqual(plan, engine.generate([anchor, partner]));
  assert.equal(plan.names[0], sample.task);
  assert.ok(plan.drivingQuestion.includes(sample.task));
  for (const {id, work} of sample.roles) {
    assert.ok(plan.phases.flatMap(phase => phase.roles).some(role =>
      role.id === id && role.text.includes(work) && role.text.includes(sample.task)));
  }
});

test('browser loads the same offline pair batches and does not expose offline ranking', () => {
  const context = vm.createContext({window: {}});
  const html = fs.readFileSync('index.html', 'utf8');
  const sw = fs.readFileSync('sw.js', 'utf8');
  const scripts = Array.from(html.matchAll(/src="(\.\/assets\/fusion-(?:tags|pairs|engine)(?:\/(?:batch-\d+|pairs-0[1-5]))?\.js)\?v=[^"]+"/g), match => match[1]);
  assert.ok(scripts.includes('./assets/fusion-pairs.js'));
  const pairScripts = scripts.filter(file => file.startsWith('./assets/fusion-pairs/'));
  assert.deepEqual(pairScripts.map(file => file.split('/').at(-1)).sort(),
    fs.readdirSync('assets/fusion-pairs').filter(file => /^(?:batch-\d+|pairs-0[1-5])\.js$/.test(file)).sort());
  for (const file of [...scripts]) {
    assert.ok(sw.includes("'" + file + '?v='), file);
    vm.runInContext(fs.readFileSync(file, 'utf8'), context);
  }
  const browser = context.window.FusionEngine;
  assert.equal(browser.rankCandidates, undefined);
  assert.equal(JSON.stringify(browser.buildPlan(sampleCourses)), JSON.stringify(engine.buildPlan(sampleCourses)));
  assert.throws(() => context.window.COURSE_MARKET_FUSION_PAIRS.register([sample]), /Duplicate fusion pair/);
});

test('numbered review batches use the same browser registry and offline request routing', () => {
  const context = vm.createContext({window: {}, self: {location: {href: 'https://example.test/sw.js'}, addEventListener() {}}, URL});
  vm.runInContext(fs.readFileSync('assets/fusion-pairs.js', 'utf8'), context);
  const example = fs.readFileSync('assets/fusion-pairs/batch-01.js', 'utf8');
  vm.runInContext(example, context, {filename: 'assets/fusion-pairs/pairs-01.js'});
  assert.ok(context.window.COURSE_MARKET_FUSION_PAIRS.items.has(table.key(sample.roles.map(role => role.id))));
  vm.runInContext(fs.readFileSync('sw.js', 'utf8'), context);
  for (const file of ['pairs-01.js', 'pairs-05.js']) {
    assert.equal(context.isShelfRequest({mode: 'cors'}, new URL('https://example.test/assets/fusion-pairs/' + file)), true);
  }
  assert.equal(context.isShelfRequest({mode: 'cors'}, new URL('https://example.test/pairs-01-rejected.json')), false);
});

test('incremental exports contain only new-to-existing candidates or records affected by changed originals', () => {
  const newIds = ['YW-026', 'YY-016'];
  const listed = candidates(catalog, {newIds, changedIds: ['KX-004']}).packets.flat();
  assert.ok(listed.some(pair => pair.previous));
  assert.ok(listed.some(pair => !pair.previous));
  assert.equal(new Set(listed.map(pair => pair.key)).size, listed.length);
  for (const {ids, key, previous, lessons} of listed) {
    if (previous) assert.ok(ids.includes('KX-004') && table.items.has(key));
    else {
      assert.equal(ids.filter(id => newIds.includes(id)).length, 1);
      assert.ok(!table.items.has(key));
      assert.ok(lessons.every(group => group.length && group.every(ref => ref.lesson > 0 && ref.text)));
    }
  }
});
