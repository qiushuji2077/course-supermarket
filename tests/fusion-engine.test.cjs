const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const pairEngine = require('../assets/fusion-engine.js');
const engine = { ...pairEngine, recommend: (id, library, excluded, limit = 3, selected) =>
  pairEngine.rankCandidates(id, library, excluded, limit, selected), buildPlan: pairEngine.buildCandidatePlan };
const tags = require('../assets/fusion-tags.js');
const overrides = require('../assets/catalog-overrides.js');
const fallbackModule = { exports: {} };
vm.compileFunction(fs.readFileSync('assets/fusion-engine.js', 'utf8'), ['module', 'require'])(fallbackModule, () => undefined);
const fallbackEngine = { ...fallbackModule.exports, recommend: (id, library, excluded, limit = 3, selected) =>
  fallbackModule.exports.rankCandidates(id, library, excluded, limit, selected), buildPlan: fallbackModule.exports.buildCandidatePlan };

const context = { window: {} };
for (const file of ['design-catalog', 'forum-catalog', 'outline-catalog', ...Array.from({ length: 6 }, (_, i) => 'outlines/f' + (i + 1))]) {
  vm.runInNewContext(fs.readFileSync('assets/' + file + '.js', 'utf8'), context);
}
for (let i = 1; i <= 6; i++) vm.runInNewContext(fs.readFileSync('assets/expansion/f' + i + '.js', 'utf8'), context);
const { COURSE_MARKET_CATALOG, COURSE_MARKET_FORUM, COURSE_MARKET_OUTLINES, COURSE_MARKET_EXPANSION } = context.window;
const catalogRows = overrides.applyRows(COURSE_MARKET_CATALOG.concat(COURSE_MARKET_FORUM.additions));
const expansionOutlines = new Map(COURSE_MARKET_EXPANSION.map(([row, outline]) => [row[2], outline]));
const allRows = new Map(catalogRows.concat(overrides.applyRows(COURSE_MARKET_EXPANSION.map(([row]) => row))).map(row => [row[2], row]));
function catalogCourse(id) {
  const [floor, subject, , name, stageKeys, , grade, , intro, steps] = allRows.get(id);
  return { id, floor, subject, name, stageKeys, grade, intro, steps, outline: overrides.outlines[id] || expansionOutlines.get(id) || COURSE_MARKET_OUTLINES.items[id],
    forumSteps: overrides.applyForumPlan(id, COURSE_MARKET_FORUM.enrichments[id]?.plan)?.steps };
}

test('removed courses cannot enter the fusion library or a plan', () => {
  const removed = { id: 'YW-001' };
  const live = catalogCourse('XK-025');
  assert.deepEqual(pairEngine.prepare([removed, live]).map(entry => entry.course.id), ['XK-025']);
  assert.deepEqual(pairEngine.prepare([removed]), []);
  assert.equal(pairEngine.generate([removed, live]), null);
});

function lessonFixture(id, name, grade, activities, details = {}) {
  return { id, name, grade, steps: [], outline: { lessons: activities.map(([title, activity, time]) =>
    [title, time || '1课时', activity]) }, ...details };
}

const payments = lessonFixture('payments', '在线支付与零用钱', '小学三至四年级', [
  ['比较支付', '比较在线支付与现金的消费记录，按预算整理支出记录。']
], { subject: '信息科技' });
const chores = lessonFixture('chores', '家庭与学校劳动', '小学一至六年级', [
  ['家务', '低段收碗擦桌，中段扫地拖地，高段做一道饭菜、缝补衣物。']
], { intro: '在家庭和学校练习家务劳动、整理与清洁。' });
const englishChores = lessonFixture('english-chores', '英语家务计划', '小学五至六年级', [
  ['制定家务计划', '汇总下周家务计划，用英语介绍各成员负责的家庭劳动。']
]);
const traditions = lessonFixture('traditions', '地方传统文化与节令习俗', '小学一至六年级', [
  ['乡里习惯', '学习礼貌待人、爱护公物。'],
  ['传统文化', '开展本地节令习俗体验，学民间游戏并记录习俗。']
], { subject: '德育' });
const fieldTrip = lessonFixture('field-trip', '城市走访与实地调查', '小学一至六年级', [
  ['低段：走访', '步行观察街道和公共设施，画一张小地图。'],
  ['返校分享', '整理任务单和照片，分组分享本次行走的发现。']
]);
const triangle = lessonFixture('fixture-triangle', '三角形三边关系', '小学', [
  ['尝试作三角形', '用三组不同长度的小棒或纸条尝试围成三角形，记录哪组能围成、哪组不能。'],
  ['得出三边关系', '比较记录中的长度，发现任意两边之和大于第三边时才能围成。']
], { subject: '数学' });

const plant = {
  id: 'plant', name: '校园植物观察', subject: '科学', floor: 'f2', grade: '小学三至六年级',
  intro: '比较叶片与种子', steps: ['实地调查，填写观察记录表'],
  outline: { duration: '6课时', lessons: [['绘制地图', '1课时', '统计校园各观察点的植物数据']] }
};
const signs = {
  id: 'signs', name: '英文植物标识', subject: '英语', floor: 'f1', grade: '小学五至六年级',
  intro: '为校园植物设计标牌', steps: ['撰写说明，制作标牌']
};

test('extracts topic, teaching method, artifact, grade range and outline signals', () => {
  const features = engine.extract(plant);
  assert.equal(features.themes[0].name, '植物生态');
  assert.ok(features.themes.some(x => x.name === '数据与决策'));
  assert.ok(features.activities.includes('走访调查'));
  assert.ok(features.products.includes('观察记录表'));
  assert.ok(features.products.includes('地图'));
  assert.deepEqual(features.grades, [3, 4, 5, 6]);
  assert.equal(features.hours, 6);
  assert.deepEqual(engine.extract({ grade: '初一至高三' }).grades, [7, 8, 9, 10, 11, 12]);
  assert.deepEqual(engine.extract({ grade: '初中八年级起' }).grades, [8, 9]);
});

test('stage-prefixed secondary grades use the secondary grade band', () => {
  for (const [grade, expected] of [
    ['高中一年级', 10], ['高中二年级', 11], ['高中3年级', 12],
    ['初中一年级', 7], ['初中七年级', 7], ['小学一年级', 1]
  ]) {
    assert.deepEqual(engine.extract({ grade }).grades, [expected], grade);
  }
});

test('expanded sports grade ranges accept second-year high school courses', () => {
  const companion = catalogCourse('XK-101');
  const sport = catalogCourse('TY-068');
  const grade = '高中一年级至高中二年级';
  const range = { ...sport, stageKeys: '高', grade, outline: { ...sport.outline, grades: grade } };
  assert.deepEqual(pairEngine.extract(range).grades, [10, 11]);
  assert.equal(pairEngine.buildPlan([range, companion]).gradeNote, '');
  for (const id of ['TY-121', 'TY-122', 'TY-127', 'TY-128']) {
    if (!allRows.has(id)) continue;
    const course = catalogCourse(id);
    assert.deepEqual(pairEngine.extract(course).grades, [10, 11], id);
    assert.equal(pairEngine.buildPlan([course, companion]).gradeNote, '', id);
  }
});

