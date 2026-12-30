/**
 * 原创像素风英短蓝猫图标库（100% 矢量 pixel-grid SVG，零外部请求，离线秒开）
 * 配色取自用户家英短蓝猫照片：
 * - 雾霾蓝灰短绒毛色 + 浅雾银白口套/胸毛
 * - 蜂蜜琥珀铜圆眼 + 大瞳孔 + 白色高光点
 * - 灰粉小肉垫/内耳/小鼻头
 * - 喜庆绛红红本本 + 暖金烫印点缀
 */
const PALETTE = {
  '.': null,
  O: '#3E4349', // 暖岩灰描边（避免纯黑）
  D: '#5F6973', // 深蓝灰阴影
  B: '#7E8A96', // 英短蓝灰主毛色
  M: '#9AA5B0', // 柔亮蓝灰
  L: '#C8CFD6', // 浅银灰口套 / 小白须 / 胸毛
  W: '#F7F5F2', // 高光白（眼白反光）
  K: '#231F1D', // 琥珀眼中黑瞳孔
  Y: '#C7871F', // 琥珀铜金虹膜
  G: '#E8B84E', // 暖金高光 / 小鱼干 / 烫金
  N: '#7C5E5C', // 豆沙灰棕小鼻头
  P: '#CFA19F', // 雾粉内耳 / 小肉垫
  R: '#A6323B', // 喜庆绛红（红本本 / Day 1）
  S: '#7D222A', // 深红阴影
  T: '#566A7A'  // 雾蓝主强调（Day 2）
};

function renderMatrix(rows, size, label, extraClass = '') {
  const h = rows.length;
  const w = rows[0].length;
  const rects = [];
  for (let y = 0; y < h; y++) {
    const row = rows[y];
    for (let x = 0; x < w; x++) {
      const ch = row[x];
      const fill = PALETTE[ch];
      if (!fill) continue;
      rects.push(`<rect x="${x}" y="${y}" width="1" height="1" fill="${fill}"/>`);
    }
  }
  const aria = label
    ? `role="img" aria-label="${label}"`
    : 'aria-hidden="true"';
  const cls = extraClass ? ` class="px-icon ${extraClass}"` : ' class="px-icon"';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${size}" height="${size}" shape-rendering="crispEdges"${cls} ${aria}>${rects.join('')}</svg>`;
}

// 16×16 发腮圆脸英短蓝猫头像（默认：对称圆润 + 蜂蜜琥珀大圆眼）
const CAT_FACE = [
  '..OO........OO..',
  '.OBPO......OPBO.',
  '.OBMPOOOOOOPMBO.',
  '.OBMMMMMMMMMMBO.',
  '.OMMMBBMMBBMMMO.',
  'OMMMMBBMMBBMMMMO',
  'OMMGYKMMMMGYKMMO',
  'OMMYKKMMMMYKKMMO',
  'OMMYYYLLLLYYYMMO',
  'OMMLLLLNNLLLLMMO',
  '.OLLLLLPPPLLLLO.',
  '.OLLMMMMMMMMLLO.',
  '..ODLLMMMMLLDO..',
  '...OOOOOOOOOO...',
  '................',
  '................'
];

// 16×16 护红本本的英短蓝猫（呼应照片里踩着结婚证的可爱瞬间）
const CAT_GUARD_BOOK = [
  '..OO........OO..',
  '.OBPOOOOOOOOPBO.',
  '.OMMMBBMMBBMMMO.',
  'OMMGYKMMMMGYKMMO',
  'OMMYKKMMMMYKKMMO',
  'OMMLLLLNNLLLLMMO',
  '.OLLLLLPPPLLLLO.',
  '..OOMMMMMMMMOO..',
  '.OMMLMMMMMMLMMO.',
  '.OORRRGGGGGRRRO.',
  'OORRRRGRGGGRRRRO',
  'OMLLRRGGGGGRLLMO',
  'OLMLSSSSSSSSMLMO',
  '.OO.ORRRRRRO.OO.',
  '....OOOOOOOO....',
  '................'
];

// 14×14 像素小肉垫爪印（粉灰肉垫，默认 / 可覆盖色）
const CAT_PAW = [
  '..............',
  '..OO..OO..OO..',
  '.OPPOOPPOPPPO.',
  '.OPPOOPPOPPPO.',
  '..OO..OO..OO..',
  '.....OOOO..OO.',
  '..OOOMPPPOOPPO',
  '.OPPOMPPPOPPPO',
  '.OPPPMPPPPOOO.',
  '..OOOPPPPPO...',
  '...OPPPPPPO...',
  '...OPPPPPPO...',
  '....OOOOOO....',
  '..............'
];

