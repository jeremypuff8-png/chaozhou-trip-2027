/**
 * 潮州 3 日慢游路线导览 — 应用入口
 *
 * 严格遵循需求边界：
 * - 免登录直接访问，支持离线 PWA 查看
 * - 候补店铺仅作静态展示，不提供切换器
 * - 不提供跳过 / 标记去过功能
 */
import { APP_CONFIG } from '../config.js';
import { formatDistance } from './coord.js';
import { createMapAdapter } from './map-adapter.js';
import { renderOfflineSchematic } from './offline-map.js';
import {
  buildAmapAltUrl,
  buildAmapNavUrl,
  getModeLabel,
  getNavActionLabel,
  isWeChatBrowser
} from './nav-links.js';
import { CAT_LINES, getPixelIcon } from './pixel-icons.js';

const DAY_COLORS = {
  0: '#4A7BB7',
  1: '#E05A47',
  2: '#3B7DD8',
  3: '#D98A1F'
};

const DAY_CAT_POSE = {
  1: 'catFish',
  2: 'catLoaf',
  3: 'catStretch'
};

let catLineIdx = 0;
let catSpeechTimer = null;

const state = {
  trip: null,
  activeDay: 'all',
  selectedId: 'hotel',
  mapMode: 'live', // 'live' | 'offline'
  mapAdapter: null,
  liveMapFailed: false
};

const copyTimers = new WeakMap();
const lastCopyMsg = new WeakMap();

const tabButtons = [...document.querySelectorAll('.tab-btn')];
const panels = {
  all: document.getElementById('panel-all'),
  1: document.getElementById('panel-1'),
  2: document.getElementById('panel-2'),
  3: document.getElementById('panel-3'),
  info: document.getElementById('panel-info')
};
const panelInners = {
  all: document.getElementById('panel-all-inner'),
  1: document.getElementById('panel-1-inner'),
  2: document.getElementById('panel-2-inner'),
  3: document.getElementById('panel-3-inner'),
  info: document.getElementById('panel-info-inner')
};

const mapCanvas = document.getElementById('map-canvas');
const offlineCanvas = document.getElementById('offline-canvas');
const mapFallbackNote = document.getElementById('map-fallback-note');
const mapModeToggle = document.getElementById('map-mode-toggle');
const mapFitBtn = document.getElementById('map-fit-btn');
const catWalkToggle = document.getElementById('cat-walk-toggle');
const networkStatus = document.getElementById('network-status');
const wechatBanner = document.getElementById('wechat-banner');
const wechatDismiss = document.getElementById('wechat-dismiss');

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getAllStopsMap(trip) {
  const map = new Map();
  if (trip.hotel) map.set(trip.hotel.id, trip.hotel);
  for (const day of trip.days) {
    for (const stop of day.stops) {
      map.set(stop.id, stop);
    }
  }
  return map;
}

function formatLegText(stop) {
  const leg = stop.legFromPrev;
  if (!leg || !leg.distanceMeters) return '';
  const dist = formatDistance(leg.distanceMeters);
  const modeText = getModeLabel(stop.mode);
  if (leg.durationSeconds) {
    const mins = Math.max(1, Math.round(leg.durationSeconds / 60));
    return `距上一站 ${dist} · ${modeText}约 ${mins} 分钟（高德实测）`;
  }
  return `距上一站直线${dist} · 建议${modeText}`;
}

function buildCopyMarkup(targetId, label, compact = false) {
  return `
    <span class="copy">
      <button type="button" class="copy-button ${compact ? 'is-compact' : ''}" command="--copy" commandfor="${targetId}" aria-label="复制${escapeHtml(label)}">
        <svg class="icon-copy" width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <rect x="5" y="5" width="9" height="9" rx="1.5"></rect>
          <path d="M11 5V3.5A1.5 1.5 0 0 0 9.5 2h-6A1.5 1.5 0 0 0 2 3.5v6A1.5 1.5 0 0 0 3.5 11H5"></path>
        </svg>
        <svg class="icon-check" width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M3.5 8.5 6.5 11.5 12.5 4.5"></path>
        </svg>
        <span>${compact ? '复制' : '复制地址'}</span>
      </button>
      <span class="copy-tip" role="status"></span>
    </span>
  `;
}

