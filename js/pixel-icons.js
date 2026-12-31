/**
 * 原创 24×24 全身像素风英短蓝猫精灵库（100% 矢量 pixel-grid SVG，零外部请求，离线秒开）
 *
 * 配色呼应「奶油云朵蓝」方案 A：
 * - 蓝灰柔轮廓（不死黑）：#344252
 * - 雾蓝主毛色：#8DA2B8 / 亮部 #B3C3D4 / 阴影 #6B8096
 * - 奶白口套与肚皮：#EDF2F7 / 纯白高光 #FFFFFF
 * - 蜂蜜琥珀大圆眼：#D98A1F + #F4C45A + #232B35 瞳孔 + #FFFFFF 高光点
 * - 软粉内耳与腮红：#E89AA6 / 珊瑚红小围巾 #E05A47 / 金色小鱼干 #EFA93A
 */
const PALETTE = {
  '.': null,
  O: '#344252', // 柔和深蓝灰轮廓
  S: '#6B8096', // 蓝灰阴影
  B: '#8DA2B8', // 英短蓝灰主毛色
  M: '#B3C3D4', // 蓝灰亮部
  L: '#E4ECF4', // 奶灰白口套/肚皮/小爪
  W: '#FFFFFF', // 眼神高光白
  K: '#232B35', // 瞳孔
  Y: '#D98A1F', // 蜂蜜琥珀虹膜
  G: '#F4C45A', // 暖金高光 / 小鱼干
  P: '#E89AA6', // 粉嫩内耳 / 腮红 / 小肉垫
  N: '#9B6B73', // 小鼻头
  R: '#E05A47', // 珊瑚红小领结/小本本
  C: '#4A7BB7'  // 雾蓝点缀（小Z / 地图）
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
  const aria = label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"';
  const cls = extraClass ? ` class="px-icon ${extraClass}"` : ' class="px-icon"';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${size}" height="${size}" shape-rendering="crispEdges"${cls} ${aria}>${rects.join('')}</svg>`;
}

// 1. 乖巧坐姿全身胖蓝猫（24×24）：大圆发腮脸 + 琥珀亮眼 + 粉腮红 + 奶白小肚皮 + 翘尾巴
const CAT_SIT = [
  '........................',
  '.....OO..........OO.....',
  '....OBPO........OPBO....',
  '....OBMPOOOOOOOOPMBO....',
  '....OBMMBBBBBBBBMMBO....',
  '...OBMMBBBBBBBBBBMMBO...',
  '...OBMBBMBBBBBMBBBMBO...',
  '...OBMWKMBBBBBMWKBMBO...',
  '...OBMYKMBBBBBMYKBMBO...',
  '...OBPYYMBBNNBBYYMPBO...',
  '...OBMMBBLLLLLLBBMMBO...',
  '....OOBMLLLLLLLLMBBO....',
  '.....OOBBBLLLLBBBO......',
  '....OBBBBMLLLLMBBBBO....',
  '...OBBBBBMLLLLMBBBBBO...',
  '...OBBBBBMLLLLMBBBBBOOO.',
  '...OBBSBBMLLLLMBBBSBOMBO',
  '...OBBSBBMLLLLMBBBSB.OBO',
  '...OBBSBBBBBBBBBBBSB.OBO',
  '....OBBBBBBBBBBBBBBOOBO.',
  '....OOBBLBO..OBLBBOOOO..',
  '.....OLLLLOO.OLLLLOO....',
  '......OOOO....OOOO......',
  '........................'
];

// 2. 戴珊瑚红小领结的导游全身蓝猫（24×24）：顶部吉祥物 & 出行贴士
const CAT_GUIDE = [
  '........................',
  '.....OO..........OO.....',
  '....OBPO........OPBO....',
  '....OBMPOOOOOOOOPMBO....',
  '....OBMMBBBBBBBBMMBO....',
  '...OBMMBBBBBBBBBBMMBO...',
  '...OBMBBMBBBBBMBBBMBO...',
  '...OBMWKMBBBBBMWKBMBO...',
  '...OBMYKMBBBBBMYKBMBO...',
  '...OBPYYMBBNNBBYYMPBO...',
  '...OBMMBBLLLLLLBBMMBO...',
  '....OORRRRRRRRRRRROO....',
  '.....OORRRGGRRRRRO......',
  '....OBBBRRGRRRBBBBBO....',
  '...OBBBBBMLLLLMBBBBBO...',
  '...OBBBBBMLLLLMBBBBBOOO.',
  '...OBBSBBMLLLLMBBBSBOMBO',
  '...OBBSBBMLLLLMBBBSB.OBO',
  '...OBBSBBBBBBBBBBBSB.OBO',
  '....OBBBBBBBBBBBBBBOOBO.',
  '....OOBBLBO..OBLBBOOOO..',
  '.....OLLLLOO.OLLLLOO....',
  '......OOOO....OOOO......',
  '........................'
];

