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

test('the final allowed bridge load is still checked for first deformation', () => {
  const {lessons} = catalog.get('KX-004').outline;
  assert.match(lessons[2][2], /每加一片都先查变形和支座滑动，最后一片也查/);
  assert.match(lessons[2][2], /首次可见变形或支座滑动.*当档累计载荷.*到上限且未见变形、未滑动才记到上限未见变形/);
});

test('package impact compares photos from the same numbered cup before and after the drop', () => {
  const plan = engine.generate(['KX-089', 'LD-136'].map(id => catalog.get(id)));
  assert.match(plan.phases[1].task, /编号并在装盒前各拍杯面.*取出同编号杯.*再拍/);
  assert.match(plan.phases[3].task, /逐杯比同一编号跌落前后的照片.*不借抓取照/);
});

test('weather preparation revises the rain field on the same campus station record', () => {
  const {lessons, materials} = catalog.get('KX-012').outline;
  assert.match(lessons[2][2], /本站同日记录抄降雨状态/);
  assert.match(lessons[3][2], /校园站表写原案.*同一地点和日期.*只替换降雨栏/);
  assert.match(materials.join(''), /含降雨状态的校园气象站资料页/);
});

test('daily temperature differences use the shared lesson without scheduling extra measurements', () => {
  const plan = engine.generate(['KX-011', 'XK-038'].map(id => catalog.get(id)));
  assert.match(plan.timingDetail, /第4课次（[^）]+）；.*第1课次（1课时）/);
  assert.doesNotMatch(plan.timingDetail, /第3课次/);
});

test('pepper packaging starts from measured sizes without scheduling the earlier measurement lesson', () => {
  const ids = ['KX-002', 'LD-023'];
  const plan = engine.generate(ids.map(id => catalog.get(id)));
  assert.match(plan.phases[0].task, /已填的果实规格单/);
  assert.match(plan.phases[3].task, /用同尺寸纸模试放和取出/);
  assert.match(plan.timingDetail, /第5课次（25分钟）；.*第3课次（20分钟）$/);
  assert.doesNotMatch(plan.timingDetail, /第4课次/);
});

test('bird monitoring schedules the lesson that produces unconfirmed sightings', () => {
  const plan = engine.generate(['YY-001', 'ZH-091'].map(id => catalog.get(id)));
  assert.equal(plan.timing, '约 105 分钟');
  assert.match(plan.timingDetail, /第1课次（15分钟）；.*第2课次（20分钟）；.*第3课次（25分钟）/);
  assert.match(plan.phases[1].task, /同一段视频.*辨识特征核对重复项与未确认项/);
  assert.match(plan.phases[3].task, /零值、缺测和未确认分列/);
});

test('model UN fusions that use vote records schedule the fifth-session vote', () => {
  const campus = engine.generate(['XL-147', 'YY-001'].map(id => catalog.get(id)));
  assert.equal(campus.timing, '约 110 分钟');
  assert.match(campus.timingDetail, /第5课次（45分钟）；.*第6课次（45分钟）/);
  const community = engine.generate(['YY-001', 'ZH-034'].map(id => catalog.get(id)));
  assert.match(community.timingDetail, /第4课次（45分钟）；.*第5课次（45分钟）/);
  for (const id of ['XL-126', 'XL-131']) {
    const plan = engine.generate([id, 'YY-001'].map(key => catalog.get(key)));
    assert.equal(plan.timing, '约 110 分钟', id);
    assert.match(plan.timingDetail, /第5课次（45分钟）；.*第6课次（45分钟）/, id);
    assert.match(plan.phases.find(phase => phase.title === '探究').task, /第5课.*表决.*归档票决/, id);
  }
  const record = structuredClone(table.items.get('XL-147/YY-001'));
  record.roles[1].additionalLessons = [6, 99];
  assert.ok(engine.pairRecordErrors(record, catalog).includes('YY-001: invalid additional lessons'));
});

test('the pepper diary uses original plant records separately from the packaging drawing', () => {
  const plan = engine.generate(['KX-002', 'YW-026'].map(id => catalog.get(id)));
  const phases = JSON.stringify(plan.phases);
  assert.match(phases, /另按早年种植档案的盆签株号.*两笔株高记录.*交给札记组/);
  assert.match(phases, /缺记录就不报差/);
  assert.doesNotMatch(phases, /展开图附的株号索引/);
});

