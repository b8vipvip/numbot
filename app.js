(() => {
  'use strict';
  const products = globalThis.numbotCatalog;
  const $ = selector => document.querySelector(selector);
  const all = selector => [...document.querySelectorAll(selector)];
  const byName = new Map(products.map(item => [item.name, item]));
  const featured = ['chat2api', 'qnbot', 'GPTWork', 'koshop'];
  const groups = ['全部', 'AI 助手', '电商运营', '开发工具', '模型服务', '创意与学习', '数据研究', '基础设施', '其他'];
  const palette = {
    chat2api: ['#47a4ff', '#1454ff'],
    qnbot: ['#25d9b4', '#00a982'],
    GPTWork: ['#ad89ff', '#6940ed'],
    koshop: ['#ffad4c', '#ff641d'],
    'AI 助手': ['#a58bfc', '#7153de'],
    '电商运营': ['#ffab47', '#e86427'],
    '开发工具': ['#51b4f9', '#2562e5'],
    '模型服务': ['#648dfb', '#4157d8'],
    '创意与学习': ['#ff8e96', '#ee567f'],
    '数据研究': ['#32c2b2', '#098a87'],
    '基础设施': ['#6a91ba', '#435c87'],
    '其他': ['#6f8fae', '#3a536d']
  };
  const marks = {
    chat2api: `<path d="M11 26c0-8.5 6.9-15 16-15s16 6.5 16 15-6.9 15-16 15c-2.6 0-5-.4-7.2-1.5L11 42l2.6-8.1A14 14 0 0 1 11 26Z" fill="none" stroke="white" stroke-width="3.1"/>
      <path d="m22.8 21.4-5 4.5 5 4.5m8.4-9 5 4.5-5 4.5" fill="none" stroke="white" stroke-linecap="round" stroke-linejoin="round" stroke-width="2.8"/>`,
    qnbot: `<path d="M14 27c0-8 4.6-14 13-14s13 6 13 14" fill="none" stroke="white" stroke-width="3.3"/>
      <rect x="9" y="24" width="6.5" height="12" rx="3.25" fill="white"/><rect x="38.5" y="24" width="6.5" height="12" rx="3.25" fill="white"/>
      <path fill="white" d="M17 28q0-8 10-8t10 8v3q0 7-9 7l-7 4v-5q-4-1-4-6Z"/>
      <path d="M23.5 27.5v3.2m7-3.2v3.2" stroke="#00b491" stroke-linecap="round" stroke-width="3"/>`,
    GPTWork: `<path d="m10 27 17 10 17-10M10 34l17 10 17-10" fill="none" stroke="white" opacity=".96" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="m10 20 17-10 17 10-17 10Z" fill="white" stroke="white" stroke-width="2.2" stroke-linejoin="round"/>
      <path d="M27 14q0 6 7 6-7 0-7 6 0-6-7-6 7 0 7-6Z" fill="#9468fb"/>`,
    koshop: `<path d="M13 21c.2-2.5 1.8-4 4.5-4h19c2.7 0 4.3 1.5 4.5 4l1.5 16c.3 3.5-1.6 5.5-5 5.5h-21c-3.4 0-5.3-2-5-5.5Z" fill="white"/>
      <path d="M20 19v-2a7 7 0 0 1 14 0v2" fill="none" stroke="white" stroke-width="3.3"/>
      <path d="M20.5 27a6.5 6.5 0 0 0 13 0" fill="none" stroke="#ff792b" stroke-linecap="round" stroke-width="3"/>`
  };
  const github = '<svg class="icon" aria-hidden="true"><use href="#github"/></svg>';
  function icon(item) {
    const [start, end] = palette[item.name] || palette[item.group];
    const initials = item.name.replace(/[^a-z0-9]/gi, '').slice(0, 2).toUpperCase();
    const graphic = marks[item.name] ? `<svg viewBox="0 0 54 54">${marks[item.name]}</svg>` : initials;
    return `<span aria-hidden="true" class="product-icon" style="--start:${start};--end:${end}">${graphic}</span>`;
  }

  const escapeText = value => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;').replaceAll('"', '&quot;');
  const metadata = item => [item.fork ? 'Fork' : '', item.kind].filter(Boolean).map(escapeText);
  function card(item) {
    const badges = metadata(item);
    return `<button type="button" class="card" data-product="${escapeText(item.name)}" aria-haspopup="dialog">
      <span class="card-top">${icon(item)}<span class="label">${escapeText(item.group)}</span></span>
      <span class="card-title">${escapeText(item.name)}</span>
      <span class="card-summary">${escapeText(item.summary)}</span>
      ${badges.length ? `<span class="meta">${badges.join(' · ')}</span>` : ''}
    </button>`;
  }
  $('#picks').innerHTML = featured.map(name => card(byName.get(name))).join('');

  const dialog = $('#detail');
  function showProduct(item) {
    const url = 'https://github.com/b8vipvip/' + encodeURIComponent(item.name);
    const tags = [escapeText(item.group), ...metadata(item)];
    const list = item.features?.map(line => `<li>${escapeText(line)}</li>`).join('');
    const note = item.fork ? '这是从其他 GitHub 项目派生的分支。原作者、上游更新和许可信息请查看仓库。' : '';
    const live = item.name === 'python-30day' ? '<a class="button light" href="https://b8vipvip.github.io/python-30day/" target="_blank" rel="noopener noreferrer">开始学习</a>' : '';
    $('#detail-content').innerHTML = `${icon(item)}
      <h2 id="detail-title">${escapeText(item.name)}</h2>
      <div class="tags">${tags.map(label => `<span class="label">${label}</span>`).join('')}</div>
      <p>${escapeText(item.summary)}</p>
      ${list ? `<ul>${list}</ul>` : ''}
      ${note ? `<p class="note">${note}</p>` : ''}
      <div class="links"><a class="button dark" href="${url}" target="_blank" rel="noopener noreferrer">${github}查看 GitHub 仓库</a>${live}</div>`;
    dialog.showModal();
  }
  dialog.addEventListener('click', e => {
    if (e.target !== dialog) return;
    const box = dialog.getBoundingClientRect();
    if (e.clientX < box.left || e.clientX > box.right || e.clientY < box.top || e.clientY > box.bottom) dialog.close();
  });
  document.addEventListener('click', e => {
    const button = e.target.closest('[data-product]');
    if (button) showProduct(byName.get(button.dataset.product));
  });

  const scenes = {
    shop: {
      title: '从第一句咨询到订单交付',
      text: '千牛店铺可以用 qnbot 解答常见问题，把退款等复杂情况交给人工。经营独立商城时，koshop 可以处理虚拟商品的订单、发货和售后咨询。',
      tools: ['qnbot', 'koshop'],
      sample: '千牛客服', html: '<div class="bubble">下单后在哪里看兑换码？</div><div class="bubble reply">付款后打开订单详情，点击「查看卡密」就能找到兑换码。</div>'
    },
    dev: {
      title: '跟进每一次代码变更',
      text: '用 ADOB 将开发计划拆成 GitHub 上的任务。提交改动后，用 GPTAuto 跟踪自动化检查、修复和合并记录，确认改动是否已经通过验证。',
      tools: ['ADOB', 'GPTAuto'], sample: '开发进度',
      html: ['提交修复', '回归测试通过', '主分支验证通过'].map(step => `<div class="line">${step}<svg class="icon"><use href="#check"/></svg></div>`).join('')
    },
    desk: {
      title: '保留自己的工作习惯',
      text: '用 GPTWork 保存网页对话时偏好的模型和推理强度。整理会议记录时，可以把关键信息放进 sumeme，回到电脑或拿起手机都能接着查找。',
      tools: ['GPTWork', 'sumeme'], sample: '个人工作区',
      html: '<div class="line">对话偏好<strong>已保存</strong></div><div class="line">推理强度<strong>高</strong></div><div class="line">最近的资料<strong>周一例会纪要</strong></div>'
    }
  };
  function selectScene(key) {
    const scene = scenes[key];
    all('[data-scene]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.scene === key)));
    $('#scenario').innerHTML = `<div><h3>${scene.title}</h3><p>${scene.text}</p>
      <div class="tools">${scene.tools.map(name => `<button class="mini" data-product="${name}" aria-haspopup="dialog">${icon(byName.get(name))}${name}</button>`).join('')}</div></div>
      <div class="example"><div class="sample"><header>${scene.sample}<small>场景示例</small></header>${scene.html}</div></div>`;
  }
  all('[data-scene]').forEach(b => b.addEventListener('click', () => selectScene(b.dataset.scene)));
  selectScene('shop');


  const query = $('#query');
  const pageSize = 12;
  let limit = pageSize;
  let activeGroup = groups[0];
  const aliases = {
    chat2api: '接口 接入 开发 API 网关 节点 语音',
    qnbot: '千牛 淘宝 接待 店铺客服 店铺经营 知识库 企业微信 自动回复',
    koshop: '商城 网上商店 店铺客服 店铺经营 电商 商品 发货',
    GPTWork: '浏览器 扩展 插件 日常办公',
    sumeme: '办公 笔记 日常办公',
    GPTAuto: '自动化 开发协作 测试 CI 发布',
    ADOB: '开发协作 自动化'
  };
  const normalize = value => value.normalize('NFKC').toLowerCase();
  const index = new Map(products.map(item => [item, normalize([
    item.name, item.group, item.summary, item.kind, ...(item.features || []),
    item.fork && 'fork', aliases[item.name] || ''
  ].filter(Boolean).join(' '))]));
  function renderCatalog(reset = true) {
    if (reset) limit = pageSize;
    const words = normalize(query.value).trim().split(/\s+/);
    const matches = products.filter(item =>
      (activeGroup === groups[0] || item.group === activeGroup)
      && (!$('#original').checked || !item.fork)
      && words.every(word => index.get(item).includes(word))
    );
    if (words[0]) {
      const rank = item => normalize(item.name) === words.join(' ') ? 0 : normalize(item.name).includes(words[0]) ? 1 : 2;
      matches.sort((a,b) => rank(a) - rank(b));
    }
    all('[data-group]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.group === activeGroup)));
    $('#catalog').innerHTML = matches.slice(0,limit).map(card).join('');
    $('#results').textContent = `共 ${matches.length} 个项目`;
    $('#empty').hidden = matches.length > 0;
    $('#more').hidden = matches.length <= limit;
    if (!$('#more').hidden) $('#more').textContent = `加载更多（剩余 ${matches.length - limit}）`;
  }
  $('#filters').innerHTML = groups.map(group => `<button data-group="${group}" aria-pressed="false">${group}</button>`).join('');
  all('[data-group]').forEach(b => b.addEventListener('click', () => {
    activeGroup = b.dataset.group;
    renderCatalog();
  }));
  query.addEventListener('input', () => renderCatalog());
  $('#original').addEventListener('change', () => renderCatalog());
  $('#more').addEventListener('click', () => {
    const next = limit;
    limit += pageSize;
    renderCatalog(false);
    const first = $('#catalog').children[next];
    if (first) {
      first.focus({preventScroll:true});
      first.scrollIntoView({block:'nearest'});
    }
  });
  $('#reset').addEventListener('click', () => {
    query.value = '';
    activeGroup = groups[0];
    $('#original').checked = false;
    renderCatalog();
    query.focus();
  });

  const menu = $('#menu');
  const nav = $('#navigation');
  function toggleMenu(open) {
    nav.classList.toggle('open', open);
    menu.setAttribute('aria-expanded', String(open));
    menu.setAttribute('aria-label', open ? '关闭导航' : '打开导航');
    menu.querySelector('use').setAttribute('href', open ? '#close' : '#bars');
  }
  menu.addEventListener('click', () => toggleMenu(!nav.classList.contains('open')));
  document.addEventListener('click', e => {
    if (!menu.contains(e.target)) toggleMenu(false);
  });
  document.addEventListener('focusin', e => {
    if (!e.target.closest('.topbar')) toggleMenu(false);
  });
  function markActive(section) {
    for (const a of nav.querySelectorAll('a')) {
      if (a.hash === '#' + section) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    }
  }
  function updateNav() {
    if (!$('#products').hidden) return;
    const baseline = $('.topbar').offsetHeight + 100;
    const end = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
    if ($('#about').getBoundingClientRect().top <= baseline || end) markActive('about');
    else if ($('#scenes').getBoundingClientRect().top <= baseline) markActive('scenes');
    else markActive('home');
  }
  let searchOnOpen = false;
  function showPage() {
    const target = location.hash.slice(1);
    const directory = target === 'products';
    if (dialog.open) dialog.close();
    toggleMenu(false);
    $('#landing').hidden = directory;
    $('#products').hidden = !directory;
    document.title = directory ? '产品中心 · numbot' : 'numbot · 让 AI 成为你的工作搭档';
    if (directory) {
      markActive('products');
      renderCatalog(false);
      window.scrollTo(0, 0);
      (searchOnOpen ? query : $('#catalog-title')).focus({preventScroll:true});
    } else {
      if (target === 'about' || target === 'scenes') document.getElementById(target).scrollIntoView();
      else window.scrollTo(0, 0);
      if (target === 'main') $('#main').focus({preventScroll:true});
      updateNav();
    }
    searchOnOpen = false;
  }
  function search() {
    if (dialog.open) return;
    searchOnOpen = true;
    if (location.hash === '#products') showPage();
    else location.hash = 'products';
  }
  $('#find').addEventListener('click', search);
  document.addEventListener('keydown', e => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      search();
    }
    if (e.key === 'Escape' && nav.classList.contains('open')) {
      toggleMenu(false);
      menu.focus();
    }
  });
  window.addEventListener('hashchange', showPage);
  window.addEventListener('scroll', updateNav, {passive:true});
  window.addEventListener('resize', updateNav);
  showPage();
})();
