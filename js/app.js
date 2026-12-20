import { firebaseConfig, HOUSEHOLD_ID } from './config.js';
import { createStore } from './store.js';
import { compressImage } from './image.js';
import { icon, LOGO } from './icons.js';

const APP_VERSION = '1.3.0';
const GOOGLE_G = `<svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>`;

const DEFAULT_CATEGORIES = [
  ['frutas', 'Frutas', '🍎'],
  ['verduras', 'Verduras e legumes', '🥬'],
  ['carnes', 'Carnes', '🥩'],
  ['frios', 'Frios', '🧀'],
  ['laticinios', 'Laticínios e ovos', '🥛'],
  ['padaria', 'Padaria', '🥖'],
  ['mercearia', 'Mercearia', '🥫'],
  ['bebidas', 'Bebidas', '🧃'],
  ['congelados', 'Congelados', '🧊'],
  ['higiene', 'Higiene', '🧴'],
  ['limpeza', 'Limpeza', '🧽'],
  ['bebe', 'Bebê', '🍼'],
];
const DEFAULT_LIST = { id: 'mercado', name: 'Mercado', emoji: '🛒', order: 0 };
const LIST_EMOJIS = ['🛒', '🎄', '🎁', '👶', '🍼', '🧸', '🎂', '🎉', '🏠', '💊', '🐶', '🏖️', '🍖', '🍷', '🧳', '📚', '🛠️', '🌿', '❤️', '📦'];
const LIST_SUGGESTIONS = [['🎄', 'Natal'], ['👶', 'Benício'], ['🎂', 'Aniversário'], ['💊', 'Farmácia'], ['🏠', 'Casa']];
const EMOJIS = ['🍎', '🍌', '🥬', '🥕', '🥩', '🍗', '🐟', '🧀', '🥛', '🥚', '🥖', '🥫', '🍝', '🍚', '🧃', '🥤', '🍺', '🍷', '☕', '🍫', '🧊', '🧴', '🧼', '🧽', '🧻', '🍼', '🐶', '🐱', '💊', '🌿', '🏠', '📦'];

// ---------------------------------------------------------------- helpers
const pad = (n) => String(n).padStart(2, '0');
const todayISO = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
const currentMonth = () => todayISO().slice(0, 7);
const shiftMonth = (ym, delta) => {
  let [y, m] = ym.split('-').map(Number);
  m += delta;
  while (m < 1) { m += 12; y--; }
  while (m > 12) { m -= 12; y++; }
  return `${y}-${pad(m)}`;
};
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const monthLabel = (ym) => { const [y, m] = ym.split('-').map(Number); return cap(new Date(y, m - 1, 1).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })); };
const monthShort = (ym) => { const [y, m] = ym.split('-').map(Number); return new Date(y, m - 1, 1).toLocaleDateString('pt-BR', { month: 'short' }).replace('.', ''); };
const dateLabel = (iso) => {
  if (!iso) return '';
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: 'short' }).replace(/\./g, '');
};
const dateLong = (iso) => {
  const [y, m, d] = iso.split('-').map(Number);
  return cap(new Date(y, m - 1, d).toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: 'long', year: 'numeric' }));
};
const money = (cents) => ((cents || 0) / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const centsToInput = (c) => (c ? ((c / 100).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })) : '');
const norm = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const kb = (bytes) => `${Math.max(1, Math.round(bytes / 1024))} KB`;
const $ = (sel, root = document) => root.querySelector(sel);
const LS = {
  get(k, d) { try { const v = localStorage.getItem('nl:' + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem('nl:' + k, JSON.stringify(v)); } catch { /* ignore */ } },
};

// ---------------------------------------------------------------- state
const state = {
  user: null,
  tab: LS.get('tab', 'lista'),
  filter: LS.get('filter', 'faltando'),
  search: '',
  collapsed: new Set(LS.get('collapsed', [])),
  categories: [],
  lists: [],
  listId: LS.get('listId', 'mercado'),
  items: [],
  purchases: [],
  loaded: { categories: false, items: false, purchases: false, lists: false },
  month: currentMonth(),
  year: new Date().getFullYear(),
  comprasView: LS.get('comprasView', 'mes'),
  error: null,
  online: navigator.onLine,
  installPrompt: null,
};
let store;
let unsubs = [];
let seeded = false;
let listsSeeded = false;
let shellMounted = false;

// ---------------------------------------------------------------- boot
boot();

async function boot() {
  registerServiceWorker();
  window.addEventListener('online', () => { state.online = true; renderStatus(); });
  window.addEventListener('offline', () => { state.online = false; renderStatus(); });
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); state.installPrompt = e; if (state.tab === 'ajustes') renderView(); });
  document.addEventListener('click', onClick);

  const forceDemo = new URLSearchParams(location.search).has('demo');
  try {
    store = await createStore(firebaseConfig, HOUSEHOLD_ID, { forceDemo });
  } catch (e) {
    console.error(e);
    $('#app').innerHTML = `<div class="fatal">${LOGO}<h2>Não foi possível iniciar</h2><p>Verifique sua conexão e o arquivo <code>js/config.js</code>.</p><p class="muted small">${esc(e.message)}</p><button class="btn primary" onclick="location.reload()">Tentar de novo</button></div>`;
    return;
  }
  store.onAuth((user) => {
    state.user = user;
    if (user) { state.error = null; mountShell(); startData(); }
    else { stopData(); shellMounted = false; renderLogin(); }
  });
}

function registerServiceWorker() {
  if (!('serviceWorker' in navigator) || location.protocol === 'file:') return;
  navigator.serviceWorker.register('./sw.js').then((reg) => {
    reg.addEventListener('updatefound', () => {
      const nw = reg.installing;
      nw?.addEventListener('statechange', () => {
        if (nw.state === 'installed' && navigator.serviceWorker.controller) {
          toast('Nova versão disponível', { action: 'Atualizar', duration: 15000, onAction: () => nw.postMessage('skipWaiting') });
        }
      });
    });
  }).catch((e) => console.warn('SW', e));
  let reloading = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (!reloading) { reloading = true; location.reload(); } });
}

// ---------------------------------------------------------------- data
function startData() {
  stopData();
  state.loaded = { categories: false, items: false, purchases: false, lists: false };
  const onErr = (err) => {
    console.error(err);
    state.error = err?.code === 'permission-denied' ? 'denied' : (err?.message || 'Erro ao carregar dados');
    renderView();
  };
  unsubs.push(store.watch('categories', (docs, meta) => {
    state.categories = docs.sort((a, b) => (a.order ?? 0) - (b.order ?? 0) || a.name.localeCompare(b.name, 'pt-BR'));
    state.loaded.categories = true;
    if (!docs.length && !meta.fromCache && !seeded) { seeded = true; seedCategories(); }
    onDataChange();
  }, onErr));
  unsubs.push(store.watch('lists', (docs, meta) => {
    state.lists = docs.sort((a, b) => (a.order ?? 0) - (b.order ?? 0) || a.name.localeCompare(b.name, 'pt-BR'));
    state.loaded.lists = true;
    if (!docs.some((l) => l.id === DEFAULT_LIST.id) && !meta.fromCache && !listsSeeded) {
      listsSeeded = true;
      write(store.set('lists', DEFAULT_LIST.id, { name: DEFAULT_LIST.name, emoji: DEFAULT_LIST.emoji, order: 0, createdAt: Date.now() }));
    }
    onDataChange();
  }, onErr));
  unsubs.push(store.watch('items', (docs) => {
    state.items = docs.sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
    state.loaded.items = true;
    onDataChange();
  }, onErr));
  unsubs.push(store.watch('purchases', (docs) => {
    state.purchases = docs.sort((a, b) => (b.date || '').localeCompare(a.date || '') || (b.createdAt || 0) - (a.createdAt || 0));
    state.loaded.purchases = true;
    onDataChange();
  }, onErr));
}
function stopData() { unsubs.forEach((u) => { try { u(); } catch { /* ignore */ } }); unsubs = []; }

function seedCategories() {
  const now = Date.now();
  write(store.batch(DEFAULT_CATEGORIES.map(([id, name, emoji], i) => ({
    type: 'set', coll: 'categories', id, data: { name, emoji, order: i, createdAt: now },
  }))));
}

function write(p) {
  p?.catch?.((err) => {
    console.error(err);
    toast(err?.code === 'permission-denied'
      ? 'Sem permissão para salvar. Confira as regras do Firestore.'
      : `Não foi possível salvar: ${err?.message || err}`);
  });
  return p;
}
const by = (user) => user?.email || '';
const firstName = (u) => {
  const n = (u?.name || '').trim();
  if (n) return n.split(/\s+/)[0];
  const e = (u?.email || '').split('@')[0];
  return e ? cap(e) : '';
};

// Campos de "precisa comprar" + quem pediu
function neededPatch(needed) {
  return {
    needed,
    neededBy: needed ? by(state.user) : '',
    neededByName: needed ? firstName(state.user) : '',
    updatedAt: Date.now(),
    updatedBy: by(state.user),
  };
}

// Preços por mercado: item.prices = { chaveDoMercado: { cents, store, date } }
const storeKey = (s) => norm(s).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'mercado';
const priceList = (i) => Object.values(i?.prices || {}).filter((p) => p && p.cents > 0).sort((a, b) => a.cents - b.cents);

