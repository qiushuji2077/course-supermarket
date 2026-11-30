const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const html=fs.readFileSync('index.html','utf8');
const sw=fs.readFileSync('sw.js','utf8');
const code=html.match(/<script type="text\/x-dc"[^>]*>([\s\S]*?)<\/script>/)[1];
const text=fs.readFileSync('assets/outline-catalog.js','utf8');
const base={window:{}};
for(const f of ['design-catalog','forum-catalog','suggestion-catalog'])vm.runInNewContext(fs.readFileSync(`assets/${f}.js`,'utf8'),base);
const withLayer={window:{...base.window}};
vm.runInNewContext(text,withLayer);
const layer=withLayer.window.COURSE_MARKET_OUTLINES;
const original=base.window.COURSE_MARKET_CATALOG;
const enrich=base.window.COURSE_MARKET_FORUM.enrichments;
const sugg=base.window.COURSE_MARKET_SUGGESTIONS.items;
function app(win){
 class DCLogic{constructor(){this.state={};this.props={};}setState(n){this.state={...this.state,...n};}}
 const context={window:{...win,scrollTo(){}},localStorage:{getItem(){return null;},setItem(){}},DCLogic,Date,Math,setTimeout(){}};
 vm.runInNewContext(code+'\nthis.Component=Component;',context);return new context.Component();
}

test('outlines target original courses without a full plan and are complete one-page outlines',()=>{
 const ids=new Set(original.map(c=>c[2]));
 const keys=Object.keys(layer.items);
 assert.ok(keys.length>=30);
 for(const id of keys){
  assert.ok(ids.has(id),id);assert.ok(!enrich[id],id+' already has a full plan');
  const o=layer.items[id];
  assert.ok(o.grades&&o.duration,id);
  for(const k of ['objectives','materials','assessment','safety'])assert.ok(Array.isArray(o[k])&&o[k].length>=1,id+' '+k);
  assert.ok(o.objectives.length>=2&&o.lessons.length>=3,id);
  for(const l of o.lessons)assert.ok(l.length===3&&l.every(x=>typeof x==='string'&&x),id);
  if(sugg[id])assert.equal(o.grades,sugg[id][0],id+' grade differs from suggestion layer');
 }
});

test('outline layer is labelled as unconfirmed and carries no links or private fields',()=>{
 assert.match(layer.label,/未经原校确认/);assert.match(layer.note,/未经试教/);
 assert.doesNotMatch(text,/https?:|来源学校|originalBrief|verifiedPractice|评分|\.zip/);
});

test('cards and details show the outline, receipt stays without it',()=>{
 const a=app(withLayer.window);a.setState({limit:9999});
 const v=a.renderVals();
 assert.equal(v.visible.filter(c=>c.hasOutline).length,Object.keys(layer.items).length);
 assert.equal(v.visible.find(x=>x.id==='YW-001').hasOutline,false);
 a.setState(a.stateOfHash('#course=KX-004'));
 const d=a.renderVals().detail;
 assert.equal(d.hasOutline,true);assert.equal(d.gradeText,'小学三至五年级');
 assert.equal(d.outline.lessons[0].title,'三年级：认识桥梁');assert.match(d.outlineLabel,/未经原校确认/);
 assert.match(html,/class="outline-chip"[^>]*>一页纲要/);
 assert.match(html,/class="outline-box"[\s\S]{0,900}\{\{detail\.outlineLabel\}\}/);
 v.visible.find(x=>x.id==='KX-004').toggle();
 a.setState({detail:null,school:{name:'测试学校',contact:'张老师',phone:'13800000000',term:'',vision:''},orderNo:'CS-TEST',orderDate:'2026-11-30',screen:'receipt'});
 const r=a.renderVals().receiptText;
 assert.match(r,/KX-004/);assert.doesNotMatch(r,/一页纲要|认识桥梁/);
});

test('page works without the outline layer',()=>{
 const a=app(base.window);a.setState({limit:9999});
 const v=a.renderVals();
 assert.equal(v.matchCount,638);assert.ok(v.visible.every(c=>!c.hasOutline));
});

test('outline layer is precached and refreshed with the shelf',()=>{
 const tag=html.match(/outline-catalog\.js\?v=([\w-]+)/)[1];
 assert.ok(sw.includes("./assets/outline-catalog.js?v="+tag));
 assert.match(sw,/\(forum\|suggestion\|outline\)-catalog/);
});
