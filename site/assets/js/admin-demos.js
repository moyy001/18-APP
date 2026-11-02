(function () {
  'use strict';
  var clone = function (x) { return JSON.parse(JSON.stringify(x)); };
  var definitions = {
    resource: { title: '资源管理', tabs: [['all', '全部内容'], ['video', '视频资源'], ['article', '图文专栏']],
      items: [
        { id: 'video-01', group: 'video', title: '视频资源', subtitle: '内容分类 · 精选', kind: 'video', badge: '已发布', permission: 'VIP 可见', category: '精选专栏' },
        { id: 'article-01', group: 'article', title: '图文专栏', subtitle: '内容分类 · 专栏', kind: 'doc', badge: '草稿', permission: '登录可见', category: '图文专栏' }
      ] },
    member: { title: '会员与权限', tabs: [['vip', 'VIP 会员'], ['regular', '普通会员'], ['guest', '游客权限']],
      items: [
        { id: 'member-01', group: 'vip', title: '会员 01', subtitle: '有效期 · 按套餐设置', kind: 'person', badge: '月度 VIP', scope: 'VIP 专属内容', reward: '按规则配置' },
        { id: 'member-02', group: 'vip', title: '会员 02', subtitle: '有效期 · 长期', kind: 'person', badge: '永久 VIP', scope: 'VIP 专属内容', reward: '按规则配置' },
        { id: 'member-03', group: 'regular', title: '会员 03', subtitle: '示例注册会员', kind: 'person', badge: '普通会员', scope: '公开内容', reward: '按规则配置' },
        { id: 'member-04', group: 'regular', title: '会员 04', subtitle: '示例注册会员', kind: 'person', badge: '普通会员', scope: '每日限额', reward: '关闭推广奖励' },
        { id: 'guest', group: 'guest', title: '游客权限', subtitle: '未登录访问示例', kind: 'person', badge: '游客', scope: '公开内容', reward: '关闭推广奖励' }
      ] },
    payment: { title: '支付与订单', tabs: [['channels', '渠道状态'], ['orders', '订单记录'], ['settlements', '结算记录']],
      items: [
        { id: 'channel-a', group: 'channels', title: '渠道 A', subtitle: '支付渠道示意', kind: 'transfer', badge: '已连接', progress: 1, orderId: 'order-01', channel: '渠道 A' },
        { id: 'channel-b', group: 'channels', title: '渠道 B', subtitle: '支付渠道示意', kind: 'transfer', badge: '待配置', progress: 0, orderId: 'order-02', channel: '渠道 B' },
        { id: 'order-01', group: 'orders', title: '示例订单 01', subtitle: '关联渠道 · A', kind: 'doc', badge: '已完成', progress: 2, recordId: 'DEMO-001', channel: '渠道 A' },
        { id: 'order-02', group: 'orders', title: '示例订单 02', subtitle: '关联渠道 · B', kind: 'doc', badge: '待支付', progress: 0, recordId: 'DEMO-002', channel: '渠道 B' },
        { id: 'settlement-01', group: 'settlements', title: '示例结算 01', subtitle: '示例记录 · 无真实资金', kind: 'doc', badge: '已核对', progress: 2, recordId: 'SET-DEMO-001', channel: '渠道 A' },
        { id: 'settlement-02', group: 'settlements', title: '示例结算 02', subtitle: '示例记录 · 无真实资金', kind: 'doc', badge: '待核对', progress: 1, recordId: 'SET-DEMO-002', channel: '渠道 B' }
      ] }
  };
  var options = { resource: { permission: ['VIP 可见', '所有会员', '登录可见'], category: ['精选专栏', '图文专栏', '推荐内容'] }, member: { scope: ['VIP 专属内容', '公开内容', '每日限额'], reward: ['按规则配置', '关闭推广奖励'] } };
  function getTabs(state) { return clone(definitions[state.type].tabs); }
  function getVisibleItems(state) { return state.items.filter(function (item) { return state.tab === 'all' || item.group === state.tab; }); }
  function getSelected(state) { return state.items.find(function (item) { return item.id === state.selectedId; }); }
  function getSubtitle(state, item) { return state.type === 'resource' ? '内容分类 · ' + item.category : item.subtitle; }
  function syncDraft(state) {
    var selected = getSelected(state); state.draft = {};
    Object.keys(options[state.type] || {}).forEach(function (field) { state.draft[field] = selected[field]; });
    state.editing = false; state.detailOpen = false; state.saveNeeded = false;
  }
  function createDemo(type, saved) {
    if (!Object.prototype.hasOwnProperty.call(definitions, type)) throw new Error('Unknown demo type');
    var state = { type: type, tab: definitions[type].tabs[0][0], items: clone(definitions[type].items), selectedId: definitions[type].items[0].id, draft: {}, editing: false, detailOpen: false, message: '', saveNeeded: false };
    if (saved && saved.version === 1 && Array.isArray(saved.items)) {
      state.items.forEach(function (item) {
        var record = saved.items.find(function (r) { return r && r.id === item.id; });
        if (!record) return;
        Object.keys(options[type] || {}).forEach(function (field) { if (options[type][field].indexOf(record[field]) !== -1) item[field] = record[field]; });
      });
    }
    syncDraft(state); return state;
  }
  function selectTab(state, id) {
    if (!getTabs(state).some(function (tab) { return tab[0] === id; })) return state;
    state.tab = id;
    var visible = getVisibleItems(state);
    if (!visible.some(function (item) { return item.id === state.selectedId; })) state.selectedId = visible[0].id;
    syncDraft(state); state.message = ''; return state;
  }
  function selectItem(state, id) {
    if (!getVisibleItems(state).some(function (item) { return item.id === id; })) return state;
    state.selectedId = id; syncDraft(state); state.message = getSelected(state).title + '：已选中，可查看或修改此条目的演示设置。'; return state;
  }
  function updateSettings(state, values) {
    Object.keys(options[state.type] || {}).forEach(function (field) {
      if (options[state.type][field].indexOf(values[field]) !== -1) state.draft[field] = values[field];
    }); return state;
  }
  function serialize(state) {
    return { version: 1, items: state.items.map(function (item) { var r = { id: item.id }; Object.keys(options[state.type] || {}).forEach(function (field) { r[field] = item[field]; }); return r; }) };
  }
  function activatePrimary(state) {
    var item = getSelected(state); state.saveNeeded = false;
    if (state.type === 'member' && !state.editing) { state.editing = true; state.message = '选择权限后，点击“保存权限”。'; return state; }
    if (state.type === 'resource' || state.type === 'member') {
      Object.keys(options[state.type]).forEach(function (field) { item[field] = state.draft[field]; });
      state.editing = false; state.saveNeeded = true; state.message = item.title + '：设置已保存到本机（演示）。'; return state;
    }
    if (state.tab === 'channels') { var orderId = item.orderId; selectTab(state, 'orders'); selectItem(state, orderId); state.detailOpen = true; state.message = '已打开对应的示例订单，不会发起支付。'; }
    else { state.detailOpen = !state.detailOpen; state.message = state.detailOpen ? '仅展示示例记录，不会发起支付或结算。' : '已收起示例详情。'; }
    return state;
  }
  var api = { createDemo: createDemo, getTabs: getTabs, getVisibleItems: getVisibleItems, getSelected: getSelected, getSubtitle: getSubtitle, selectTab: selectTab, selectItem: selectItem, updateSettings: updateSettings, activatePrimary: activatePrimary, serialize: serialize };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (typeof document === 'undefined') return;
  var escape = function (value) { return String(value).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  function icon(kind) {
    var paths = { video: '<path d="M17 10l22 14-22 14z"/>', doc: '<path d="M12 6h24v36H12z M19 16h10 M19 24h10 M19 32h7"/>', person: '<circle cx="24" cy="15" r="8"/><path d="M9 42v-4a15 15 0 0130 0v4"/>', transfer: '<path d="M7 15h32l-9-9 M41 33H9l9 9"/>' };
    return '<svg viewBox="0 0 48 48" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">' + paths[kind] + '</svg>';
  }
  function mount(root) {
    var type = root.getAttribute('data-admin-demo'), storageKey = 'april-admin-demo:' + type + ':v1', saved;
    try { saved = JSON.parse(localStorage.getItem(storageKey)); } catch (_) { saved = null; }
    var state = createDemo(type, saved), prefix = 'apr-demo-' + type;
    var panel = document.createElement('div'); panel.className = 'apr-admin-demo-content'; panel.setAttribute('role', 'region'); panel.setAttribute('aria-label', definitions[type].title + '交互演示');
    root.appendChild(panel);
    var fallback = root.querySelector('img'); if (fallback) { fallback.hidden = true; fallback.setAttribute('aria-hidden', 'true'); }
    root.setAttribute('data-enhanced', 'true');
    function field(label, key, editable) {
      var value = state.draft[key], id = prefix + '-field-' + key;
      return '<div class="apr-demo-field">' + (editable ? '<label for="' + id + '">' + label + '</label><select id="' + id + '" data-demo-field="' + key + '" aria-label="' + escape(definitions[type].title + label) + '">' + options[type][key].map(function (v) { return '<option' + (v === value ? ' selected' : '') + '>' + escape(v) + '</option>'; }).join('') + '</select>' : '<span class="apr-demo-field-label" id="' + id + '-label">' + label + '</span><div class="apr-demo-value" aria-labelledby="' + id + '-label">' + escape(value) + '</div>') + '</div>';
    }
    function aside() {
      var item = getSelected(state), body, title, action;
      if (type === 'resource') { title = '发布设置'; body = field('访问权限', 'permission', true) + field('内容分类', 'category', true); action = '保存设置'; }
      else if (type === 'member') { title = '权限设置'; body = field('观看范围', 'scope', state.editing) + field('推广奖励', 'reward', state.editing); action = state.editing ? '保存权限' : '管理权限'; }
      else {
        title = state.tab === 'settlements' ? '记录进度' : '订单进度';
        var steps = state.tab === 'settlements' ? ['记录生成', '记录核对', '记录归档'] : ['订单创建', '支付确认', '记录更新'];
        body = '<ol class="apr-demo-progress">' + steps.map(function (s, n) { return '<li class="' + (n === item.progress ? 'is-current' : n < item.progress ? 'is-done' : '') + '"><span aria-hidden="true">' + (n <= item.progress ? '✓' : '·') + '</span>' + escape(s) + '</li>'; }).join('') + '</ol>';
        action = state.tab === 'channels' ? '查看订单' : state.detailOpen ? '收起详情' : '查看详情';
        if (state.detailOpen && item.recordId) body += '<div class="apr-demo-detail" role="region" aria-label="示例记录详情"><strong>' + escape(item.recordId) + '</strong><span>' + escape(item.channel + ' · ' + item.badge) + '</span><small>示例记录，无真实资金操作</small></div>';
      }
      return '<aside class="apr-demo-aside" aria-label="' + title + '"><h4>' + title + '</h4><p class="apr-demo-current">当前：' + escape(item.title) + '</p>' + body + '<button type="button" class="apr-demo-primary" id="' + prefix + '-primary" data-demo-action="primary">' + action + '</button></aside>';
    }
    function render(focusId) {
      var selected = getSelected(state), listTitle = type === 'resource' ? '内容资源' : type === 'member' ? '会员列表' : state.tab === 'channels' ? '支付渠道' : state.tab === 'orders' ? '订单记录' : '结算记录';
      var statusTitle = type === 'resource' ? '发布状态' : type === 'member' ? '会员等级' : state.tab === 'channels' ? '连接状态' : '记录状态';
      panel.innerHTML = '<div class="apr-demo-panel"><header class="apr-demo-heading"><h3>' + escape(definitions[type].title) + '</h3><span>可交互演示</span></header><div class="apr-demo-tabs" role="tablist" aria-label="' + escape(definitions[type].title + '分类') + '">' + getTabs(state).map(function (t) { return '<button type="button" role="tab" id="' + prefix + '-tab-' + t[0] + '" data-demo-tab="' + t[0] + '" aria-controls="' + prefix + '-list" aria-selected="' + (state.tab === t[0]) + '" tabindex="' + (state.tab === t[0] ? '0' : '-1') + '">' + escape(t[1]) + '</button>'; }).join('') + '</div><div class="apr-demo-grid"><div class="apr-demo-list" id="' + prefix + '-list" role="tabpanel" aria-labelledby="' + prefix + '-tab-' + state.tab + '"><div class="apr-demo-list-heading"><span>' + listTitle + '</span><span>' + statusTitle + '</span></div>' + getVisibleItems(state).map(function (item) { return '<button type="button" class="apr-demo-row" id="' + prefix + '-row-' + item.id + '" data-demo-item="' + item.id + '" aria-pressed="' + (item.id === selected.id) + '"><span class="apr-demo-icon">' + icon(item.kind) + '</span><span class="apr-demo-row-copy"><strong>' + escape(item.title) + '</strong><small>' + escape(getSubtitle(state, item)) + '</small></span><span class="apr-demo-badge">' + escape(item.badge) + '</span></button>'; }).join('') + '</div>' + aside() + '</div><p class="apr-demo-status" role="status" aria-live="polite" aria-atomic="true">' + escape(state.message || '点击分类或条目，体验管理操作。') + '</p></div><footer class="apr-demo-footer"><button type="button" style="margin-left:auto" id="' + prefix + '-reset" data-demo-action="reset">重置演示</button></footer>';
      if (focusId) { var focus = document.getElementById(focusId); if (focus) focus.focus({ preventScroll: true }); }
    }
    function act(action, focusId) {
      action();
      if (state.saveNeeded) {
        try { localStorage.setItem(storageKey, JSON.stringify(serialize(state))); }
        catch (_) { state.message = '设置已更新，但浏览器未允许本机保存；刷新后不会保留。'; }
        state.saveNeeded = false;
      }
      render(focusId);
    }
    panel.addEventListener('click', function (event) {
      var b = event.target.closest('button'); if (!b || !panel.contains(b)) return;
      if (b.hasAttribute('data-demo-tab')) act(function () { selectTab(state, b.getAttribute('data-demo-tab')); }, b.id);
      else if (b.hasAttribute('data-demo-item')) act(function () { selectItem(state, b.getAttribute('data-demo-item')); }, b.id);
      else if (b.getAttribute('data-demo-action') === 'primary') act(function () { activatePrimary(state); }, prefix + '-primary');
      else if (b.getAttribute('data-demo-action') === 'reset') act(function () { try { localStorage.removeItem(storageKey); } catch (_) {} state = createDemo(type); state.message = '已重置此区域的演示数据。'; }, prefix + '-reset');
    });
    panel.addEventListener('change', function (event) {
      var fieldName = event.target.getAttribute('data-demo-field'); if (!fieldName) return;
      var values = {}; values[fieldName] = event.target.value; updateSettings(state, values);
      var status = panel.querySelector('.apr-demo-status'); if (status) status.textContent = '尚未保存。';
    });
    panel.addEventListener('keydown', function (event) {
      var current = event.target.closest('[data-demo-tab]'); if (!current) return;
      var tabs = getTabs(state), index = tabs.findIndex(function (t) { return t[0] === state.tab; }), target;
      if (event.key === 'ArrowRight') target = (index + 1) % tabs.length;
      else if (event.key === 'ArrowLeft') target = (index + tabs.length - 1) % tabs.length;
      else if (event.key === 'Home') target = 0;
      else if (event.key === 'End') target = tabs.length - 1;
      else return;
      event.preventDefault(); act(function () { selectTab(state, tabs[target][0]); }, prefix + '-tab-' + tabs[target][0]);
    });
    render();
  }
  function init() { document.querySelectorAll('[data-admin-demo]').forEach(function (root) { if (!root.hasAttribute('data-enhanced')) mount(root); }); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
}());
