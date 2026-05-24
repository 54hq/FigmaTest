import './styles.css';

const moonlings = [
  { id: 'm001', name: '月灵名侦001', quality: 'legend', avatar: 'A', roleCarry: true, abilities: { sell: 320, manager: 80, transport: 40 } },
  { id: 'm002', name: '月灵名侦002', quality: 'epic', avatar: 'B', roleCarry: false, abilities: { sell: 260, manager: 50, transport: 30 } },
  { id: 'm003', name: '月灵名侦003', quality: 'rare', avatar: 'C', roleCarry: true, abilities: { sell: 120, manager: 230, transport: 20 } },
  { id: 'm004', name: '月灵名侦004', quality: 'epic', avatar: 'D', roleCarry: false, abilities: { sell: 90, manager: 40, transport: 280 } },
  { id: 'm005', name: '月灵名侦005', quality: 'rare', avatar: 'E', roleCarry: false, abilities: { sell: 80, manager: 20, transport: 230 } },
  { id: 'm006', name: '月灵名侦006', quality: 'normal', avatar: 'F', roleCarry: false, abilities: { sell: 0, manager: 0, transport: 0 } }
];

const slotMeta = {
  sell1: { title: '营业', role: 'sell', ability: 'sell', emptyText: '任命经营员工以开始经营', lockedText: '默认营业岗位', unlockedAt: 1 },
  sell2: { title: '营业', role: 'sell', ability: 'sell', emptyText: '点击任命营业员工', lockedText: '店铺 2 级解锁岗位', unlockedAt: 2 },
  manager: { title: '店长', role: 'manager', ability: 'manager', emptyText: '店长加成未生效', lockedText: '店铺 3 级解锁岗位', unlockedAt: 3 },
  transport: { title: '运输中', role: 'transport', ability: 'transport', emptyText: '点击配置运输员工', lockedText: '店铺 5 级解锁岗位', unlockedAt: 4 }
};

const roleLabel = {
  sell1: '营业中',
  sell2: '营业中',
  manager: '店长中',
  transport: '运输中'
};

const baseAssignments = {
  sell1: 'm001',
  sell2: null,
  manager: 'm003',
  transport: 'm005'
};

const state = {
  mode: 'first',
  shopLevel: 1,
  upstream: true,
  materialCount: 2,
  shopKind: 'normal',
  trafficFull: false,
  storageState: 'normal',
  productOverflow: false,
  emptyBag: false,
  assignments: { sell1: null, sell2: null, manager: null, transport: null },
  drawer: null,
  infoSlot: null,
  activeSlot: null,
  selectedMoonlingId: null,
  pendingConfirm: null,
  toast: null
};

const app = document.querySelector('#app');

function cloneAssignments(kind) {
  if (kind === 'first') return { sell1: null, sell2: null, manager: null, transport: null };
  if (kind === 'business') return { sell1: 'm001', sell2: null, manager: null, transport: null };
  if (kind === 'manager') return { sell1: 'm001', sell2: null, manager: null, transport: null };
  return { ...baseAssignments };
}

function setMode(mode) {
  state.mode = mode;
  state.shopLevel = mode === 'first' ? 1 : mode === 'business' ? 2 : mode === 'manager' ? 3 : 4;
  state.assignments = cloneAssignments(mode);
  state.drawer = null;
  state.infoSlot = null;
  state.activeSlot = null;
  state.selectedMoonlingId = null;
  render();
}

function isUnlocked(slot) {
  if (state.mode === 'first') return slot === 'sell1';
  return state.shopLevel >= slotMeta[slot].unlockedAt;
}

function getMoonling(id) {
  return moonlings.find((item) => item.id === id);
}

function currentMoonlings() {
  return state.emptyBag ? [] : moonlings;
}

function assignedSlotFor(moonlingId) {
  return Object.entries(state.assignments).find(([, id]) => id === moonlingId)?.[0] || null;
}

function abilityFor(slot, moonling) {
  return moonling?.abilities?.[slotMeta[slot].ability] ?? 0;
}