function buildStopCard(stop, scopeKey, isHotel = false) {
  const color = isHotel ? DAY_COLORS[0] : DAY_COLORS[stop.day] || DAY_COLORS[2];
  const seqLabel = isHotel ? getPixelIcon('catFace', 24) : String(stop.seq);
  const addrId = `addr-${scopeKey}-${stop.id}`;
  const navUrl = buildAmapNavUrl(stop);
  const navLabel = getNavActionLabel(stop);
  const legText = isHotel ? '' : formatLegText(stop);
  const isSelected = state.selectedId === stop.id;
  const copySource = `${stop.title} ${stop.address}`;

  const tipsHtml = (stop.tips || [])
    .map((t) => `<span class="stop-tag">${escapeHtml(t)}</span>`)
    .join('');

  let altsHtml = '';
  if (Array.isArray(stop.alternatives) && stop.alternatives.length > 0) {
    const rows = stop.alternatives
      .map((alt, idx) => {
        const altAddrId = `alt-${scopeKey}-${stop.id}-${idx}`;
        const altUrl = buildAmapAltUrl(alt);
        const dpLink = alt.link
          ? `<a class="alt-link" href="${escapeHtml(alt.link)}" target="_blank" rel="noopener noreferrer">${escapeHtml(alt.linkLabel || '大众点评')}</a>`
          : '';
        return `
          <li class="alt-row">
            <div class="alt-info">
              <div class="alt-name">${escapeHtml(alt.name)}<span class="alt-tag">${escapeHtml(alt.tag || '')}</span></div>
              <div class="alt-detail" id="${altAddrId}">${escapeHtml(alt.address || alt.note || '')}</div>
              ${alt.address && alt.note ? `<div class="alt-detail">${escapeHtml(alt.note)}</div>` : ''}
            </div>
            <div class="alt-actions">
              <a class="alt-link" href="${escapeHtml(altUrl)}" target="_blank" rel="noopener noreferrer">高德搜店</a>
              ${dpLink}
              ${buildCopyMarkup(altAddrId, `${alt.name}地址`, true)}
            </div>
          </li>
        `;
      })
      .join('');
    altsHtml = `
      <div class="alt-section">
        <p class="alt-heading">相关与候补参考（仅供群内查看，可直接跳转搜店）</p>
        <ul class="alt-list">${rows}</ul>
      </div>
    `;
  }

  return `
    <article class="stop-card ${isSelected ? 'is-selected' : ''}" data-stop-id="${escapeHtml(stop.id)}" style="--stop-color:${color}">
      <div class="stop-top">
        <button type="button" class="stop-seq-btn ${isHotel ? 'is-hotel' : ''}" data-focus-stop="${escapeHtml(stop.id)}" aria-label="在地图上定位 ${escapeHtml(stop.title)}">
          ${seqLabel}
        </button>
        <div class="stop-heading">
          <div class="stop-meta-row">
            <span class="stop-category">${escapeHtml(stop.category || '')}</span>
            <span>${escapeHtml(stop.time || '')}</span>
          </div>
          <button type="button" class="stop-title-btn" data-focus-stop="${escapeHtml(stop.id)}">
            ${escapeHtml(stop.title)}
          </button>
        </div>
      </div>

      <div class="stop-address-row">
        <p class="stop-address">${escapeHtml(stop.address || '')}</p>
        <span class="sr-only" id="${addrId}">${escapeHtml(copySource)}</span>
      </div>

      ${stop.hours || stop.tel ? `
        <div class="stop-hours-row">
          ${stop.hours ? `<span class="stop-hours">营业：${escapeHtml(stop.hours)}</span>` : ''}
          ${stop.tel ? `<a class="stop-tel" href="tel:${escapeHtml(stop.tel.split(';')[0])}">电话 ${escapeHtml(stop.tel.split(';')[0])}</a>` : ''}
        </div>
      ` : ''}

      ${legText ? `<div class="stop-leg">${escapeHtml(legText)}</div>` : ''}
      <p class="stop-summary">${escapeHtml(stop.summary || '')}</p>
      ${tipsHtml ? `<div class="stop-tags">${tipsHtml}</div>` : ''}

      <div class="stop-actions">
        <a class="btn-primary" href="${escapeHtml(navUrl)}" target="_blank" rel="noopener noreferrer">
          ${escapeHtml(navLabel)}
        </a>
        ${buildCopyMarkup(addrId, `${stop.shortTitle || stop.title}地址`, false)}
      </div>

      ${altsHtml}
    </article>
  `;
}

