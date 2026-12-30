/**
 * 高德地图跳转 URI 构造器（纯函数，无 DOM 副作用）
 *
 * 规则：
 * - 若站点已完成高德官方坐标核验（coords.precision === 'amap-verified'），
 *   直接使用 /navigation 精确坐标导航并自动匹配驾车或步行模式
 * - 否则回退到 /search 按店名+城市定位，避免在未核验坐标时导航到偏差位置
 */
import { getGcj02 } from './coord.js';

const DEFAULT_CITY = '潮州';

export function isWeChatBrowser() {
  if (typeof navigator === 'undefined') return false;
  return /MicroMessenger/i.test(navigator.userAgent || '');
}

export function buildAmapSearchUrl(keyword, city = DEFAULT_CITY) {
  const q = encodeURIComponent(keyword);
  const c = encodeURIComponent(city);
  return `https://uri.amap.com/search?keyword=${q}&city=${c}&callnative=1`;
}

export function buildAmapNavUrl(stop, options = {}) {
  const city = options.city || DEFAULT_CITY;
  const keyword = stop.navKeyword || stop.title;
  const mode = stop.mode === 'walk' ? 'walk' : 'car';
  const gcj = getGcj02(stop.coords);

  // 仅当坐标已通过高德 API 核验时直达 /navigation，否则安全回退搜店
  if (gcj && stop.coords?.precision === 'amap-verified') {
    const [lng, lat] = gcj;
    const name = encodeURIComponent(stop.shortTitle || stop.title);
    return `https://uri.amap.com/navigation?to=${lng},${lat},${name}&mode=${mode}&src=chaozhou-trip-2027&coordinate=gaode&callnative=1`;
  }

  return buildAmapSearchUrl(keyword, city);
}

export function buildAmapAltUrl(alt, city = DEFAULT_CITY) {
  return buildAmapSearchUrl(alt.navKeyword || alt.name, alt.city || city);
}

export function getNavActionLabel(stop) {
  if (stop.coords?.precision === 'amap-verified') {
    return stop.mode === 'walk' ? '高德步行' : '高德导航';
  }
  return stop.mode === 'walk' ? '高德查地点' : '高德搜店';
}

export function getModeLabel(mode) {
  switch (mode) {
    case 'walk':
      return '步行';
    case 'car':
      return '自驾 / 打车';
    case 'taxi':
      return '打车';
    case 'base':
      return '住宿大本营';
    default:
      return '前往';
  }
}
