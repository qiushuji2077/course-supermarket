const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const engine = require('../assets/fusion-engine.js');
const tags = require('../assets/fusion-tags.js');

const context = vm.createContext({ window: {} });
const floors = Array.from({ length: 6 }, (_, i) => 'f' + (i + 1));
for (const file of ['design-catalog', 'forum-catalog', 'outline-catalog',
  ...floors.map(floor => 'outlines/' + floor), ...floors.map(floor => 'expansion/' + floor)]) {
  vm.runInContext(fs.readFileSync('assets/' + file + '.js', 'utf8'), context);
}
const { COURSE_MARKET_CATALOG, COURSE_MARKET_FORUM, COURSE_MARKET_OUTLINES, COURSE_MARKET_EXPANSION } = context.window;
const catalog = new Map(COURSE_MARKET_CATALOG.concat(COURSE_MARKET_FORUM.additions).map(row => [row[2], [row, COURSE_MARKET_OUTLINES.items[row[2]]]]));
for (const [row, outline] of COURSE_MARKET_EXPANSION) catalog.set(row[2], [row, outline]);

test('fusion suggestions use a defined vocabulary and publish independently in the browser', () => {
  vm.runInContext(fs.readFileSync('assets/fusion-tags.js', 'utf8'), context);
  for (const name of fs.readdirSync('assets/fusion-tags').filter(name => /^batch-\d+\.js$/.test(name)).sort()) {
    vm.runInContext(fs.readFileSync('assets/fusion-tags/' + name, 'utf8'), context);
  }
  assert.equal(JSON.stringify(context.window.COURSE_MARKET_FUSION_TAGS), JSON.stringify(tags));
  assert.match(tags.label, /建议.*未经原校确认/);
  assert.doesNotMatch(JSON.stringify(tags), /推断/);
  for (const [section, min, max] of [['core', 40, 60], ['outputs', 20, 30], ['skills', 20, 30]]) {
    const values = Object.values(tags[section]);
    assert.ok(values.length >= min && values.length <= max, section);
    assert.equal(new Set(values.map(value => value.definition || value)).size, values.length, section);
    for (const term of values) assert.ok((term.definition || term).trim(), section);
  }
  for (const [type, { accepts, output }] of Object.entries(tags.skills)) {
    assert.ok(accepts.length && accepts.every(input => Object.hasOwn(tags.outputs, input)), type);
    assert.ok(Object.hasOwn(tags.outputs, output), type);
  }
});

test('reviewed fusion entries cite real lessons and use only vocabulary and course grades', () => {
  assert.equal(catalog.size, 1000);
  for (const id of ['LD-016', 'YY-016', 'SX-005', 'XK-005', 'ZH-005', 'YS-011', 'YW-049', 'DY-058']) {
    assert.ok(Object.hasOwn(tags.items, id), id);
  }
  for (const [id, entry] of Object.entries(tags.items)) {
    assert.ok(catalog.has(id), id);
    const [[, , , name, stageKeys, , grade], outline] = catalog.get(id);
    const { grades } = engine.extract({ name, grade, stageKeys, outline });
    const forum = entry.source === 'forum';
    assert.deepEqual(Object.keys(entry).sort(), ['core', 'outputs', 'school_only', 'skills', ...(forum ? ['source'] : [])], id);
    if (forum) assert.ok(!outline?.lessons?.length, id);
    const plan = forum ? COURSE_MARKET_FORUM.enrichments[id]?.plan : outline;
    const lessons = forum ? plan?.steps : plan?.lessons;
    const activity = record => Array.isArray(record) ? record[2] : typeof record === 'object' ? record?.activity : record;
    const core = new Set(entry.core.map(ref => ref.type));
    assert.ok(core.size >= 1 && core.size <= 3, id);
    for (const section of ['core', 'outputs', 'skills']) {
      for (const ref of entry[section]) {
        assert.deepEqual(Object.keys(ref).sort(), ['grades', 'lesson', ...(ref.text ? ['text'] : []), 'type'], id + '/' + section);
        assert.ok(Object.hasOwn(tags[section], ref.type), id + '/' + ref.type);
        assert.ok(Number.isInteger(ref.lesson) && activity(lessons?.[ref.lesson - 1]), id + '/' + ref.lesson);
        if (ref.text) assert.ok(activity(lessons[ref.lesson - 1]).includes(ref.text), id + '/' + ref.lesson);
        assert.ok(ref.grades.length && ref.grades.every(n => grades.includes(n)), id + '/' + ref.lesson);
        assert.deepEqual(ref.grades, [...new Set(ref.grades)].sort((a, b) => a - b), id + '/' + ref.lesson);
      }
    }
    for (const { section, index, text } of entry.school_only) {
      assert.ok(['lessons', 'safety'].includes(section) && Number.isInteger(index), id);
      const record = (section === 'lessons' ? lessons : plan?.safety)?.[index - 1];
      const sourceText = activity(record);
      assert.ok(sourceText && (!text || sourceText.includes(text)), id + '/' + section + '/' + index);
    }
  }
});

