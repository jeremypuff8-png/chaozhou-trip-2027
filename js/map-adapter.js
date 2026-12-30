/**
 * 地图渲染适配器（Boundary Discipline）
 *
 * 对外统一暴露：
 *   - init(container, trip, callbacks)
 *   - render(activeDay, selectedId)
 *   - focusStop(stop)
 *   - fitActiveDay(activeDay)
 *   - invalidateSize()
 *   - destroy()
 *
 * 当前启用：KeylessLeafletAdapter（Leaflet + 高德公开 GCJ-02 中文瓦片，免 Key）
 * 预留升级：AmapJSAPIAdapter（填入 config.js 的 amapJsApi.key 后无缝切换官方矢量底图）
 */
import { getGcj02 } from './coord.js';
import { getPixelIcon } from './pixel-icons.js';

const DAY_COLORS = {
  0: '#4F5A66',
  1: '#A6323B',
  2: '#536B80',
  3: '#B67B1E'
};

function createPinHtml(label, color, isHotel, isSelected) {
  const size = isHotel ? 38 : 28;
  const ring = isSelected
    ? `box-shadow:0 0 0 3px #262B30,0 3px 10px rgba(38,43,48,0.28);`
    : `box-shadow:0 2px 6px rgba(38,43,48,0.24);`;
  const border = '2px solid #FFFFFF';
  const content = isHotel
    ? getPixelIcon('catFace', 24, { label: '丽枫酒店大本营' })
    : `<span>${label}</span>`;
  return `<div class="cz-pin ${isSelected ? 'is-selected' : ''} ${isHotel ? 'is-hotel' : ''}" style="width:${size}px;height:${size}px;background:${color};border:${border};${ring}">${content}</div>`;
}

export class KeylessLeafletAdapter {
  constructor(config) {
    this.config = config;
    this.map = null;
    this.tileLayer = null;
    this.routeLayer = null;
    this.markerLayer = null;
    this.markersById = new Map();
    this.trip = null;
    this.callbacks = {};
    this.tileErrors = 0;
    this.tileLoads = 0;
    this.notifiedFallback = false;
  }

  async init(container, trip, callbacks = {}) {
    if (!window.L) {
      throw new Error('Leaflet 未加载');
    }
    this.trip = trip;
    this.callbacks = callbacks;

    this.map = window.L.map(container, {
      center: this.config.defaultCenter,
      zoom: this.config.defaultZoom,
      zoomControl: false,
      attributionControl: true
    });

    window.L.control.zoom({ position: 'bottomright' }).addTo(this.map);

    const tileCfg = this.config.amapPublicTiles;
    this.tileLayer = window.L.tileLayer(tileCfg.url, {
      subdomains: tileCfg.subdomains,
      minZoom: tileCfg.minZoom,
      maxZoom: tileCfg.maxZoom,
      attribution: tileCfg.attribution,
      crossOrigin: true
    });

    this.tileLayer.on('tileload', () => {
      this.tileLoads += 1;
    });

    this.tileLayer.on('tileerror', () => {
      this.tileErrors += 1;
      // 离线或瓦片连续失败且尚无成功瓦片时，回调上层切到离线简图
      if (!this.notifiedFallback && this.tileLoads === 0 && this.tileErrors >= 4) {
        this.notifiedFallback = true;
        this.callbacks.onTileUnavailable?.();
      }
    });

    this.tileLayer.addTo(this.map);
    this.routeLayer = window.L.layerGroup().addTo(this.map);
    this.markerLayer = window.L.layerGroup().addTo(this.map);
  }

  getAllStops(activeDay) {
    const list = [];
    if (this.trip.hotel) list.push(this.trip.hotel);
    for (const day of this.trip.days) {
      if (activeDay === 'all' || String(day.day) === String(activeDay)) {
        list.push(...day.stops);
      }
    }
    return list;
  }