function getProductionPreview() {
  const assignments = { ...state.assignments };
  if (state.drawer === 'bag' && state.activeSlot && state.selectedMoonlingId) {
    assignments[state.activeSlot] = state.selectedMoonlingId;
  }
  const sellRate = ['sell1', 'sell2'].reduce((sum, slot) => {
    const m = getMoonling(assignments[slot]);
    return sum + (isUnlocked(slot) ? abilityFor(slot, m) : 0);
  }, 0);
  const transportRate = isUnlocked('transport') ? abilityFor('transport', getMoonling(assignments.transport)) : 0;
  const traffic = 100;
  return {
    productRate: sellRate,
    transportRate,
    visibleSellRate: Math.max(0, Math.min(sellRate - transportRate, traffic)),
    traffic,
    income: 980 + Math.round(Math.max(0, sellRate - transportRate) * 2.2)
  };
}

function showToast(message) {
  state.toast = message;
  render();
  window.clearTimeout(showToast.timer);
  showToast.timer = window.setTimeout(() => {
    state.toast = null;
    render();
  }, 1800);
}

function openBag(slot) {
  if (!isUnlocked(slot)) {
    showToast('岗位尚未解锁');
    return;
  }
  state.drawer = 'bag';
  state.infoSlot = null;
  state.activeSlot = slot;
  state.selectedMoonlingId = null;
  render();
}

function openInfo(slot) {
  if (!state.assignments[slot]) {
    openBag(slot);
    return;
  }
  state.drawer = 'info';
  state.infoSlot = slot;
  state.activeSlot = slot;
  state.selectedMoonlingId = null;
  render();
}

function selectMoonling(id) {
  const m = getMoonling(id);
  const score = abilityFor(state.activeSlot, m);
  if (score <= 0) {
    showToast('该月灵经营能力与岗位不匹配');
    return;
  }
  state.selectedMoonlingId = id;
  render();
}

function applySelection(skipConfirm = false) {
  const slot = state.activeSlot;
  const selected = getMoonling(state.selectedMoonlingId);
  if (!slot || !selected) return;
  const alreadyAssignedSlot = assignedSlotFor(selected.id);
  if (!skipConfirm && alreadyAssignedSlot && alreadyAssignedSlot !== slot) {
    state.pendingConfirm = {
      title: '提示',
      body: `当前月灵已在${roleLabel[alreadyAssignedSlot]}，是否从原岗位卸下并任命为${slotMeta[slot].title}？`
    };
    render();
    return;
  }
  if (selected.roleCarry && !skipConfirm) {
    state.pendingConfirm = {
      title: '提示',
      body: `当前月灵已被角色携带，是否从角色身上卸下并任命为${slotMeta[slot].title}？`
    };
    render();
    return;
  }
  Object.keys(state.assignments).forEach((key) => {
    if (state.assignments[key] === selected.id) state.assignments[key] = null;
  });
  state.assignments[slot] = selected.id;
  state.mode = state.mode === 'first' ? 'business' : state.mode;
  state.shopLevel = Math.max(state.shopLevel, 2);
  state.drawer = null;
  state.activeSlot = null;
  state.selectedMoonlingId = null;
  state.pendingConfirm = null;
  showToast('任命成功');
}

function dismissEmployee() {
  if (!state.activeSlot) return;
  state.assignments[state.activeSlot] = null;
  state.drawer = null;
  state.activeSlot = null;
  state.selectedMoonlingId = null;
  showToast('月灵已卸任');
}

function render() {
  app.innerHTML = `
    <main class="prototype ${state.drawer ? 'with-drawer' : ''}">
      ${renderStage()}
      ${renderDrawer()}
      ${renderGmPanel()}
      ${state.toast ? `<div class="toast">${state.toast}</div>` : ''}
      ${state.pendingConfirm ? renderConfirm() : ''}
    </main>
  `;
  bindEvents();
}