// Listas: itens sem listId pertencem à lista padrão (Mercado).
const itemListId = (i) => i.listId || DEFAULT_LIST.id;
function allLists() {
  const has = state.lists.some((l) => l.id === DEFAULT_LIST.id);
  return has ? state.lists : [DEFAULT_LIST, ...state.lists];
}
function currentList() {
  const lists = allLists();
  return lists.find((l) => l.id === state.listId) || lists.find((l) => l.id === DEFAULT_LIST.id) || DEFAULT_LIST;
}
const listItems = (lid = currentList().id) => state.items.filter((i) => itemListId(i) === lid);
function setList(id) {
  state.listId = id;
  LS.set('listId', id);
  state.search = '';
}

// ---------------------------------------------------------------- shell
function mountShell() {
  if (shellMounted) return;
  shellMounted = true;
  $('#app').innerHTML = `
    <div class="app">
      <header class="topbar">
        <div class="brand">${LOGO}<div class="brand-title">NOSSA <b>LISTA</b></div></div>
        <div id="status" class="status"></div>
      </header>
      ${store.mode === 'demo' ? `<div class="demo-banner">${icon('phone', 16)}<span><b>Modo demonstração</b> — os dados ficam só neste aparelho. Configure o Firebase para sincronizar.</span></div>` : ''}
      <main id="view"></main>
      <nav class="tabbar" id="tabbar">
        ${tabBtn('lista', 'list', 'Lista')}
        ${tabBtn('compras', 'receipt', 'Compras')}
        ${tabBtn('ajustes', 'settings', 'Ajustes')}
      </nav>
      <div id="fab-slot"></div>
      <div id="toast" class="toast" role="status" aria-live="polite"></div>
    </div>`;
  renderStatus();
  renderView();
}
const tabBtn = (id, ic, label) => `<button class="tab" data-action="tab" data-tab="${id}" aria-label="${label}">${icon(ic, 22)}<span>${label}</span><i class="badge" hidden></i></button>`;

function renderStatus() {
  const el = $('#status');
  if (!el) return;
  el.innerHTML = state.online ? '' : `<span class="pill warn">${icon('cloudOff', 14)} offline</span>`;
}

function updateChrome() {
  document.querySelectorAll('.tab').forEach((t) => t.classList.toggle('active', t.dataset.tab === state.tab));
  const needed = state.items.filter((i) => i.needed).length;
  const badge = $('.tab[data-tab="lista"] .badge');
  if (badge) { badge.hidden = !needed; badge.textContent = needed > 99 ? '99+' : needed; }
  const fab = $('#fab-slot');
  if (fab) {
    fab.innerHTML = state.tab === 'lista'
      ? `<button class="fab" data-action="add-item" aria-label="Adicionar item">${icon('plus', 28)}</button>`
      : state.tab === 'compras'
        ? `<button class="fab" data-action="add-purchase" aria-label="Registrar compra">${icon('plus', 28)}</button>`
        : '';
  }
}

function onDataChange() {
  if (!shellMounted) return;
  if (state.tab === 'lista' && $('#list-body')) { renderListSwitch(); renderListHead(); renderListBody(); updateChrome(); }
  else renderView();
}

function renderView() {
  if (!shellMounted) return;
  const view = $('#view');
  updateChrome();
  if (state.error) {
    const denied = state.error === 'denied';
    view.innerHTML = `<div class="empty">
      <div class="empty-ico">🔒</div>
      <h3>${denied ? 'Sem acesso a esta lista' : 'Algo deu errado'}</h3>
      <p class="muted">${denied ? `A conta <b>${esc(state.user?.email)}</b> não está liberada nas regras do Firestore.` : esc(state.error)}</p>
      <button class="btn ghost" data-action="sign-out">${icon('logout', 18)} Sair</button></div>`;
    return;
  }
  if (state.tab === 'compras') renderCompras(view);
  else if (state.tab === 'ajustes') renderAjustes(view);
  else renderLista(view);
}

// ---------------------------------------------------------------- LISTA
function renderLista(view) {
  view.innerHTML = `
    <nav class="list-switch" id="list-switch" aria-label="Listas"></nav>
    <section class="list-head" id="list-head"></section>
    <label class="search">
      ${icon('search', 18)}
      <input id="search" type="search" placeholder="Buscar ou adicionar item…" autocomplete="off" enterkeyhint="go" value="${esc(state.search)}">
      <button class="icon-btn clear" data-action="clear-search" ${state.search ? '' : 'hidden'} aria-label="Limpar">${icon('x', 16)}</button>
    </label>
    <div id="list-body"></div>`;
  const input = $('#search');
  input.addEventListener('input', () => {
    state.search = input.value;
    $('.search .clear').hidden = !input.value;
    renderListBody();
  });
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && input.value.trim()) {
      e.preventDefault();
      const matches = visibleItems().length;
      if (!matches) openItemSheet({ name: input.value.trim() });
    }
  });
  renderListSwitch();
  renderListHead();
  renderListBody();
}

function renderListSwitch() {
  const nav = $('#list-switch');
  if (!nav) return;
  const cur = currentList();
  nav.innerHTML = allLists().map((l) => {
    const n = state.items.filter((i) => i.needed && itemListId(i) === l.id).length;
    const on = l.id === cur.id;
    return `<button class="ls-chip ${on ? 'active' : ''}" data-action="${on ? 'edit-list' : 'pick-list'}" data-id="${l.id}" aria-pressed="${on}">
      <span class="ls-emoji">${esc(l.emoji || '📋')}</span><span class="ls-name">${esc(l.name)}</span>${n ? `<i class="ls-count">${n}</i>` : ''}${on ? `<span class="ls-edit">${icon('edit', 13)}</span>` : ''}
    </button>`;
  }).join('') + `<button class="ls-chip add" data-action="add-list" aria-label="Nova lista">${icon('plus', 16)} Nova lista</button>`;
  nav.querySelector('.active')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
}

function renderListHead() {
  const head = $('#list-head');
  if (!head) return;
  const items = listItems();
  const needed = items.filter((i) => i.needed).length;
  const total = items.length;
  const freqCount = items.filter((i) => i.frequent).length;
  head.innerHTML = `
    <div class="hero">
      <div>
        <div class="hero-num">${needed}</div>
        <div class="hero-label">${needed === 1 ? 'item para comprar' : 'itens para comprar'}</div>
      </div>
      <div class="hero-side">
        <button class="hero-btn" data-action="frequent">${icon('star', 16)} Frequentes${freqCount ? ` <b>${freqCount}</b>` : ''}</button>
        <small>${total} ${total === 1 ? 'item' : 'itens'} cadastrados</small>
      </div>
    </div>
    <div class="segmented" role="tablist">
      <button class="${state.filter === 'faltando' ? 'active' : ''}" data-action="filter" data-v="faltando">${icon('cart', 16)} Comprar</button>
      <button class="${state.filter === 'todos' ? 'active' : ''}" data-action="filter" data-v="todos">${icon('list', 16)} Todos os itens</button>
    </div>`;
}

function visibleItems() {
  const q = norm(state.search);
  return listItems().filter((i) => (q ? norm(i.name).includes(q) : (state.filter === 'todos' || i.needed)));
}

function renderListBody() {
  const body = $('#list-body');
  if (!body) return;
  if (!state.loaded.items || !state.loaded.categories) { body.innerHTML = skeleton(); return; }

  const q = state.search.trim();
  const list = currentList();
  const isDefault = list.id === DEFAULT_LIST.id;
  const all = listItems(list.id);
  const items = visibleItems();
  const catIds = new Set(state.categories.map((c) => c.id));
  const groups = [...state.categories, { id: '_outros', name: 'Outros', emoji: '📦' }].map((c) => ({
    cat: c,
    items: items.filter((i) => (c.id === '_outros' ? !catIds.has(i.categoryId) : i.categoryId === c.id)),
    all: all.filter((i) => (c.id === '_outros' ? !catIds.has(i.categoryId) : i.categoryId === c.id)),
  }));

  // Estados vazios
  if (!all.length && !q) {
    body.innerHTML = `<div class="empty">
      <div class="empty-ico">${esc(list.emoji || '🛒')}</div><h3>${isDefault ? 'A lista está vazia' : `A lista “${esc(list.name)}” está vazia`}</h3>
      <p class="muted">${isDefault ? 'Cadastre os produtos que vocês costumam comprar. Depois é só marcar o que está faltando.' : 'Adicione o que vocês precisam comprar para esta lista.'}</p>
      <button class="btn primary" data-action="add-item">${icon('plus', 18)} Adicionar primeiro item</button></div>`;
    return;
  }
  if (q && !items.length) {
    body.innerHTML = `<div class="empty compact">
      <p class="muted">Nenhum item encontrado para “${esc(q)}”.</p>
      <button class="btn primary" data-action="add-item" data-name="${esc(q)}">${icon('plus', 18)} Adicionar “${esc(q)}”</button></div>`;
    return;
  }
  if (!q && state.filter === 'faltando' && !items.length) {
    body.innerHTML = `<div class="empty">
      <div class="empty-ico">🎉</div><h3>Nada faltando${isDefault ? '' : ` em “${esc(list.name)}”`}!</h3>
      <p class="muted">Tudo comprado. Que tal registrar quanto foi a compra?</p>
      <div class="btn-row">
        <button class="btn primary" data-action="add-purchase">${icon('receipt', 18)} Registrar compra</button>
        <button class="btn ghost" data-action="filter" data-v="todos">Ver todos os itens</button>
      </div></div>`;
    return;
  }

  const showEmptyCats = !q && state.filter === 'todos' && isDefault;
  body.innerHTML = groups
    .filter((g) => g.items.length || (showEmptyCats && g.cat.id !== '_outros'))
    .map((g) => {
      const collapsed = !q && state.collapsed.has(g.cat.id);
      const neededCount = g.all.filter((i) => i.needed).length;
      const countLabel = state.filter === 'todos' && !q ? `${neededCount}/${g.all.length}` : `${g.items.length}`;
      return `<section class="cat ${collapsed ? 'collapsed' : ''}">
        <div class="cat-head" data-action="toggle-cat" data-id="${g.cat.id}">
          <span class="cat-emoji">${esc(g.cat.emoji || '📦')}</span>
          <span class="cat-name">${esc(g.cat.name)}</span>
          <span class="cat-count ${neededCount ? 'on' : ''}">${countLabel}</span>
          ${g.cat.id !== '_outros' ? `<button class="icon-btn" data-action="add-item" data-cat="${g.cat.id}" aria-label="Adicionar em ${esc(g.cat.name)}">${icon('plus', 18)}</button>` : ''}
          <span class="chev">${icon('chevronDown', 18)}</span>
        </div>
        <ul class="items">
          ${g.items.length ? g.items.map(itemRow).join('') : `<li class="item-empty">Nenhum item. <button class="link" data-action="add-item" data-cat="${g.cat.id}">Adicionar</button></li>`}
        </ul>
      </section>`;
    }).join('');
}

