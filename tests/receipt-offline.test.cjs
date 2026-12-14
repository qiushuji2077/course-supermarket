const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const html = fs.readFileSync('index.html', 'utf8');
const code = html.match(/<script type="text\/x-dc"[^>]*>([\s\S]*?)<\/script>/)[1];
function setup({ store = {}, floors = [], outlines = false } = {}) {
  class DCLogic { constructor() { this.state = {}; this.props = {}; } setState(n) { Object.assign(this.state, n); } }
  const context = { DCLogic, Date, Math, window: { scrollY: 5300, scrollTo() {}, FusionEngine: require('../assets/fusion-engine.js') }, localStorage: {
    getItem: k => store[k] || null, setItem: (k,v) => { store[k] = v; }
  }};
  vm.runInNewContext(fs.readFileSync('assets/design-catalog.js','utf8'), context);
  vm.runInNewContext(fs.readFileSync('assets/forum-catalog.js','utf8'), context);
  vm.runInNewContext(fs.readFileSync('assets/catalog-overrides.js','utf8'), context);
  if (outlines) {
    vm.runInNewContext(fs.readFileSync('assets/outline-catalog.js', 'utf8'), context);
    for (let i = 1; i <= 6; i++) vm.runInNewContext(fs.readFileSync(`assets/outlines/f${i}.js`, 'utf8'), context);
  }
  for (const floor of floors) vm.runInNewContext(fs.readFileSync(`assets/expansion/f${floor}.js`,'utf8'), context);
  vm.runInNewContext(code + '\nthis.App = Component;', context);
  return { app: () => new context.App(), store, expansion: context.window.COURSE_MARKET_EXPANSION || [] };
}
test('receipt identity, school and browsing preferences survive reload and receipt links', () => {
  const {app} = setup(), a = app();
  a.setState({cart:['YW-014'],school:{name:'测试学校',contact:'老师',phone:'123',term:'秋',vision:'探索'},q:'语言馆',floor:'f1',stage:'小',kind:'k',counter:'语文',updatedOnly:true,forumSection:'all',limit:48});
  a.renderVals().submit();
  const b = app();
  for (const key of ['school','orderNo','orderDate','q','floor','stage','kind','counter','updatedOnly','limit']) assert.equal(JSON.stringify(b.st()[key]),JSON.stringify(a.st()[key]));
  assert.equal(b.stateOfHash('#receipt').screen,'receipt');
});
test('receipt defaults to the current displayed practices for rewritten courses only', () => {
  const {app} = setup(), a = app();
  a.setState({cart:['LD-054', 'YW-034', 'YY-041'], school:{name:'测试学校'}, notes:{'LD-054':'  '}});
  a.renderVals().submit();
  const {receiptRows, receiptText} = a.renderVals();
  assert.equal(receiptRows[0].noteText, '参照当前展示做法实施');
  assert.equal(receiptRows[1].noteText, '参照原做法实施');
  assert.match(receiptRows[2].noteText, /^参照当前展示做法实施\n本次补全含未经试教的教学推演/);
  assert.match(receiptText, /\[LD-054\][^\n]*\n   学校想法与调整：参照当前展示做法实施/);
  assert.match(receiptText, /\[YW-034\][^\n]*\n   学校想法与调整：参照原做法实施/);
  a.setState({notes:{'LD-054':'  本校只做纸样  '}});
  assert.equal(a.renderVals().receiptRows[0].noteText, '本校只做纸样');
});
test('content edits invalidate identity but browsing and unchanged fields do not', () => {
  for (const change of [{cart:[]},{notes:{'YW-014':'新想法'}},{fusions:[{id:'f',name:'融合',sources:[]}]},{school:{name:'新学校'}}]) {
    const {app} = setup(), a = app(); a.setState({cart:['YW-014'],school:{name:'学校'}}); a.renderVals().submit();
    a.setState({q:'语言馆'}); assert.ok(a.st().orderNo);
    a.setState({school:a.st().school}); assert.ok(a.st().orderNo);
    a.setState(change); assert.equal(a.st().orderNo,''); assert.equal(a.st().orderDate,''); assert.equal(a.st().screen,'checkout');
    assert.equal(app().stateOfHash('#receipt').screen,'checkout');
  }
});
test('restoring a shortened cart or fusion selection discards receipt identity', () => {
  for (const selection of [
    {cart:['YW-014','missing-course'],fusions:[]},
    {cart:['YW-014'],fusions:[{name:'缺失来源',sources:['missing-course']}]},
    {cart:['YW-014'],fusions:[{name:'已移出来源',sources:['YW-014','YW-002']}]}
  ]) {
    const {app,store} = setup();
    store['course-market-cart-v2'] = JSON.stringify({...selection,orderNo:'KC-old',orderDate:'旧日期'});
    const a = app();
    assert.equal(a.st().orderNo,''); assert.equal(a.st().orderDate,'');
    assert.equal(a.stateOfHash('#receipt').screen,'checkout');
  }
});
test('an unavailable expansion floor does not erase saved courses, notes or fusion groups', () => {
  const key = 'course-market-cart-v2';
  const floors = [1,2,3,4,5,6];
  const {app,store,expansion} = setup({ floors });
  const a = app();
  a.setState({
    cart: ['YW-014','YW-002','XL-121'],
    notes: {'XL-121':'保留这条备注'},
    fusions: [{id:'fu1',name:'跨楼层融合',sources:['YW-014','YW-002','XL-121']}],
    fusionSeq: 1,
    school: {name:'测试学校'}
  });
  a.renderVals().submit();
  const partial = setup({store, floors: floors.slice(0, -1)}).app();
  assert.equal(partial.renderVals().courseTotal, a.renderVals().courseTotal-expansion.filter(([c])=>c[0]==='f6').length);
  assert.equal(partial.stateOfHash('#receipt').screen, 'checkout');
  assert.equal(partial.renderVals().cartCount, 2);
  partial.renderVals().onQ({target:{value:'新查询'}});
  const saved = JSON.parse(store[key]);
  assert.deepEqual(saved.cart, ['YW-014','YW-002','XL-121']);
  assert.equal(saved.notes['XL-121'], '保留这条备注');
  assert.deepEqual(saved.fusions[0].sources, ['YW-014','YW-002','XL-121']);
  partial.renderVals().cartItems[0].remove();
  partial.renderVals().submit();
  const restored = app();
  assert.equal(restored.renderVals().cartCount, 2);
  assert.equal(restored.st().notes['XL-121'], '保留这条备注');
  assert.deepEqual(Array.from(restored.st().fusions[0].sources), ['YW-002','XL-121']);
  assert.equal(restored.st().fusions[0].name, '跨楼层融合');
  assert.equal(restored.stateOfHash('#receipt').screen, 'checkout');
  partial.renderVals().reset();
  assert.deepEqual(JSON.parse(store[key]).cart, []);
  assert.deepEqual(JSON.parse(store[key]).notes, {});
  assert.deepEqual(JSON.parse(store[key]).fusions, []);
});
test('fusion loads expansion outlines without recommending courses outside the partner table', () => {
  const a = setup({ floors: [1,2,3,4,5,6] }).app();
  const table = require('../assets/fusion-pairs.js');
  const unpaired = Object.keys(a.db().expansionOutlines).find(id =>
    ![...table.items.values()].some(record => record.roles.some(role => role.id === id)));
  assert.ok(unpaired);
  a.setState({screen:'checkout',cart:[unpaired]});
  const v = a.renderVals();
  assert.equal(v.fusionRecommendations.length, 0);
  assert.equal(v.fusionRecommendationsNote, '暂无审过的搭配，可手动组合');
  const entry = a._fusionLibrary.find(({ course }) => course.id === 'XL-121');
  assert.equal(entry.course.outline, a.db().expansionOutlines['XL-121']);
  assert.deepEqual(entry.features.grades, [10]);
  const elementary = a._fusionLibrary.find(({ course }) => course.id === 'DY-058');
  assert.match(require('../assets/fusion-engine.js').buildPlan([entry.course, elementary.course]).gradeNote,
    /没有共同适用年级/);
});
test('removed cart sources are pruned without discarding fusion ideas, including on reload', () => {
  const {app,store} = setup(), a = app();
  a.setState({cart:['YW-014','YW-002'],fusions:[{id:'f',name:'保留想法',sources:['YW-014','YW-002']}]});
  a.renderVals().cartItems[0].remove(); assert.deepEqual(Array.from(a.st().fusions[0].sources),['YW-002']);
  a.renderVals().cartItems[0].remove(); assert.equal(a.st().fusions[0].sources.length,0);
  store['course-market-cart-v2'] = JSON.stringify({cart:[],fusions:[{name:'旧记录',sources:['YW-014']}]});
  assert.equal(app().st().fusions[0].sources.length,0);
});

