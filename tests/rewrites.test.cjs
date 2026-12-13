const { test } = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const vm = require('node:vm');
const overrides = require('../assets/catalog-overrides.js');
const { loadCatalog } = require('../scripts/fusion-pair-candidates.cjs');
const pairs = require('../assets/fusion-pairs.js');
const engine = require('../assets/fusion-engine.js');

const html = fs.readFileSync('index.html', 'utf8');
const catalog = loadCatalog();

test('original course and outline files remain byte-identical to the audit baseline', () => {
  const hashes = {
    'design-catalog.js': '0e67f653b5c9605612b20b9821610e22a1920c666d2ca42f4afba0f150fc3005',
    'forum-catalog.js': '90e549dcc40ccbe38875c9f14065e4bc619e91da3fe3176dfc4634d6fd7167dd',
    'expansion/f1.js': 'a69b23110b5e851ac0e5079a8cce42c7899011b5e362d49721dfe9a274d768ea',
    'expansion/f2.js': '0c1a70f8803f85af2e156082063ed9554091c53321fdb3d3b05c4273d5c534ce',
    'expansion/f3.js': '13d3f88fcb63857a2ec3d97f386ee6d76ade81a741ff3e94ece408653d9b093c',
    'expansion/f4.js': '2d4197668a7d943391ba4ba5bed2bf82ad65b0c2161338416f1eb2358eec47bd',
    'expansion/f5.js': 'bb21ce6f766291aad9cffe01f008a71afa3f87f979a5d637d7c059f51a643dfa',
    'expansion/f6.js': 'd38e3cb7aea9f6889c222f0ba03363df8d3a8f934876f46e56798d5135fa175b',
    'outlines/f1.js': '6796c28a0ce2e7d9549032b75c6c5f9d105ba1c5f296a6a707fc72b25187159c',
    'outlines/f2.js': 'a9f584c782a2491a8136f2152364ce729c68d0cedc39cccbca098e0aa7bbbce6',
    'outlines/f3.js': '5419a3b9de0fc91850e044793e26cf7f9288973ff5b1cbbe8ba4e47a716a5f41',
    'outlines/f4.js': '55051d213d6c81a28301e6c0cbfca62a1107ac0ad24b6959801f6da37c145353',
    'outlines/f5.js': '35d0db3de76b84f3ab417704b094b1a4497b7de988fb64b0f9bc1757041f2be3',
    'outlines/f6.js': '5bc386c6042b1727d781dbdd739f3c3e6986c90e45019f27236b4bf39b237437'
  };
  for (const [file, hash] of Object.entries(hashes)) {
    assert.equal(crypto.createHash('sha256').update(fs.readFileSync('assets/' + file)).digest('hex'), hash, file);
  }
});

