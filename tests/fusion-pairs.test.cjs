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

test('the cooking showcase compares recipe cards without assuming an improved result', () => {
  const {phases} = engine.generate(['LD-023', 'ZH-002'].map(id => catalog.get(id)));
  const production = phases.find(phase => phase.title === '制作');
  assert.match(production.roles[0].text, /交给品鉴组/);
  assert.match(production.roles[1].text, /交回烹饪组/);
  const showcase = phases.find(phase => phase.title === '展示').task;
  assert.match(showcase, /对照初版与修订版配方卡.*下一次试做建议/);
  assert.match(showcase, /不把未复做的配方说成已经改善了口味/);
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
  assert.match(production.roles[0].text.split('」，').at(-1), /交给纸模制作组/);
  assert.match(production.roles[1].text.split('」，').at(-1), /展开为带粘贴边.*成立体纸模型交回展示组/);
  assert.match(production.roles[2].text.split('」，').at(-1), /收到立体纸模型后.*回应实地考察发现的问题/);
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
  assert.equal(samplePlan.timing, '1 课时；另一门未注明');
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

test('the seasonal dish plan budgets before cooking and uses tasting feedback only after cooking', () => {
  const {intro, inquiry, showcase} = table.items.get('LD-023/ZH-002').phaseTasks;
  assert.match(intro, /选定.*一道菜/);
  assert.match(inquiry, /制作前.*总成本.*待成品做好.*才组织品尝和收集意见/);
  const plan = engine.generate(['LD-023', 'ZH-002'].map(id => catalog.get(id)));
  const production = plan.phases.find(phase => phase.title === '制作');
  assert.deepEqual(production.roles.map(role => role.id), ['LD-023', 'ZH-002', 'LD-023']);
  assert.match(production.roles[0].text, /完成制作.*交给品鉴组/);
  assert.match(production.roles[1].text, /组织品鉴会.*交回烹饪组/);
  assert.match(production.roles[2].text, /收到品鉴会.*修订配方单/);
  assert.match(showcase, /首次品鉴会.*下一次试做建议.*不把未复做的配方说成已经改善了口味/);
});

test('timing preserves before-class and after-class periods without converting them to lesson hours', () => {
  for (const period of ['课后21天', '课前两个月', '课外约一周']) {
    const timing = '《甲》第1课次（' + period + '）；《乙》第1课次（课内）';
    assert.deepEqual(engine.planTiming({timing}), {summary: period + '；另一门未注明', detail: timing});
  }
});

test('replacements move a same-topic reviewed partner ahead of alphabetical matches', () => {
  const anchor = 'KX-066', replaced = 'LD-107';
  const selected = [anchor, replaced];
  const comparison = new Set([...selected, 'LD-003', 'SX-015', 'XK-031']);
  const comparisonLibrary = library.filter(({course}) => comparison.has(course.id));
  const suggested = engine.recommend(anchor, comparisonLibrary, selected, 1, [], replaced);
  assert.equal(suggested[0].id, 'SX-015');
  assert.ok(table.items.has(table.key([anchor, suggested[0].id])));
});

test('replacement slots keep the original shared grade before preferring subject matches', () => {
  const anchor = 'KX-066', replaced = 'LD-107';
  const selected = [anchor, replaced];
  assert.equal(engine.generate(selected.map(id => catalog.get(id)), library).manual, true);
  const results = engine.recommend(anchor, library, selected, 2, [], replaced);
  assert.deepEqual(results.map(row => row.id), ['SX-015', 'XK-031']);
  assert.ok(results.every(row => row.grades.includes(3)));
  const fallback = engine.recommend(anchor, library, [...selected, 'SX-015', 'XK-031'], 2, [], replaced);
  assert.deepEqual(fallback.map(row => row.id), ['LD-003', 'LD-115']);
  assert.deepEqual(fallback[1].grades, [5, 6]);
});

test('a replacement prefers reviewed mathematics partners for a mathematics course', () => {
  const anchor = 'SX-061', replaced = 'SX-128';
  const selected = [anchor, replaced];
  const results = engine.recommend(anchor, library, selected, 4, [], replaced);
  assert.deepEqual(results.map(row => row.id), ['SX-010', 'KX-063', 'SX-129']);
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
  for (const key of ['XL-018/XL-039', 'KX-001/ZH-053', 'TY-014/ZH-042', 'YW-015/YW-063', 'YW-046/YW-061']) {
    const record = table.items.get(key);
    const plan = engine.generate(key.split('/').map(id => catalog.get(id)));
    assert.ok(reviewed.has(key));
    assert.equal(plan.names[0], record.name);
    assert.ok(plan.drivingQuestion.includes(record.task.replace(/[。！？.!?]+$/, '').replace(/[。！？]+/g, '；')));
    assert.deepEqual(Object.keys(record.phaseTasks).sort(), ['inquiry', 'intro', 'showcase']);
    assert.deepEqual(plan.phases.map(phase => phase.title), ['导入', '探究', '制作', '展示']);
  }
  for (const key of ['KX-002/ZH-002', 'LD-029/YY-018', 'XK-017/ZH-086', 'XK-018/ZH-086']) {
    assert.ok(reviewed.has(key));
    assert.ok(!table.items.has(key));
    assert.equal(engine.generate(key.split('/').map(id => catalog.get(id))).manual, true);
  }
});

test('audit follow-ups preserve reviewed status and carry eligibility conditions into the plan', () => {
  const planting = table.items.get('LD-002/YW-026');
  assert.match(planting.task, /^仅当认养的盆栽已列为语文课种植地里的观察作物时/);
  assert.deepEqual(table.items.get('LD-029/YS-032').grades, [4]);

  const key = 'YS-011/ZH-035';
  const reviewed = require('../scripts/fusion-reviewed-keys.json');
  assert.ok(reviewed.includes(key));
  assert.ok(reviewed.includes('KX-006/KX-039'));
  assert.ok(!table.items.has('KX-006/KX-039'));
  const record = table.items.get(key);
  assert.deepEqual(record.grades, [8]);
  const plan = engine.generate(key.split('/').map(id => catalog.get(id)));
  assert.equal(plan.names[0], record.name);
  assert.match(plan.connection, /本人明确同意.*只公开获准片段.*匿名摘要/);
  assert.match(plan.phases.find(phase => phase.title === '展示').task, /匿名摘要/);
});

test('browser loads the same offline pair batches and does not expose offline ranking', () => {
  const context = vm.createContext({window: {}, self: {addEventListener() {}}});
  const html = fs.readFileSync('index.html', 'utf8');
  const sw = fs.readFileSync('sw.js', 'utf8');
  const assets = Array.from(html.matchAll(/src="((\.\/assets\/fusion-(?:tags|pairs|engine)(?:\/(?:batch-\d+|pairs-(?:0[1-9]|[1-9]\d)))?\.js)\?v=[^"]+)"/g));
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
