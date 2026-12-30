# 潮州 3 日慢游路线导览（2027 元旦）

公开、免登录、支持离线查看的 3 日潮州自驾路线导览 PWA。

- **在线访问地址**：https://jeremypuff8-png.github.io/chaozhou-trip-2027/
- **当前模式**：免 Key 首发版（Leaflet + 高德公开 GCJ-02 中文瓦片 + 离线 SVG 方位简图兜底）
- **导航方式**：每站提供「高德搜店 / 导航」一键跳转与「复制地址」按钮；候补店铺仅静态展示，方便群里查看比较。

## 功能特点

- **免登录直接使用**：静态部署于 GitHub Pages，发群里点开即可查看。
- **离线查看**：内置 Service Worker、本地打包 Leaflet 1.9.4 与离线 SVG 方位简图；首次联网访问后，断网或弱网仍可浏览完整日程、候补清单和方位图（已查看过的高德地图区域也会缓存）。
- **微信兼容**：在微信内置浏览器内会给出提示，支持一键复制地址粘贴进高德 App，或用系统浏览器打开直接唤起导航。
- **零密钥泄露**：公开仓库不包含任何 API Key。

## 明天申请高德 Web Key 后的升级方式

### 方式一：推荐 · 构建期核验坐标与真实路线（零前端密钥暴露）

1. 在高德开放平台申请一个 **「Web 服务」** Key。
2. 在本地项目根目录运行（需要 Node.js 20+）：

```bash
AMAP_WEB_KEY=你的Web服务Key node scripts/sync-amap.mjs
```

3. 脚本会自动将 `data/trip.json` 中的酒店与各站点升级为高德官方 GCJ-02 精确坐标（`precision: "amap-verified"`），并写入每日真实驾车/步行折线与距离耗时；前端的「高德搜店」按钮会自动升级为精确坐标直达的「高德导航 / 高德步行」。
4. 将 `sw.js` 中的 `CACHE_VERSION`（例如改为 `'cz-trip-v2'`）递增后提交推送到 `main` 分支，GitHub Actions 会自动重新发布。

### 方式二：可选 · 切换高德 JSAPI 2.0 矢量底图

1. 申请 **「Web 端 (JS API)」** Key 及安全密钥，在高德控制台配置域名白名单 `jeremypuff8-png.github.io`。
2. 编辑 `config.js`，将 `mapProvider` 改为 `'amap-jsapi'` 并填入 `amapJsApi.key`（生产环境推荐配置 `serviceHost` 代理避免在纯静态页面暴露 `securityJsCode`）。
3. 递增 `sw.js` 中的 `CACHE_VERSION` 并推送部署。

## 目录结构

```text
├── index.html                 # 语义化页面与初始 tab 状态
├── config.js                  # 地图 Provider 单点切换配置
├── manifest.webmanifest       # PWA 安装清单
├── sw.js                      # 离线缓存 Service Worker
├── data/trip.json             # 唯一数据源（酒店、日程、候补、贴士）
├── styles/main.css            # 潮州材质配色与响应式双栏布局
├── js/
│   ├── app.js                 # 状态控制、标签页、复制按钮、离线切换
│   ├── coord.js               # WGS-84 ↔ GCJ-02 坐标转换与距离计算
│   ├── nav-links.js           # 高德 URI 构造（未核验坐标自动回退搜店）
│   ├── map-adapter.js         # Leaflet 免 Key / 高德 JSAPI 2.0 适配层
│   └── offline-map.js         # 离线 SVG 方位简图渲染器
├── vendor/leaflet/            # 本地打包的 Leaflet 1.9.4
└── scripts/sync-amap.mjs      # 高德 Web 服务 Key 同步脚本
```

## 本地预览

```bash
python3 -m http.server 8080
```

浏览器打开 `http://localhost:8080` 即可预览。
