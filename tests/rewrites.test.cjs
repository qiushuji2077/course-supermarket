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

test('graduation poems use the school emblem and require consent', () => {
  const plan = engine.generate('DY-024/YW-003'.split('/').map(id => catalog.get(id)));
  assert.match(plan.drivingQuestion, /本校.*三礼中实际共用的标识/);
  assert.doesNotMatch(plan.drivingQuestion, /树形/);
  assert.match(plan.phases[2].roles.find(role => role.id === 'DY-024').text, /作者和演读者都同意.*未获双方同意就不排入/);
});

test('the two opening trials belong to the scheduled game lesson', () => {
  const plan = engine.generate('SX-019/SX-030'.split('/').map(id => catalog.get(id)));
  assert.match(plan.phases[1].task, /课前只讲和问.*游戏第2课从两个起点各试摆首轮/);
  assert.match(plan.phases[2].roles.find(role => role.id === 'SX-019').text, /课前.*不摆学具/);
  assert.match(plan.phases[3].task, /游戏第4课.*各玩一局/);
  assert.match(plan.timingDetail, /《学前数学游戏重玩》第2课次（1课时）；《学前数学游戏重玩》第4课次（1课时）/);
});

test('the English survey receives votes and a separate respondent count', () => {
  const plan = engine.generate('XK-129/YY-037'.split('/').map(id => catalog.get(id)));
  assert.match(plan.phases[1].task, /每人只计一次人数，各项分别计票/);
  assert.match(plan.phases[2].roles.find(role => role.id === 'XK-129').text, /待核项只从对应字段的汇总剔除，同一行已核票照计.*各类别票数及有效答题人数/);
  assert.match(plan.phases[3].task, /核类别、票数及有效人数/);
});

test('valid negative food survey answers count as respondents but not as votes', () => {
  const { phases } = engine.generate(['XK-129', 'YY-037'].map(id => catalog.get(id)));
  assert.match(phases[1].task, /空白或无有效回答的票不计人数/);
  assert.match(phases[1].task, /凡有效作答（含答“不”或明确表示未选任何食物）每人只计一次人数.*只给获赞成的类别加票/);
  assert.match(phases[1].task, /有效人数与各类别票数分列/);
  assert.match(phases[3].task, /有效作答计入人数（即使全部答“不”或明确未选任何食物），各类只计赞成票，不用各类票数之和代替人数/);
});

test('poetry comparisons separate the variables being tested', () => {
  const task = (key, phase) => engine.generate(key.split('/').map(id => catalog.get(id))).phases[phase].task;
  assert.match(task('YS-049/YW-012', 1), /同样拍速与音量.*只换重音拍/);
  assert.match(task('YS-102/YW-012', 1), /只加两路固定层.*再在第三轮试插/);
  assert.match(task('YS-026/YW-012', 1), /只换器件.*单独移一次休止位/);
  assert.match(task('YS-013/YW-012', 1), /同一人以同样音量和拍速/);
});

test('fusion records distinguish field, source and missing evidence', () => {
  const task = (key, phase) => engine.generate(key.split('/').map(id => catalog.get(id))).phases[phase].task;
  assert.match(task('YY-099/YY-158', 1), /固定其一，只移一个重音.*暂不亮出/);
  assert.match(task('YS-084/YY-101', 1), /手势被截掉.*换一条确实可见的线索/);
  assert.match(task('SX-042/YY-037', 1), /各一张编码卡.*放回混匀.*不能.*当作调查比例/);
  assert.match(task('YY-037/YY-122', 1), /初选及改后结果.*便签只写替换后/);
  assert.match(task('DY-109/YY-035', 3), /虚构练习.*不把练习卡当真/);
  assert.match(task('YY-035/ZH-034', 1), /同一地点、同一时间窗.*未观察.*不当作改动效果/);
  assert.match(task('YY-018/YY-117', 1), /试画后改掉.*至少两条可查线索.*折住谜底/);
  assert.match(task('YY-022/YY-175', 1), /间接问题.*同一转述时点.*原页独立找到/);
  assert.match(task('SX-065/YY-026', 3), /按符号复拼.*再揭带分块目标图/);
  assert.match(task('YY-026/YY-130', 1), /fell、pushed、grew、became.*翻面遮.*不挡学生视线/);
  assert.match(task('YY-014/YY-015', 1), /同一组人、同一台词和速度.*只加预定动作/);
  assert.match(task('YY-005/YY-115', 1), /虚构发现.*旧线索.*四五句.*不先亮线索卡/);
  assert.match(task('YY-014/YY-030', 1), /同稿同速度.*一遍常读.*只加重圈定的一个词/);
  assert.match(task('YY-001/ZH-097', 1), /等额削减.*听证质询.*代表拿这张单/);
  assert.match(catalog.get('TY-129').outline.lessons[2][2], /十秒内是否排稳，超时重排不抢球.*随回合/);
  assert.match(catalog.get('DY-055').outline.lessons[2][2], /分别记手掌朝向、指尖位置.*来不及的另安排复看.*不记已通过/);
  assert.match(catalog.get('XL-028').outline.lessons[3][2], /两种顺序的第二轮.*只有一轮或撤计/);
  assert.match(catalog.get('KX-045').outline.lessons[3][2], /课内.*记录人.*课后记另一周/);
  assert.match(catalog.get('XK-041').outline.lessons[1][2], /预测、视图和文件夹分开记/);
  assert.match(catalog.get('YY-035').outline.lessons[1][2], /相符、冲突或证据不足/);
  assert.match(catalog.get('YY-037').outline.lessons[2][2], /教师备一张数据可区分的示例图.*核两项人数及差/);
  assert.match(catalog.get('YY-122').outline.lessons[2][2], /分栏记首点和替换后的菜.*只以最终订单栏验读回/);
  assert.match(catalog.get('YY-018').outline.lessons[2][2], /完善上节的同一张谜面/);
  assert.match(catalog.get('YY-022').outline.lessons[2][2], /从待查栏选一问，分别追问两种可能解释/);
  assert.match(catalog.get('YY-026').outline.lessons[2][2], /沿拼片描成图卡，打乱交旁桌/);
  assert.match(catalog.get('YY-034').outline.lessons[1][2], /用同一铅笔.*同一组场景和挡笔判据/);
  assert.match(catalog.get('YY-005').outline.lessons[3][2], /五分钟静读.*符号和原页上的答案位置/);
  assert.match(catalog.get('XK-146').outline.materials.join(' '), /文字稿57%.*有声视频不加字幕86%.*原发布方和独立报道纸卡/);
  assert.match(catalog.get('XK-044').outline.assessment[1], /阈值未启用则标未验近档/);
  assert.match(task('KX-002/LD-023', 1), /做两个纸格.*纸厚及余隙.*缺价就留空/);
  assert.match(task('KX-002/LD-027', 1), /不自行用镰刀.*戴手套.*洗手/);
  assert.match(task('KX-011/SX-038', 3), /日数不齐不直接比合计，相同也不称为完整时段/);
  assert.match(task('KX-011/XK-033', 1), /成对存档.*高度.*不另出门测/);
  assert.match(task('XL-227/YY-153', 0), /虚构午休.*同一午休时段.*不向同学另收/);
  assert.match(task('XL-165/YY-156', 1), /rough 和 still 替换原 calm，只换此词/);
  assert.match(task('YY-155/YY-156', 0), /匿名.*不用于.*正式说明/);
  assert.match(task('YW-145/YY-161', 0), /两条同层理由/);
  assert.match(task('JX-090/YY-168', 3), /仍缺页或找不到证据就标该题未答/);
  assert.match(task('YS-087/YY-171', 1), /三句只涉两端.*过渡图只作想象/);
  assert.match(task('YY-171/YY-175', 1), /三句图中昔今所见.*注明谁回忆/);
  assert.match(task('YY-137/YY-144', 0), /不愿与陌生人共屋.*不把最后一项改成必须独住/);
  assert.match(task('YY-138/YY-144', 3), /先盲读.*若两位都像/);
  assert.match(task('YY-144/YY-152', 0), /More／1B.*Moore／1D.*先收甲单再换岗/);
  assert.match(task('YY-144/ZH-119', 1), /同一截止日.*同文口播和纸卡/);
  assert.match(task('XL-120/YY-144', 1), /亲见行为及时间或地点.*写回事实栏/);
  assert.match(task('XL-139/YY-144', 0), /只选一站.*先走主路线/);
  assert.match(task('XL-161/YY-144', 1), /只替换选中的一句.*遇升险卡不试新句/);
  assert.match(task('XL-200/YY-144', 1), /还有哪处能核对.*来源不明照记待核/);
  assert.match(task('XL-203/YY-144', 1), /到此为止.*两版都.*暂退记分支/);
  assert.match(task('XL-205/YY-144', 1), /路线、返家时点、接应人、未获回复.*停运.*先联系/);
  assert.match(task('XL-210/YY-144', 3), /到约定日期仍未回.*不承诺完全保密/);
  assert.match(task('YW-124/YY-144', 3), /各自能说明和仍不能证明/);
  assert.match(task('JX-092/YY-144', 1), /什么会影响你的选择.*不列二选一/);
  assert.match(task('JX-126/YY-144', 3), /下周三复议.*提前停止的条件/);
  assert.match(task('JX-134/YY-144', 3), /因停卡没做.*缺测，不比两轮/);
  assert.match(task('JX-141/YY-144', 3), /未给日期就留待补/);
  assert.match(task('YY-019/YY-119', 0), /虚构.*不呈现个人照片、联系方式/);
  assert.match(task('YY-137/YY-145', 0), /A每晚最多15币，B必须平躺，C偏好/);
  assert.match(task('YY-022/YY-141', 0), /课前完成.*课后只据日记/);
  assert.match(task('YY-140/YY-141', 1), /种植行动.*没有测温的限制/);
  assert.match(task('YY-141/YY-175', 0), /Belfast 是城市、Glenard 是受访者口中的社区旧称/);
  assert.match(task('KX-014/SX-004', 0), /留原巡线图.*未测及原因/);
  assert.match(task('SX-004/SX-035', 1), /整掌数与尾端余量/);
  assert.match(task('SX-004/SX-119', 1), /走廊不具安全长度.*模拟读数/);
  assert.match(task('SX-004/YY-126', 1), /最后一段通学方式.*每张有效票配一环/);
  assert.match(task('SX-004/ZH-103', 0), /分别估单印宽、相邻组中心距/);
  assert.match(task('LD-022/SX-008', 1), /份数乘每份价.*剩余代币退回/);
  assert.match(task('LD-024/SX-008', 1), /每份成本.*每份售价.*退回余币/);
  assert.match(task('SX-008/SX-028', 1), /同一期初金额.*只记比较和未付款/);
  assert.match(task('LD-001/SX-009', 1), /不把净重当件数.*单价乘售出件数/);
  assert.match(task('LD-022/SX-009', 1), /票号.*佣金比例及两方所得/);
  assert.match(task('LD-024/SX-009', 0), /每份售价、虚构寄售者和佣金率.*票号/);
  assert.match(task('KX-054/YS-018', 3), /没有同盆两个可比时点.*证据不足/);
  assert.match(task('JX-121/KX-056', 3), /成品也不稳.*纸面方向示意/);
  assert.match(task('KX-056/SX-034', 1), /两者都不稳.*纸面示意.*起点和约定格长/);
  assert.match(task('KX-057/TY-032', 1), /到同高才各记一组力和行程/);
  assert.match(task('KX-004/KX-066', 1), /同一上限.*原表.*本次未试/);
  assert.match(engine.generate(['KX-060', 'KX-066'].map(id => catalog.get(id))).phases[2].roles.map(role => role.text).join(' '), /两个预先封好.*不拆、不摇，不加磁铁/);
  assert.match(task('DY-024/YW-003', 1), /改成诗后再选稿.*节目签.*未获同意就不排入/);
  assert.match(task('XL-145/YY-091', 1), /明确同意才移动纸人.*无回应.*备选时间与地点/);
  assert.match(task('YW-003/YW-102', 1), /力度、间隔和空拍.*再交给写诗者/);
  assert.match(task('YW-003/YW-027', 3), /愿意交教师才请教师/);
  assert.match(task('KX-059/YW-005', 3), /事先没见过.*记未答/);
  assert.match(task('YW-021/YW-064', 1), /标明录音而非校内实测.*留缺/);
  assert.match(task('KX-019/YW-025', 1), /各计一次.*半格.*缺拍.*没有合格配对不比较/);
  assert.match(task('YW-014/ZH-033', 1), /保持三处不动.*两种颜色.*缺描就标缺/);
  assert.match(task('XK-052/YW-015', 1), /标未写.*再依据清单画第一稿/);
  assert.match(task('YW-015/YW-050', 1), /先给原页.*编号.*不抄邻图/);
  assert.deepEqual(pairs.items.get('YW-026/YY-016').roles.find(role => role.id === 'YY-016').additionalLessons, [1, 3, 4]);
});

test('reading and observation fusions verify evidence before reporting a conclusion', () => {
  const plan = key => engine.generate(key.split('/').map(id => catalog.get(id)));
  assert.match(plan('YW-033/YW-127').phases[1].task, /初解.*再拆第3段揭晓页/);
  assert.match(plan('YW-042/YW-044').phases[1].task, /伯牙的琴声.*别只凭停顿判义/);
  assert.match(plan('LD-002/YW-026').phases[0].task, /缺共同植株或配对读数.*不做两日差值/);
  assert.match(plan('LD-025/YW-026').phases[1].task, /只写一日实见，不拼凑变化/);
  assert.match(plan('LD-027/YW-026').phases[3].task, /教师带队沿田边目测/);
});

test('remaining lesson products have usable steps and references', () => {
  const plan = key => engine.generate(key.split('/').map(id => catalog.get(id)));
  assert.match(plan('YW-033/YW-034').phases[1].task, /两篇课文，各抄一处人物行动和页码/);
  assert.match(plan('YW-011/YW-033').phases[1].task, /没有对应例就标不适用/);
  assert.match(plan('YW-033/YW-125').phases[0].task, /第一部第10章.*选定来信人/);
  assert.match(plan('YW-031/YW-131').phases[1].task, /只留编号.*选一稿续写/);
  assert.match(catalog.get('TY-126').steps[2], /篮球按是否进框及偏向记/);
  assert.match(catalog.get('LD-025').outline.lessons[3][2], /青团、粽子或饺子/);
  assert.deepEqual(catalog.get('XL-012').outline.lessons.map(lesson => lesson[1]), ['每课时', '每学期', '每学期', '每学期']);
});

