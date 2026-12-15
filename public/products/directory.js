// Pure catalog helpers shared by the static site and its Node tests.
(() => {
  'use strict';
  const groups = ['全部', 'AI 助手', '电商运营', '开发工具', '模型服务', '创意与学习', '数据研究', '基础设施', '其他'];
  const pageSize = 12;
  const maxCompare = 3;
  const aliases = {
    chat2api: '接口 接入 开发 API 网关 节点 语音',
    qnbot: '千牛 淘宝 接待 店铺客服 店铺经营 知识库 企业微信 自动回复',
    koshop: '商城 网上商店 店铺客服 店铺经营 电商 商品 发货',
    GPTWork: '浏览器 扩展 插件 日常办公',
    sumeme: '办公 笔记 日常办公',
    GPTAuto: '自动化 开发协作 测试 CI 发布',
    ADOB: '开发协作 自动化'
  };
  const normalize = text => text.normalize('NFKC').trim().toLowerCase();
  const compact = text => normalize(text).replace(/[-_ .]+/g, '');
  function makeCatalog(items) {
    const byName = new Map(items.map(p => [p.name, p]));
    const index = items.map(p => ({
      item: p, name: normalize(p.name), short: compact(p.name),
      text: normalize([p.name, p.group, p.summary, p.kind, p.audience, p.format,
        ...(p.features || []), p.fork && 'fork', aliases[p.name]].filter(Boolean).join(' '))
    }));
    function names(input) {
      if (!Array.isArray(input)) return [];
      return [...new Set(input.filter(name => byName.has(name)))];
    }
    function readFilters(hash) {
      const params = new URLSearchParams(hash.split('?')[1] || '');
      const group = params.get('group');
      const limit = Number(params.get('limit'));
      return {
        group: groups.includes(group) ? group : groups[0],
        query: (params.get('q') || '').slice(0, 120),
        original: params.get('original') === '1',
        saved: params.get('saved') === '1',
        order: ['az', 'za'].includes(params.get('order')) ? params.get('order') : 'best',
        limit: Number.isInteger(limit) && limit >= pageSize ? Math.min(items.length, limit) : pageSize
      };
    }
    function matches(filters, favorites) {
      const input = normalize(filters.query);
      const terms = input.split(/\s+/).filter(Boolean);
      const nameQuery = compact(input);
      const hits = index.filter(({item, text, short}) =>
        (filters.group === groups[0] || item.group === filters.group)
        && (!filters.original || !item.fork)
        && (!filters.saved || favorites.has(item.name))
        && terms.every(word => text.includes(word) || (compact(word) && short.includes(compact(word))))
      );
      if (filters.order !== 'best') {
        const direction = filters.order === 'az' ? 1 : -1;
        hits.sort((a,b) => direction * a.name.localeCompare(b.name, 'en', {numeric:true}));
      } else if (input) {
        const score = row => row.name === input ? 0 : row.short === nameQuery ? 1 :
          row.name.startsWith(input) ? 2 : row.name.includes(input) ? 3 : 4;
        hits.sort((a,b) => score(a) - score(b));
      }
      return hits.map(hit => hit.item);
    }
    function parseOverlay(hash) {
      if (hash.startsWith('#product/')) {
        let name;
        try { name = decodeURIComponent(hash.slice(9)); } catch { return {invalid:true}; }
        return byName.has(name) ? {item:byName.get(name)} : {invalid:true};
      }
      if (hash.startsWith('#compare?')) {
        const raw = new URLSearchParams(hash.slice(9)).getAll('p');
        const list = names(raw);
        return list.length === raw.length && list.length >= 2 && list.length <= maxCompare ? {list} : {invalid:true};
      }
      return null;
    }
    return {names, matches, readFilters, parseOverlay, byName};
  }
  function directoryHash(filters) {
    const params = new URLSearchParams();
    if (filters.query) params.set('q', filters.query);
    if (filters.group !== groups[0]) params.set('group', filters.group);
    if (filters.original) params.set('original', '1');
    if (filters.saved) params.set('saved', '1');
    if (filters.order !== 'best') params.set('order', filters.order);
    if (filters.limit > pageSize) params.set('limit', filters.limit);
    return '#products' + (params.size ? '?' + params : '');
  }
  const productHash = name => '#product/' + encodeURIComponent(name);
  const compareHash = list => '#compare?' + new URLSearchParams(list.map(name => ['p', name]));
  globalThis.numbotDirectory = {groups, pageSize, maxCompare, makeCatalog, directoryHash, productHash, compareHash};
})();