function renderAllPanels(trip) {
  // 1. 全部总览
  let allHtml = buildStopCard(trip.hotel, 'all', true);
  for (const day of trip.days) {
    const pose = DAY_CAT_POSE[day.day] || 'catSit';
    allHtml += `
      <div class="day-group-heading">
        <h2>${getPixelIcon(pose, 24)}Day ${day.day}（${escapeHtml(day.date)} ${escapeHtml(day.weekday)}）${escapeHtml(day.title)}</h2>
        <span>${escapeHtml(day.weather)}</span>
      </div>
      <div class="stop-list">
        ${day.stops.map((s) => buildStopCard(s, 'all', false)).join('')}
      </div>
    `;
  }
  allHtml += `
    <p class="data-footnote">
      坐标状态：${trip.meta.dataSource === 'amap-web-service-verified'
        ? '已通过高德 Web 服务 API 核验，地图路线为真实道路轨迹，导航按钮直达精确坐标。'
        : '免 Key 首发版本，地图展示潮州真实街区与近似参考点；点击「高德搜店」将自动按店名定位。'}
    </p>
  `;
  panelInners.all.innerHTML = allHtml;

  // 2. 分日面板
  for (const day of trip.days) {
    const key = String(day.day);
    const pose = DAY_CAT_POSE[day.day] || 'catSit';
    panelInners[key].innerHTML = `
      <div class="day-summary" style="--day-color:${DAY_COLORS[day.day]}">
        <div class="day-summary-cat" aria-hidden="true">${getPixelIcon(pose, 40)}</div>
        <div class="day-summary-content">
          <div class="day-summary-head">
            <h2 class="day-summary-title">Day ${day.day}（${escapeHtml(day.date)} ${escapeHtml(day.weekday)}）· ${escapeHtml(day.title)}</h2>
            <span class="day-summary-weather">${escapeHtml(day.weather)}</span>
          </div>
          <p class="day-summary-note">${escapeHtml(day.note)}</p>
        </div>
      </div>
      <div class="stop-list">
        ${day.stops.map((s) => buildStopCard(s, `d${day.day}`, false)).join('')}
      </div>
      <div class="stop-list">
        ${buildStopCard(trip.hotel, `d${day.day}`, true)}
      </div>
    `;
  }

  // 3. 出行贴士面板
  const weatherCards = (trip.weather || [])
    .map(
      (w) => `
      <div class="weather-cell">
        <div class="weather-date">${escapeHtml(w.date)}</div>
        <div class="weather-temp">${escapeHtml(w.temp)}</div>
        <div class="weather-sum">${escapeHtml(w.summary)}</div>
      </div>
    `
    )
    .join('');

  const weatherTips = (trip.weather || [])
    .map((w) => `<li><strong>${escapeHtml(w.date)}：</strong>${escapeHtml(w.tip)}</li>`)
    .join('');

  const reservations = (trip.checklist?.reservations || [])
    .map((r) => `<li><strong>${escapeHtml(r.name)}：</strong>${escapeHtml(r.note)}</li>`)
    .join('');

  const traffic = (trip.checklist?.traffic || [])
    .map((t) => `<li>${escapeHtml(t)}</li>`)
    .join('');

  const pendingRows = (trip.checklist?.pendingSummary || [])
    .map((p) => `<tr><th>${escapeHtml(p.item)}</th><td>${escapeHtml(p.choice)}</td></tr>`)
    .join('');

  panelInners.info.innerHTML = `
    <section class="info-section">
      <h2>天气与穿衣（1/1–1/3）</h2>
      <div class="weather-grid">${weatherCards}</div>
      <ul class="info-list" style="margin-top:10px">${weatherTips}</ul>
    </section>

    <section class="info-section">
      <h2>待群内最终拍板的美食</h2>
      <table class="pending-table">${pendingRows}</table>
    </section>

    <section class="info-section">
      <h2>展馆预约提醒</h2>
      <ul class="info-list">${reservations}</ul>
    </section>

    <section class="info-section">
      <h2>自驾、限行与微信跳转说明</h2>
      <ul class="info-list">${traffic}</ul>
    </section>

    <section class="info-section">
      <h2>离线使用说明</h2>
      <p style="margin:0;font-size:0.84rem;line-height:1.6;color:var(--muted)">
        ${escapeHtml(trip.checklist?.offlineNote || '')}
      </p>
    </section>

    <p class="data-footnote">
      数据更新：${escapeHtml(trip.meta.updatedAt)} · 预留了高德 Web Key 升级脚本（<code>scripts/sync-amap.mjs</code>）与 JSAPI 2.0 适配层（<code>config.js</code>）。
    </p>
  `;
}