test('language outlines connect the products to the course tasks', () => {
  const get = id => catalog.get(id).outline;
  assert.match(get('YW-005').lessons[1][2], /脱稿讲完后由听众复述/);
  assert.doesNotMatch(get('YW-005').lessons[2][2], /两条/);
  assert.match(get('YW-010').lessons[1][2], /按提纲采访并录下获准片段.*教师拟例/);
  assert.match(get('YW-010').lessons[4][2], /校对口述史目录与样页/);
  assert.match(catalog.get('YW-012').steps[2], /各段都试一处动作/);
  assert.match(get('YW-013').lessons[3][2], /用于日常语文课/);
  assert.match(catalog.get('YW-027').intro, /虚构的纸伞/);
});

test('KX-035 uses the same lateral displacement and a record sheet for each frame', () => {
  const course = catalog.get('KX-035');
  assert.match(course.steps[2], /各轻推到同一刻度/);
  assert.match(course.outline.materials.join('；'), /每架一张松动记录单/);
});

test('TY-112 names the incident cards and keeps water practice outside the dry simulation', () => {
  const course = catalog.get('TY-112');
  assert.match(course.steps[2], /河岸滑落、小船倾覆、见同伴遇险/);
  assert.match(course.outline.safety.join('；'), /不得私自到海边、江河试仰浮.*救生员看护的泳池/);
});

test('XL-174 provides the alternative markers used in its closing activity', () => {
  const course = catalog.get('XL-174');
  assert.match(course.outline.materials.join('；'), /有纹理的图卡及大字提示卡/);
  assert.match(course.steps[2], /大字或触感提示.*退出.*返回记号纸/);
});

test('paper scenarios preserve choice before the new condition and during the trial', () => {
  const phases = key => engine.generate(key.split('/').map(id => catalog.get(id))).phases;
  assert.match(phases('XL-024/XL-161')[1].task, /未翻风险卡先.*再给.*加威胁卡/);
  assert.match(phases('JX-096/XL-174')[0].task, /静态纸卡.*不现场播放/);
  assert.match(catalog.get('XL-004').outline.safety.join('；'), /不要求说真实经历，可旁听或退出/);
});

test('paper invitation and waiting-map fusions stay within their cited lessons', () => {
  for (const key of ['JX-089/XL-153', 'XL-153/YY-091']) {
    const plan = engine.generate(key.split('/').map(id => catalog.get(id)));
    assert.doesNotMatch(JSON.stringify(plan), /纪要|接应条/);
  }
});

test('TY-071/TY-122 covers the follow-up finding', () => {
  const {phases} = engine.generate(['TY-071', 'TY-122'].map(id => catalog.get(id)));
  assert.match(phases[3].task, /凭双栏动作卡.*脚掌.*膝盖.*屈髋.*核改练条.*再试/);
});

test('YS-009/YS-039 covers the follow-up finding', () => {
  const {phases} = engine.generate(['YS-009', 'YS-039'].map(id => catalog.get(id)));
  assert.match(phases[1].task, /同一个应起拍给正式入唱手势.*末字前给.*末字说完后、应起拍之前给/);
});

test('YS-043/ZH-062 covers the follow-up finding', () => {
  const plan = engine.generate(['YS-043', 'ZH-062'].map(id => catalog.get(id)));
  assert.equal(plan.timing, '约 5 课时');
  assert.match(plan.timingDetail, /第5课次.*第3课次/);
});

test('LD-087/TY-069 covers the follow-up finding', () => {
  const {phases} = engine.generate(['LD-087', 'TY-069'].map(id => catalog.get(id)));
  assert.match(phases[1].task, /卷尺零刻度.*最小分度.*用原卷尺同法复测/);
  assert.match(phases[3].task, /卷尺复测.*相等则并列/);
});

test('XK-129 covers the follow-up finding', () => {
  const lesson = catalog.get('XK-129').outline.lessons[2][2];
  assert.match(lesson, /9999分钟先查来源.*保留原数并标待核.*不计入阅读时长汇总/);
});

test('YS-119 covers the follow-up finding', () => {
  assert.match(catalog.get('YS-119').outline.lessons[2][2], /两张同批同版.*先核四角完好.*角痕有无新增/);
  assert.match(engine.generate(['YS-042', 'YS-119'].map(id => catalog.get(id))).phases[1].task, /两套各发一张同版.*新增折角/);
});

test('ZH-059 specifies the restored outline checks', () => {
  const { outline } = catalog.get('ZH-059');
  assert.match(outline.lessons[1][2], /没有亮就关电交教师检查/);
  assert.match(outline.assessment.join('；'), /稳定发光，才记录/);
});

test('YS-011 specifies the restored outline checks', () => {
  const { outline } = catalog.get('YS-011');
  assert.match(outline.lessons[0][2], /观看者、保存期限及撤回方式.*纸面模拟也在开拍许可单填/);
});

test('YS-003 specifies the restored outline checks', () => {
  const { outline } = catalog.get('YS-003');
  assert.match(outline.lessons[1][2], /八小节.*试唱三次/);
  assert.match(outline.assessment.join('；'), /至少两次在提示拍进入/);
});

test('TY-020 uses the original tiers and the coach records for progression', () => {
  const { outline } = catalog.get('TY-020');
  assert.match(JSON.stringify(outline.lessons), /握拍.*模拟担任裁判.*发球接发球.*双打战术配合.*弧圈球.*落点图和回合数.*逐级参赛/);
  assert.doesNotMatch(JSON.stringify(outline), /五次有三次|四格纸|连续对送三拍/);
});

test('TY-046 revises from a recorded turn before retesting', () => {
  const { steps } = catalog.get('TY-046').forumPlan;
  assert.match(steps[3].activity, /前课记录的折返点.*修订一个点位.*按原图和修订图分别复走/);
});

test('DY-014 preserves evidence and authority checks', () => {
  assert.match(JSON.stringify(catalog.get('DY-014').outline.lessons), /标对应史料的出处.*另一组指认.*哪项权限不能照搬/);
});

test('ZH-025 retains the actionable outline requirement', () => {
  assert.match(JSON.stringify(catalog.get('ZH-025').outline), /先藏尺寸卡.*再给卡.*两段之和须与总量相符/);
});

test('LD-025 retains the actionable outline requirement', () => {
  assert.match(JSON.stringify(catalog.get('LD-025').outline), /择洗、秤量与收拾三项/);
});

test('JX-019 retains the actionable outline requirement', () => {
  assert.match(JSON.stringify(catalog.get('JX-019').outline), /只在家中核对.*不带到课堂或上传/);
});

test('XK-150 retains the actionable outline requirement', () => {
  assert.match(JSON.stringify(catalog.get('XK-150').outline), /带符号的乘积.*公分母逐项相加/);
});

test('TY-025 retains the actionable outline requirement', () => {
  assert.match(JSON.stringify(catalog.get('TY-025').outline), /分读谱、试玩、观察三岗/);
});

test('miniature woodball separates a hole subtotal from the three-hole total', () => {
  const plan = engine.generate(['TY-038', 'TY-100'].map(id => catalog.get(id)));
  assert.match(plan.phases.at(-1).task, /复算洞内杆数，再用三洞小计复算总杆数/);
});

test('DY-017/KX-017 keeps its trial and verification aligned', () => {
  const flow = JSON.stringify(engine.generate('DY-017/KX-017'.split('/').map(id => catalog.get(id))).phases);
  assert.match(flow, /四年级.*规则卡号或配对照片.*五至六年级.*法律名称及条文号/);
});

test('XK-031/XK-128 keeps its trial and verification aligned', () => {
  const flow = JSON.stringify(engine.generate('XK-031/XK-128'.split('/').map(id => catalog.get(id))).phases);
  assert.match(flow, /两套各改了几张标牌和几处台账/);
  assert.deepEqual(pairs.items.get('XK-031/XK-128').roles.map(role => role.additionalLessons), [[4], [2]]);
});

test('YS-042/ZH-062 keeps its trial and verification aligned', () => {
  const flow = JSON.stringify(engine.generate('YS-042/ZH-062'.split('/').map(id => catalog.get(id))).phases);
  assert.match(flow, /同一件轻物.*放前及放稳后同一标点的离桌高度/);
  assert.match(flow, /没有可比读数.*照片组只报可读尺寸/);
});

test('DY-036/TY-022 keeps its trial and verification aligned', () => {
  const plan = engine.generate('DY-036/TY-022'.split('/').map(id => catalog.get(id)));
  const flow = JSON.stringify(plan.phases);
  assert.match(flow, /每次都记是否踩线、方向是否正确和有没有人挡出口/);
  assert.match(flow, /两轮踩线、错向和堵出口/);
  assert.match(plan.phases[1].task, /五名学生按固定顺序用指定脚各慢试一次/);
  assert.match(flow, /仍由原来五名学生按原顺序各慢试一次.*同一只脚和同一入口/);
  assert.match(flow, /两轮人员不齐就只记观察，不作前后比较/);
});

test('the ground-game station checks a single entrance change against the same rotation counts', () => {
  const record = pairs.items.get('DY-036/TY-010');
  assert.equal(record.roles[1].lesson, 4);
  assert.deepEqual(record.roles[1].additionalLessons, [2, 3, 5]);
  const plan = engine.generate(['DY-036', 'TY-010'].map(id => catalog.get(id)));
  const flow = JSON.stringify(plan.phases);
  assert.match(flow, /远离台阶与器械.*缓冲通道/);
  assert.match(flow, /候位减少、参与人次不降、没有迎面对冲/);
});

test('campus solar-term cards cite only the agreed observation window', () => {
  const plan = engine.generate(['KX-011', 'YY-040'].map(id => catalog.get(id)));
  const flow = JSON.stringify(plan.phases);
  assert.match(plan.drivingQuestion, /连续五天/);
  assert.match(flow, /逐日标日期.*该格留空并标缺测/);
  assert.match(flow, /日期是否来自所选五天/);
  assert.doesNotMatch(JSON.stringify(plan), /节气期间每天/);
});

test('story groups can carry out all six steps and complete the same monthly paper at school', () => {
  const { lessons } = catalog.get('JX-011').outline;
  assert.match(lessons[1][2], /发邀请.*登记阅读偏好.*选同一书段.*分读者和图卡员.*排演并做一期月报.*交换回执/);
  assert.match(lessons[3][2], /家庭团和校内团每月都合作完成一期读书小报/);
});

test('sky colouring schedules the programmed outline, printing and peer revision lessons', () => {
  const plan = engine.generate(['YS-034', 'ZH-060'].map(id => catalog.get(id)));
  assert.match(plan.timingDetail, /《[^》]+》第1课次（1课时）；《[^》]+》第2课次（1课时）；《[^》]+》第3课次（1课时）$/);
  assert.match(plan.phases.find(phase => phase.title === '探究').task, /先用程序画出.*导出.*交换.*交回绘图组修改/);
});

test('a model photo supports dimensions but not seam, support or material claims', () => {
  const plan = engine.generate(['XK-046', 'ZH-062'].map(id => catalog.get(id)));
  assert.match(plan.phases.at(-1).task,
    /两件均有用料记录才比较用料。只有带尺照片时只比同版可读边长，把打印件接缝、支撑和用料标为未核/);
});

test('label trials compare old and new labels within each sorting group', () => {
  const plan = engine.generate(['DY-035', 'ZH-054'].map(id => catalog.get(id)));
  assert.match(plan.phases.find(phase => phase.title === '探究').task,
    /甲组先用旧标再用新标，乙组先用新标再用旧标；每组两轮都由原组成员试投/);
  assert.match(plan.phases.at(-1).task, /先比自己的新旧标误投率/);
});

test('annual course schedules are not billed as fusion activity time', () => {
  const timings = {
    'DY-015/DY-082': '约 40 分钟',
    'KX-054/LD-002': '约 40 分钟',
    'LD-002/XK-001': '约 40 分钟',
    'KX-002/LD-016': '约 40 分钟',
    'LD-016/ZH-002': '约 35 分钟',
    'KX-002/LD-023': '约 45 分钟',
    'LD-023/SX-028': '20 分钟；1 课时',
    'LD-023/SX-008': '约 55 分钟',
    'LD-023/LD-054': '20 分钟；1 课时；1 课时；1 课时',
    'DY-015/LD-103': '约 40 分钟',
    'DY-015/XL-131': '约 40 分钟',
    'LD-002/YW-026': '约 60 分钟',
    'YW-002/YW-046': '约 40 分钟',
    'LD-002/ZH-053': '约 60 分钟',
    'LD-023/YY-123': '约 60 分钟',
  };
  for (const [key, time] of Object.entries(timings)) {
    const plan = engine.generate(key.split('/').map(id => catalog.get(id)));
    assert.equal(plan.timing, time, key);
    assert.doesNotMatch(plan.timingDetail, /每学年|全学年/, key);
  }
  const preview = key => engine.generate(key.split('/').map(id => catalog.get(id)));
  assert.match(preview('LD-023/YY-123').timingDetail, /第1课次（9分钟）.*第2课次（19分钟）.*第3课次（12分钟）/);
  assert.match(preview('LD-023/SX-008').timingDetail, /第4课次（15分钟）/);
  assert.match(preview('LD-002/YW-026').timingDetail, /第1课次（10分钟）/);
  assert.match(preview('KX-054/LD-002').phases.find(phase => phase.title === '制作').roles[0].text, /两次看画共安排二十分钟，分在不同季节/);
  assert.match(preview('LD-002/ZH-053').phases.find(phase => phase.title === '制作').roles[0].text, /连续八周每周到同一盆旁量一次/);
});

test('the paper cue exercise permits accessible cues or opting out without actual noise', () => {
  const plan = engine.generate(['XL-174', 'XL-176'].map(id => catalog.get(id)));
  assert.match(plan.phases.find(phase => phase.task.includes('模拟噪音')).task, /静态卡或低声描述模拟噪音.*大字或触感标记.*退出/);
});