  render(activeDay, selectedId) {
    if (!this.map || !this.trip) return;
    this.routeLayer.clearLayers();
    this.markerLayer.clearLayers();
    this.markersById.clear();

    const hotelCoords = getGcj02(this.trip.hotel?.coords);

    // 1. 绘制路线折线（若有高德 API 同步的真实 polyline 优先使用，否则连起各站 GCJ-02 点）
    for (const day of this.trip.days) {
      const isVisible = activeDay === 'all' || String(day.day) === String(activeDay);
      if (!isVisible) continue;

      const color = DAY_COLORS[day.day] || '#1F6865';
      const points = [];
      if (hotelCoords) points.push(hotelCoords);
      for (const s of day.stops) {
        const c = getGcj02(s.coords);
        if (c) points.push(c);
      }

      if (day.verifiedPolyline && day.verifiedPolyline.length > 1) {
        const latLngs = day.verifiedPolyline.map(([lng, lat]) => [lat, lng]);
        window.L.polyline(latLngs, {
          color,
          weight: activeDay === 'all' ? 3.5 : 4.5,
          opacity: activeDay === 'all' ? 0.72 : 0.92,
          lineJoin: 'round',
          lineCap: 'round'
        }).addTo(this.routeLayer);
      } else {
        // 分段连线：步行段使用虚线，驾车/打车段使用实线
        const chain = [];
        if (this.trip.hotel && hotelCoords) chain.push({ coords: hotelCoords, mode: 'base' });
        for (const s of day.stops) {
          const c = getGcj02(s.coords);
          if (c) chain.push({ coords: c, mode: s.mode });
        }
        for (let i = 0; i < chain.length - 1; i++) {
          const a = chain[i];
          const b = chain[i + 1];
          const isWalk = b.mode === 'walk';
          window.L.polyline(
            [
              [a.coords[1], a.coords[0]],
              [b.coords[1], b.coords[0]]
            ],
            {
              color,
              weight: activeDay === 'all' ? 3 : 4,
              opacity: activeDay === 'all' ? 0.65 : 0.88,
              dashArray: isWalk ? '6 6' : null,
              lineJoin: 'round',
              lineCap: 'round'
            }
          ).addTo(this.routeLayer);
        }
      }
    }

    // 2. 绘制站点 Marker
    const stops = this.getAllStops(activeDay);
    for (const stop of stops) {
      const gcj = getGcj02(stop.coords);
      if (!gcj) continue;
      const isHotel = stop.id === this.trip.hotel?.id;
      const isSelected = stop.id === selectedId;
      const color = isHotel ? DAY_COLORS[0] : DAY_COLORS[stop.day] || '#1F6865';
      const label = isHotel ? '住' : String(stop.seq);
      const size = isHotel ? 34 : 28;

      const icon = window.L.divIcon({
        className: 'cz-div-icon',
        html: createPinHtml(label, color, isHotel, isSelected),
        iconSize: [size, size],
        iconAnchor: [size / 2, size / 2]
      });

      const marker = window.L.marker([gcj[1], gcj[0]], {
        icon,
        zIndexOffset: isSelected ? 1000 : isHotel ? 500 : 100,
        title: stop.title
      }).addTo(this.markerLayer);

      marker.on('click', () => {
        this.callbacks.onSelectStop?.(stop.id);
      });

      // 始终绑定悬停提示；仅对当前选中站点常驻显示标签，避免古城密集区重叠
      marker.bindTooltip(stop.shortTitle || stop.title, {
        direction: 'top',
        offset: [0, -(size / 2) - 4],
        permanent: isSelected,
        className: 'cz-map-tooltip'
      });

      this.markersById.set(stop.id, marker);
    }
  }

  fitActiveDay(activeDay) {
    if (!this.map) return;
    const stops = this.getAllStops(activeDay);
    const latLngs = stops
      .map((s) => getGcj02(s.coords))
      .filter(Boolean)
      .map(([lng, lat]) => [lat, lng]);
    if (latLngs.length === 0) return;
    const bounds = window.L.latLngBounds(latLngs);
    this.map.fitBounds(bounds, {
      paddingTopLeft: [42, 56],
      paddingBottomRight: [42, 54],
      maxZoom: 15,
      animate: !window.matchMedia('(prefers-reduced-motion: reduce)').matches
    });
  }

  focusStop(stop) {
    if (!this.map || !stop) return;
    const gcj = getGcj02(stop.coords);
    if (!gcj) return;
    const zoom = Math.max(this.map.getZoom(), stop.mode === 'walk' ? 15 : 14);
    const animate = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.map.setView([gcj[1], gcj[0]], zoom, { animate });
  }

  invalidateSize() {
    this.map?.invalidateSize();
  }

  destroy() {
    this.map?.remove();
    this.map = null;
  }
}