test('manual combinations preserve original course names without presenting a fake plan on receipts', () => {
  const {app} = setup(), a = app();
  const ids = ['XK-101','XL-002','SX-010'];
  a.setState({screen:'checkout', cart:ids, fuseSel:Object.fromEntries(ids.map(id => [id,true])), school:{name:'测试学校'}});
  a.renderVals().previewFusion();
  assert.equal(a.renderVals().hasGeneratedFusion, false);
  assert.equal(a.renderVals().fusionSaveLabel, '保存手动组合');
  assert.match(JSON.stringify(a.renderVals().fusionPreview), /样本怎样代表总体/);
  a.renderVals().addFusion();
  assert.match(JSON.stringify(a.st().fusions[0].plan), /《样本怎样代表总体》/);
  const restored = app();
  restored.renderVals().submit();
  const receipt = restored.renderVals();
  assert.equal(receipt.fusions[0].planRows.length, 0);
  assert.match(receipt.receiptText, /手动组合（未生成方案）.*《样本怎样代表总体》/);
});

test('a combination with an unannotated source shows the notice and can be saved manually', () => {
  const a = setup({ outlines: true }).app();
  const ids = ['DY-039', 'YW-002'];
  const message = '这门课尚未完成融合标注，可以手动组合';
  a.setState({ screen: 'checkout', cart: ids, fuseSel: { 'DY-039': true, 'YW-002': true } });
  assert.ok(a.renderVals().fusionRecommendationsNote.includes(message));
  assert.equal(a.renderVals().fusionRecommendations.length, 0);
  a.renderVals().previewFusion();
  const view = a.renderVals();
  assert.equal(view.isManualFusion, true);
  assert.equal(view.fusionPreview.connection, message);
  const [forUnannotated, forAnnotated] = view.fusionAlternatives;
  assert.equal(forUnannotated.empty, true);
  assert.equal(forUnannotated.emptyNote, '暂无审过的搭配，可手动组合');
  assert.equal(forAnnotated.empty, false);
  view.addFusion();
  assert.deepEqual(Array.from(a.st().fusions[0].sources), ids);
  assert.equal(a.st().fusions[0].plan.phases, undefined);
});