test('the programme archive verifies rescans before recording images as ready to lend', () => {
  const outline = catalog.get('LD-135').outline;
  assert.match(outline.lessons[2][2], /按件号和面序重扫或换教师备图.*回看最小字和图边，能辨才登记为可借；仍模糊则标暂不外借/);
  assert.ok(outline.assessment.some(item => item.includes('首检状态和补图后清晰度')));
});

test('the tea exhibit collects only evidence available on each label version', () => {
  const plan = engine.generate(['YS-045', 'ZH-004'].map(id => catalog.get(id)));
  assert.match(plan.phases.at(-1).task, /有器形组在图上圈实际用到的轮廓；无器形组只标用到的共同文字，无可用线索就写未找到/);
});

test('the seasonal menu prices converted portions at the listed unit prices', () => {
  const plan = engine.generate(['LD-020', 'YW-004'].map(id => catalog.get(id)));
  assert.match(plan.phases.at(-1).task, /用量折成价卡上的计价单位，用折算后的数量乘单价，再把各项小计相加核总价/);
});

test('the local architecture tour budgets the reuse and two walk-through activities', () => {
  const key = 'YS-020/ZH-005';
  const ids = key.split('/');
  const plan = engine.generate(ids.map(id => catalog.get(id)));
  assert.equal(plan.timing, '约 40 分钟');
  assert.match(plan.timingDetail, /第4课次（10分钟）.*第4课次（15分钟）.*第5课次（15分钟）/);
  assert.doesNotMatch(plan.timingDetail, /每学年|第3课次/);
  assert.match(plan.phases[0].task, /已有作品.*不在此活动中建模/);
  const record = structuredClone(pairs.items.get(key));
  for (const lessonMinutes of [{3: 10}, {4: 0}]) {
    record.roles[0].lessonMinutes = lessonMinutes;
    assert.ok(engine.pairRecordErrors(record, catalog).includes('ZH-005: invalid fusion lesson minutes'));
  }
});

test('the three-instrument rehearsal records the two transitions in the score', () => {
  const outline = catalog.get('YS-013').outline;
  assert.match(outline.lessons[3][2], /竖笛组.*鼓组按谱上的第一拍接入.*鼓组到休止处停下后尤克里里.*竖笛交鼓、鼓交尤克里里的两处/);
  assert.match(outline.assessment.join(''), /竖笛交鼓、鼓交尤克里里的两处拍点.*有接错才复练/);
});

test('revised previews verify actual weights and distinguish missing observations', () => {
  const planFor = key => engine.generate(key.split('/').map(id => catalog.get(id)));
  const weighing = planFor('KX-042/LD-057');
  assert.match(weighing.phases.at(-1).task, /逐份查偏差，再加总实测值与给定总量核对/);
  const window = planFor('YS-100/YS-106');
  assert.match(window.timingDetail, /第2课次（20分钟）.*第3课次（10分钟）.*第3课次（10分钟）/);
  assert.match(window.phases.at(-1).task, /找不到位置与找得到却不见蓝分别记/);
});

test('reading and interview rewrites carry the same constraints into the lesson plan', () => {
  assert.equal(catalog.get('YW-005').outline.lessons[4][1], '辩论社团');
  assert.match(catalog.get('YW-012').outline.lessons[3][2], /播前.*试读/);
  assert.match(catalog.get('YW-015').outline.assessment[0], /朗读选择及理由/);
  const reading = catalog.get('YW-015').outline;
  assert.match(reading.duration, /教学周晨读一首/);
  assert.match(reading.materials.join(''), /按学校实际教学周选篇/);
  assert.doesNotMatch(JSON.stringify(reading), /300首|三百首/);
  assert.match(catalog.get('YW-027').outline.assessment[0], /诗歌本.*持续写作/);
  const interview = catalog.get('YW-010').outline;
  assert.match(interview.lessons[0][2], /样页审定后30天内且不晚于学年末/);
  assert.match(interview.safety.join(''), /书面同意.*两人同行/);
  assert.match(catalog.get('YW-013').outline.lessons[0][2], /按主题|从主题查编号的目录/);
  assert.match(catalog.get('YW-026').outline.safety.join(''), /不踩作物.*教师须在场/);
  assert.doesNotMatch(catalog.get('YW-033').intro, /十秒/);
  assert.match(catalog.get('TY-126').outline.lessons[2][2], /差几秒写在卡上/);
  const rehearsal = catalog.get('TY-126').outline;
  assert.match(rehearsal.materials.join(''), /预演总秒数、实做总秒数、相差秒数/);
  assert.match(rehearsal.assessment.join(''), /整体偏快、偏慢还是等时/);
  assert.doesNotMatch(rehearsal.assessment.join(''), /哪一段/);
  assert.match(catalog.get('YS-003').outline.lessons[0][2], /各班选定的班歌分声部/);
  assert.match(catalog.get('LD-025').outline.lessons[3][1], /厨房约6课时/);
  assert.match(catalog.get('ZH-033').outline.lessons[0][2], /拓片.*猜灯下影边/);
  assert.match(catalog.get('DY-024').outline.lessons[2][2], /写给未来的信/);
  assert.match(catalog.get('DY-032').outline.lessons[5][2], /权利与义务后写承诺书/);
  assert.match(catalog.get('XL-012').outline.safety.join(''), /旁听、退出/);
});

test('source repairs retain the active exercise, materials, and cited lesson', () => {
  const freezing = catalog.get('KX-038').outline;
  assert.match(freezing.lessons[1][2], /教师课前用敞口塑料容器取得的两轮水样记录/);
  assert.match(freezing.lessons[2][2], /首次见冰时的测读温度.*两分钟一读不能确定冰从何时、在几度开始形成/);
  assert.doesNotMatch(freezing.materials.join(''), /试管/);
  assert.match(catalog.get('TY-025').outline.duration, /十分钟课间/);
  assert.match(catalog.get('TY-116').outline.lessons[2][2], /每四分钟.*岔气立即停止运动/);
  assert.doesNotMatch(catalog.get('XL-016').outline.materials.join(''), /聽/);
  assert.equal(pairs.items.get('TY-020/TY-038').roles.find(role => role.id === 'TY-020').lesson, 2);
  assert.deepEqual(pairs.items.get('YS-032/YS-100').roles.find(role => role.id === 'YS-100').additionalLessons, [1, 2]);
  assert.deepEqual(pairs.items.get('YS-032/YY-018').roles.find(role => role.id === 'YY-018').additionalLessons, [3]);
  assert.match(catalog.get('YW-057').outline.lessons[3][2], /「找成人」第三栏/);
  assert.match(catalog.get('XK-136').outline.safety.join(''), /不接市电电器/);
  assert.match(catalog.get('TY-010').outline.lessons[3][2], /参加了几人次.*等候格还有几人/);
  assert.match(catalog.get('TY-108').outline.materials.join(''), /界外碰地点分栏的判例单/);
  assert.deepEqual(pairs.items.get('YW-051/YW-063').roles.find(role => role.id === 'YW-063').additionalLessons, [2]);
  assert.deepEqual(pairs.items.get('XL-214/YW-121').roles.find(role => role.id === 'XL-214').additionalLessons, [3]);
  assert.equal(pairs.items.get('DY-015/DY-082').roles.find(role => role.id === 'DY-015').lesson, 3);
});

test('home art submission and the three-meter riding trial match their course descriptions', () => {
  const art = catalog.get('JX-019');
  assert.match(art.intro, /班级只交纸面重排/);
  assert.match(art.outline.lessons[3][2], /班级只展示原图加纸面构图/);
  const riding = catalog.get('TY-098');
  assert.match(riding.intro, /试独骑三米/);
  assert.match(riding.outline.lessons[3][2], /教师签过才.*独骑三米/);
  assert.match(riding.outline.assessment[1], /获准试骑三米另记/);
  assert.match(riding.outline.materials.join(''), /三米试骑落点/);
  assert.doesNotMatch(riding.outline.materials.join(''), /三至五米/);
  assert.equal(riding.outline.duration, '4段各30分钟（共120分钟）');
});

test('the distance reminder replays the same three inputs after changing one setting', () => {
  const reminder = catalog.get('XK-044');
  assert.match(reminder.steps[2], /只修改阈值或延时中的一个/);
  assert.match(reminder.outline.lessons[3][2], /只改阈值或延时之一.*保持标线、纸板方向、移开时长和其余设置不变.*同序重放比较两版/);
});

test('the doodle exercise names the same number of supplemental cards in both views', () => {
  const doodles = catalog.get('XK-098');
  assert.match(doodles.intro, /补三张纸卡/);
  assert.match(doodles.outline.lessons[2][2], /补三张纸卡/);
});

test('the media lesson names verification and the light schedule does not promise an extra activity', () => {
  assert.match(catalog.get('XK-139').name, /六种谣言信号.*独立出处/);
  const light = catalog.get('ZH-033');
  assert.doesNotMatch(light.intro, /每年完成一次预记/);
  assert.match(light.outline.assessment[0], /描影、日影、色序、色轮、倒像或皮影/);
});

test('second-round review keeps public previews and course directions consistent', () => {
  const preview = key => engine.generate(key.split('/').map(id => catalog.get(id)));
  const title = preview('SX-042/YY-037').names[0];
  assert.match(title, /多选菜单的一道菜/);
  assert.doesNotMatch(title, /单选/);

  const sound = preview('KX-119/YS-026');
  const production = sound.phases.find(phase => phase.title === '制作');
  assert.match(production.roles.find(role => role.id === 'YS-026').text,
    /只用教师预封的同材短盒.*不接触散装豆粒/);
  assert.doesNotMatch(JSON.stringify(sound), /自制乐器/);

  const rope = catalog.get('TY-102');
  assert.match(rope.intro, /换头绳前后各观察一轮，每轮最多十五秒/);
  assert.match(rope.outline.lessons[2][2], /首轮后换头绳.*复记一次/);
  assert.match(rope.outline.assessment[0], /同一口令同步发力、共同缓收/);

  const tag = catalog.get('TY-118').outline;
  assert.match(tag.lessons[3][2], /同一回合号.*未累至第四次有效拔带时.*纸面判例/);
  assert.match(tag.assessment[1], /同号观察表和路线图.*防线/);

  const watering = preview('LD-053/ZH-055');
  assert.match(watering.phases[0].task, /试验组用细孔盖，对照组用粗孔盖/);
  assert.match(watering.phases.at(-1).task, /逐周用粗孔组减细孔组，再加总有效周差额.*任一组未渗则整对不计/);

  const bridge = catalog.get('KX-004').outline;
  assert.match(bridge.lessons[2][2], /同一轻载片质量和安全片数上限.*首次可见变形或支座滑动就停/);
  assert.match(bridge.assessment[1], /到限未见变形/);
});

test('the rendered fusion catalog avoids public inference jargon', () => {
  for (const key of pairs.items.keys()) {
    assert.doesNotMatch(JSON.stringify(engine.generate(key.split('/').map(id => catalog.get(id)))), /推断/, key);
  }
});

test('the flag rugby preview and fourth lesson use the same non-contact turnover rule', () => {
  const { lessons, safety } = catalog.get('TY-118').outline;
  assert.match(lessons[3][2], /只拔软带.*第四次合法带停换球权/);
  assert.match(safety[0], /不以触身作为防守/);
  const plan = engine.generate(['TY-118', 'TY-121'].map(id => catalog.get(id)));
  assert.match(plan.drivingQuestion, /第四次合法拔带即换球权/);
  assert.match(JSON.stringify(plan.phases), /触身不算有效带停/);
});

test('pearl ball gives leftover students a route through all three roles', () => {
  const { lessons, assessment } = catalog.get('TY-101').outline;
  assert.match(lessons[3][2], /余三至五人另编小组.*余一或两人由已上场同伴补足三人/);
  assert.match(lessons[3][2], /低速无对抗传接.*三轮后核每个人三个岗都有记录/);
  assert.match(assessment[0], /逐人有三个岗位及对应轮次/);
});

test('the relay pocket preview compares only pocket position and preserves the timing endpoints', () => {
  const plan = engine.generate(['TY-008', 'TY-045'].map(id => catalog.get(id)));
  const roles = plan.phases.find(phase => phase.title === '制作').roles;
  assert.match(roles.find(role => role.id === 'TY-045').text, /同一条低速无障碍折返道.*取卡起表、越线停表/);
  assert.match(roles.find(role => role.id === 'TY-008').text, /交换先后，同一位学生的两笔用时/);
});

