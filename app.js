(() => {
  'use strict';
  const products = globalThis.numbotCatalog;
  if (!Array.isArray(products) || !globalThis.numbotDirectory) return;
  const $ = selector => document.querySelector(selector);
  const all = selector => [...document.querySelectorAll(selector)];
  const {groups, pageSize, maxCompare, makeCatalog, directoryHash, productHash, compareHash} = globalThis.numbotDirectory;
  const {byName, readFilters, matches, names, parseOverlay} = makeCatalog(products);
  const featured = ['chat2api', 'qnbot', 'GPTWork', 'koshop'];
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

  const dialog = $('#detail');
  const query = $('#query');
  const savedKey = 'numbot:favorites:1';
  const glyph = name => `<svg class="icon" aria-hidden="true"><use href="#${name}"/></svg>`;
  const urlFor = item => 'https://github.com/b8vipvip/' + encodeURIComponent(item.name);
  const external = (url, label, style = 'button light') =>
    `<a class="${style}" href="${url}" target="_blank" rel="noopener noreferrer">${label}</a>`;
  const guides = {
    'python-30day': ['https://b8vipvip.github.io/python-30day/', '开始学习'],
    GPTWork: [urlFor(byName.get('GPTWork')) + '/blob/main/docs/INSTALL.md', '安装说明'],
    qnbot: [urlFor(byName.get('qnbot')) + '/blob/master/docs/KNOWLEDGE_CENTER_V2_USER_HELP.md', '知识库帮助'],
    chat2api: [urlFor(byName.get('chat2api')) + '/blob/main/docs/DOT_COMPUTE_RUNNER.md', '运行环境说明']
  };
  let filters = readFilters('');
  let selected = [];
  let favorites = new Set();
  try { favorites = new Set(names(JSON.parse(localStorage.getItem(savedKey)))); } catch { /* session only */ }

  let feedbackTimer;
  function notify(message) {
    clearTimeout(feedbackTimer);
    const target = dialog.open ? $('#modal-notice') : $('#notice');
    all('.notice').forEach(node => { node.hidden = true; });
    target.textContent = message;
    target.hidden = false;
    feedbackTimer = setTimeout(() => { target.hidden = true; }, 2400);
  }
  let latestCopyRequest = 0;
  async function copyLink(hash) {
    const request = ++latestCopyRequest;
    const originHref = location.href;
    const isCurrent = () => request === latestCopyRequest && originHref === location.href;
    const url = new URL(originHref);
    url.search = '';
    url.hash = hash;
    if (url.protocol === 'file:') return notify('本地文件无法分享，请在网站中复制链接');
    try {
      await navigator.clipboard.writeText(url.href);
      if (isCurrent()) notify('链接已复制');
    } catch {
      if (!isCurrent()) return;
      $('#copy-text').value = url.href;
      $('#manual-copy').showModal();
      $('#copy-text').select();
    }
  }
  function favoriteButton(item, showLabel = false) {
    const saved = favorites.has(item.name);
    return `<button class="save-action" data-save="${escapeText(item.name)}" aria-label="收藏 ${escapeText(item.name)}" aria-pressed="${saved}" title="${saved ? '取消收藏' : '收藏'}">
      ${glyph('bookmark')}${showLabel ? `<span>${saved ? '已收藏' : '收藏'}</span>` : ''}
    </button>`;
  }
  function updateSaved() {
    $('#count').textContent = favorites.size;
    $('#bookmarks').classList.toggle('marked', favorites.size > 0);
    $('#bookmarks').title = '我的收藏（' + favorites.size + '）';
    for (const button of all('[data-save]')) {
      const saved = favorites.has(button.dataset.save);
      button.setAttribute('aria-pressed', String(saved));
      button.title = saved ? '取消收藏' : '收藏';
      const label = button.querySelector('span');
      if (label) label.textContent = saved ? '已收藏' : '收藏';
    }
  }
  function toggleFavorite(name) {
    const saved = !favorites.has(name);
    const removedFromList = filters.saved && !saved && !dialog.open;
    if (saved) favorites.add(name);
    else favorites.delete(name);
    let message = saved ? '已加入我的收藏' : '已取消收藏';
    try { localStorage.setItem(savedKey, JSON.stringify([...favorites])); }
    catch { message += '，当前浏览器仅在本页保留更改'; }
    if (!$('#products').hidden && filters.saved) renderCatalog();
    updateSaved();
    if (removedFromList) ($('#catalog .save-action') || $('#reset')).focus({preventScroll:true});
    notify(message);
  }
  window.addEventListener('storage', e => {
    if (e.key !== null && e.key !== savedKey) return;
    try { favorites = new Set(names(JSON.parse(e.newValue))); } catch { return; }
    if (!$('#products').hidden && filters.saved) renderCatalog();
    updateSaved();
  });

  function card(item, withActions = false) {
    const badges = metadata(item);
    const name = escapeText(item.name);
    const content = `<button type="button" class="card" data-product="${name}" aria-haspopup="dialog">
      <span class="card-top">${icon(item)}<span class="label">${escapeText(item.group)}</span></span>
      <span class="card-title">${name}</span>
      <span class="card-summary">${escapeText(item.summary)}</span>
      ${badges.length ? `<span class="meta">${badges.join(' · ')}</span>` : ''}
    </button>`;
    if (!withActions) return content;
    return `<article class="entry">${content}<div class="entry-actions">
      <label><input type="checkbox" data-compare="${name}" aria-label="对比 ${name}"> 对比</label>
      ${favoriteButton(item)}
    </div></article>`;
  }
  $('#picks').innerHTML = featured.map(name => card(byName.get(name))).join('');
  updateSaved();
  function mini(name) {
    return `<button class="mini" data-product="${escapeText(name)}" aria-haspopup="dialog">${icon(byName.get(name))}${escapeText(name)}</button>`;
  }

  function showProduct(item) {
    const tags = [escapeText(item.group), ...metadata(item)];
    const list = item.features?.map(line => `<li>${escapeText(line)}</li>`).join('');
    const related = products.filter(p => p.name !== item.name && p.group === item.group && p.kind !== '筹备中').slice(0, 2);
    const guide = guides[item.name];
    dialog.classList.remove('comparison');
    $('#dismiss').setAttribute('aria-label', '关闭产品详情');
    $('#detail-content').innerHTML = `${icon(item)}
      <h2 id="detail-title">${escapeText(item.name)}</h2>
      <div class="tags">${tags.map(label => `<span class="label">${label}</span>`).join('')}</div>
      <p>${escapeText(item.summary)}</p>
      <dl class="facts"><dt>适合人群</dt><dd>${escapeText(item.audience)}</dd><dt>产品形态</dt><dd>${escapeText(item.format)}</dd></dl>
      ${list ? `<ul>${list}</ul>` : ''}
      ${item.fork ? '<p class="note">这是其他 GitHub 项目的 Fork。请查阅仓库中的上游项目与许可说明。</p>' : ''}
      <div class="links">${external(urlFor(item), github + '查看 GitHub 仓库', 'button dark')}${guide ? external(...guide) : ''}</div>
      <div class="utilities">${favoriteButton(item, true)}<button data-copy>${glyph('link')}复制链接</button></div>
      ${related.length ? `<div class="related"><h3>同类项目</h3><div class="tools">${related.map(p => mini(p.name)).join('')}</div></div>` : ''}`;
    document.title = item.name + ' · numbot';
  }

  function syncTray() {
    for (const box of all('[data-compare]')) {
      box.checked = selected.includes(box.dataset.compare);
      box.disabled = !box.checked && selected.length >= maxCompare;
    }
    $('#tray').hidden = !selected.length || $('#products').hidden;
    $('#selection').innerHTML = selected.map(name =>
      `<button class="remove" data-remove="${escapeText(name)}" aria-label="移除 ${escapeText(name)}"><span>${escapeText(name)}</span>${glyph('close')}</button>`
    ).join('');
    $('#compare').disabled = selected.length < 2;
    $('#compare span').textContent = selected.length < 2 ? '再选一个' : `开始对比 (${selected.length}/${maxCompare})`;
  }
  function showComparison(list) {
    const items = list.map(name => byName.get(name));
    const rows = [
      ['产品用途', p => escapeText(p.summary)],
      ['适合人群', p => escapeText(p.audience)],
      ['产品形态', p => escapeText(p.format)],
      ['分类', p => [escapeText(p.group), ...metadata(p)].join(' · ')],
      ['项目入口', p => external(urlFor(p), 'GitHub', 'repo-link')]
    ];
    dialog.classList.add('comparison');
    $('#dismiss').setAttribute('aria-label', '关闭产品对比');
    $('#detail-content').innerHTML = `<h2 id="detail-title">产品对比</h2>
      <p class="swipe" hidden>左右滑动表格，查看全部对比项。</p>
      <div class="table-scroll" tabindex="0" role="region" aria-label="产品对比表，可横向滚动">
        <table><thead><tr><th scope="col">项目</th>${items.map(p => `<th scope="col">${icon(p)}<span>${escapeText(p.name)}</span></th>`).join('')}</tr></thead>
        <tbody>${rows.map(([heading, value]) => `<tr><th scope="row">${heading}</th>${items.map(p => `<td>${value(p)}</td>`).join('')}</tr>`).join('')}</tbody></table>
      </div>
      <div class="utilities"><button data-copy>${glyph('link')}复制对比链接</button></div>`;
    document.title = '产品对比 · numbot';
  }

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
      <div class="tools">${scene.tools.map(mini).join('')}</div></div>
      <div class="example"><div class="sample"><header>${scene.sample}<small>场景示例</small></header>${scene.html}</div></div>`;
  }
  all('[data-scene]').forEach(b => b.addEventListener('click', () => selectScene(b.dataset.scene)));
  selectScene('shop');



  $('#filters').innerHTML = groups.map(group => `<button data-group="${group}" aria-pressed="false">${group}</button>`).join('');
  function renderCatalog() {
    const hits = matches(filters, favorites);
    for (const b of all('[data-group]')) b.setAttribute('aria-pressed', String(b.dataset.group === filters.group));
    if (query.value !== filters.query) query.value = filters.query;
    $('#original').checked = filters.original;
    $('#order').value = filters.order;
    $('#saved-only').setAttribute('aria-pressed', String(filters.saved));
    $('.tools-row').hidden = directoryHash({...filters,limit:pageSize}) === '#products';
    $('#copy-filters').hidden = filters.saved;
    $('#catalog').innerHTML = hits.slice(0,filters.limit).map(item => card(item,true)).join('');
    $('#results').textContent = `共 ${hits.length} 个项目`;
    $('#empty').hidden = hits.length > 0;
    const noFavorites = filters.saved && !favorites.size;
    $('#empty h2').textContent = noFavorites ? '还没有收藏' : '没有匹配的产品';
    $('#empty p').textContent = noFavorites ? '点击产品卡片上的书签图标，就能在这里找到它。' : '试试更短的关键词，或在全部分类里查找。';
    $('#reset').textContent = noFavorites ? '浏览全部产品' : '清除筛选';
    $('#more').hidden = hits.length <= filters.limit;
    if (!$('#more').hidden) $('#more').textContent = `加载更多（剩余 ${hits.length - filters.limit}）`;
    syncTray();
  }
  function setFilters(change) {
    filters = {...filters, limit:pageSize, ...change};
    history.replaceState({}, '', directoryHash(filters));
    renderCatalog();
  }
  for (const b of all('[data-group]')) b.addEventListener('click', () => setFilters({group:b.dataset.group}));
  query.addEventListener('input', () => setFilters({query:query.value}));
  $('#original').addEventListener('change', e => setFilters({original:e.target.checked}));
  $('#saved-only').addEventListener('click', () => setFilters({saved:!filters.saved}));
  $('#order').addEventListener('change', e => setFilters({order:e.target.value}));
  $('#more').addEventListener('click', () => {
    const next = filters.limit;
    setFilters({limit:Math.min(next + pageSize, products.length)});
    const first = $('#catalog').children[next];
    if (first) {
      first.querySelector('.card').focus({preventScroll:true});
      first.scrollIntoView({block:'nearest'});
    }
  });
  for (const reset of [$('#clear-filters'), $('#reset')]) reset.addEventListener('click', () => {
    setFilters(readFilters(''));
    query.focus();
  });
  $('#copy-filters').addEventListener('click', () => copyLink(directoryHash(filters)));
  $('#catalog').addEventListener('change', e => {
    const name = e.target.dataset.compare;
    if (!name) return;
    selected = e.target.checked ? names([...selected, name]).slice(0,maxCompare) : selected.filter(n => n !== name);
    syncTray();
    if (selected.length === maxCompare) notify('已选满三个项目，移除一个后可继续添加');
  });
  $('#clear-compare').addEventListener('click', () => {
    selected = [];
    syncTray();
    query.focus({preventScroll:true});
  });
  $('#selection').addEventListener('click', e => {
    const button = e.target.closest('[data-remove]');
    if (!button) return;
    selected = selected.filter(n => n !== button.dataset.remove);
    syncTray();
    ($('#selection button') || query).focus({preventScroll:true});
  });
  $('#compare').addEventListener('click', () => openOverlay(compareHash(selected),'compare'));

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

  // Keep the opener and reading position out of public product/share links.
  history.scrollRestoration = 'manual';
  function savePosition(opener = '') {
    history.replaceState({y: window.scrollY, opener}, '');
  }
  function returnFocus(key) {
    if (!key) return;
    const node = key === 'compare' ? $('#compare') : all('[data-product]').find(button =>
      button.dataset.product === key.name && button.closest('section')?.id === key.section && button.offsetWidth > 0);
    (node || ($('#products').hidden ? $('#main') : query)).focus({preventScroll:true});
  }
  function displayOverlay(overlay) {
    $('#notice').hidden = true;
    $('#modal-notice').hidden = true;
    if (overlay.item) showProduct(overlay.item);
    else showComparison(overlay.list);
    if (!dialog.open) dialog.showModal();
    updateTableHint();
    dialog.scrollTop = 0;
    $('#dismiss').focus({preventScroll:true});
  }
  function updateTableHint() {
    if (!dialog.open) return;
    const table = dialog.querySelector('.table-scroll');
    if (table) dialog.querySelector('.swipe').hidden = table.scrollWidth <= table.clientWidth;
  }
  window.addEventListener('resize', updateTableHint);
  function openOverlay(hash, opener) {
    if (dialog.open) history.replaceState(history.state, '', hash);
    else {
      const base = location.hash || '#home';
      savePosition(opener);
      history.pushState({base, y:window.scrollY}, '', hash);
    }
    displayOverlay(parseOverlay(hash));
  }
  function closeOverlay() {
    if (history.state?.base) history.back();
    else {
      history.replaceState({}, '', '#products');
      showPage();
    }
  }
  function showPage() {
    const state = history.state || {};
    const overlay = parseOverlay(location.hash);
    const hash = overlay ? state.base || '#products' : location.hash;
    const target = hash.slice(1).split('?')[0];
    const directory = target === 'products';
    if (dialog.open) dialog.close();
    toggleMenu(false);
    $('#landing').hidden = directory;
    $('#products').hidden = !directory;
    document.title = directory ? '产品中心 · numbot' : 'numbot · 让 AI 成为你的工作搭档';
    if (directory) {
      filters = readFilters(hash);
      if (overlay?.list) selected = overlay.list;
      renderCatalog();
      markActive('products');
      $('#catalog-title').focus({preventScroll:true});
    } else {
      syncTray();
      if (target === 'main') $('#main').focus({preventScroll:true});
    }
    if (Number.isFinite(state.y)) window.scrollTo(0,state.y);
    else if (['scenes','about','faq'].includes(target)) document.getElementById(target).scrollIntoView();
    else window.scrollTo(0,0);
    updateNav();
    if (overlay?.invalid) {
      history.replaceState({}, '', '#products');
      notify('链接中的项目不可用，请在目录中重新查找');
    } else if (overlay) displayOverlay(overlay);
    else returnFocus(state.opener);
  }
  function navigate(hash) {
    savePosition();
    if (hash !== location.hash) history.pushState({}, '', hash);
    else history.replaceState({}, '', hash);
    showPage();
  }
  $('#dismiss').addEventListener('click', closeOverlay);
  dialog.addEventListener('cancel', e => { e.preventDefault(); closeOverlay(); });
  dialog.addEventListener('click', e => {
    if (e.target !== dialog) return;
    const box = dialog.getBoundingClientRect();
    if (e.clientX < box.left || e.clientX > box.right || e.clientY < box.top || e.clientY > box.bottom) closeOverlay();
  });
  document.addEventListener('click', e => {
    const node = e.target.closest('button, a');
    if (!node) return;
    if (node.dataset.product) openOverlay(productHash(node.dataset.product), {
      name: node.dataset.product, section: node.closest('section')?.id
    });
    else if (node.dataset.save) toggleFavorite(node.dataset.save);
    else if (node.hasAttribute('data-copy')) copyLink(location.hash);
    else if (node.getAttribute('href')?.startsWith('#') && !e.ctrlKey && !e.metaKey && !e.shiftKey && !e.altKey) {
      e.preventDefault();
      const focusLandingHeading = nav.contains(node) && menu.getClientRects().length > 0
        && ['#home', '#scenes', '#about'].includes(node.hash);
      navigate(node.hash);
      if (focusLandingHeading) $(node.hash + ' :is(h1, h2)').focus({preventScroll:true});
    }
  });
  function search() {
    if (document.querySelector('dialog[open]')) return;
    if ($('#products').hidden) navigate('#products');
    else window.scrollTo(0,0);
    query.focus();
    query.select();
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
  window.addEventListener('popstate', showPage);
  window.addEventListener('scroll', updateNav, {passive:true});
  window.addEventListener('resize', updateNav);
  showPage();
  $('#catalog-fallback').hidden = true;
})();