test('grade ranges span stage endpoints and intersect a primary-school course', () => {
  const citizenship = { ...catalogCourse('XK-008'), grade: '学前至小学', outline: undefined };
  const science = catalogCourse('XK-005');
  assert.deepEqual(engine.extract(citizenship).grades, [0, 1, 2, 3, 4, 5, 6]);
  assert.match(engine.buildPlan([citizenship, science]).gradeNote,
    /^共同适用年级：一年级、二年级、三年级、四年级、五年级、六年级/);
  assert.deepEqual(engine.extract({ grade: '学前至小学五年级' }).grades, [0, 1, 2, 3, 4, 5]);
  assert.deepEqual(engine.extract({ grade: '小学六年级至高中' }).grades, [6, 7, 8, 9, 10, 11, 12]);
  assert.deepEqual(engine.extract({ grade: '小学中年级至初一' }).grades, [3, 4, 5, 6, 7]);
  assert.deepEqual(engine.extract({ grade: '三年级、五年级' }).grades, [3, 5]);
});

test('builds a deterministic project with one role per source and a coherent final product', () => {
  const plan = fallbackEngine.buildPlan([plant, signs]);
  assert.deepEqual(fallbackEngine.buildPlan([plant, signs]), plan);
  assert.equal(pairEngine.generate([plant]), null);
  assert.equal(plan.names.length, 3);
  assert.match(plan.drivingQuestion, /植物.*？$/);
  assert.match(plan.gradeNote, /共同适用年级：五年级、六年级/);
  assert.deepEqual(plan.phases.map(phase => phase.title), ['导入', '探究', '制作', '展示']);
  assert.equal(plan.hours, plan.phases.reduce((total, phase) => total + phase.hours, 0));
  assert.ok(plan.phases.find(p => p.title === '探究').hours >= 2);
  const roles = plan.phases.flatMap(p => p.roles);
  assert.deepEqual(roles.map(role => role.id).sort(), ['plant', 'signs']);
  assert.match(roles.find(role => role.id === 'plant').text, /观察记录表/);
  assert.match(roles.find(role => role.id === 'signs').text, /观察组确认的植物特征.*双语植物展签/);
  assert.ok(plan.phases.filter(p => ['制作', '展示'].includes(p.title)).every(p => p.task.includes(plan.product)));
});

test('flags incompatible grades and loose thematic matches without inheriting source annotations', () => {
  const sports = { id: 'sport', name: '排球（推演）', subject: '体育', grade: '初二至高二（推断）' };
  const plan = fallbackEngine.buildPlan([plant, sports]);
  assert.match(plan.gradeNote, /没有共同适用年级/);
  assert.match(plan.connection, /没有找到可靠的共同主题/);
  assert.match(JSON.stringify(plan), /《排球（推演）》/);
  assert.doesNotMatch(JSON.stringify(plan).replaceAll('排球（推演）', '排球'), /推断|推演/);
});

test('the 心理安全 department alone does not make first aid or safety practice about emotions', () => {
  const firstAid = catalogCourse('XL-002');
  const safety = catalogCourse('XL-004');
  const emotions = catalogCourse('XL-017');
  const names = course => engine.extract(course).themes.map(theme => theme.name);
  assert.equal(firstAid.subject, '心理安全');
  assert.equal(safety.subject, '心理安全');
  assert.ok(!names(firstAid).includes('情绪与心理'));
  assert.ok(!names(safety).includes('情绪与心理'));
  assert.ok(names(emotions).includes('情绪与心理'));
  assert.notEqual(engine.buildPlan([firstAid, safety]).product, '班级情绪工具箱');
});

test('recommends complementary courses across subjects, never unrelated or excluded courses', () => {
  const engine = fallbackEngine;
  const similar = { ...signs, id: 'same', subject: plant.subject, floor: plant.floor };
  const unrelated = { id: 'away', name: '基础篮球', subject: '体育', floor: 'f6', grades: '小学高年级' };
  const distant = { ...signs, id: 'older', grade: '高一至高三' };
  const library = engine.prepare([plant, signs, similar, unrelated, distant]);
  const results = engine.recommend('plant', library);
  assert.deepEqual(results.map(r => r.id), ['signs', 'same']);
  assert.match(results[0].reason, /共同主题：植物生态.*跨学科.*补充/);
  assert.ok(!results.some(result => result.id === distant.id));
  assert.deepEqual(engine.recommend('plant', library, ['signs'], 1).map(r => r.id), ['same']);
});

test('cross-subject data work ranks among the algorithm course’s top recommendations', () => {
  const engine = fallbackEngine;
  const library = engine.prepare(catalogRows.map(row => catalogCourse(row[2])));
  const results = engine.recommend('XK-026', library);
  assert.equal(results.length, 3);
  assert.ok(results.some(result => catalogCourse(result.id).subject === '数学' && result.themes.includes('数据与决策')));
});

test('a third recommendation needs a shared theme and year with the entire selected group', () => {
  const engine = fallbackEngine;
  const anchor = { id: 'a', name: '植物与水资源', grade: '小学三至五年级' };
  const selected = { id: 'b', name: '种植观察', grade: '小学四至五年级' };
  const early = { id: 'early', name: '植物发芽', grade: '小学三年级' };
  const water = { id: 'water', name: '雨水收集', grade: '小学五年级' };
  const compatible = { id: 'works', name: '种子观察', grade: '小学五年级' };
  const library = engine.prepare([anchor, selected, early, water, compatible]);
  assert.ok(engine.recommend(anchor.id, library, [selected.id]).some(result => result.id === early.id));
  assert.ok(engine.recommend(anchor.id, library, [selected.id]).some(result => result.id === water.id));
  assert.deepEqual(engine.recommend(anchor.id, library, [], 3, [anchor.id, selected.id]).map(result => result.id), [compatible.id]);
  assert.ok(engine.buildPlan([anchor, selected, compatible]).phases);
});

test('does not hide a third, unrelated source inside a pair’s shared theme; psychological plans stay impersonal', () => {
  const emotion = { id: 'emotion', name: '情绪漂流瓶', subject: '心理安全', grade: '小学五年级' };
  assert.equal(engine.buildPlan([plant, signs, emotion]).manual, true);
  const plan = fallbackEngine.buildPlan([emotion, { id: 'other', name: '情绪表达练习', grade: '小学五年级' }]);
  assert.match(plan.phases.find(p => p.title === '展示').task, /虚构情境.*不展示个人经历或隐私/);
  assert.match(plan.phases.flatMap(p => p.roles).find(r => r.id === 'emotion').text, /情境与表达卡/);
});

