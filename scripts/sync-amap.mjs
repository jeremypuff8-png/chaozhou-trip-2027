#!/usr/bin/env node
/**
 * 明天拿到高德「Web 服务」Key 后运行本脚本，一键把所有点位与路线升级为高德官方精确数据：
 *
 *   AMAP_WEB_KEY=你的Web服务Key node scripts/sync-amap.mjs
 *
 * 功能：
 *   1. 使用高德 POI 搜索 API (/v5/place/text) 查询每个站点的精确 GCJ-02 坐标、规范地址与高德 POI ID
 *   2. 使用高德路径规划 API (/v5/direction/driving & /walking) 计算每日真实路线折线、耗时与距离
 *   3. 回写 data/trip.json 并标记 precision: "amap-verified"（前端导航按钮自动升级为 /navigation 精确直达）
 *   4. 全程在本地构建期完成，公开到 GitHub Pages 的代码不包含任何 API Key
 *
 * 零外部依赖，仅需 Node.js 20+。
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const KEY = process.env.AMAP_WEB_KEY;
if (!KEY) {
  console.error('缺少环境变量 AMAP_WEB_KEY。\n用法：AMAP_WEB_KEY=你的Key node scripts/sync-amap.mjs');
  process.exit(1);
}

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const TRIP_PATH = path.resolve(__dirname, '../data/trip.json');

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function fetchJson(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  return res.json();
}

async function lookupPoi(keyword, city = '潮州市') {
  const url = `https://restapi.amap.com/v5/place/text?key=${encodeURIComponent(KEY)}&keywords=${encodeURIComponent(keyword)}&region=${encodeURIComponent(city)}&city_limit=true&page_size=1&show_fields=business`;
  const data = await fetchJson(url);
  if (data.status !== '1' || !data.pois?.length) return null;
  const poi = data.pois[0];
  const [lng, lat] = poi.location.split(',').map(Number);
  const b = poi.business || {};
  return {
    lng,
    lat,
    address: poi.address || '',
    name: poi.name || '',
    id: poi.id || '',
    hours: b.opentime_today || '',
    hoursWeek: b.opentime_week || '',
    tel: b.tel || ''
  };
}

async function fetchSegmentPolyline(origin, destination, mode) {
  const isWalk = mode === 'walk';
  const endpoint = isWalk ? 'walking' : 'driving';
  const url = `https://restapi.amap.com/v5/direction/${endpoint}?key=${encodeURIComponent(KEY)}&origin=${origin[0]},${origin[1]}&destination=${destination[0]},${destination[1]}&show_fields=cost,polyline`;
  const data = await fetchJson(url);
  const pathObj = data?.route?.paths?.[0];
  if (data.status !== '1' || !pathObj) return null;

  const polyline = [];
  for (const step of pathObj.steps || []) {
    if (!step.polyline) continue;
    for (const pair of step.polyline.split(';')) {
      const [lng, lat] = pair.split(',').map(Number);
      if (Number.isFinite(lng) && Number.isFinite(lat)) {
        polyline.push([lng, lat]);
      }
    }
  }
  return {
    distance: Number(pathObj.distance || 0),
    duration: Number(pathObj.cost?.duration || 0),
    polyline
  };
}

async function main() {
  const trip = JSON.parse(await fs.readFile(TRIP_PATH, 'utf8'));
  const city = trip.meta?.city || '潮州市';

  // 1. 核验酒店与各站点坐标及营业时间
  const targets = [trip.hotel, ...trip.days.flatMap((d) => d.stops)];
  for (const stop of targets) {
    if (!stop) continue;
    const kw = stop.navKeyword || stop.title;
    const poi = await lookupPoi(kw, city);
    if (poi) {
      stop.coords = {
        gcj02: [poi.lng, poi.lat],
        precision: 'amap-verified',
        poiId: poi.id,
        matchedName: poi.name
      };
      if (poi.address && !stop.address) stop.address = poi.address;
      if (poi.hours) stop.hours = poi.hours;
      if (poi.tel) stop.tel = poi.tel;
      console.log(`✓ ${stop.title} -> ${poi.name} [${poi.lng}, ${poi.lat}] | 营业: ${poi.hours || '未知'}`);
    } else {
      console.warn(`! 未匹配到精确 POI：${stop.title}（保留原坐标）`);
    }
    await sleep(220);
  }

  // 2. 拉取每日真实路径折线与距离耗时
  for (const day of trip.days) {
    const chain = [trip.hotel, ...day.stops].filter((s) => s?.coords?.gcj02);
    const fullPolyline = [];
    for (let i = 0; i < chain.length - 1; i++) {
      const from = chain[i];
      const to = chain[i + 1];
      const seg = await fetchSegmentPolyline(from.coords.gcj02, to.coords.gcj02, to.mode);
      if (seg) {
        to.legFromPrev = {
          distanceMeters: seg.distance,
          durationSeconds: seg.duration,
          mode: to.mode
        };
        fullPolyline.push(...seg.polyline);
        console.log(`  Day ${day.day} 路段: ${from.shortTitle} -> ${to.shortTitle} (${seg.distance}m, ${Math.round(seg.duration / 60)}min)`);
      }
      await sleep(220);
    }
    if (fullPolyline.length > 1) {
      day.verifiedPolyline = fullPolyline;
    }
  }

  trip.meta.dataSource = 'amap-web-service-verified';
  trip.meta.updatedAt = new Date().toISOString().slice(0, 10);

  await fs.writeFile(TRIP_PATH, JSON.stringify(trip, null, 2) + '\n', 'utf8');
  console.log('\n完成！已更新 data/trip.json。请同时将 sw.js 中的 CACHE_VERSION 递增后推送部署。');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