function itemRow(i) {
  const shopping = state.filter === 'faltando' && !state.search;
  const me = by(state.user);
  const who = i.needed && i.neededBy && i.neededBy !== me ? (i.neededByName || i.neededBy.split('@')[0]) : '';
  const best = priceList(i)[0];
  const meta = [
    i.qty ? `<span class="m-qty">${esc(i.qty)}</span>` : '',
    who ? `<span class="m-who">${icon('user', 12)} pedido por ${esc(who)}</span>` : '',
    best ? `<span class="m-price">${money(best.cents)} · ${esc(best.store)}</span>` : '',
  ].filter(Boolean).join('');
  return `<li class="item ${i.needed ? 'needed' : ''}" data-action="toggle-item" data-id="${i.id}">
    <span class="check" aria-hidden="true">${icon('check', 16)}</span>
    <span class="item-text">
      <span class="item-name">${i.frequent ? `<span class="star-mini" title="Frequente">${icon('star', 13)}</span>` : ''}${esc(i.name)}</span>
      ${meta ? `<span class="item-meta">${meta}</span>` : ''}
    </span>
    ${shopping ? `<button class="price-btn" data-action="price-item" data-id="${i.id}" aria-label="Registrar preço de ${esc(i.name)}">R$</button>` : ''}
    <button class="icon-btn more" data-action="edit-item" data-id="${i.id}" aria-label="Editar ${esc(i.name)}">${icon('more', 20)}</button>
  </li>`;
}

const skeleton = () => `<div class="skeleton">${'<div class="sk"></div>'.repeat(4)}</div>`;

function toggleItem(id) {
  const item = state.items.find((i) => i.id === id);
  if (!item) return;
  const needed = !item.needed;
  const prev = { needed: !!item.needed, neededBy: item.neededBy || '', neededByName: item.neededByName || '' };
  write(store.update('items', id, neededPatch(needed)));
  if (navigator.vibrate) navigator.vibrate(8);
  if (!needed && state.filter === 'faltando' && !state.search) {
    toast(`${item.name} comprado ✓`, {
      action: 'Desfazer',
      onAction: () => write(store.update('items', id, { ...prev, updatedAt: Date.now(), updatedBy: by(state.user) })),
    });
  }
}

// ---------------------------------------------------------------- ITEM SHEET
function openItemSheet({ id, name = '', categoryId } = {}) {
  const editing = id ? state.items.find((i) => i.id === id) : null;
  const cats = state.categories;
  const lists = allLists();
  const selList = editing ? itemListId(editing) : currentList().id;
  const lastCatKey = selList === DEFAULT_LIST.id ? 'lastCat' : `lastCat:${selList}`;
  const selected = editing?.categoryId || categoryId || LS.get(lastCatKey, cats[0]?.id);
  openSheet(`
    <form class="sheet-body" autocomplete="off">
      <h2>${editing ? 'Editar item' : 'Novo item'}</h2>
      <label class="field"><span>Nome do produto</span>
        <input name="name" required maxlength="60" placeholder="Ex.: Banana, Fralda, Arroz…" value="${esc(editing?.name ?? name)}" enterkeyhint="done"></label>
      <label class="field"><span>Quantidade <em>(opcional)</em></span>
        <input name="qty" maxlength="30" placeholder="Ex.: 2 kg, 1 pacote, 6 un." value="${esc(editing?.qty || '')}"></label>
      ${lists.length > 1 ? `<div class="field"><span>Lista</span>
        <div class="chips">${lists.map((l) => `
          <label class="chip"><input type="radio" name="list" value="${l.id}" ${l.id === selList ? 'checked' : ''}><span>${esc(l.emoji || '📋')} ${esc(l.name)}</span></label>`).join('')}
        </div>
      </div>` : ''}
      <div class="field"><span>Categoria</span>
        <div class="chips">${cats.map((c) => `
          <label class="chip"><input type="radio" name="cat" value="${c.id}" ${c.id === selected ? 'checked' : ''}><span>${esc(c.emoji)} ${esc(c.name)}</span></label>`).join('')}
        </div>
      </div>
      <label class="toggle-row">
        <span><b>Precisa comprar</b><small>Aparece na aba “Comprar”</small></span>
        <input type="checkbox" name="needed" class="switch" ${editing ? (editing.needed ? 'checked' : '') : 'checked'}>
      </label>
      <label class="toggle-row">
        <span><b>${icon('star', 15, 'inline')} Item frequente</b><small>Entra no atalho “Frequentes” para marcar de uma vez</small></span>
        <input type="checkbox" name="frequent" class="switch" ${editing?.frequent ? 'checked' : ''}>
      </label>
      ${editing ? `<div class="field"><span>Preços por mercado</span>${pricesBlock(editing)}
        <button type="button" class="btn ghost sm" data-s="prices">${icon('tag', 16)} Registrar preço</button></div>` : ''}
      <p class="form-msg" hidden></p>
      <div class="sheet-actions">
        ${editing
          ? `<button type="button" class="btn danger ghost" data-s="delete">${icon('trash', 18)}</button>
             <button type="button" class="btn ghost" data-s="cancel">Cancelar</button>
             <button type="submit" class="btn primary">Salvar</button>`
          : `<button type="button" class="btn ghost" data-s="cancel">Concluir</button>
             <button type="submit" class="btn primary">${icon('plus', 18)} Adicionar</button>`}
      </div>
    </form>`, (root, close) => {
    const form = $('form', root);
    const msg = $('.form-msg', root);
    if (!editing) setTimeout(() => form.name.focus(), 250);
    $('[data-s=cancel]', root).onclick = close;
    $('[data-s=prices]', root)?.addEventListener('click', () => { close(); setTimeout(() => openPriceSheet(editing.id), 230); });
    $('[data-s=delete]', root)?.addEventListener('click', async () => {
      if (await confirmSheet({ title: 'Excluir item?', message: `“${editing.name}” será removido da lista.`, ok: 'Excluir', danger: true })) {
        write(store.remove('items', editing.id));
        close();
        toast('Item excluído');
      }
    });
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const nm = form.name.value.trim().replace(/\s+/g, ' ');
      const qty = form.qty.value.trim();
      const cat = form.cat.value || cats[0]?.id || '';
      const needed = form.needed.checked;
      const frequent = form.frequent.checked;
      const listId = form.list?.value || selList;
      if (!nm) return;
      const now = Date.now();
      if (editing) {
        const neededFields = needed !== !!editing.needed ? neededPatch(needed) : { updatedAt: now, updatedBy: by(state.user) };
        write(store.update('items', editing.id, { name: nm, qty, categoryId: cat, listId, frequent, ...neededFields }));
        close();
        if (listId !== itemListId(editing)) {
          const dest = lists.find((l) => l.id === listId);
          toast(`“${nm}” movido para ${dest ? dest.name : 'outra lista'}`);
        }
        return;
      }
      LS.set(listId === DEFAULT_LIST.id ? 'lastCat' : `lastCat:${listId}`, cat);
      const dup = state.items.find((i) => itemListId(i) === listId && norm(i.name) === norm(nm));
      if (dup) {
        write(store.update('items', dup.id, { ...(dup.needed ? {} : neededPatch(true)), ...(qty ? { qty } : {}), ...(frequent ? { frequent } : {}), updatedAt: now }));
        flash(msg, `“${dup.name}” já existia — marcado para comprar.`);
      } else {
        write(store.set('items', store.newId('items'), { name: nm, qty, categoryId: cat, listId, frequent, prices: {}, createdAt: now, ...neededPatch(needed) }));
        flash(msg, `“${nm}” adicionado ✓`);
      }
      form.name.value = '';
      form.qty.value = '';
      form.frequent.checked = false;
      form.name.focus();
      if (state.search) { state.search = ''; const s = $('#search'); if (s) { s.value = ''; $('.search .clear').hidden = true; } renderListBody(); }
    });
  });
}

function flash(el, text) {
  el.textContent = text;
  el.hidden = false;
  clearTimeout(el._t);
  el._t = setTimeout(() => { el.hidden = true; }, 2500);
}