test('索道运输大比拼 and 智能垃圾分类系统 deliver artifacts that match their assigned activities', () => {
  const engine = fallbackEngine;
  const plan = engine.buildPlan([catalogCourse('KX-065'), catalogCourse('XK-005')]);
  const enquiry = plan.phases.find(p => p.title === '探究');
  const production = plan.phases.find(p => p.title === '制作');
  const wasteRole = enquiry.roles.find(role => role.id === 'XK-005');
  assert.match(wasteRole.text, /记录识别结果.*交付(?:统计图|对比图表|观察或调查记录)/);
  assert.doesNotMatch(wasteRole.text, /交付模型/);
  assert.match(production.roles.find(role => role.id === 'KX-065').text, /搭建低位桌面索道.*交付样件或原型/);
  assert.match(production.task, /样件或原型.*(?:统计图|对比图表|观察或调查记录).*可试用原型与迭代记录/);
});

test('catalog coverage includes orienteering and managing school stress, with useful matches', () => {
  const library = engine.prepare(catalogRows.map(row => catalogCourse(row[2])));
  const missing = library.filter(entry => !entry.features.themes.length).length;
  assert.ok(missing / library.length <= 0.27, missing + ' courses without themes out of ' + library.length);
  const reviewedOrienteering = tags.items['TY-004'] && tags.items['TY-006'];
  const navigation = reviewedOrienteering ? '地图与导航' : '定向与导航';
  const results = engine.recommend('TY-004', library, [], library.length);
  assert.ok(results.some(result => result.id === 'TY-006' && result.themes.includes(navigation)));
  assert.ok(results.slice(0, 3).every(result => engine.extract(catalogCourse(result.id)).grades.includes(7)));
  assert.ok(engine.recommend('XL-022', library).some(result => result.themes.some(theme =>
    result.tagged ? tags.items['XL-022'].core.some(ref => ref.type === theme) : theme === '情绪与心理')));
  const plan = engine.buildPlan(['TY-004', 'TY-006'].map(catalogCourse));
  assert.ok(plan.connection.includes('以「' + navigation + '」为共同主题'));
  assert.match(plan.gradeNote, /共同适用年级：七年级/);
  if (!reviewedOrienteering) assert.match(plan.product, /定向路线图/);
});

test('recommended engineering groups build and test a model before writing up iteration', () => {
  const engine = fallbackEngine;
  const sorting = catalogCourse('XK-005');
  const bridge = catalogCourse('KX-004');
  const library = engine.prepare([bridge, sorting]);
  assert.ok(engine.recommend(bridge.id, library).some(result => result.id === sorting.id));
  const { phases } = engine.buildPlan([bridge, sorting]);
  const { roles, task } = phases[2];
  assert.match(roles.find(role => role.id === 'KX-004').text, /搭建模型.*交付模型/);
  assert.match(phases[1].roles.find(role => role.id === 'XK-005').text, /每轮只改光线或角度.*交付观察或调查记录/);
  assert.ok(phases[3].roles.every(role => !/搭建|调试/.test(role.text)));
  assert.match(task, /《智能垃圾分类系统》组对照试用前后的结果.*制作「迭代记录」/);
  assert.match(task, /制作「可试用原型」.*同伴.*试用原型.*完成修改.*复测修改后的原型.*制作「迭代记录」/);
});

test('store reconciliation supplies the ledger while the savings group owns the budget', () => {
  for (const ids of [['SX-009', 'SX-008'], ['SX-008', 'SX-009']]) {
    const { phases } = engine.buildPlan(ids.map(catalogCourse));
    const { roles, task } = phases[2];
    assert.match(roles.find(role => role.id === 'SX-009').text, /核对销售记录.*计算.*佣金.*交付销售对账记录/);
    assert.match(task, /《金钱五问与储蓄社》组制作「预算方案」/);
    assert.match(task, /《学生商店财务运营》组汇总销售金额、佣金与结算金额，制作「收支记录表」/);
  }
});

test('the simulated store hands the same net amount to the savings group for double entry', () => {
  for (const ids of [['SX-009', 'SX-008'], ['SX-008', 'SX-009']]) {
    const { phases } = pairEngine.buildPlan(ids.map(catalogCourse));
    const { roles } = phases[2];
    assert.match(roles.find(role => role.id === 'SX-009').text, /同一笔虚构寄售的原始售价、佣金和净款/);
    assert.match(roles.find(role => role.id === 'SX-008').text, /代币办理存款.*存折和总账记数并互查/);
    assert.match(phases[3].task, /核对收据与两账不符.*不比较真实储蓄/);
  }
});

test('recommended drawing and music groups draft and get feedback before revising', () => {
  const engine = fallbackEngine;
  const library = engine.prepare([...allRows.keys()].map(catalogCourse));
  assert.ok(engine.recommend('XL-012', library).some(result => result.id === 'YS-040'));
  const { phases } = engine.buildPlan(['XL-012', 'YS-040'].map(catalogCourse));
  const musicRoles = phases[2].roles.filter(role => role.id === 'YS-040').map(role => role.text);
  assert.equal(musicRoles.length, 3);
  assert.match(musicRoles[0], /创作一段节奏、旋律或伴奏.*交付作品初稿/);
  assert.match(musicRoles[1], /小组试演作品.*听取同学意见.*交付同伴反馈/);
  assert.match(musicRoles[2], /根据评价意见修改作品.*交付修订版作品/);
});

test('source activities provide their own prerequisites before summarizing, revising or testing', () => {
  for (const [ids, source, work] of [
    [['XK-022', 'KX-006'].map(catalogCourse), 'XK-022', /传感器搭建采集端.*数据.*发送.*数据汇集/],
    [[lessonFixture('drama-design', '教育戏剧课堂设计', '初中八至九年级', [
      ['设计方案', '小组选定语文或历史内容，设计戏剧化课堂方案。'],
      ['组织实施', '小组带领同学实施方案，记录过程。'],
      ['评议与修改', '请学科教师评议，根据意见修改方案。']
    ]), catalogCourse('YY-014')], 'drama-design', /设计戏剧化课堂方案.*带领同学实施方案.*学科教师评议.*修改方案/],
    [['YS-036', 'SX-013'].map(catalogCourse), 'YS-036', /组装楼房、桥梁.*照射.*观察影子/]
  ]) {
    const label = ids.map(course => course.id).join('/');
    if (source === 'YS-036' && ids.every(course => tags.items[course.id])) {
      assert.equal(engine.buildPlan(ids).manual, true,
        'light and shadow models do not support itinerary budgeting');
    }
    const plan = fallbackEngine.buildPlan(ids);
    const { phases } = plan;
    const workItems = phases.flatMap(phase => phase.roles).filter(role => role.id === source);
    assert.match(workItems.map(role => role.text).join(' '), work, label);
    assert.ok(!phases[1].roles.some(role => role.id === source && role.requires.length), label);
    if (source === 'XK-022') {
      assert.deepEqual(workItems.map(role => role.output), ['采集端', '采集与收发记录', '传感器数据汇总表']);
      assert.deepEqual(fallbackEngine.buildPlan(ids.slice().reverse()).phases.flatMap(phase => phase.roles)
        .filter(role => role.id === source).map(role => role.output), workItems.map(role => role.output));
    }
  }
});