function renderStage() {
  const preview = getProductionPreview();
  const hasEmployee = Object.values(state.assignments).some(Boolean);
  return `
    <section class="shop-card ${hasEmployee ? 'is-running' : ''}" data-testid="shop-card">
      <header class="top-bar">
        <span class="crumb">▣ 售卖详情</span>
        <button class="close-btn" data-action="toast" data-message="关闭售卖详情">×</button>
      </header>
      <div class="shop-content ${state.shopKind}">
        ${renderUpstream()}
        <div class="product-card ${state.productOverflow ? 'product-overflow' : ''}">
          <div class="product-title">珍珠QQ奶茶</div>
          <div class="cup"><span></span></div>
          ${hasEmployee ? '<div class="product-plus">+1</div>' : ''}
          ${state.productOverflow ? '<b class="badge warn">爆仓</b>' : ''}
        </div>
        <section class="job-panel ${hasEmployee ? 'running' : 'idle'}">
          ${state.mode === 'first' ? renderSlot('sell1', true) : `
            <div class="slot-row two">${renderSlot('sell1')} ${renderSlot('sell2')}</div>
            ${renderSlot('manager')}
            ${renderSlot('transport')}
          `}
        </section>
        <div class="income-card">
          <span>预估收益</span>
          <div class="truck"></div>
          <strong>+${preview.income}/h</strong>
          ${state.drawer === 'bag' && state.selectedMoonlingId ? '<em class="delta up">+60</em>' : ''}
        </div>
      </div>
      <footer class="bottom-bar">
        <button class="traffic ${state.trafficFull ? 'full' : ''}" data-action="toast" data-message="客流量说明：当前阶段以 toast 展示。">
          <span>店铺客流 ${preview.traffic}人/h</span>
          <small>店铺吸引率：客流+5%</small>
          <i>i</i>
        </button>
        ${renderAlert()}
        <button class="storage-btn" data-action="toast" data-message="进入仓储管理">仓储管理 »</button>
      </footer>
    </section>
  `;
}

function renderUpstream() {
  if (state.shopKind === 'material') {
    return `
      <aside class="upstream single-source">
        <div class="source-building">⌂</div>
        <span>原料店</span>
        <small>自动补货 35/h</small>
      </aside>
    `;
  }
  const items = Array.from({ length: state.materialCount }, (_, i) => `
    <div class="material ${state.storageState}">
      <div class="leaf">${i + 1}</div>
      <span>香叶 ${i + 1}</span>
      <small>自动补货 ${i === 0 ? 35 : 10}/h</small>
    </div>
  `).join('');
  return `
    <aside class="upstream ${state.upstream ? 'has-upstream' : 'no-upstream'}">
      ${items}
      <div class="supply-note">${state.upstream ? '总补货 100人/h' : '自动补货 35/h'}</div>
    </aside>
  `;
}

function renderSlot(slot, large = false) {
  const meta = slotMeta[slot];
  const unlocked = isUnlocked(slot);
  const assignedId = state.assignments[slot];
  const selected = state.drawer === 'bag' && state.activeSlot === slot ? state.selectedMoonlingId : null;
  const shownId = selected || assignedId;
  const moonling = getMoonling(shownId);
  const configuring = Boolean(selected);
  const empty = !shownId;
  const className = ['job-slot', large ? 'large' : '', !unlocked ? 'locked' : '', configuring ? 'configuring' : '', assignedId ? 'assigned' : ''].join(' ');
  if (!unlocked) {
    return `
      <button class="${className}" data-action="locked">
        <span class="job-tag">${meta.title}</span>
        <span class="lock">🔒</span>
        <small>${meta.lockedText}</small>
      </button>
    `;
  }
  if (empty) {
    return `
      <button class="${className}" data-action="open-bag" data-slot="${slot}">
        <span class="job-tag">${meta.title}</span>
        <span class="add-circle">+</span>
        <small>${meta.emptyText}</small>
      </button>
    `;
  }
  return `
    <button class="${className}" data-action="${assignedId && !configuring ? 'open-info' : 'noop'}" data-slot="${slot}">
      <span class="job-tag">${meta.title}</span>
      ${renderAvatar(moonling, 'small')}
      <span class="rate">${slot === 'manager' ? '员工效率+20%' : `${abilityFor(slot, moonling)}份/h`}</span>
      ${configuring ? '<em class="delta up">+60</em>' : ''}
      <small>${configuring ? '员工能力变化预览中' : '点击查看岗位信息'}</small>
    </button>
  `;
}