// ---------------------------------------------------------------- FREQUENTES
function openFrequentSheet() {
  const freq = listItems().filter((i) => i.frequent);
  const catName = (id) => state.categories.find((c) => c.id === id);
  if (!freq.length) {
    openSheet(`<div class="sheet-body">
      <h2>${icon('star', 20, 'inline')} Itens frequentes</h2>
      <p class="muted">Você ainda não tem itens frequentes. Para criar, toque nos <b>⋯</b> de um item e ative <b>“Item frequente”</b> — ou marque ao cadastrar.</p>
      <p class="muted small">Depois, este atalho marca todos de uma vez para comprar (ex.: a compra do mês).</p>
      <div class="sheet-actions"><button type="button" class="btn primary" data-s="ok">Entendi</button></div></div>`,
    (root, close) => { $('[data-s=ok]', root).onclick = close; });
    return;
  }
  const pending = freq.filter((i) => !i.needed).length;
  openSheet(`<div class="sheet-body">
    <h2>${icon('star', 20, 'inline')} Itens frequentes</h2>
    <p class="muted small">Desmarque o que ainda tem em casa e toque em “Marcar para comprar”.</p>
    <div class="freq-tools"><button type="button" class="link" data-s="all">Selecionar todos</button><button type="button" class="link" data-s="none">Limpar seleção</button></div>
    <ul class="freq-list">
      ${freq.map((i) => {
        const c = catName(i.categoryId);
        return `<li><label>
          <input type="checkbox" value="${i.id}" ${i.needed ? 'checked disabled' : 'checked'}>
          <span class="check" aria-hidden="true">${icon('check', 16)}</span>
          <span class="freq-name">${esc(i.name)}<small>${c ? `${esc(c.emoji)} ${esc(c.name)}` : ''}${i.needed ? ' · já está na lista' : ''}</small></span>
        </label></li>`;
      }).join('')}
    </ul>
    <div class="sheet-actions">
      <button type="button" class="btn ghost" data-s="cancel">Cancelar</button>
      <button type="button" class="btn primary" data-s="go" ${pending ? '' : 'disabled'}>Marcar para comprar</button>
    </div></div>`, (root, close) => {
    const boxes = () => [...root.querySelectorAll('input[type=checkbox]:not([disabled])')];
    const go = $('[data-s=go]', root);
    const refresh = () => {
      const n = boxes().filter((b) => b.checked).length;
      go.disabled = !n;
      go.textContent = n ? `Marcar ${n} para comprar` : 'Nada selecionado';
    };
    root.addEventListener('change', refresh);
    $('[data-s=all]', root).onclick = () => { boxes().forEach((b) => { b.checked = true; }); refresh(); };
    $('[data-s=none]', root).onclick = () => { boxes().forEach((b) => { b.checked = false; }); refresh(); };
    $('[data-s=cancel]', root).onclick = close;
    go.onclick = () => {
      const ids = boxes().filter((b) => b.checked).map((b) => b.value);
      if (!ids.length) return;
      const patch = neededPatch(true);
      write(store.batch(ids.map((id) => ({ type: 'update', coll: 'items', id, data: patch }))));
      close();
      toast(`${ids.length} ${ids.length === 1 ? 'item marcado' : 'itens marcados'} para comprar ✓`);
    };
    refresh();
  });
}

// ---------------------------------------------------------------- PREÇOS
function pricesBlock(item) {
  const list = priceList(item);
  if (!list.length) return '<p class="muted small no-margin">Nenhum preço registrado ainda.</p>';
  return `<ul class="price-list">${list.map((p, k) => `
    <li class="${k === 0 && list.length > 1 ? 'best' : ''}">
      <span class="pl-store">${esc(p.store)}${k === 0 && list.length > 1 ? '<em>mais barato</em>' : ''}<small>${p.date ? dateLabel(p.date) : ''}</small></span>
      <span class="pl-price">${money(p.cents)}</span>
    </li>`).join('')}</ul>`;
}

function openPriceSheet(id) {
  const item = state.items.find((i) => i.id === id);
  if (!item) return;
  const stores = knownStores();
  const lastStore = LS.get('lastStore', stores[0] || '');
  const list = priceList(item);
  openSheet(`
    <form class="sheet-body" autocomplete="off">
      <h2>Preço · ${esc(item.name)}</h2>
      <label class="amount">
        <span class="amount-cur">R$</span>
        <input name="amount" inputmode="numeric" placeholder="0,00" aria-label="Preço">
      </label>
      <label class="field"><span>Supermercado</span>
        <input name="store" required maxlength="50" list="stores-dl2" placeholder="Ex.: Carrefour" value="${esc(lastStore)}"></label>
      <datalist id="stores-dl2">${stores.map((s) => `<option value="${esc(s)}">`).join('')}</datalist>
      ${stores.length ? `<div class="chips small">${stores.slice(0, 6).map((s) => `<button type="button" class="chip-btn" data-store="${esc(s)}">${esc(s)}</button>`).join('')}</div>` : ''}
      ${list.length ? `<div class="field"><span>Preços registrados</span>
        <ul class="price-list">${list.map((p, k) => `
          <li class="${k === 0 && list.length > 1 ? 'best' : ''}">
            <span class="pl-store">${esc(p.store)}${k === 0 && list.length > 1 ? '<em>mais barato</em>' : ''}<small>${p.date ? dateLabel(p.date) : ''}</small></span>
            <span class="pl-price">${money(p.cents)}</span>
            <button type="button" class="icon-btn" data-del="${esc(storeKey(p.store))}" aria-label="Remover preço de ${esc(p.store)}">${icon('x', 16)}</button>
          </li>`).join('')}</ul></div>` : ''}
      <p class="form-msg error" hidden></p>
      <div class="sheet-actions">
        <button type="button" class="btn ghost" data-s="cancel">Fechar</button>
        <button type="submit" class="btn primary">Salvar preço</button>
      </div>
    </form>`, (root, close) => {
    const form = $('form', root);
    const msg = $('.form-msg', root);
    const amount = form.amount;
    amount.addEventListener('input', () => {
      const digits = amount.value.replace(/\D/g, '').replace(/^0+/, '').slice(0, 8);
      amount.value = digits ? centsToInput(Number(digits)) : '';
    });
    setTimeout(() => amount.focus(), 250);
    root.querySelectorAll('[data-store]').forEach((b) => b.addEventListener('click', () => { form.store.value = b.dataset.store; }));
    root.querySelectorAll('[data-del]').forEach((b) => b.addEventListener('click', () => {
      const prices = { ...(item.prices || {}) };
      delete prices[b.dataset.del];
      write(store.update('items', item.id, { prices, updatedAt: Date.now(), updatedBy: by(state.user) }));
      b.closest('li').remove();
    }));
    $('[data-s=cancel]', root).onclick = close;
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const cents = Number(amount.value.replace(/\D/g, '')) || 0;
      const storeName = form.store.value.trim().replace(/\s+/g, ' ');
      if (!cents) { flash(msg, 'Informe o preço.'); amount.focus(); return; }
      if (!storeName) { flash(msg, 'Informe o supermercado.'); form.store.focus(); return; }
      const prices = { ...(item.prices || {}), [storeKey(storeName)]: { cents, store: storeName, date: todayISO() } };
      write(store.update('items', item.id, { prices, updatedAt: Date.now(), updatedBy: by(state.user) }));
      LS.set('lastStore', storeName);
      const best = Object.values(prices).sort((a, b) => a.cents - b.cents)[0];
      close();
      toast(best.cents < cents
        ? `${item.name}: ${money(cents)} · mais barato no ${best.store} (${money(best.cents)})`
        : `${item.name}: ${money(cents)} no ${storeName} ✓`, { duration: 4500 });
    });
  });
}

// ---------------------------------------------------------------- COMPRAS
function comprasTabs() {
  return `<div class="segmented top">
    <button class="${state.comprasView !== 'ano' ? 'active' : ''}" data-action="compras-view" data-v="mes">${icon('calendar', 16)} Mês</button>
    <button class="${state.comprasView === 'ano' ? 'active' : ''}" data-action="compras-view" data-v="ano">${icon('chart', 16)} Ano</button>
  </div>`;
}

function renderCompras(view) {
  if (!state.loaded.purchases) { view.innerHTML = skeleton(); return; }
  if (state.comprasView === 'ano') { renderAno(view); return; }
  const ym = state.month;
  const list = state.purchases.filter((p) => (p.date || '').startsWith(ym));
  const total = list.reduce((s, p) => s + (p.amountCents || 0), 0);
  const avg = list.length ? Math.round(total / list.length) : 0;

  const months = Array.from({ length: 6 }, (_, k) => shiftMonth(ym, k - 5));
  const totals = months.map((m) => state.purchases.filter((p) => (p.date || '').startsWith(m)).reduce((s, p) => s + (p.amountCents || 0), 0));
  const max = Math.max(...totals, 1);

  view.innerHTML = `${comprasTabs()}
    <div class="month-nav">
      <button class="icon-btn" data-action="month" data-d="-1" aria-label="Mês anterior">${icon('chevronLeft', 20)}</button>
      <div class="month-label">${monthLabel(ym)}</div>
      <button class="icon-btn" data-action="month" data-d="1" ${ym >= currentMonth() ? 'disabled' : ''} aria-label="Próximo mês">${icon('chevronRight', 20)}</button>
    </div>
    <section class="summary">
      <div class="summary-label">Total gasto no mês</div>
      <div class="summary-total">${money(total)}</div>
      <div class="summary-row">
        <div><b>${list.length}</b><span>${list.length === 1 ? 'compra' : 'compras'}</span></div>
        <div><b>${money(avg)}</b><span>média por compra</span></div>
      </div>
    </section>
    <section class="card chart" aria-label="Gastos dos últimos 6 meses">
      <div class="card-title">Últimos 6 meses</div>
      <div class="bars">
        ${months.map((m, k) => `<button class="bar ${m === ym ? 'on' : ''}" data-action="goto-month" data-m="${m}" title="${monthLabel(m)}: ${money(totals[k])}">
          <span class="bar-val">${totals[k] ? Math.round(totals[k] / 100) : ''}</span>
          <span class="bar-fill" style="height:${Math.max(4, (totals[k] / max) * 100)}%"></span>
          <span class="bar-lbl">${monthShort(m)}</span></button>`).join('')}
      </div>
    </section>
    <div class="section-title">Compras de ${monthLabel(ym).split(' ')[0].toLowerCase()}</div>
    ${list.length ? `<div class="purchases">${list.map(purchaseRow).join('')}</div>` : `
      <div class="empty compact">
        <div class="empty-ico">🧾</div>
        <p class="muted">Nenhuma compra registrada neste mês.</p>
        <button class="btn primary" data-action="add-purchase">${icon('plus', 18)} Registrar compra</button>
      </div>`}`;
}

