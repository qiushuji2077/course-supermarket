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
  assert.match(catalog.get('DY-017').outline.assessment[1], /校规编号能在原页找到/);
  assert.match(catalog.get('XK-137').outline.lessons[0][2], /后两个环节统一用教师表/);
});