test('recommended triangle work makes length records before comparing them', () => {
  const engine = fallbackEngine;
  const anchor = triangle;
  const library = engine.prepare([anchor, ...[...allRows.keys()].map(catalogCourse)]);
  const recommendations = engine.recommend(anchor.id, library);
  assert.ok(recommendations.length);
  for (const { id } of recommendations) {
    const { phases } = engine.buildPlan([anchor, catalogCourse(id)]);
    const trial = phases[1].roles.find(role => role.id === anchor.id);
    const comparison = phases[2].roles.find(role => role.id === anchor.id);
    assert.match(trial.text, /用三组不同长度.*记录哪组能围成/);
    assert.match(comparison.text, /比较记录中的长度/);
    assert.deepEqual(comparison.requires, [trial.output]);
  }
  const comparisonOnly = { ...anchor, steps: [], outline: { ...anchor.outline, lessons: anchor.outline.lessons.slice(1) } };
  const withoutTrial = engine.buildPlan([comparisonOnly, catalogCourse(recommendations[0].id)]);
  assert.ok(withoutTrial.phases.flatMap(phase => phase.roles).every(role => !role.text.includes('比较记录中的长度')));
});

test('the culture recommendation uses the eligible traditions lesson matched by title', () => {
  const engine = fallbackEngine;
  const art = catalogCourse('YS-032');
  const library = engine.prepare([traditions, art]);
  assert.ok(engine.recommend(traditions.id, library).some(result => result.id === art.id));
  const plan = engine.buildPlan([traditions, art]);
  const role = plan.phases.flatMap(phase => phase.roles).find(role => role.id === traditions.id);
  assert.match(role.text, /开展本地节令习俗体验.*学民间游戏/);
  assert.doesNotMatch(role.text, /学习礼貌待人/);
});

test('creating and revising a four-panel story is a complete source activity', () => {
  const engine = fallbackEngine;
  const plan = engine.buildPlan(['YW-067', 'YW-042'].map(catalogCourse));
  const role = plan.phases[2].roles.find(role => role.id === 'YW-067');
  assert.match(role.text, /制作四格故事并根据听众反馈修订.*交付修订版作品/);
  assert.deepEqual(role.requires, []);
});

test('cross-band catalog plans do not reuse workshops or field evidence that students never produced', () => {
  const engine = fallbackEngine;
  for (const [anchor, partner, missing] of [
    [catalogCourse('YS-032'), traditions, /修改一处线条/],
    [fieldTrip, catalogCourse('YS-036'), /整理任务单和照片/],
    [catalogCourse('LD-024'), catalogCourse('ZH-002'), /展示各年段的作品和菜品/]
  ]) {
    const plan = engine.buildPlan([anchor, partner]);
    assert.equal(plan.manual, undefined);
    const roles = plan.phases.flatMap(phase => phase.roles).filter(role => role.id === anchor.id);
    assert.ok(roles.length, anchor.id);
    assert.ok(roles.every(role => !missing.test(role.text)), anchor.id);
  }
});

test('source dependencies restore eligible workshop, field and cooking activities', () => {
  const engine = fallbackEngine;
  for (const [original, partner, title, producer, consumer, artifact] of [
    [catalogCourse('YS-032'), traditions, '剪纸', '剪出一扇窗花', '修改一处线条后展示', '手工作品初稿'],
    [fieldTrip, catalogCourse('YS-011'), '城市走访', '沿途记下观察笔记和照片', '整理沿途笔记，剪辑纪录片', '实地原始记录'],
    [catalogCourse('LD-024'), catalogCourse('YY-037'), '食育节', '制作菜品并设计包装', '展示各组的菜品并介绍食物来源', '烹饪成品']
  ]) {
    const anchor = original.id;
    const course = { ...original, steps: [], outline: { ...original.outline, lessons: [
      ['准备素材', '第1课时', producer], [title, '第2课时', consumer]
    ] } };
    const plan = engine.buildPlan([course, partner]);
    assertPlanDependencies(plan, anchor + '/' + partner.id);
    const roles = plan.phases.flatMap(phase => phase.roles).filter(role => role.id === anchor);
    assert.ok(roles.some(role => role.text.includes(producer) && role.output === artifact), anchor);
    assert.ok(roles.some(role => role.text.includes(consumer) && role.requires.includes(artifact)), anchor);
  }
});

test('a household heading cannot replace the eligible upper-primary cooking and mending activity', () => {
  const plan = fallbackEngine.buildPlan([chores, englishChores]);
  const roles = plan.phases.flatMap(phase => phase.roles).filter(role => role.id === chores.id);
  assert.match(roles.map(role => role.text).join(' '), /做一道饭菜、缝补衣物/);
  assert.ok(roles.every(role => !/：家务；/.test(role.text)));
});

test('a preschool-to-primary course uses the upper-primary lesson for a fifth-grade plan', () => {
  const engine = fallbackEngine;
  const peer = lessonFixture('news-peer', '小学数字公民课', '小学五年级', [
    ['核对新闻', '用核对清单判断一则网络新闻是否可信，记录数字媒体信息来源。']
  ]);
  const plan = engine.buildPlan([catalogCourse('XK-008'), peer]);
  assert.match(plan.gradeNote, /共同适用年级：五年级/);
  const roles = plan.phases.flatMap(phase => phase.roles).filter(role => role.id === 'XK-008');
  assert.match(roles.map(role => role.text).join(' '), /交换新闻或版权卡，指出需要独立查证的说法/);
});

function assertPlanDependencies(plan, label) {
  const courseEvidence = new Map();
  const produced = new Set();
  for (const phase of plan.phases) {
    const earlierPhases = new Set(produced);
    for (const role of phase.roles) {
      if (!courseEvidence.has(role.id)) courseEvidence.set(role.id, new Set());
      const evidence = courseEvidence.get(role.id);
      const task = role.text.slice(role.text.indexOf('》：') + 2).split('；交付')[0];
      for (const [consumes, produces, artifact] of [
        [/^检查作品，修改一处线条/, /剪出|剪对称窗花|做彩色衬贴|完成一幅主题剪纸/, '手工作品初稿'],
        [/^整理(?:任务单和照片|(?:行程|沿途)笔记)/, /(?:记录|记下).{0,12}(?:笔记|照片)/, '实地原始记录'],
        [/展示(?:各年段的作品和|各组的)?菜品/, /(?:制作|完成|做出).{0,8}(?:菜品|成品)/, '烹饪成品']
      ]) {
        const use = task.search(consumes);
        const make = task.search(produces);
        if (use >= 0 && (make < 0 || make > use)) assert.ok(role.requires.includes(artifact), label + ' / ' + task);
      }
      for (const input of role.requires) assert.ok(evidence.has(input), label + ' / ' + role.id + ' / ' + input);
      for (const input of role.requiresInput || []) assert.ok(earlierPhases.has(input), label + ' / ' + role.id + ' / ' + input);
      assert.ok(role.output && role.text.endsWith('交付' + role.output + '。'), label);
      evidence.add(role.output);
      if (phase.title !== '展示') produced.add(role.output);
    }
    for (const step of phase.steps || []) {
      for (const input of step.requires) assert.ok(produced.has(input), label + ' / ' + input);
      assert.ok(phase.task.includes(step.text), label);
      produced.add(step.output);
    }
  }
  for (const component of plan.productComponents) assert.ok(produced.has(component), label + ' / ' + component);
}