test('a rejected pairing offers replacements for each course and previews the switched selection', () => {
  const a = setup({ outlines: true }).app();
  const ids = ['YY-016', 'TY-004'];
  a.setState({ screen: 'checkout', cart: ids, fuseSel: { 'YY-016': true, 'TY-004': true } });
  a.renderVals().previewFusion();
  assert.equal(a.renderVals().isManualFusion, true);
  const alternatives = a.renderVals().fusionAlternatives;
  assert.equal(alternatives.length, ids.length);
  assert.ok(alternatives.every(source => !source.empty));
  const replacement = alternatives[0].suggestions.find(suggestion => suggestion.label === '换成《种植观察日记》');
  assert.ok(replacement);
  replacement.replace();
  assert.ok(a.st().cart.includes('TY-004'));
  assert.ok(!a.st().fuseSel['TY-004']);
  assert.deepEqual(Array.from(a.st().fuseDraft.ids), ['YY-016', 'YW-026']);
  assert.equal(a.renderVals().hasGeneratedFusion, true);
  assert.equal(a.renderVals().fuseName, '菜园英文植物标识');
});
test('the reviewed short name is used in the name field, saved card and receipt', () => {
  const a = setup({ outlines: true }).app();
  const ids = ['YY-016', 'YW-026'];
  a.setState({ screen: 'checkout', cart: ids, fuseSel: Object.fromEntries(ids.map(id => [id, true])),
    school: { name: '测试学校' } });
  a.renderVals().previewFusion();
  assert.equal(a.renderVals().fuseName, '菜园英文植物标识');
  a.renderVals().addFusion();
  assert.equal(a.renderVals().fusions[0].name, '菜园英文植物标识');
  a.renderVals().submit();
  assert.match(a.renderVals().receiptText, /融合 1｜菜园英文植物标识\n/);
  assert.match(a.renderVals().receiptText, /怎样用种植观察日记里的作物高度、颜色和叶片记录编写英文植物标识/);
});
test('reviewed task punctuation is composed once in the preview and receipt', () => {
  const a = setup({ outlines: true, floors: [4] }).app();
  const ids = ['YW-012', 'YS-103'];
  a.setState({ screen: 'checkout', cart: ids, fuseSel: Object.fromEntries(ids.map(id => [id, true])),
    school: { name: '测试学校' } });
  a.renderVals().previewFusion();
  const {question, connection} = a.renderVals().fusionPreview;
  assert.match(question, /调整其中一处应答时点？$/);
  assert.match(connection, /调整其中一处应答时点。$/);
  a.renderVals().addFusion();
  a.renderVals().submit();
  const {receiptText} = a.renderVals();
  assert.ok(receiptText.includes('驱动问题：' + question + '\n'));
  assert.ok(receiptText.includes('组合思路：' + connection + '\n'));
});
test('removing a saved manual source removes stale compatibility text from the card and receipt', () => {
  const {app} = setup(), a = app();
  const ids = ['SX-002','SX-010'];
  a.setState({screen:'checkout', cart:ids, fuseSel:Object.fromEntries(ids.map(id => [id,true])), school:{name:'测试学校'}});
  a.renderVals().previewFusion();
  a.renderVals().addFusion();
  assert.match(a.renderVals().fusions[0].manualNote, /伙伴表里没有这组搭配/);
  a.setState({cart:[ids[1]]});
  const b = app();
  b.renderVals().submit();
  const v = b.renderVals();
  assert.match(v.fusions[0].manualNote, /来源课程已变更/);
  assert.match(v.receiptText, /来源课程已变更/);
  assert.doesNotMatch(v.receiptText, /尚未经过逐对审核|伙伴表里没有这组搭配|不建议合班|《数学与音乐》/);
});