// 3. 散步全身蓝猫 · 帧 1（向右迈步，尾巴高高翘起，地图巡游动画用）
const CAT_WALK_1 = [
  '........................',
  '.............OO....OO...',
  '............OBPO..OPBO..',
  '............OBMPOOPMBO..',
  '...OOO......OBMBBBBMMBO.',
  '..OBMBO....OBMMBBBBMMBBO',
  '..OBBO.....OBMBWKYBBMBBO',
  '...OBO.....OBMBKKYBBMBBO',
  '...OBO.....OBMPYYBBNMMBO',
  '...OBO......OBBMMLLLLBBO',
  '...OBOO....OOBBBBBBBBOO.',
  '....OBBOOOOOOBBBBBBBO...',
  '....OBBBBBBBBBBBBBBBBO..',
  '....OBBMMBBBBBBBBBBBBO..',
  '....OBBBBBBBBBBBBBBBBO..',
  '....OBBSBBBBBBBBBBBSBO..',
  '.....OBBSBBBBBBBBBSBO...',
  '.....OOBBOOOOOOOOBBOO...',
  '....OBBO.........OBBO...',
  '...OBBO...........OBBO..',
  '...OLLO...........OLLO..',
  '....OO.............OO...',
  '........................',
  '........................'
];

// 4. 散步全身蓝猫 · 帧 2（向右收步微弹，尾巴轻摆，与帧 1 交替形成可爱步伐）
const CAT_WALK_2 = [
  '........................',
  '........................',
  '.............OO....OO...',
  '............OBPO..OPBO..',
  '....OOO.....OBMPOOPMBO..',
  '...OBMBO....OBMBBBBMMBO.',
  '...OBBO....OBMMBBBBMMBBO',
  '....OBO....OBMBWKYBBMBBO',
  '....OBO....OBMBKKYBBMBBO',
  '....OBO....OBMPYYBBNMMBO',
  '...OBOO.....OBBMMLLLLBBO',
  '....OBBOOOOOOBBBBBBBBOO.',
  '....OBBBBBBBBBBBBBBBBO..',
  '....OBBMMBBBBBBBBBBBBO..',
  '....OBBBBBBBBBBBBBBBBO..',
  '....OBBSBBBBBBBBBBBSBO..',
  '.....OBBSBBBBBBBBBSBO...',
  '.....OOBBOOOOOOOOBBOO...',
  '......OBBO.....OBBO.....',
  '......OBBO.....OBBO.....',
  '......OLLO.....OLLO.....',
  '.......OO.......OO......',
  '........................',
  '........................'
];

// 5. 抱金色小鱼干的吃货全身蓝猫（24×24）：Day 1 牛肉火锅日
const CAT_FISH = [
  '........................',
  '.....OO..........OO.....',
  '....OBPO........OPBO....',
  '....OBMPOOOOOOOOPMBO....',
  '....OBMMBBBBBBBBMMBO....',
  '...OBMMBBBBBBBBBBMMBO...',
  '...OBMBBMBBBBBMBBBMBO...',
  '...OBMWKMBBBBBMWKBMBO...',
  '...OBMYKMBBBBBMYKBMBO...',
  '...OBPYYMBBNNBBYYMPBO...',
  '...OBMMBBLLLLLLBBMMBO...',
  '....OOBBBBBBBBBBBBOO....',
  '....OBBBBBBBBBBBBBBO....',
  '...OBBBOOOOOOOOBBBBBO...',
  '...OBBOOGGGGGGOOOBBBBO..',
  '...OLLOOGKYYGGGYOOBBBOO.',
  '...OLLOOGGGGGGGYOOBBOMBO',
  '...OBBBOOOOOOOOBBBBB.OBO',
  '...OBBSBBBBBBBBBBBSB.OBO',
  '....OBBBBBBBBBBBBBBOOBO.',
  '....OOBBLBO..OBLBBOOOO..',
  '.....OLLLLOO.OLLLLOO....',
  '......OOOO....OOOO......',
  '........................'
];