test('random catalog pairs and triples do not consume evidence before it exists', () => {
  const ids = [...allRows.keys()];
  let seed = 72431;
  const draw = () => ids[((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) >>> 8) % ids.length];
  let generated = 0;
  for (let i = 0; i < 12000; i++) {
    const group = [...new Set(i < 8000 ? [draw(), draw()] : [draw(), draw(), draw()])];
    if (group.length < 2) continue;
    const plan = engine.buildPlan(group.map(catalogCourse));
    if (plan.manual) continue;
    assertPlanDependencies(plan, group.join('/'));
    generated++;
  }
  assert.ok(generated >= 40, generated);
});

test('physical replicas do not give a plant course a digital theme; computer simulations still do', () => {
  const plantLife = catalogCourse('KX-054');
  const online = catalogCourse('XK-007');
  const names = course => engine.extract(course).themes.map(theme => theme.name);
  assert.ok(!names(plantLife).includes('数字素养'));
  assert.ok(!names({ name: '用人造花和仿真植物比较生长' }).includes('数字素养'));
  assert.ok(names(catalogCourse('XK-029')).includes('数字素养'));
  assert.match(engine.buildPlan([plantLife, online]).connection, /没有找到可靠的共同主题/);
  assert.ok(!engine.recommend(plantLife.id, engine.prepare([plantLife, online])).length);
});

test('number sense and puzzle strategies do not imply finance or savings', () => {
  const puzzles = catalogCourse('SX-015');
  const savings = catalogCourse('SX-008');
  const accounting = catalogCourse('SX-009');
  const names = course => engine.extract(course).themes.map(theme => theme.name);
  assert.ok(names(puzzles).includes('数学建模与推理'));
  assert.ok(!names(puzzles).includes('财务与理财'));
  assert.ok(names(savings).includes('财务与理财'));
  assert.ok(names(accounting).includes('财务与理财'));
  assert.deepEqual(engine.recommend(puzzles.id, engine.prepare([puzzles, savings, accounting])), []);
});

test('incidental cleanup does not give a cooking lesson a chores theme', () => {
  const cooking = lessonFixture('cooking', '制作一碗玉米羹', '小学一年级', [
    ['烹饪', '取同量玉米和水，在教师看护下分次熬煮，比较两锅成品的稠度。']
  ]);
  const cleaning = lessonFixture('cleaning', '擦餐桌与家务清洁', '小学一年级', [
    ['清洁', '先清除残渣，再用湿布擦桌，最后用干布收水。']
  ]);
  const names = course => engine.extract(course).themes.map(theme => theme.name);
  assert.ok(names(cooking).includes('食物与营养'));
  assert.ok(!names(cooking).includes('生活劳动'));
  assert.ok(!names({ ...cooking, steps: [...cooking.steps, '最后擦桌面'] }).includes('生活劳动'));
  assert.ok(names(cleaning).includes('生活劳动'));
  assert.deepEqual(engine.recommend(cooking.id, engine.prepare([cooking, cleaning])), []);
});

test('labor across home, school and personal settings shares a theme with an English chores plan', () => {
  const engine = fallbackEngine;
  const labor = chores;
  const english = englishChores;
  assert.equal(engine.extract({ name: labor.name, intro: labor.intro }).themes[0]?.name, '生活劳动');
  assert.ok(engine.recommend(labor.id, engine.prepare([labor, english]))[0]?.themes.includes('生活劳动'));
  assert.match(engine.buildPlan([labor, english]).connection, /以「生活劳动」为共同主题/);
});

test('using historical accounts to teach negative numbers does not suggest a budgeting plan', () => {
  const negative = catalogCourse('SX-052');
  const labor = lessonFixture('school-chores', '学校岗位与个人清洁', '初中六至九年级', [
    ['校园岗位', '分组清洗公共用具，按区域记录整理完成情况。']
  ]);
  for (const course of [negative, labor]) {
    assert.ok(!engine.extract(course).themes.some(theme => theme.name === '财务与理财'));
  }
  assert.equal(engine.extract(negative).themes[0]?.name, '数学建模与推理');
  const library = engine.prepare(catalogRows.map(row => catalogCourse(row[2])));
  assert.ok(!engine.recommend(negative.id, library).some(result => result.id === labor.id));
  const plan = fallbackEngine.buildPlan([negative, labor]);
  assert.match(plan.connection, /没有找到可靠的共同主题/);
  assert.equal(plan.product, undefined);
});

test('a budgeting task is a secondary theme that can drive a shared travel and payment plan', () => {
  const engine = fallbackEngine;
  const travel = catalogCourse('SX-013');
  const themes = engine.extract(travel).themes;
  assert.equal(themes[0]?.name, '城市与社区');
  assert.ok(themes.slice(1).some(theme => theme.name === '财务与理财' && theme.score < themes[0].score));
  assert.notEqual(engine.extract({ name: travel.name, intro: travel.intro }).themes[0]?.name, '财务与理财');
  const library = engine.prepare([travel, payments]);
  assert.ok(engine.recommend(travel.id, library)[0]?.themes.includes('财务与理财'));
  assert.ok(engine.recommend(payments.id, library)[0]?.themes.includes('财务与理财'));
  const plan = engine.buildPlan([travel, payments]);
  assert.match(plan.connection, /以「财务与理财」为共同主题/);
  assert.match(plan.product, /预算/);
});

test('a single rice-growing anchor recommends its main topic, not its closing household task', () => {
  const rice = catalogCourse('LD-030');
  const library = engine.prepare(catalogRows.map(row => catalogCourse(row[2])));
  const themes = engine.extract(rice).themes;
  assert.equal(themes[0]?.name, '植物生态');
  assert.ok(themes.some(theme => theme.name === '生活劳动'));
  const results = engine.recommend(rice.id, library);
  assert.ok(results.length);
  assert.ok(results.every(result => result.themes.includes(result.tagged ? '植物生长与养护' : '植物生态')));
  assert.ok(!results.some(result => catalogCourse(result.id).name === '父母的家务'));
});

test('travel and payment roles use source activities to contribute to their shared budget', () => {
  const engine = fallbackEngine;
  const travel = catalogCourse('SX-013');
  const roles = engine.buildPlan([travel, payments]).phases.flatMap(phase => phase.roles);
  assert.match(roles.find(role => role.id === travel.id).text, /计算门票、交通和餐饮费用/);
  assert.match(roles.find(role => role.id === payments.id).text, /比较在线支付与现金/);
  const noOutline = { ...travel, outline: undefined };
  const fallback = engine.buildPlan([noOutline, payments]).phases.flatMap(phase => phase.roles);
  assert.match(fallback.find(role => role.id === travel.id).text, /按预算排出路线和时间空档/);
});

