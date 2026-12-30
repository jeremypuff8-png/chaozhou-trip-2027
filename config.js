/**
 * 地图服务配置（单点切换入口）
 *
 * 当前状态：免 Key 模式（leaflet-amap-tiles）
 *   - 地图底图使用高德公开 GCJ-02 中文街道瓦片，无需 API Key 即可展示潮州真实路网
 *   - 离线或瓦片加载失败时自动降级到内置 SVG 示意图
 *   - 导航按钮自动唤起高德 App URI（无精确验证坐标时回退高德搜店 URI）
 *
 * 明天申请高德 Web Key 后的两种升级方式（详见 README.md）：
 *   1. 【推荐 · 零前端密钥泄露】申请「Web 服务」Key，在本地运行：
 *      AMAP_WEB_KEY=你的Key node scripts/sync-amap.mjs
 *      脚本会自动将 data/trip.json 中的坐标、距离、耗时与真实路径折线更新为高德官方数据，
 *      重新 push 到 GitHub 即可，公开站点仍无需暴露任何密钥。
 *   2. 【可选 · 官方 JSAPI 2.0 矢量底图】申请「Web 端 (JS API)」Key 与安全密钥，
 *      在高德控制台绑定域名白名单 `jeremypuff8-png.github.io`，
 *      然后将下方 mapProvider 改为 'amap-jsapi' 并填写对应字段。
 *      注意：纯 GitHub Pages 没有后端代理，直接写死 securityJsCode 存在被查看风险，
 *      建议优先使用 serviceHost 代理或方案 1。
 */
export const APP_CONFIG = {
  // 'leaflet-amap-tiles' | 'amap-jsapi'
  mapProvider: 'leaflet-amap-tiles',

  // 高德公开中文瓦片（GCJ-02，免 Key）
  amapPublicTiles: {
    url: 'https://webrd0{s}.is.autonavi.com/appmaptile?lang=zh_cn&size=1&scale=1&style=8&x={x}&y={y}&z={z}',
    subdomains: ['1', '2', '3', '4'],
    minZoom: 10,
    maxZoom: 18,
    attribution: '© 高德地图'
  },

  // 预留：明天切换高德 JSAPI 2.0 时填写
  amapJsApi: {
    key: '',
    securityJsCode: '',
    serviceHost: '', // 生产环境推荐填写代理地址（如 https://your-domain/_AMapService）
    version: '2.0',
    mapStyle: 'amap://styles/whitesmoke'
  },

  // 地图初始视野（潮州人民广场与古城之间，GCJ-02）
  defaultCenter: [23.6632, 116.6345],
  defaultZoom: 13
};
