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
    },
    rewrite({ fusions = {} }) {
      for (const [key, record] of Object.entries(fusions)) {
        if (rewrittenKeys.has(key)) throw new Error('Duplicate fusion rewrite: ' + key);
        rewrittenKeys.add(key);
        if (record === null) {
          if (!this.items.delete(key)) throw new Error('Unknown fusion removal: ' + key);
        } else {
          if (key !== this.key(record.roles.map(role => role.id))) throw new Error('Wrong fusion key: ' + key);
          this.items.set(key, record);
        }
      }
    }
  };
  const rewrittenKeys = new Set();
  if (typeof module === 'object' && module.exports) {
    const fs = require('node:fs');
    const path = require('node:path');
    for (const file of fs.readdirSync(path.join(__dirname, 'fusion-pairs')).filter(name => /^(?:batch-\d+|pairs-(?:0[1-9]|[1-9]\d))\.js$/.test(name)).sort()) {
      data.register(require('./fusion-pairs/' + file));
    }
    for (const batch of require('./catalog-overrides.js').batches) data.rewrite(batch);
    module.exports = data;
  } else root.COURSE_MARKET_FUSION_PAIRS = data;
})(typeof window === 'undefined' ? globalThis : window);