test('shared grade bands exclude out-of-band outline lessons and catalog steps', () => {
  const engine = fallbackEngine;
  const cooking = catalogCourse('LD-023');
  for (const source of [cooking, { ...cooking, outline: undefined }]) {
    const plan = engine.buildPlan([source, payments]);
    assert.match(plan.gradeNote, /三年级、四年级/);
    const role = plan.phases.flatMap(phase => phase.roles).find(entry => entry.id === source.id);
    assert.doesNotMatch(role.text, /计算(?:食材)?成本|按预算采购/);
    assert.doesNotMatch(role.text, /餐食预算|餐费预算/);
    assert.doesNotMatch(plan.phases[2].task, /《烹饪技能六年进阶》组制作「预算方案」/);
  }
  const older = engine.buildPlan([cooking, { ...payments, grade: '小学五至六年级', outline: undefined }]);
  assert.match(older.phases.flatMap(phase => phase.roles).find(entry => entry.id === cooking.id).text, /计算食材成本/);
});

test('小学活动中的低、中、高年级分别适用于对应的两年', () => {
  const engine = fallbackEngine;
  const base = catalogCourse('SX-004');
  const algorithm = catalogCourse('XK-026');
  const source = { ...base, steps: [], outline: { lessons: [
    ['数据记录', '1课时', '低年级记录花坛数据，中年级记录操场数据，高年级记录校园数据。']
  ] } };
  for (const [grade, place] of [['一至二年级', '花坛'], ['三至四年级', '操场'], ['五至六年级', '校园']]) {
    const plan = engine.buildPlan([source, { ...algorithm, grade, outline: undefined }]);
    const role = plan.phases.flatMap(phase => phase.roles).find(entry => entry.id === base.id);
    assert.ok(role.text.includes('记录' + place + '数据'), role.text);
    assert.equal((role.text.match(/记录(?:花坛|操场|校园)数据/g) || []).length, 1);
  }
});

test('sixth-grade museum fusion uses the upper-primary activity, not middle-primary painting', () => {
  const plan = engine.buildPlan(['ZH-005', 'YS-011'].map(catalogCourse));
  assert.match(plan.gradeNote, /共同适用年级：六年级/);
  const roles = plan.phases.flatMap(phase => phase.roles).filter(role => role.id === 'ZH-005').map(role => role.text).join(' ');
  assert.match(roles, /采访长辈拍口述史微视频|策划线上家乡文化数字博物馆/);
  assert.doesNotMatch(roles, /水墨、水彩、漫画|录制童谣有声绘本/);
});

test('lesson titles, timing fields and inline tags support primary grade bands without treating school-term timing as a band', () => {
  const engine = fallbackEngine;
  const base = catalogCourse('SX-004');
  const companion = { ...catalogCourse('XK-026'), outline: undefined };
  function work(grade, lesson) {
    const source = { ...base, grade: '小学', steps: [], outline: { lessons: [lesson] } };
    return engine.buildPlan([source, { ...companion, grade }]).phases.flatMap(phase => phase.roles)
      .filter(role => role.id === source.id).map(role => role.text).join(' ');
  }
  for (const [tag, yes, no] of [['低段', '二', '三'], ['中段', '三', '六'], ['高段末', '六', '四'],
    ['低中学段', '四', '五'], ['中高年段', '五', '二'], ['小学中学段', '四', '一'],
    ['三四年级起', '六', '二'], ['三年级之后', '四', '三']]) {
    for (const lesson of [[tag + '：数据任务', '1课时', '测量花坛数据'],
      ['数据任务', tag, '测量花坛数据'], ['数据任务', '1课时', tag + '测量花坛数据']]) {
      assert.match(work('小学' + yes + '年级', lesson), /测量花坛数据/, tag);
      assert.doesNotMatch(work('小学' + no + '年级', lesson), /测量花坛数据/, tag);
    }
  }
  assert.match(work('小学六年级', ['数据任务', '学期中段', '测量花坛数据']), /测量花坛数据/);
  assert.doesNotMatch(work('小学六年级', ['数据任务', '初中阶段1次', '测量花坛数据']), /测量花坛数据/);
  assert.match(work('小学六年级', ['数据任务', '各学段', '低段测量花坛数据，中段测量操场数据；高段测量走廊数据。']), /测量走廊数据/);
  assert.doesNotMatch(work('小学六年级', ['数据任务', '各学段', '低段测量花坛数据，中段测量操场数据；高段测量走廊数据。']), /测量花坛数据|测量操场数据/);
});

test('bird monitoring collects observations before charting and evidence sharing', () => {
  const engine = fallbackEngine;
  const bird = catalogCourse('KX-014');
  const analysis = lessonFixture('bird-data', '鸟类观察数据与统计图', '小学五至六年级', [
    ['数据分析', '数出每种鸟类的观察次数，将分类记录绘成统计图。']
  ], { subject: '数学' });
  const { phases } = engine.buildPlan([bird, analysis]);
  const [intro, enquiry, production, showcase] = phases;
  assert.ok(!intro.roles.some(role => role.id === bird.id));
  assert.match(enquiry.roles.find(role => role.id === bird.id)?.text || '', /沿样线行走.*记录看到的鸟类/);
  assert.match(production.roles.find(role => role.id === analysis.id)?.text || '', /分类|统计图/);
  assert.match(production.task, /分类计数表|统计图/);
  assert.match(showcase.roles.find(role => role.id === bird.id)?.text || '', /上传公共数据库/);
  assert.doesNotMatch(production.task, /展示与反馈记录/);
});

test('farm harvest is weighed and counted before building the dashboard', () => {
  const farm = catalogCourse('LD-025');
  const { phases } = engine.buildPlan([farm, catalogCourse('XK-026')]);
  assert.match(phases[1].roles.find(role => role.id === farm.id)?.text || '', /称重，统计产量/);
  assert.doesNotMatch(phases[3].roles.map(role => role.text).join(' '), /称重|统计产量/);
});

test('the measurement and algorithm dashboard assigns chart-making in production', () => {
  const engine = fallbackEngine;
  const measurement = catalogCourse('SX-004');
  const algorithm = catalogCourse('XK-026');
  const { phases } = engine.buildPlan([measurement, algorithm]);
  assert.match(phases[1].roles.find(role => role.id === measurement.id)?.text || '', /测量并记录/);
  assert.doesNotMatch(phases[1].roles.map(role => role.text).join(' '), /交付统计图/);
  assert.match(phases[2].task, /《[^》]+》组把可比较的数据绘制成统计图，制作「数据看板」/);
  assert.match(phases[2].task, /《[^》]+》组根据证据写出一条建议，制作「建议卡」/);
});

test('data storytelling contributes an actual temperature record and a story, not a phantom chart', () => {
  const engine = fallbackEngine;
  const {phases} = engine.buildPlan(['XK-033', 'SX-004'].map(catalogCourse));
  const roles = phases.flatMap(phase => phase.roles).filter(role => role.id === 'XK-033').map(role => role.text).join('\n');
  assert.match(roles, /测出温度.*交付观察或调查记录/);
  assert.match(roles, /讲一个短故事.*交付短故事/);
  assert.doesNotMatch(phases[2].task, /再将「[^」]*对比图表/);
});