test('a recommendation joins the cart and selection; only the current preview can be saved', () => {
  const {app, store} = setup({ outlines: true }), a = app();
  a.setState({screen:'checkout', cart:['YY-016'], school:{name:'测试学校'}});
  const first = a.renderVals();
  assert.equal(first.cannotFuse, true);
  assert.equal(first.fusionAnchorName, '英文植物标识');
  const recommendation = first.fusionRecommendations.find(rec => rec.name === '种植观察日记');
  assert.ok(recommendation);
  assert.match(recommendation.reason, /作物高度、颜色和叶片记录编写英文植物标识/);
  assert.ok(recommendation.subject);
  recommendation.add();
  assert.equal(a.st().cart.length, 2);
  assert.ok(a.st().cart.every(id => a.st().fuseSel[id]));
  assert.equal(a.renderVals().hasFusionPreview, true);
  assert.equal(a.renderVals().fusionNameOptions.length, 1);
  const preview = a.renderVals().fusionPreview;
  assert.deepEqual(Array.from(preview.summary, x => x.label), ['建议课时','适用年级','最终成果']);
  assert.deepEqual(Array.from(preview.phases, x => x.number), ['01','02','03','04']);
  assert.equal(preview.phases[2].taskAfterRoles, false);
  assert.ok(preview.phases.some(phase => Array.from(phase.roles).some(role => role.name === '种植观察日记' && role.task.includes('交给标识组'))));
  assert.equal(JSON.parse(store['course-market-cart-v2']).fuseDraft, undefined);
  a.renderVals().cartItems[0].toggleFuse();
  a.renderVals().addFusion();
  assert.equal(a.st().fusions.length, 0);
  a.renderVals().cartItems[0].toggleFuse();
  a.renderVals().previewFusion();
  a.renderVals().fusionNameOptions[0].pick();
  assert.equal(a.renderVals().fuseName, a.renderVals().fusionNameOptions[0].name);
  a.renderVals().onFuseName({target:{value:'校园小小植物研究所'}});
  a.renderVals().onFuseIdea({target:{value:'周五邀请同班同学参观'}});
  a.renderVals().addFusion();
  assert.equal(a.renderVals().hasFusionPreview, false);
  const b = app(), fusion = b.renderVals().fusions[0];
  assert.equal(fusion.name, '校园小小植物研究所');
  assert.match(fusion.ideaText, /周五/);
  assert.equal(fusion.hasPlan, true);
  assert.deepEqual(JSON.stringify(fusion.planView), JSON.stringify(preview));
  const production = fusion.planRows.find(row => row.label.startsWith('制作'));
  assert.match(production.text, /^《种植观察日记》：.*交给标识组。\n《英文植物标识》：.*收到观察记录后[^\n]+$/);
  b.renderVals().submit();
  const {receiptText} = b.renderVals();
  for (const row of fusion.planRows) assert.ok(receiptText.includes(row.label + '：' + row.text.replace(/\n/g, '\n   ')));
  assert.doesNotMatch(receiptText.split('二、融合课程')[1].split('三、学校整体设想')[0], /推断|推演/);
  b.renderVals().cartItems[0].remove();
  assert.equal(b.st().orderNo, '');
  assert.equal(b.renderVals().fusions[0].planRows[0].label, '来源有变更');
  assert.equal(b.renderVals().fusions[0].hasSourceChange, true);
});