function syncSelectedCardStyles() {
  for (const card of document.querySelectorAll('.stop-card')) {
    card.classList.toggle('is-selected', card.dataset.stopId === state.selectedId);
  }
}

function syncCatWalkButton() {
  if (!catWalkToggle) return;
  const enabled = state.mapAdapter?.isCatWalkEnabled?.() ?? false;
  catWalkToggle.classList.toggle('is-active', enabled);
  catWalkToggle.setAttribute('aria-pressed', String(enabled));
  catWalkToggle.textContent = enabled ? '蓝猫巡游中' : '让蓝猫散步';
}

function updateMapDisplay() {
  if (!state.trip) return;
  const mapDay = state.activeDay === 'info' ? 'all' : state.activeDay;
  const showOffline = state.mapMode === 'offline' || state.liveMapFailed;

  mapCanvas.hidden = showOffline;
  offlineCanvas.hidden = !showOffline;
  mapFallbackNote.hidden = !showOffline;
  mapFitBtn.hidden = showOffline;
  if (catWalkToggle) catWalkToggle.hidden = showOffline;
  mapModeToggle.setAttribute('aria-pressed', String(showOffline));
  mapModeToggle.textContent = showOffline ? '实景地图' : '离线简图';

  if (showOffline) {
    state.mapAdapter?.stopCatWalk?.();
    renderOfflineSchematic(offlineCanvas, state.trip, mapDay, state.selectedId, handleSelectStop);
  } else if (state.mapAdapter) {
    state.mapAdapter.invalidateSize();
    state.mapAdapter.render(mapDay, state.selectedId);
    syncCatWalkButton();
  }
}

function handleSelectStop(stopId, options = {}) {
  state.selectedId = stopId;
  syncSelectedCardStyles();

  const stopMap = getAllStopsMap(state.trip);
  const stop = stopMap.get(stopId);
  if (!stop) return;

  if (state.mapMode === 'live' && !state.liveMapFailed && state.mapAdapter) {
    const mapDay = state.activeDay === 'info' ? 'all' : state.activeDay;
    state.mapAdapter.render(mapDay, state.selectedId);
    state.mapAdapter.focusStop(stop);
  } else {
    updateMapDisplay();
  }

  if (options.scrollToCard) {
    const activePanel = panels[state.activeDay];
    const targetCard = activePanel?.querySelector(`.stop-card[data-stop-id="${CSS.escape(stopId)}"]`);
    targetCard?.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'nearest' });
  }
}

function selectDay(dayKey, options = {}) {
  if (!panels[dayKey]) return;
  state.activeDay = dayKey;

  for (const btn of tabButtons) {
    const isActive = btn.dataset.day === dayKey;
    btn.setAttribute('aria-selected', String(isActive));
    btn.tabIndex = isActive ? 0 : -1;
    if (isActive) {
      btn.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      if (options.focusTab) btn.focus();
    }
  }

  for (const [key, panel] of Object.entries(panels)) {
    panel.hidden = key !== dayKey;
  }

  if (state.trip) {
    if (dayKey === '1' || dayKey === '2' || dayKey === '3') {
      const targetDay = state.trip.days.find((d) => String(d.day) === dayKey);
      if (targetDay?.stops?.length) {
        state.selectedId = targetDay.stops[0].id;
        syncSelectedCardStyles();
      }
    } else if (dayKey === 'all') {
      state.selectedId = state.trip.hotel?.id || state.selectedId;
      syncSelectedCardStyles();
    }
    const mapDay = dayKey === 'info' ? 'all' : dayKey;
    updateMapDisplay();
    if (state.mapMode === 'live' && !state.liveMapFailed && state.mapAdapter) {
      state.mapAdapter.fitActiveDay(mapDay);
    }
  }
}

