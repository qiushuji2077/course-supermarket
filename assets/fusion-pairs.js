(function (root) {
  const data = {
    label: '课程融合建议 · 未经原校确认',
    items: new Map(),
    key: ids => [...ids].sort().join('/'),
    register(records) {
      for (const record of records) {
        const key = this.key(record.roles.map(role => role.id));
        if (this.items.has(key)) throw new Error('Duplicate fusion pair: ' + key);
        this.items.set(key, record);
      }
    }
  };
  if (typeof module === 'object' && module.exports) {
    const fs = require('node:fs');
    const path = require('node:path');
    for (const file of fs.readdirSync(path.join(__dirname, 'fusion-pairs')).filter(name => /^(?:batch-\d+|pairs-(?:0[1-9]|[1-9]\d))\.js$/.test(name)).sort()) {
      data.register(require('./fusion-pairs/' + file));
    }
    module.exports = data;
  } else root.COURSE_MARKET_FUSION_PAIRS = data;
})(typeof window === 'undefined' ? globalThis : window);