function renderAno(view) {
  const y = state.year;
  const nowY = new Date().getFullYear();
  const list = state.purchases.filter((p) => (p.date || '').startsWith(`${y}-`));
  const total = list.reduce((s, p) => s + (p.amountCents || 0), 0);
  const months = Array.from({ length: 12 }, (_, k) => `${y}-${pad(k + 1)}`);
  const totals = months.map((m) => list.filter((p) => p.date.startsWith(m)).reduce((s, p) => s + (p.amountCents || 0), 0));
  const max = Math.max(...totals, 1);
  const elapsed = y < nowY ? 12 : y === nowY ? new Date().getMonth() + 1 : 0;
  const avgMonth = elapsed ? Math.round(total / elapsed) : 0;
  const topIdx = totals.indexOf(Math.max(...totals));

  const byStore = new Map();
  for (const p of list) {
    const k = norm(p.store || '?');
    const cur = byStore.get(k) || { name: (p.store || 'Sem nome').trim(), total: 0, n: 0 };
    cur.total += p.amountCents || 0;
    cur.n++;
    byStore.set(k, cur);
  }
  const stores = [...byStore.values()].sort((a, b) => b.total - a.total);
  const topStore = stores[0]?.total || 1;

  view.innerHTML = `${comprasTabs()}
    <div class="month-nav">
      <button class="icon-btn" data-action="year" data-d="-1" aria-label="Ano anterior">${icon('chevronLeft', 20)}</button>
      <div class="month-label">${y}</div>
      <button class="icon-btn" data-action="year" data-d="1" ${y >= nowY ? 'disabled' : ''} aria-label="Próximo ano">${icon('chevronRight', 20)}</button>
    </div>
    <section class="summary">
      <div class="summary-label">Total gasto em ${y}</div>
      <div class="summary-total">${money(total)}</div>
      <div class="summary-row">
        <div><b>${list.length}</b><span>${list.length === 1 ? 'compra' : 'compras'}</span></div>
        <div><b>${money(avgMonth)}</b><span>média por mês</span></div>
      </div>
    </section>
    <section class="card chart" aria-label="Gastos por mês em ${y}">
      <div class="card-title row">Mês a mês ${total ? `<span class="muted small no-case">maior: ${monthShort(months[topIdx])} · ${money(totals[topIdx])}</span>` : ''}</div>
      <div class="bars twelve">
        ${months.map((m, k) => `<button class="bar ${k === topIdx && totals[k] ? 'on' : ''}" data-action="year-month" data-m="${m}" title="${monthLabel(m)}: ${money(totals[k])}">
          <span class="bar-fill" style="height:${totals[k] ? Math.max(4, (totals[k] / max) * 100) : 2}%"></span>
          <span class="bar-lbl">${monthShort(m).charAt(0)}</span></button>`).join('')}
      </div>
      <p class="muted small center no-margin">Toque em um mês para ver as compras</p>
    </section>
    <section class="card">
      <div class="card-title">Por supermercado</div>
      ${stores.length ? `<ul class="store-rank">${stores.map((st) => `
        <li>
          <div class="sr-top"><span class="sr-name">${esc(st.name)}</span><span class="sr-total">${money(st.total)}</span></div>
          <div class="sr-bar"><span style="width:${Math.max(3, (st.total / topStore) * 100)}%"></span></div>
          <div class="sr-meta">${st.n} ${st.n === 1 ? 'compra' : 'compras'} · média ${money(Math.round(st.total / st.n))} · ${Math.round((st.total / (total || 1)) * 100)}% do ano</div>
        </li>`).join('')}</ul>` : '<p class="muted small no-margin">Nenhuma compra registrada neste ano.</p>'}
    </section>
    ${list.length ? `<button class="btn ghost block export" data-action="export-csv">${icon('download', 18)} Exportar compras de ${y} (Excel/CSV)</button>` : ''}`;
}

function exportCsv(year) {
  const list = state.purchases.filter((p) => (p.date || '').startsWith(`${year}-`)).sort((a, b) => a.date.localeCompare(b.date));
  const rows = [['Data', 'Supermercado', 'Valor (R$)', 'Observação', 'Nota anexada', 'Registrado por']];
  for (const p of list) {
    const [yy, mm, dd] = p.date.split('-');
    rows.push([`${dd}/${mm}/${yy}`, p.store || '', ((p.amountCents || 0) / 100).toFixed(2).replace('.', ','), p.note || '', p.hasReceipt ? 'Sim' : 'Não', p.createdBy || '']);
  }
  const csv = '﻿' + rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(';')).join('\r\n');
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  const a = Object.assign(document.createElement('a'), { href: url, download: `nossa-lista-compras-${year}.csv` });
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
  toast(`Arquivo de ${year} gerado ✓`);
}

function purchaseRow(p) {
  const initial = (p.store || '?').trim().charAt(0).toUpperCase();
  return `<button class="purchase" data-action="open-purchase" data-id="${p.id}">
    <span class="p-avatar">${esc(initial)}</span>
    <span class="p-main">
      <span class="p-store">${esc(p.store || 'Sem nome')}</span>
      <span class="p-meta">${dateLabel(p.date)}${p.note ? ` · ${esc(p.note)}` : ''}</span>
    </span>
    <span class="p-side">
      <span class="p-amount">${money(p.amountCents)}</span>
      ${p.hasReceipt ? `<span class="p-clip">${icon('clip', 13)} nota</span>` : ''}
    </span>
  </button>`;
}

function knownStores() {
  const count = new Map();
  const names = [...state.purchases.map((p) => p.store), ...state.items.flatMap((i) => priceList(i).map((p) => p.store))];
  for (const raw of names) {
    const s = (raw || '').trim();
    if (!s) continue;
    const k = norm(s);
    const cur = count.get(k) || { name: s, n: 0 };
    cur.n++;
    count.set(k, cur);
  }
  return [...count.values()].sort((a, b) => b.n - a.n).map((x) => x.name);
}

