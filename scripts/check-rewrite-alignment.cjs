const { readdirSync } = require('node:fs');
const { join, resolve } = require('node:path');

const number = '[0-9零一二两三四五六七八九十百]+';
const units = '毫米|厘米|米|分钟|秒|小时|课时|轮|次|人';
const actions = {
  复走: { request: /复走|新(?:访客|读者).{0,8}(?:找|走)/, source: /复走|再请新(?:读者|访客).{0,8}(?:找|走)/ },
  试走: { request: /试走/, source: /试走|沿原图走/ },
  表决: { request: /表决|票决/, source: /表决|票决/ },
  复测: { request: /复测/, source: /复测/ },
  复数: { request: /复数/, source: /复数/ },
  复称: { request: /复称/, source: /复称/ },
  试读: { request: /试读/, source: /试读/ }
};
const criteria = [
  { action: /找(?:对|错|到)?展(?:台|品)|动线提示/, measure: /目标编号|首次停靠|找对|找到|走错|错台|停顿|命中/ },
  { action: /复称|称重/, measure: /克|千克|总重|重量|质量|读数|复称|秤/ },
  { action: /试浇.*均匀|水流.*均匀/, measure: /毫升|最大值|断流|落点/ }
];
const vague = /(?:是否|更)(?:均匀|清楚|合理|稳定|准确|明显)/;
const observable = /\d|[一二两三四五六七八九十]+(?:秒|分钟|米|次|处|条|项|格|栏|轮|张)|毫升|差值|数.*处数|原稿|原图|基线|错字|停点|停顿|走错|漏记|脱落|倒下|重影|看错|未通过|断流|触线|命中|误读|起止|编号|来源|出处|能否|能不能|有没有|复算|哪一/;
const card = /记录卡|记录条|打印卡|记录栏|记录表/;
const loadStep = /(?:桥|支座|支点).*(?:加载|载荷|放片|砝码|加片)|逐(?:级|片)(?:放片|加片|加砝码)/;
const loadLimit = /上限|最多|最大(?:载荷|片数)|至多|不超过.{0,8}(?:克|片)/;
const loadStop = /即停|停止|停加|就停|中止|不再加/;
const capFlow = /(?:水流|出水).{0,8}(?:是否|更|较)均匀/;
const flowMeasure = /毫升|最大值|最小值|断流|落点|水量差|刻度/;
const lowGradeSeal = /预封|教师.{0,6}封好/;
const roundAfter = new RegExp(`(?:换|更换)[^，。；]{1,8}后(?:的|各做|做|再做)?(${number})轮`);

function inspectRoundOrder(summary, lessons) {
  const described = summary.match(roundAfter);
  if (described && !/^(?:一|1)$/.test(described[1])) {
    return lessons.find(text => /(?:首轮|第一轮)后(?:再)?换[^。；]*复(?:记|测|试|练|做)一次/.test(text));
  }
}

function explicitMinutes(outline) {
  const total = outline?.duration?.match(/^(?:共)?(\d+)分钟$/) ||
    outline?.duration?.match(/^\d+(?:段各\d+分钟|课时)（(?:共)?(\d+)分钟）$/);
  const slots = outline?.lessons?.map(lesson => Array.isArray(lesson) && lesson[1]?.match(/^(\d+)\s*分钟$/));
  if (total && slots?.length && slots.every(Boolean)) {
    return { total: Number(total[1]), sum: slots.reduce((sum, slot) => sum + Number(slot[1]), 0) };
  }
}

function loadInputs(root) {
  const { loadCatalog } = require(join(root, 'scripts/fusion-pair-candidates.cjs'));
  const { items } = require(join(root, 'assets/fusion-pairs.js'));
  const directory = join(root, 'assets/rewrites');
  const courseIds = new Set();
  const fusionIds = new Set();
  for (const file of readdirSync(directory).filter(name => /^batch-.*\.js$/.test(name))) {
    const { courses = {}, fusions = {} } = require(join(directory, file));
    for (const id of Object.keys(courses)) courseIds.add(id);
    for (const [id, record] of Object.entries(fusions)) if (record) fusionIds.add(id);
  }
  for (const [id, record] of items) {
    if (record.roles.some(role => courseIds.has(role.id))) fusionIds.add(id);
  }
  return { courseIds, fusionIds, catalog: loadCatalog(), items };
}

