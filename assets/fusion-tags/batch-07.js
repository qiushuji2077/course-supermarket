(function (root, items) {
  if (typeof module === 'object' && module.exports) module.exports = items;
  else if (root.COURSE_MARKET_FUSION_TAGS) Object.assign(root.COURSE_MARKET_FUSION_TAGS.items, items);
})(typeof window === 'undefined' ? globalThis : window, {
  'DY-005': {
    core: [{ type: '公共参与', lesson: 3, grades: [9, 10, 11, 12], text: '新团员参与策划一次主题团日活动' }],
    outputs: [],
    skills: [],
    school_only: [{ section: 'safety', index: 1 }, { section: 'safety', index: 2 }]
  },
  'DY-049': {
    core: [{ type: '人际沟通', lesson: 2, grades: [7], text: '每人介绍姓名和一项爱好或特长' }],
    outputs: [],
    skills: [],
    school_only: []
  },
  'ZH-006': {
    core: [{ type: '学习与时间管理', lesson: 5, grades: [7, 8, 9], text: '学生完成复习并自测' }],
    outputs: [],
    skills: [],
    school_only: [{ section: 'lessons', index: 4 }, { section: 'safety', index: 1 }]
  },
  'SX-025': {
    core: [{ type: '学习与时间管理', lesson: 1, grades: [3, 4, 5, 6], text: '尝试解决新课的核心问题，写下不懂的地方' },
      { type: '数学推理与表达', lesson: 2, grades: [3, 4, 5, 6], text: '小组交流探究单，选代表汇报不同做法' }],
    outputs: [],
    skills: [],
    school_only: [{ section: 'lessons', index: 2, text: '教师针对共同疑问讲解' }]
  },
  'YW-021': {
    core: [{ type: '基于观察的说明写作', lesson: 3, grades: [3], text: '先用一种感官写一段，再加入多种感官，独立完成习作' }],
    outputs: [],
    skills: [],
    school_only: [{ section: 'safety', index: 1 }, { section: 'safety', index: 2 }]
  },
  'ZH-069': {
    source: 'forum',
    core: [{ type: '双语说明', lesson: 3, grades: [4, 5, 6, 7], text: '将一个中国校园活动做成简易双语介绍卡' }],
    outputs: [],
    skills: [],
    school_only: [{ section: 'safety', index: 1 }, { section: 'safety', index: 2 }]
  },
  'KX-114': {
    core: [{ type: '统计与抽样', lesson: 2, grades: [11], text: '用单位分别标记同一河池的生物量和生产力' },
      { type: '统计与抽样', lesson: 3, grades: [11], text: '把图中的同向变化与已经证明因果分开表述' }],
    outputs: [{ type: '统计图', lesson: 2, grades: [11], text: '比较营养级图的形状' }],
    skills: [],
    school_only: [{ section: 'safety', index: 1 }]
  }
});