function openPurchaseSheet(id) {
  const editing = id ? state.purchases.find((p) => p.id === id) : null;
  const stores = knownStores();
  let receipt = { status: editing?.hasReceipt ? 'existing' : 'none', data: null, bytes: 0 };

  openSheet(`
    <form class="sheet-body" autocomplete="off">
      <h2>${editing ? 'Editar compra' : 'Nova compra'}</h2>
      <label class="amount">
        <span class="amount-cur">R$</span>
        <input name="amount" inputmode="numeric" placeholder="0,00" value="${centsToInput(editing?.amountCents)}" aria-label="Valor da compra">
      </label>
      <div class="grid-2">
        <label class="field"><span>Data</span><input type="date" name="date" required max="${todayISO()}" value="${editing?.date || todayISO()}"></label>
        <label class="field"><span>Supermercado</span><input name="store" required maxlength="50" list="stores-dl" placeholder="Ex.: Carrefour" value="${esc(editing?.store || '')}"></label>
      </div>
      <datalist id="stores-dl">${stores.map((s) => `<option value="${esc(s)}">`).join('')}</datalist>
      ${stores.length ? `<div class="chips small">${stores.slice(0, 6).map((s) => `<button type="button" class="chip-btn" data-store="${esc(s)}">${esc(s)}</button>`).join('')}</div>` : ''}
      <label class="field"><span>Observação <em>(opcional)</em></span>
        <input name="note" maxlength="80" placeholder="Ex.: compra do mês, cartão de crédito" value="${esc(editing?.note || '')}"></label>
      <div class="field"><span>Foto da nota <em>(opcional)</em></span>
        <div class="receipt-box" id="receipt-box"></div>
        <input type="file" accept="image/*" capture="environment" id="rc-camera" hidden>
        <input type="file" accept="image/*" id="rc-gallery" hidden>
      </div>
      <p class="form-msg error" hidden></p>
      <div class="sheet-actions">
        ${editing ? `<button type="button" class="btn danger ghost" data-s="delete">${icon('trash', 18)}</button>` : ''}
        <button type="button" class="btn ghost" data-s="cancel">Cancelar</button>
        <button type="submit" class="btn primary">Salvar</button>
      </div>
    </form>`, (root, close) => {
    const form = $('form', root);
    const msg = $('.form-msg', root);
    const box = $('#receipt-box', root);

    // Máscara de valor: digita só números, preenche da direita (centavos)
    const amount = form.amount;
    amount.addEventListener('input', () => {
      const digits = amount.value.replace(/\D/g, '').replace(/^0+/, '').slice(0, 9);
      amount.value = digits ? centsToInput(Number(digits)) : '';
    });
    if (!editing) setTimeout(() => amount.focus(), 250);

    root.querySelectorAll('[data-store]').forEach((b) => b.addEventListener('click', () => { form.store.value = b.dataset.store; }));

    const drawReceipt = () => {
      if (receipt.status === 'loading') {
        box.innerHTML = `<div class="receipt-loading"><span class="spinner"></span> Preparando foto…</div>`;
      } else if (receipt.status === 'new' || receipt.status === 'existing') {
        box.innerHTML = `<div class="receipt-preview">
          ${receipt.status === 'new' ? `<img src="${receipt.data}" alt="Foto da nota">` : `<div class="receipt-existing">${icon('clip', 18)} Nota anexada</div>`}
          <div class="receipt-actions">
            ${receipt.status === 'new' ? `<span class="muted small">${kb(receipt.bytes)}</span>` : ''}
            <button type="button" class="btn ghost sm" data-rc="camera">${icon('camera', 16)} Trocar</button>
            <button type="button" class="btn ghost sm danger" data-rc="remove">${icon('trash', 16)} Remover</button>
          </div></div>`;
      } else {
        box.innerHTML = `<div class="receipt-pick">
          <button type="button" class="pick" data-rc="camera">${icon('camera', 24)}<span>Tirar foto</span></button>
          <button type="button" class="pick" data-rc="gallery">${icon('image', 24)}<span>Da galeria</span></button></div>`;
      }
      box.querySelectorAll('[data-rc]').forEach((b) => b.addEventListener('click', () => {
        const a = b.dataset.rc;
        if (a === 'camera') $('#rc-camera', root).click();
        else if (a === 'gallery') $('#rc-gallery', root).click();
        else if (a === 'remove') { receipt = { status: 'removed', data: null, bytes: 0 }; drawReceipt(); }
      }));
    };
    const onFile = async (e) => {
      const file = e.target.files?.[0];
      e.target.value = '';
      if (!file) return;
      const prev = receipt;
      receipt = { status: 'loading' };
      drawReceipt();
      try {
        const r = await compressImage(file);
        receipt = { status: 'new', data: r.data, bytes: r.bytes };
      } catch (err) {
        receipt = prev;
        flash(msg, err.message);
      }
      drawReceipt();
    };
    $('#rc-camera', root).addEventListener('change', onFile);
    $('#rc-gallery', root).addEventListener('change', onFile);
    drawReceipt();

    $('[data-s=cancel]', root).onclick = close;
    $('[data-s=delete]', root)?.addEventListener('click', async () => {
      if (await confirmSheet({ title: 'Excluir compra?', message: `${editing.store} · ${money(editing.amountCents)} em ${dateLabel(editing.date)}.`, ok: 'Excluir', danger: true })) {
        const ops = [{ type: 'delete', coll: 'purchases', id: editing.id }];
        if (editing.hasReceipt) ops.push({ type: 'delete', coll: 'receipts', id: editing.id });
        write(store.batch(ops));
        close();
        toast('Compra excluída');
      }
    });

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const cents = Number(amount.value.replace(/\D/g, '')) || 0;
      const storeName = form.store.value.trim().replace(/\s+/g, ' ');
      const date = form.date.value;
      if (!cents) { flash(msg, 'Informe o valor da compra.'); amount.focus(); return; }
      if (!storeName) { flash(msg, 'Informe o supermercado.'); form.store.focus(); return; }
      if (!date) { flash(msg, 'Informe a data.'); return; }
      if (receipt.status === 'loading') { flash(msg, 'Aguarde a foto terminar de carregar.'); return; }

      const now = Date.now();
      const pid = editing?.id || store.newId('purchases');
      const hasReceipt = receipt.status === 'new' || receipt.status === 'existing';
      const data = { date, amountCents: cents, store: storeName, note: form.note.value.trim(), hasReceipt, updatedAt: now, updatedBy: by(state.user) };
      const ops = editing
        ? [{ type: 'update', coll: 'purchases', id: pid, data }]
        : [{ type: 'set', coll: 'purchases', id: pid, data: { ...data, createdAt: now, createdBy: by(state.user) } }];
      if (receipt.status === 'new') ops.push({ type: 'set', coll: 'receipts', id: pid, data: { data: receipt.data, createdAt: now } });
      if (receipt.status === 'removed' && editing?.hasReceipt) ops.push({ type: 'delete', coll: 'receipts', id: pid });
      write(store.batch(ops));
      LS.set('lastStore', storeName);
      if (date.slice(0, 7) !== state.month) { state.month = date.slice(0, 7); }
      close();
      toast(editing ? 'Compra atualizada' : 'Compra registrada ✓');
      if (state.tab !== 'compras') { state.tab = 'compras'; LS.set('tab', 'compras'); }
      renderView();
    });
  });
}

function openPurchaseDetail(id) {
  const p = state.purchases.find((x) => x.id === id);
  if (!p) return;
  openSheet(`
    <div class="sheet-body">
      <div class="detail-head">
        <span class="p-avatar lg">${esc((p.store || '?').charAt(0).toUpperCase())}</span>
        <div><h2>${esc(p.store)}</h2><div class="muted">${dateLong(p.date)}</div></div>
      </div>
      <div class="detail-amount">${money(p.amountCents)}</div>
      ${p.note ? `<p class="detail-note">${esc(p.note)}</p>` : ''}
      ${p.hasReceipt ? `<div class="detail-receipt" id="detail-receipt"><div class="receipt-loading"><span class="spinner"></span> Carregando nota…</div></div>` : `<p class="muted small">Sem foto da nota.</p>`}
      ${p.createdBy && store.mode !== 'demo' ? `<p class="muted small">Registrado por ${esc(p.createdBy)}</p>` : ''}
      <div class="sheet-actions">
        <button type="button" class="btn ghost" data-s="close">Fechar</button>
        <button type="button" class="btn primary" data-s="edit">${icon('edit', 18)} Editar</button>
      </div>
    </div>`, async (root, close) => {
    $('[data-s=close]', root).onclick = close;
    $('[data-s=edit]', root).onclick = () => { close(); setTimeout(() => openPurchaseSheet(id), 230); };
    if (p.hasReceipt) {
      const box = $('#detail-receipt', root);
      try {
        const r = await store.get('receipts', id);
        if (r?.data) {
          box.innerHTML = `<img src="${r.data}" alt="Nota fiscal" data-zoom><small class="muted">Toque na foto para ampliar</small>`;
          $('[data-zoom]', box).addEventListener('click', () => openViewer(r.data));
        } else box.innerHTML = `<p class="muted small">Nota não encontrada${state.online ? '' : ' (sem conexão)'}.</p>`;
      } catch (e) {
        box.innerHTML = `<p class="muted small">Não foi possível carregar a nota${state.online ? '' : ' (sem conexão)'}.</p>`;
      }
    }
  });
}

function openViewer(src) {
  const d = document.createElement('dialog');
  d.className = 'viewer';
  d.innerHTML = `<button class="icon-btn viewer-close" aria-label="Fechar">${icon('x', 22)}</button><img src="${src}" alt="Nota fiscal">`;
  document.body.appendChild(d);
  d.showModal();
  const close = () => { d.close(); d.remove(); };
  d.querySelector('.viewer-close').onclick = close;
  d.addEventListener('cancel', (e) => { e.preventDefault(); close(); });
}

// ---------------------------------------------------------------- AJUSTES
function renderAjustes(view) {
  const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent);
  const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  const counts = new Map();
  state.items.forEach((i) => counts.set(i.categoryId, (counts.get(i.categoryId) || 0) + 1));

  view.innerHTML = `
    <section class="card">
      <div class="card-title">Conta</div>
      <div class="account">
        ${state.user?.photo ? `<img class="p-avatar" src="${esc(state.user.photo)}" alt="" referrerpolicy="no-referrer">` : `<span class="p-avatar">${esc((state.user?.name || state.user?.email || '?').charAt(0).toUpperCase())}</span>`}
        <div class="account-info"><b>${esc(state.user?.name || state.user?.email || '')}</b><span class="muted small">${store.mode === 'demo' ? 'Dados apenas neste aparelho' : esc(state.user?.email || '')}</span></div>
        ${store.mode !== 'demo' ? `<button class="btn ghost sm" data-action="sign-out">${icon('logout', 16)} Sair</button>` : ''}
      </div>
    </section>

    <section class="card">
      <div class="card-title row">Listas <button class="btn ghost sm" data-action="add-list">${icon('plus', 16)} Nova</button></div>
      <ul class="cat-admin">
        ${allLists().map((l, idx, arr) => {
          const n = listItems(l.id).length;
          return `<li>
            <span class="cat-emoji">${esc(l.emoji || '📋')}</span>
            <span class="cat-admin-name">${esc(l.name)}<small>${n} ${n === 1 ? 'item' : 'itens'}${l.id === DEFAULT_LIST.id ? ' · principal' : ''}</small></span>
            <button class="icon-btn" data-action="list-move" data-id="${l.id}" data-d="-1" ${idx === 0 ? 'disabled' : ''} aria-label="Subir">${icon('up', 18)}</button>
            <button class="icon-btn" data-action="list-move" data-id="${l.id}" data-d="1" ${idx === arr.length - 1 ? 'disabled' : ''} aria-label="Descer">${icon('down', 18)}</button>
            <button class="icon-btn" data-action="edit-list" data-id="${l.id}" aria-label="Editar">${icon('edit', 18)}</button>
          </li>`;
        }).join('')}
      </ul>
    </section>

    <section class="card">
      <div class="card-title row">Categorias <button class="btn ghost sm" data-action="add-category">${icon('plus', 16)} Nova</button></div>
      <ul class="cat-admin">
        ${state.categories.map((c, idx) => `
          <li>
            <span class="cat-emoji">${esc(c.emoji || '📦')}</span>
            <span class="cat-admin-name">${esc(c.name)}<small>${counts.get(c.id) || 0} ${(counts.get(c.id) || 0) === 1 ? 'item' : 'itens'}</small></span>
            <button class="icon-btn" data-action="cat-move" data-id="${c.id}" data-d="-1" ${idx === 0 ? 'disabled' : ''} aria-label="Subir">${icon('up', 18)}</button>
            <button class="icon-btn" data-action="cat-move" data-id="${c.id}" data-d="1" ${idx === state.categories.length - 1 ? 'disabled' : ''} aria-label="Descer">${icon('down', 18)}</button>
            <button class="icon-btn" data-action="edit-category" data-id="${c.id}" aria-label="Editar">${icon('edit', 18)}</button>
          </li>`).join('')}
      </ul>
    </section>

    ${standalone ? '' : `
    <section class="card">
      <div class="card-title">Instalar no celular</div>
      ${state.installPrompt ? `<button class="btn primary block" data-action="install">${icon('download', 18)} Instalar o Nossa Lista</button>` : ''}
      <ol class="howto">
        ${isIOS
          ? '<li>Abra este endereço no <b>Safari</b>.</li><li>Toque em <b>Compartilhar</b> (quadrado com seta).</li><li>Escolha <b>Adicionar à Tela de Início</b>.</li>'
          : '<li>Abra este endereço no <b>Chrome</b>.</li><li>Toque no menu <b>⋮</b>.</li><li>Escolha <b>Instalar app</b> ou <b>Adicionar à tela inicial</b>.</li>'}
      </ol>
    </section>`}

    <section class="card about">
      ${LOGO}
      <div><b>NOSSA LISTA</b><span class="muted small">Versão ${APP_VERSION} · ${store.mode === 'demo' ? 'modo demonstração' : 'Firebase'}</span></div>
    </section>`;
}