test('preview, saved card and receipt separate the timing summary from its evidence', () => {
  const {app, store} = setup({outlines:true}), a = app();
  const ids = ['TY-004','TY-005'];
  a.setState({screen:'checkout', cart:ids, fuseSel:Object.fromEntries(ids.map(id => [id,true])), school:{name:'测试学校'}});
  a.renderVals().previewFusion();
  const preview = a.renderVals().fusionPreview;
  assert.equal(preview.summary[0].value, '原文未注明时长');
  assert.match(preview.timingDetail, /校园定向三年进阶.*原文未注明时长.*定向越野入门单元/);
  a.renderVals().addFusion();
  const state = JSON.parse(store['course-market-cart-v2']);
  const saved = state.fusions[0].plan;
  assert.equal(saved.timing, preview.summary[0].value);
  saved.timing = saved.timingDetail;
  delete saved.timingDetail;
  store['course-market-cart-v2'] = JSON.stringify(state);
  const b = app();
  const {planView, planRows} = b.renderVals().fusions[0];
  assert.equal(planView.summary[0].value, preview.summary[0].value);
  assert.equal(planView.timingDetail, preview.timingDetail);
  assert.equal(planRows[0].label, '建议课时');
  assert.equal(planRows[0].text, preview.summary[0].value);
  assert.equal(planRows[1].label, '课时依据');
  assert.equal(planRows[1].text, preview.timingDetail);
  b.renderVals().submit();
  assert.match(b.renderVals().receiptText, /建议课时：原文未注明时长\n   课时依据：《校园定向三年进阶》/);
});

test('a multi-sentence reviewed task stays intact in the explanation and reads as one driving question', () => {
  const a = setup({ outlines: true, floors: [2] }).app();
  const ids = ['KX-112', 'SX-141'];
  a.setState({ screen: 'checkout', cart: ids, fuseSel: Object.fromEntries(ids.map(id => [id, true])),
    school: { name: '测试学校' } });
  a.renderVals().previewFusion();
  const {question, connection} = a.renderVals().fusionPreview;
  assert.match(question, /^这项共同任务怎样完成：.*交给虚拟族群组；族群组用[^。！？]+？$/);
  assert.match(connection, /交给虚拟族群组。族群组用/);
  a.renderVals().addFusion();
  a.renderVals().submit();
  assert.ok(a.renderVals().receiptText.includes('驱动问题：' + question + '\n'));
});

