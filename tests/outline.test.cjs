const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const html=fs.readFileSync('index.html','utf8');
const sw=fs.readFileSync('sw.js','utf8');
const code=html.match(/<script type="text\/x-dc"[^>]*>([\s\S]*?)<\/script>/)[1];
const header=fs.readFileSync('assets/outline-catalog.js','utf8');
const floors=['f1','f2','f3','f4','f5','f6'];
const floorText=Object.fromEntries(floors.map(f=>[f,fs.readFileSync(`assets/outlines/${f}.js`,'utf8')]));
const base={window:{}};
for(const f of ['design-catalog','forum-catalog','suggestion-catalog'])vm.runInNewContext(fs.readFileSync(`assets/${f}.js`,'utf8'),base);
const withLayer={window:{...base.window}};
vm.runInNewContext(header,withLayer);
for(const f of floors)vm.runInNewContext(floorText[f],withLayer);
const layer=withLayer.window.COURSE_MARKET_OUTLINES;
const original=base.window.COURSE_MARKET_CATALOG;
const byId=new Map(original.map(c=>[c[2],c]));
const enrich=base.window.COURSE_MARKET_FORUM.enrichments;
const sugg=base.window.COURSE_MARKET_SUGGESTIONS.items;
function app(win){
 class DCLogic{constructor(){this.state={};this.props={};}setState(n){this.state={...this.state,...n};}}
 const context={window:{...win,scrollTo(){}},localStorage:{getItem(){return null;},setItem(){}},DCLogic,Date,Math,setTimeout(){}};
 vm.runInNewContext(code+'\nthis.Component=Component;',context);return new context.Component();
}
const hours=s=>{let m;if((m=s.match(/^(\d+)课时$/)))return +m[1];if((m=s.match(/^(\d+)分钟$/)))return +m[1]/40;return null;};