function renderAvatar(moonling, size = '') {
  if (!moonling) return '<span class="avatar empty">+</span>';
  return `<span class="avatar ${moonling.quality} ${size}">${moonling.avatar}</span>`;
}

function renderAlert() {
  if (state.productOverflow) return '<div class="alert yellow">产品已爆仓，可通过【运输】员工提高消耗效率</div>';
  if (state.storageState === 'overflow') return '<div class="alert yellow">原料已爆仓，可通过上游或消耗调整库存</div>';
  if (state.storageState === 'shortage') return '<div class="alert red">原料缺货，预计 2 小时内将暂停经营</div>';
  return '<div class="alert hidden"></div>';
}

function renderDrawer() {
  if (state.drawer === 'bag') return renderBag();
  if (state.drawer === 'info') return renderInfo();
  return '';
}

function renderBag() {
  const list = currentMoonlings();
  const slot = state.activeSlot || 'sell1';
  const currentId = state.assignments[slot];
  const selectedId = state.selectedMoonlingId;
  let buttonText = '请选择要任命的月灵';
  let disabled = 'disabled';
  if (selectedId) {
    disabled = '';
    buttonText = selectedId === currentId ? '卸任' : currentId ? '替换' : '任命';
  }
  return `
    <aside class="drawer bag">
      <header>
        <h2>请选择月灵</h2>
        <button data-action="close-drawer">×</button>
      </header>
      <div class="moon-grid">
        ${list.length ? list.map((m) => renderMoonCard(m, slot, selectedId)).join('') : '<div class="empty-state">暂无月灵</div>'}
      </div>
      <label class="sort-row">
        <span>按所属经营能力</span>
        <select>
          <option>原型顺序</option>
          <option>品质优先</option>
        </select>
      </label>
      <button class="primary-action" ${disabled} data-action="${selectedId === currentId ? 'dismiss' : 'appoint'}">${buttonText}</button>
    </aside>
  `;
}

function renderMoonCard(m, slot, selectedId) {
  const score = abilityFor(slot, m);
  const unavailable = score <= 0;
  const assignedSlot = assignedSlotFor(m.id);
  const assignedText = assignedSlot ? roleLabel[assignedSlot] : '';
  return `
    <button class="moon-card ${m.quality} ${selectedId === m.id ? 'selected' : ''} ${unavailable ? 'disabled-card' : ''}" data-action="select-moon" data-id="${m.id}">
      ${m.roleCarry ? '<span class="carry">携带中</span>' : ''}
      ${assignedText ? `<span class="assigned-mark">${assignedText}</span>` : ''}
      ${renderAvatar(m)}
      <strong>${m.name}</strong>
      <div class="abilities">
        <span class="${slotMeta[slot].ability === 'sell' ? 'hit' : ''}">营业 ${m.abilities.sell}</span>
        <span class="${slotMeta[slot].ability === 'manager' ? 'hit' : ''}">管理 ${m.abilities.manager}</span>
        <span class="${slotMeta[slot].ability === 'transport' ? 'hit' : ''}">运货 ${m.abilities.transport}</span>
      </div>
    </button>
  `;
}

function renderInfo() {
  const slot = state.infoSlot;
  const meta = slotMeta[slot];
  const m = getMoonling(state.assignments[slot]);
  const isTransport = slot === 'transport';
  return `
    <aside class="drawer info">
      <header>
        <h2>岗位信息</h2>
        <button data-action="close-drawer">×</button>
      </header>
      <section class="profile">
        ${renderAvatar(m)}
        <div>
          <strong>${m.name}</strong>
          <span>岗位 ${meta.role === 'manager' ? '店长' : meta.role === 'transport' ? '运输员' : '营业员'}</span>
        </div>
      </section>
      <section class="effect">
        <span>${meta.role === 'manager' ? '店长加成' : meta.role === 'transport' ? '运输速率' : '营业速率'}</span>
        <strong>${meta.role === 'manager' ? '店铺经营收益提升 +20%' : `+${abilityFor(slot, m)}份/h`}</strong>
      </section>
      <section class="ability-panel">
        <span>月灵能力</span>
        <div><b>营业</b><em>${m.abilities.sell}</em></div>
        <div><b>管理</b><em>${m.abilities.manager}</em></div>
        <div><b>运货</b><em>${m.abilities.transport}</em></div>
      </section>
      ${isTransport ? '<p class="side-tip">运输岗需要在商业版图中配置员工和路线。</p>' : ''}
      <button class="secondary-action" data-action="${isTransport ? 'go-map' : 'replace'}">${isTransport ? '前往' : '更换员工'}</button>
    </aside>
  `;
}