test('recommended pairs across 50 catalog anchors produce evidence before assembly and assign every product component', () => {
  const library = engine.prepare([...allRows.keys()].map(catalogCourse));
  const byId = new Map(library.map(({ course }) => [course.id, course]));
  const floors = [...new Set(library.map(({ course }) => course.floor))];
  const anchors = floors.flatMap((floor, i) => {
    const candidates = library.filter(({ course }) => course.floor === floor && engine.recommend(course.id, library).length >= 3);
    const count = Math.floor(50 / floors.length) + Number(i < 50 % floors.length);
    return Array.from({ length: count }, (_, n) => candidates[Math.floor(n * candidates.length / count)]);
  });
  assert.equal(new Set(anchors.map(({ course }) => course.id)).size, 50);
  let pairs = 0;
  for (const { course } of anchors) {
    for (const match of engine.recommend(course.id, library)) {
      const companion = byId.get(match.id);
      const pair = course.id + ' + ' + companion.id;
      const plan = engine.buildPlan([course, companion]);
      const { product, productComponents, phases } = plan;
      if (match.handoff) {
        assertPlanDependencies(plan, pair);
        assert.ok(phases[2].roles.some(role => role.output === product && role.requiresInput?.length), pair);
        pairs += 1;
        continue;
      }
      const inputs = /再将「([^」]+)」/.exec(phases[2].task)?.[1];
      assert.ok(inputs, pair);
      const producerRoles = phases.slice(0, 3).flatMap(phase => phase.roles);
      if (inputs === '探究阶段的证据') {
        assert.match(phases[1].task, /每组挑出一条.*证据/, pair);
      } else {
        for (const input of inputs.split('、')) {
          assert.ok(producerRoles.some(role => role.text.includes('交付' + input + '。')), pair + ': ' + input);
        }
      }
      const assignments = phases[2].steps.filter(step => productComponents.includes(step.output));
      assert.deepEqual(assignments.map(step => step.output), productComponents, pair);
      for (const {text} of assignments) {
        const owner = [course.name, companion.name].find(name => text.startsWith('《' + name + '》组'));
        assert.ok(phases.some(phase => phase.roles.some(role => role.text.startsWith('《' + owner + '》'))),
          pair + ': ' + owner);
      }
      assert.ok(phases[3].task.includes('展示「' + product + '」'), pair);
      pairs += 1;
    }
  }
  assert.equal(pairs, 150);
});

test('a shared topic containing a conjunction still produces one comparison record', () => {
  const courses = ['JX-132', 'YW-099'].map(catalogCourse);
  const plan = engine.buildPlan(courses);
  const product = '诗词与古文课次对照记录';
  assert.equal(plan.product, product);
  assert.deepEqual(plan.productComponents, [product]);
  assert.deepEqual(plan.phases[2].steps.map(step => step.output), [product]);
  assertPlanDependencies(plan, courses.map(course => course.id).join('/'));
});

test('tag quotes can end with a full stop removed from student tasks', () => {
  const courses = ['XL-229', 'DY-083'].map(catalogCourse);
  const [match] = engine.recommend(courses[0].id, engine.prepare(courses));
  assert.equal(match.id, courses[1].id);
  assert.deepEqual(match.grades, [10]);
});

test('a tag quote can span eligible clauses but not lessons or ineligible tasks', () => {
  const [course, partner] = ['YY-143', 'YY-109'].map(catalogCourse);
  const quote = tags.items[course.id].core[0].text;
  const [first, second] = quote.split('；');
  const recommend = (...activities) => engine.recommend(course.id, engine.prepare([
    { ...course, outline: { ...course.outline, lessons: activities.map(activity => ['活动', '1课时', activity]) } },
    partner
  ]));
  const [match] = recommend(first + ';' + second);
  assert.equal(match.id, partner.id);
  assert.deepEqual(match.grades, [8]);
  assert.ok([first, second].every(part => match.evidence[0].some(task => task.text.includes(part))));
  assert.deepEqual(recommend(first, second), []);
  assert.deepEqual(recommend(first + '；教师演示；' + second), []);
  assert.deepEqual(recommend(first + '；七年级：' + second), []);
});

test('a modeling course matches its modeling lesson, not unrelated divisibility reasoning', () => {
  const survey = catalogCourse('SX-007');
  const reasoning = catalogCourse('SX-048');
  const modeling = catalogCourse('SX-090');
  const library = engine.prepare([survey, reasoning, modeling]);
  assert.deepEqual(engine.recommend(survey.id, library).map(({id, themes}) => ({id, themes})), [
    {id: modeling.id, themes: ['代数建模']}
  ]);
});

test('catalog recommendations share real extracted themes and keep recognizable topics across all floors', () => {
  const library = engine.prepare(catalogRows.map(row => catalogCourse(row[2])));
  const byId = new Map(library.map(entry => [entry.course.id, entry.features]));
  const anchors = new Map([
    ['YW-004', '阅读与表达'], ['YY-016', '植物生态'],
    ['SX-052', '数学建模与推理'], ['KX-054', '植物生态'],
    ['XK-007', '数字素养'],
    ['TY-004', '定向与导航'], ['YS-010', '艺术创作'],
    ['LD-002', '植物生态'], ['ZH-067', '数据与决策'],
    ['XL-002', '安全与急救'], ['XL-022', '情绪与心理']
  ]);
  for (const { course, features } of library) {
    const { id, name, intro } = course;
    const main = engine.extract({ name, intro }).themes;
    if (main.length) assert.ok(main.some(theme => theme.name === features.themes[0]?.name), id);
    const results = engine.recommend(id, library);
    const ids = results.map(result => result.id);
    assert.ok(ids.length <= 3 && new Set(ids).size === ids.length && !ids.includes(id), id);
    for (const result of results) {
      const companion = byId.get(result.id);
      assert.ok(companion && result.themes.length, id);
      if (result.handoff) continue;
      for (const theme of result.themes) {
        if (result.tagged) {
          assert.ok(tags.items[id].core.some(ref => ref.type === theme), id);
          assert.ok(tags.items[result.id].core.some(ref => ref.type === theme), result.id);
        } else {
          assert.ok(features.themes.some(entry => entry.name === theme), id);
          assert.ok(companion.themes.some(entry => entry.name === theme), result.id);
        }
      }
    }
    if (anchors.has(id)) {
      const topic = anchors.get(id);
      assert.equal(features.themes[0]?.name, topic, id);
      assert.ok(results.some(result => result.tagged || result.themes.includes(topic)), id);
      anchors.delete(id);
    }
  }
  assert.equal(anchors.size, 0, 'sample anchors missing from the catalog');
});

test('grading respects narrower outlines and flags contradictory source ranges', () => {
  const music = catalogCourse('SX-002');
  const math = lessonFixture('grade-nine-math', '二次函数', '初中九年级', [
    ['列式', '列二次函数并说明自变量的取值范围。']
  ]);
  assert.deepEqual(engine.extract(music).grades, [8]);
  assert.match(engine.buildPlan([music, math]).gradeNote, /没有共同适用年级.*不建议合班/);
  const conflict = { ...music, grade: '初中九年级' };
  assert.match(engine.buildPlan([conflict, math]).gradeNote, /年级信息不一致/);
});