test('each floor file holds only its own floor, with no id written twice',()=>{
 const seen=new Map();
 for(const f of floors){
  const ctx={window:{}};vm.runInNewContext(floorText[f],ctx);
  const keys=Object.keys(ctx.window.COURSE_MARKET_OUTLINES.items);
  const written=[...floorText[f].matchAll(/^\s{4}'([A-Z]{2}-\d{3})': \{/gm)].map(m=>m[1]);
  assert.equal(written.length,keys.length,`${f} has a duplicate id`);
  for(const id of keys){
   assert.ok(byId.has(id),`${id} is not an original course`);
   assert.equal(byId.get(id)[0],f,`${id} belongs in ${byId.get(id)[0]}.js, not ${f}.js`);
   assert.ok(!seen.has(id),`${id} appears in ${seen.get(id)} and ${f}`);seen.set(id,f);
  }
 }
 assert.ok(seen.size>=30);
});

test('every outline meets the one-page standard',()=>{
 const problems=[];
 for(const [id,o] of Object.entries(layer.items)){
  const c=byId.get(id);const bad=m=>problems.push(`${id}: ${m}`);
  if(enrich[id])bad('already has a full plan in forum-catalog.js');
  const keys=Object.keys(o).sort().join();
  if(keys!=='assessment,duration,grades,lessons,materials,objectives,safety')bad('fields are '+keys);
  if(!o.grades||!o.duration)bad('missing grades or duration');
  if(!Array.isArray(o.objectives)||o.objectives.length<3)bad('needs at least 3 objectives');
  if(!Array.isArray(o.lessons)||o.lessons.length<3||o.lessons.length>6)bad('needs 3 to 6 lessons');
  if(!Array.isArray(o.materials)||o.materials.length<2)bad('needs at least 2 materials');
  if(!Array.isArray(o.assessment)||o.assessment.length<2)bad('needs at least 2 assessment items');
  if(!Array.isArray(o.safety)||o.safety.length<1)bad('needs at least 1 safety note');
  for(const l of o.lessons||[]){
   if(!Array.isArray(l)||l.length!==3||!l.every(x=>typeof x==='string'&&x.trim()))bad('lesson must be [title, time, activity]');
   else if(l[2].length<15||l[2].length>160)bad(`lesson "${l[0]}" activity should be 15-160 characters`);
  }
  const all=[o.grades,o.duration,...[].concat(o.objectives,o.materials,o.assessment,o.safety),...[].concat(...(o.lessons||[]))];
  if(all.some(s=>typeof s!=='string'||!s.trim()))bad('empty text');
  const text=all.join('|');
  if(/可选/.test(text))bad('lessons the assessment relies on must not be optional');
  if(/https?:|www\.|\.zip|来源学校|评分|TODO|待补/.test(text))bad('links, private fields or placeholders');
  const d=hours(o.duration);const parts=(o.lessons||[]).map(l=>hours(l[1]));
  if(d!==null&&parts.every(x=>x!==null)){const sum=parts.reduce((a,b)=>a+b,0);if(Math.abs(sum-d)>0.15)bad(`duration ${o.duration} but lessons add up to ${sum.toFixed(2)}课时`);}
  const ownWording=c[6]&&c[6]!==c[5]&&o.grades.startsWith(c[6]);
  if(!ownWording&&c[5]==='小学'&&/[七八九]年级|初中|高中|初[一二三]|高[一二三]/.test(o.grades))bad('primary course outlined for secondary grades');
  if(!ownWording&&c[5]==='初中'&&/小学|[一二三四五六](至[一二三四五六])?年级/.test(o.grades))bad('lower secondary course outlined for primary grades');
  if(c[6]&&c[6]!==c[5]&&!o.grades.startsWith(c[6]))bad(`grades "${o.grades}" differ from the original "${c[6]}"`);
  if(sugg[id]&&!o.grades.startsWith(sugg[id][0]))bad(`grades "${o.grades}" differ from the suggestion "${sugg[id][0]}"`);
 }
 assert.deepEqual(problems,[]);
});

test('outline layer is labelled as unconfirmed',()=>{
 assert.match(layer.label,/未经原校确认/);assert.match(layer.note,/未经试教/);
 for(const f of floors)assert.match(floorText[f],/未经原校确认，也未经试教/);
});

test('cards and details show the outline, receipt stays without it',()=>{
 const a=app(withLayer.window);a.setState({limit:9999});
 const v=a.renderVals();
 assert.equal(v.visible.filter(c=>c.hasOutline).length,Object.keys(layer.items).length);
 assert.equal(v.visible.find(x=>x.id==='YW-061').hasOutline,false);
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

test('page works without the outline layer, or with floor files but no header',()=>{
 let a=app(base.window);a.setState({limit:9999});
 let v=a.renderVals();
 assert.equal(v.matchCount,638);assert.ok(v.visible.every(c=>!c.hasOutline));
 const only={window:{...base.window}};vm.runInNewContext(floorText.f2,only);
 a=app(only.window);a.setState(a.stateOfHash('#course=KX-004'));
 assert.match(a.renderVals().detail.outlineLabel,/未经原校确认/);
});

test('outline files load in order and are precached and refreshed with the shelf',()=>{
 const tag=html.match(/outline-catalog\.js\?v=([\w-]+)/)[1];
 const order=[...html.matchAll(/<script src="\.\/assets\/(outline-catalog|outlines\/f[1-6])\.js\?v=([\w-]+)"/g)];
 assert.deepEqual(order.map(m=>m[1]),['outline-catalog',...floors.map(f=>'outlines/'+f)]);
 for(const m of order){assert.equal(m[2],tag);assert.ok(sw.includes(`./assets/${m[1]}.js?v=${tag}`),m[1]);}
 assert.match(sw,/\(forum\|suggestion\|outline\)-catalog/);
 assert.match(sw,/outlines\\\/f\[1-6\]\\\.js/);
});
test('page-facing layer labels and notes never say 推断',()=>{
 for(const f of ['outline-catalog','suggestion-catalog'])assert.doesNotMatch(fs.readFileSync(`assets/${f}.js`,'utf8'),/推断/);
 assert.doesNotMatch(fs.readFileSync('index.html','utf8'),/推断/);
});
