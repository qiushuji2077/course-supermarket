const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const engine = require('../assets/fusion-engine.js');
const tags = require('../assets/fusion-tags.js');
const overrides = require('../assets/catalog-overrides.js');
const authoringEngine = customTags => {
  const mod = { exports: {} };
  vm.compileFunction(fs.readFileSync('assets/fusion-engine.js', 'utf8'), ['module', 'require'])(mod, () => customTags);
  return mod.exports;
};

const context = vm.createContext({ window: {} });
const floors = Array.from({ length: 6 }, (_, i) => 'f' + (i + 1));
for (const file of ['design-catalog', 'forum-catalog', 'outline-catalog',
  ...floors.map(floor => 'outlines/' + floor), ...floors.map(floor => 'expansion/' + floor)]) {
  vm.runInContext(fs.readFileSync('assets/' + file + '.js', 'utf8'), context);
}
const { COURSE_MARKET_CATALOG, COURSE_MARKET_FORUM, COURSE_MARKET_OUTLINES, COURSE_MARKET_EXPANSION } = context.window;
const catalog = new Map(overrides.applyRows(COURSE_MARKET_CATALOG.concat(COURSE_MARKET_FORUM.additions)).map(row => [row[2], [row, overrides.outlines[row[2]] || COURSE_MARKET_OUTLINES.items[row[2]]]]));
for (const [row, outline] of COURSE_MARKET_EXPANSION) {
  for (const effective of overrides.applyRows([row])) catalog.set(row[2], [effective, overrides.outlines[row[2]] || outline]);
}

