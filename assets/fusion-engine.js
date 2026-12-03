(function (root, createEngine) {
  if (typeof module === 'object' && module.exports) module.exports = createEngine();
  else root.FusionEngine = createEngine();
})(typeof window === 'undefined' ? globalThis : window, function () {
  'use strict';

  const themes = [
    ['情绪与心理', /情绪|心理|同理心|(?:学习|考前|考试|学业)压力|压力(?:调[节适]|管理|来源|应对)|减压|缓解压力|情感表达|自我认识|自我认知|自我接纳|接纳不完美|人际交往|聚光灯效应/, '什么方法能帮助同学识别情绪、表达需要，并在紧张时找到支持', '班级情绪工具箱', '用虚构情境排演不同的回应方式，不收集或展示个人隐私'],
    ['水资源', /水资源|水循环|水质|雨水|污水|节水|河流|湿地|净水|水污染/, '校园里的水从哪里来、到哪里去，哪个环节最值得改进', '校园用水路线图和改进提案', '沿校园用水点记录来源、去向和容易浪费的环节'],
    ['植物生态', /植物|花草|种植|发芽|园艺|农耕|树木|叶片|种子|育秧|插秧|水稻/, '怎样用可重复的观察帮助同学认识和照护校园植物', '校园植物观察图鉴', '为同一植物设置固定观察点，比较不同位置或时段的记录'],
    ['节气与季节', /节气|物候|季节|春分|秋分|夏至|冬至|立春|霜降/, '校园里有哪些变化能帮助同学看懂时令', '校园时令观察册', '把同一天的天气、影长或动植物变化记录在时间轴上'],
    ['城市与社区', /城市|社区|街区|乡土|公共空间|村落|社区服务|交通/, '怎样让一个身边的公共空间更好用，并让使用者理解设计理由', '公共空间改进地图', '标记真实使用场景，并用不含个人信息的记录比较不同需求'],
    ['食物与营养', /食物|饮食|营养|食育|膳食|菜谱|烹饪|食品|早餐|馄饨|饺子|煮鸡蛋|菜肴/, '如何为校园生活设计一份讲得清选择依据的饮食指南', '校园饮食指南', '比较食材标签、季节和来源，不采集同学的健康数据'],
    ['数据与决策', /统计|数据|图表|测量|可视化|抽样|概率|(?:改|调整)(?:程序)?参数|执行次数|效率比较|时间效率/, '怎样收集和呈现证据，让同学能据此作出有理由的选择', '数据看板与建议卡', '先约定统一的记录单位，再比较样本并标记例外'],
    ['传统文化', /非遗|传统文化|民俗|传统节日|剪纸|书法|篆刻|古诗|戏曲|传统工艺|文物/, '怎样让同学看懂一种传统技艺或习俗，并愿意体验它', '传统文化体验展签与示范作品', '比较两个有出处的实例，记录一个要保留的文化细节'],
    ['科技制作', /机器人|编程|传感器|电子|电路|工程|创客|模型|智能|科创|科技|设计制作/, '怎样制作一个能被同学试用的原型，并根据反馈改进', '可试用原型与迭代记录', '列出原型的使用条件，用同一项标准比较改进前后的表现'],
    ['定向与导航', /定向(?:越野|运动|路线)|校园定向|地图朝向|地图符号|点标路线|GPS路径|场地导航/, '哪条路线既容易辨认又适合不同基础的同学，怎样用实地记录说明理由', '分层校园定向路线图与通关卡', '两人一组比较两条备选路线，记录用时、辨认难点和安全通行条件'],
    ['运动与健康', /体能|体育|运动|足球|排球|篮球|乒乓球|羽毛球|跳绳|健身|大课间|赛跑|动作要领|身体姿势|健康/, '怎样让不同基础的同学都能安全参与并看见自己的进步', '分层活动指南', '在安全条件下比较两种难度，用可观察的表现记录差别'],
    ['环境与低碳', /垃圾分类|低碳|环保|环境保护|回收|污染|生态|资源循环/, '校园里哪一个日常行为可以减少浪费，怎样知道改变有用', '校园低碳行动卡', '记录一个场景的现状，再用同样的方式比较一项小改变前后'],
    ['阅读与表达', /阅读|写作|习作|朗读|讲故事|叙事|绘本|文学|诗歌|辞赋|名著|书评|课本剧|辩论|演讲|新闻稿|采访稿/, '怎样让读者从作品中看见一个观点，并能指出支持它的细节', '主题作品册与阅读展签', '比较两份文本或作品，选取支持观点的细节并标明出处'],
    ['艺术创作', /绘画|版画|美术|素描|色彩|合唱|合奏|音乐剧|乐器|戏剧|舞蹈|纪录片|摄影|展映|音乐编创/, '如何用一种艺术形式让观众注意到一个平时容易忽略的细节', '小型主题展演与创作说明', '对比两件作品，记录一种表现手法产生的效果，再尝试变换表达方式'],
    ['数字素养', /数字公民|网络安全|在线安全|个人信息保护|互联网|互联网络|算法|代码|(?:计算机|数字|控制|软件|电路|三维)仿真|仿真(?:系统|软件|程序|平台)|信息检索|媒介素养|数字工具|数字作品/, '怎样借助数字工具解决真实任务，并让使用过程安全、可核对', '数字任务操作卡与示例', '用同一个任务试两种做法，比较步骤、可判断的结果和隐私风险'],
    ['生活劳动', /家务|(?:家庭|居家|生活|场域)劳动|劳动清单|劳动技能|整理书桌|整理收纳|家政|值日|缝纫|竹编|工具使用|清洁|缝补|擦餐桌|擦桌面|扫地|叠被子/, '怎样改进一项每日劳动，让其他同学也能照做并检查结果', '生活劳动操作卡与实做记录', '把一项劳动分解为可观察的步骤，比较两种做法的难点和结果', /家务|(?:家庭|居家|生活|场域)劳动|劳动清单|劳动技能|家政/],
    ['校园自治与协作', /班会|班级公约|自治|小队活动|班级管理|团队合作|志愿服务|服务学习|家校沟通|家庭会议|家风家训|少先队/, '怎样征集不同意见，形成大家愿意试行的一项共同约定', '班级共创约定与试行反馈表', '用匿名意见卡收集需要，比较两项可执行的行动并说明选择标准'],
    ['数学建模与推理', /数学建模|数形结合|几何|数感|运算策略|逻辑推理|周期规律|估算|七巧板|数独|益智游戏|组合问题|负数|绝对值/, '怎样把一个实际问题变成可以比较的数量关系，并用结果作出选择', '问题模型图与决策单', '标出已知量和未知量，比较两种取值的结果并核对单位'],
    ['财务与理财', /财务|储蓄|消费计划|预算|理财|成本核算|零用钱|记账|收支|(?:在线|传统|比较)支付/, '怎样在有限预算内作出有依据的消费或储蓄决定', '预算方案与收支记录表', '比较两种收支情境，记录每笔金额并说明一项取舍', /预算|成本核算|消费计划|储蓄计划|收支分析|(?:在线|传统|比较)支付/],
    ['安全与急救', /急救|心肺复苏|安全实境|应急撤离|应急处置|应急演练|防灾|消防|防溺水|避险|交通安全/, '遇到校园意外时，怎样识别风险、及时求助并清楚传递关键信息', '校园求助情境卡与行动流程图', '用纸面情境比较风险识别和求助顺序，实操仅在有资质教师指导下开展'],
    ['英语与跨文化沟通', /英语剧|英文介绍|英语口语|拼写|英文标识|跨文化|模拟联合国|英文海报|双语导览|异国文化|国际理解/, '怎样让不同语言背景的同伴都能理解同一则校园信息', '双语信息卡与交流示例', '请同伴试读两种表达，记下容易误解的词句并用例子补充'],
    ['生涯与职业探索', /生涯|职业体验|职业规划|职业访谈|职业角色|专业选择|岗位体验/, '怎样用真实的工作任务了解一个岗位，而不只记住职业名称', '职业任务体验卡与访谈纪要', '比较两个岗位的典型任务、所需技能和常见难点，并标明资料来源']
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
  const clean = value => String(value || '').replace(/[（(][^（）()]*?(?:推断|推演)[^（）()]*[）)]/g, '').replace(/推断|推演/g, '').trim();
  const words = value => Array.isArray(value) ? value.flatMap(words).join(' ') : typeof value === 'string' ? value : '';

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
    return {
      themes: ranked(themes, rule => score(rule[1], rule[5])).map(x => ({ name: x.rule[0], score: x.score })),
      activities: ranked(activities).map(x => x.rule[0]),
      products: products.filter(product => (title + intro + tasks).includes(product)),
      contribution: ranked(contributions.map(([pattern, ...rest]) => ['', pattern, ...rest]))[0]?.rule.slice(2) || null,
      grades: gradeBand({ ...course, grade: course.grade || outline.grades }),
      hours: duration ? Number(duration[1]) : 0
    };
  }

  function prepare(courses) {
    return courses.map(course => ({ course, features: extract(course) }));
  }

  function recommend(anchorId, library, excludedIds = [], limit = 3) {
    const anchor = library.find(entry => entry.course.id === anchorId);
    if (!anchor) return [];
    const primaryThemes = anchor.features.themes.filter(theme => theme.score > 1);
    return library.filter(entry => entry !== anchor && !excludedIds.includes(entry.course.id)).map(({ course, features }) => {
      const shared = anchor.features.themes.map(a => {
        const b = features.themes.find(x => a.name === x.name);
        return { name: a.name, strength: b ? a.score + b.score : 0 };
      }).filter(x => x.strength).sort((a, b) => b.strength - a.strength);
      if (!shared.length || (primaryThemes.length && !shared.some(theme => primaryThemes.some(primary => primary.name === theme.name)))) return null;
      const crossSubject = anchor.course.subject && course.subject && anchor.course.subject !== course.subject;
      const sameSubject = anchor.course.subject && anchor.course.subject === course.subject;
      const crossFloor = anchor.course.floor && course.floor && anchor.course.floor !== course.floor;
      const activity = features.activities.slice(0, 2).find(x => !anchor.features.activities.slice(0, 2).includes(x));
      const comparableGrades = anchor.features.grades.length && features.grades.length;
      const sameGrade = intersection(anchor.features.grades, features.grades).length > 0;
      const themes = shared.slice(0, 2).map(x => x.name);
      const details = [crossSubject ? '跨学科：' + [clean(anchor.course.subject), clean(course.subject)].join(' × ') : crossFloor ? '跨楼层' : '',
        activity ? '补充' + activity : '', comparableGrades && !sameGrade ? '适用年级不同' : ''].filter(Boolean);
      const reason = ['共同主题：' + themes.join('、'), ...details].join(' · ');
      return { id: course.id, themes, details, reason, score: 3 * shared[0].strength + (shared[1] ? shared[1].strength : 0) +
        (crossSubject ? 6 : sameSubject ? -12 : 0) + (crossFloor ? 3 : 0) + (activity ? 4 : 0) + (sameGrade ? 5 : comparableGrades ? -18 : 0) };
    }).filter(Boolean).sort((a, b) => b.score - a.score || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0)).slice(0, limit);
  }

  function gradeLabel(n) {
    if (n === 0) return '学前';
    if (n > 9) return '高' + levels[n - 10];
    return levels[n - 1] + '年级';
  }

  function taskGrades(text, courseGrades) {
    const tag = /^(?:[（(])?((?:小学|初中|高中)?(?:(?:低|中高|中|高)年(?:级|段)|(?:[一二三四五六七八九十\d]+(?:年级)?[、至到—－-])*[一二三四五六七八九十\d]+年级)|(?:初|高)[一二三](?:至(?:初|高)[一二三])?)/.exec(clean(text));
    if (!tag) return [];
    let grade = tag[1].replace(/([一二三四五六七八九])(?=[一二三四五六七八九])/g, '$1、');
    if (/^(?:低|中高|中|高)年(?:级|段)$/.test(grade) && courseGrades.length && courseGrades.every(n => n >= 1 && n <= 6)) {
      grade = '小学' + grade;
    }
    return gradeBand({ grade: grade.split('、').map(part => /^[一二三四五六七八九十\d]+$/.test(part) ? part + '年级' : part).join('、').replace('年段', '年级') });
  }

  function sourceStage(task) {
    const action = /称重|监测|观察|调查|样线行走|采集|收集|访谈|测量|记录看到|整理|分析|统计|计算|设计|制作|修改|调整.{0,4}参数|数出|绘制|编写/.exec(task);
    if (action) {
      return /^(?:称重|监测|观察|调查|样线行走|采集|收集|访谈|测量|记录看到)$/.test(action[0]) ? '探究' : '制作';
    }
    return /上传|汇报|发表|分享|推介|发布|展示/.test(task) ? '展示' : '';
  }

  function matchingTasks(course, rule, commonGrades, courseGrades) {
    const pattern = rule[5] || rule[1];
    const lessons = (course.outline?.lessons || []).map(lesson => Array.isArray(lesson)
      ? { title: lesson[0], activity: lesson[2] } : lesson);
    const titled = lessons.filter(lesson => pattern.test(clean(lesson.title)));
    const tasks = [...titled, ...lessons,
      ...(Array.isArray(course.steps) ? course.steps : [course.steps]),
      ...(Array.isArray(course.practice) ? course.practice : [course.practice])];
    const eligible = [];
    for (const task of tasks) {
      const text = clean(typeof task === 'object' && task ? task.activity : task);
      const titleGrades = taskGrades(task?.title, courseGrades);
      let segmentGrades = [];
      for (const segment of text.split(/[；;\n]|[，,](?=(?:小学)?(?:低|中高|中|高)年[级段]|[一二三四五六七八九]+年级)/)) {
        const explicitGrades = taskGrades(segment, courseGrades);
        if (explicitGrades.length) segmentGrades = explicitGrades;
        const tags = [titleGrades, segmentGrades].filter(grades => grades.length);
        if (tags.every(grades => commonGrades.length && commonGrades.every(grade => grades.includes(grade)))) {
          const text = segment.trim().replace(/。+$/, '');
          if (text) eligible.push({ text, stage: sourceStage(text) });
        }
      }
    }
    const match = eligible.find(task => pattern.test(task.text));
    if (!match) return [];
    const collection = (match.stage === '制作' || match.stage === '展示') &&
      eligible.find(task => task.stage === '探究');
    if (collection && match.stage === '展示') return [collection, match];
    return [collection || match];
  }

  function buildPlan(courses) {
    if (courses.length < 2) return null;
    const entries = prepare(courses);
    const rankedThemes = themes.map(([name], i) => {
      const matches = entries.map(x => x.features.themes.find(t => t.name === name)).filter(Boolean);
      return { name, i, count: matches.length, weight: matches.reduce((sum, t) => sum + t.score, 0) };
    }).filter(t => t.count).sort((a, b) => b.count - a.count || b.weight - a.weight || a.i - b.i);
    const common = rankedThemes.find(t => t.count >= 2);
    const primary = common || rankedThemes[0];
    const rule = primary && themes[primary.i];
    const lenses = unique(entries.map(x => clean(x.course.subject)).filter(Boolean)).slice(0, 3).join(' × ') || '多学科';
    const focus = rule ? rule[0] : lenses;
    const product = rule ? rule[3] : '可试用的班级主题作品与证据卡';
    const drivingQuestion = (rule ? rule[2] : '怎样把不同课程的发现用到同一个校园问题上，并做出同学能够试用的作品') + '？';
    const names = unique([
      focus + '｜' + product,
      lenses + '：' + focus + '行动课',
      '校园' + focus + '项目：从发现到分享'
    ]);
    const featuredGrades = entries.map(x => x.features.grades).filter(grades => grades.length);
    const commonGrades = featuredGrades.reduce((a, b) => intersection(a, b), featuredGrades[0] || []);
    const gradeNote = featuredGrades.length >= 2 && !commonGrades.length
      ? '来源课程没有共同适用年级。建议按年段分组：基础组完成观察和记录，进阶组负责解释和改进，共用一份成果模板。'
      : commonGrades.length
        ? (featuredGrades.length === entries.length ? '共同适用年级：' : '已标明年级的来源可从这些年级试行：') +
          commonGrades.map(gradeLabel).join('、') + (featuredGrades.length !== entries.length ? '；其余来源请先核对年级。' : '。')
        : '来源课程的适用年级未明确，开课前请按本校学生基础调整。';
    const phases = [
      { title: '导入', hours: 1, task: '公布驱动问题和成果要求，先看一个校园实例。每组认领一个能在学校验证的小问题。', roles: [] },
      { title: '探究', hours: 1, task: (rule ? rule[4] : '从选定的校园情境收集可比较的记录') + '；每组挑出一条能回答小问题的证据。', roles: [] },
      { title: '制作', hours: 1, task: '', roles: [] },
      { title: '展示', hours: 1, task: '展示「' + product + '」，说明用了哪些证据、做过什么修改。收集观众一个问题和一项改进建议。', roles: [] }
    ];
    const load = [0, 0, 0, 0];
    const productionInputs = new Set();
    entries.forEach(({ course, features }) => {
      const candidates = features.activities.slice(0, 2).map(name => activities.find(a => a[0] === name));
      const activity = candidates.find(a => !phases.find(p => p.title === a[2]).roles.length) || candidates[0];
      const [stage, roleTask, output] = features.contribution || [
        activity ? activity[2] : '探究',
        activity ? activity[3] : '选取一个可在本校重做的环节，记录过程与一项发现',
        activity ? (activity[5] && features.products.find(product => activity[5].test(product))) || activity[4] : '来源证据卡'
      ];
      const courseTheme = features.themes[0];
      const sourceTasks = common && !features.contribution && features.themes.some(theme => theme.name === focus) &&
        !features.themes.some(theme => theme.name === '情绪与心理') ? matchingTasks(course, rule, commonGrades, features.grades) : [];
      const sourceOutputs = { 探究: '观察或调查记录', 制作: '整理或试作记录', 展示: '展示与反馈记录' };
      const roles = sourceTasks.length ? sourceTasks.map(task => ({
        stage: task.stage || stage, task: task.stage ? task.text : task.text + '；' + roleTask,
        output: task.stage && (task.stage !== stage || (output === '统计图' && !/制图|绘制|做统计图/.test(task.text)))
          ? sourceOutputs[task.stage] : output
      })) : [{ stage, task: roleTask, output }];
      roles.forEach(role => {
        const pos = phases.findIndex(p => p.title === role.stage);
        if (pos < 3) productionInputs.add(role.output);
        phases[pos].roles.push({
          id: course.id,
          text: '《' + (clean(course.name) || clean(course.id)) + '》：' +
            (courseTheme && courseTheme.name !== focus ? '从' + courseTheme.name + '切入，' : '') +
            role.task + '；交付' + role.output + '，标明它怎样支持小组结论。'
        });
        load[pos] += features.hours >= 6 ? 2 : 1;
      });
    });
    const inputs = [...productionInputs].join('、') || '探究阶段的证据';
    const ownerIds = unique([2, 1, 0].flatMap(i => phases[i].roles.map(role => role.id)).concat(courses.map(course => course.id)));
    const assignments = product.split(/[与和]/).map((component, i) => {
      const owner = courses.find(course => course.id === ownerIds[i % ownerIds.length]);
      const action = component === '数据看板' ? '把可比较的数据绘制成统计图，制作' :
        component === '建议卡' ? '根据证据写出一条建议，制作' : '制作';
      return '《' + (clean(owner.name) || clean(owner.id)) + '》组' + action + '「' + component + '」';
    });
    phases[2].task = '先完成本阶段分工，再将「' + inputs + '」用于完成「' + product + '」：' +
      assignments.join('；') + '。请同伴试读或试用一次，再据反馈修改。';
    if (rankedThemes.some(theme => theme.i === 0)) {
      phases[3].task += ' 涉及情绪和心理的材料请使用虚构情境，不展示个人经历或隐私。';
    }
    phases.forEach((phase, i) => { phase.hours = Math.max(1, load[i]) + (i === 2 && load[i] ? 1 : 0); });
    return {
      names, drivingQuestion, phases, hours: phases.reduce((sum, p) => sum + p.hours, 0), product, gradeNote,
      connection: common ? '以「' + focus + '」为共同主题，各门课程交付的证据汇入同一成果。' +
        (common.count < entries.length ? ' 部分来源没有直接主题关联，请明确这些课程能提供的工具或表达方式。' : '')
        : '所选课程没有明确的共同主题，请先选定一个本校情境，再用各门课的不同方法解决同一个问题。'
    };
  }

  let provider = null;
  function setProvider(next) {
    if (next !== null && typeof next !== 'function') throw new TypeError('Expected a fusion provider or null');
    provider = next;
  }
  function generate(courses) {
    return provider ? provider(courses, buildPlan) : buildPlan(courses);
  }

  return { extract, prepare, recommend, buildPlan, generate, setProvider };
});