test('reviewed pairs cite distinct catalog courses and exact eligible lesson fragments at the stated grades', () => {
  for (const [key, record] of table.items) {
    assert.equal(key, table.key(record.roles.map(role => role.id)));
    assert.deepEqual(engine.pairRecordErrors(record, catalog), [], key);
    assert.equal(typeof record.name, 'string', key);
    assert.ok(record.name.trim() && [...record.name].length <= 15, key);
    assert.ok(!record.task.startsWith(record.name), key);
    assert.ok(['intro', 'inquiry', 'showcase'].every(part => record.phaseTasks?.[part]?.trim()), key);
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
  assert.equal(plan.names[0], sample.name);
  assert.ok(plan.drivingQuestion.includes(sample.task));
  assert.ok(plan.connection.includes(sample.task));
  for (const {id, work} of sample.roles) {
    assert.ok(plan.phases.flatMap(phase => phase.roles).some(role =>
      role.id === id && role.text.includes(work) && role.text.includes(sample.task)));
  }
});

test('the wordless hat route collects trial feedback before revising the map and symbols', () => {
  const ids = ['JX-108', 'YS-073'];
  for (const order of [ids, [...ids].reverse()]) {
    const {phases} = engine.generate(order.map(id => catalog.get(id)));
    const [draft, trial, mapRevision, signRevision] = phases.find(phase => phase.title === '制作').roles;
    assert.match(draft.text, /交出校内六站路线底图/);
    assert.match(trial.text, /把不清楚的图标位置交回路线组/);
    assert.match(mapRevision.text, /根据标识组交回的试走标记，修正/);
    assert.match(signRevision.text, /根据同一份试走标记，重做/);
    assert.match(phases.find(phase => phase.title === '展示').task, /从第三站复走/);
  }
});

test('the seasonal menu showcase checks a virtual substitution without assuming real meal changes', () => {
  const {phases} = engine.generate(['LD-020', 'SX-028'].map(id => catalog.get(id)));
  const showcase = phases.find(phase => phase.title === '展示').task;
  assert.match(showcase, /沿原表复算两项限制/);
  assert.match(showcase, /不实际换餐或试吃/);
});

test('the reviewed tree-sampling pair keeps both estimates separate in its shared audit', () => {
  const ids = ['SX-061', 'SX-129'];
  const record = table.items.get(table.key(ids));
  assert.deepEqual(record.grades, [7]);
  assert.deepEqual(record.roles.map(role => role.lesson), [2, 4]);
  for (const order of [ids, [...ids].reverse()]) {
    const plan = engine.generate(order.map(id => catalog.get(id)));
    assert.ok(!plan.manual);
    assert.equal(plan.names[0], '抽样步骤换桌复走');
    assert.equal(plan.timing, '约 31 分钟');
    assert.match(plan.phases.find(phase => phase.title === '探究').task, /记1张数除以抽取张数.*按样本面积占比分别放大/);
    assert.match(plan.phases.find(phase => phase.title === '展示').task, /不查真实名单、学号，不访问学生，不实地数树/);
  }
});

test('the sugar-cube exhibit treats thirty shakes as cumulative', () => {
  const ids = ['KX-115', 'KX-066'];
  const plan = engine.generate(ids.map(id => catalog.get(id)));
  assert.equal(plan.names[0], '方糖磨损展台');
  const visitorTrial = plan.phases.find(phase => phase.title === '制作').roles.find(role => role.id === 'KX-066');
  assert.match(visitorTrial.text, /摇十次后误以为要再摇三十次.*应再摇二十次、累计三十次/);
});

test('an unreviewed poetry pair stays manual in both selection orders', () => {
  const ids = ['YW-012', 'YW-027'];
  const key = table.key(ids);
  assert.ok(!table.items.has(key));
  assert.ok(!require('../scripts/fusion-reviewed-keys.json').includes(key));
  for (const order of [ids, [...ids].reverse()]) {
    const plan = engine.generate(order.map(id => catalog.get(id)));
    assert.equal(plan.connection, engine.noReviewedCombination);
    assert.equal(plan.manual, true);
    assert.equal(plan.phases, undefined);
  }
});

test('reviewed roles can complete their work after a partner hands results back', () => {
  const plan = engine.generate(['YS-043', 'ZH-062'].map(id => catalog.get(id)));
  const production = plan.phases.find(phase => phase.title === '制作');
  assert.deepEqual(production.roles.map(role => role.id), ['YS-043', 'ZH-062', 'YS-043']);
  assert.match(production.roles[0].text.split('」，').at(-1), /交同一通道的实测、角色动线和两版改图/);
  assert.match(production.roles[1].text.split('」，').at(-1), /交接边展开图和用料支撑记录，比较两种材料/);
  assert.match(production.roles[1].text, /无同版打印实物时交带尺照片，仅核净宽、开口与边距/);
  assert.match(production.roles[2].text.split('」，').at(-1), /收到纸模与打印件对照记录后.*同一套角色卡复走/);
});

test('photo-only model previews check dimensions without requiring printed samples or reporting support', () => {
  const preview = id => engine.generate([id, 'ZH-062'].map(key => catalog.get(key))).phases;
  const card = preview('YS-042');
  assert.match(card.find(phase => phase.title === '导入').task, /打印实物还是|打印实物或同版带尺照片/);
  assert.match(card.find(phase => phase.title === '探究').task, /实物比较时.*未发实物便从附标尺的图上读取开口和外尺寸/);
  assert.match(card.find(phase => phase.title === '展示').task, /照片组只报可读尺寸，支撑记未测/);
  const corridor = preview('YS-043');
  assert.match(corridor.find(phase => phase.title === '展示').task, /有同版实物就报.*接缝下沉；只有同版带尺照片则报.*支撑未测/);
});

test('the seasonal crop preview leaves a gap when its harvest slip is missing', () => {
  const plan = engine.generate(['LD-027', 'ZH-002'].map(id => catalog.get(id)));
  assert.match(plan.phases.find(phase => phase.title === '探究').task, /有签才填批号、重量及采收日；找不到就写缺记录/);
  assert.match(plan.phases.find(phase => phase.title === '展示').task, /有签就核批号和日期；无签检查缺记录标记/);
  assert.doesNotMatch(JSON.stringify(plan.phases), /未采收/);
});

test('incremental fusion plans prepare or collect evidence before asking students to use it', () => {
  const cases = [
    {ids: ['KX-150', 'XK-051'], inquiry: /用教师发的完整图和缺角图练习/, showcase: /用样本表核对.*候选首位的标注图/},
    {ids: ['KX-151', 'YY-040'], inquiry: /表面不再见积水即停表并记录用时.*满两分钟仍见积水就停表记为「仍有积水」.*侧漏另记.*近旁初始干湿相同的新位置复测.*对照两次记录/, showcase: /点位找回原表/},
    {ids: ['LD-142', 'SX-009'], inquiry: /在空白表单上.*标出.*栏位/, production: /模拟交易并逐笔记录.*按货号逐笔核对销售记录.*期初件数减去记录的售出件数.*对照实盘期末件数.*漏记.*再.*复算/, showcase: /用定价单与库存表复算/},
    {ids: ['SX-027', 'TY-132'], inquiry: /草图上标出.*约定.*怎样记起止时刻和迟换/, production: /记实际起止时刻和暂停或迟换/, showcase: /对照纸人试走记录和场上计时单/},
    {ids: ['KX-018', 'ZH-138'], inquiry: /在空白复做单上对齐长度档位/, production: /在两处逐档记录/, showcase: /按相同伸出长度对照两处记录/},
    {ids: ['KX-023', 'ZH-138'], inquiry: /在空白反馈条上分设.*两栏/, production: /分记找不到展品和按卡试做卡住的位置/, showcase: /同一访客的反馈条区分/},
    {ids: ['YS-020', 'ZH-138'], inquiry: /约定试走时在哪里记/, production: /记录找错或停顿的具体位置/, showcase: /对照改前改后局部图和匿名停顿记录/}
  ];
  for (const {ids, inquiry, production, showcase} of cases) {
    const {phases} = engine.generate(ids.map(id => catalog.get(id)));
    assert.deepEqual(phases.map(phase => phase.title), ['导入', '探究', '制作', '展示'], ids.join('/'));
    assert.match(phases[1].task, inquiry);
    if (production) assert.ok(phases[2].roles.some(role => production.test(role.text)), ids.join('/'));
    assert.match(phases[3].task, showcase);
  }
});

test('the new exhibit previews retain the fixed balance test and accessible route retest', () => {
  const preview = id => engine.generate([id, 'ZH-138'].map(key => catalog.get(key))).phases;
  const balance = preview('KX-023');
  assert.match(balance[0].task, /不换教具或材料/);
  assert.match(balance[1].task, /支撑线上放稳三秒/);
  assert.match(balance[3].task, /没参加首轮的人.*改动线.*首次停靠编号验收/);
  assert.match(balance[3].task, /改指令.*支撑线上稳三秒验收/);

  const route = preview('YS-020');
  const {timingDetail} = engine.generate(['YS-020', 'ZH-138'].map(id => catalog.get(id)));
  assert.match(timingDetail, /第3课次（学期中段）；.*第4课次（[^）]+）；.*第5课次（[^）]+）/);
  assert.match(route[0].task, /不由学生登高或操作扶梯/);
  assert.match(route[1].task, /两处决策点.*保持展品、路线和另一处提示不变/);
  assert.match(route[2].roles.find(role => role.id === 'ZH-138').text, /两名陌生访客.*一位新访客复走/);
});

test('reviewed timing preserves both source slots and authored phases are never synthesized', () => {
  const ids = ['KX-001', 'ZH-053'];
  const key = table.key(ids);
  const record = table.items.get(key);
  const plan = engine.generate(ids.map(id => catalog.get(id)));
  assert.equal(plan.timing, '每个节气；4 课时');
  assert.match(plan.timingDetail, /课次（每个节气）；.*课次（4课时）/);
  assert.deepEqual(plan.phases.map(phase => phase.title), ['导入', '探究', '制作', '展示']);
  assert.equal(plan.phases[0].task, record.phaseTasks.intro);
  assert.equal(plan.phases[1].task, record.phaseTasks.inquiry);
  assert.equal(plan.phases[3].task, record.phaseTasks.showcase);
  assert.equal(plan.hours, undefined);
  assert.equal(engine.generate(['XK-116', 'XK-119'].map(id => catalog.get(id))).timing, '约 45 分钟');
  const samplePlan = engine.generate(sampleCourses);
  assert.equal(samplePlan.timing, '1 课时；1 课时；1 课时；1 课时；另一门未注明');
  assert.match(samplePlan.timingDetail, /课前持续.*1课时/);
  const {phaseTasks, ...withoutPhases} = record;
  const context = vm.createContext({window: {
    COURSE_MARKET_FUSION_TAGS: require('../assets/fusion-tags.js'),
    COURSE_MARKET_FUSION_PAIRS: {...table, items: new Map([[key, withoutPhases]])},
  }});
  vm.runInContext(fs.readFileSync('assets/fusion-engine.js', 'utf8'), context);
  const fallbackPlan = context.window.FusionEngine.generate(ids.map(id => catalog.get(id)));
  assert.deepEqual(Array.from(fallbackPlan.phases, phase => phase.title), ['制作']);
});

test('timing never invents an unspecified duration or adds incompatible units', () => {
  const route = engine.generate(['TY-004', 'TY-005'].map(id => catalog.get(id)));
  assert.equal(route.timing, '原文未注明时长');
  assert.match(route.timingDetail, /第1课次（原文未注明时长）；《定向越野入门单元》第2课次（第3周）/);
  const timing = '《甲》第2课次（20分钟）；《乙》第2课次（1课时）';
  assert.deepEqual(engine.planTiming({timing}), {summary: '20 分钟；1 课时', detail: timing});
  assert.equal(engine.planTiming({timing: '《甲》第1课次（第6周）；《乙》第1课次（学年末）'}).summary, '原文未注明时长');
  assert.equal(engine.planTiming({timing: '《甲》第1课次（每学年末）；《乙》第1课次（每学年约10个）'}).summary, '原文未注明时长');
});

test('the seasonal menu plan uses the same serving size and separates preference from nutrition', () => {
  const record = table.items.get('LD-020/SX-028');
  assert.match(record.task, /虚构午餐.*同一份量/);
  assert.match(record.phaseTasks.intro, /定份量和预算/);
  assert.match(record.phaseTasks.inquiry, /只换一项.*重算总数.*不(?:把[^。]*)?当成营养数据/);
  assert.match(record.roles.find(role => role.id === 'LD-020').work, /时令替换菜单和可购材料出处/);
  assert.match(record.roles.find(role => role.id === 'SX-028').work, /按相同份量复算营养及成本/);
});

test('timing preserves before-class and after-class periods without converting them to lesson hours', () => {
  for (const period of ['课后21天', '课前两个月', '课外约一周']) {
    const timing = '《甲》第1课次（' + period + '）；《乙》第1课次（课内）';
    assert.deepEqual(engine.planTiming({timing}), {summary: period + '；另一门未注明', detail: timing});
  }
});

test('replacements move a same-topic reviewed partner ahead of alphabetical matches', () => {
  const anchor = 'KX-011', replaced = 'SX-012';
  const selected = [anchor, replaced];
  const comparison = new Set([...selected, 'SX-038', 'SX-042']);
  const comparisonLibrary = library.filter(({course}) => comparison.has(course.id));
  const suggested = engine.recommend(anchor, comparisonLibrary, selected, 1, [], replaced);
  assert.equal(suggested[0].id, 'SX-042');
  assert.ok(table.items.has(table.key([anchor, suggested[0].id])));
});

test('replacement slots keep the original shared grade before preferring subject matches', () => {
  const anchor = 'KX-011', replaced = 'SX-027';
  const selected = [anchor, replaced];
  assert.equal(engine.generate(selected.map(id => catalog.get(id)), library).manual, true);
  const results = engine.recommend(anchor, library, selected, 2, [], replaced);
  assert.deepEqual(results.map(row => row.id), ['SX-042', 'SX-038']);
  assert.ok(results.every(row => row.grades.includes(6)));
  const fallback = engine.recommend(anchor, library, [...selected, 'SX-042', 'SX-038', 'YY-040'], 2, [], replaced);
  assert.deepEqual(fallback.map(row => row.id), ['XK-038', 'XK-033']);
  assert.ok(fallback.every(row => !row.grades.includes(6)));
});

test('a replacement prefers reviewed mathematics partners for a mathematics course', () => {
  const anchor = 'SX-061', replaced = 'SX-128';
  const selected = [anchor, replaced];
  const results = engine.recommend(anchor, library, selected, 4, [], replaced);
  assert.deepEqual(results.map(row => row.id), ['SX-010', 'SX-129']);
  assert.ok(results.every(row => table.items.has(table.key([anchor, row.id]))));
  assert.equal(engine.generate(selected.map(id => catalog.get(id))).manual, true);
});

test('reassessed proposals use concrete artifacts and hand off feedback before revision', () => {
  const planFor = ids => {
    assert.ok(require('../scripts/fusion-reviewed-keys.json').includes(table.key(ids)));
    return engine.generate(ids.map(id => catalog.get(id)));
  };
  const uniforms = planFor(['LD-123', 'XL-238']);
  assert.match(uniforms.phases.find(p => p.title === '探究').task, /同一张尺寸卡.*归位区.*重新加入/);
  assert.match(uniforms.phases.at(-1).task, /两次走图记录/);
  const poster = planFor(['ZH-102', 'XL-241']);
  const essay = planFor(['YY-028', 'YY-173']);
  for (const [plan, ids, handoff, revision] of [
    [poster, ['ZH-102', 'XL-241', 'ZH-102'], /把记录交回海报组/, /根据主持组的试读记录/],
    [essay, ['YY-028', 'YY-173', 'YY-028'], /圈一处误处交回写稿组/, /按听图组交回的错位标记/]
  ]) {
    const roles = plan.phases.find(p => p.title === '制作').roles;
    assert.deepEqual(roles.map(role => role.id), ids);
    assert.match(roles[1].text, handoff);
    assert.match(roles[2].text, revision);
  }
});

test('recommendations favor courses focused on the anchor topic without creating new pairings', () => {
  assert.equal(engine.recommend('LD-029', library, [], 1)[0].id, 'LD-139');
  assert.equal(engine.recommend('KX-017', library, [], 1)[0].id, 'XK-001');
  assert.deepEqual(engine.recommend('XK-107', library).map(rec => rec.id), ['JX-107']);
});

test('the story group revises its route after receiving trial feedback', () => {
  const plan = engine.generate(['JX-108', 'YS-073'].map(id => catalog.get(id)));
  const {roles} = plan.phases.find(phase => phase.title === '制作');
  assert.deepEqual(roles.map(role => role.id), ['JX-108', 'YS-073', 'JX-108', 'YS-073']);
  assert.match(roles[2].text.split('」，').at(-1), /根据标识组交回的试走标记，修正/);
});

test('a reviewed but unlisted combination offers table partners without misreporting its review history', () => {
  const ids = ['KX-006', 'KX-039'];
  const key = table.key(ids);
  assert.ok(require('../scripts/fusion-reviewed-keys.json').includes(key));
  assert.ok(!table.items.has(key));
  const plan = engine.generate(ids.map(id => catalog.get(id)));
  assert.equal(plan.manual, true);
  assert.match(plan.connection, /伙伴表里没有这组搭配/);
  assert.doesNotMatch(plan.connection, /尚未经过逐对审核/);
  const replacements = ids.flatMap(id => engine.recommend(id, library, ids).map(other => [id, other.id]));
  assert.ok(replacements.length);
  assert.ok(replacements.every(pair => table.items.has(table.key(pair))));
});

test('recovered pairs have authored phases and withdrawn pairs remain reviewed but unlisted', () => {
  const reviewed = new Set(require('../scripts/fusion-reviewed-keys.json'));
  for (const key of ['XL-018/XL-039', 'KX-001/ZH-053', 'SX-010/SX-061', 'YW-015/YW-063', 'YW-046/YW-061']) {
    const record = table.items.get(key);
    const plan = engine.generate(key.split('/').map(id => catalog.get(id)));
    assert.ok(reviewed.has(key));
    assert.equal(plan.names[0], record.name);
    assert.ok(plan.drivingQuestion.includes(record.task.replace(/[。！？.!?]+$/, '').replace(/[。！？]+/g, '；')));
    assert.deepEqual(Object.keys(record.phaseTasks).sort(), ['inquiry', 'intro', 'showcase']);
    assert.deepEqual(plan.phases.map(phase => phase.title), ['导入', '探究', '制作', '展示']);
  }
  for (const key of ['KX-002/ZH-002', 'LD-029/YY-018', 'XK-017/ZH-086', 'XK-018/ZH-086', 'KX-063/SX-061', 'TY-014/ZH-042']) {
    assert.ok(reviewed.has(key));
    assert.ok(!table.items.has(key));
    assert.equal(engine.generate(key.split('/').map(id => catalog.get(id))).manual, true);
  }
});

test('revised science and statistics pairs preserve their shared conditions', () => {
  const recordFor = key => table.items.get(key);
  assert.match(recordFor('SX-010/SX-061').task, /虚构.*邻座便利样本.*第二班/);
  assert.match(recordFor('KX-018/KX-044').task, /仅当小组选.*第二处同面积/);
  assert.match(recordFor('KX-017/XK-001').task, /查资料能答.*量测的卡退回实验组/);
  assert.match(recordFor('LD-055/YS-015').task, /同一块泡沫版.*木版重测/);
  assert.match(recordFor('KX-011/SX-042').task, /同一周.*缺测分开.*实际观测天数为分母/);
  assert.match(recordFor('KX-039/KX-067').task, /徒手拉与等距节拍引导拉分开重复.*各组内算读数范围/);
});

test('revised model-based pairs use classroom evidence and keep incompatible pairs unlisted', () => {
  const plantBottles = table.items.get('KX-051/KX-066');
  assert.match(plantBottles.task, /只装同种植物.*光照时长/);
  assert.match(plantBottles.phaseTasks.inquiry, /同日期的叶片数、颜色与水位/);
  const nest = table.items.get('LD-056/ZH-062');
  assert.match(nest.task, /纸板巢箱.*不做木版也不安装/);
  const readout = table.items.get('XK-022/YS-042');
  assert.match(readout.task, /虚构数值卡.*未送达不报成光线不足/);
  const reviewed = new Set(require('../scripts/fusion-reviewed-keys.json'));
  for (const key of ['LD-023/ZH-002', 'SX-028/XK-038', 'YW-010/ZH-004']) {
    assert.ok(reviewed.has(key));
    assert.ok(!table.items.has(key));
    assert.equal(engine.generate(key.split('/').map(id => catalog.get(id))).manual, true);
  }
});

test('audit follow-ups preserve reviewed status and carry eligibility conditions into the plan', () => {
  const planting = table.items.get('LD-002/YW-026');
  assert.match(planting.task, /^仅当认养的盆栽已列为语文课种植地里的观察作物时/);
  assert.ok(!table.items.has('LD-029/YS-032'));
  assert.equal(engine.generate(['LD-029', 'YS-032'].map(id => catalog.get(id))).manual, true);

  const key = 'YS-011/ZH-035';
  const reviewed = require('../scripts/fusion-reviewed-keys.json');
  assert.ok(reviewed.includes('LD-029/YS-032'));
  assert.ok(reviewed.includes(key));
  assert.ok(reviewed.includes('KX-006/KX-039'));
  assert.ok(!table.items.has('KX-006/KX-039'));
  const record = table.items.get(key);
  assert.deepEqual(record.grades, [8]);
  const plan = engine.generate(key.split('/').map(id => catalog.get(id)));
  assert.equal(plan.names[0], record.name);
  assert.match(plan.connection, /十五小时内伙伴确认.*伙伴验收.*获准素材/);
  assert.match(plan.phases.find(phase => phase.title === '展示').task, /沿日志与验收回查.*仍未改变/);
  assert.match(plan.phases.find(phase => phase.title === '制作').roles.at(-1).text,
    /明确获准公开.*经教师审阅的匿名摘要.*不公开原始过程日志/);
});

test('fruit photo comparisons and information checks do not claim a cause', () => {
  const plan = engine.generate(['KX-019', 'XK-001'].map(id => catalog.get(id)));
  assert.equal(plan.manual, undefined);
  assert.match(plan.phases.find(phase => phase.title === '探究').task, /同网格记斑点.*查出处/);
  assert.match(plan.phases.find(phase => phase.title === '展示').task, /可见比较和资料说法分开/);
  assert.match(plan.phases.find(phase => phase.title === '制作').roles[1].text, /出处和未证因果/);
});

test('the mangrove calendar admits only dated, located and tide-labelled backup photos', () => {
  const plan = engine.generate(['KX-028', 'ZH-053'].map(id => catalog.get(id)));
  assert.equal(plan.manual, undefined);
  assert.match(plan.phases.find(phase => phase.title === '探究').task, /备图必须标明拍摄日期、地点和潮时，缺一项就不纳入物候对照/);
  assert.match(plan.phases.find(phase => phase.title === '展示').task, /没有合格记录就留空.*不把缺测写成未见/);
});

test('the protective sleeve is measured and tested on one pop-up page', () => {
  const plan = engine.generate(['LD-055', 'YY-027'].map(id => catalog.get(id)));
  assert.equal(plan.manual, undefined);
  assert.match(plan.phases.find(phase => phase.title === '探究').task, /单页的长、宽、厚和开口留量.*纸样试装/);
  assert.match(plan.phases.find(phase => phase.title === '展示').task, /取出同一张立体页.*按试取卡点修订/);
  assert.doesNotMatch(JSON.stringify(plan), /立体书|最厚一页/);
});

test('the weather fit starts with two public stations and excludes missing dates', () => {
  const plan = engine.generate(['SX-007', 'XK-018'].map(id => catalog.get(id)));
  assert.equal(plan.manual, undefined);
  assert.match(plan.connection, /两处公开气象站的同月温度数据/);
  assert.match(plan.phases.find(phase => phase.title === '探究').task, /同日、同观测时段的有效读数配对，时段不一致或不明不入表，末三天另封.*提交拟合式后再揭封，留出日有缺测就不算误差/);
  const weatherRole = plan.phases.find(phase => phase.title === '制作').roles.find(role => role.id === 'XK-018');
  assert.match(weatherRole.text, /交两处公开气象站同月的温度配对表/);
  assert.match(weatherRole.text, /逐对写明两站共有的观测时段/);
  assert.doesNotMatch(weatherRole.text.split('：').at(-1), /校际|本校气温/);
});

test('the cord-weaving fusion produces a merge record separate from the blind-test instructions', () => {
  const plan = engine.generate(['LD-085', 'XK-109'].map(id => catalog.get(id)));
  const versionRole = plan.phases.find(phase => phase.title === '制作').roles.find(role => role.id === 'XK-109');
  assert.match(versionRole.text, /保存原句与两支改法.*记下保留或舍弃哪几个词及理由.*保存合并记录；只把定稿交给第三组盲读/);
  assert.match(plan.phases.find(phase => phase.title === '展示').task, /将回执附在合并记录后/);
});

test('browser loads the same offline pair batches and does not expose offline ranking', () => {
  const context = vm.createContext({window: {}, self: {addEventListener() {}}});
  const html = fs.readFileSync('index.html', 'utf8');
  const sw = fs.readFileSync('sw.js', 'utf8');
  const assets = Array.from(html.matchAll(/src="((\.\/assets\/(?:catalog-overrides|rewrites\/batch-[a-z0-9-]+|fusion-(?:tags|pairs|engine)(?:\/(?:batch-\d+|pairs-(?:0[1-9]|[1-9]\d)))?)\.js)\?v=[^"]+)"/g));
  const scripts = assets.map(match => match[2]);
  assert.ok(scripts.includes('./assets/fusion-pairs.js'));
  const pairScripts = scripts.filter(file => file.startsWith('./assets/fusion-pairs/'));
  assert.deepEqual(pairScripts.map(file => file.split('/').at(-1)).sort(),
    fs.readdirSync('assets/fusion-pairs').filter(file => /^(?:batch-\d+|pairs-(?:0[1-9]|[1-9]\d))\.js$/.test(file)).sort());
  vm.runInContext(sw, context);
  const precache = [...vm.runInContext('APP_SHELL', context)];
  assert.deepEqual(precache.filter(url => url.startsWith('./assets/fusion-pairs/')).sort(),
    assets.map(match => match[1]).filter(url => url.startsWith('./assets/fusion-pairs/')).sort());
  for (const [, url, file] of assets) {
    assert.ok(precache.includes(url), url);
    vm.runInContext(fs.readFileSync(file, 'utf8'), context);
  }
  const browserPairs = context.window.COURSE_MARKET_FUSION_PAIRS.items;
  assert.deepEqual([...browserPairs.keys()].sort(), [...table.items.keys()].sort());
  assert.equal(JSON.stringify([...browserPairs].sort()), JSON.stringify([...table.items].sort()));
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
  for (const file of fs.readdirSync('assets/fusion-pairs')) {
    if (/^pairs-\d{2}\.js$/.test(file)) {
      assert.equal(context.isShelfRequest({mode: 'cors'}, new URL('https://example.test/assets/fusion-pairs/' + file)), true, file);
    }
  }
  assert.equal(context.isShelfRequest({mode: 'cors'}, new URL('https://example.test/pairs-01-rejected.json')), false);
  assert.equal(context.isShelfRequest({mode: 'cors'}, new URL('https://example.test/assets/fusion-pairs/pairs-01-rejected.json?v=1')), false);
  assert.ok(vm.runInContext('APP_SHELL.every(asset => !asset.includes("-rejected.json"))', context));
  assert.doesNotMatch(fs.readFileSync('index.html', 'utf8'), /pairs-(?:0[1-9]|[1-9]\d)-rejected\.json/);
  const reviewedFile = 'fusion-reviewed-keys.json';
  assert.doesNotMatch(fs.readFileSync('index.html', 'utf8'), /fusion-reviewed-keys\.json/);
  assert.equal(vm.runInContext('APP_SHELL', context).some(asset => asset.includes(reviewedFile)), false);
  assert.equal(context.isShelfRequest({mode: 'cors'}, new URL('https://example.test/scripts/' + reviewedFile)), false);
});

test('incremental exports contain only new-to-existing candidates or records affected by changed originals', () => {
  const newIds = ['YW-026', 'YY-016'];
  const reviewed = new Set(require('../scripts/fusion-reviewed-keys.json'));
  const listed = candidates(catalog, {newIds, changedIds: ['KX-004']}).packets.flat();
  assert.ok(listed.some(pair => pair.previous));
  assert.ok(listed.some(pair => !pair.previous));
  assert.equal(new Set(listed.map(pair => pair.key)).size, listed.length);
  for (const {ids, key, previous, lessons, reason} of listed) {
    if (previous) assert.ok(ids.includes('KX-004') && table.items.has(key));
    else if (reason === '原文变更，逐对重审') {
      assert.ok(ids.includes('KX-004') && reviewed.has(key));
      assert.ok(!table.items.has(key));
    }
    else {
      assert.equal(ids.filter(id => newIds.includes(id)).length, 1);
      assert.ok(!table.items.has(key));
      assert.ok(!reviewed.has(key));
      assert.ok(lessons.every(group => group.length && group.every(ref => ref.lesson > 0 && ref.text)));
    }
  }
});

test('the reviewed index contains only sorted, unique course pair keys and reopens omitted pairs on source changes', () => {
  const keys = require('../scripts/fusion-reviewed-keys.json');
  assert.deepEqual(keys, [...new Set(keys)].sort());
  const reviewed = new Set(keys);
  for (const key of table.items.keys()) assert.ok(reviewed.has(key), key);
  for (const key of keys) {
    const ids = key.split('/');
    assert.equal(ids.length, 2);
    assert.ok(ids[0] < ids[1] && ids.every(id => catalog.has(id)), key);
  }
  const withdrawn = 'KX-006/KX-039';
  assert.ok(reviewed.has(withdrawn) && !table.items.has(withdrawn));
  assert.ok(!candidates(catalog, {newIds: ['KX-039']}).packets.flat().some(pair => pair.key === withdrawn));
  const oldPairs = candidates(catalog, {newIds: [], changedIds: ['KX-039']}).packets.flat();
  assert.deepEqual(oldPairs.map(pair => pair.key).sort(), keys.filter(key => key.split('/').includes('KX-039')));
  assert.equal(oldPairs.find(pair => pair.key === withdrawn).previous, undefined);
});
