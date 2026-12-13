const { test } = require('node:test');
const assert = require('node:assert/strict');
const { scan, explicitMinutes } = require('../scripts/check-rewrite-alignment.cjs');
const { loadCatalog } = require('../scripts/fusion-pair-candidates.cjs');
const pairs = require('../assets/fusion-pairs.js');

test('rewritten outlines with an explicit minute total match their timed lessons', () => {
  assert.deepEqual(explicitMinutes({ duration: '45分钟', lessons: [['练习', '30分钟']] }), { total: 45, sum: 30 });
  assert.deepEqual(scan().errors, []);
});

test('reviewed candidates retain evidence slots and observable assessment criteria', () => {
  assert.deepEqual(pairs.items.get('YS-042/ZH-062').roles.map(role => role.additionalLessons), [[5], [2, 3]]);
  assert.deepEqual(pairs.items.get('DY-016/DY-031').roles.find(role => role.id === 'DY-016').additionalLessons, [3]);
  const catalog = loadCatalog();
  assert.match(catalog.get('LD-045').outline.assessment[3], /数染色越入留白线的处数/);
  const civicOutline = catalog.get('DY-017').outline;
  assert.match(civicOutline.lessons[2][2], /四年级.*规则卡编号或只拍配对结果；五至六年级.*校规编号或法律名称及条文号/);
  assert.match(civicOutline.assessment[1], /四年级：用规则卡编号或配对照片.*不另交书面引文/);
  assert.match(civicOutline.assessment[1], /五至六年级：校规编号或法律名称及条文号任选其一，能回查原文/);
  assert.match(catalog.get('XK-137').outline.lessons[0][2], /后两个环节统一用教师表/);
});

test('alignment scan flags historical failure patterns without depending on catalog keys', () => {
  const course = (intro, ...activities) => ({ intro, outline: { lessons: activities.map(text => ['练习', '10分钟', text]) } });
  const role = (id, lesson, work) => ({ id, lesson, work });
  const fusion = (name, task, roles, phaseTasks, grades = [5]) => ({ name, task, roles, phaseTasks, grades, product: '成果记录' });
  const catalog = new Map([
    ['guide', course('', '布置展区，写展签', '请访客沿原图走', '改箭头，再请新读者照图找展品')],
    ['rounds', course('换头绳后的两轮各十五秒。', '首轮后换头绳，照原上限复记一次。')],
    ['instrument', course('', '低段只能使用教师预封的短盒。')],
    ['bridge', course('', '纸桥逐级放片，记第一次变形处。')],
  ]);
  catalog.get('rounds').outline.materials = ['记录卡：三至五米'];
  catalog.get('rounds').outline.assessment = ['三米到线即停'];
  const items = new Map([
    ['route', fusion('预演', '用动线提示找展台，再请新访客复走。', [role('guide', 1, '根据展签画导览图')], {inquiry: '先试走，再改提示。', showcase: '支撑线上稳三秒。'})],
    ['menu', fusion('菜单单选与统计图', '菜单可多选。', [], {})],
    ['flow', fusion('瓶盖试浇', '给两组幼苗试浇，再比细孔盖的累计水量。', [], {inquiry: '记水流是否均匀。', showcase: '说明哪盖均匀。'})],
    ['sound', fusion('配声谱', '让学生自制乐器给故事编节奏。', [role('instrument', 1, '排入自制乐器')], {}, [2])],
  ]);
  const inputs = { catalog, items, courseIds: new Set(catalog.keys()), fusionIds: new Set(items.keys()) };
  const { candidates } = scan(inputs);
  assert.deepEqual(candidates.lessons.route.map(entry => entry.elsewhere), [[3], [2]]);
  assert.ok(candidates.acceptance.route);
  assert.equal(candidates.cards.rounds.length, 2);
  assert.ok(candidates.criteria.flow);
  assert.ok(candidates.titles.menu);
  assert.ok(candidates.controls.flow);
  assert.ok(candidates.restrictions.sound);
  assert.deepEqual(candidates.restrictions.bridge[0].missing, ['limit', 'stop']);

  items.get('route').roles[0].additionalLessons = [2, 3];
  items.get('flow').phaseTasks.inquiry = '对照组用粗孔盖，逐孔记毫升数。';
  items.get('sound').task = '只用教师预封短盒给故事编节奏。';
  items.get('sound').roles[0].work = '排入预封短盒的声音。';
  const resolved = scan(inputs).candidates;
  assert.equal(resolved.lessons.route, undefined);
  assert.equal(resolved.controls.flow, undefined);
  assert.equal(resolved.criteria.flow, undefined);
  assert.equal(resolved.restrictions.sound, undefined);
});