test('tagged decisions use reviewed lesson grades and do not fall back to shared words', () => {
  const course = id => {
    const [[floor, subject, , name, stageKeys, , grade, , intro, steps], outline] = catalog.get(id);
    return { id, floor, subject, name, stageKeys, grade, intro, steps, outline };
  };
  const courses = ['ZH-005', 'YS-011', 'YW-049', 'DY-058', 'YW-067', 'YW-042'].map(course);
  const library = engine.prepare(courses);
  const [museum, documentary, syllables, emotion, ...untagged] = courses;
  const result = engine.recommend(museum.id, library, [], courses.length).find(rec => rec.id === documentary.id);
  assert.equal(result?.tagged, true);
  assert.deepEqual(result.themes, ['采访与口述史']);
  const plan = engine.buildPlan([museum, documentary], library);
  assert.match(plan.connection, /未经原校确认.*采访与口述史/);
  assert.match(plan.gradeNote, /共同适用年级：六年级/);
  const roles = plan.phases.flatMap(phase => phase.roles.map(role => role.text)).join('\n');
  assert.match(roles, /采访长辈.*采访提问/s);
  assert.doesNotMatch(roles, /水墨|教师带队/);
  assert.equal(engine.buildPlan([syllables, emotion], library).manual, true);
  assert.ok(!engine.recommend(syllables.id, library).some(rec => rec.id === emotion.id));
  assert.ok(engine.buildPlan(untagged, library).phases);
  assert.ok(engine.recommend(untagged[0].id, library, [], courses.length).some(rec => rec.id === untagged[1].id && !rec.tagged));
});

test('browser engine transfers an annotated output to a skill and skips school-only text', () => {
  const ref = (type, lesson) => ({ type, lesson, grades: [5] });
  const fusionTags = { ...tags, items: {
    source: { core: [ref('比例与量感', 1)], outputs: [ref('测量数据表', 1)], skills: [],
      school_only: [{ section: 'lessons', index: 1, text: '教师审核原始材料' }] },
    chart: { source: 'forum', core: [ref('统计与抽样', 1)], outputs: [], skills: [ref('绘制统计图', 1)], school_only: [] }
  } };
  const browser = { window: { COURSE_MARKET_FUSION_TAGS: fusionTags } };
  vm.runInNewContext(fs.readFileSync('assets/fusion-engine.js', 'utf8'), browser);
  const reviewedEngine = browser.window.FusionEngine;
  const [source, chart] = [
    { id: 'source', name: '教室物理测量', grade: '小学五年级', outline: { lessons: [
      ['测量温度', '五年级', '教师审核原始材料；用温度计测量并记录数据。']
    ] } },
    { id: 'chart', name: '选图与绘图', grade: '小学五年级', forumSteps: [
      { title: '绘制图表', minutes: '1课时', activity: '根据表格选图，绘制折线图。' }
    ] }
  ];
  const library = reviewedEngine.prepare([source, chart]);
  const [recommendation] = reviewedEngine.recommend(source.id, library);
  assert.ok(recommendation?.tagged && recommendation.handoff);
  const plan = reviewedEngine.buildPlan([chart, source], library);
  assert.equal(plan.names[0], '测量数据表 → 统计图');
  assert.match(plan.connection, /未经原校确认.*绘制统计图/);
  assert.doesNotMatch(JSON.stringify(plan), /教师审核原始材料/);
  assert.match(plan.phases[2].roles[0].text, /根据表格选图，绘制折线图/);
  assert.equal(reviewedEngine.buildPlan([source, { ...chart, forumSteps: [] }]).manual, true);
  assert.equal(plan.phases[1].roles[0].output, plan.phases[2].roles[0].requiresInput[0]);
});
