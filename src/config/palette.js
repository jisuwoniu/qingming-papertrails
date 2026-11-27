// 宋代矿物淡彩与 papertrails 经典暖光棚拍纸模调色板（第二阶段：三段式完整长卷配置）

export const SONG_PALETTE = {
  silkBase: '#EFE3C8',
  silkLight: '#F9F3E4',
  silkWarm: '#E6D6B4',
  silkEdge: '#FBF6EA',
  silkShadow: '#C7B898',

  inkDark: '#483426',
  inkMid: '#644E3D',
  inkSoft: '#8A7662',

  stoneBlue: '#5D8692',
  stoneBlueLight: '#84A8B0',
  tileBlue: '#647F8A',
  tileLight: '#859EA6',

  willowSpring: '#A6BC72',
  willowMid: '#7FA170',
  willowDeep: '#587E62',
  pineJade: '#4F7258',
  scholarOlive: '#8D9A5E',
  bambooGreen: '#6F9672',
  peachBlossom: '#E8A596',
  peachLight: '#F5CFC3',
  apricotCream: '#F5E4C8',

  ochre: '#C28D56',
  ochreLight: '#DBB07A',
  ochreDark: '#875A36',
  gamboge: '#DFA94B',
  cinnabar: '#C46044',
  cinnabarSoft: '#B96246',

  cityBrick: '#A8A092',
  cityBrickDark: '#7C756A',

  waterShallow: '#9BC1B9',
  waterMid: '#72A6A2',
  waterDeep: '#568E90',
  waterFoam: '#F5EFE0',

  lanternGlow: '#FFC45A',
  lanternCore: '#FFECBC',
};

export const WORLD_CONFIG = {
  // 第二阶段完整三段式长卷（总长 184 单位）：
  // 第一段 东郊踏青（+22 ~ +92） | 第二段 汴河虹桥（-22 ~ +22） | 第三段 城门闹市（-92 ~ -22）
  scrollMinX: -92,
  scrollMaxX: 92,
  scrollMinZ: -21,
  scrollMaxZ: 21,

  walkMinX: -84,
  walkMaxX: 84,
  walkMinZ: -13.5,
  walkMaxZ: 13.5,

  // 立体书动态展开与休眠半径（保证三段长卷始终维持极高帧率）
  popupRadiusNear: 19.0,
  popupRadiusFar: 29.0,

  // 中央汴河主河道
  riverCenterX: 0,
  riverHalfWidth: 7.4,

  // 虹桥参数
  bridgeCenterX: 0,
  bridgeCenterZ: 0.4,
  bridgeSpanX: 17.8,
  bridgeWidthZ: 4.8,
  bridgeArchHeight: 3.35,

  // 第一段：东郊溪涧与乡间小木桥
  creekCenterX: 56,
  creekHalfWidth: 2.8,
  creekBridgeCenterZ: 1.8,
  creekBridgeSpanX: 9.6,
  creekBridgeWidthZ: 3.8,
  creekBridgeArchHeight: 1.05,

  // 第三段：北宋汴京城门楼（瓮城与拱门通道）
  cityGateX: -46,
  cityGateZ: 1.2,
  cityGateOpeningHalfZ: 2.55,
  cityGateHalfThickX: 2.3,
};

export const SCROLL_CHAPTERS = [
  { id: 'east', name: '东郊踏青', x: 56, z: 1.8 },
  { id: 'bridge', name: '汴河虹桥', x: 0, z: 0.4 },
  { id: 'city', name: '城门闹市', x: -56, z: 1.2 },
];

export const LIGHTING_PRESETS = {
  day: {
    bg: 0xE6D8B8,
    fogColor: 0xE8DBBC,
    fogNear: 56,
    fogFar: 130,
    sunColor: 0xFFD9A6,
    sunIntensity: 2.55,
    sunPos: [-22, 36, 18],
    fillColor: 0xF5D9B4,
    fillIntensity: 0.98,
    fillPos: [26, 16, 8],
    hemiSky: 0xFFF1D8,
    hemiGround: 0xC69A6A,
    hemiIntensity: 1.18,
    ambientColor: 0xF5E8CE,
    ambientIntensity: 0.36,
  },
  dusk: {
    bg: 0xD79E6E,
    fogColor: 0xDC9F6C,
    fogNear: 50,
    fogFar: 122,
    sunColor: 0xFF9648,
    sunIntensity: 2.35,
    sunPos: [-36, 14, 12],
    fillColor: 0xC97D68,
    fillIntensity: 0.78,
    fillPos: [24, 14, -6],
    hemiSky: 0xFFB878,
    hemiGround: 0x7A4F38,
    hemiIntensity: 0.96,
    ambientColor: 0xD89A72,
    ambientIntensity: 0.34,
  },
  night: {
    bg: 0x1A2736,
    fogColor: 0x203042,
    fogNear: 48,
    fogFar: 118,
    sunColor: 0xA4C8EE,
    sunIntensity: 0.85,
    sunPos: [-20, 32, 16],
    fillColor: 0x426182,
    fillIntensity: 0.50,
    fillPos: [20, 14, -12],
    hemiSky: 0x4A6B8E,
    hemiGround: 0x262D38,
    hemiIntensity: 0.72,
    ambientColor: 0x2F4156,
    ambientIntensity: 0.32,
  },
};