test('printed and copied fusion sources distinguish title punctuation from the list separator', () => {
  const a = setup({ outlines: true, floors: [2] }).app();
  const ids = ['SX-141', 'KX-112'];
  a.setState({ screen: 'checkout', cart: ids, fuseSel: Object.fromEntries(ids.map(id => [id, true])),
    school: { name: '测试学校' } });
  a.renderVals().previewFusion();
  a.renderVals().addFusion();
  a.renderVals().submit();
  const {fusions, receiptText} = a.renderVals();
  const names = '《一只母猫十八个月有两千个后代？》、《两个族群起跑一样，为什么一个刹住了》';
  assert.equal(fusions[0].receiptSourcesText, names);
  assert.ok(receiptText.includes('融合来源：' + names + '\n'));
  assert.match(html, /融合来源：\{\{fu\.receiptSourcesText\}\}/);
});

test('old local fusion records are rendered and copied even without a structured plan', () => {
  const {app, store} = setup();
  store['course-market-cart-v2'] = JSON.stringify({cart:['YW-014','YW-002'], school:{name:'测试学校'},
    fusions:[{id:'fu1', name:'曾保存的方案', sources:['YW-014','YW-002'], idea:'本校旧想法'}], fusionSeq:1});
  const a = app();
  assert.equal(a.renderVals().fusions[0].hasPlan, false);
  assert.equal(a.renderVals().fusions[0].planRows.length, 0);
  a.renderVals().submit();
  assert.match(a.renderVals().receiptText, /曾保存的方案[\s\S]*本校旧想法/);
  assert.doesNotMatch(a.renderVals().receiptText, /驱动问题/);
});

