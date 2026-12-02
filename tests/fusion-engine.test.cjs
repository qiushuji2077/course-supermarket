const { test } = require('node:test');
const assert = require('node:assert/strict');
const engine = require('../assets/fusion-engine.js');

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

test('builds a deterministic project with one role per source and a coherent final product', () => {
  const plan = engine.generate([plant, signs]);
  assert.deepEqual(engine.generate([plant, signs]), plan);
  assert.equal(engine.generate([plant]), null);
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
  const plan = engine.buildPlan([plant, sports]);
  assert.match(plan.gradeNote, /没有共同适用年级/);
  assert.match(plan.connection, /没有明确的共同主题/);
  assert.match(JSON.stringify(plan), /排球/);
  assert.doesNotMatch(JSON.stringify(plan), /推断|推演/);
});

test('recommends complementary courses across subjects, never unrelated or excluded courses', () => {
  const similar = { ...signs, id: 'same', subject: plant.subject, floor: plant.floor };
  const unrelated = { id: 'away', name: '基础篮球', subject: '体育', floor: 'f6', grades: '小学高年级' };
  const distant = { ...signs, id: 'older', grade: '高一至高三' };
  const library = engine.prepare([plant, signs, similar, unrelated, distant]);
  const results = engine.recommend('plant', library);
  assert.deepEqual(results.map(r => r.id), ['signs', 'same', 'older']);
  assert.match(results[0].reason, /共同主题：植物生态.*跨学科.*补充/);
  assert.match(results[2].reason, /适用年级不同/);
  assert.deepEqual(engine.recommend('plant', library, ['signs'], 1).map(r => r.id), ['same']);
});

test('uses a shared product for cross-topic work and keeps psychological material impersonal', () => {
  const emotion = { id: 'emotion', name: '情绪漂流瓶', subject: '心理安全', grade: '小学五年级' };
  const plan = engine.buildPlan([plant, signs, emotion]);
  assert.match(plan.connection, /部分来源没有直接主题关联/);
  assert.match(plan.phases.find(p => p.title === '展示').task, /虚构情境.*不展示个人经历或隐私/);
  assert.match(plan.phases.flatMap(p => p.roles).find(r => r.id === 'emotion').text, /情境与表达卡/);
});

test('provider hook can build on the offline engine and be reset', () => {
  const input = [plant, signs];
  try {
    engine.setProvider((courses, fallback) => ({ ...fallback(courses), names: ['新方案'] }));
    assert.deepEqual(engine.generate(input).names, ['新方案']);
  } finally {
    engine.setProvider(null);
  }
  assert.deepEqual(engine.generate(input), engine.buildPlan(input));
});
