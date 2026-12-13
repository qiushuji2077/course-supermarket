(function (root, items) {
  if (typeof module === 'object' && module.exports) module.exports = items;
  else if (root.COURSE_MARKET_FUSION_TAGS) Object.assign(root.COURSE_MARKET_FUSION_TAGS.items, items);
})(typeof window === 'undefined' ? globalThis : window, {
  'YW-021': {
    core: [{ type: '基于观察的说明写作', lesson: 3, grades: [3], text: '先用一种感官写一段，再加入多种感官，独立完成习作' }],
    outputs: [],
    skills: [],
    school_only: [{ section: 'safety', index: 1 }, { section: 'safety', index: 2 }]
  },
  'ZH-069': {
    source: 'forum',
    core: [{ type: '地图与导航', lesson: 3, grades: [4, 5, 6, 7], text: '一人询问、一人描述位置' }],
    outputs: [{ type: '导览地图', lesson: 4, grades: [4, 5, 6, 7], text: '听者独立画图，用原卡查错位' }],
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
