/**
 * 离线矢量示意图渲染器（由 data/trip.json 的同一份坐标投影生成，不重复维护位置数据）
 * 当断网且地图瓦片未缓存时自动接管，也支持用户手动切换查看全局拓扑关系。
 */
import { getGcj02 } from './coord.js';
import { getPixelIcon } from './pixel-icons.js';

const DAY_COLORS = {
  0: '#4A7BB7',
  1: '#E05A47',
  2: '#3B7DD8',
  3: '#D98A1F'
};

// 韩江大致流经坐标（GCJ-02 粗略轮廓，仅作离线空间方位参照）
const HAN_RIVER_GCJ02 = [
  [116.6525, 23.6915],
  [116.6542, 23.6795],
  [116.6548, 23.6695],
  [116.6552, 23.6625],
  [116.6578, 23.6540],
  [116.6630, 23.6455]
];

function createSvgEl(tag, attrs = {}) {
  const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v !== null && v !== undefined) el.setAttribute(k, String(v));
  }
  return el;
}

export function renderOfflineSchematic(container, trip, activeDay, selectedId, onSelectStop) {
  container.innerHTML = '';

  const allStops = [];
  if (trip.hotel) allStops.push(trip.hotel);
  for (const d of trip.days) {
    allStops.push(...d.stops);
  }

  const coordsList = allStops.map((s) => getGcj02(s.coords)).filter(Boolean);
  if (coordsList.length === 0) return;

  let minLng = Math.min(...coordsList.map((c) => c[0]));
  let maxLng = Math.max(...coordsList.map((c) => c[0]));
  let minLat = Math.min(...coordsList.map((c) => c[1]));
  let maxLat = Math.max(...coordsList.map((c) => c[1]));

  const padLng = Math.max((maxLng - minLng) * 0.14, 0.008);
  const padLat = Math.max((maxLat - minLat) * 0.18, 0.006);
  minLng -= padLng;
  maxLng += padLng;
  minLat -= padLat;
  maxLat += padLat;

  const width = 760;
  const height = 460;
  const svg = createSvgEl('svg', {
    viewBox: `0 0 ${width} ${height}`,
    class: 'cz-offline-svg',
    role: 'img',
    'aria-label': '潮州 3 日行程离线方位示意图'
  });

  // 按纬度修正经度比例，避免东西向拉扁
  const cosLat = Math.cos((((minLat + maxLat) / 2) * Math.PI) / 180);
  const geoW = (maxLng - minLng) * cosLat;
  const geoH = maxLat - minLat;
  const scale = Math.min((width - 80) / geoW, (height - 80) / geoH);
  const offsetX = (width - geoW * scale) / 2;
  const offsetY = (height - geoH * scale) / 2;

  const project = ([lng, lat]) => [
    offsetX + (lng - minLng) * cosLat * scale,
    offsetY + (maxLat - lat) * scale
  ];

  // 背景与韩江参照带
  svg.appendChild(createSvgEl('rect', { x: 0, y: 0, width, height, fill: '#EEF4FA' }));

  const riverPts = HAN_RIVER_GCJ02.map(project);
  const riverD = riverPts
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p[0].toFixed(1)} ${p[1].toFixed(1)}`)
    .join(' ');
  svg.appendChild(
    createSvgEl('path', {
      d: riverD,
      fill: 'none',
      stroke: '#C5DDF2',
      'stroke-width': 26,
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round'
    })
  );

  // 古城与人民广场区域标签
  const [gcX, gcY] = project([116.6475, 23.6695]);
  const ancientLbl = createSvgEl('text', {
    x: gcX - 18,
    y: gcY - 12,
    fill: '#526478',
    'font-size': 12,
    'font-weight': 600,
    'text-anchor': 'middle'
  });
  ancientLbl.textContent = '古城核心区（限行）';
  svg.appendChild(ancientLbl);

  const riverLabelPos = riverPts[3];
  if (riverLabelPos) {
    const rLbl = createSvgEl('text', {
      x: riverLabelPos[0] + 20,
      y: riverLabelPos[1] + 4,
      fill: '#3B7DD8',
      'font-size': 12,
      'font-weight': 600
    });
    rLbl.textContent = '韩江';
    svg.appendChild(rLbl);
  }

  // 路线折线
  const hotelCoord = getGcj02(trip.hotel?.coords);
  for (const day of trip.days) {
    const active = activeDay === 'all' || String(day.day) === String(activeDay);
    const color = DAY_COLORS[day.day] || '#1F6865';
    const chain = [];
    if (hotelCoord) chain.push({ coords: hotelCoord, mode: 'base' });
    for (const s of day.stops) {
      const c = getGcj02(s.coords);
      if (c) chain.push({ coords: c, mode: s.mode });
    }
    for (let i = 0; i < chain.length - 1; i++) {
      const a = project(chain[i].coords);
      const b = project(chain[i + 1].coords);
      const isWalk = chain[i + 1].mode === 'walk';
      svg.appendChild(
        createSvgEl('line', {
          x1: a[0].toFixed(1),
          y1: a[1].toFixed(1),
          x2: b[0].toFixed(1),
          y2: b[1].toFixed(1),
          stroke: color,
          'stroke-width': active ? (activeDay === 'all' ? 2.4 : 3.2) : 1.5,
          'stroke-opacity': active ? 0.85 : 0.14,
          'stroke-dasharray': isWalk ? '5 4' : null
        })
      );
    }
  }

  // 站点节点
  const visibleStops = [];
  if (trip.hotel) visibleStops.push(trip.hotel);
  for (const day of trip.days) {
    visibleStops.push(...day.stops);
  }

  // 节点绘制顺序：非当前日 -> 当前日 -> 酒店 -> 当前选中（确保高亮点在最上层）
  visibleStops.sort((a, b) => {
    const score = (s) => {
      if (s.id === selectedId) return 4;
      if (s.id === trip.hotel?.id) return 3;
      if (activeDay === 'all' || String(s.day) === String(activeDay)) return 2;
      return 1;
    };
    return score(a) - score(b);
  });

  // 避免标签完全重叠的简易垂直错位
  const placedLabels = [];
  for (const stop of visibleStops) {
    const gcj = getGcj02(stop.coords);
    if (!gcj) continue;
    const isHotel = stop.id === trip.hotel?.id;
    const active = isHotel || activeDay === 'all' || String(stop.day) === String(activeDay);
    const isSelected = stop.id === selectedId;
    const [x, y] = project(gcj);
    const color = isHotel ? DAY_COLORS[0] : DAY_COLORS[stop.day] || '#1F6865';
    const r = isHotel ? 14 : activeDay === 'all' ? 10 : 12;

    const g = createSvgEl('g', {
      class: 'cz-svg-node',
      opacity: active ? 1 : 0.18,
      role: 'button',
      tabindex: active ? 0 : -1,
      'aria-label': stop.title
    });

    if (isSelected) {
      g.appendChild(
        createSvgEl('circle', {
          cx: x,
          cy: y,
          r: r + 5,
          fill: 'none',
          stroke: '#1E201D',
          'stroke-width': 2
        })
      );
    }

    g.appendChild(
      createSvgEl('circle', {
        cx: x,
        cy: y,
        r,
        fill: color,
        stroke: '#FFFFFF',
        'stroke-width': 2
      })
    );

    if (isHotel) {
      const sleepData = getPixelIcon('catSleep', 24);
      const sleepMatch = sleepData.match(/<svg[^>]*>([\s\S]*?)<\/svg>/);
      if (sleepMatch) {
        const iconG = createSvgEl('g', {
          transform: `translate(${x - 12}, ${y - 12}) scale(1.0)`,
          'shape-rendering': 'crispEdges',
          'aria-hidden': 'true'
        });
        iconG.innerHTML = sleepMatch[1];
        g.appendChild(iconG);
      }
    } else {
      const txt = createSvgEl('text', {
        x,
        y: y + 4,
        fill: '#FFFFFF',
        'font-size': 12,
        'font-weight': 700,
        'text-anchor': 'middle'
      });
      txt.textContent = String(stop.seq);
      g.appendChild(txt);
    }

    if (active && (isHotel || isSelected || activeDay !== 'all')) {
      let ly = y - r - 7;
      for (const p of placedLabels) {
        if (Math.abs(p.x - x) < 72 && Math.abs(p.y - ly) < 16) {
          ly = y + r + 15;
        }
      }
      placedLabels.push({ x, y: ly });
      const lbl = createSvgEl('text', {
        x,
        y: ly,
        fill: '#1E2A38',
        'font-size': 12,
        'font-weight': isSelected || isHotel ? 700 : 500,
        'text-anchor': 'middle',
        paintOrder: 'stroke',
        stroke: '#EEF4FA',
        'stroke-width': 4
      });
      lbl.textContent = stop.shortTitle || stop.title;
      g.appendChild(lbl);
    }

    g.addEventListener('click', () => onSelectStop?.(stop.id));
    g.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        onSelectStop?.(stop.id);
      }
    });
    svg.appendChild(g);
  }

  // 左下角全身趴趴蓝猫陪看
  const loafData = getPixelIcon('catLoaf', 24);
  const loafMatch = loafData.match(/<svg[^>]*>([\s\S]*?)<\/svg>/);
  if (loafMatch) {
    const catG = createSvgEl('g', {
      transform: `translate(16, ${height - 54}) scale(1.75)`,
      'shape-rendering': 'crispEdges',
      'aria-hidden': 'true'
    });
    catG.innerHTML = loafMatch[1];
    svg.appendChild(catG);
  }
  const catLbl = createSvgEl('text', {
    x: 62,
    y: height - 18,
    fill: '#526478',
    'font-size': 11.5,
    'font-weight': 600
  });
  catLbl.textContent = '蓝猫陪看离线图';
  svg.appendChild(catLbl);

  const hint = createSvgEl('text', {
    x: width - 16,
    y: height - 16,
    fill: '#526478',
    'font-size': 12,
    'text-anchor': 'end'
  });
  hint.textContent = '实线驾车/打车 · 虚线步行 · ↑ 北';
  svg.appendChild(hint);

  container.appendChild(svg);
}
