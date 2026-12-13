(function (root, createEngine) {
  if (typeof module === 'object' && module.exports) module.exports = createEngine(require('./fusion-tags.js'), require('./fusion-pairs.js'), require('./catalog-overrides.js'), true);
  else root.FusionEngine = createEngine(root.COURSE_MARKET_FUSION_TAGS, root.COURSE_MARKET_FUSION_PAIRS, root.COURSE_MARKET_OVERRIDES);
})(typeof window === 'undefined' ? globalThis : window, function (annotations, pairs, overrides, authoring) {
  'use strict';

  'use strict';

  const removedIds = new Set(overrides?.removed);

  const combinedProduct = (separator, ...components) => ({ name: components.join(separator), components });
  const themes = [
    ['情绪与心理', /沟通冲突|同伴冲突|学会倾听|情绪|心理|同理心|(?:学习|考前|考试|学业)压力|压力(?:调[节适]|管理|来源|应对)|减压|缓解压力|情感表达|自我认识|自我认知|自我接纳|接纳不完美|人际交往|聚光灯效应/, '什么方法能帮助同学识别情绪、表达需要，并在紧张时找到支持', '班级情绪工具箱', '用虚构情境排演不同的回应方式，不收集或展示个人隐私'],
    ['水资源', /水资源|水循环|水质|雨水|污水|节水|河流|湿地|净水|水污染/, '校园里的水从哪里来、到哪里去，哪个环节最值得改进', combinedProduct('和', '校园用水路线图', '改进提案'), '沿校园用水点记录来源、去向和容易浪费的环节'],
    ['植物生态', /植物|花草|种植|发芽|园艺|农耕|树木|叶片|种子|育秧|插秧|水稻/, '怎样用可重复的观察帮助同学认识和照护校园植物', '校园植物观察图鉴', '为同一植物设置固定观察点，比较不同位置或时段的记录'],
    ['节气与季节', /节气|物候|季节|春分|秋分|夏至|冬至|立春|霜降/, '校园里有哪些变化能帮助同学看懂时令', '校园时令观察册', '把同一天的天气、影长或动植物变化记录在时间轴上'],
    ['城市与社区', /城市|社区|街区|乡土|公共空间|村落|社区服务|交通/, '怎样让一个身边的公共空间更好用，并让使用者理解设计理由', '公共空间改进地图', '标记真实使用场景，并用不含个人信息的记录比较不同需求'],
    ['食物与营养', /食物|饮食|营养|食育|膳食|菜谱|烹饪|食品|早餐|馄饨|饺子|煮鸡蛋|菜肴/, '如何为校园生活设计一份讲得清选择依据的饮食指南', '校园饮食指南', '比较食材标签、季节和来源，不采集同学的健康数据'],
    ['数据与决策', /摸球|统计|数据|图表|测量|可视化|抽样|概率|(?:改|调整)(?:程序)?参数|执行次数|效率比较|时间效率/, '怎样收集和呈现证据，让同学能据此作出有理由的选择', combinedProduct('与', '数据看板', '建议卡'), '先约定统一的记录单位，再比较样本并标记例外'],
    ['传统文化', /非遗|传统文化|民俗|传统节日|剪纸|书法|篆刻|古诗|戏曲|传统工艺|文物/, '怎样让同学看懂一种传统技艺或习俗，并愿意体验它', combinedProduct('与', '传统文化体验展签', '示范作品'), '比较两个有出处的实例，记录一个要保留的文化细节'],
    ['科技制作', /风扇|电动机|电池电路|机器人|编程|传感器|电子|电路|工程|创客|模型|智能|科创|科技|设计制作/, '怎样制作一个能被同学试用的原型，并根据反馈改进', combinedProduct('与', '可试用原型', '迭代记录'), '先约定试用条件、评价标准和记录方式'],
    ['定向与导航', /定向(?:越野|运动|路线)|校园定向|地图朝向|地图符号|点标路线|GPS路径|场地导航/, '哪条路线既容易辨认又适合不同基础的同学，怎样用实地记录说明理由', combinedProduct('与', '分层校园定向路线图', '通关卡'), '两人一组比较两条备选路线，记录用时、辨认难点和安全通行条件'],
    ['运动与健康', /排球二传|球网|障碍接力|韵律操|体能|体育|运动|足球|排球|篮球|乒乓球|羽毛球|跳绳|健身|大课间|赛跑|动作要领|身体姿势|健康/, '怎样让不同基础的同学都能安全参与并看见自己的进步', '分层活动指南', '在安全条件下比较两种难度，用可观察的表现记录差别'],
    ['环境与低碳', /垃圾分类|低碳|环保|环境保护|回收|污染|生态|资源循环/, '校园里哪一个日常行为可以减少浪费，怎样知道改变有用', '校园低碳行动卡', '记录一个场景的现状，再用同样的方式比较一项小改变前后'],
    ['阅读与表达', /默读|关键句|阅读|写作|习作|朗读|讲故事|叙事|绘本|文学|诗歌|辞赋|名著|书评|课本剧|辩论|演讲|新闻稿|采访稿/, '怎样让读者从作品中看见一个观点，并能指出支持它的细节', combinedProduct('与', '主题作品册', '阅读展签'), '比较两份文本或作品，选取支持观点的细节并标明出处'],
    ['艺术创作', /绘画|版画|美术|素描|色彩|合唱|合奏|音乐剧|乐器|戏剧|舞蹈|纪录片|摄影|展映|音乐编创/, '如何用一种艺术形式让观众注意到一个平时容易忽略的细节', combinedProduct('与', '小型主题展演', '创作说明'), '对比两件作品，记录一种表现手法产生的效果，再尝试变换表达方式'],
    ['数字素养', /数字公民|网络安全|在线安全|个人信息保护|互联网|互联网络|算法|代码|(?:计算机|数字|控制|软件|电路|三维)仿真|仿真(?:系统|软件|程序|平台)|信息检索|媒介素养|数字工具|数字作品/, '怎样借助数字工具解决真实任务，并让使用过程安全、可核对', combinedProduct('与', '数字任务操作卡', '示例'), '用同一个任务试两种做法，比较步骤、可判断的结果和隐私风险'],
    ['生活劳动', /家务|(?:家庭|居家|生活|场域)劳动|劳动清单|劳动技能|整理书桌|整理收纳|家政|值日|缝纫|竹编|工具使用|清洁|钉纽扣|洗袜子|缝补|擦餐桌|擦桌面|扫地|叠被子/, '怎样改进一项每日劳动，让其他同学也能照做并检查结果', combinedProduct('与', '生活劳动操作卡', '实做记录'), '把一项劳动分解为可观察的步骤，比较两种做法的难点和结果', /家务|(?:家庭|居家|生活|场域)劳动|劳动清单|劳动技能|家政/],
    ['校园自治与协作', /班会|班级公约|自治|小队活动|班级管理|团队合作|志愿服务|服务学习|家校沟通|家庭会议|家风家训|少先队/, '怎样征集不同意见，形成大家愿意试行的一项共同约定', combinedProduct('与', '班级共创约定', '试行反馈表'), '用匿名意见卡收集需要，比较两项可执行的行动并说明选择标准'],
    ['数学建模与推理', /位值制|三边关系|余数|数学建模|数形结合|几何|数感|运算策略|逻辑推理|周期规律|估算|七巧板|数独|益智游戏|组合问题|负数|绝对值/, '怎样把一个实际问题变成可以比较的数量关系，并用结果作出选择', combinedProduct('与', '问题模型图', '决策单'), '标出已知量和未知量，比较两种取值的结果并核对单位'],
    ['财务与理财', /财务|储蓄|消费计划|预算|理财|成本核算|零用钱|记账|收支|(?:在线|传统|比较)支付/, '怎样在有限预算内作出有依据的消费或储蓄决定', combinedProduct('与', '预算方案', '收支记录表'), '比较两种收支情境，记录每笔金额并说明一项取舍', /预算|成本核算|消费计划|储蓄计划|收支分析|(?:在线|传统|比较)支付/],
    ['安全与急救', /急救|心肺复苏|安全实境|应急撤离|应急处置|应急演练|防灾|消防|防溺水|避险|交通安全/, '遇到校园意外时，怎样识别风险、及时求助并清楚传递关键信息', combinedProduct('与', '校园求助情境卡', '行动流程图'), '用纸面情境比较风险识别和求助顺序，实操仅在有资质教师指导下开展'],
    ['英语与跨文化沟通', /英语剧|英文介绍|英语口语|拼写|英文标识|跨文化|模拟联合国|英文海报|双语导览|异国文化|国际理解/, '怎样让不同语言背景的同伴都能理解同一则校园信息', combinedProduct('与', '双语信息卡', '交流示例'), '请同伴试读两种表达，记下容易误解的词句并用例子补充'],
    ['生涯与职业探索', /生涯|职业体验|职业规划|职业访谈|职业角色|专业选择|岗位体验/, '怎样用真实的工作任务了解一个岗位，而不只记住职业名称', combinedProduct('与', '职业任务体验卡', '访谈纪要'), '比较两个岗位的典型任务、所需技能和常见难点，并标明资料来源'],
    ['经典与故事', /文言|英文结尾|故事线索|国学|经典(?:诵读|篇目|六年)|成语故事|寓言|神话|童话|民间故事|莎士比亚/, '同一个故事如何用不同方式讲清关键转折', '故事场景展', '选取一段文本，找出推动情节的细节', /文言|英文结尾|故事线索|国学|经典(?:诵读|篇目|六年)|成语故事|寓言|神话|童话|民间故事|莎士比亚|四格故事/],
    ['材料与手作', /泥塑|陶艺|陶泥|捏塑|木工|纸艺|编织|布艺|石膏|黏土|版画/, '材料和技法怎样改变作品能呈现的细节', combinedProduct('与', '材料试样', '说明'), '用两种材料或做法各做一块小样，比较效果'],
    ['厨房与食材', /凉拌|荷包蛋|红薯干|食材|配方|烘焙|下厨|清蒸|做饭|三明治/, '怎样把不同做法变成同伴可复做的配方', combinedProduct('与', '厨房配方', '操作记录'), '对比切配、加热或干燥怎样改变食材'],
    ['网络与软件系统', /位图|读屏|数据包|丢包|有限状态机|校验位|HTTPS|TLS|网站证书|服务器证书|证书续期|证书链|密码泄露|密码管理|加密|网络协议|路由|版本库|版本控制|代码审查|软件测试|网络攻防/, '怎样用测试记录说明系统在什么条件下可靠', combinedProduct('与', '系统测试', '说明卡'), '在教师准备的示例中比较两种设置的结果'],
    ['生境与生物', /生境|栖息地|潮间带|蚯蚓|土壤动物|鸟蝶|生物多样性|湿地生物|物种辨识|食物链|化石/, '怎样用可核对的证据解释生物与环境的关系', '生境观察展', '记录同一种生物在不同环境下的特征'],
    ['数与图形', /数独|七巧板|数感|空间想象|图形拼|摸球|可能性|方程|分数|乘法|对称|周期规律/, '怎样用图示和例子让同伴看到一种解法为什么有效', combinedProduct('与', '解法示例', '挑战卡'), '用同一个例子比较两种解法'],
    ['日常卫生', /七步洗手|洗手|手部卫生|口腔卫生|刷牙|消毒|个人卫生/, '怎样让同伴看清一套卫生步骤为什么有效', '卫生步骤示范卡', '比较两套做法容易遗漏的步骤'],
    ['家庭教育', /家长学堂|家长课|家长读本|亲子沟通|家庭教育|家长课堂|家庭阅读|亲子阅读|父母课堂/, '怎样让一个虚构家庭情境有两种可以讨论的回应', '亲子交流示例', '比较两种沟通方式产生的不同结果'],
    ['学习与适应', /学习习惯|时间管理|学习计划|学业规划|任务拆解|考后|期中之后|入学适应|注意力|记忆方法|学习策略/, '什么做法能让一项学习任务变得可完成', '学习方法试用卡', '用虚构的学习情境比较两种任务安排'],
    ['书写与字形', /字帖|临帖|行楷|正楷|毛笔|硬笔|习字|字形|书写规范|汉字探究/, '怎样通过同字对照让笔画和字形更清楚', '书写对照页', '在同一字格里比较两份作品的笔画和结构'],
    ['棋类与策略', /围棋|棋局|棋谱|棋手|落子|象棋|棋类|五子棋|跳棋/, '哪些局面适合不同走法，怎样给同伴解释这一步', combinedProduct('与', '棋局对照', '挑战卡'), '复盘同一个局面并比较两种落子'],
    ['方位与地图', /藏宝图|方位|辨方向|路线图|航线|平面图|坐标网格|等高线/, '怎样用标记和方向让别人复走路线', '路线试走地图', '由另一组按路线描述复走，并圈出容易误解的位置'],
    ['动作与对抗', /传球|接球|滚球|持拍|落点|攻防转换|跑位|裁判|体操|起跳|控球/, '改动一个动作条件，表现会怎样变化', '动作试做卡', '在安全条件下记录同一动作的两种做法'],
    ['声音与节奏', /节拍|音高|音色|打击乐|吟唱|声响|混响|人声|旋律/, '怎样让同伴从听到的差异认识声音或节奏', '声音对照样例', '试听两种演示，记下一个可辨认的差异'],
    ['同伴沟通', /学会倾听|同伴冲突|倾听练习|给班主任写建议|自我介绍|向同伴表达|友谊|同理心/, '怎样在不暴露隐私的情况下练习表达与倾听', '虚构情境对话卡', '用虚构情境对比两种表达并复述对方的意思']
  ];
  const activities = [
    ['走访调查', /观察|调查|访谈|问卷|走访|田野|调研|记录/, '探究', '按统一观察项记录，并标明时间、地点或资料来源', '观察或访谈记录', /^(观察日志|观察记录表|访谈记录)$/],
    ['实验比较', /实验|对照|测试|探究|验证|测量/, '探究', '控制一个变量或设定同一标准，比较结果并记录差异', '对照与测试记录'],
    ['数据整理', /统计|数据|图表|抽样|分析/, '探究', '把记录整理成可比较的表或图，圈出一个值得解释的差异', '对比图表', /^统计图$/],
    ['写作编辑', /写作|写下|撰写|周记|日记|写生|编写|绘本|故事|记录卡/, '制作', '把一条证据改写成有对象、有例子的短说明，请同伴指出读不懂的地方', '图文说明'],
    ['设计制作', /制作|设计|搭建|编程|原型|模型|绘制|剪纸|手工|种植/, '制作', '先完成一个可试用的草稿或样件，依照一项反馈修改', '样件或原型', /^(模型|原型)$/],
    ['展演交流', /展演|表演|戏剧|演讲|排演|讲解|展示|辩论|交流/, '展示', '安排一段示范，让观众复述一个发现并提出一个问题', '现场讲解'],
    ['阅读讨论', /阅读|朗读|讨论|比较|欣赏|赏析|解读|分析/, '导入', '选一个例子作对比，让每组写下一个接下来能查证的问题', '小组问题单'],
    ['情境练习', /情境|角色扮演|体验|练习|游戏|训练|演练/, '导入', '用一个简短情境让学生试做，记录操作难点并转成小组问题', '情境问题卡']
  ];
  const products = ['观察日志', '观察记录表', '访谈记录', '调查报告', '调查问卷', '统计图', '地图', '图鉴', '海报', '展板', '绘本', '手册', '视频', '模型', '原型', '作品集', '成果展', '剧本', '行动计划', '建议书'];
  const contributions = [
    [/英文植物标识|双语植物标识/, '制作', '把观察组确认的植物特征写成双语展签，找同伴试读并修订', '双语植物展签'],
    [/立杆测影|记录影长|正午日影/, '探究', '在同一地点记录测量时间和影长，把实际记录和计算值标在同一条时令线上', '影长记录与时令图'],
    [/节气食育|节气与食材|营养餐单/, '制作', '选一种当季食材，查明它与时令的关系，为校园餐单写一项有出处的建议', '时令食材卡'],
    [/情绪漂流瓶|交换阅读漂流瓶/, '制作', '用虚构校园情境编写情绪卡，示范怎样说出感受和提出请求，不展示同学的个人经历', '情境与表达卡'],
    [/植物养护|记录植物生长|种植养护/, '探究', '选定同一株植物，随时间记录叶形、长势和照护条件，给后续作品提供可核对的图文资料', '植物生长与照护记录']
  ];
  const levels = '一二三四五六七八九十';
  const range = (min, max) => Array.from({ length: Math.max(0, max - min + 1) }, (_, i) => min + i);
  const unique = values => [...new Set(values)];
  const intersection = (a, b) => a.filter(x => b.includes(x));
  const clean = value => String(value || '').trim();
  const words = value => Array.isArray(value) ? value.flatMap(words).join(' ') : typeof value === 'string' ? value : '';
  const libraryThemeCounts = new WeakMap();
  const topicEvidence = {
    '网络与软件系统': [/HTTPS|TLS|网站证书|服务器证书|证书续期|证书链/, /位图|编码|校验位/, /数据包|丢包|路由|网络协议/, /版本库|版本控制|三方合并|代码审查|开分支/, /密码泄露|密码管理|加密|网络攻防/, /有限状态机|软件测试/, /读屏/],
    '经典与故事': [/国学|经典诵读|经典篇目|过级认证/, /文言|通假字|字词辨析/, /英文结尾|故事线索|续写/, /神话|寓言|民间故事|成语故事/, /童话|莎士比亚/],
    '厨房与食材': [/凉拌|切配|切片|拌匀/, /荷包蛋|红薯干|烘焙|清蒸|煎制|晾晒|三明治/, /配方|食材处理|下厨|做饭/],
    '日常卫生': [/七步洗手|洗手|手部卫生/, /口腔卫生|刷牙/, /消毒|个人卫生/],
    '学习与适应': [/学习习惯|学习计划|学业规划|任务拆解|时间管理|可用分钟|重新估算/, /期中之后|考后|入学适应/, /注意力|记忆方法|学习策略/]
  };
  const appliedEvidence = {
    '财务与理财': /估算.{0,12}(?:费用|成本)|计算.{0,16}(?:费用|成本)|预算设计|按预算采购/,
    '数据与决策': /(?:称重|抽样|测量|记录|采集|统计).{0,14}(?:产量|数据|样本|次数|数量)|沿样线行走/,
    '科技制作': /(?:搭建|制作|组装|设计).{0,12}(?:模型|原型|系统|装置|索道)/
  };

  function inContext(name, title, intro, tasks) {
    const headline = title + ' ' + intro;
    if (name === '安全与急救' && /HTTPS|证书|路由|密码|网络|服务器/.test(headline))
      return /急救|心肺复苏|逃生|防灾/.test(headline);
    if (name === '校园自治与协作' && /路由|版本库|版本控制|代码/.test(headline))
      return /班会|班级公约|学生自治|志愿服务/.test(title);
    if (name === '植物生态' && /风扇|电路|电机/.test(headline))
      return /植物|发芽|种植/.test(headline);
    if (name === '食物与营养' && /蚯蚓|食物链/.test(headline))
      return /膳食|菜谱|营养|食育/.test(headline);
    if (name === '艺术创作' && /棋局|围棋|化石/.test(headline))
      return /绘画|合唱|戏剧|摄影|美术|舞蹈/.test(headline);
    if (name === '环境与低碳' && /盒子/.test(headline) && !/环保|垃圾|低碳|生态/.test(headline))
      return /垃圾分类|环境保护|资源循环/.test(tasks);
    return true;
  }

  function gradeBand(course) {
    const parsed = new Set();
    const grade = course.grade || course.grades || '';
    const text = clean(grade).replace(/\(([^)]*)\)|（[^）]*）/g, '');
    const stages = {
      学前: [0, 0], 小学: [1, 6], 初中: [7, 9], 高中: [10, 12],
      小学低年级: [1, 2], 小学中年级: [3, 4], 小学高年级: [5, 6], 小学中高年级: [3, 6], 初中高年级: [8, 9]
    };
    const bounds = /(初中|中学|小学|高中)?(1[0-2]|[一二三四五六七八九十1-9])(?:年级|(?=\s*(?:至|到|—|－|-|$)))|([初高])([一二三1-3])|(学前|小学(?:中高年级|[低中高]年级)?|初中(?:高年级)?|高中)/g;
    const n = value => /^\d+$/.test(value) ? Number(value) : levels.indexOf(value) + 1;
    const tokens = [...text.matchAll(bounds)].map(m => {
      const [, stage, number, shortStage, shortNumber, band] = m;
      const year = n(shortNumber || number);
      const offset = shortStage === '初' || stage === '初中' ? 6 : shortStage === '高' || stage === '高中' ? 9 : 0;
      const point = year <= 3 ? year + offset : year;
      const [start, end] = band ? stages[band] : [point, point];
      return { start, end, index: m.index, after: m.index + m[0].length };
    });
    tokens.forEach((token, i) => {
      range(token.start, token.end).forEach(g => parsed.add(g));
      if (i && /^\s*(?:至|到|—|－|-)\s*$/.test(text.slice(tokens[i - 1].after, token.index))) {
        range(tokens[i - 1].start, token.end).forEach(g => parsed.add(g));
      }
    });
    if (tokens.length && /年级起/.test(text)) {
      const first = tokens[tokens.length - 1].start;
      range(first, /高中/.test(text) || first >= 10 ? 12 : /初中/.test(text) || first >= 7 ? 9 : 6).forEach(g => parsed.add(g));
    }
    if (parsed.size) return [...parsed].sort((a, b) => a - b);
    const stage = text + (course.stageKeys || '');
    return [...(/小/.test(stage) ? range(1, 6) : []), ...(/初/.test(stage) ? range(7, 9) : []), ...(/高/.test(stage) ? range(10, 12) : [])];
  }

  function extract(course) {
    const outline = course.outline || {};
    const title = clean(course.name);
    const tasks = words([course.practice, course.steps, outline.objectives,
      (outline.lessons || []).map(lesson => Array.isArray(lesson) ? lesson : [lesson.title, lesson.activity])]);
    const intro = words(course.intro);
    const score = (pattern, practicePattern = pattern) =>
      5 * Number(pattern.test(title)) + 2 * Number(pattern.test(intro)) + Number(practicePattern.test(tasks));
    const ranked = (rules, scoreRule = rule => score(rule[1])) => rules.map((rule, order) => ({ rule, order, score: scoreRule(rule) }))
      .filter(x => x.score).sort((a, b) => b.score - a.score || a.order - b.order);
    const duration = /^(?:约\s*)?(\d+)\s*课时$/.exec(outline.duration || '');
    const listedGrades = gradeBand({ grade: course.grade || course.grades, stageKeys: course.stageKeys });
    const outlineGrades = gradeBand({ grade: outline.grades });
    const grades = listedGrades.length && outlineGrades.length ? intersection(listedGrades, outlineGrades) : listedGrades.length ? listedGrades : outlineGrades;
    return {
      themes: ranked(themes, rule => inContext(rule[0], title, intro, tasks) ? score(rule[1], rule[5]) : 0)
        .map(x => {
          const name = x.rule[0];
          return { name, score: x.score,
            facets: (topicEvidence[name] || []).flatMap((pattern, i) => pattern.test(title + ' ' + intro) ? [i] : []),
            applied: !!appliedEvidence[name]?.test(tasks) };
        }),
      activities: ranked(activities).map(x => x.rule[0]),
      products: products.filter(product => (title + intro + tasks).includes(product)),
      contribution: ranked(contributions.map(([pattern, ...rest]) => ['', pattern, ...rest]))[0]?.rule.slice(2) || null,
      grades, gradeConflict: !!(listedGrades.length && outlineGrades.length && !grades.length),
      hours: duration ? Number(duration[1]) : 0
    };
  }

  function prepare(courses) {
    const library = courses.filter(course => !removedIds.has(course.id)).map(course => ({ course, features: extract(course) }));
    const counts = new Map();
    for (const { features } of library) for (const { name } of features.themes) {
      counts.set(name, (counts.get(name) || 0) + 1);
    }
    libraryThemeCounts.set(library, counts);
    return library;
  }

  function tieBreak(anchorId, courseId) {
    let hash = 2166136261;
    for (const ch of anchorId + '/' + courseId) hash = Math.imul(hash ^ ch.charCodeAt(0), 16777619);
    return ((hash ^ (hash >>> 16)) >>> 0) % 1024 / 1024;
  }

  function supportsTopic(theme, otherThemes) {
    if (topicEvidence[theme.name]) return theme.score >= 2 && theme.facets.length > 0;
    return theme.score >= 2 || (theme.applied && otherThemes.some(other => other.score >= 2));
  }

  function sharedTopics(entries) {
    const first = entries[0].features.themes;
    return first.flatMap(theme => {
      const matches = entries.map(entry => entry.features.themes.find(other => other.name === theme.name));
      if (matches.some(match => !match) || !matches.every(match => supportsTopic(match, matches))) return [];
      if (topicEvidence[theme.name] && !theme.facets.some(facet => matches.every(match => match.facets.includes(facet)))) return [];
      return [{ name: theme.name, weight: matches.reduce((sum, match) => sum + Math.min(6, match.score), 0) }];
    }).sort((a, b) => b.weight - a.weight);
  }

  function reviewedEvidence(entries, grade) {
    const tags = entries.map(({ course }) => annotations?.items?.[course.id]);
    if (tags.some(tag => !tag)) return null;
    const rejected = { shared: [], handoff: null };
    if (grade.known.length !== entries.length || entries.some(({ features }) => features.gradeConflict)) return rejected;
    const scopes = grade.grades.length > 1 ? [grade.grades, ...grade.grades.map(n => [n])] : [grade.grades];
    const references = (entry, index, section, type, scope) => {
      const { course, features } = entry;
      return tags[index][section].flatMap(ref => {
        if (ref.type !== type || (scope.length && !scope.every(n => ref.grades.includes(n)))) return [];
        const grades = scope.length ? scope : intersection(ref.grades, features.grades);
        if (!grades.length) return [];
        const active = sourceTasks(course, grades, features.grades, tags[index]);
        const chosen = quoteTasks(course, tags[index], active, ref.lesson, ref.text, scope.length > 0);
        if (!chosen.length) return [];
        const ordered = orderSourceTasks(active, chosen, clean(course.name));
        if (!chosen.every(target => ordered.some(task => task.text === target.text && task.lesson === target.lesson))) return [];
        return [{ active, chosen, ordered, grades }];
      });
    };
    const sharedTypes = unique(tags[0].core.map(ref => ref.type)).filter(type =>
      tags.every(tag => tag.core.some(ref => ref.type === type)));
    for (const scope of scopes) {
      const shared = sharedTypes.flatMap(name => {
        const roles = entries.map((entry, index) => {
          const refs = references(entry, index, 'core', name, scope);
          const first = refs[0];
          if (!first) return null;
          const eligible = refs.filter(ref => ref.active === first.active);
          return { grades: first.grades, ordered: orderSourceTasks(first.active,
            eligible.flatMap(ref => ref.chosen), clean(entry.course.name)) };
        });
        if (!roles.every(Boolean)) return [];
        return [{ name, tagged: true, grades: scope, sourceGrades: roles.map(role => role.grades),
          weight: 15, selected: roles.map(({ ordered }, index) => ordered.map(task => {
            const output = tags[index].outputs.find(ref => ref.lesson === task.lesson &&
              roles[index].grades.every(n => ref.grades.includes(n)));
            return { ...task, stage: task.stage || '制作',
              output: task.output || output?.type || '课次活动记录' };
          })) }];
      });
      if (shared.length) return { shared, handoff: null };
    }
    if (entries.length !== 2) return rejected;
    const transferOrder = entries[0].course.id < entries[1].course.id ? [0, 1] : [1, 0];
    for (const scope of scopes) {
      for (const from of transferOrder) {
        const to = 1 - from;
        for (const output of tags[from].outputs) {
          for (const skill of tags[to].skills) {
            const rule = annotations.skills[skill.type];
            if (!rule?.accepts.includes(output.type)) continue;
            const producer = references(entries[from], from, 'outputs', output.type, scope)[0];
            const processor = references(entries[to], to, 'skills', skill.type, scope)[0];
            if (!producer || !processor) continue;
            const sourceGrades = [];
            sourceGrades[from] = producer.grades;
            sourceGrades[to] = processor.grades;
            return { shared: [], handoff: { grades: scope, sourceGrades, from, to,
              producer: producer.ordered, processor: processor.ordered,
              rule: { input: output.type, output: rule.output, action: '：' + rule.definition.replace(/。$/, ''),
                skill: skill.type } } };
          }
        }
      }
    }
    return rejected;
  }

  const reviewedTasks = new WeakMap();
  const unannotatedMessage = '这门课尚未完成融合标注，可以手动组合';
  const hasAnnotation = id => Object.hasOwn(annotations?.items || {}, id);

  function rankCandidates(anchorId, library, excludedIds = [], limit = 8, selectedIds = []) {
    const anchor = library.find(entry => entry.course.id === anchorId);
    if (!anchor) return [];
    const selected = [anchor, ...library.filter(entry => entry !== anchor && selectedIds.includes(entry.course.id))];
    if (annotations && selected.some(entry => !hasAnnotation(entry.course.id))) return [];
    const counts = libraryThemeCounts.get(library);
    const diversify = library.length >= 30;
    return library.filter(entry => !selected.includes(entry) && !excludedIds.includes(entry.course.id)).map(candidate => {
      const { course, features } = candidate;
      const group = [...selected, candidate];
      const grade = sharedGrade(group.map(entry => entry.features));
      const reviewed = reviewedEvidence(group, grade);
      if (!reviewed && (annotations || !grade.eligible)) return null;
      const shared = reviewed ? reviewed.shared : sharedTopics(group);
      const handoff = reviewed?.handoff;
      if (!shared.length && !handoff) return null;
      const crossSubject = anchor.course.subject && course.subject && anchor.course.subject !== course.subject;
      const sameSubject = anchor.course.subject && anchor.course.subject === course.subject;
      const crossFloor = anchor.course.floor && course.floor && anchor.course.floor !== course.floor;
      const activity = features.activities.slice(0, 2).find(x => !anchor.features.activities.slice(0, 2).includes(x));
      const comparableGrades = grade.known.length === group.length;
      const sameGrade = comparableGrades && (reviewed ? (handoff || shared[0]).grades : grade.grades).length > 0;
      const themes = shared.slice(0, 2).map(x => x.name);
      const details = [crossSubject ? '跨学科：' + [clean(anchor.course.subject), clean(course.subject)].join(' × ') : crossFloor ? '跨楼层' : '',
        activity ? '补充' + activity : '', !comparableGrades ? '部分来源年级待核对' : reviewed && !sameGrade ? '跨年级协作' : ''].filter(Boolean);
      if (handoff) {
        const chain = handoff.rule.input + ' → ' + handoff.rule.output;
        const evidence = [];
        evidence[handoff.from] = handoff.producer;
        evidence[handoff.to] = handoff.processor;
        return { id: course.id, themes: [chain], details, reason: ['互补衔接：' + chain, ...details].join(' · '),
          evidence, grades: handoff.grades, handoff: true, tagged: true, sameGrade,
          score: (sameGrade ? 8 : 0) + (crossSubject ? 6 : 0) + 5 * tieBreak(anchorId, course.id) };
      }
      const reason = ['共同主题：' + themes.join('、'), ...details].join(' · ');
      const rarity = !reviewed && diversify && counts ? 4 * Math.log2(library.length / counts.get(shared[0].name)) : 0;
      const variation = diversify ? 13 * tieBreak(anchorId, course.id) : 0;
      return { id: course.id, themes, details, reason, sameGrade, evidence: shared[0].selected, grades: shared[0].grades,
        ...(reviewed ? { tagged: true } : {}), score: 3 * shared[0].weight + (shared[1] ? shared[1].weight : 0) +
        (crossSubject ? 6 : sameSubject ? -12 : 0) + (crossFloor ? 3 : 0) + (activity ? 4 : 0) +
        (sameGrade ? 5 : 0) + rarity + variation };
    }).filter(Boolean).sort((a, b) => Number(b.sameGrade) - Number(a.sameGrade) || Number(!!a.handoff) - Number(!!b.handoff) ||
      Number(!!b.tagged) - Number(!!a.tagged) || b.score - a.score || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0))
      .slice(0, limit).map(({ sameGrade, ...result }) => result);
  }

  function gradeLabel(n) {
    if (n === 0) return '学前';
    if (n > 9) return '高' + levels[n - 10];
    return levels[n - 1] + '年级';
  }

  function sharedGrade(features) {
    const known = features.map(entry => entry.grades).filter(grades => grades.length);
    const grades = known.reduce(intersection, known[0] || []);
    return { known, grades, eligible: !features.some(entry => entry.gradeConflict) && (known.length < 2 || grades.length > 0) };
  }

  const taskGradeTag = /^(?:[（(])?(?:(小学|初中|高中)?(低中|中高|低|中|高)(?:年级|年段|学段|段)|((?:小学|初中|高中)?(?:[一二三四五六七八九十\d]+(?:年级)?[、至到—－-])*[一二三四五六七八九十\d]+年级|(?:初|高)[一二三1-3](?:至(?:初|高)[一二三1-3])?|(?:小学|初中|高中)(?=阶段|[：:、）)]|$)))(起|以后|及以上|之后)?/;
  const taskSegmentBreak = new RegExp('[；;\\n]|[，,。:：](?=\\s*' + taskGradeTag.source.slice(1) + ')');

  function taskSegments(text) {
    let start = 0;
    const segments = [];
    for (const match of text.matchAll(new RegExp(taskSegmentBreak, 'g'))) {
      const segment = text.slice(start, match.index);
      if (!(/[：:]/.test(match[0]) && /^[\p{L}]{1,12}$/u.test(segment.trim()) &&
          !taskGradeTag.test(segment.trim()) && !sourceStage(segment))) segments.push(segment);
      start = match.index + match[0].length;
    }
    segments.push(text.slice(start));
    return segments;
  }

  function lessonActivity(course, source, lesson) {
    const raw = (source === 'forum' ? course.forumSteps : course.outline?.lessons)?.[lesson - 1];
    return Array.isArray(raw) ? raw[2] : raw?.activity;
  }

  function quoteTasks(course, tag, active, lesson, quote, normalize = true) {
    const tasks = active.filter(task => task.lesson === lesson);
    const exact = tasks.find(task => !quote || task.text.includes(quote));
    if (exact) return [exact];
    if (!normalize || !quote) return [];

    const punctuation = text => clean(text).replace(/[，；：！？．.]/g,
      mark => ({ '，': ',', '；': ';', '：': ':', '！': '!', '？': '?', '．': '。', '.': '。' })[mark]);
    const clause = text => punctuation(text).replace(/[。.!?]+$/, '');
    const normalized = punctuation(quote);
    if (!punctuation(lessonActivity(course, tag.source, lesson)).includes(normalized)) return [];
    const parts = taskSegments(normalized).map(clause);
    if (parts.some(part => !part)) return [];
    const index = tasks.findIndex((_, start) => parts.every((part, offset) =>
      tasks[start + offset]?.segment === tasks[start].segment + offset &&
      clause(tasks[start + offset].text).includes(part)));
    return index < 0 ? [] : tasks.slice(index, index + parts.length);
  }

  function taskGrades(text, courseGrades) {
    const tag = taskGradeTag.exec(clean(text));
    if (!tag) return null;
    const [, school, band, numeric, onward] = tag;
    let grades;
    if (band) {
      if (school === '小学' || (!school && courseGrades.some(n => n >= 1 && n <= 6) && courseGrades.every(n => n <= 6))) {
        const bounds = { 低: [1, 2], 中: [3, 4], 高: [5, 6], 低中: [1, 4], 中高: [3, 6] };
        grades = range(...bounds[band]);
      } else {
        grades = school === '初中' && band === '高' ? [8, 9] : [];
      }
    } else {
      const grade = numeric.replace(/([一二三四五六七八九])(?=[一二三四五六七八九])/g, '$1、');
      grades = gradeBand({ grade: grade.split('、').map(part => /^[一二三四五六七八九十\d]+$/.test(part) ? part + '年级' : part).join('、') });
    }
    if (!onward || !grades.length) return grades;
    const first = grades[0] + Number(onward === '之后' || onward === '以后');
    const last = grades[0] <= 6 ? 6 : grades[0] <= 9 ? 9 : 12;
    return range(first, last);
  }

  function sourceStage(task) {
    const action = /称重|监测|观察|调查|样线行走|采集|收集|访谈|测量|测出|记录(?:看到|感受|识别结果)|整理|分析|统计|计算|设计|制作|搭建|组装|调试|创作|泥塑|捏塑|切片|煎制|晾晒|修改|调整.{0,4}参数|数出|绘制|编写|用.{0,6}清单判断|讲一个.{0,4}故事/.exec(task);
    if (action) {
      return /^(?:称重|监测|观察|调查|样线行走|采集|收集|访谈|测量|测出|记录.*)$/.test(action[0]) ? '探究' : '制作';
    }
    return /上传|汇报|发表|分享|推介|发布|展示/.test(task) ? '展示' : '';
  }

  const reconciliation = /核对销售记录|佣金结算|对账/;
  const prototypeWork = /(?:搭建|组装)(?=、|.{0,16}(?:模型|原型|装置|系统|索道))|调试(?:模型|原型|装置|系统)/;
  const revision = /(?:根据|依据|按照|听取).{0,10}(?:反馈|意见|建议).{0,6}(?:修改|改进|修订)|(?:反馈|意见|建议)后(?:修改|改进|修订)/;
  const creation = /^(?:小组)?(?:先)?(?:创作|绘制|编创|排练|制作)(?!前|后)/;
  const standaloneRevision = text => !creation.test(text) && revision.test(text);
  const artifactActions = [
    {
      artifact: '手工作品初稿', result: '手工作品修订记录', stage: '制作',
      produces: /(?:剪出|剪成|折成|裁出|刻出|拼贴成|缝制|编织成).{1,16}|(?:完成|制作|做|剪|刻)(?:一[幅件个张])?.{0,10}(?:剪纸|窗花|衬贴|纸艺|手工作品)/,
      uses: /(?:修改|修整|修订|完善|调整).{0,12}(?:线条|剪纸|窗花|衬贴|纸艺|手工作品)/,
      context: /剪纸|窗花|衬贴|纸艺|手工|木工|编织/
    },
    {
      artifact: '实地原始记录', result: '整理后的实地笔记', stage: '探究',
      produces: /(?:走访|访谈|观察|调查|考察|参观|采风|踏查|沿途|实地).{0,32}(?:记下|做记录|作记录|记录|(?:写|完成).{0,8}笔记)|(?:写|记下|完成)(?:实地|走访|观察|考察|行程|沿途)笔记/,
      uses: /(?:整理|归纳|汇总|分析)(?:各组|自己的|收集的|已有的)?(?:(?:行程|游览|沿途|实地|走访|考察|观察|调查|参观)(?:笔记|记录|资料)|任务单[和与、]照片)/
    },
    {
      artifact: '烹饪成品', result: '菜品展示记录', stage: '制作',
      produces: /(?:制作|完成|烹制|烹调|试做|做出|烤制|煎制|蒸熟)(?:菜品|餐食|食品|点心|成品|一道菜)|(?:做(?:一(?:道|份))?|制作|完成).{0,8}(?:饭菜|菜肴|菜品|三明治|馄饨|饺子)|(?:菜品|糕点|食品).{0,12}制作成品/,
      uses: /(?:展示|品鉴|品尝|推介|展评)(?:各年段的|各组的|自己做的|学生的)?(?:作品和|作品与)?(?:菜品|菜肴|烹饪成品|自制食品|自制点心)/
    }
  ];

  function artifactAction(task, context) {
    for (const { artifact, result, stage, produces, uses, context: scope } of artifactActions) {
      if (scope && !scope.test(context + ' ' + task.title + ' ' + task.text)) continue;
      const input = task.text.search(uses);
      const output = task.text.search(produces);
      if (input >= 0 && (output < 0 || input < output)) {
        return { ...task, requires: [artifact], output: result, stage: stage === '探究' ? '制作' : task.stage || '制作' };
      }
      if (output >= 0) return { ...task, requires: [], output: artifact, stage };
    }
    return null;
  }
  const dependencyActions = [
    [/(?:长度|边长).{0,24}(?:尝试围成|试围|拼成).{0,18}记录/, [], '长度试验记录', '探究'],
    [/比较记录中(?:的)?(?:长度|边长)/, ['长度试验记录'], '边长比较结论', '制作'],
    [/搭建采集|安装.{0,10}传感器/, [], '采集端'],
    [/(?:发送.{0,8}数据|数据.{0,12}发送)/, ['采集端'], '采集与收发记录'],
    [/采集端的数据.{0,6}(?:汇集|汇总)|汇集.{0,8}采集端/, ['采集与收发记录'], '传感器数据汇总表'],
    [/组装.{0,20}(?:楼房|桥梁|场景)|(?:搭建|共建).{0,10}场景/, [], '场景模型'],
    [/灯光调试|照射.{0,20}观察影子|在场景中互动体验/, ['场景模型'], '场景测试记录'],
    [/设计.{0,10}(?:课堂方案|教案)/, [], '课堂方案初稿'],
    [/带领同学实施方案|按教案试讲/, ['课堂方案初稿'], '试讲记录'],
    [/评议.*修改(?:方案|教案)/, ['试讲记录'], '修订版课堂方案'],
    [/^(?:小组)?(?:创作|绘制|编创|排练)/, [], '作品初稿'],
    [/(?:试演|试读|初稿|草稿).{0,30}(?:听取|收集|请).{0,12}(?:反馈|意见|建议)/, ['作品初稿'], '同伴反馈'],
    [revision, ['同伴反馈'], '修订版作品']
  ];

  function orderSourceTasks(active, selected, context) {
    const artifacts = active.map(task => artifactAction(task, context));
    const usedArtifacts = new Set(artifacts.flatMap(task => task?.requires || []));
    const typed = active.map((task, index) => {
      const artifact = artifacts[index];
      if (artifact && (artifact.requires.length || usedArtifacts.has(artifact.output))) return artifact;
      if (creation.test(task.text) && revision.test(task.text)) return { ...task, requires: [], output: '修订版作品' };
      const action = dependencyActions.find(([pattern]) => pattern.test(task.text));
      return action ? { ...task, requires: action[1], output: action[2], stage: action[3] || task.stage } : task;
    });
    const ordered = [];
    const available = new Set();
    function add(task) {
      if (ordered.some(step => step.text === task.text)) return true;
      if (task.output === '采集端' && available.has(task.output)) return true;
      for (const input of task.requires || []) {
        if (available.has(input)) continue;
        const producer = typed.slice(0, typed.indexOf(task)).find(step => step.output === input);
        if (!producer || !add(producer)) return false;
      }
      if (task.output) available.add(task.output);
      ordered.push(task);
      return true;
    }
    for (const target of selected) {
      const index = active.indexOf(target);
      if (!add(typed[index])) {
        const fallback = typed.slice(0, index).find(step => step.output && !step.requires.length);
        if (fallback) add(fallback);
      }
    }
    const stages = ['导入', '探究', '制作', '展示'];
    const producers = new Map();
    return ordered.map(task => {
      if (!task.output) return task;
      const preferred = task.output === '同伴反馈' ? '制作' : task.stage || '制作';
      const stage = stages[Math.max(stages.indexOf(preferred), ...task.requires.map(input => stages.indexOf(producers.get(input))))];
      producers.set(task.output, stage);
      return { ...task, stage };
    });
  }

  function sourceTasks(course, commonGrades, courseGrades, reviewed) {
    let cached;
    const key = commonGrades.join(',') + '/' + courseGrades.join(',');
    if (reviewed) {
      cached = reviewedTasks.get(course);
      if (!cached) reviewedTasks.set(course, cached = new Map());
      if (cached.has(key)) return cached.get(key);
    }
    const sourceLessons = reviewed?.source === 'forum' ? course.forumSteps : course.outline?.lessons;
    const lessons = (sourceLessons || []).map((lesson, i) => {
      const details = Array.isArray(lesson) ? { title: lesson[0], grade: lesson[1], activity: lesson[2] } : lesson;
      if (!reviewed) return details;
      const lessonNumber = i + 1;
      const schoolOnly = reviewed.school_only.filter(ref => ref.section === 'lessons' && ref.index === lessonNumber);
      if (schoolOnly.some(ref => !ref.text)) return null;
      const activity = schoolOnly.reduce((value, ref) => value.replaceAll(ref.text, ''), clean(details?.activity)).replace(/^[，、；;。\s]+/, '');
      return { ...details, activity, lesson: lessonNumber };
    });
    const tasks = reviewed ? lessons.filter(Boolean) : [...lessons,
      ...(Array.isArray(course.steps) ? course.steps : [course.steps]),
      ...(Array.isArray(course.practice) ? course.practice : [course.practice])];
    const eligible = [];
    for (const task of tasks) {
      const text = clean(typeof task === 'object' && task ? task.activity : task);
      const titleGrades = taskGrades(task?.title, courseGrades);
      const lessonGrades = taskGrades(task?.grade, courseGrades);
      let segmentGrades = null;
      for (const [index, segment] of taskSegments(text).entries()) {
        const explicitGrades = taskGrades(segment, courseGrades);
        if (explicitGrades) segmentGrades = explicitGrades;
        const tags = [titleGrades, lessonGrades, segmentGrades].filter(Boolean);
        if (tags.every(grades => commonGrades.length && commonGrades.every(grade => grades.includes(grade)))) {
          const text = segment.trim().replace(/。+$/, '');
          if (text && !/^(?:学校|教师(?!核对)|教研组|各校)|按年级(?:建立|开设)|每学期安排/.test(text)) {
            const entry = { text, stage: sourceStage(text), title: clean(task?.title), ...(reviewed ? { lesson: task.lesson } : {}) };
            if (reviewed) Object.defineProperty(entry, 'segment', { value: index });
            eligible.push(entry);
          }
        }
      }
    }
    const active = eligible.filter(task => !/^(?:介绍|了解|听教师|学生报名)/.test(task.text));
    if (cached) cached.set(key, active);
    return active;
  }

  function matchingTasks(course, rule, commonGrades, courseGrades) {
    const pattern = rule[5] || rule[1];
    const active = sourceTasks(course, commonGrades, courseGrades);
    const focus = rule[0];
    const settlement = focus === '财务与理财' && active.find(task => reconciliation.test(task.text) && task.stage === '制作');
    const context = clean(course.name);
    const schedule = (chosen, related = true) => ({ tasks: orderSourceTasks(active, chosen, context), related });
    if (settlement) return schedule([settlement]);

    if (focus === '艺术创作') {
      const revise = active.find(task => standaloneRevision(task.text));
      if (revise) {
        const scheduled = schedule([revise]);
        if (scheduled.tasks.length) return scheduled;
      }
    }
    const related = active.filter(task => pattern.test(task.text) ||
      (focus === '数字素养' && /网络欺凌|核对清单判断.{0,12}新闻/.test(task.text)));
    related.sort((a, b) => Number(pattern.test(b.title)) - Number(pattern.test(a.title)));
    const titled = active.filter(task => pattern.test(task.title));
    const prototype = focus === '科技制作' && active.find(task => prototypeWork.test(task.text) && task.stage === '制作');
    const match = prototype || related.find(task => task.stage === '探究' || task.stage === '制作') || related[0] ||
      titled.find(task => task.stage === '探究' || task.stage === '制作') || titled[0];
    if (!match) {
      const fallback = active.find(task => task.stage === '探究' || task.stage === '制作') || active[0];
      return schedule(fallback ? [fallback] : [], false);
    }
    if (artifactAction(match, context)?.requires.length) return schedule([match]);
    const collection = !(creation.test(match.text) && revision.test(match.text)) &&
      (match.stage === '制作' || match.stage === '展示') &&
      active.find(task => task.stage === '探究');
    if (collection && (prototype || match.stage === '展示' || /讲一个.{0,4}故事/.test(match.text))) return schedule([collection, match]);
    return schedule([collection || match]);
  }

  function complementPlan(entries, handoff, gradeNote) {
    const { rule, from, to, producer, processor } = handoff;
    const source = entries[from].course;
    const target = entries[to].course;
    const chain = rule.input + ' → ' + rule.output;
    const quote = course => '《' + clean(course.name) + '》';
    const roles = producer.map((task, i) => {
      const output = i === producer.length - 1 && !task.output ? rule.input : task.output || '准备记录';
      return { id: source.id, text: quote(source) + '：' + task.text + '；交付' + output + '。', output, requires: task.requires || [] };
    });
    const last = roles.at(-1);
    if (last.output !== rule.input) {
      roles.push({ id: source.id, text: quote(source) + '：整理「' + last.output + '」以供下一组核对；交付' + rule.input + '。',
        output: rule.input, requires: [last.output] });
    }
    const preparations = processor.slice(0, -1).map(task => ({
      id: target.id, text: quote(target) + '：' + task.text + '；交付' + (task.output || '准备记录') + '。',
      output: task.output || '准备记录', requires: task.requires || []
    }));
    const processing = processor.at(-1);
    const phases = [
      { title: '导入', hours: 1, task: '双方约定「' + rule.input + '」需包含的内容和交接形式。', roles: [] },
      { title: '探究', hours: Math.max(1, roles.length), task: '先按原课活动完成「' + rule.input + '」，核对后交给加工组。', roles },
      { title: '制作', hours: Math.max(1, processor.length), task: '收到「' + rule.input + '」后再开始加工。', roles: preparations.concat({
        id: target.id, text: quote(target) + '：接收「' + rule.input + '」' + rule.action + '（来源课次做法：' +
          processing.text + '）；交付' + rule.output + '。', output: rule.output, requires: processing.requires || [], requiresInput: [rule.input]
      }) },
      { title: '展示', hours: 1, task: '展示「' + rule.output + '」，对照原始材料指出一处可以核对的内容。', roles: [] }
    ];
    validatePlanEvidence(phases);
    return {
      names: [chain, '从' + rule.input + '到' + rule.output, '可核对的' + rule.output],
      drivingQuestion: '怎样利用「' + rule.input + '」制作「' + rule.output + '」，让同伴能对照原始材料核对？',
      connection: annotations.label + '。互补衔接：' + quote(source) + '交付「' + rule.input + '」，' +
        quote(target) + (rule.skill ? '运用「' + rule.skill + '」' : '') + '加工为「' + rule.output + '」。',
      phases, hours: phases.reduce((sum, phase) => sum + phase.hours, 0), product: rule.output, productComponents: [rule.output], gradeNote
    };
  }

  function validatePlanEvidence(phases) {
    const courseEvidence = new Map();
    const evidenceReady = new Set();
    for (const phase of phases) {
      const earlierPhases = new Set(evidenceReady);
      for (const role of phase.roles) {
        if (!courseEvidence.has(role.id)) courseEvidence.set(role.id, new Set());
        const outputs = courseEvidence.get(role.id);
        if (!role.requires.every(input => outputs.has(input)) ||
            !(role.requiresInput || []).every(input => earlierPhases.has(input))) throw new Error('Fusion task is missing a prerequisite');
        outputs.add(role.output);
        if (phase.title !== '展示') evidenceReady.add(role.output);
      }
      for (const step of phase.steps || []) {
        if (!step.requires.every(input => evidenceReady.has(input))) throw new Error('Fusion production is missing a prerequisite');
        evidenceReady.add(step.output);
      }
    }
  }

  function buildCandidatePlan(courses) {
    if (courses.length < 2) return null;
    const entries = courses.map(course => ({ course, features: extract(course) }));
    const grade = sharedGrade(entries.map(entry => entry.features));
    const reviewed = reviewedEvidence(entries, grade);
    const common = reviewed ? reviewed.shared[0] : sharedTopics(entries)[0];
    const handoff = reviewed?.handoff;
    const evidence = handoff || (reviewed && common);
    const prototypeOwner = reviewed ? (common?.selected.findIndex(tasks => tasks.some(task => task.output === '机电原型')) ?? -1) : -1;
    const reviewedBudget = common?.name === '预算与交易' && common.selected?.some(tasks =>
      tasks.some(task => reconciliation.test(task.text))) && common.selected.some(tasks =>
      tasks.some(task => /预算内选购|调整方案并说明取舍/.test(task.text)));
    const rule = common && (reviewed ? (prototypeOwner >= 0 ?
      ['科技制作', null, '怎样比较试验条件并调试可用的原型', combinedProduct('与', '可试用原型', '迭代记录'), '先记录哪些条件对原型表现有影响'] :
      reviewedBudget ? themes.find(theme => theme[0] === '财务与理财') :
      [common.name, null, '怎样用两门课的实际课次对照「' + common.name + '」', common.name + '课次对照记录', '用各来源完成的活动说明哪些做法可以相互核对']) :
      themes.find(theme => theme[0] === common.name));
    const courseName = course => clean(course.name) || clean(course.id);
    const { known: featuredGrades, grades: commonGrades, eligible } = grade;
    const sourceGrades = entries.map(({course, features}, i) => '《' + courseName(course) + '》：' +
      (features.gradeConflict ? '目录与纲要不一致' :
        (evidence?.sourceGrades?.[i] || features.grades).map(gradeLabel).join('、') || '待核对')).join('；');
    const gradeNote = entries.some(entry => entry.features.gradeConflict)
      ? '课程目录与纲要的年级信息不一致，不建议合班授课。' + sourceGrades + '。'
      : featuredGrades.length >= 2 && !commonGrades.length
      ? '来源课程没有共同适用年级，不建议合班授课。' + sourceGrades + '。'
      : commonGrades.length
        ? (featuredGrades.length === entries.length ? '共同适用年级：' : '已标明年级的来源可从这些年级试行：') +
          commonGrades.map(gradeLabel).join('、') + (featuredGrades.length !== entries.length ? '；其余来源请先核对年级。' : '。')
        : '来源课程的适用年级未明确，开课前请按本校学生基础调整。';
    const evidenceGradeNote = !evidence ? gradeNote : evidence.grades.length ?
      '共同适用年级：' + evidence.grades.map(gradeLabel).join('、') + '。' :
      '跨年级协作：来源课次没有共同适用年级，各年级分别完成自己的课次，不建议合班授课。' + sourceGrades + '。';
    if (handoff) return complementPlan(entries, handoff, evidenceGradeNote);
    if ((!reviewed && annotations) || !rule || (!reviewed && !eligible)) return {
      names: [], gradeNote, manual: true,
      connection: !reviewed && annotations ? unannotatedMessage :
        !rule ? '这几门课没有找到可靠的共同主题，不建议直接融合。' : '这几门课有共同主题，但年级不支持直接合班，不建议直接融合。'
    };
    const focus = rule[0];
    const product = rule[3].name ?? rule[3];
    const components = rule[3].components ?? [product];
    const phases = [
      { title: '导入', hours: 1, task: '公布驱动问题和成果要求，先看一个校园实例。每组认领一个能在学校验证的小问题。', roles: [] },
      { title: '探究', hours: 1, task: rule[4] + '；每组挑出一条能回答小问题的证据。', roles: [] },
      { title: '制作', hours: 1, task: '', roles: [] },
      { title: '展示', hours: 1, task: '展示「' + product + '」，说明用了哪些证据、做过什么修改。收集观众一个问题和一项改进建议。', roles: [] }
    ];
    const load = [0, 0, 0, 0];
    const productionInputs = new Set();
    const themeOwners = new Set();
    const ledgerOwners = new Set();
    entries.forEach(({ course, features }, index) => {
      const candidates = features.activities.slice(0, 2).map(name => activities.find(a => a[0] === name));
      const activity = candidates.find(a => !phases.find(p => p.title === a[2]).roles.length) || candidates[0];
      const [stage, roleTask, output] = features.contribution || [
        activity ? activity[2] : '探究',
        activity ? activity[3] : '选取一个可在本校重做的环节，记录过程与一项发现',
        activity ? (activity[5] && features.products.find(product => activity[5].test(product))) || activity[4] : '来源证据卡'
      ];
      const canQuote = !features.contribution && !features.themes.some(theme => ['情绪与心理', '同伴沟通', '家庭教育'].includes(theme.name));
      const selected = reviewed ? { tasks: common.selected[index], related: true } : canQuote ? matchingTasks(course, rule, commonGrades, features.grades) : { tasks: [], related: true };
      const sourceTasks = selected.tasks;
      if (selected.related) themeOwners.add(course.id);
      const sourceOutputs = { 探究: '观察或调查记录', 制作: '整理或试作记录', 展示: '展示与反馈记录' };
      const evidenceOutput = task => {
        if (focus === '财务与理财' && reconciliation.test(task.text) && task.stage === '制作') return '销售对账记录';
        if (/(?:绘制|制作|画出)[^，。]{0,10}(?:统计图|对比图)/.test(task.text)) return '对比图表';
        if (/讲一个.{0,4}故事/.test(task.text)) return '短故事';
        if (/(?:完成|捏出|制作|塑造)[^，。]{0,12}(?:泥塑|陶泥|泥偶)/.test(task.text) && task.stage === '制作') return '泥塑小样';
        if (['厨房与食材', '食物与营养'].includes(focus) && /切片|煎制|去皮|切块|拌匀|蒸熟/.test(task.text)) return '食材处理与配方记录';
        if (/(?:设计|搭建|制作|组装)[^，。]{0,16}模型/.test(task.text) && task.stage === '制作') return '模型';
        if (/^(?:搭建|组装).*(?:测试|试用)/.test(task.text)) return '样件或原型';
        if (focus === '科技制作' && prototypeWork.test(task.text) && task.stage === '制作') return '样件或原型';
        return sourceOutputs[task.stage] || '活动要点';
      };
      const roles = sourceTasks.length ? sourceTasks.map(task => ({
        stage: task.stage || stage, task: task.text,
        output: reviewedBudget && reconciliation.test(task.text) && task.stage === '制作' ?
          '销售对账记录' : task.output || evidenceOutput(task), requires: task.requires || []
      })) : [{ stage, task: roleTask, output }];
      roles.forEach(role => {
        const pos = phases.findIndex(p => p.title === role.stage);
        if (pos < 3 && (focus !== '财务与理财' || selected.related)) productionInputs.add(role.output);
        if (role.output === '销售对账记录') ledgerOwners.add(course.id);
        phases[pos].roles.push({
          id: course.id,
          text: '《' + courseName(course) + '》：' + role.task + '；交付' + role.output + '。',
          requires: role.requires || [], output: role.output
        });
        load[pos] += features.hours >= 6 ? 2 : 1;
      });
    });
    const inputs = [...productionInputs].join('、') || '探究阶段的证据';
    const ownerIds = unique([2, 1, 0].flatMap(i => phases[i].roles.map(role => role.id)).concat(courses.map(course => course.id)));
    const eligibleOwners = focus === '财务与理财' ? ownerIds.filter(id => themeOwners.has(id)) : ownerIds;
    const assignments = components.flatMap((component, i) => {
      const owners = eligibleOwners.length ? eligibleOwners : ownerIds;
      const ledgerOwner = owners.find(id => ledgerOwners.has(id));
      const ownerId = prototypeOwner >= 0 ? courses[prototypeOwner].id : component === '收支记录表' && ledgerOwner ? ledgerOwner :
        component === '预算方案' && ledgerOwner ? owners.find(id => id !== ledgerOwner) || ledgerOwner : owners[i % owners.length];
      const owner = courses.find(course => course.id === ownerId);
      const group = '《' + courseName(owner) + '》组';
      if (component === '迭代记录') return [
        { text: '请同伴按约定标准试用原型，记下表现、问题和建议', requires: ['可试用原型'], output: '首次试用记录' },
        { text: group + '依据首次试用记录，选择一个可验证的改动并完成修改', requires: ['首次试用记录'], output: '修改后的原型' },
        { text: '请同伴用同一标准复测修改后的原型，记录表现', requires: ['修改后的原型'], output: '复测结果' },
        { text: group + '对照试用前后的结果，把改动及效果写入记录，制作「迭代记录」', requires: ['首次试用记录', '复测结果'], output: component }
      ];
      const action = component === '数据看板' ? '把可比较的数据绘制成统计图，制作' :
        component === '建议卡' ? '根据证据写出一条建议，制作' :
        component === '收支记录表' && ledgerOwner ? '汇总销售金额、佣金与结算金额，制作' : '制作';
      return [{ text: group + action + '「' + component + '」',
        requires: component === '收支记录表' && ledgerOwner ? ['销售对账记录'] : [...productionInputs], output: component }];
    });
    const comparison = '每组在成品中标明自己的材料用于哪一处、能证明什么；用另一组的做法复核其中一项结论。';
    phases[2].steps = assignments;
    phases[2].task = '先完成本阶段分工，再将「' + inputs + '」用于完成「' + product + '」：' +
      assignments.map(step => step.text).join('；') + '。' + comparison +
      (components.includes('迭代记录') ? '' : '请同伴试读或试用一次，再据反馈修改。');
    if (entries.some(entry => entry.features.themes.some(theme => ['情绪与心理', '同伴沟通', '家庭教育'].includes(theme.name)))) {
      phases[3].task += ' 涉及情绪和心理的材料请使用虚构情境，不展示个人经历或隐私。';
    }
    validatePlanEvidence(phases);
    phases.forEach((phase, i) => { phase.hours = Math.max(1, load[i]) + (i === 2 && load[i] ? 1 : 0); });
    const materials = [...productionInputs].slice(0, 2).join('与');
    const names = unique([materials && focus + '｜' + materials + '实践', focus + '｜' + product, product + '：同伴试做']).filter(Boolean);
    const drivingQuestion = rule[2] + '？' + (materials ? '怎样用' + materials + '支持成果中的一项结论？' : '');
    return {
      names, drivingQuestion, phases, hours: phases.reduce((sum, p) => sum + p.hours, 0), product, productComponents: components, gradeNote: evidenceGradeNote,
      connection: (reviewed ? annotations.label + '。' : '') + '以「' + (reviewed ? common.name : focus) + '」为共同主题，将各组的材料用于「' + product + '」。'
    };
  }

  const noReviewedPartner = '暂无审过的搭配，可手动组合';
  const noReviewedCombination = '伙伴表里没有这组搭配，暂不建议直接融合，不生成自动方案。可换用已审搭配，或手动组合。';

  function pairRecordErrors(record, byId) {
    if (!record || !Array.isArray(record.roles) || record.roles.length !== 2 ||
        new Set(record.roles.map(role => role?.id)).size !== 2) return ['Exactly two distinct course IDs required'];
    const errors = [];
    if (!Array.isArray(record.grades) || !record.grades.length ||
        record.grades.some((grade, index) => !Number.isInteger(grade) || grade < 0 || grade > 12 ||
          (index > 0 && grade <= record.grades[index - 1]))) return ['Grades must be nonempty, unique, sorted and valid'];
    if (![record.task, record.product].every(value => typeof value === 'string' && value.trim())) errors.push('Task and product required');
    if (record.phaseTasks !== undefined && (!record.phaseTasks ||
        !['intro', 'inquiry', 'showcase'].every(key => typeof record.phaseTasks[key] === 'string' && record.phaseTasks[key].trim()))) {
      errors.push('Authored introduction, inquiry and showcase tasks required together');
    }
    for (const {id, source = 'outline', lesson, quote, work, additionalLessons = [], lessonMinutes} of record.roles) {
      const course = byId.get(id);
      const tag = annotations?.items?.[id];
      if (!course || !tag || removedIds.has(id)) {
        errors.push(id + ': unknown or unannotated course');
        continue;
      }
      const activity = lessonActivity(course, source, lesson);
      if ((tag.source || 'outline') !== source || !Number.isInteger(lesson) || lesson < 1 || typeof activity !== 'string') {
        errors.push(id + ': invalid source lesson');
        continue;
      }
      const features = extract(course);
      if (features.gradeConflict || record.grades.some(grade => !features.grades.includes(grade)) ||
          typeof quote !== 'string' || !quote.trim() || !activity.includes(quote) ||
          !quoteTasks(course, tag, sourceTasks(course, record.grades, features.grades, tag), lesson, clean(quote)).length) {
        errors.push(id + ': quote is not eligible student evidence at the cited lesson and grades');
      }
      if (typeof work !== 'string' || !work.trim()) errors.push(id + ': student role required');
      if (!Array.isArray(additionalLessons) ||
          new Set([lesson, ...additionalLessons]).size !== 1 + additionalLessons.length ||
          additionalLessons.some(index => !Number.isInteger(index) || index < 1 ||
            typeof lessonActivity(course, source, index) !== 'string')) {
        errors.push(id + ': invalid additional lessons');
      }
      if (lessonMinutes !== undefined && (!lessonMinutes || typeof lessonMinutes !== 'object' ||
          Array.isArray(lessonMinutes) || !Object.keys(lessonMinutes).length ||
          Object.entries(lessonMinutes).some(([index, minutes]) =>
            ![lesson, ...(Array.isArray(additionalLessons) ? additionalLessons : [])].some(n => String(n) === index) ||
            !Number.isSafeInteger(minutes) || minutes <= 0))) {
        errors.push(id + ': invalid fusion lesson minutes');
      }
    }
    return errors;
  }

  function findReviewedPair(courses) {
    if (!pairs || courses.length !== 2) return null;
    const byId = new Map(courses.map(course => [course.id, course]));
    const record = pairs.items.get(pairs.key(byId.keys()));
    return record && !pairRecordErrors(record, byId).length ? record : null;
  }

  function recommend(anchorId, library, excludedIds = [], limit = 3, selectedIds = [], replacingId = null) {
    if (!pairs || selectedIds.some(id => id !== anchorId)) return [];
    const byId = new Map(library.map(({ course }) => [course.id, course]));
    const anchor = byId.get(anchorId);
    if (!anchor) return [];
    const replacing = byId.get(replacingId);
    const originalGrade = replacing && sharedGrade([extract(anchor), extract(replacing)]);
    const originalGrades = originalGrade?.eligible && originalGrade.known.length === 2 ? originalGrade.grades : [];
    const coreAtGrades = (id, grades) => (annotations?.items?.[id]?.core || [])
      .filter(ref => ref.grades.some(grade => grades.includes(grade))).map(ref => ref.type);
    const excluded = new Set(excludedIds);
    return [...pairs.items.values()].flatMap(record => {
      const ids = record.roles.map(role => role.id);
      const id = ids.includes(anchorId) && ids.find(id => id !== anchorId);
      if (!id || excluded.has(id) || !byId.has(id) || !findReviewedPair([anchor, byId.get(id)])) return [];
      const candidateThemes = coreAtGrades(id, record.grades);
      const anchorThemes = new Set(coreAtGrades(anchorId, record.grades));
      const sharedCount = otherId => new Set(coreAtGrades(otherId, record.grades).filter(theme => candidateThemes.includes(theme))).size;
      const replacementTopics = replacing ? sharedCount(replacingId) : 0;
      const replacementSubject = !!replacing?.subject && replacing.subject === byId.get(id).subject;
      return [{ id, themes: [], reason: record.task, grades: record.grades,
        retainsGrade: record.grades.some(grade => originalGrades.includes(grade)),
        replacementMatch: Number(replacementSubject) * 2 + Number(replacementTopics > 0),
        replacementTopics,
        replacementFocus: replacementTopics / (new Set(candidateThemes).size || 1),
        anchorTopics: sharedCount(anchorId),
        topicFocus: candidateThemes.filter(theme => anchorThemes.has(theme)).length / (candidateThemes.length || 1),
        sameSubject: anchor.subject === byId.get(id).subject }];
    }).sort((a, b) => Number(b.retainsGrade) - Number(a.retainsGrade) ||
      b.replacementMatch - a.replacementMatch || b.replacementTopics - a.replacementTopics ||
      b.replacementFocus - a.replacementFocus || b.anchorTopics - a.anchorTopics ||
      b.topicFocus - a.topicFocus || Number(b.sameSubject) - Number(a.sameSubject) ||
      (a.id < b.id ? -1 : a.id > b.id ? 1 : 0)).slice(0, limit)
      .map(({id, themes, reason, grades}) => ({id, themes, reason, grades}));
  }

  const unspecifiedTime = '原文未注明时长';
  const clockAmount = /^(约)?\s*(\d+(?:\.\d+)?)\s*(分钟|课时|小时|节)$/;
  const cycleTime = /每(?:[一二三四五六七八九十两\d]+)?(?:周|日|天|月|季|学期|学年|年|个模块|学段|个节气)|^(?:(?:课[前后外])?(?:约|持续|跨|各)?[一二三四五六七八九十两\d]+(?:至[一二三四五六七八九十两\d]+)?(?:天|周|个月|学期)|全(?:学年|年)|(?:一个.+|跨)周期)/;
  const explicitTime = /(?:[\d一二三四五六七八九十两半]+(?:\.\d+)?(?:至[\d一二三四五六七八九十两]+)?\s*(?:课时|分钟|小时|节(?!气|课)))|半天|一分半|同一节?课内/;

  function timingSummary(times) {
    times = times.map(time => time.replace(taskGradeTag, '').trim());
    const amounts = times.map(time => clockAmount.exec(time));
    if (amounts.every(Boolean) && amounts.every(amount => amount[3] === amounts[0][3])) {
      return '约 ' + amounts.reduce((sum, amount) => sum + Number(amount[2]), 0) + ' ' + amounts[0][3];
    }
    const known = times.flatMap(time => {
      if (cycleTime.test(time) && !/^每(?:学期|学年|周|月|季)(?:初|中段|末|约?\d+[个人篇本份])/.test(time)) return [time];
      return explicitTime.test(time) ? [time.replace(/(\d)(课时|分钟|小时|节)/g, '$1 $2')] : [];
    });
    if (!known.length) return unspecifiedTime;
    const summary = known.join('；');
    return known.length < times.length ? summary + '；另一门未注明' : summary;
  }

  function reviewedTiming(roles, byId) {
    const slots = roles.flatMap(({id, source, lesson, additionalLessons = [], lessonMinutes = {}}) => {
      const course = byId.get(id);
      const lessons = source === 'forum' ? course.forumSteps : course.outline.lessons;
      return [lesson, ...additionalLessons].sort((a, b) => a - b).map(index => {
        const raw = lessons[index - 1];
        const when = Object.hasOwn(lessonMinutes, index) ? lessonMinutes[index] + '分钟' :
          clean(Array.isArray(raw) ? raw[1] : raw.minutes ?? raw.duration ?? raw.time);
        const time = when.replace(taskGradeTag, '').trim() ? when : '';
        return { time, label: '《' + clean(course.name) + '》第' + index + '课次' };
      });
    });
    return {
      timing: timingSummary(slots.map(({time}) => time)),
      timingDetail: slots.map(({label, time}) => label + '（' + (time || unspecifiedTime) + '）').join('；')
    };
  }

  function planTiming(plan) {
    if (plan.timingDetail) return { summary: plan.timing, detail: plan.timingDetail };
    if (!plan.timing) return { summary: plan.hours ? plan.hours + ' 课时' : unspecifiedTime };
    const slots = [...plan.timing.matchAll(/《[^》]+》第\d+课次（([^）]*)）/g)];
    return { summary: slots.length === 2 ? timingSummary(slots.map(slot => slot[1])) : unspecifiedTime,
      detail: slots.length ? slots.map(slot => slot[0]).join('；') : plan.timing };
  }

  function buildPlan(courses) {
    if (courses.length < 2 || courses.some(course => removedIds.has(course.id))) return null;
    const record = findReviewedPair(courses);
    if (!record) {
      const features = courses.map(extract);
      const grade = sharedGrade(features);
      const gradeNote = !grade.eligible ? (features.some(entry => entry.gradeConflict) ?
        '课程目录与纲要的年级信息不一致，不建议合班授课。' : '来源课程没有共同适用年级，不建议合班授课。') +
        courses.map((course, i) => '《' + clean(course.name) + '》：' +
          (features[i].grades.map(gradeLabel).join('、') || '待核对')).join('；') + '。' : '';
      return { names: [], manual: true, gradeNote,
        connection: courses.some(course => !hasAnnotation(course.id)) ? unannotatedMessage : noReviewedCombination };
    }
    const { task, product, grades, phaseTasks } = record;
    const taskStem = task.trimEnd().replace(/[。！？.!?]+$/, '');
    const drivingQuestion = /[。！？]/.test(taskStem) ?
      '这项共同任务怎样完成：' + taskStem.replace(/[。！？]+/g, '；') + '？' : '怎样' + taskStem + '？';
    const namesById = new Map(courses.map(course => [course.id, clean(course.name) || course.id]));
    const assignment = (id, work) => ({
      id, text: '《' + namesById.get(id) + '》：为完成「' + task + '」，' + work
    });
    const roles = record.roles.map(role => assignment(role.id, role.work));
    roles.push(...record.roles.flatMap(role => role.followUp ? [assignment(role.id, role.followUp)] : []));
    const phases = [
      ...(phaseTasks ? [{ title: '导入', task: phaseTasks.intro, roles: [] },
        { title: '探究', task: phaseTasks.inquiry, roles: [] }] : []),
      { title: '制作', roles, steps: [] },
      ...(phaseTasks ? [{ title: '展示', task: phaseTasks.showcase, roles: [] }] : [])
    ];
    return {
      names: [record.name], drivingQuestion,
      connection: pairs.label + '。共同任务：' + taskStem + '。',
      product, gradeNote: '共同适用年级：' + grades.map(gradeLabel).join('、') + '。',
      phases, ...reviewedTiming(record.roles, new Map(courses.map(course => [course.id, course])))
    };
  }

  let provider = null;
  function setProvider(next) {
    if (next !== null && typeof next !== 'function') throw new TypeError('Expected a fusion provider or null');
    provider = next;
  }
  function generate(courses) {
    const plan = buildPlan(courses);
    return provider && plan && !plan.manual ? provider(courses, () => plan) : plan;
  }

  return { extract, prepare, recommend, buildPlan, generate, setProvider, hasAnnotation, unannotatedMessage,
    noReviewedPartner, noReviewedCombination, planTiming,
    ...(authoring ? { rankCandidates, buildCandidatePlan, pairRecordErrors } : {}) };
});