test('replacing fusion sources refreshes suggested names but keeps a typed custom name', () => {
  const { app } = setup({ outlines: true }), a = app();
  const plants = { 'YW-026': true, 'YY-016': true };
  const sampling = { 'SX-010': true, 'SX-061': true };
  a.setState({ screen:'checkout', cart:[...Object.keys(plants), ...Object.keys(sampling)], fuseSel:plants });
  a.renderVals().previewFusion();
  const plantName = a.st().fuseName;
  assert.match(plantName, /植物/);
  a.setState({ fuseSel:sampling });
  a.renderVals().previewFusion();
  assert.notEqual(a.st().fuseName, plantName);
  assert.equal(a.st().fuseName, '两个虚构班级的抽样范围');
  a.renderVals().fusionNameOptions[0].pick();
  const selected = a.st().fuseName;
  a.renderVals().previewFusion();
  assert.equal(a.st().fuseName, selected);
  a.setState({ fuseSel:plants });
  a.renderVals().previewFusion();
  assert.equal(a.st().fuseName, plantName);
  a.renderVals().onFuseName({ target:{ value:'我校的探究课' } });
  a.setState({ fuseSel:sampling });
  a.renderVals().previewFusion();
  assert.equal(a.st().fuseName, '我校的探究课');
});
test('ticking a second course shows the plan at once and removing a course keeps it in step', () => {
  const a = setup({ outlines: true }).app();
  a.setState({ screen: 'checkout', cart: ['YY-016', 'YW-026', 'SX-010'] });
  assert.equal(a.renderVals().showFusionRecommendations, true);
  a.renderVals().cartItems[0].toggleFuse();
  assert.equal(a.renderVals().hasFusionPreview, false);
  a.renderVals().cartItems[1].toggleFuse();
  let view = a.renderVals();
  assert.equal(view.hasGeneratedFusion, true);
  assert.equal(view.showFusionRecommendations, false);
  assert.equal(view.fusionPreviewTitle, '菜园英文植物标识');
  assert.equal(view.cannotFuse, false);
  view.cartItems[2].toggleFuse();
  assert.equal(a.renderVals().isManualFusion, true);
  a.renderVals().cartItems[2].remove();
  view = a.renderVals();
  assert.equal(view.hasGeneratedFusion, true);
  view.cartItems[1].toggleFuse();
  assert.equal(a.renderVals().hasFusionPreview, false);
});
test('floor names are searchable, empty and unmatched searches remain valid', () => {
  const {app} = setup(), a = app(); const total = a.renderVals().matchCount;
  a.setState({q:'语言馆'}); assert.ok(a.renderVals().matchCount>0); assert.ok(a.renderVals().visible.every(c=>c.floorName==='语言馆'));
  a.setState({q:'不存在的课程xyz'}); assert.equal(a.renderVals().matchCount,0);
  a.setState({q:''}); assert.equal(a.renderVals().matchCount,total);
});
test('shelf navigation retains expanded items and captures scroll for restoration', () => {
  const {app} = setup(), a = app(); a.renderVals().loadMore(); const count = a.renderVals().visibleCount;
  a.renderVals().goCart(); assert.equal(a._shelfScroll,5300); a.renderVals().goBrowse();
  assert.equal(a._restoreShelf,true); assert.equal(a.renderVals().visibleCount,count);
  assert.match(html,/requestAnimationFrame\(function \(\) \{ window.scrollTo\(0, y\)/);
});
test('offline query navigations use the scoped cached shell; uncached assets still fail', async () => {
  const sw = fs.readFileSync('sw.js','utf8'); const requests=[]; const shell={ok:true};
  const context={URL,self:{location:{href:'https://example.test/site/sw.js'},addEventListener(){}},fetch:async()=>{throw Error('offline');},caches:{match:async r=>{requests.push(r);return typeof r==='string' ? shell : undefined;}}};
  vm.runInNewContext(sw,context);
  const fusionScript = html.match(/src="(\.\/assets\/fusion-engine\.js\?v=[^"]+)"/)[1];
  const fusionUrl = new URL(fusionScript, 'https://example.test/site/');
  assert.ok(sw.includes("'" + fusionScript + "'"));
  assert.equal(context.isShelfRequest({mode:'cors'}, fusionUrl), true);
  assert.equal(await context.networkFirst({mode:'navigate',url:'https://example.test/site/?from=singlemessage'}),shell);
  assert.equal(requests[0],'https://example.test/site/index.html');
  await assert.rejects(context.networkFirst({mode:'cors'}),/offline/);
});
test('mobile receipt stacks all six labelled cells only on screen, leaving print tables intact', () => {
  const css=fs.readFileSync('assets/design-responsive.css','utf8');
  assert.match(css,/@media screen and \(max-width: 560px\)/);
  assert.match(css,/\.receipt-scroll table \{ min-width: 0; \}/);
  assert.match(css,/\.receipt-scroll tbody, \.receipt-scroll tr, \.receipt-scroll td \{ display: block; \}/);
  assert.match(css,/nth-child\(6\)::before \{ content: '学校想法与调整'/);
});
test('receipt width and wrapping apply outside the mobile breakpoint', () => {
  const css=fs.readFileSync('assets/design-responsive.css','utf8').split('@media')[0];
  assert.match(css,/\.receipt-toolbar, \.receipt-paper \{ max-width: 100%; \}/);
  assert.match(css,/\.receipt-paper[^{}]*\{ overflow-wrap: anywhere; \}/);
});
test('fusion source subjects size to their labels rather than a fixed-width badge', () => {
  const {app}=setup(), a=app();
  a.setState({cart:['XK-022']});
  assert.equal(a.renderVals().cartItems[0].subject,'信息科技');
  assert.match(html,/<span class="fusion-subject"[^>]*>\{\{item.subject\}\}<\/span>/);
  const css=fs.readFileSync('assets/design-responsive.css','utf8');
  const badge=css.match(/\.fusion-subject \{([^}]+)\}/)[1];
  assert.match(badge,/flex-shrink: 0;/);
  assert.match(badge,/white-space: nowrap;/);
  assert.doesNotMatch(badge,/(?:^|[;\n])\s*width:/);
});