/**
 * 预留适配器：明天拿到高德 Web 端 JS API Key 后可切换到此实现。
 * 文档：https://lbs.amap.com/api/javascript-api-v2/skill
 */
export class AmapJSAPIAdapter {
  constructor(config) {
    this.config = config;
    this.map = null;
    this.overlays = [];
    this.trip = null;
    this.callbacks = {};
  }

  loadScript() {
    if (window.AMap) return Promise.resolve(window.AMap);
    const { key, securityJsCode, serviceHost, version } = this.config.amapJsApi;
    if (!key) {
      return Promise.reject(new Error('尚未在 config.js 配置 amapJsApi.key'));
    }
    if (serviceHost) {
      window._AMapSecurityConfig = { serviceHost };
    } else if (securityJsCode) {
      window._AMapSecurityConfig = { securityJsCode };
    }
    return new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = `https://webapi.amap.com/maps?v=${version || '2.0'}&key=${encodeURIComponent(key)}`;
      script.async = true;
      script.onload = () => resolve(window.AMap);
      script.onerror = () => reject(new Error('高德 JSAPI 加载失败，请检查 Key 与域名白名单'));
      document.head.appendChild(script);
    });
  }

  async init(container, trip, callbacks = {}) {
    const AMap = await this.loadScript();
    this.trip = trip;
    this.callbacks = callbacks;
    const [lat, lng] = this.config.defaultCenter;
    this.map = new AMap.Map(container, {
      center: [lng, lat],
      zoom: this.config.defaultZoom,
      mapStyle: this.config.amapJsApi.mapStyle || 'amap://styles/whitesmoke',
      viewMode: '2D'
    });
  }

  render(activeDay, selectedId) {
    if (!this.map || !window.AMap || !this.trip) return;
    this.map.remove(this.overlays);
    this.overlays = [];
    const AMap = window.AMap;
    const hotelCoords = getGcj02(this.trip.hotel?.coords);

    for (const day of this.trip.days) {
      if (activeDay !== 'all' && String(day.day) !== String(activeDay)) continue;
      const color = DAY_COLORS[day.day] || '#1F6865';
      const path = day.verifiedPolyline?.length
        ? day.verifiedPolyline
        : [hotelCoords, ...day.stops.map((s) => getGcj02(s.coords))].filter(Boolean);
      if (path.length >= 2) {
        const line = new AMap.Polyline({
          path,
          strokeColor: color,
          strokeWeight: 4,
          strokeOpacity: 0.85,
          lineJoin: 'round'
        });
        this.overlays.push(line);
        this.map.add(line);
      }
    }

    const stops = [this.trip.hotel];
    for (const day of this.trip.days) {
      if (activeDay === 'all' || String(day.day) === String(activeDay)) stops.push(...day.stops);
    }

    for (const stop of stops) {
      if (!stop) continue;
      const gcj = getGcj02(stop.coords);
      if (!gcj) continue;
      const isHotel = stop.id === this.trip.hotel?.id;
      const isSelected = stop.id === selectedId;
      const color = isHotel ? DAY_COLORS[0] : DAY_COLORS[stop.day] || '#1F6865';
      const marker = new AMap.Marker({
        position: gcj,
        content: createPinHtml(isHotel ? '住' : String(stop.seq), color, isHotel, isSelected),
        offset: new AMap.Pixel(isHotel ? -17 : -14, isHotel ? -17 : -14),
        zIndex: isSelected ? 200 : isHotel ? 150 : 100
      });
      marker.on('click', () => this.callbacks.onSelectStop?.(stop.id));
      this.overlays.push(marker);
      this.map.add(marker);
    }
  }

  fitActiveDay() {
    this.map?.setFitView(this.overlays, false, [48, 48, 48, 48]);
  }

  focusStop(stop) {
    const gcj = getGcj02(stop?.coords);
    if (this.map && gcj) this.map.setZoomAndCenter(15, gcj);
  }

  invalidateSize() {
    this.map?.resize?.();
  }

  destroy() {
    this.map?.destroy();
    this.map = null;
  }
}

export function createMapAdapter(config) {
  if (config.mapProvider === 'amap-jsapi' && config.amapJsApi?.key) {
    return new AmapJSAPIAdapter(config);
  }
  return new KeylessLeafletAdapter(config);
}