test('every rewrite batch is loaded before the engine and available offline', () => {
  const paths = fs.readdirSync('assets/rewrites').filter(name => /^batch-[a-z0-9-]+\.js$/.test(name))
    .map(name => './assets/rewrites/' + name).sort();
  const scripts = [...html.matchAll(/<script src="(\.\/assets\/(?:catalog-overrides|fusion-[^"?]+|rewrites\/[^"?]+)\.js)\?v=[^"]+"/g)].map(match => match[1]);
  assert.deepEqual(scripts.filter(file => file.startsWith('./assets/rewrites/')).sort(), paths);
  const context = vm.createContext({window: {}, self: {addEventListener() {}}});
  vm.runInContext(fs.readFileSync('sw.js', 'utf8'), context);
  for (const file of paths) {
    assert.ok(scripts.indexOf(file) < scripts.indexOf('./assets/fusion-engine.js'), file);
    assert.equal(context.isShelfRequest({mode: 'cors'}, new URL(file, 'https://example.test/')), true);
  }
  for (const file of scripts) vm.runInContext(fs.readFileSync(file, 'utf8'), context);
  const browser = context.window.COURSE_MARKET_OVERRIDES;
  assert.equal(JSON.stringify(browser.forumPlans), JSON.stringify(overrides.forumPlans));
  assert.equal(JSON.stringify(browser.removed.slice().sort()), JSON.stringify(overrides.removed.slice().sort()));
  for (const id of Object.keys(overrides.outlines)) {
    assert.equal(JSON.stringify(browser.outlines[id]), JSON.stringify(overrides.outlines[id]), id);
    assert.equal(JSON.stringify(browser.display[id]), JSON.stringify(overrides.display[id]), id);
    assert.doesNotMatch(JSON.stringify([browser.outlines[id], browser.display[id]]), /推断|可选|https?:|www\.|\.zip|来源学校|评分|TODO|待补|\uFFFD/);
  }
});

test('the revised Model UN forum plan displays both grade-band options without replacing source lessons', () => {
  const { forumPlan, outline } = catalog.get('YY-001');
  assert.equal(outline, undefined);
  assert.equal(forumPlan.steps.length, 6);
  assert.match(forumPlan.adaptation[0], /初中.*英文陈述/);
  assert.match(forumPlan.adaptation[1], /高中.*预算约束/);
  assert.doesNotMatch(JSON.stringify(forumPlan.adaptation), /合并补详案/);
});

test('XL-223 is absent from the shelf and partners; XL-153 displays the three scenes and reception card', () => {
  assert.ok(overrides.removed.includes('XL-223'));
  assert.ok(!catalog.has('XL-223'));
  assert.ok([...pairs.items.keys()].every(key => !key.split('/').includes('XL-223')));
  for (const partner of ['DY-134', 'DY-136', 'JX-089', 'YY-091']) {
    const plan = engine.generate([catalog.get('XL-153'), catalog.get(partner)]);
    assert.ok(!plan.manual && plan.phases.length, partner);
  }
  const course = catalog.get('XL-153');
  assert.match(course.intro, /单独、起哄、散场/);
  assert.match(course.outline.lessons[2][2], /接应条：去哪、找谁、怎样说明需要帮助/);
});

test('P1 courses publish specific revised practices and assessment', () => {
  for (const id of ['SX-006', 'XK-149', 'YS-024', 'LD-003']) {
    assert.ok(Object.hasOwn(overrides.outlines, id), id);
    assert.equal(catalog.get(id).outline, overrides.outlines[id]);
  }
  const math = catalog.get('SX-006');
  assert.match(math.name, /正方体/);
  assert.doesNotMatch(JSON.stringify(math), /勾股|旗杆/);
  const cyber = catalog.get('XK-149');
  assert.doesNotMatch(JSON.stringify(cyber), /代码复现越界读|复现程序能稳定读出|打印越界读出的数据/);
  assert.match(cyber.outline.assessment.join(''), /越界情形均被拒绝.*保留原本的功能/);
  assert.match(catalog.get('YS-024').outline.lessons[3][2], /没有传承人.*分件图.*试出/);
  assert.match(catalog.get('LD-003').outline.lessons[1][2], /50克.*压泥.*无整粒.*批号/);
});

test('P1 fusion previews allow a failed vote, distinguish sample data, and accommodate novice movers', () => {
  const preview = key => JSON.stringify(engine.generate(key.split('/').map(id => catalog.get(id))));
  const vote = preview('DY-016/ZH-054');
  assert.doesNotMatch(vote, /经师生表决通过/);
  assert.match(vote, /未通过.*草稿.*复议时点/);
  const weather = preview('KX-011/KX-038');
  assert.match(weather, /校园实测栏.*样品变化栏/);
  assert.match(weather, /只使用教师.*敞口塑料容器/);
  const rhythm = preview('TY-003/TY-025');
  assert.match(rhythm, /教师示范.*无绳跨格/);
  assert.match(rhythm, /等距.*纸拍条|纸拍条.*等距/);
});

test('the rewritten campus rainfall comparison distinguishes coverage from totals', () => {
  const plan = engine.generate(['KX-011', 'SX-038'].map(id => catalog.get(id)));
  assert.match(plan.drivingQuestion, /有效观测天数相同.*比较合计/);
  assert.match(JSON.stringify(plan.phases), /缺测断线/);
});

test('the three-frame bird preview keeps repeated sightings and unknown counts distinct', () => {
  const plan = engine.generate(['JX-109', 'XK-038'].map(id => catalog.get(id)));
  assert.match(plan.drivingQuestion, /无法辨认写问号.*最高同见数.*相加.*不是总只数/);
  assert.match(JSON.stringify(plan.phases), /未知不是零/);
});