test('fusion suggestions use a defined vocabulary and publish independently in the browser', () => {
  vm.runInContext(fs.readFileSync('assets/fusion-tags.js', 'utf8'), context);
  for (const name of fs.readdirSync('assets/fusion-tags').filter(name => /^batch-\d+\.js$/.test(name)).sort()) {
    vm.runInContext(fs.readFileSync('assets/fusion-tags/' + name, 'utf8'), context);
  }
  for (const batch of overrides.batches) context.window.COURSE_MARKET_FUSION_TAGS.rewrite(batch);
  assert.equal(JSON.stringify(context.window.COURSE_MARKET_FUSION_TAGS), JSON.stringify(tags));
  assert.match(tags.label, /建议.*未经原校确认/);
  assert.doesNotMatch(JSON.stringify(tags), /推断|可选|https?:|www\.|\.zip|来源学校|评分|TODO|待补/);
  for (const [section, min, max] of [['core', 40, 65], ['outputs', 20, 30], ['skills', 20, 30]]) {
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
  assert.equal(catalog.size, 1260);
  for (const id of ['LD-016', 'YY-016', 'SX-004', 'XK-005', 'ZH-005', 'YS-011', 'YW-049', 'DY-058']) {
    assert.ok(Object.hasOwn(tags.items, id), id);
  }
  for (const [id, entry] of Object.entries(tags.items)) {
    assert.ok(catalog.has(id), id);
    const [[, , , name, stageKeys, , grade], outline] = catalog.get(id);
    const { grades } = engine.extract({ name, grade, stageKeys, outline });
    const forum = entry.source === 'forum';
    assert.deepEqual(Object.keys(entry).sort(), ['core', 'outputs', 'school_only', 'skills', ...(forum ? ['source'] : [])], id);
    if (forum) assert.ok(!outline?.lessons?.length, id);
    const plan = forum ? overrides.applyForumPlan(id, COURSE_MARKET_FORUM.enrichments[id]?.plan) : outline;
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
  const courses = ['ZH-005', 'YS-011', 'YW-049', 'DY-058'].map(course).concat(
    ['YW-067', 'YW-042'].map(id => ({ ...course(id), id: 'fallback-' + id })));
  const library = engine.prepare(courses);
  const [museum, documentary, syllables, emotion, ...untagged] = courses;
  const result = engine.rankCandidates(museum.id, library, [], courses.length).find(rec => rec.id === documentary.id);
  assert.equal(result?.tagged, true);
  assert.deepEqual(result.themes, ['采访与口述史']);
  const plan = engine.buildCandidatePlan([museum, documentary], library);
  assert.match(plan.connection, /未经原校确认.*采访与口述史/);
  assert.match(plan.gradeNote, /共同适用年级：六年级/);
  const roles = plan.phases.flatMap(phase => phase.roles.map(role => role.text)).join('\n');
  assert.match(roles, /采访长辈.*采访提问/s);
  assert.doesNotMatch(roles, /水墨|教师带队/);
  assert.equal(engine.buildPlan([syllables, emotion], library).manual, true);
  assert.ok(!engine.recommend(syllables.id, library).some(rec => rec.id === emotion.id));
  const manual = engine.buildPlan([museum, ...untagged]);
  assert.equal(manual.manual, true);
  assert.equal(manual.phases, undefined);
  assert.equal(manual.connection, '这门课尚未完成融合标注，可以手动组合');
  assert.deepEqual(engine.recommend(untagged[0].id, library), []);
  assert.deepEqual(engine.recommend(museum.id, library, [], 3, [untagged[0].id]), []);
  assert.ok(engine.recommend(museum.id, library, [], courses.length).every(rec => engine.hasAnnotation(rec.id)));
});

test('offline candidate evidence transfers an annotated output to a skill and skips school-only text', () => {
  const ref = (type, lesson) => ({ type, lesson, grades: [5] });
  const fusionTags = { ...tags, items: {
    source: { core: [ref('比例与量感', 1)], outputs: [ref('测量数据表', 1)], skills: [],
      school_only: [{ section: 'lessons', index: 1, text: '教师审核原始材料' }] },
    chart: { source: 'forum', core: [ref('统计与抽样', 1)], outputs: [], skills: [ref('绘制统计图', 1)], school_only: [] }
  } };
  const reviewedEngine = authoringEngine(fusionTags);
  const [source, chart] = [
    { id: 'source', name: '教室物理测量', grade: '小学五年级', outline: { lessons: [
      ['测量温度', '五年级', '教师审核原始材料；用温度计测量并记录数据。']
    ] } },
    { id: 'chart', name: '选图与绘图', grade: '小学五年级', forumSteps: [
      { title: '绘制图表', minutes: '1课时', activity: '根据表格选图，绘制折线图。' }
    ] }
  ];
  const library = reviewedEngine.prepare([source, chart]);
  const [recommendation] = reviewedEngine.rankCandidates(source.id, library);
  assert.ok(recommendation?.tagged && recommendation.handoff);
  const plan = reviewedEngine.buildCandidatePlan([chart, source], library);
  assert.equal(plan.names[0], '测量数据表 → 统计图');
  assert.match(plan.connection, /未经原校确认.*绘制统计图/);
  assert.doesNotMatch(JSON.stringify(plan), /教师审核原始材料/);
  assert.match(plan.phases[2].roles[0].text, /根据表格选图，绘制折线图/);
  assert.equal(reviewedEngine.buildCandidatePlan([source, { ...chart, forumSteps: [] }]).manual, true);
  assert.equal(plan.phases[1].roles[0].output, plan.phases[2].roles[0].requiresInput[0]);
});

test('weather comparisons do not combine with measurements of unrelated quantities', () => {
  const course = id => {
    const [[floor, subject, , name, stageKeys, , grade, , intro, steps], outline] = catalog.get(id);
    return { id, floor, subject, name, stageKeys, grade, intro, steps, outline };
  };
  const [weather, ...others] = ['XK-018', 'SX-068', 'KX-104'].map(course);
  assert.deepEqual(engine.rankCandidates(weather.id, engine.prepare([weather, ...others])), []);
  for (const other of others) assert.equal(engine.buildCandidatePlan([weather, other]).manual, true, other.id);
});

test('recommendations rank overlapping lesson grades before tagged cross-grade alternatives', () => {
  const course = (id, grade, lessonGrade) => ({
    id, name: '校园定向路线与地图朝向', subject: id, grade,
    outline: { lessons: [['读图定向', lessonGrade, '练习地图朝向，完成校园定向路线。']] }
  });
  const anchor = course('anchor', '初中七年级', '七年级');
  const crossGrade = course('cross-grade', '小学三年级', '三年级');
  const otherCrossGrade = course('other-cross-grade', '初中八年级', '八年级');
  const overlapping = course('overlap', '初中七年级', '七年级');
  const items = Object.fromEntries([[anchor.id, 7], [crossGrade.id, 3], [otherCrossGrade.id, 8], [overlapping.id, 7]].map(([id, n]) => [id, {
    core: [{ type: '地图与导航', lesson: 1, grades: [n] }], outputs: [], skills: [], school_only: []
  }]));
  const reviewedEngine = authoringEngine({ ...tags, items });
  const library = reviewedEngine.prepare([anchor, crossGrade, otherCrossGrade, overlapping]);
  const results = reviewedEngine.rankCandidates(anchor.id, library);
  assert.equal(results.length, 3);
  assert.equal(results[0].id, overlapping.id);
  for (const result of results.slice(1)) {
    assert.ok(result.tagged);
    assert.ok(result.details.includes('跨年级协作'));
  }
});
