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
for(const f of ['design-catalog','forum-catalog','suggestion-catalog','catalog-overrides'])vm.runInNewContext(fs.readFileSync(`assets/${f}.js`,'utf8'),base);
const withoutOutlineLayers={window:{...base.window}};
vm.runInNewContext(fs.readFileSync('assets/catalog-overrides.js','utf8'),withoutOutlineLayers);
for(const batch of require('../assets/catalog-overrides.js').batches)base.window.COURSE_MARKET_OVERRIDES.register(batch);
const withLayer={window:{...base.window}};
vm.runInNewContext(header,withLayer);
for(const f of floors)vm.runInNewContext(floorText[f],withLayer);
const layer=withLayer.window.COURSE_MARKET_OUTLINES;
const {applyRows,outlines:rewrittenOutlines}=base.window.COURSE_MARKET_OVERRIDES;
const original=applyRows(base.window.COURSE_MARKET_CATALOG);
const byId=new Map(original.map(c=>[c[2],c]));
test('the dance chat reveals its abbreviation only after students exchange their own reply',()=>{
 const {lessons,materials}=rewrittenOutlines['YY-133'];
 assert.doesNotMatch(lessons[0][2]+materials[0],/Do u|in the hall/);
 assert.match(materials[1],/Do u want to practise our dance in the hall instead\?/);
 assert.match(lessons[2][2],/再打开下一条完整气泡.*把 Do u 改成 Do you/);
});
const enrich=base.window.COURSE_MARKET_FORUM.enrichments;
const sugg=base.window.COURSE_MARKET_SUGGESTIONS.items;
const expanded={window:{...withLayer.window}};
const byFloor=floors.map(f=>{
 const text=fs.readFileSync(`assets/expansion/${f}.js`,'utf8');
 const ctx={window:{}};
 vm.runInNewContext(text,ctx);
 vm.runInNewContext(text,expanded);
 return [f,ctx.window.COURSE_MARKET_EXPANSION.flatMap(([row,outline])=>applyRows([row]).map(course=>[course,rewrittenOutlines[row[2]]||outline]))];
});
const additions=byFloor.flatMap(([,items])=>items);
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
 const originals=Object.entries(layer.items).map(([id,o])=>[byId.get(id),rewrittenOutlines[id]||o]);
 for(const [c,o] of originals.concat(additions)){
  const id=c[2];const bad=m=>problems.push(`${id}: ${m}`);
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

test('expansion courses have unique records and an outline on their own floor',()=>{
 const baseline=original.concat(base.window.COURSE_MARKET_FORUM.additions);
 const all=baseline.concat(additions.map(([c])=>c));
 assert.equal(new Set(all.map(c=>c[2])).size,all.length);
 const names=new Set(baseline.map(c=>c[3]));
 for(const [floor,items] of byFloor){
  assert.ok(items.length>0,floor);
  for(const [c,o] of items){
   assert.equal(c[0],floor);
   assert.equal(c.length,10);
   assert.match(c[2],/^[A-Z]{2}-\d{3}$/);
   const previous=all.find(row=>row[2].startsWith(c[2].slice(0,3)));
   assert.equal(c[1],previous[1],c[2]);
   assert.ok(c.slice(0,9).every(f=>typeof f==='string'&&f.trim()),c[2]);
   assert.equal(c[9].length,3,c[2]);
   assert.ok(c[9].every(s=>typeof s==='string'&&s.trim()),c[2]);
   assert.ok(o&&!Object.hasOwn(layer.items,c[2]),c[2]);
   assert.ok(!names.has(c[3]),c[3]);
   names.add(c[3]);
   assert.doesNotMatch(JSON.stringify([c,o]),/https?:|www\.|\.zip|来源学校|评分|TODO|待补|推断/);
  }
 }
});

test('expanded catalog supports browsing, search, deep links and cart',()=>{
 const a=app(expanded.window);a.setState({limit:9999});
 const all=a.renderVals();
 assert.equal(all.courseTotal,original.length+base.window.COURSE_MARKET_FORUM.additions.length+additions.length);
 assert.equal(all.visible.filter(c=>c.hasOutline).length,Object.keys(layer.items).length+additions.length);
 assert.equal(a.db().courses.find(c=>c.id==='SX-010').name,byId.get('SX-010')[3]);
 const id=additions.find(([c])=>c[1]==='心理安全'&&c[4]==='高')[0][2];
 a.setState({counter:'心理安全',stage:'高',q:id});
 const result=a.renderVals();
 assert.equal(result.matchCount,1);
 assert.equal(result.visible[0].id,id);
 result.visible[0].toggle();
 assert.equal(a.renderVals().cartCount,1);
 a.setState(a.stateOfHash('#course='+id));
 const detail=a.renderVals().detail;
 assert.equal(detail.id,id);
 assert.equal(detail.outlineLabel,'一页纲要 · 教学建议');
 assert.equal(detail.outline.lessons.length,4);

 a.setState({floor:'f1',counter:'英语',stage:'高',q:'分镜'});
 const language=a.renderVals().visible.find(c=>c.id==='YY-105');
 assert.equal(language.name,'一句英语原文，拍出两种变身');
 a.setState(a.stateOfHash('#course='+language.id));
 assert.equal(a.renderVals().detail.outline.lessons[1].title,'导演组分道');
});

test('2F math and science case courses are browsable in the high school filter',()=>{
 const a=app(expanded.window);
 for(const [counter,id] of [['数学','SX-093'],['科学','KX-090']]){
  a.setState({floor:'f2',counter,stage:'高',q:id});
  const result=a.renderVals();
  assert.equal(result.matchCount,1,id);
  assert.equal(result.visible[0].id,id);
  result.visible[0].open();
  const detail=a.renderVals().detail;
  assert.equal(detail.outlineLabel,'一页纲要 · 教学建议',id);
  assert.equal(detail.outline.lessons.length,3,id);
 }
});

test('new science, sports and practical courses are searchable and open their outlines',()=>{
 const a=app(expanded.window);
 for(const [floor,counter,stage,id,query] of [
  ['f2','科学','初','KX-150','指纹里的证据链'],
  ['f2','科学','小','KX-151','海绵校园渗水踏查'],
  ['f4','体育','小','TY-132','轮换表怎么排'],
  ['f5','综合实践','小','ZH-138','一平米科技馆'],
  ['f5','劳动','小','LD-142','一筐菜的定价单'],
  ['f5','劳动','小','LD-143','校园劳动日历']
 ]){
  a.setState({floor,counter,stage,q:query});
  const result=a.renderVals();
  assert.equal(result.matchCount,1,id);
  assert.equal(result.visible[0].id,id);
  result.visible[0].open();
  const detail=a.renderVals().detail;
  assert.equal(detail.id,id);
  assert.equal(detail.outlineLabel,'一页纲要 · 教学建议',id);
  assert.equal(detail.outline.lessons.length,3,id);
 }
});

test('the arts and sports floor includes its 45 new outlines, filterable by high school',()=>{
 const floorItems=byFloor.find(([f])=>f==='f4')[1];
 const newItems=floorItems.filter(([c])=>{
  const [prefix,number]=c[2].split('-');
  return prefix==='TY'&&number>='070'&&number<='091'||prefix==='YS'&&number>='075'&&number<='097';
 });
 assert.equal(newItems.length,45);
 assert.equal(newItems.filter(([c])=>c[1]==='体育').length,22);
 assert.equal(newItems.filter(([c])=>c[1]==='艺术').length,23);
 const a=app(expanded.window);a.setState({floor:'f4',stage:'高',limit:9999});
 const high=a.renderVals().visible;
 const highIds=new Set(high.filter(c=>c.hasOutline).map(c=>c.id));
 assert.equal(newItems.filter(([c])=>highIds.has(c[2])).length,41);
 for(const [id,subject,title] of [
  ['TY-070','体育','把栏放平'],
  ['YS-077','艺术','抽走音乐再演一次']
 ]){
  a.setState({counter:subject,q:id});
  assert.equal(a.renderVals().visible[0].id,id);
  a.setState(a.stateOfHash('#course='+id));
  assert.ok(a.renderVals().detail.outline.lessons.some(l=>l.title===title));
 }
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
 let a=app(withoutOutlineLayers.window);a.setState({limit:9999});
 let v=a.renderVals();
 assert.equal(v.matchCount,399);assert.ok(v.visible.every(c=>!c.hasOutline));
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

test('every expansion file is loaded and precached with network-first updates',()=>{
 const release=html.match(/data-release="([^"]+)"/)[1];
 const stylesheet=`./assets/design-responsive.css?v=${release}`;
 assert.ok(html.includes(`href="${stylesheet}"`));
 assert.ok(sw.includes(`'${stylesheet}'`));
 const matches=[...html.matchAll(/<script src="\.\/assets\/expansion\/(f[1-6])\.js\?v=([\w-]+)"/g)];
 assert.deepEqual(matches.map(m=>m[1]),floors);
 const ctx={self:{addEventListener(){}}};
 vm.runInNewContext(sw,ctx);
 for(const [,f,version] of matches){
  assert.equal(version,release);
  const path=`/assets/expansion/${f}.js?v=${release}`;
  assert.ok(sw.includes('.'+path),f);
  assert.ok(ctx.isShelfRequest({mode:'no-cors'},new URL(path,'https://example.test')),f);
 }
});

test('page-facing layer labels and notes never say 推断',()=>{
 for(const f of ['outline-catalog','suggestion-catalog'])assert.doesNotMatch(fs.readFileSync(`assets/${f}.js`,'utf8'),/推断/);
 assert.doesNotMatch(html,/推断/);
});
