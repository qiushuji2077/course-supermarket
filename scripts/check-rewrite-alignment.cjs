const { readdirSync } = require('node:fs');
const { join } = require('node:path');
const { loadCatalog } = require('./fusion-pair-candidates.cjs');
const pairs = require('../assets/fusion-pairs.js');

const number = '[0-9零一二两三四五六七八九十百]+';
const units = '毫米|厘米|米|分钟|秒|小时|课时|轮|次|人';
const actions = ['复走', '表决', '试走', '复测', '复数', '复称', '试读'];
const criteria = [
  { action: /找(?:对|错|到)?展(?:台|品)|动线提示/, measure: /目标编号|首次停靠|找对|找到|走错|错台|停顿|命中/ },
  { action: /复称|称重/, measure: /克|千克|总重|重量|质量|读数|复称|秤/ },
  { action: /试浇.*均匀|水流.*均匀/, measure: /毫升|最大值|断流|落点/ }
];
const vague = /(?:是否|更)(?:均匀|清楚|合理|稳定|准确|明显)/;
const observable = /\d|[一二两三四五六七八九十]+(?:秒|分钟|米|次|处|条|项|格|栏|轮|张)|毫升|差值|数.*处数|原稿|原图|基线|错字|停点|停顿|走错|漏记|脱落|倒下|重影|看错|未通过|断流|触线|命中|误读|起止|编号|来源|出处|能否|能不能|有没有|复算|哪一/;
const card = /记录卡|记录条|打印卡|记录栏|记录表/;

function explicitMinutes(outline) {
  const total = outline?.duration?.match(/^(?:共)?(\d+)分钟$/) ||
    outline?.duration?.match(/^\d+(?:段各\d+分钟|课时)（(?:共)?(\d+)分钟）$/);
  const slots = outline?.lessons?.map(lesson => Array.isArray(lesson) && lesson[1]?.match(/^(\d+)\s*分钟$/));
  if (total && slots?.length && slots.every(Boolean)) {
    return { total: Number(total[1]), sum: slots.reduce((sum, slot) => sum + Number(slot[1]), 0) };
  }
}

function scan() {
  const directory = join(__dirname, '../assets/rewrites');
  const courseIds = new Set();
  const fusionIds = new Set();
  for (const file of readdirSync(directory).filter(name => /^batch-.*\.js$/.test(name))) {
    const { courses = {}, fusions = {} } = require(join(directory, file));
    for (const id of Object.keys(courses)) courseIds.add(id);
    for (const [id, record] of Object.entries(fusions)) if (record) fusionIds.add(id);
  }
  for (const [id, record] of pairs.items) {
    if (record.roles.some(role => courseIds.has(role.id))) fusionIds.add(id);
  }
  const catalog = loadCatalog();
  const candidates = { lessons: {}, acceptance: {}, cards: {}, criteria: {} };
  const errors = [];
  const flag = (category, id, reason) => (candidates[category][id] ??= []).push(reason);
  const checkVague = (id, field, text) => {
    if (text && vague.test(text) && !observable.test(text)) flag('criteria', id, { field, text });
  };
  const checkCard = (id, fields, materials) => {
    const range = new RegExp(`(${number})(?:至|到|[—–～~-])(${number})(${units})(?![量分半径])`, 'g');
    for (const text of materials.filter(text => card.test(text))) {
      for (const [, low, high, unit] of text.matchAll(range)) {
        const exact = new RegExp(`(?<![0-9零一二两三四五六七八九十百至到—–～~-])(?:${low}|${high})${unit}(?![量分半径])`);
        const matches = fields.filter(field => exact.test(field));
        if (matches.length) flag('cards', id, { text, matches });
      }
    }
  };
  for (const id of courseIds) {
    const course = catalog.get(id);
    if (!course) continue;
    const outline = course.outline || course.forumPlan;
    const lessons = (outline?.lessons || outline?.steps || []).map(slot => Array.isArray(slot) ? slot[2] : slot.activity);
    const assessment = outline?.assessment || [];
    const minutes = explicitMinutes(outline);
    if (minutes && minutes.total !== minutes.sum) errors.push({ id, ...minutes });
    checkCard(id, [course.intro, ...lessons, ...assessment], outline?.materials || []);
    for (const [index, text] of assessment.entries()) checkVague(id, `assessment:${index + 1}`, text);
  }
  for (const id of fusionIds) {
    const { task, product, phaseTasks, roles } = pairs.items.get(id);
    const showcase = phaseTasks?.showcase || '';
    const inquiry = phaseTasks?.inquiry || '';
    checkCard(id, [task, inquiry, showcase], [product, ...roles.map(role => role.work)]);
    for (const { action, measure } of criteria) {
      if (action.test(task) && !measure.test(showcase)) flag('acceptance', id, { task, showcase });
    }
    checkVague(id, 'showcase', showcase);
    for (const { id: courseId, source, lesson, additionalLessons = [], work } of roles) {
      const course = catalog.get(courseId);
      const lessons = (source === 'forum' ? course.forumSteps : course.outline.lessons)
        .map(slot => Array.isArray(slot) ? slot[2] : slot.activity);
      const selected = [lesson, ...additionalLessons];
      for (const action of actions) {
        if (!work.includes(action) || selected.some(index => lessons[index - 1]?.includes(action))) continue;
        const elsewhere = lessons.flatMap((text, index) => text?.includes(action) ? [index + 1] : []);
        if (elsewhere.length) flag('lessons', id, { courseId, action, selected, elsewhere });
      }
    }
  }
  return { scope: { courses: [...courseIds].sort(), fusions: [...fusionIds].sort() }, errors, candidates };
}

if (require.main === module) {
  const result = scan();
  console.log(JSON.stringify(result, null, 2));
  if (result.errors.length) process.exitCode = 1;
}

module.exports = { scan, explicitMinutes };