test('course and outline source files remain byte-identical to upstream', () => {
  const hashes = {
    'design-catalog.js': '0e67f653b5c9605612b20b9821610e22a1920c666d2ca42f4afba0f150fc3005',
    'forum-catalog.js': '90e549dcc40ccbe38875c9f14065e4bc619e91da3fe3176dfc4634d6fd7167dd',
    'expansion/f1.js': 'a69b23110b5e851ac0e5079a8cce42c7899011b5e362d49721dfe9a274d768ea',
    'expansion/f2.js': '6224ca9b69cba1d93258d9bb2a47bec631b284e09f56f0fde4e19f6cf2b8f3b3',
    'expansion/f3.js': '13d3f88fcb63857a2ec3d97f386ee6d76ade81a741ff3e94ece408653d9b093c',
    'expansion/f4.js': '444c7f6979ceb430ec11de913536f10db45455d11c15df10a6432880eca15962',
    'expansion/f5.js': 'f6059bd2e9193190e0a9c40f4d3506964c420c8a1f2f985cac6b374d387db122',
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
  assert.match(vote, /换标识前后的现场计数.*对齐星期、时段和观察窗长度.*干净样品试投单独附页/);
  assert.match(vote, /未获许可试换就标现场复测未做/);
  const weather = preview('KX-011/KX-038');
  assert.match(weather, /校园实测栏.*样品变化栏/);
  assert.match(weather, /只使用教师.*敞口塑料容器/);
  assert.match(weather, /首冰时点的测读温度和相邻液面，缺前一行则不算液面差/);
  assert.match(weather, /若未见冰.*何时仍未见冰.*首冰和液面差留空/);
  const rhythm = preview('TY-003/TY-025');
  assert.match(rhythm, /教师示范.*无绳跨格/);
  assert.match(rhythm, /等距.*纸拍条|纸拍条.*等距/);
  assert.match(rhythm, /10分钟课间/);
});

test('the rewritten campus rainfall comparison distinguishes coverage from totals', () => {
  const plan = engine.generate(['KX-011', 'SX-038'].map(id => catalog.get(id)));
  assert.match(plan.drivingQuestion, /有效观测天数相同.*比较合计/);
  assert.match(JSON.stringify(plan.phases), /缺测断线/);
});

test('language rewrites use the same facts and decisions in activities and assessments', () => {
  const help = catalog.get('YW-057').outline;
  assert.deepEqual(help.lessons.map(([, time]) => time), ['10分钟', '10分钟', '20分钟', '1课时']);
  assert.match(help.lessons[1][2], /持续受排斥.*可信成人接手/);
  const debate = catalog.get('YY-001').forumPlan.steps;
  assert.match(debate[1].activity, /对读两份文件.*预算限制/);
  assert.match(debate[4].activity, /逐条表决.*理由随草案归档/);
  assert.match(debate[5].activity, /上一课的票决记录.*不重新表决/);
  const robot = catalog.get('YY-135');
  assert.match(robot.outline.lessons[1][2], /三卡没有明确否定，不把未展示写成 It can’t/);
  assert.doesNotMatch(JSON.stringify(robot), /四号|Kai cannot heat food/);
  const poems = engine.generate(['DY-024', 'YW-003'].map(id => catalog.get(id)));
  assert.match(JSON.stringify(poems.phases), /不录音录像.*不公开姓名或留影/);
});

test('nature calendar contributors supply dated patrol status and distinguish an unrecorded day', () => {
  const plan = engine.generate(['KX-013', 'ZH-053'].map(id => catalog.get(id)));
  assert.match(JSON.stringify(plan.phases), /已巡、明确未巡或缺巡查记录/);
  assert.match(JSON.stringify(plan.phases), /记录未见才写未见，确认未巡写未查，无凭据写缺记录/);
});

test('campus proposals preserve who can authorize changes and how children can collect evidence', () => {
  const preview = key => JSON.stringify(engine.generate(key.split('/').map(id => catalog.get(id))).phases);
  assert.match(preview('DY-015/DY-040'), /本班模拟代表组.*试行日期等责任方确认/);
  assert.match(preview('DY-016/LD-017'), /不当施工许可/);
  assert.match(preview('DY-017/KX-017'), /在教室摆纸板作转角，不站上桌椅/);
  assert.match(catalog.get('ZH-054').outline.lessons[3][2], /按原来两段各自的星期、时段和长度复数/);
  assert.match(preview('DY-016/ZH-054'), /前后各两段.*不碰现场垃圾/);
});

test('fused games and archive searches preserve their operating limits', () => {
  const phases = key => engine.generate(key.split('/').map(id => catalog.get(id))).phases;
  assert.match(phases('DY-031/DY-036')[3].task, /教师先查场地及人数并确认安全/);
  assert.match(phases('DY-036/TY-022')[1].task, /远离台阶器械.*每次一人，禁止推拉/);
  assert.match(phases('DY-109/YY-035')[3].task, /纸页或离线副本，不点链接或附件/);
  assert.match(phases('JX-121/KX-056')[1].task, /磁体由教师保管，不带到医疗设备旁.*圆头钢条/);
  assert.match(phases('JX-134/ZH-119')[1].task, /举停卡就立即止演，双方同意才从原台词恢复/);
  assert.match(phases('KX-002/YW-026')[1].task, /只读旧档，不另采摘、拉扯或品尝植株/);
  assert.match(phases('KX-004/KX-066')[1].task, /教师批准才让访客逐片加.*不准上手则由教师演示/);
});

test('a drama handoff can use any existing two-role conflict script', () => {
  const plan = engine.generate(['YS-008', 'YS-121'].map(id => catalog.get(id)));
  assert.match(JSON.stringify(plan.phases), /圈|换角句/);
  assert.match(JSON.stringify(plan.phases), /原版照读，改版只在标出的两句交界多停一拍/);
  assert.doesNotMatch(JSON.stringify(plan), /开门前|门内角色/);
});

test('paper bridge exhibitors use the same reference-line stopping rule as the bridge lesson', () => {
  assert.match(catalog.get('KX-004').outline.lessons[1][2], /首次触线即停/);
  const plan = engine.generate(['KX-004', 'KX-066'].map(id => catalog.get(id)));
  assert.match(JSON.stringify(plan.phases), /原试验同样质量的轻载片和同一最大片数.*首次触线即停.*达到原上限未触线/);
  assert.doesNotMatch(JSON.stringify(plan), /塌下/);
});

test('field and market previews distinguish source records from what the audience can infer', () => {
  const plan = key => engine.generate(key.split('/').map(id => catalog.get(id)));
  const exhibit = plan('DY-103/KX-023');
  assert.match(exhibit.phases[1].task, /先发可读原签.*记录在哪一处没找到/);
  assert.match(exhibit.phases[0].task, /左缘的一枚凸点.*右半的三道横纹/);
  assert.match(plan('KX-018/XL-159').phases[0].task, /找不到.*不将旧痕作基线/);
  assert.match(plan('KX-032/LD-025').phases[3].task, /实际看过且无出苗才记0.*没看就记未观察/);
  assert.match(plan('KX-042/LD-126').phases[1].task, /不为凑投料目标越线.*不尝也不带回/);
  assert.match(exhibit.phases[3].task, /仅凭改签.*重新定位原来的两处/);
  const market = plan('LD-022/SX-009');
  assert.match(market.phases[3].task, /售出、余量及成交额.*复算|复算售出、余量及成交额/);
  assert.match(market.timingDetail, /第2课次/);
  const weather = plan('KX-011/XK-038');
  assert.match(weather.phases[1].task, /缺任一日就断开；无相邻有效日时说明不能计算/);
  assert.match(weather.phases[3].task, /无可算日期对.*核表源、单位、缺测日期/);
  assert.match(plan('KX-066/KX-120').phases[0].task, /只用棉球.*围后栏写不适用/);
  assert.match(plan('KX-066/LD-039').phases[2].roles[1].text, /收下.*预测签才揭实物/);
  assert.match(plan('KX-066/XL-159').phases[3].task, /不排名，不公开个人失败/);
  assert.match(plan('KX-011/YY-040').phases[0].task, /先发.*温湿底表和节气资料卡/);
});

test('paper bridge support comparisons start each position with an unloaded bridge', () => {
  const { phases } = engine.generate(['KX-018', 'XL-159'].map(id => catalog.get(id)));
  assert.match(phases[1].task, /每处备两座同批同规格、未受载的新纸桥.*一座按原支点摆放，另一座只移动图上标出的一个支点/);
  assert.match(phases[1].task, /固定加载点、轻片的片重和片数上限.*各桥逐片加载，首次折痕或不稳即停/);
  assert.match(phases[3].task, /用桥号回查.*同一处的两座桥均有折痕才比较位置/);
  assert.match(phases[0].task, /缺图只交问题卡，标待试/);
  assert.match(phases[1].task, /^找不到原支点图就写明缺项，不加载也不复做。有图时/);
  assert.match(phases[2].roles.find(role => role.id === 'KX-018').text, /缺图只交待试问题卡，不按折痕猜支点/);
  assert.match(phases[3].task, /^缺图时只核卡上问题和缺项，不报告比较结果/);
});

test('a chart trial accepts two correctly read charts and preserves the anonymous vote counts', () => {
  const chart = catalog.get('SX-038').outline;
  assert.match(chart.lessons[2][2], /若两题全对，留原图并写本次无误读/);
  assert.match(chart.lessons[2][2], /无论答对或修标，都给两题各写一句选图理由.*读单日数或比相邻变化/);
  const plan = engine.generate(['SX-038', 'YY-037'].map(id => catalog.get(id)));
  assert.match(plan.phases[0].task, /已有虚构菜单汇总/);
  assert.match(plan.phases[3].task, /不要求选唯一正确图/);
});

test('every simulated portion is reweighed before it is sealed', () => {
  const plan = engine.generate(['KX-042', 'LD-057'].map(id => catalog.get(id)));
  assert.match(JSON.stringify(plan.phases), /逐份复称未封口.*不合格的份保留未封口/);
});

test('marine cards keep the diagnostic and blind bags independent as well as training', () => {
  const plan = engine.generate(['XK-051', 'XK-077'].map(id => catalog.get(id)));
  assert.match(plan.phases[0].task, /诊断与盲测；重号移出后再发，盲测图卡仍封存/);
  assert.match(plan.phases[3].task, /任意两袋无相同原图号/);
});

test('background diagnosis keeps the first model for blind testing when no error is found', () => {
  const course = catalog.get('XK-099').outline;
  assert.match(course.lessons[2][2], /误判时.*重训.*没发现就保留首版/);
  assert.match(course.lessons[3][2], /未重训用首版，重训用改版.*才开袋/);
  const plan = engine.generate(['XK-005', 'XK-099'].map(id => catalog.get(id)));
  const packaging = plan.phases.find(phase => phase.title === '制作').roles.find(role => role.id === 'XK-005');
  assert.match(packaging.text, /没发现背景错例就用首版盲测；发现才.*重训.*再开盲测袋/);
});

test('sorting assessment checks the actuator that students actually used', () => {
  const { lessons, materials, assessment } = catalog.get('XK-005').outline;
  assert.match(lessons[2][2], /首轮分别记识别和料格或灯号/);
  assert.match(lessons[2][2], /低龄只旁观.*不接线.*教师先断电.*教师核线再通电.*用首版试投.*仅用补采照片改模型/);
  assert.match(materials.join(''), /舵机或指示灯/);
  assert.match(assessment[1], /用舵机时.*实际位置；用指示灯时.*约定灯号/);
});

test('the menu fusion separates multi-select survey counts from replacement draws', () => {
  const plan = engine.generate(['SX-042', 'YY-037'].map(id => catalog.get(id)));
  const phases = JSON.stringify(plan.phases);
  assert.match(phases, /有效票总数减该道票数.*得到未选人数/);
  assert.match(phases, /哪张图的分母是有效问卷数、哪张是模拟轮数/);
  assert.match(plan.phases[3].task, /两类之和应等于各图分母.*复算百分数/);
});

test('third packet rewrites tie the assessment to data collected in class', () => {
  const survey = catalog.get('XK-129').outline;
  assert.match(survey.safety.join(''), /不问姓名、照片或联系方式/);
  assert.match(survey.assessment.join(''), /分别处理重复登记及错单位/);
  const plan = engine.generate(['KX-012', 'YY-040'].map(id => catalog.get(id)));
  assert.match(plan.phases[1].task, /同一仪器先读阴点，再在五分钟内读阳点/);
  assert.match(plan.phases[1].task, /另一天在同一时段复测/);
  assert.match(plan.phases[1].task, /逐点记实际时刻/);
  assert.match(plan.phases[3].task, /日期、单位和测点核对两日原记/);
  assert.match(plan.phases[1].task, /当场核间隔；超时就把整对标为无效.*不用于节气卡或午间点位建议/);
  assert.match(plan.phases[2].roles[0].text, /只交有效配对.*没有有效复测.*保留原建议/);
  assert.match(plan.phases[2].roles[1].text, /只把有效配对.*没有有效配对.*暂不能核对/);
  assert.match(plan.phases[3].task, /无效对只留在原表.*没有有效配对.*不据此改建议/);
});

test('fourth packet previews use the records made in the cited lessons', () => {
  const listening = catalog.get('YY-144').outline;
  assert.match(listening.lessons[0][2], /教师独自演.*抢答/);
  assert.match(listening.lessons[2][2], /全对，记无偏离/);
  const weather = engine.generate(['KX-011', 'SX-042'].map(id => catalog.get(id)));
  assert.match(weather.phases[1].task, /无有效日就写不能计算/);
  assert.match(weather.timingDetail, /第3课次（20分钟）/);
  const handoff = engine.generate(['JX-134', 'YY-144'].map(id => catalog.get(id)));
  assert.match(handoff.phases[1].task, /每次答复记进对应栏；制作时再交英语听者/);
  assert.match(handoff.phases[3].task, /两栏各记未明/);
});

test('an existing print station uses a second visitor to check the revised card', () => {
  const plan = engine.generate(['KX-023', 'ZH-068'].map(id => catalog.get(id)));
  assert.match(JSON.stringify(plan), /已有安全常设试印台/);
  assert.match(JSON.stringify(plan.phases), /照原卡.*未试过的另一位访客按新卡/);
});

test('revised courses distinguish shared cube faces, reachable buses, and paper-only cooking work', () => {
  const math = catalog.get('SX-006');
  assert.match(math.outline.lessons[0][2], /细线在透明棱框复摆/);
  assert.match(math.outline.lessons[1][2], /对角线.*两条完整竖棱/);
  assert.match(math.outline.lessons[2][2], /两端点不在正方体同一个表面/);
  assert.doesNotMatch(JSON.stringify(math), /不共面/);
  assert.match(catalog.get('JX-150').outline.lessons[1][2], /六分钟.*21点10分.*21点06分.*临停/);
  assert.match(catalog.get('LD-025').outline.assessment.join(''), /只登记纸面成果.*未实操不登记技能或成品/);
});

test('outline checks reproduce the earliest documented change and accept an unchanged move count', () => {
  assert.match(catalog.get('KX-019').outline.lessons[5][2], /起点至标记日.*最早可辨变化.*先后未定/);
  const photoPreview = key => engine.generate(key.split('/').map(id => catalog.get(id))).phases[3].task;
  assert.match(photoPreview('KX-019/XK-001'), /回查起点及到标记日间的照片，缺拍不能定先后/);
  assert.match(photoPreview('KX-019/YW-025'), /共同起点顺查.*不补写首变日/);
  const puzzles = catalog.get('SX-015').outline;
  assert.match(puzzles.lessons[3][2], /24点数试过的算式/);
  assert.match(puzzles.assessment[0], /没有减少也照记/);
  assert.match(puzzles.lessons[5][2], /数学周进阶组按卡示范，普及组试做同类题并留复盘页/);
});

test('media and computing outlines verify their actual evidence and support paper-only work', () => {
  assert.match(catalog.get('XK-008').outline.assessment[0], /同一区域的并排图/);
  assert.match(catalog.get('XK-118').outline.lessons[2][2], /64位.*跨界前中后.*到期时刻重比/);
  assert.match(catalog.get('XK-131').outline.lessons[2][2], /停手动作、核查结果和要找的成人/);
  assert.match(catalog.get('XK-133').outline.lessons[2][2], /不看卡面，先记摸读所得/);
  assert.match(catalog.get('XK-142').outline.assessment[0], /纸表或离线程序.*终点卡/);
});

test('observations preserve the measured event, comparison limit, and date', () => {
  const running = catalog.get('TY-008').outline;
  assert.match(running.lessons[0][2], /取卡线.*停下脚步去整理卡袋才计一次/);
  assert.match(running.lessons[3][2], /未见反例/);
  assert.match(catalog.get('TY-094').outline.lessons[1][2], /三米外的空圈/);
  const habitat = catalog.get('LD-052').outline;
  assert.equal(habitat.lessons[3][0], '画微生境');
  assert.match(habitat.lessons[4][2], /原剖面.*不能证明地下通气/);
});

test('明确纸立方轻载上限及到限停手', () => {
  assert.match(catalog.get('KX-033').outline.lessons[1][2], /单片质量和各试件共用的安全片数上限.*到上限也不再加片/);
});

test('区分海洋图卡的训练袋与诊断袋', () => {
  assert.match(catalog.get('XK-077').outline.lessons[1][2], /首版规则判第二袋（诊断袋）的海星、水母和垃圾/);
});

test('统一口述课的完整音节示例和选词标准', () => {
  assert.match(catalog.get('YW-049').intro, /完整音节「cā」/);
});

test('补齐分类标识现场复测及预试课次', () => {
  assert.match(engine.generate(['ZH-054','ZH-055'].map(id => catalog.get(id))).timingDetail, /垃圾分类方案设计》第1课次.*垃圾分类方案设计》第3课次.*垃圾分类方案设计》第4课次/);
});

test('将一年级辣椒接班限定为株号日期和叶形', () => {
  assert.doesNotMatch(JSON.stringify(engine.generate(['KX-002','LD-016'].map(id => catalog.get(id))).phases), /株高|果数/);
});

test('把健球安全检查放在试接发前并复核比分', () => {
  assert.match(JSON.stringify(engine.generate(['TY-038','TY-129'].map(id => catalog.get(id))).phases), /场边无尖锐物.*防滑运动鞋.*才进入低速试接发.*另两队是否各加一分/);
});

test('reviewed fusion previews deliver concrete source handoffs without stale instructions', () => {
  const preview = key => {
    const plan = engine.generate(key.split('/').map(id => catalog.get(id)));
    assert.ok(plan.phases, key);
    return JSON.stringify(plan.phases);
  };
  assert.match(preview('TY-073/TY-091'), /同一方框.*不能移动接球框/);
  assert.match(preview('SX-015/SX-070'), /复摆成功才做四盘.*两次复用分别重标三垫/);
  assert.match(preview('DY-008/SX-013'), /带编号史料及开放、交通和票价卡.*超支或来不及/);
  assert.match(preview('LD-142/SX-009'), /留一张不成交.*佣金单及结算单/);
  assert.match(preview('SX-008/SX-009'), /在表上标清两列和计算顺序.*同一笔期初余额/);
  assert.doesNotMatch(preview('TY-073/TY-091'), /从中间移到右侧/);
  assert.match(preview('XL-159/ZH-068'), /同墨量同压力.*两张带印次.*不纳入两次比较/);
  assert.match(preview('XL-177/XL-181'), /立即暂停.*危险票只填发生事实/);
  assert.doesNotMatch(preview('XL-177/XL-181'), /持续动手/);
  assert.match(preview('YY-035/YY-110'), /独立史料卡.*第三页.*核验回单/);
  assert.match(preview('KX-018/KX-051'), /第一处.*交给复做组.*第二处/);
  assert.match(preview('KX-018/KX-051'), /各划一平方米.*不放动物，不用农药、直晒或加热灯/);
  assert.match(preview('KX-014/SX-004'), /结伴观察，不进施工区或水边，由组长清点人数/);
  assert.match(preview('KX-019/YW-025'), /不带样品进教室.*拍摄间隔、取景和光照/);
  assert.match(preview('KX-023/ZH-068'), /儿童水性墨和预制字模.*不刻字或加热/);
  assert.match(preview('KX-018/LD-039'), /两盘同样换水.*剥蒜后洗手、不揉眼/);
  assert.match(preview('KX-032/LD-025'), /教师看护，只用未包药剂的种子.*不入口鼻/);
  assert.match(preview('KX-033/YS-106'), /每档等三秒.*首褶记位置和片数.*到限无首褶/);
  assert.match(preview('KX-034/LD-017'), /各倒三十毫升清水，六十秒后.*软管由教师协助剪/);
  assert.match(preview('KX-054/LD-002'), /不修剪、施肥或品尝.*缺观察卡就留缺记/);
  assert.match(preview('KX-056/SX-034'), /磁体不得靠近医疗设备，由教师收走后才读数/);
  assert.match(preview('KX-123/XK-034'), /人数、时限和字段数相同.*教师建的班级空间/);
  assert.match(preview('KX-123/XK-034'), /字段数相同的不同站卡.*按原卡核撤光当时及二十秒后/);
  assert.match(preview('JX-017/XK-035'), /重算一个同星期同类别的分钟差.*只保留必要联络/);
  assert.match(preview('XK-045/YS-003'), /学生只唱主旋律，另一声部由程序放/);
  assert.match(preview('XK-045/YS-013'), /试播前先把耳机调低.*重放这两拍/);
  assert.match(preview('XK-052/YS-030'), /磨平或包好透明片边缘.*不上传学生资料.*移走一层/);
  assert.match(preview('LD-022/YY-123'), /一根胡萝卜半枚、一只苹果两枚、一盒牛奶两枚.*五枚代币/);
  assert.match(preview('LD-051/ZH-014'), /虚构地址和纸样.*不跟车，不用真收件资料或钱款/);
  assert.match(preview('LD-080/ZH-046'), /加重顺序和上限.*新松线或提手歪斜就卸载/);
  assert.match(preview('LD-083/XK-109'), /教师预切验过毛刺.*不用机床、刀具或热熔胶/);
  assert.match(preview('LD-083/XK-109'), /在原框试摆另一半.*左右是否对应.*换组复摆/);
  const record = pairs.items.get('LD-083/XK-109');
  assert.equal(record.roles[1].lesson, 3);
  assert.match(record.roles[1].quote, /核起始提交、两改动和结论各有来处/);
  assert.match(preview('LD-085/XK-109'), /绳不套人体，剪线用圆头剪刀/);
  assert.match(preview('LD-085/XK-089'), /绳不套身，剪线用圆头剪/);
  assert.match(preview('LD-087/XK-117'), /教师验过的圆角预孔条.*不操作钻床、锉刀或切割机/);
  assert.match(preview('SX-004/SX-119'), /教师扶住才转踏板，手指远离链条和齿盘/);
  assert.match(preview('SX-039/XK-130'), /三种等可能手势各以三分之一为参照.*远离脸/);
  assert.match(preview('LD-093/XK-093'), /用颜色和形状区分工序/);
  assert.match(preview('LD-103/XK-115'), /不碰真实食品、破损容器或捐赠人资料/);
  assert.match(preview('SX-047/ZH-062'), /学生只用安全剪刀并归还/);
  assert.match(preview('SX-058/XK-046'), /棒尖不朝人/);
  assert.match(preview('SX-091/XK-142'), /全表8\/50作练习表参照/);
  assert.match(preview('SX-120/XK-130'), /两颗骰掷二十次.*模拟器独立取数二十次.*和值5至9教师赢/);
  assert.match(preview('TY-004/TY-046'), /双人同行.*两组都用同一纸图/);
  assert.match(preview('TY-004/TY-046'), /两组没走过的同伴分别拿原图和新版试走.*两组错转次数/);
  assert.match(preview('TY-010/TY-045'), /两轮各记同距用时.*少等且未增加错位|少等且未增加错位.*两轮各记同距用时/);
  assert.match(preview('TY-006/XL-139'), /虚构当班教师.*交制图组/);
  assert.match(preview('TY-008/TY-045'), /不使用针|不用针、硬扣或悬吊物/);
  assert.match(preview('TY-020/TY-038'), /裁判避开球路.*争议暂停交教师/);
  assert.match(preview('TY-043/XK-038'), /破球先停并收清碎片/);
  assert.match(preview('TY-047/TY-091'), /网柱加垫.*不跳发、不争网.*落后三分/);
  assert.match(preview('TY-073/TY-091'), /同队同起步、同下手喂球和框线.*不跳发、扣拦或鱼跃/);
  assert.match(preview('TY-073/TY-091'), /另列二传跨框记录/);
  assert.match(preview('TY-090/XL-170'), /先留睡眠、交通和恢复.*不收真实成绩、健康或受压情况/);
  assert.match(preview('TY-118/TY-121'), /短局轮换休息.*不触身、推挤、抱摔/);
  assert.match(preview('XK-005/XK-099'), /教师接妥并固定的舵机.*动作范围不伸手/);
  assert.match(preview('XK-007/XL-034'), /可旁听或退出/);
  assert.match(preview('XK-017/ZH-008'), /教师在安全平地固定设备.*雷雨就用已录数据/);
  assert.match(preview('XK-017/ZH-008'), /校园读数圈时刻.*同一时刻两支校园仪器/);
  assert.deepEqual(pairs.items.get('XK-007/YY-133').roles[0].additionalLessons, [1, 2]);
  assert.match(preview('XK-007/YY-133'), /想练舞的目标与不可用的应用.*划去账号、住址和联系方式/);
  assert.match(preview('XK-033/YW-021'), /睁眼定点观察，不蒙眼移动.*两桌用相同空白底图/);
  assert.match(preview('XK-045/XL-039'), /选前三小节之一只改拍速.*耳机音量调低且每次不超过二十分钟/);
  assert.match(preview('XK-046/ZH-062'), /圆头剪刀，刀尖朝下，不用美工刀/);
  assert.match(preview('XK-083/XK-091'), /听觉敏感者可只看格谱.*获准音色/);
  assert.match(preview('XL-008/XL-027'), /不讲真实冲突，可旁听或退出/);
  assert.match(preview('XL-017/XL-026'), /不问本人经历，可旁听或退出/);
  assert.match(preview('XL-021/XL-169'), /先请学生匿名估计.*再发教师预备的抽象掉书图卡/);
  assert.match(preview('XL-024/XL-029'), /标可信成人求助入口/);
  assert.match(preview('XL-026/YW-057'), /可跳过或只写.*请可信教师接手/);
  assert.match(preview('XL-027/YW-057'), /不问个人遭遇，可只写或旁听/);
  assert.match(preview('XL-033/XL-158'), /不必解释，直接离开找成人/);
  assert.match(preview('XL-036/YW-057'), /不问真实烦恼，试读可改为书面或旁听/);
  assert.match(preview('XL-129/XL-161'), /不用绳捆手，不扮演攻击/);
  assert.match(preview('XL-147/YY-001'), /不安排独自外出；意见只属于纸面角色/);
  assert.match(preview('XL-159/ZH-068'), /预制木或合规塑料字模和儿童水性墨.*不刻字或加热/);
  assert.match(preview('YS-008/YS-121'), /不遮眼、不录音.*不标答案的节奏条/);
  assert.match(preview('YS-008/ZH-047'), /选定一句后两版保持原句/);
  assert.match(preview('YS-009/YS-110'), /首次合排后收三栏听写.*不改变伴奏和齐答/);
  assert.match(preview('YS-010/ZH-034'), /成人陪同才外出.*同地点各记二十分钟/);
  assert.match(preview('YS-011/ZH-004'), /不冲茶、不用开水/);
  assert.match(preview('YS-011/ZH-035'), /不单独入户.*未获许可改做纸面委托/);
  assert.match(preview('YS-011/ZH-044'), /有撤回就停用对应素材/);
  assert.match(preview('YS-018/YW-026'), /不扯叶绑茎.*花粉过敏可改读已有记录/);
  assert.match(preview('YS-018/ZH-053'), /不独自去水边，不摘取或捕捉/);
  assert.match(preview('YS-032/ZH-065'), /不放药材香料或可入口填料，成品标仅供展示/);
  assert.match(preview('YS-042/ZH-062'), /不用美工刀.*交放凉的同版样件/);
  assert.match(preview('YS-043/ZH-062'), /由教师带队，避开车流.*洁净卡纸和剪刀/);
  assert.match(preview('YS-045/ZH-004'), /署出处的图片或空茶具，不冲泡、不碰开水/);
  assert.match(preview('YS-110/YS-136'), /齐答出现三次.*两段插入不同消息/);
  assert.match(preview('YW-003/YW-102'), /公开展出须先获学生及家长同意/);
  assert.match(preview('YW-014/ZH-033'), /低亮度灯.*不用阳光或透镜聚光/);
  assert.match(preview('YW-026/YY-016'), /不尝、不碰陌生植物，带刺的远看/);
  assert.match(preview('YY-001/ZH-034'), /成人陪同才联系和外出.*前后各二十分钟/);
  assert.match(preview('YY-014/YY-030'), /仅供课堂试听，不接校园广播/);
  assert.match(preview('YY-015/YY-023'), /不愿表演可做文字记录.*不发社交平台/);
  assert.match(preview('YY-035/YY-110'), /不打开链接或附件/);
  assert.match(preview('ZH-012/ZH-108'), /不接电、不装水的空纸壶.*未达标不交试用/);
  assert.match(preview('ZH-054/ZH-055'), /同一星期、时段、长度、站位和设施复数/);
  assert.match(preview('ZH-116/ZH-122'), /同高、同口径、同滤布，只换干介质/);
  assert.match(preview('YW-003/YW-027'), /仅在作者同意时在班内读指定句/);
  assert.match(preview('KX-011/XK-033'), /非玻璃温度计.*恶劣天气只读既有记录/);
  assert.match(preview('KX-011/XK-038'), /同点、同高度及同一时刻的一周校园原表/);
  assert.match(preview('KX-011/KX-038'), /恶劣天气只读教师留下的原表/);
  assert.match(preview('KX-056/LD-017'), /避开医疗设备.*各倒30毫升.*60秒画湿区/);
  assert.match(preview('SX-019/SX-033'), /只称同一轻积木盒，不搬重物或用水桶/);
  assert.match(preview('YS-003/YW-012'), /低段用无琴手势/);
  assert.match(preview('YS-026/YW-012'), /低段只用教师预封的同材短盒，不拆盒、不碰散豆/);
  assert.match(preview('YS-101/YW-012'), /封牢的同形塑料瓶.*不拆瓶、不近耳/);
  assert.match(preview('KX-009/XK-034'), /不接触蚕或改饲养条件/);
  assert.match(preview('KX-018/XK-034'), /不改条件的基线/);
  assert.match(preview('KX-018/XK-034'), /每轮都从同一空白模板起稿，不接续上一轮成品/);
  assert.match(preview('KX-018/LD-039'), /同一培养日的叶高和颜色/);
  assert.match(preview('KX-018/KX-051'), /先发首处两瓶.*给第二处两瓶复做并标瓶号/);
  assert.match(preview('KX-018/KX-044'), /遮光与散射光/);
  assert.match(preview('JX-115/KX-012'), /同一张三城图和通用图例/);
  assert.match(preview('KX-018/XK-034'), /线上仅用教师建立的班级空间，不加陌生人/);
  assert.match(preview('KX-054/YS-018'), /只读记录或照片，不靠近真花/);
  const buttonSample = preview('LD-041/YS-025');
  assert.match(buttonSample, /针(?:插回|入)针插/);
  assert.match(buttonSample, /课后(?:清点|教师点针)/);
  assert.match(buttonSample, /剪尖(?:向|朝)下/);
  assert.match(preview('XL-039/YS-026'), /教师验过封口.*耳敏感或不愿听可看谱/);
  assert.match(preview('YS-026/YS-035'), /先均匀轻奏，再只改密处的一格力度/);
  assert.match(preview('JX-110/YS-026'), /教师预封的同材非玻璃短盒，不拆、不碰散豆/);
  assert.match(preview('TY-025/YW-119'), /第六至八分钟.*最后两分钟揭图/);
  assert.match(preview('LD-044/ZH-059'), /不接市电、不碰接头.*由教师断电检修/);
  assert.match(preview('LD-053/ZH-054'), /同一瓶身比配套粗孔盖和细孔盖/);
  assert.match(preview('LD-053/ZH-054'), /只比较了这两只配套盖的孔径，不判断是否必须用原盖/);
  assert.match(preview('LD-053/ZH-054'), /根据两次试浇记录核对哪种孔径出水更均匀/);
  assert.match(preview('LD-053/ZH-054'), /每盖从倾瓶起接十秒.*逐杯记毫升数.*没出水的孔记零.*总毫升数除以出水孔数得到各孔平均值/);
  assert.match(preview('LD-053/ZH-054'), /复算（最大值减最小值）÷各孔平均值，两个相对差相同就记并列/);
  assert.match(preview('LD-053/ZH-054'), /相对差越小越均匀；任一盖平均值为零就记未出水，本次不比较/);
  assert.equal(pairs.items.get('LD-053/ZH-054').roles.find(role => role.id === 'ZH-054').lesson, 3);
  assert.doesNotMatch(preview('LD-053/ZH-054'), /保留原瓶盖|是否需要保留配套盖/);
  assert.match(preview('LD-023/LD-054'), /不把(?:道具|示例)克数当(?:成真实)?食谱/);
  assert.match(preview('JX-018/XL-003'), /请可信成人联系救援/);
  assert.match(preview('DY-014/LD-046'), /(?:仅|只)换色条(?:和|与)分类字.*不攀爬.*(?:不公布个人选票|只公开票数)/);
  assert.match(preview('YW-010/ZH-035'), /实际录音与匿名文字公开须分别获准/);
  assert.match(preview('XL-039/YW-057'), /第一版不加停顿，第二版只加一处停顿/);
  assert.match(preview('KX-018/KX-044'), /不用直晒、干土或积水，不徒手传递/);
  assert.match(preview('KX-060/KX-066'), /相同角度、幅度及次数/);
  assert.match(preview('KX-019/XK-001'), /不用真水果.*仅存放栏不同/);
  assert.match(preview('KX-017/XK-001'), /与原问同号的纸面初答/);
  assert.match(preview('KX-019/XK-001'), /覆盖半格及以上才计一格，两人独立复点/);
  assert.match(preview('LD-002/XK-001'), /不当物种鉴定.*单次有无积水不能推出长期适宜/);
  assert.match(preview('LD-057/XK-001'), /先附教师备好的纸面初答.*与两份|先附教师备好的纸面初答.*把待查用途同两份/);
  assert.match(preview('KX-066/LD-039'), /不用访客处理蒜瓣或换水/);
  assert.match(preview('SX-019/SX-030'), /只用大纸片，不用可吞的小件/);
  assert.match(preview('SX-019/SX-030'), /怎样获胜.*两场分别留到游戏课/);
  assert.match(preview('SX-019/SX-125'), /每次退回把拿走的两卡放回.*合法分支未查/);
  assert.match(preview('SX-006/SX-047'), /预剪拼图.*6厘米竖棱和6√2厘米/);
  assert.match(preview('SX-048/SX-052'), /余数只取0、1、2.*等额收付和不等额的三倍数收付分开试/);
  assert.match(preview('SX-045/SX-050'), /同一题图发两份.*另一份先作弧再连线/);
  assert.match(preview('SX-050/SX-055'), /先照题卡取等弧复制角.*3介于2与4之间/);
  assert.match(preview('SX-044/SX-055'), /不从本组量得的答案倒填题设.*不凭尺上近似读数判等腰/);
  assert.match(preview('SX-091/XK-142'), /把全套抽签还原交下一组/);
  assert.match(preview('DY-017/XK-001'), /找不到第二份就标待核.*条文不适用也保留/);
  assert.match(preview('DY-060/XK-001'), /分写事实、依据、地理条件和未确定项.*冲突未解不选日期/);
  assert.match(preview('XK-001/YW-025'), /教材页及独立科普卡.*两条不齐就留下待核理由/);
  assert.match(preview('XK-001/YW-066'), /图像年代不当损毁日期.*并存初答、出处和可支持的改句/);
  assert.match(preview('DY-107/XK-007'), /另抄展示副本和许可条；不剪原信.*不翻原信/);
  assert.match(preview('XK-007/XK-008'), /至少两类其他活动，先标社区格再交安全组/);
  assert.match(preview('XK-007/XK-032'), /125｜8、126｜8与215｜8.*不能反推原字段/);
  assert.match(preview('XK-007/XK-131'), /内容查不到，填暂不能核实，不标为假/);
  assert.match(preview('XK-007/XL-025'), /可旁听或退出.*各句逐项对回核对单/);
  assert.equal(pairs.items.get('XK-007/XL-033').roles[0].quote, '用纸面假设账号判断哪些信息不分享');
  assert.match(preview('XK-007/XL-033'), /理由可不说/);
  assert.match(preview('XK-007/XL-034'), /辨有无威胁.*反馈组从剩下的句子.*无可用意见则说明为何没改/);
  assert.match(preview('SX-015/YW-119'), /首摆全对就留原说明.*重摆受影响的后续片/);
  assert.match(preview('SX-021/YW-103'), /原文的两支方向箭头.*不近水域或采小动物.*不当作原文记载的距离/);
  assert.match(preview('SX-004/SX-035'), /在教室桌边操作，不用绳子，也不占过道/);
  assert.match(preview('SX-038/TY-008'), /先热身再低速折返.*分组倒序且不排名/);
  assert.match(preview('SX-038/TY-008'), /不适即停.*秒数和停顿次数分栏，统计完整配对数/);
  assert.match(preview('SX-038/XK-098'), /每人每轮只看一张.*零轮留不适用/);
  assert.match(preview('JX-111/SX-043'), /两轮都数六只.*不看完成图.*无分歧就留原标签/);
  assert.match(preview('KX-014/SX-038'), /画成柱图与折线图，缺测不连/);
  assert.match(preview('KX-014/SX-038'), /实走未见记零，漏走写缺.*天气和季节也可能影响观察/);
  assert.match(preview('KX-028/SX-038'), /凑不齐两格交不可比理由.*未识别但已见仍计入分母/);
  assert.match(preview('LD-020/SX-028'), /折成每人份再比较.*无同份可购食材就记未找到/);
  assert.match(preview('LD-023/SX-028'), /其余克数不动，等克替换一项.*过敏资料就留待查/);
  assert.match(preview('SX-013/SX-028'), /从原行程到达时刻加各自模拟用餐时长算离开时刻/);
  assert.match(preview('KX-032/ZH-053'), /同光温、种数和给水时刻，只改给水量，按胚根露出计数/);
  assert.match(preview('KX-089/LD-136'), /分别装入原盒与减量盒；同一人从教师标的同一低位/);
  assert.match(preview('YY-005/YY-117'), /不捕捉或触碰昆虫/);
  assert.match(preview('YY-037/YY-119'), /不把五柱之和当人数/);
  assert.match(preview('KX-059/YW-005'), /轮流说，只评观点/);
  assert.match(preview('SX-038/YY-037'), /允许多选，不试吃/);
  assert.match(preview('SX-038/YY-037'), /两图都支持播报，不要求选唯一正确图.*两张样本图.*只有实际读错才改图注/);
  assert.match(preview('SX-065/YY-026'), /钝边纸拼片.*结束清点/);
  assert.match(preview('XL-126/YY-001'), /第5课已有票决.*不另投票/);
  assert.match(preview('XL-131/YY-001'), /不重投，不让学生查个案/);
  assert.match(preview('YS-009/YY-015'), /固定轻声伴奏和听距，只换关键词前后的入口/);
  assert.match(preview('YS-086/YY-087'), /不用他人照片、可识别住址/);
  assert.match(preview('YY-031/YY-034'), /同一铅笔与释放线，两版各放三次/);
  assert.match(preview('YS-010/YY-011'), /段号、起止时码和上下句核入片引语/);
  assert.match(preview('YW-056/YW-067'), /不投石入水、不演溺水/);
  assert.match(preview('YW-051/YW-066'), /复原示意不是现场照/);
  assert.match(preview('YY-001/ZH-041'), /新表只改虚构月预算，距离和所需照护时段不动/);
  assert.match(preview('YY-001/ZH-090'), /同一模型、同任务卡、同起点，只改一项/);
  assert.match(preview('YY-018/ZH-059'), /教师断电、接线和检修，学生不碰接头/);
  assert.match(preview('JX-134/YY-144'), /双方明确愿意才续/);
  assert.match(preview('YW-097/YW-140'), /保留词语、动作和两线索，只换断句分句/);
  assert.match(preview('YW-140/YY-161'), /在各语言内以短句版为基准/);
  assert.match(preview('YW-140/YY-154'), /不把语言差异当视角效果/);
  assert.match(preview('YY-035/YY-141'), /第三份离线样本和独立出处卡/);
  assert.match(preview('YY-026/YY-130'), /钝边大纸片.*不用玻璃或真种子/);
  assert.match(preview('YS-103/YW-012'), /同一句同拍轻说、轻唱，不牵手不系绳/);
  assert.match(preview('YS-133/YY-103'), /只把重音移到一个相关词，停连和拍速不变/);
  assert.match(preview('KX-063/XK-018'), /同观测时窗、同统计口径.*否则分表/);
  assert.match(preview('KX-063/XK-018'), /先在校园图圈候选座位.*不从站表填座位短时空格/);
  assert.match(preview('SX-114/XK-087'), /不高于任意可行删边树，结果也可能相同/);
  assert.match(preview('DY-060/XK-001'), /教师预备的纸面初答.*互不转引/);
  assert.match(preview('XK-018/YY-040'), /日界、单位和气温统计口径相同/);
  assert.match(preview('XK-018/ZH-008'), /须教师带队，不去水边陡坡/);
  assert.match(preview('LD-105/XK-022'), /复装前后各空跑一次.*插拔先断电/);
  assert.match(preview('XK-024/XK-029'), /第2、3、4分钟.*只改第3分钟/);
  assert.match(preview('XK-051/XK-099'), /固定同一离线模型、图案、光线与拍摄角度/);
  assert.match(preview('XK-078/XK-091'), /逐格核双方结果和原图/);
  assert.match(preview('XK-090/XK-123'), /替换正文、指针和字典的实际开销/);
  assert.match(preview('XK-050/XK-099'), /同一教师管理的本地模型，以原背景作基准/);
  assert.match(preview('XK-109/XK-115'), /祖先原行与两支文本建三栏/);
  assert.match(preview('LD-083/XK-115'), /非作者用原框叠两片.*核改后版号.*没齐的只报未验完/);
  assert.match(preview('XK-114/ZH-087'), /移出和接收划抵.*有重复才报袋号，无差则注明/);
  assert.match(preview('XK-084/XK-134'), /每处从未挡版开始，同设备同光线/);
  assert.match(preview('XK-084/XK-134'), /只在未读出时标失败位置；全成功则记本档未见失败/);
  assert.match(preview('DY-126/XK-113'), /固定两户下班时刻和各段用时，分开试/);
  assert.match(preview('DY-126/XK-113'), /未到就指原因卡，已到但不更早就指出相同到时/);
  assert.match(preview('XK-113/ZH-134'), /若见直线较近却须绕行就标折点和段长，否则记未见/);
  assert.match(preview('SX-019/XK-133'), /一个方格的六点位共64种图样含全平图/);
  assert.match(preview('DY-060/YS-020'), /不登高、不操作扶梯/);
  assert.match(preview('LD-044/YS-074'), /不入口鼻耳，避开过敏种子/);
  assert.match(preview('LD-056/YS-042'), /同一人同一纸片和取出要求，只换翻盖位置/);
  assert.match(preview('LD-083/YS-083'), /同高纸框隔三步盲辨形/);
  assert.match(preview('SX-029/TY-046'), /全组改用原纸图和棋子/);
  assert.match(preview('SX-070/TY-025'), /三分钟由另一位新玩家复试/);
  assert.match(preview('TY-004/TY-006'), /每站后回中心/);
  assert.match(preview('TY-010/TY-045'), /固定队伍、五区、每站和换站时间/);
  assert.match(preview('TY-044/TY-047'), /首轮向左、复轮向右，只改二传方向/);
  assert.match(preview('XK-022/YS-042'), /以连通时为基准，两版各传同一数值和单位/);
  assert.match(preview('XL-039/YS-013'), /不据节奏评价、记录或诊断情绪/);
  assert.match(preview('YS-008/YS-009'), /复版只移一处，台词语速、手势与原情节不改/);
  assert.match(preview('YS-010/ZH-044'), /记素材段号、起止时码、前后句和粗剪位置/);
  assert.match(preview('KX-066/YS-020'), /无同条件记录只验导览/);
  assert.match(preview('YS-020/ZH-005'), /只改一处箭头或标记/);
  assert.match(preview('YS-020/ZH-068'), /保持墨量与压力，只改定位/);
  assert.match(preview('YS-031/ZH-055'), /固定三支笔、平桌、底板规格和放笔位置/);
  assert.match(preview('YS-003/YS-035'), /用起中尾图卡记齐入与轻声收尾/);
  assert.match(preview('YS-009/YS-040'), /只把首拍移近群唱一拍/);
  assert.match(preview('LD-105/YS-042'), /各拿一版图；原图为基准/);
  assert.match(preview('LD-084/YS-083'), /分别圈断口，并在同高纸框隔三步/);
  assert.match(preview('YS-081/YS-083'), /不把纸孔当作染色对照/);
  assert.match(preview('YS-011/YS-088'), /同一批帧、相同播放速度及图注/);
  assert.match(preview('YS-024/ZH-058'), /以中间灯距为基准/);
  assert.match(preview('YS-024/YW-062'), /复演只移同一纸偶的一个关节/);
  assert.match(preview('JX-117/YS-020'), /再由新访客复走同样的两入口/);
  assert.match(preview('JX-117/YS-020'), /第2课两入口试走的模块遮挡记录和第3课展签/);
  assert.match(preview('XK-034/ZH-011'), /同一底稿、相同人数和时限/);
  assert.match(preview('XK-034/ZH-011'), /在线组只在教师建的班级空间/);
  assert.match(preview('YS-042/ZH-115'), /纸面只记停点、不记板移/);
  assert.match(preview('DY-036/TY-095'), /先能慢推十米并听令停稳/);
  assert.match(preview('TY-131/YS-009'), /保持四步、口令和鼓点/);
  assert.match(preview('TY-131/YS-095'), /双方站稳后才试致意/);
  assert.match(preview('TY-120/YS-137'), /注明模式且两版一致/);
  assert.match(preview('TY-022/TY-101'), /两个器材结果分栏/);
  assert.match(preview('TY-038/TY-129'), /另两队各记一分/);
  assert.match(preview('YS-023/YS-100'), /二十分钟不能通孔则换薄软材/);
  assert.match(preview('YS-042/YS-119'), /同一持法和竖持时长/);
  assert.match(preview('XL-151/ZH-102'), /据误读只改一处词或层级/);
  assert.match(preview('DY-037/ZH-067'), /只有资料标出转折才结合地形说明绕行/);
  assert.match(preview('KX-066/LD-003'), /以常规水量箱为基准/);
  assert.match(preview('LD-016/ZH-002'), /缺凭条就标采收缺记录/);
  assert.match(preview('LD-088/ZH-046'), /同样片同视角只换有无托具/);
  assert.match(preview('SX-092/ZH-062'), /不开打印机或用刀具/);
  assert.match(preview('SX-058/ZH-062'), /只折纸不打印实体|只做纸模/);
  assert.match(preview('XK-017/ZH-046'), /雷雨不外测/);
  assert.match(preview('DY-017/ZH-054'), /两段各按原星期、时段和长度复数/);
  assert.match(preview('ZH-058/ZH-064'), /教师转动圆角安全镜座/);
  assert.match(preview('SX-133/ZH-014'), /压线算输、出界重投/);
  assert.match(preview('LD-024/YY-123'), /固定纸货、两柜库存、价格和五枚代币/);
  assert.match(preview('YS-114/ZH-062'), /A点为参照，只换到B点/);
  assert.match(preview('ZH-046/ZH-121'), /逐杯记漏、重和恰一粒/);
  assert.match(preview('DY-015/LD-103'), /各读一版，使用相同的虚构来件卡/);
  assert.match(preview('XL-008/XL-016'), /同件数、同摆放台，只改双方确认的一处接点/);
  assert.match(preview('KX-018/XL-159'), /另一组在第二处同样一平方米的桌面照单复做/);
  assert.match(preview('JX-107/XL-174'), /材料始终是同两张图，只改一处/);
  assert.match(preview('JX-128/XL-208'), /先分栏记发生事实，再分别估/);
  assert.match(preview('XL-181/XL-240'), /授权不明不寄/);
  assert.match(preview('DY-114/JX-138'), /取消记10点.*误扣记5点/);
  assert.match(preview('JX-141/XL-204'), /原角色、场景与提案不变，只换一处邀请句/);
  assert.match(preview('LD-045/YS-015'), /同锅冷却染液，等时浸染、同法晾干，只换蜡笔或夹片/);
  assert.match(preview('LD-045/YS-032'), /同时放入一锅冷却后的染液，同刻取出并排晾.*蜡画还是夹压/);
  for (const key of ['LD-045/YS-015', 'LD-045/YS-032']) {
    assert.match(preview(key), /教师煮液，学生戴手套/);
  }
  assert.match(preview('YS-032/ZH-065'), /相同位置.*交给收口组.*漏出的粒数/);
  assert.doesNotMatch(preview('SX-091/XK-142'), /推断/);
  for (const batch of overrides.batches) {
    for (const [key, plan] of Object.entries(batch.fusions || {})) {
      assert.doesNotMatch(JSON.stringify(plan), /把所得记到共同作品上|不推断真实网站/, key);
    }
  }
});

test('classroom message cards retain the scripted line and a peer response', () => {
  const chat = catalog.get('YY-133');
  assert.match(chat.steps[0], /But I can’t download it\./);
  assert.match(chat.outline.lessons[2][2], /邻组一人复述共同目标/);
  const safety = catalog.get('XK-007').outline;
  assert.match(safety.lessons[0][2], /从三张图选出.*把牌翻面/);
  assert.match(safety.safety[0], /账号及密码仅由教师管理/);
});

test('the nets workshop also lets peers refold a cylindrical paper object', () => {
  assert.match(catalog.get('XK-046').outline.lessons[2][2], /圆筒形纸物.*画侧面与圆面.*另一组凭打印件复折/);
});

test('classroom comparison materials support the stated checks', () => {
  assert.match(catalog.get('XK-128').outline.materials[1], /种类、俗名、所在区域/);
  assert.match(catalog.get('XK-134').outline.lessons[1][2], /遮住的模块数相同.*第二张测定位角/);
  assert.match(catalog.get('LD-124').outline.assessment.at(-1), /未验证能用于真实辅具/);
});

test('the parent enquiry rehearsal ends with a mock reply readers can route', () => {
  const outline = catalog.get('JX-010').outline;
  assert.match(outline.lessons[2][2], /末尾注明下步联系谁/);
  assert.match(outline.lessons[3][2], /比对.*三条均可定位/);
  assert.doesNotMatch(outline.lessons[3][2], /接手的日期|继续跟进/);
});

test('the grid workshop keeps an independent reviewer with only one group', () => {
  const { lessons, assessment } = catalog.get('XK-115').outline;
  assert.match(lessons[0][2], /只设一组时.*由教师复核/);
  assert.match(lessons[3][2], /仅一组时由教师核签/);
  assert.match(assessment[1], /非作者复核/);
});

test('reading and local history outlines distinguish comparison evidence from coverage', () => {
  assert.match(catalog.get('DY-008').outline.assessment[0], /两张编号史料.*区别游览顺序与史事先后/);
  const outline = catalog.get('JX-009').outline;
  assert.match(outline.lessons[1][2], /各年级每周阅读日.*学生在同纸答/);
  assert.match(outline.lessons[3][2], /两份不同年级匿名样张.*不拿六份覆盖数/);
});

test('chorus rehearsal checks the accompaniment beat instead of words when humming', () => {
  const plan = engine.generate(['YS-009', 'YS-038'].map(id => catalog.get(id)));
  const phases = JSON.stringify(plan.phases);
  assert.match(phases, /有词版请听者写听见的目标词，哼唱版请听者在空白拍格圈听见的伴奏入口/);
  assert.match(phases, /哼唱版按该版标定的起拍核听者圈的伴奏入口/);
});

test('monologue freeze frame keeps the planned action hidden until predictions are collected', () => {
  const plan = engine.generate(['YS-008', 'YY-014'].map(id => catalog.get(id)));
  const phases = JSON.stringify(plan.phases);
  assert.match(phases, /只看行动前的定格、只听停线前的独白/);
  assert.match(phases, /先收齐观众写的下一步及所见所听的依据，再演出预定动作/);
  assert.match(phases, /未见过答案的同伴只看行动前的新版再猜/);
});

test('the three-frame bird preview keeps repeated sightings and unknown counts distinct', () => {
  const plan = engine.generate(['JX-109', 'XK-038'].map(id => catalog.get(id)));
  assert.match(plan.drivingQuestion, /无法辨认写问号.*最高同见数.*相加.*不是总只数/);
  assert.match(JSON.stringify(plan.phases), /未知不是零/);
});

test('the Lovelace worksheet carries a consistent fourth-step correction through the final sum', () => {
  const { lessons } = catalog.get('XK-150').outline;
  assert.match(lessons[1][2], /系数4、14、28\/3/);
  assert.match(lessons[2][2], /B7＝−\(A0＋4×1\/6＋14×\(−1\/30\)＋\(28\/3\)×1\/42\)/);
  const knownTerms = 420 - 294 + 140;
  assert.equal(-(-245 + knownTerms), -21);
  assert.equal(-(-405 + knownTerms), 139);
});

test('the grip-change preview uses the median of each complete set rather than raw trials', () => {
  const plan = engine.generate(['TY-043', 'XK-038'].map(id => catalog.get(id)));
  const phases = JSON.stringify(plan.phases);
  assert.match(phases, /三笔连续托击次数、中间数和缺测记号按随机号交给制图组/);
  assert.match(phases, /每次一换减三次一换的差值；有一档未集齐三笔就不画/);
});

test('the apple game preview hands off and tests the simultaneous catch and floor case', () => {
  const plan = engine.generate(['XK-024', 'XK-048'].map(id => catalog.get(id)));
  const roles = plan.phases.find(phase => phase.title === '制作').roles;
  assert.match(roles.find(role => role.id === 'XK-024').text, /三张同编号轨迹卡交给游戏组/);
  assert.match(roles.find(role => role.id === 'XK-048').text, /同拍先判接住，计一分并移除一次，不再检查触底/);
});

test('the paper bridge exhibit reuses the original loading limit after moving a support', () => {
  const plan = engine.generate(['KX-066', 'XL-159'].map(id => catalog.get(id)));
  const phases = JSON.stringify(plan.phases);
  assert.match(phases, /每片纸砝码的质量、最多片数和固定放置点/);
  assert.match(phases, /只移纸支点，再按同序加载到同一上限/);
  assert.match(phases, /砝码单片质量、最大片数及加载点一起交市集组/);
  assert.match(plan.phases.find(phase => phase.title === '探究').task, /两轮各记首次变形的位置和当时的砝码片数.*到上限未见变形/);
  assert.match(plan.phases.find(phase => phase.title === '展示').task, /对照两栏的首次变形片数和位置/);
});

test('music previews establish the baseline and preserve the original performance conditions', () => {
  const inquiry = key => engine.generate(key.split('/').map(id => catalog.get(id))).phases[1].task;
  assert.match(inquiry('YS-035/YS-101'), /先在四拍格写.*再把谱交.*换指挥再奏/);
  assert.match(inquiry('YS-039/YS-040'), /只改收拍手势.*指挥全程不开口/);
  const phase = (key, i) => engine.generate(key.split('/').map(id => catalog.get(id))).phases[i].task;
  assert.match(phase('KX-119/YS-026', 3), /移到另一空拍.*再试.*是否仍遮盖/);
  assert.match(phase('XL-039/YS-026', 0), /标休止拍，再交演奏组/);
  assert.match(phase('YS-026/YS-035', 0), /圈定密处只改一格.*交图后/);
  assert.match(phase('JX-110/YS-026', 0), /没有灯幕时.*同一纸幕框.*大影首次亮出/);
  assert.match(pairs.items.get('LD-045/YS-032').roles[0].work, /未改的原纸样.*不拿复剪稿描布/);
});

test('shadow previews prepare evidence and isolate the change between trials', () => {
  const plan = key => engine.generate(key.split('/').map(id => catalog.get(id)));
  assert.match(plan('YS-024/ZH-058').phases[0].task, /先标近、中、远三处.*交给影窗组/);
  assert.match(plan('YS-024/YW-063').phases[1].task, /同样对白.*仅移一处关节转点；灯距不改/);
  assert.match(plan('LD-057/YS-024').phases[1].task, /同一位置读一版实纸标签，不把字投到幕上/);
  assert.match(plan('YS-024/YW-062').phases[0].task, /旁白不透露行为.*先按分件图拼好原版/);
  assert.match(plan('YS-024/YY-041').phases[3].task, /两版都看得清且有依据时可保留原转点/);
});

test('exhibit previews prepare source labels and permit unchanged or incomplete findings', () => {
  const plan = key => engine.generate(key.split('/').map(id => catalog.get(id)));
  assert.match(plan('YS-020/YW-087').phases[3].task, /两处都能找就保留原图/);
  assert.match(plan('YS-020/YY-038').phases[1].task, /先用.*摆出桌面路线，第一位访客再/);
  assert.match(pairs.items.get('YS-020/ZH-005').roles[1].work, /初走前配原导览图和标出处的展签/);
  assert.match(plan('YS-020/ZH-068').phases[3].task, /条件缺失就指出哪项无记录/);
});

test('paper-art previews prepare the baseline before attaching the second version', () => {
  const plan = key => engine.generate(key.split('/').map(id => catalog.get(id)));
  assert.match(plan('YS-032/ZH-003').phases[0].task, /先交两张.*可拆贴片/);
  assert.match(pairs.items.get('YS-032/ZH-065').roles[0].work, /先.*划翻边禁贴带，再.*贴/);
  assert.match(plan('JX-120/YS-032').phases[1].task, /做出衬贴样后再与.*试排稿并排/);
});

test('the school-only shadow group hands off the same drawing and guesses', () => {
  const plan = engine.generate(['JX-011', 'YS-024'].map(id => catalog.get(id)));
  assert.match(plan.phases[0].task, /校内同伴照同页及同角色卡.*两种组织方式都交两张描图和猜测贴签/);
});

test('the bridge display distinguishes a controlled retest from a pending one', () => {
  const plan = engine.generate(['XL-159', 'YS-020'].map(id => catalog.get(id)));
  assert.match(plan.phases[1].task, /同档轻载做基线.*只移一个纸支点.*尚未复做.*待试/);
});

test('the route, plate and drum activities prepare source material before trying it', () => {
  const intro = key => engine.generate(key.split('/').map(id => catalog.get(id))).phases[0].task;
  assert.match(intro('DY-060/YS-020'), /同一支队伍.*核三个节点的时间、地点与出处.*仍未定/);
  assert.match(intro('YS-020/YS-120'), /先看授权馆图.*两盘与双栏卡齐备后交/);
  assert.match(intro('XL-039/YS-013'), /先为虚构人物写齐两版格谱.*句末手势，下一格入鼓/);
  assert.match(intro('YS-013/YS-049'), /先写八拍底稿.*句末手势.*箭头所标的下一格入/);
});

test('print and tea previews prepare samples and do not invent a missing source', () => {
  const intro = key => engine.generate(key.split('/').map(id => catalog.get(id))).phases[0].task;
  assert.match(intro('LD-045/YS-015'), /先印好乡景样.*把原印及边界转描卡交染布组/);
  assert.match(intro('YS-045/ZH-004'), /仍无资料.*不做工序判分/);
});

test('mock product and shop previews hand over the artifact and retest missing records', () => {
  const plan = key => engine.generate(key.split('/').map(id => catalog.get(id)));
  const kettle = pairs.items.get('ZH-012/ZH-108').roles[1].work;
  assert.match(kettle, /重做空纸壶.*只把过检的实物交试用/);
  assert.match(plan('DY-117/ZH-014').phases[0].task, /相同栏位.*两张账单与规则卡一起交接/);
  assert.match(plan('LD-051/ZH-014').phases[3].task, /改缺失字段.*核原批样件，仍未找到照录/);
});

test('weighing a model with a container checks tare and leaves unresolved batches open', () => {
  const plan = engine.generate(['KX-042', 'LD-057'].map(id => catalog.get(id)));
  assert.match(plan.phases[1].task, /先去皮再称纸材.*标待验，不封口/);
});

test('the colour recognizer records stop states without inventing physical ends', () => {
  const plan = engine.generate(['LD-085', 'XK-089'].map(id => catalog.get(id)));
  assert.match(plan.phases[1].task, /非法色和空输入.*只有能对回半成品的错序才标线头号/);
});

test('bottle shadows trace the chosen bottle under one fixed layout', () => {
  const plan = engine.generate(['LD-053', 'YS-036'].map(id => catalog.get(id)));
  assert.match(plan.phases[1].task, /全不稳就停做影图.*固定幕、灯位、距离与观察点/);
});

test('paper records preserve the original units, rules, and identifiers', () => {
  const plan = key => engine.generate(key.split('/').map(id => catalog.get(id)));
  assert.deepEqual(pairs.items.get('SX-132/ZH-014').roles[0].additionalLessons, [2]);
  assert.match(plan('SX-132/ZH-014').phases[1].task, /未扣成本的每小时收入/);
  assert.match(plan('SX-133/ZH-014').phases[0].task, /先选定计账币种.*写在规则卡上/);
  assert.match(plan('LD-093/LD-135').phases[1].task, /按收件顺序登记题名、件号.*正背有无内容/);
  assert.match(plan('LD-027/ZH-002').phases[1].task, /地块和株号核签.*确属同一株/);
});

test('the clothes route repairs the first actual obstruction and logs missing tags', () => {
  const plan = engine.generate(['LD-123', 'XL-238'].map(id => catalog.get(id)));
  assert.match(plan.phases[1].task, /先照原图走.*只移动一件纸面摆设/);
  assert.match(plan.phases[3].task, /缺号和受阻单列/);
});

test('button and collage plans keep material substitutes inside the assessment', () => {
  const plan = key => engine.generate(key.split('/').map(id => catalog.get(id)));
  assert.match(plan('LD-041/YS-025').phases[1].task, /无合适留白不动针.*四到六次再绕扣脚/);
  assert.deepEqual(pairs.items.get('LD-041/YS-025').roles[1].additionalLessons, [2, 3]);
  assert.match(plan('LD-044/YS-074').phases[1].task, /可水洗颜料.*同明暗的纸片/);
});

test('simulated food activities retain source units and missing-result branches', () => {
  const plan = key => engine.generate(key.split('/').map(id => catalog.get(id)));
  assert.match(plan('LD-022/YY-123').phases[0].task, /一根胡萝卜半枚.*两根胡萝卜/);
  assert.match(plan('LD-023/LD-054').phases[1].task, /空托盘去皮.*同一张量卡/);
  assert.match(plan('LD-024/LD-109').phases[1].task, /盖沿漏立即停.*没有分离不强滤/);
  assert.match(plan('LD-024/YY-123').phases[3].task, /改签或原签/);
});

test('shelf simulations depend on both confirmed misplacement and a selected proposal', () => {
  const plan = engine.generate(['DY-014', 'LD-046'].map(id => catalog.get(id)));
  assert.match(plan.phases[1].task, /仅在真实误放记录与议题投票均符合时排两轮/);
  assert.match(plan.phases[3].task, /只交查目录练习并写未进入试行/);
});

test('the festival menu keeps missing prices distinct from zero', () => {
  const plan = engine.generate(['LD-020', 'YW-004'].map(id => catalog.get(id)));
  assert.match(plan.phases[1].task, /缺价换有价可购项，换不了就留待询/);
});

test('paper low points and folds use matched conditions', () => {
  const plan = key => engine.generate(key.split('/').map(id => catalog.get(id)));
  assert.match(plan('KX-056/LD-017').phases[0].task, /两个现场确认的固定地标/);
  assert.match(plan('KX-033/YS-106').phases[1].task, /对原件逐片加.*把原记录.*交搭接组.*只给复作件加一条支撑/);
});

test('the two musical messages are written before the first hearing', () => {
  const plan = engine.generate(['YS-110', 'YS-136'].map(id => catalog.get(id)));
  assert.match(plan.phases[1].task, /先写两则.*共用副歌.*后交试听桌/);
});

test('garden and seasonal observations permit missing evidence', () => {
  const plan = key => engine.generate(key.split('/').map(id => catalog.get(id)));
  assert.match(plan('DY-016/LD-017').phases[3].task, /没有独立湿区依据就退回待核/);
  assert.match(plan('KX-034/LD-017').phases[1].task, /两图同位置摆同一通行线.*软管漏水先关停/);
  assert.match(plan('KX-054/LD-002').phases[3].task, /生长变化就写此处证据不足/);
  assert.match(plan('LD-020/LD-054').phases[1].task, /当季可购卡.*没有合用替料就注明/);
});

test('the timeline picture book leaves its evidence overlay off the first reading', () => {
  const plan = engine.generate(['YS-086', 'YY-087'].map(id => catalog.get(id)));
  assert.match(plan.phases[1].task, /首次试读只发无答案页/);
});

test('shadow footage and model windows report incomplete trials', () => {
  const plan = key => engine.generate(key.split('/').map(id => catalog.get(id)));
  assert.match(plan('YS-085/YS-094').phases[0].task, /转动不稳即停，记未试/);
  assert.match(plan('YS-023/YS-100').phases[0].task, /先做平面纸窗.*转描到软皂/);
  assert.match(plan('YS-079/YS-089').phases[1].task, /先看无声版.*先早后迟、先迟后早/);
  assert.match(plan('LD-083/YS-083').phases[1].task, /两版都辨不出.*不进入木条试排/);
  assert.match(pairs.items.get('LD-084/YS-083').roles[0].work, /找不到就写不可比/);
  assert.match(pairs.items.get('YS-081/YS-083').product, /缺项说明的纸样/);
});

test('course outlines retain the separate source and missing-evidence records', () => {
  const outline = key => catalog.get(key).outline;
  assert.match(outline('ZH-014').lessons[4][2], /采访家长或企业导师.*不把工单返工当访谈/);
  assert.match(outline('ZH-002').materials.at(-1), /同批加工卡.*对应种植卡/);
  assert.match(outline('LD-002').assessment[1], /实有漏测.*依据不足则注明/);
});

test('an intraclass route test is not recorded as another cohort checking it', () => {
  assert.match(catalog.get('XL-238').outline.lessons[2][2], /未收到的回执标待回.*跨学段通过/);
});

test('flag football preview and outline both require completed route passes', () => {
  const flags = catalog.get('TY-105');
  assert.match(flags.steps[1], /传到且接稳至少两种路线/);
  assert.match(flags.outline.lessons[1][2], /五至十米短传/);
});

test('paper bridges share loads and reflection readings have the equipment listed', () => {
  assert.match(catalog.get('ZH-019').outline.lessons[2][2], /两版逐次用同一组纸载荷/);
  assert.match(catalog.get('ZH-064').outline.materials.at(-1), /低亮度台灯.*两角标记.*哑面纸屏/);
});

test('a documentary orders permissions and records before it edits', () => {
  const plan = engine.generate(['YS-010', 'ZH-034'].map(id => catalog.get(id)));
  assert.match(plan.phases[1].task, /先登记原段.*交旁组核后再修.*注明模拟/);
});

test('research and communication plans use defined reference records', () => {
  const plan = key => engine.generate(key.split('/').map(id => catalog.get(id)));
  assert.match(catalog.get('ZH-136').outline.lessons[2][2], /各自圈出所依据的格/);
  assert.match(plan('DY-034/ZH-019').phases[1].task, /资料组先交.*再写展签/);
  assert.match(plan('DY-111/ZH-034').phases[1].task, /只移动一项信息位置，不改内容/);
});

test('safety scenarios never require missing actual observations', () => {
  assert.match(catalog.get('JX-150').outline.lessons[1][2], /先确认变更.*报平安/);
  const plan = engine.generate(['JX-018', 'ZH-019'].map(id => catalog.get(id)));
  assert.match(plan.phases[1].task, /缺现场记录明记未查，仅用绘本和虚构图/);
});

test('withdrawn interview material stops publication', () => {
  const plan = engine.generate(['YW-010', 'ZH-044'].map(id => catalog.get(id)));
  assert.match(plan.phases[1].task, /撤回即停发并删除受影响源档/);
});

test('weather equipment swaps retain their separate positions and failures', () => {
  const plan = engine.generate(['XK-017', 'ZH-046'].map(id => catalog.get(id)));
  assert.match(plan.phases[1].task, /先交换两台探头，再把两罩对调.*缺测单列/);
});

test('process film edits record the reason and reviewer', () => {
  const plan = engine.generate(['YS-010', 'ZH-044'].map(id => catalog.get(id)));
  assert.match(plan.phases[3].task, /理由、核阅组代号和复看结果/);
});

test('physical and paper comparisons start from documented baseline artifacts', () => {
  const plan = key => engine.generate(key.split('/').map(id => catalog.get(id)));
  assert.match(plan('ZH-039/ZH-136').phases[1].task, /边界相同、规则不同.*按版本收/);
  assert.match(plan('ZH-035/ZH-044').phases[1].task, /原来提示的位置.*按原路线复走/);
  assert.match(plan('LD-080/ZH-046').phases[1].task, /不能回原位就不试下一轮/);
  assert.match(plan('LD-088/ZH-046').phases[1].task, /不按压花瓣/);
  assert.match(plan('ZH-046/ZH-121').phases[1].task, /逐杯登记基线/);
});

test('indoor seedlings carry their identifiers before the trial', () => {
  const task = (key, phase) => engine.generate(key.split('/').map(id => catalog.get(id))).phases[phase].task;
  assert.match(task('KX-032/ZH-053', 0), /登记日期、盒号和格位/);
});

test('program and box comparisons preserve an original', () => {
  const task = (key, phase) => engine.generate(key.split('/').map(id => catalog.get(id))).phases[phase].task;
  assert.match(task('XK-132/ZH-060', 0), /保留能运行的原程序/);
  assert.match(task('XK-046/ZH-062', 1), /只移一面得到第二图/);
});

test('an unbuilt stand or unavailable field observation keeps its source distinct', () => {
  const task = (key, phase) => engine.generate(key.split('/').map(id => catalog.get(id))).phases[phase].task;
  assert.match(task('YS-031/ZH-055', 1), /改前照片或同类纸筒/);
  assert.match(pairs.items.get('YS-034/ZH-060').roles[0].work, /教师同机位两时段照片/);
});

test('paper model and light comparisons build the reference before they test', () => {
  const task = (key, phase) => engine.generate(key.split('/').map(id => catalog.get(id))).phases[phase].task;
  assert.match(task('LD-002/ZH-053', 1), /天气缺项/);
  assert.match(task('LD-053/ZH-055', 1), /同一安全水量上限/);
  assert.match(task('ZH-058/ZH-064', 0), /镜座底板/);
  assert.match(task('JX-122/ZH-059', 1), /两条都清楚就留原稿/);
  assert.match(task('LD-044/ZH-059', 3), /没比全标未完成/);
  assert.match(task('YS-104/ZH-059', 1), /先把盒面摆齐/);
  assert.match(task('YY-018/ZH-059', 1), /缺处不编/);
  assert.match(task('LD-041/ZH-060', 1), /复制同一程序/);
  assert.match(task('LD-056/ZH-062', 1), /纸胶带/);
  assert.match(task('SX-058/ZH-062', 1), /先交两根轴/);
  assert.match(task('SX-092/ZH-062', 1), /标六面朝向/);
  assert.match(task('SX-130/ZH-062', 1), /分列手算周长、软件近似/);
});

test('paper reduction measures a baseline before changing the practice', () => {
  const task = (key, phase) => engine.generate(key.split('/').map(id => catalog.get(id))).phases[phase].task;
  assert.match(task('DY-044/ZH-055', 1), /按这套口径数基线/);
});

test('the classroom permission worksheet and its answer key use the same fields', () => {
  const { outline } = catalog.get('JX-143');
  assert.match(outline.lessons[0][2], /定位.*联系人.*练习组号.*销毁期限/);
  assert.match(outline.materials.join(' '), /定位.*联系人.*练习组号.*销毁日/);
  assert.match(outline.materials.join(' '), /不需要定位或联系人；销毁日期空白/);
});