function legacyCopyText(text) {
  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.setAttribute('readonly', '');
  textarea.style.position = 'fixed';
  textarea.style.opacity = '0';
  document.body.appendChild(textarea);
  textarea.select();
  let ok = false;
  try {
    ok = document.execCommand('copy');
  } catch {
    ok = false;
  }
  document.body.removeChild(textarea);
  return ok;
}

function reportCopy(button, ok) {
  const tip = button.nextElementSibling;
  if (!tip) return;
  clearTimeout(copyTimers.get(button));
  button.removeAttribute('data-copied');
  button.removeAttribute('data-failed');

  let message = ok ? '已复制' : '复制失败';
  if (lastCopyMsg.get(button) === message) {
    message += '\u00A0';
  }
  lastCopyMsg.set(button, message.trim());

  tip.textContent = '';
  void button.offsetWidth;
  button.setAttribute(ok ? 'data-copied' : 'data-failed', '');
  tip.textContent = message;

  const timer = setTimeout(() => {
    button.removeAttribute('data-copied');
    button.removeAttribute('data-failed');
    tip.textContent = '';
  }, 1600);
  copyTimers.set(button, timer);
}

async function performCopy(button, target) {
  if (!target) return;
  const text = target.matches('input, textarea') ? target.value : target.textContent.trim();
  if (!text) return;
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      reportCopy(button, true);
    } else {
      reportCopy(button, legacyCopyText(text));
    }
  } catch {
    reportCopy(button, legacyCopyText(text));
  }
}

function setupCopyHandlers() {
  document.addEventListener(
    'command',
    (event) => {
      if (event.command === '--copy') {
        performCopy(event.source, event.target);
      }
    },
    true
  );

  // 兼容不支持 Invoker Commands 的浏览器（如微信 WebView、旧版 Safari）
  if (!('CommandEvent' in window)) {
    document.addEventListener('click', (event) => {
      const btn = event.target.closest('button[command="--copy"]');
      if (!btn) return;
      const targetId = btn.getAttribute('commandfor');
      const target = targetId ? document.getElementById(targetId) : null;
      performCopy(btn, target);
    });
  }
}

function setupTabScrollFades() {
  const scroller = document.getElementById('day-tablist');
  if (!scroller || CSS.supports('animation-timeline', 'scroll()')) return;
  const first = scroller.firstElementChild;
  const last = scroller.lastElementChild;
  if (!first || !last) return;
  const observer = new IntersectionObserver(
    (entries) => {
      for (const { target, intersectionRatio } of entries) {
        scroller.classList.toggle(target === first ? 'more-start' : 'more-end', intersectionRatio < 1);
      }
    },
    { root: scroller, threshold: 1, rootMargin: '1px' }
  );
  observer.observe(first);
  observer.observe(last);
}

function updateOnlineBadge() {
  const online = navigator.onLine;
  networkStatus.dataset.online = String(online);
  networkStatus.textContent = online ? '在线' : '离线模式';
}

function registerServiceWorker() {
  if (!('serviceWorker' in navigator)) return;
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {
      // 忽略本地非 HTTPS 调试环境或受限 WebView 的 SW 注册错误
    });
  });
}

function showCatSpeech(customLine) {
  const speech = document.getElementById('cat-speech');
  if (!speech) return;
  clearTimeout(catSpeechTimer);
  const line = customLine || CAT_LINES[catLineIdx % CAT_LINES.length];
  if (!customLine) catLineIdx += 1;
  speech.textContent = line;
  speech.dataset.open = 'true';
  catSpeechTimer = setTimeout(() => {
    speech.dataset.open = 'false';
  }, 3600);
}

async function initMap() {
  if (!navigator.onLine) {
    state.mapMode = 'offline';
    updateMapDisplay();
    return;
  }

  try {
    state.mapAdapter = createMapAdapter(APP_CONFIG);
    await state.mapAdapter.init(mapCanvas, state.trip, {
      onSelectStop: (id) => handleSelectStop(id, { scrollToCard: true }),
      onCatClick: () => showCatSpeech(),
      onTileUnavailable: () => {
        state.liveMapFailed = true;
        state.mapMode = 'offline';
        updateMapDisplay();
      }
    });
    updateMapDisplay();
    state.mapAdapter.fitActiveDay('all');
  } catch {
    state.liveMapFailed = true;
    state.mapMode = 'offline';
    updateMapDisplay();
  }
}