function scan({ courseIds, fusionIds, catalog, items } = loadInputs(join(__dirname, '..'))) {
  const candidates = { lessons: {}, acceptance: {}, cards: {}, criteria: {}, titles: {}, controls: {}, restrictions: {} };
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
    const round = inspectRoundOrder(course.intro, lessons);
    if (round) flag('cards', id, { field: 'rounds', summary: course.intro, lesson: round });
    for (const [index, text] of lessons.entries()) {
      if (loadStep.test(text) && /逐(?:级|片)|第一次变形|首次变形/.test(text) &&
          (!loadLimit.test(text) || !loadStop.test(text))) {
        flag('restrictions', id, { lesson: index + 1, text, missing: [!loadLimit.test(text) && 'limit', !loadStop.test(text) && 'stop'].filter(Boolean) });
      }
    }
  }
  for (const id of fusionIds) {
    const { name, grades, task, product, phaseTasks, roles } = items.get(id);
    const showcase = phaseTasks?.showcase || '';
    const inquiry = phaseTasks?.inquiry || '';
    const activities = [task, ...Object.values(phaseTasks || {}), ...roles.map(role => role.work)].join('。');
    if (/单选/.test(name) && /(?:可|允许|保留[^。；]{0,8})多选/.test(activities)) {
      flag('titles', id, { name, task, intro: phaseTasks?.intro });
    }
    const treatmentOnly = /两组|对照组/.test(activities) &&
      /(?:再比|比较|比一比)[^。；]{0,12}(?:累计|用量|次数|变化)/.test(activities) &&
      !/对照组(?:用|不|保留)|另一组(?:用|不|保留)|(?:粗孔|粗口|常规孔|原孔径)|一组[^。；]{0,24}(?:另|一)组|(?:原版|原样|原做法|不改|不加|基准|前后)/.test(activities);
    if (treatmentOnly) {
      flag('controls', id, { task, inquiry, showcase });
    }
    checkCard(id, [task, inquiry, showcase], [product, ...roles.map(role => role.work)]);
    for (const { action, measure } of criteria) {
      if (action.test(task) && !measure.test(showcase)) flag('acceptance', id, { task, showcase });
    }
    checkVague(id, 'showcase', showcase);
    if (capFlow.test(activities) && !flowMeasure.test(inquiry + showcase)) {
      flag('criteria', id, { field: 'flow comparison', inquiry, showcase });
    }
    for (const { id: courseId, source, lesson, additionalLessons = [], work } of roles) {
      const course = catalog.get(courseId);
      const lessons = (source === 'forum' ? course.forumSteps : course.outline.lessons)
        .map(slot => Array.isArray(slot) ? slot[2] : slot.activity);
      const selected = [lesson, ...additionalLessons];
      const restriction = [...lessons, ...(course.outline?.safety || []), ...(course.forumPlan?.safety || [])]
        .find(text => /低段|低年级|一[、二]年级/.test(text) && lowGradeSeal.test(text));
      if (grades.some(grade => grade <= 2) && restriction && /器件|乐器|声响|容器|短盒/.test(activities) &&
          !lowGradeSeal.test(activities)) {
        flag('restrictions', id, { courseId, restriction, work, inquiry });
      }
      for (const [action, patterns] of Object.entries(actions)) {
        const roleDoesAction = patterns.request.test(work) ||
          (['试走', '复走'].includes(action) && /展签|导览图|决策点/.test(work) && patterns.request.test(activities));
        if (!roleDoesAction || selected.some(index => patterns.source.test(lessons[index - 1] || ''))) continue;
        const elsewhere = lessons.flatMap((text, index) => patterns.source.test(text || '') ? [index + 1] : []);
        if (elsewhere.length) flag('lessons', id, { courseId, action, selected, elsewhere });
      }
    }
  }
  return { scope: { courses: [...courseIds].sort(), fusions: [...fusionIds].sort() }, errors, candidates };
}

if (require.main === module) {
  const result = process.argv[2] ? scan(loadInputs(resolve(process.argv[2]))) : scan();
  console.log(JSON.stringify(result, null, 2));
  if (result.errors.length) process.exitCode = 1;
}

module.exports = { scan, explicitMinutes };