function openCategorySheet(id) {
  const editing = id ? state.categories.find((c) => c.id === id) : null;
  const itemCount = editing ? state.items.filter((i) => i.categoryId === id).length : 0;
  openSheet(`
    <form class="sheet-body" autocomplete="off">
      <h2>${editing ? 'Editar categoria' : 'Nova categoria'}</h2>
      <div class="grid-emoji">
        <label class="field emoji-field"><span>Ícone</span><input name="emoji" maxlength="8" value="${esc(editing?.emoji || '🛒')}"></label>
        <label class="field"><span>Nome</span><input name="name" required maxlength="30" placeholder="Ex.: Pet, Farmácia" value="${esc(editing?.name || '')}"></label>
      </div>
      <div class="emoji-grid">${EMOJIS.map((e) => `<button type="button" data-emoji="${e}">${e}</button>`).join('')}</div>
      <p class="form-msg error" hidden></p>
      <div class="sheet-actions">
        ${editing ? `<button type="button" class="btn danger ghost" data-s="delete">${icon('trash', 18)}</button>` : ''}
        <button type="button" class="btn ghost" data-s="cancel">Cancelar</button>
        <button type="submit" class="btn primary">Salvar</button>
      </div>
    </form>`, (root, close) => {
    const form = $('form', root);
    root.querySelectorAll('[data-emoji]').forEach((b) => b.addEventListener('click', () => { form.emoji.value = b.dataset.emoji; }));
    $('[data-s=cancel]', root).onclick = close;
    $('[data-s=delete]', root)?.addEventListener('click', async () => {
      const message = itemCount
        ? `A categoria “${editing.name}” e os ${itemCount} itens dela serão excluídos.`
        : `A categoria “${editing.name}” será excluída.`;
      if (await confirmSheet({ title: 'Excluir categoria?', message, ok: 'Excluir', danger: true })) {
        const ops = [{ type: 'delete', coll: 'categories', id: editing.id }];
        state.items.filter((i) => i.categoryId === editing.id).forEach((i) => ops.push({ type: 'delete', coll: 'items', id: i.id }));
        write(store.batch(ops));
        close();
        toast('Categoria excluída');
      }
    });
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = form.name.value.trim();
      const emoji = form.emoji.value.trim() || '📦';
      if (!name) return;
      if (editing) write(store.update('categories', editing.id, { name, emoji }));
      else {
        const order = Math.max(-1, ...state.categories.map((c) => c.order ?? 0)) + 1;
        write(store.set('categories', store.newId('categories'), { name, emoji, order, createdAt: Date.now() }));
      }
      close();
    });
  });
}

function openListSheet(id) {
  const editing = id ? allLists().find((l) => l.id === id) : null;
  const isDefault = editing?.id === DEFAULT_LIST.id;
  const itemCount = editing ? listItems(editing.id).length : 0;
  const existing = new Set(allLists().map((l) => norm(l.name)));
  const sugg = LIST_SUGGESTIONS.filter(([, n]) => !existing.has(norm(n)));
  openSheet(`
    <form class="sheet-body" autocomplete="off">
      <h2>${editing ? 'Editar lista' : 'Nova lista'}</h2>
      ${!editing && sugg.length ? `<div class="chips small">${sugg.map(([e, n]) => `<button type="button" class="chip-btn" data-sugg="${esc(e)}|${esc(n)}">${e} ${esc(n)}</button>`).join('')}</div>` : ''}
      <div class="grid-emoji">
        <label class="field emoji-field"><span>Ícone</span><input name="emoji" maxlength="8" value="${esc(editing?.emoji || '📋')}"></label>
        <label class="field"><span>Nome da lista</span><input name="name" required maxlength="30" placeholder="Ex.: Natal, Benício, Festa" value="${esc(editing?.name || '')}"></label>
      </div>
      <div class="emoji-grid">${LIST_EMOJIS.map((e) => `<button type="button" data-emoji="${e}">${e}</button>`).join('')}</div>
      ${isDefault ? '<p class="muted small">Esta é a lista principal. Ela pode ser renomeada, mas não excluída.</p>' : ''}
      <p class="form-msg error" hidden></p>
      <div class="sheet-actions">
        ${editing && !isDefault ? `<button type="button" class="btn danger ghost" data-s="delete">${icon('trash', 18)}</button>` : ''}
        <button type="button" class="btn ghost" data-s="cancel">Cancelar</button>
        <button type="submit" class="btn primary">${editing ? 'Salvar' : 'Criar lista'}</button>
      </div>
    </form>`, (root, close) => {
    const form = $('form', root);
    const msg = $('.form-msg', root);
    if (!editing) setTimeout(() => form.name.focus(), 250);
    root.querySelectorAll('[data-emoji]').forEach((b) => b.addEventListener('click', () => { form.emoji.value = b.dataset.emoji; }));
    root.querySelectorAll('[data-sugg]').forEach((b) => b.addEventListener('click', () => {
      const [e, n] = b.dataset.sugg.split('|');
      form.emoji.value = e;
      form.name.value = n;
    }));
    $('[data-s=cancel]', root).onclick = close;
    $('[data-s=delete]', root)?.addEventListener('click', async () => {
      const message = itemCount
        ? `A lista “${editing.name}” e os ${itemCount} ${itemCount === 1 ? 'item' : 'itens'} dela serão excluídos.`
        : `A lista “${editing.name}” será excluída.`;
      if (await confirmSheet({ title: 'Excluir lista?', message, ok: 'Excluir', danger: true })) {
        const ops = [{ type: 'delete', coll: 'lists', id: editing.id }];
        listItems(editing.id).forEach((i) => ops.push({ type: 'delete', coll: 'items', id: i.id }));
        write(store.batch(ops));
        if (state.listId === editing.id) setList(DEFAULT_LIST.id);
        close();
        toast('Lista excluída');
      }
    });
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = form.name.value.trim().replace(/\s+/g, ' ');
      const emoji = form.emoji.value.trim() || '📋';
      if (!name) return;
      const clash = allLists().find((l) => l.id !== editing?.id && norm(l.name) === norm(name));
      if (clash) { flash(msg, `Já existe uma lista chamada “${clash.name}”.`); return; }
      if (editing) {
        const exists = state.lists.some((l) => l.id === editing.id);
        write(exists
          ? store.update('lists', editing.id, { name, emoji })
          : store.set('lists', editing.id, { name, emoji, order: 0, createdAt: Date.now() }));
        close();
        return;
      }
      const order = Math.max(0, ...allLists().map((l) => l.order ?? 0)) + 1;
      const lid = store.newId('lists');
      write(store.set('lists', lid, { name, emoji, order, createdAt: Date.now(), createdBy: by(state.user) }));
      setList(lid);
      state.filter = 'todos';
      LS.set('filter', 'todos');
      close();
      toast(`Lista “${name}” criada ✓`);
      if (state.tab !== 'lista') { state.tab = 'lista'; LS.set('tab', 'lista'); }
      renderView();
      setTimeout(() => openItemSheet(), 260);
    });
  });
}

function moveList(id, d) {
  const list = [...allLists()];
  const i = list.findIndex((l) => l.id === id);
  const j = i + d;
  if (i < 0 || j < 0 || j >= list.length) return;
  [list[i], list[j]] = [list[j], list[i]];
  write(store.batch(list.map((l, k) => (state.lists.some((x) => x.id === l.id)
    ? { type: 'update', coll: 'lists', id: l.id, data: { order: k } }
    : { type: 'set', coll: 'lists', id: l.id, data: { name: l.name, emoji: l.emoji, order: k, createdAt: Date.now() } }))));
}

function moveCategory(id, d) {
  const list = [...state.categories];
  const i = list.findIndex((c) => c.id === id);
  const j = i + d;
  if (i < 0 || j < 0 || j >= list.length) return;
  [list[i], list[j]] = [list[j], list[i]];
  write(store.batch(list.map((c, k) => ({ type: 'update', coll: 'categories', id: c.id, data: { order: k } }))));
}