// 6. 揣手趴趴全身蓝猫（24×24）：Day 2 慢逛展馆 & 离线图陪看
const CAT_LOAF = [
  '........................',
  '........................',
  '........................',
  '........................',
  '....OO......OO..........',
  '...OBPO....OPBO.........',
  '...OBMPOOOOPMBO.........',
  '..OBMMBBBBBBMMBO........',
  '..OBMBWKYBBWKYBO........',
  '..OBMBKKYBBKKYBO........',
  '..OBMPYYBNNBYYPO........',
  '..OBMMBBLLLLBBMMBOOO....',
  '...OOBBBBBBBBBBBBMMBO...',
  '..OBBBBBBBBBBBBBBBMMBO..',
  '.OBBBBBBBBBBBBBBBBBBBBO.',
  '.OBBMMBBBBBBBBBBBBBBBBO.',
  '.OBBBBBBBBBBBBBBBBBBBSBO',
  '.OBBSBBBBBBBBBBBBBBBBSBO',
  '..OBBBBBBBBBBBBBBBBBBSBO',
  '..OOLLBOOLLBBBBBBBBBBBO.',
  '...OOOO..OOOOOOOOOOOOO..',
  '........................',
  '........................',
  '........................'
];

// 7. 蜷缩打盹全身蓝猫（24×24）：酒店大本营（带小 Zzz）
const CAT_SLEEP = [
  '........................',
  '.................CCC....',
  '..................C.....',
  '.................CCC....',
  '.............CC.........',
  '..............C.........',
  '.............CC.........',
  '......OO....OO..........',
  '.....OBPO..OPBO.........',
  '.....OBMPOOPMBO.........',
  '....OBMMBBBBMMBOOO......',
  '...OBMBBBBBBBBBMMBOO....',
  '...OBMKKBBBBKKBMMMBOO...',
  '...OBMPPBNNBPPBBBBBBOO..',
  '..OBBMMBLLLLBMMBBBBBBBO.',
  '..OBBBBBBBBBBBBBBBBBBBBO',
  '..OBBMMBBBBBBBBBBBBBBSBO',
  '..OBBBBBBBBBBBBBBSSSSBBO',
  '...OBBSBBBBBBBBOOOBBBBO.',
  '...OOBBBBBBBBOLLLLOBBO..',
  '.....OOOOOOOOOOOOOOO....',
  '........................',
  '........................',
  '........................'
];

// 8. 伸懒腰全身蓝猫（24×24）：Day 3 睡懒觉返程
const CAT_STRETCH = [
  '........................',
  '........................',
  '..................OO....',
  '.................OBBO...',
  '.................OBBO...',
  '................OBBO....',
  '...............OBBO.....',
  '............OOOOOBO.....',
  '...........OBBBBBBO.....',
  '..........OBBMMBBBBO....',
  '...OO..OO.OBBBBBBBBBO...',
  '..OBPOOPBOOBBBBBBBBBO...',
  '..OBMBBBMOBBBBBBBBBBO...',
  '.OBMWKMWKMBBBBBBBBBBO...',
  '.OBMYKMYKMBBBBSBBBBBO...',
  '.OBPYYNYYPBBBSBBBBBO....',
  '..OBBLLLLBBBOOOBBBO.....',
  '..OOBBBBBBOO...OBBO.....',
  '.OLLLLLBOO.....OBBO.....',
  '..OOOOOO.......OLLO.....',
  '................OO......',
  '........................',
  '........................',
  '........................'
];

export const PIXEL_MATRICES = {
  catSit: CAT_SIT,
  catGuide: CAT_GUIDE,
  catWalk1: CAT_WALK_1,
  catWalk2: CAT_WALK_2,
  catFish: CAT_FISH,
  catLoaf: CAT_LOAF,
  catSleep: CAT_SLEEP,
  catStretch: CAT_STRETCH
};

export function getPixelIcon(name, size = 24, options = {}) {
  const rows = PIXEL_MATRICES[name] || CAT_SIT;
  return renderMatrix(rows, size, options.label || '', options.className || '');
}

/**
 * 蓝猫喵言喵语彩蛋（点击顶部全身像素蓝猫触发）
 */
export const CAT_LINES = [
  '喵～已接好高德官方精确坐标，点导航就能直接出发啦！',
  '喵～第一站先冲官塘潘记牛肉火锅，抢中午第一波。',
  '喵～点地图右上角可以让我在潮州路线上散步带路哦！',
  '喵～Day 2 降温到 14℃，多逛室内展馆，晚上涮卤水锅暖胃。',
  '喵～韩文公祠和市博物馆记得提前实名预约呀。',
  '喵～江边晚上风大，看完灯光秀早点回酒店躺平。',
  '喵～离线也能打开看路线，本猫一直在地图角落陪着。'
];