function bindEvents() {
  for (const btn of tabButtons) {
    btn.addEventListener('click', () => {
      selectDay(btn.dataset.day);
    });

    btn.addEventListener('keydown', (event) => {
      const idx = tabButtons.indexOf(btn);
      let nextIdx = -1;
      if (event.key === 'ArrowRight') nextIdx = (idx + 1) % tabButtons.length;
      else if (event.key === 'ArrowLeft') nextIdx = (idx - 1 + tabButtons.length) % tabButtons.length;
      else if (event.key === 'Home') nextIdx = 0;
      else if (event.key === 'End') nextIdx = tabButtons.length - 1;
      if (nextIdx >= 0) {
        event.preventDefault();
        selectDay(tabButtons[nextIdx].dataset.day, { focusTab: true });
      }
    });
  }

  document.getElementById('list-pane').addEventListener('click', (event) => {
    const focusBtn = event.target.closest('[data-focus-stop]');
    if (!focusBtn) return;
    const stopId = focusBtn.dataset.focusStop;
    handleSelectStop(stopId, { scrollToCard: false });
  });

  mapModeToggle.addEventListener('click', () => {
    if (state.mapMode === 'offline') {
      state.liveMapFailed = false;
      state.mapMode = 'live';
      if (!state.mapAdapter) {
        initMap();
        return;
      }
    } else {
      state.mapMode = 'offline';
    }
    updateMapDisplay();
  });

  mapFitBtn.addEventListener('click', () => {
    if (state.mapAdapter && state.mapMode === 'live' && !state.liveMapFailed) {
      const mapDay = state.activeDay === 'info' ? 'all' : state.activeDay;
      state.mapAdapter.fitActiveDay(mapDay);
    }
  });

  catWalkToggle?.addEventListener('click', () => {
    if (!state.mapAdapter?.setCatWalkEnabled) return;
    const next = !state.mapAdapter.isCatWalkEnabled();
    state.mapAdapter.setCatWalkEnabled(next);
    syncCatWalkButton();
  });

  window.addEventListener('online', () => {
    updateOnlineBadge();
    if (state.liveMapFailed) {
      state.liveMapFailed = false;
      state.mapMode = 'live';
      if (!state.mapAdapter) {
        initMap();
      } else {
        updateMapDisplay();
      }
    }
  });

  window.addEventListener('offline', () => {
    updateOnlineBadge();
  });

  if (isWeChatBrowser()) {
    wechatBanner.hidden = false;
  }
  wechatDismiss.addEventListener('click', () => {
    wechatBanner.hidden = true;
  });
}

function mountPixelTheme() {
  const mascotSlot = document.getElementById('cat-mascot-slot');
  if (mascotSlot) {
    mascotSlot.innerHTML = getPixelIcon('catGuide', 36);
  }
  for (const el of document.querySelectorAll('[data-px-icon]')) {
    const name = el.getAttribute('data-px-icon');
    el.innerHTML = getPixelIcon(name, 22);
  }

  const mascotBtn = document.getElementById('cat-mascot-btn');
  if (mascotBtn) {
    mascotBtn.addEventListener('click', () => showCatSpeech());
  }
}

async function bootstrap() {
  mountPixelTheme();
  updateOnlineBadge();
  setupCopyHandlers();
  setupTabScrollFades();
  bindEvents();
  registerServiceWorker();

  try {
    const res = await fetch('./data/trip.json');
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    state.trip = await res.json();
    renderAllPanels(state.trip);
    await initMap();
  } catch (err) {
    panelInners.all.innerHTML = `
      <div class="error-state">
        <strong>行程数据加载失败</strong>
        <p style="margin:6px 0 0;color:var(--muted)">请检查网络后刷新页面；若为首次离线打开，需先联网访问一次以缓存离线数据。</p>
      </div>
    `;
    state.mapMode = 'offline';
    mapFallbackNote.hidden = false;
    mapFallbackNote.textContent = '数据未加载';
    console.error('Failed to load trip.json:', err);
  }
}

bootstrap();