// ---------------------------------------------------------------- LOGIN
function renderLogin() {
  $('#app').innerHTML = `
    <div class="login">
      <div class="login-brand">${LOGO}<h1>NOSSA <b>LISTA</b></h1><p>A lista de compras da nossa casa.</p></div>
      <div class="login-form">
        <button type="button" class="btn google block lg" data-google>${GOOGLE_G} Entrar com Google</button>
        <p class="form-msg error" data-gmsg hidden></p>
        <details class="email-login">
          <summary>Entrar com e-mail e senha</summary>
      <form class="email-form" autocomplete="on">
        <label class="field"><span>E-mail</span><input type="email" name="email" required autocomplete="username" inputmode="email" placeholder="voce@email.com"></label>
        <label class="field"><span>Senha</span>
          <span class="pw"><input type="password" name="password" required autocomplete="current-password" placeholder="••••••••">
          <button type="button" class="icon-btn" data-pw aria-label="Mostrar senha">${icon('eye', 18)}</button></span></label>
        <p class="form-msg error" hidden></p>
        <button type="submit" class="btn primary block lg">Entrar</button>
        <button type="button" class="link center" data-forgot>Esqueci minha senha</button>
      </form>
        </details>
      </div>
      <p class="login-foot muted small">Acesso restrito aos membros da casa.</p>
    </div>`;
  const gbtn = $('[data-google]');
  const gmsg = $('[data-gmsg]');
  gbtn.onclick = async () => {
    gmsg.hidden = true;
    gbtn.disabled = true;
    try {
      await store.signInGoogle();
    } catch (err) {
      if (!/popup-closed-by-user|cancelled-popup-request/.test(err?.code || '')) {
        gmsg.textContent = authError(err);
        gmsg.hidden = false;
      }
    } finally {
      gbtn.disabled = false;
    }
  };
  const form = $('.email-form');
  const msg = $('.form-msg', form);
  $('[data-pw]', form).onclick = () => { form.password.type = form.password.type === 'password' ? 'text' : 'password'; };
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = $('button[type=submit]', form);
    btn.disabled = true;
    btn.innerHTML = '<span class="spinner"></span>';
    try {
      await store.signIn(form.email.value.trim(), form.password.value);
    } catch (err) {
      msg.textContent = authError(err);
      msg.hidden = false;
      btn.disabled = false;
      btn.textContent = 'Entrar';
    }
  });
  $('[data-forgot]', form).onclick = async () => {
    const email = form.email.value.trim();
    if (!email) { msg.textContent = 'Digite seu e-mail acima e toque novamente em “Esqueci minha senha”.'; msg.hidden = false; return; }
    try {
      await store.resetPassword(email);
      msg.classList.remove('error');
      msg.textContent = 'Se o e-mail estiver cadastrado, você receberá um link para criar uma nova senha.';
    } catch (err) { msg.classList.add('error'); msg.textContent = authError(err); }
    msg.hidden = false;
  };
}

function authError(err) {
  const c = err?.code || '';
  if (/invalid-credential|wrong-password|user-not-found|invalid-login/.test(c)) return 'E-mail ou senha incorretos.';
  if (c.includes('invalid-email')) return 'E-mail inválido.';
  if (c.includes('too-many-requests')) return 'Muitas tentativas. Aguarde alguns minutos.';
  if (c.includes('network')) return 'Sem conexão com a internet.';
  if (c.includes('user-disabled')) return 'Esta conta foi desativada.';
  if (c.includes('unauthorized-domain')) return 'Este endereço não está autorizado no Firebase (Authentication → Configurações → Domínios autorizados).';
  if (c.includes('operation-not-allowed')) return 'Este tipo de login não está ativado no Firebase (Authentication → Método de login).';
  if (c.includes('admin-restricted-operation')) return 'O cadastro de novas contas está desativado no Firebase. Reative “criação (inscrição)” para o primeiro acesso.';
  if (c.includes('account-exists-with-different-credential')) return 'Este e-mail já entra por outro método. Use “Entrar com e-mail e senha”.';
  if (c.includes('web-storage-unsupported') || c.includes('missing-initial-state')) return 'O navegador bloqueou o login do Google. Abra o app no Chrome/Safari ou use e-mail e senha.';
  return 'Não foi possível entrar. ' + (err?.message || '');
}

// ---------------------------------------------------------------- UI primitives
function openSheet(html, onMount) {
  const dlg = document.createElement('dialog');
  dlg.className = 'sheet';
  dlg.innerHTML = `<div class="sheet-handle"></div>${html}`;
  document.body.appendChild(dlg);
  dlg.showModal();
  document.activeElement?.blur?.();
  requestAnimationFrame(() => requestAnimationFrame(() => dlg.classList.add('open')));
  let closed = false;
  const close = () => {
    if (closed) return;
    closed = true;
    dlg.classList.remove('open');
    setTimeout(() => { if (dlg.open) dlg.close(); dlg.remove(); }, 220);
  };
  dlg.addEventListener('click', (e) => { if (e.target === dlg) close(); });
  dlg.addEventListener('cancel', (e) => { e.preventDefault(); close(); });
  onMount?.(dlg, close);
  return close;
}

function confirmSheet({ title, message, ok = 'Confirmar', danger = false }) {
  return new Promise((resolve) => {
    let answered = false;
    openSheet(`<div class="sheet-body confirm">
      <h2>${esc(title)}</h2><p class="muted">${esc(message)}</p>
      <div class="sheet-actions"><button type="button" class="btn ghost" data-s="no">Cancelar</button>
      <button type="button" class="btn ${danger ? 'danger' : 'primary'}" data-s="yes">${esc(ok)}</button></div></div>`, (root, close) => {
      $('[data-s=no]', root).onclick = () => { answered = true; close(); resolve(false); };
      $('[data-s=yes]', root).onclick = () => { answered = true; close(); resolve(true); };
      root.addEventListener('close', () => { if (!answered) resolve(false); });
    });
  });
}

let toastTimer;
function toast(text, { action, onAction, duration = 3500 } = {}) {
  const el = $('#toast');
  if (!el) return;
  el.innerHTML = `<span>${esc(text)}</span>${action ? `<button class="toast-btn">${esc(action)}</button>` : ''}`;
  el.classList.add('show');
  if (action) el.querySelector('.toast-btn').onclick = () => { onAction?.(); el.classList.remove('show'); };
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), duration);
}

// ---------------------------------------------------------------- events
function onClick(e) {
  const el = e.target.closest('[data-action]');
  if (!el || el.closest('dialog')) return;
  const a = el.dataset.action;
  if (a !== 'toggle-item') e.stopPropagation();
  switch (a) {
    case 'tab':
      if (state.tab === el.dataset.tab) { window.scrollTo({ top: 0, behavior: 'smooth' }); return; }
      state.tab = el.dataset.tab; LS.set('tab', state.tab); renderView(); window.scrollTo(0, 0); break;
    case 'filter':
      state.filter = el.dataset.v; LS.set('filter', state.filter);
      if (state.tab !== 'lista') { state.tab = 'lista'; renderView(); } else { renderListHead(); renderListBody(); }
      break;
    case 'clear-search': state.search = ''; renderView(); break;
    case 'toggle-cat': {
      const id = el.dataset.id;
      state.collapsed.has(id) ? state.collapsed.delete(id) : state.collapsed.add(id);
      LS.set('collapsed', [...state.collapsed]);
      el.closest('.cat')?.classList.toggle('collapsed');
      break;
    }
    case 'toggle-item': toggleItem(el.dataset.id); break;
    case 'edit-item': openItemSheet({ id: el.dataset.id }); break;
    case 'add-item': openItemSheet({ categoryId: el.dataset.cat, name: el.dataset.name || '' }); break;
    case 'add-purchase': openPurchaseSheet(); break;
    case 'open-purchase': openPurchaseDetail(el.dataset.id); break;
    case 'month': state.month = shiftMonth(state.month, Number(el.dataset.d)); renderView(); break;
    case 'goto-month': state.month = el.dataset.m; renderView(); break;
    case 'compras-view': state.comprasView = el.dataset.v; LS.set('comprasView', state.comprasView); renderView(); break;
    case 'year': state.year += Number(el.dataset.d); renderView(); break;
    case 'year-month': state.month = el.dataset.m; state.comprasView = 'mes'; LS.set('comprasView', 'mes'); renderView(); window.scrollTo(0, 0); break;
    case 'export-csv': exportCsv(state.year); break;
    case 'frequent': openFrequentSheet(); break;
    case 'price-item': openPriceSheet(el.dataset.id); break;
    case 'pick-list':
      setList(el.dataset.id);
      renderView();
      break;
    case 'add-list': openListSheet(); break;
    case 'edit-list': openListSheet(el.dataset.id); break;
    case 'list-move': moveList(el.dataset.id, Number(el.dataset.d)); break;
    case 'add-category': openCategorySheet(); break;
    case 'edit-category': openCategorySheet(el.dataset.id); break;
    case 'cat-move': moveCategory(el.dataset.id, Number(el.dataset.d)); break;
    case 'install':
      state.installPrompt?.prompt();
      state.installPrompt?.userChoice.finally(() => { state.installPrompt = null; renderView(); });
      break;
    case 'sign-out':
      confirmSheet({ title: 'Sair da conta?', message: 'Você precisará entrar de novo com e-mail e senha.', ok: 'Sair' })
        .then((yes) => { if (yes) store.signOut(); });
      break;
    default: break;
  }
}