function renderGmPanel() {
  return `
    <aside class="gm">
      <h3>GM 控制台</h3>
      <div class="gm-grid">
        <button data-gm="mode:first">初次打开</button>
        <button data-gm="mode:business">仅营业解锁</button>
        <button data-gm="mode:manager">解锁店长</button>
        <button data-gm="mode:all">全模块解锁</button>
        <button data-gm="upstream">${state.upstream ? '关闭上游' : '配置上游'}</button>
        <button data-gm="traffic">${state.trafficFull ? '客流灰色' : '客流绿色'}</button>
        <button data-gm="storage:normal">仓储正常</button>
        <button data-gm="storage:overflow">原料爆仓</button>
        <button data-gm="storage:shortage">原料缺货</button>
        <button data-gm="product">产品爆仓</button>
        <button data-gm="materials:1">原料 1</button>
        <button data-gm="materials:2">原料 2</button>
        <button data-gm="kind:material">原料店</button>
        <button data-gm="kind:terminal">终极店</button>
        <button data-gm="kind:normal">普通店</button>
        <button data-gm="emptyBag">${state.emptyBag ? '恢复背包' : '清空背包'}</button>
      </div>
    </aside>
  `;
}

function renderConfirm() {
  return `
    <div class="modal-layer">
      <section class="confirm">
        <button class="modal-close" data-action="cancel-confirm">×</button>
        <h3>${state.pendingConfirm.title}</h3>
        <p>${state.pendingConfirm.body}</p>
        <footer>
          <button data-action="cancel-confirm">取消</button>
          <button class="blue" data-action="confirm-appoint">确认</button>
        </footer>
      </section>
    </div>
  `;
}

function bindEvents() {
  document.querySelectorAll('[data-action]').forEach((el) => {
    el.addEventListener('click', () => {
      const action = el.dataset.action;
      if (action === 'toast') showToast(el.dataset.message || '已触发');
      if (action === 'locked') showToast('店铺等级不足，暂未解锁该岗位');
      if (action === 'open-bag') openBag(el.dataset.slot);
      if (action === 'open-info') openInfo(el.dataset.slot);
      if (action === 'close-drawer') {
        state.drawer = null;
        state.infoSlot = null;
        state.activeSlot = null;
        state.selectedMoonlingId = null;
        render();
      }
      if (action === 'select-moon') selectMoonling(el.dataset.id);
      if (action === 'appoint') applySelection();
      if (action === 'dismiss') dismissEmployee();
      if (action === 'replace') openBag(state.infoSlot);
      if (action === 'go-map') showToast('前往商业版图配置运输员工/路线');
      if (action === 'cancel-confirm') {
        state.pendingConfirm = null;
        render();
      }
      if (action === 'confirm-appoint') applySelection(true);
    });
  });
  document.querySelectorAll('[data-gm]').forEach((el) => {
    el.addEventListener('click', () => {
      const value = el.dataset.gm;
      if (value.startsWith('mode:')) setMode(value.split(':')[1]);
      if (value === 'upstream') state.upstream = !state.upstream;
      if (value === 'traffic') state.trafficFull = !state.trafficFull;
      if (value.startsWith('storage:')) state.storageState = value.split(':')[1];
      if (value === 'product') state.productOverflow = !state.productOverflow;
      if (value.startsWith('materials:')) state.materialCount = Number(value.split(':')[1]);
      if (value.startsWith('kind:')) state.shopKind = value.split(':')[1];
      if (value === 'emptyBag') state.emptyBag = !state.emptyBag;
      if (!value.startsWith('mode:')) render();
    });
  });
}

setMode('first');
