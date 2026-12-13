(function (root, records) {
  if (typeof module === 'object' && module.exports) module.exports = records;
  else root.COURSE_MARKET_FUSION_PAIRS.register(records);
})(typeof window === 'undefined' ? globalThis : window, [
  {
    "name": "河边投诉图文答辩",
    "grades": [
      10
    ],
    "task": "将虚构游客中心投诉的图表与案卷交给高一图文作者，把环保官员的拟回复与一幅有口径的证据图并排，明确回答‘工厂污染是否已经被证明导致游客减少’。只用课堂案卷，不指认真实企业或访客。",
    "product": "一页图文回复，附原图口径、上游水坝异议和待补数据",
    "roles": [
      {
        "id": "SX-144",
        "lesson": 3,
        "quote": "以环保官员身份写回复，指出相关不等于因果、饼图样本的局限，并列出还需要补充的数据",
        "work": "交拟回复、标记过的散点图及访客饼图，并注明水坝资料来自哪张案卷卡。"
      },
      {
        "id": "YW-147",
        "lesson": 4,
        "quote": "把图和文字并排，同伴沿文中引用跳到图的相应条目，作者修正过度概括的标题并用文字回应最强异议",
        "work": "接过案卷，把一幅统计图和拟回复排成一页，注明样本和变量，另用文字回应水坝解释，不让图代替答复。"
      }
    ],
    "phaseTasks": {
      "intro": "读投诉中的‘证明’，先圈出经理实际想解释的变化。",
      "inquiry": "交叉核对散点图、18人访客饼图和上游水坝证据，分别标出哪项可由图读到、哪项仍需水情或时段资料。",
      "showcase": "让同伴从回复中的一个数字回指原图，并指出哪一句回应水坝异议、还缺什么证据。"
    }
  }
]);
