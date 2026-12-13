const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const {parseArgs} = require('node:util');
const engine = require('../assets/fusion-engine.js');
const table = require('../assets/fusion-pairs.js');
const reviewedKeys = require('./fusion-reviewed-keys.json');
const overrides = require('../assets/catalog-overrides.js');

function loadCatalog() {
  const context = vm.createContext({window: {}});
  for (const file of ['design-catalog', 'forum-catalog', 'outline-catalog', ...Array.from({length: 6}, (_, i) =>
    ['outlines/f' + (i + 1), 'expansion/f' + (i + 1)]).flat()]) {
    vm.runInContext(fs.readFileSync(path.join(__dirname, '../assets', file + '.js'), 'utf8'), context);
  }
  const {COURSE_MARKET_CATALOG, COURSE_MARKET_FORUM, COURSE_MARKET_OUTLINES, COURSE_MARKET_EXPANSION} = context.window;
  const outlines = new Map(COURSE_MARKET_EXPANSION.map(([row, outline]) => [row[2], outline]));
  const rows = overrides.applyRows(COURSE_MARKET_CATALOG.concat(COURSE_MARKET_FORUM.additions,
    COURSE_MARKET_EXPANSION.map(([row]) => row)));
  return new Map(rows.map(row => {
    const [floor, subject, id, name, stageKeys, , grade, , intro, steps] = row;
    const forumPlan = overrides.applyForumPlan(id, COURSE_MARKET_FORUM.enrichments[id]?.plan);
    const outline = overrides.outlines[id] || outlines.get(id) || COURSE_MARKET_OUTLINES.items[id];
    return [id, {floor, subject, id, name, stageKeys, grade, intro, steps, outline, forumPlan, forumSteps: forumPlan?.steps}];
  }));
}

function candidates(catalog, {newIds, changedIds = [], limit = 8, batches = 5} = {}) {
  const ids = [...catalog.keys()].sort();
  const scope = newIds ? [...new Set(newIds)].sort() : ids;
  for (const id of [...scope, ...changedIds]) {
    if (!catalog.has(id)) throw Error('Unknown course: ' + id);
    if (newIds?.includes(id) && !engine.hasAnnotation(id)) throw Error('New course needs tags: ' + id);
  }
  const newSet = new Set(newIds);
  const changed = new Set(changedIds);
  const reviewed = new Set([...reviewedKeys, ...table.items.keys()]);
  const library = engine.prepare(ids.map(id => catalog.get(id)));
  const result = new Map();
  const limitCounts = new Map();
  for (const anchor of scope) {
    const exclude = ids.filter(id => newSet.has(id) || reviewed.has(table.key([anchor, id])));
    const ranked = engine.rankCandidates(anchor, library, exclude, limit);
    limitCounts.set(anchor, ranked.length);
    for (const {id, reason, evidence, grades} of ranked) {
      const key = table.key([anchor, id]);
      if (result.has(key)) continue;
      result.set(key, {key, anchor, ids: [anchor, id], reason, grades,
        lessons: evidence.map(tasks => tasks.map(({lesson, text}) => ({lesson, text})))});
    }
  }
  for (const key of reviewed) {
    const pairIds = key.split('/');
    const anchor = pairIds.find(id => changed.has(id));
    if (anchor && pairIds.every(id => catalog.has(id))) {
      result.set(key, {key, anchor, ids: pairIds, reason: '原文变更，逐对重审', previous: table.items.get(key)});
    }
  }
  const groups = new Map();
  for (const pair of result.values()) {
    if (!groups.has(pair.anchor)) groups.set(pair.anchor, []);
    groups.get(pair.anchor).push(pair);
  }
  const packets = [];
  let packet = [];
  let remaining = result.size;
  for (const anchor of [...groups.keys()].sort()) {
    const group = groups.get(anchor);
    const target = remaining / (batches - packets.length);
    if (packet.length && packets.length < batches - 1 &&
      Math.abs(packet.length - target) < Math.abs(packet.length + group.length - target)) {
      packets.push(packet);
      remaining -= packet.length;
      packet = [];
    }
    packet.push(...group);
  }
  if (packet.length) packets.push(packet);
  return {packets, underLimit: [...limitCounts.values()].filter(count => count < limit).length, anchors: scope.length};
}

function writePackets(output, catalog, packets) {
  fs.mkdirSync(output, {recursive: true});
  for (const [i, pairs] of packets.entries()) {
    const ids = [...new Set(pairs.flatMap(pair => pair.ids))].sort();
    const sources = Object.fromEntries(ids.map(id => {
      const {forumSteps, ...source} = catalog.get(id);
      return [id, source];
    }));
    const batch = 'batch-' + String(i + 1).padStart(2, '0');
    fs.writeFileSync(path.join(output, batch + '.json'), JSON.stringify({pairs, sources}, null, 2) + '\n');
    const references = pairs.map(({key, ids, reason, grades, lessons}) => [
      '### ' + key,
      '候选线索（不是审核结论）：' + reason + (grades?.length ? '；共同候选年级 ' + grades.join('、') : ''),
      ...ids.map((id, index) => '- [' + id + ' ' + sources[id].name + '](#' + id.toLowerCase() + ')：' +
        (lessons?.[index]?.map(ref => '课次 ' + ref.lesson + '：' + ref.text).join('；') || '重新读完整原文'))
    ].join('\n')).join('\n\n');
    const appendix = ids.map(id => {
      const {name, grade, intro, steps, outline, forumPlan} = sources[id];
      return ['### ' + id + ' ' + name, '<a id="' + id.toLowerCase() + '"></a>', grade, intro, steps,
        '\`\`\`json', JSON.stringify(outline || forumPlan, null, 2), '\`\`\`'].join('\n');
    }).join('\n\n');
    fs.writeFileSync(path.join(output, batch + '.md'), '# ' + batch + '：' + pairs.length + ' 个未审核候选\n\n' +
      references + '\n\n## 原文（点击每对下的课程链接）\n\n' + appendix + '\n');
    console.log(batch + ' ' + pairs.length + ' pairs; ' + ids.length + ' sources; anchors ' + pairs[0].anchor + '–' + pairs.at(-1).anchor);
  }
}

if (require.main === module) {
  const {values} = parseArgs({options: {
    out: {type: 'string'}, 'new-ids': {type: 'string'}, 'changed-ids': {type: 'string'}, batches: {type: 'string'}, limit: {type: 'string'}
  }});
  const loadIds = file => file === undefined ? undefined : JSON.parse(fs.readFileSync(file, 'utf8'));
  const limit = Number(values.limit ?? 8);
  const batches = Number(values.batches ?? 5);
  if (!values.out || ![limit, batches].every(n => Number.isSafeInteger(n) && n > 0)) {
    throw Error('Usage: node scripts/fusion-pair-candidates.cjs --out DIRECTORY [--new-ids IDS.json] [--changed-ids IDS.json] [--batches 5] [--limit 8]');
  }
  const catalog = loadCatalog();
  const newIds = loadIds(values['new-ids']) ?? (values['changed-ids'] ? [] : undefined);
  const {packets, anchors, underLimit} = candidates(catalog, {newIds, changedIds: loadIds(values['changed-ids']), limit, batches});
  writePackets(values.out, catalog, packets);
  console.log(packets.flat().length + ' unique pairs from ' + anchors + ' anchors; ' + underLimit + ' anchors below ' + limit);
}

module.exports = {loadCatalog, candidates};