// 14×14 像素小肉垫（简化超清晰版）
const PAW_CRISP = [
  '..............',
  '....OO..OO....',
  '...OPO..OPO...',
  '.OOOPO..OPOOO.',
  'OPPOOO..OOOPPO',
  'OPPO.OOOO.OPPO',
  '.OO.OBMMBO.OO.',
  '...OMPPPPPO...',
  '..OMPPPPPPPO..',
  '..OPPPPPPPPO..',
  '..OBPPPPPPBO..',
  '...OBBBBBBO...',
  '....OOOOOO....',
  '..............'
];

// 14×14 像素趴趴蓝猫（Day 2 / 离线地图陪看小彩蛋）
const CAT_LOAF = [
  '..............',
  '..............',
  '..OO..OO......',
  '.OPO..OPO.....',
  '.OMOOOOMOO....',
  '.OMMMMMMMOO...',
  '.OMKYMMKYMOO..',
  '.OMMLNNLMMMOO.',
  'OOMMLLLLMMMMMO',
  'OBMMBBBBMMMMBO',
  'OMLLBBBBBBBMBO',
  '.OLLLLLMMLLMBO',
  '..OOOOOOOOOOO.',
  '..............'
];

// 14×14 像素小鱼干（Day 3 馋嘴猫点缀）
const PIXEL_FISH = [
  '..............',
  '..............',
  '......OOOO....',
  '....OOGGGGO...',
  '..OOGGYYYYGO..',
  '.OGGGYYYYKYGO.',
  'OGGYGYYYYYYGGO',
  'OGGGYYYYYYYGO.',
  '.OOGGGGGGGGO..',
  '...OOOOOOOO...',
  '..............',
  '..............',
  '..............',
  '..............'
];

// 14×14 像素小鱼干（带鱼尾，更可爱）
const FISH_TREAT = [
  '..............',
  '..............',
  '.....OOOOO..OO',
  '...OOGGGGGOOGO',
  '..OGGGYYYYGGYO',
  '.OGKYYYYYYGYO.',
  '.OGGYYYYYYGYO.',
  '..OGGGYYYYGGYO',
  '...OOGGGGGOOGO',
  '.....OOOOO..OO',
  '..............',
  '..............',
  '..............',
  '..............'
];

// 14×14 像素小红本本 / 锦囊（出行贴士）
const RED_BOOK_BADGE = [
  '..............',
  '..OOOOOOOOO...',
  '.ORRRRRRRRRO..',
  '.ORRRGGGRRRO..',
  '.ORRGGRGGRRO..',
  '.ORRRGGGRRRO..',
  '.ORRRRRRRRRO..',
  '.ORRGGRGGRRO..',
  '.ORRRGGGRRRO..',
  '.ORRRRRRRRRO..',
  '.OSSSSSSSSSO..',
  '..OOOOOOOOO...',
  '..............',
  '..............'
];

// 14×14 像素小猫铃铛
const CAT_BELL = [
  '..............',
  '.....OOOO.....',
  '....OGGGGO....',
  '...OGGYYGGO...',
  '..OGGYYYYGGO..',
  '..OGYYYYYYGO..',
  '..OGYYKKYYGO..',
  '..OGKKYYKKGO..',
  '..OYYYYYYYYO..',
  '...OYYYYYYO...',
  '....OOOOOO....',
  '.....OGGO.....',
  '......OO......',
  '..............'
];

export const PIXEL_MATRICES = {
  catFace: CAT_FACE,
  catGuardBook: CAT_GUARD_BOOK,
  paw: PAW_CRISP,
  catLoaf: CAT_LOAF,
  fish: FISH_TREAT,
  redBook: RED_BOOK_BADGE,
  bell: CAT_BELL,
  altPaw: CAT_PAW,
  altFish: PIXEL_FISH
};

export function getPixelIcon(name, size = 18, options = {}) {
  const rows = PIXEL_MATRICES[name] || CAT_FACE;
  return renderMatrix(rows, size, options.label || '', options.className || '');
}

/**
 * 蓝猫喵言喵语彩蛋（点击顶部像素小蓝猫触发）
 */
export const CAT_LINES = [
  '喵～先去吃官塘潘记牛肉火锅，抢中午第一波。',
  '喵～本猫帮你看紧红本本，你们放心去潮州玩！',
  '喵～Day 2 降温到 14℃，多逛室内馆，别着凉。',
  '喵～韩文公祠和市博物馆记得提前实名预约哦。',
  '喵～江边晚上风大，看完灯光秀早点回酒店吸猫。',
  '喵～离线也可以打开看路线，本猫一直在地图角陪着。',
  '喵～想吃生腌的人只在枫春白粥点一小份就好啦。'
];