test('unrelated courses have no fake learning plan, driving question or default title', () => {
  const plan = engine.buildPlan(['YW-002', 'TY-004'].map(catalogCourse));
  assert.deepEqual(plan.names, []);
  assert.equal(plan.manual, true);
  assert.match(plan.connection, /不建议直接融合/);
  for (const field of ['phases', 'product', 'drivingQuestion']) assert.equal(plan[field], undefined);
  const mixed = engine.buildPlan(['XK-101', 'XL-002', 'SX-010'].map(catalogCourse));
  assert.match(JSON.stringify(mixed), /《样本怎样代表总体》/);
  assert.equal(mixed.product, undefined);
});

test('the full catalog spreads relevant, grade-compatible recommendations and produces pair-specific plans', () => {
  const library = engine.prepare([...allRows.keys()].map(catalogCourse));
  assert.equal(library.length, allRows.size);
  const byId = new Map(library.map(entry => [entry.course.id, entry]));
  const received = new Map();
  const titles = new Set();
  let empty = 0;
  for (const { course, features } of library) {
    const results = engine.recommend(course.id, library);
    if (!results.length) empty++;
    for (const result of results) {
      const other = byId.get(result.id);
      assert.ok(other && course.id !== result.id, course.id);
      assert.ok(result.themes.length && (result.handoff || result.themes.every(name => result.tagged ?
        tags.items[course.id].core.some(ref => ref.type === name) && tags.items[result.id].core.some(ref => ref.type === name) :
        features.themes.some(theme => theme.name === name) && other.features.themes.some(theme => theme.name === name))), course.id);
      received.set(result.id, (received.get(result.id) || 0) + 1);
      const plan = engine.buildPlan([course, other.course]);
      if (features.grades.length && other.features.grades.length && !features.grades.some(grade => other.features.grades.includes(grade))) {
        assert.ok(result.tagged, course.id + '/' + result.id);
        assert.match(plan.gradeNote, /跨年级协作.*不建议合班授课/);
      }
      assert.equal(plan.manual, undefined, course.id + '/' + result.id);
      assertPlanDependencies(plan, course.id + '/' + result.id);
      titles.add(plan.names[0]);
      assert.doesNotMatch(JSON.stringify(plan), /undefined|NaN/, course.id);
      assert.ok(plan.phases.flatMap(phase => phase.roles).some(role => role.id === course.id), course.id);
      assert.ok(plan.phases.flatMap(phase => phase.roles).some(role => role.id === result.id), result.id);
    }
  }
  assert.ok(empty / library.length <= 0.49, empty + ' anchors without suggestions');
  assert.ok(received.size >= 300, received.size + ' unique targets');
  assert.ok(Math.max(...received.values()) < 50);
  assert.ok(titles.size > 30);
  for (const [id, forbidden] of [['XK-101', '安全与急救'], ['XK-107', '校园自治与协作'], ['XK-109', '校园自治与协作'],
    ['SX-018', '艺术创作'], ['LD-050', '植物生态'], ['LD-052', '食物与营养'], ['YY-115', '环境与低碳'], ['KX-037', '艺术创作']]) {
    assert.ok(!engine.recommend(id, library).some(result => result.themes.includes(forbidden)), id);
  }
});

test('background keywords and broad topics do not recommend incompatible source pairs', () => {
  const library = engine.prepare([...allRows.keys()].map(catalogCourse));
  const fallbackLibrary = fallbackEngine.prepare(library.map(entry => entry.course));
  for (const [id, ...others] of [
    ['XK-109', 'XL-145', 'YY-087'], ['YW-002', 'YY-118', 'YY-115', 'ZH-032'],
    ['YY-115', 'YW-044'], ['LD-041', 'LD-023'], ['LD-049', 'ZH-067'],
    ['XL-162', 'DY-015'], ['YS-048', 'ZH-067']
  ]) {
    for (const other of others) {
      if (id === 'XL-162' && other === 'DY-015' && [id, other].every(courseId => tags.items[courseId])) {
        assert.equal(fallbackEngine.buildPlan([catalogCourse(id), catalogCourse(other)]).manual, true, id + '/' + other);
        assert.ok(!fallbackEngine.recommend(id, fallbackLibrary, [], 1000).some(result => result.id === other), id + '/' + other);
        const plan = engine.buildPlan([catalogCourse(id), catalogCourse(other)]);
        assert.match(plan.connection, /学习与时间管理/);
        assert.match(plan.gradeNote, /共同适用年级：高三/);
        continue;
      }
      assert.equal(engine.buildPlan([catalogCourse(id), catalogCourse(other)]).manual, true, id + '/' + other);
      assert.ok(!engine.recommend(id, library, [], 1000).some(result => result.id === other), id + '/' + other);
    }
  }
});

test('lesson grade metadata and performed artifact actions control lesson assignments', () => {
  const engine = fallbackEngine;
  const expression = { ...catalogCourse('YW-004'), id: 'fixture-expression', name: '阅读与表达项目', steps: [], outline: { lessons: [
    ['口头表达', '一二年级', '讲故事，玩拼音和词语游戏。'],
    ['纪念册', '六年级', '写作并合编毕业纪念册。']
  ] } };
  const diary = { ...catalogCourse('YW-026'), name: '种植观察日记与写作' };
  const roles = plan => (plan.phases || []).flatMap(phase => phase.roles).map(role => role.text).join('\n');
  const task = roles(engine.buildPlan([expression, diary]));
  assert.match(task, /毕业纪念册/);
  assert.doesNotMatch(task, /拼音/);
  const laundry = lessonFixture('fixture-laundry', '洗袜子与数据测量', '小学三年级', [
    ['实验', '测量晾晒袜子所用时间并记录数据。', '三年级']
  ]);
  const laundryTasks = roles(engine.buildPlan([laundry, catalogCourse('SX-004')]));
  assert.match(laundryTasks, /晾晒袜子/);
  assert.doesNotMatch(laundryTasks, /食材处理与配方/);
  const art = lessonFixture('art', '绘画与陶泥制作', '小学一至六年级', [
    ['介绍', '介绍绘画、泥塑和摄影模块，学生报名。'],
    ['媒材制作', '学习基本技法，制作一个陶泥小样并绘画。'],
    ['摄影', '练习摄影构图并完成照片。']
  ]);
  const artTasks = roles(engine.buildPlan([art, { id: 'handcraft', name: '陶泥制作与绘画', grade: '小学', steps: ['制作陶泥小样并绘画。'] }]));
  assert.match(artTasks, /学习基本技法|摄影构图/);
  assert.doesNotMatch(artTasks, /介绍绘画、泥塑/);
});

test('provider hook can build on the offline engine and be reset', () => {
  const input = ['YW-026', 'YY-016'].map(catalogCourse);
  try {
    pairEngine.setProvider((courses, fallback) => ({ ...fallback(courses), names: ['新方案'] }));
    assert.deepEqual(pairEngine.generate(input).names, ['新方案']);
    assert.equal(pairEngine.generate([input[0], plant]).connection, engine.unannotatedMessage);
  } finally {
    pairEngine.setProvider(null);
  }
  assert.deepEqual(pairEngine.generate(input), pairEngine.buildPlan(input));
});
