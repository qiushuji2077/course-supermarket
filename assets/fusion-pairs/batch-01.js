(function (root, records) {
  if (typeof module === 'object' && module.exports) module.exports = records;
  else root.COURSE_MARKET_FUSION_PAIRS.register(records);
})(typeof window === 'undefined' ? globalThis : window, [
  {
    name: "菜园英文植物标识",
    grades: [6],
    task: '用种植观察日记里的作物高度、颜色和叶片记录编写英文植物标识，帮助参观者辨认种植地的作物',
    product: '有观察记录可核对的英文植物标识',
    roles: [
      { id: 'YW-026', lesson: 1, quote: '连续观察种植地作物，记录高度、颜色、叶片等变化',
        work: '沿用作物观察记录，选一株双方能辨认的作物，摘出有日期的高度、颜色和叶片特征，交给标识组。' },
      { id: 'YY-016', lesson: 2, quote: '提取名称、特征、照料方法，按模板起草标识',
        work: '收到观察记录后，按植物标识模板核对名称和可见特征，用英文写出能在现场指认的特征，不补写没有证据的照料方法。' }
    ]
  },
  {
    name: "纸桥承重试验展台",
    grades: [4],
    task: '把桥梁力学课的不同形状纸桥承重试验做成科学市集展台，让参观者先预测再核对形状和承重结果',
    product: '纸桥承重展台说明与预测核对卡',
    roles: [
      { id: 'KX-004', lesson: 2, quote: '测试不同形状纸桥的承重',
        work: '沿用纸桥承重对比，记录不同形状和测试结果，把样件及记录交给展台组。' },
      { id: 'KX-066', source: 'forum', lesson: 1, quote: '如纸桥形状怎样影响承载',
        work: '依据纸桥样件和承重记录写预测问题与观察提示，邀请来访同学先预测，再对照试验记录解释。' }
      ]
    },
    {
      name: "家乡人物口述史短片",
      grades: [6],
      task: '把记录家乡长辈讲述的口述史微视频剪成带采访、空镜和现场声音的人物短片，供家乡文化数字博物馆展出',
      product: '经受访者同意可展出的家乡人物短片',
      roles: [
        { id: 'ZH-005', lesson: 3, quote: '采访长辈拍口述史微视频',
          work: '选一位愿意参与的家乡长辈，用采访提纲记录一段亲历故事，把获准用于展出的采访片段和故事背景交给剪辑组；不公开学生姓名或家庭住址。' },
        { id: 'YS-011', lesson: 4, quote: '选定一位真实人物，完成拍摄与剪辑',
          work: '沿用同一位受访者的采访素材，补拍能交代故事场景的空镜，剪入适当的现场声音，让观众听清故事；只交付受访者同意公开的版本。' }
      ]
    }
]);
