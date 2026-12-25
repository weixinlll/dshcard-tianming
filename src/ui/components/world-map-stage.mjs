import {
  WMP_createProjection,
  WMP_getProceduralMapCanvas,
  WMP_projectNode,
} from '../map-engine/parchment-renderer.mjs';

/**
 * Layer 4a Independent Reusable Pan/Zoom Ink World Map Stage Engine
 * Powers seamless 100% pure-code procedural switching between:
 * - `九州山河` (China parchment & celadon ink map + Great Wall + Grand Canal)
 * - `坤舆四海` (Pacific-centered Kunyu Wanguo Quantu world map)
 * ZERO external PNG/JPG/base64 raster cheats!
 * Strictly zero coupling to domains/kernel/ai/host.
 * DSH Tavern single-closure safe: NO useMemo / React.memo, globally unique WMS_* top-level symbols.
 */

const WMS_VIEW_W = 1000;
const WMS_VIEW_H = 562;
const WMS_MIN_ZOOM = 0.8;
const WMS_MAX_ZOOM = 4.5;
const WMS_DRAG_THRESHOLD_PX = 6;
const WMS_STYLE_ID = 'wms-kunyu-world-map-styles';

const WMS_CONTACT_LABELS = Object.freeze({
  unknown: Object.freeze({ label: '未知远邦', tone: 'ink' }),
  heard: Object.freeze({ label: '风闻未通', tone: 'gold' }),
  embassy: Object.freeze({ label: '已通使节', tone: 'jade' }),
  trade: Object.freeze({ label: '互市通商', tone: 'gold' }),
  hostile: Object.freeze({ label: '交恶对峙', tone: 'cinnabar' }),
  ally: Object.freeze({ label: '盟好藩属', tone: 'jade' }),
});

const WMS_MISSION_ACTIONS = Object.freeze([
  { id: 'explore', label: '通使探查', tone: 'ink' },
  { id: 'trade', label: '开市互市', tone: 'gold' },
  { id: 'ally', label: '结好盟约', tone: 'jade' },
  { id: 'pressure', label: '耀武施压', tone: 'cinnabar' },
]);

const WMS_ROUTE_META = Object.freeze({
  sea: { stroke: '#235969', dash: '7 5', label: '郑和古航线' },
  silver: { stroke: '#C89634', dash: '9 5', label: '大帆船银路' },
  land: { stroke: '#7D4427', dash: '5 4', label: '陆上丝路' },
});

const WMS_LAYER_MODES = Object.freeze([
  { id: 'terrain', label: '山水', title: '纯净古卷山水舆图' },
  { id: 'stability', label: '民情', title: '实时显示天下安靖、灾荒与边警热力' },
  { id: 'trade', label: '海贸', title: '高亮白银海贸航路、盟友与外邦态度' },
]);

const WMS_LABEL_DIRECTIONS = Object.freeze({
  liaodong: 'n',
  xuanda: 'nw',
  beijing: 'n',
  shaanxi: 'w',
  nanjing: 'w',
  jiangnan: 'e',
  yuegang: 'w',
  guangzhou: 'w',
  yunnan: 'sw',
  taiwan: 'e',
  joseon: 'ne',
  japan: 'e',
  ryukyu: 'e',
  annam: 'w',
  siam: 'w',
  luzon: 'e',
  malacca: 'w',
  java: 's',
  australia: 'e',
  india: 's',
  samarkand: 'n',
  persia: 's',
  mecca: 's',
  cairo: 'w',
  malindi: 'e',
  cape_good_hope: 's',
  moscow: 'n',
  ottoman: 'n',
  holland: 'e',
  england: 'n',
  papal_rome: 's',
  europe_west: 'w',
  california: 'w',
  mexico: 'w',
  brazil: 'e',
  americas: 'w',
});

// Core global anchors visibly labelled even at 1.0x zoom across ALL 6 continents; dense neighbors reveal crisply on zoom/hover.
const WMS_ALWAYS_VISIBLE_LABELS = new Set([
  'beijing',
  'yuegang',
  'joseon',
  'japan',
  'luzon',
  'malacca',
  'java',
  'australia',
  'india',
  'samarkand',
  'persia',
  'ottoman',
  'cairo',
  'malindi',
  'cape_good_hope',
  'europe_west',
  'mexico',
  'brazil',
  'americas',
]);

const WMS_FALLBACK_REGIONS = Object.freeze([
  { id: 'liaodong', name: '辽东都司', shortTitle: '辽东', sealText: '辽东', layer: 'china', mapX: 438, mapY: 174, chinaX: 78.2, chinaY: 12.2, type: 'garrison', polity: '大明', defaultAttitude: 72, tradeSilverPotential: 80000, distanceMonths: 1, specialty: '山海铁骑、辽参貂皮', poeticNote: '宁锦烽烟连朔塞，霜戈冷照鸭绿波。', connectedIds: ['beijing', 'joseon'] },
  { id: 'xuanda', name: '宣大重镇', shortTitle: '宣大', sealText: '宣大', layer: 'china', mapX: 382, mapY: 186, chinaX: 54.0, chinaY: 18.8, type: 'garrison', polity: '大明', defaultAttitude: 70, tradeSilverPotential: 65000, distanceMonths: 1, specialty: '关外战马、茶马互市', poeticNote: '居庸云暗雁门秋，塞上马嘶驼铃悠。', connectedIds: ['beijing', 'shaanxi'] },
  { id: 'beijing', name: '顺天京师', shortTitle: '京师', sealText: '京师', layer: 'china', mapX: 410, mapY: 196, chinaX: 64.5, chinaY: 24.8, type: 'capital', polity: '大明', defaultAttitude: 100, tradeSilverPotential: 180000, distanceMonths: 1, specialty: '紫禁中枢、四方朝贡', poeticNote: '九重宫阙浮云上，万国衣冠拜冕旒。', connectedIds: ['liaodong', 'xuanda', 'nanjing', 'joseon'] },
  { id: 'shaanxi', name: '陕西三边', shortTitle: '陕西', sealText: '三边', layer: 'china', mapX: 372, mapY: 215, chinaX: 43.2, chinaY: 46.2, type: 'garrison', polity: '大明', defaultAttitude: 62, tradeSilverPotential: 95000, distanceMonths: 1, specialty: '西域驼队、边茶陕盐', poeticNote: '黄沙百战秦川月，古道驼影接玉门。', connectedIds: ['xuanda', 'yunnan', 'persia'] },
  { id: 'nanjing', name: '南京应天', shortTitle: '南京', sealText: '应天', layer: 'china', mapX: 418, mapY: 230, chinaX: 68.4, chinaY: 65.2, type: 'capital', polity: '大明', defaultAttitude: 88, tradeSilverPotential: 160000, distanceMonths: 1, specialty: '漕运总枢、云锦典籍', poeticNote: '六朝烟水绕钟山，千艘漕舰下江关。', connectedIds: ['beijing', 'jiangnan'] },
  { id: 'jiangnan', name: '江南苏杭', shortTitle: '江南', sealText: '江南', layer: 'china', mapX: 425, mapY: 245, chinaX: 74.8, chinaY: 74.5, type: 'port', polity: '大明', defaultAttitude: 86, tradeSilverPotential: 260000, distanceMonths: 1, specialty: '湖丝苏绣、景德青花', poeticNote: '烟柳画桥催织杼，一匹吴绫抵千金。', connectedIds: ['nanjing', 'yuegang', 'japan'] },
  { id: 'yuegang', name: '福建月港', shortTitle: '月港', sealText: '月港', layer: 'china', mapX: 415, mapY: 266, chinaX: 74.2, chinaY: 85.2, type: 'port', polity: '大明', defaultAttitude: 84, tradeSilverPotential: 320000, distanceMonths: 1, specialty: '东西洋舶、瓷茶番银', poeticNote: '千帆云集海澄口，一城灯火通吕宋。', connectedIds: ['jiangnan', 'ryukyu', 'luzon', 'malacca'] },
  { id: 'yunnan', name: '滇南西南', shortTitle: '滇南', sealText: '滇南', layer: 'china', mapX: 368, mapY: 262, chinaX: 39.8, chinaY: 79.5, type: 'garrison', polity: '大明', defaultAttitude: 66, tradeSilverPotential: 110000, distanceMonths: 1, specialty: '滇铜普洱、翡翠宝玉', poeticNote: '苍山雪色入茶瓯，瘴雨西南接缅关。', connectedIds: ['shaanxi', 'india'] },
  { id: 'joseon', name: '朝鲜李朝', shortTitle: '朝鲜', sealText: '朝鲜', layer: 'world', mapX: 446, mapY: 205, chinaX: null, chinaY: null, type: 'tributary', polity: '朝鲜国王', defaultAttitude: 76, tradeSilverPotential: 110000, distanceMonths: 2, specialty: '高丽参、松都墨纸', poeticNote: '汉江春暖奉正朔，岁朝表文渡鸭绿。', connectedIds: ['beijing', 'liaodong', 'japan'] },
  { id: 'japan', name: '日本长崎', shortTitle: '长崎', sealText: '东瀛', layer: 'world', mapX: 468, mapY: 222, chinaX: null, chinaY: null, type: 'foreign', polity: '德川幕府', defaultAttitude: -12, tradeSilverPotential: 290000, distanceMonths: 2, specialty: '石见丁银、倭刀漆器', poeticNote: '长崎海雾锁唐馆，一船生丝换白银。', connectedIds: ['jiangnan', 'joseon', 'ryukyu'] },
  { id: 'ryukyu', name: '琉球中山', shortTitle: '琉球', sealText: '琉球', layer: 'world', mapX: 452, mapY: 248, chinaX: null, chinaY: null, type: 'tributary', polity: '琉球尚氏', defaultAttitude: 82, tradeSilverPotential: 95000, distanceMonths: 2, specialty: '海陆转运、螺钿硫磺', poeticNote: '万国津梁悬东海，册封宝舟踏潮来。', connectedIds: ['yuegang', 'japan', 'luzon'] },
  { id: 'luzon', name: '吕宋马尼拉', shortTitle: '吕宋', sealText: '吕宋', layer: 'world', mapX: 438, mapY: 294, chinaX: null, chinaY: null, type: 'colony', polity: '西属吕宋总督', defaultAttitude: 22, tradeSilverPotential: 460000, distanceMonths: 2, specialty: '佛郎机银元、大帆船丝瓷', poeticNote: '漳泉商帆泊八连，银山万里自东来。', connectedIds: ['yuegang', 'ryukyu', 'malacca', 'americas'] },
  { id: 'malacca', name: '满刺加海峡', shortTitle: '满刺加', sealText: '满刺加', layer: 'world', mapX: 392, mapY: 332, chinaX: null, chinaY: null, type: 'port', polity: '南洋诸国与葡荷商馆', defaultAttitude: 38, tradeSilverPotential: 280000, distanceMonths: 3, specialty: '胡椒丁香、苏木象牙', poeticNote: '宝船遗迹南溟浪，东西季风聚喉咽。', connectedIds: ['yuegang', 'luzon', 'india', 'holland'] },
  { id: 'india', name: '天竺果阿', shortTitle: '天竺', sealText: '天竺', layer: 'world', mapX: 300, mapY: 280, chinaX: null, chinaY: null, type: 'port', polity: '莫卧儿与葡属果阿', defaultAttitude: 24, tradeSilverPotential: 230000, distanceMonths: 4, specialty: '细棉印花、宝石胡椒', poeticNote: '恒河暑雨连天竺，西海番商泊果阿。', connectedIds: ['yunnan', 'malacca', 'persia'] },
  { id: 'persia', name: '波斯萨法维', shortTitle: '波斯', sealText: '波斯', layer: 'world', mapX: 242, mapY: 226, chinaX: null, chinaY: null, type: 'foreign', polity: '萨法维波斯沙阿', defaultAttitude: 30, tradeSilverPotential: 210000, distanceMonths: 4, specialty: '苏麻离青、波斯绒毯', poeticNote: '青花钴料出西域，丝路星霜万古传。', connectedIds: ['shaanxi', 'india', 'ottoman'] },
  { id: 'ottoman', name: '奥斯曼帝国', shortTitle: '奥斯曼', sealText: '鲁迷', layer: 'world', mapX: 188, mapY: 208, chinaX: null, chinaY: null, type: 'foreign', polity: '高门苏丹与大宰相', defaultAttitude: 6, tradeSilverPotential: 240000, distanceMonths: 5, specialty: '鲁迷巨铳、香料锦缎', poeticNote: '两海咽喉锁金角，鲁迷火器动八荒。', connectedIds: ['persia', 'papal_rome'] },
  { id: 'holland', name: '红毛荷兰', shortTitle: '荷兰', sealText: '红毛', layer: 'world', mapX: 122, mapY: 162, chinaX: null, chinaY: null, type: 'foreign', polity: '联省东印度公司', defaultAttitude: -24, tradeSilverPotential: 310000, distanceMonths: 5, specialty: '红夷巨炮、远洋盖伦船', poeticNote: '巨舰排炮逐风浪，海上马车争利权。', connectedIds: ['malacca', 'europe_west'] },
  { id: 'papal_rome', name: '罗马教廷', shortTitle: '罗马', sealText: '大西', layer: 'world', mapX: 142, mapY: 192, chinaX: null, chinaY: null, type: 'foreign', polity: '泰西教宗与耶稣会', defaultAttitude: 42, tradeSilverPotential: 130000, distanceMonths: 6, specialty: '浑天星仪、历算几何', poeticNote: '西贤远渡传历法，格物万卷入钦天。', connectedIds: ['ottoman', 'europe_west'] },
  { id: 'europe_west', name: '泰西葡西', shortTitle: '葡西', sealText: '佛郎机', layer: 'world', mapX: 98, mapY: 198, chinaX: null, chinaY: null, type: 'foreign', polity: '伊比利亚王室', defaultAttitude: 14, tradeSilverPotential: 340000, distanceMonths: 6, specialty: '十字银币、佛郎机铳', poeticNote: '海角尽头启巨帆，双洋铸银归大明。', connectedIds: ['holland', 'papal_rome'] },
  { id: 'americas', name: '波托西银矿', shortTitle: '新大陆', sealText: '银山', layer: 'world', mapX: 898, mapY: 402, chinaX: null, chinaY: null, type: 'colony', polity: '新大陆安第斯总督区', defaultAttitude: 0, tradeSilverPotential: 620000, distanceMonths: 6, specialty: '安第斯白银、金鸡纳霜', poeticNote: '万里大洋彼岸山，云雾银脉汇沧溟。', connectedIds: ['luzon'] },
]);

const WMS_FALLBACK_ROUTES = Object.freeze([
  { id: 'r_land_liao', from: 'beijing', to: 'liaodong', kind: 'land', label: '关宁驿道', ctrlX: 424, ctrlY: 180 },
  { id: 'r_land_xuanda', from: 'beijing', to: 'xuanda', kind: 'land', label: '居庸军路', ctrlX: 396, ctrlY: 186 },
  { id: 'r_land_shaanxi', from: 'xuanda', to: 'shaanxi', kind: 'land', label: '九边驿脉', ctrlX: 374, ctrlY: 199 },
  { id: 'r_land_canal', from: 'beijing', to: 'nanjing', kind: 'land', label: '京杭漕脉', ctrlX: 421, ctrlY: 212 },
  { id: 'r_land_jiangnan', from: 'nanjing', to: 'jiangnan', kind: 'land', label: '江南官道', ctrlX: 425, ctrlY: 236 },
  { id: 'r_land_yuegang', from: 'jiangnan', to: 'yuegang', kind: 'land', label: '闽浙驿路', ctrlX: 425, ctrlY: 257 },
  { id: 'r_land_yunnan', from: 'shaanxi', to: 'yunnan', kind: 'land', label: '巴蜀茶马', ctrlX: 362, ctrlY: 238 },
  { id: 'r_land_silk_road', from: 'shaanxi', to: 'persia', kind: 'land', label: '陆上丝绸之路', ctrlX: 304, ctrlY: 192 },
  { id: 'r_land_tea_india', from: 'yunnan', to: 'india', kind: 'land', label: '西南商道', ctrlX: 334, ctrlY: 258 },
  { id: 'r_land_persia_ottoman', from: 'persia', to: 'ottoman', kind: 'land', label: '西亚驿路', ctrlX: 216, ctrlY: 208 },
  { id: 'r_sea_joseon', from: 'beijing', to: 'joseon', kind: 'sea', label: '渤海使路', ctrlX: 430, ctrlY: 208 },
  { id: 'r_sea_japan', from: 'jiangnan', to: 'japan', kind: 'sea', label: '东海丝船', ctrlX: 452, ctrlY: 234 },
  { id: 'r_sea_japan_ryukyu', from: 'japan', to: 'ryukyu', kind: 'sea', label: '萨摩海道', ctrlX: 468, ctrlY: 238 },
  { id: 'r_sea_yuegang_ryukyu', from: 'yuegang', to: 'ryukyu', kind: 'sea', label: '册封宝舟线', ctrlX: 438, ctrlY: 262 },
  { id: 'r_sea_yuegang_luzon', from: 'yuegang', to: 'luzon', kind: 'sea', label: '南洋月港线', ctrlX: 420, ctrlY: 286 },
  { id: 'r_sea_zhenghe_malacca', from: 'yuegang', to: 'malacca', kind: 'sea', label: '郑和古航线', ctrlX: 398, ctrlY: 302 },
  { id: 'r_sea_malacca_india', from: 'malacca', to: 'india', kind: 'sea', label: '西洋宝船线', ctrlX: 330, ctrlY: 352 },
  { id: 'r_sea_india_persia', from: 'india', to: 'persia', kind: 'sea', label: '阿拉伯海季风线', ctrlX: 258, ctrlY: 286 },
  { id: 'r_sea_ottoman_rome', from: 'ottoman', to: 'papal_rome', kind: 'sea', label: '地中海航路', ctrlX: 170, ctrlY: 196 },
  { id: 'r_sea_rome_west', from: 'papal_rome', to: 'europe_west', kind: 'sea', label: '泰西内海线', ctrlX: 124, ctrlY: 194 },
  { id: 'r_sea_west_holland', from: 'europe_west', to: 'holland', kind: 'sea', label: '北海商线', ctrlX: 100, ctrlY: 154 },
  { id: 'r_sea_holland_malacca', from: 'holland', to: 'malacca', kind: 'sea', label: '好望角远洋航线', ctrlX: 172, ctrlY: 512, pathD: 'M 122 162 C 30 228, 12 430, 148 470 C 265 504, 348 426, 392 332' },
  { id: 'r_silver_manila_galleon', from: 'luzon', to: 'americas', kind: 'silver', label: '马尼拉大帆船银路', ctrlX: 686, ctrlY: 248 },
  { id: 'r_silver_return_pacific', from: 'americas', to: 'yuegang', kind: 'silver', label: '太平洋白银回航线', ctrlX: 652, ctrlY: 448 },
]);

const WMS_CSS = `
.wms-root {
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
  touch-action: none;
  cursor: grab;
  background: #D8C9AA;
}
.wms-root.wms-dragging {
  cursor: grabbing;
}
.wms-viewport {
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
}
.wms-panzoom-layer {
  position: absolute;
  inset: 0;
  transform-origin: center center;
  will-change: transform;
  transition: opacity 360ms ease;
}
.wms-panzoom-layer.wms-smooth {
  transition: transform 240ms cubic-bezier(0.22, 0.85, 0.3, 1), opacity 360ms ease;
}
.wms-panzoom-layer.wms-mode-ink-in {
  animation: wms-ink-reveal 520ms cubic-bezier(0.2, 0.8, 0.25, 1);
}
@keyframes wms-ink-reveal {
  0% { opacity: 0.32; filter: blur(2.5px) sepia(0.28); }
  100% { opacity: 1; filter: blur(0) sepia(0); }
}
.wms-backdrop-img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  pointer-events: none;
  user-select: none;
  -webkit-user-drag: none;
}
.wms-world-svg-layer {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
}
.wms-route-line {
  fill: none;
  stroke-linecap: round;
  transition: opacity 220ms ease, stroke-width 220ms ease;
  animation: wms-route-dash 18s linear infinite;
}
.wms-route-line.wms-kind-silver {
  animation-duration: 12s;
}
.wms-route-line.wms-kind-land {
  animation-duration: 28s;
}
.wms-route-line.wms-highlighted {
  filter: drop-shadow(0 0 3px rgba(232, 198, 118, 0.85));
}
@keyframes wms-route-dash {
  from { stroke-dashoffset: 180; }
  to { stroke-dashoffset: 0; }
}
.wms-world-pins-layer {
  position: absolute;
  inset: 0;
  pointer-events: none;
}
.wms-node-btn {
  position: absolute;
  transform: translate(-50%, -50%);
  pointer-events: auto;
  border: none;
  background: transparent;
  padding: 0;
  margin: 0;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  z-index: 6;
  outline: none;
}
.wms-node-btn:hover,
.wms-node-btn.wms-active {
  z-index: 14;
}
.wms-node-seal {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  font-size: 0;
  line-height: 0;
  transition: transform 180ms ease, box-shadow 180ms ease;
  user-select: none;
}
.wms-node-seal::after {
  content: "";
  display: block;
  width: 4.5px;
  height: 4.5px;
  border-radius: 50%;
  background: currentColor;
}
.wms-node-btn:hover .wms-node-seal,
.wms-node-btn.wms-active .wms-node-seal {
  transform: scale(1.42);
}
.wms-seal-china {
  width: 10px;
  height: 10px;
  color: #8E241C;
  background: rgba(244, 232, 206, 0.88);
  border: 1.25px solid rgba(132, 34, 24, 0.88);
  box-shadow: 0 1px 3px rgba(32, 16, 10, 0.3);
}
.wms-seal-china.wms-capital {
  width: 13px;
  height: 13px;
  color: #8B1C14;
  background: #F6EAD2;
  border: 1.4px solid #8A1E16;
  box-shadow: 0 0 0 1.8px rgba(196, 152, 66, 0.62), 0 1px 4px rgba(36, 14, 8, 0.36);
}
.wms-seal-jade {
  width: 9.5px;
  height: 9.5px;
  color: #21574F;
  background: rgba(226, 236, 228, 0.88);
  border: 1.2px solid rgba(40, 98, 90, 0.84);
  box-shadow: 0 1px 3px rgba(16, 30, 28, 0.28);
}
.wms-seal-gold {
  width: 9.5px;
  height: 9.5px;
  color: #7A5218;
  background: rgba(242, 226, 190, 0.9);
  border: 1.2px solid rgba(138, 98, 36, 0.85);
  box-shadow: 0 1px 3px rgba(48, 30, 10, 0.26);
}
.wms-seal-hostile {
  width: 11px;
  height: 11px;
  color: #8D1E15;
  background: rgba(246, 224, 216, 0.92);
  border: 1.3px dashed rgba(142, 28, 20, 0.9);
  box-shadow: 0 0 6px rgba(158, 34, 27, 0.36);
}
.wms-seal-unknown {
  width: 8.5px;
  height: 8.5px;
  color: #5C4C38;
  background: rgba(235, 223, 198, 0.78);
  border: 1px dashed rgba(68, 54, 38, 0.66);
}
.wms-node-btn.wms-active .wms-node-seal {
  box-shadow: 0 0 0 2.5px rgba(212, 170, 88, 0.86), 0 0 10px rgba(154, 38, 28, 0.42);
}
.wms-node-trade-dot {
  position: absolute;
  top: -2px;
  right: -2px;
  width: 4.5px;
  height: 4.5px;
  border-radius: 50%;
  background: #C99838;
  border: 0.8px solid #3D250B;
}
.wms-node-label {
  position: absolute;
  white-space: nowrap;
  font-family: "Huiwen-mincho", "Noto Serif SC", "Songti SC", "STSong", serif;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.1em;
  color: #2A2014;
  background: transparent;
  border: none;
  border-radius: 0;
  padding: 0 1px;
  line-height: 1.2;
  pointer-events: none;
  box-shadow: none;
  text-shadow:
    0 0 4px rgba(246, 238, 216, 1),
    0 0 8px rgba(242, 230, 202, 0.96),
    0 1px 2px rgba(248, 240, 222, 0.98);
  transition: opacity 180ms ease, color 160ms ease;
}
.wms-node-btn:hover .wms-node-label,
.wms-node-btn.wms-active .wms-node-label {
  color: #8A1E16;
  opacity: 1 !important;
}
.wms-dir-n { bottom: calc(100% + 2px); left: 50%; transform: translateX(-50%); }
.wms-dir-s { top: calc(100% + 2px); left: 50%; transform: translateX(-50%); }
.wms-dir-w { right: calc(100% + 4px); top: 50%; transform: translateY(-50%); }
.wms-dir-e { left: calc(100% + 4px); top: 50%; transform: translateY(-50%); }
.wms-dir-nw { bottom: calc(100% + 1px); right: 60%; }
.wms-dir-ne { bottom: calc(100% + 1px); left: 65%; }
.wms-dir-sw { top: calc(100% + 1px); right: 60%; }
.wms-dir-se { top: calc(100% + 1px); left: 65%; }
.wms-node-label.wms-quiet {
  opacity: 0;
}
.wms-node-btn:hover .wms-node-label.wms-quiet,
.wms-node-btn.wms-active .wms-node-label.wms-quiet {
  opacity: 1;
}
.wms-expedition-dot {
  animation: wms-ship-pulse 2.4s ease-in-out infinite;
}
@keyframes wms-ship-pulse {
  0%, 100% { opacity: 0.72; }
  50% { opacity: 1; }
}
.wms-layer-pills {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  padding: 2px;
  background: rgba(34, 27, 20, 0.82);
  border: 1px solid rgba(202, 168, 98, 0.48);
  border-radius: 6px;
  backdrop-filter: blur(4px);
  box-shadow: 0 3px 10px rgba(0, 0, 0, 0.28);
}
.wms-layer-pill {
  border: none;
  background: transparent;
  color: rgba(236, 220, 186, 0.8);
  font-family: "Huiwen-mincho", "Noto Serif SC", "Songti SC", serif;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.08em;
  padding: 3px 8px;
  border-radius: 4px;
  cursor: pointer;
  transition: background 0.16s ease, color 0.16s ease;
}
.wms-layer-pill:hover {
  color: #FBF0D4;
  background: rgba(202, 168, 98, 0.18);
}
.wms-layer-pill.active {
  background: linear-gradient(180deg, #8F241C 0%, #681711 100%);
  color: #FAF0D8;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.35);
}
@keyframes wms-fog-drift {
  0% { transform: translateX(-18px); opacity: 0.22; }
  50% { transform: translateX(18px); opacity: 0.38; }
  100% { transform: translateX(-18px); opacity: 0.22; }
}
.wms-ambient-mist {
  position: absolute;
  inset: 0;
  pointer-events: none;
  background:
    radial-gradient(ellipse 36% 18% at 22% 16%, rgba(248, 240, 220, 0.28), transparent 72%),
    radial-gradient(ellipse 40% 20% at 76% 84%, rgba(244, 234, 208, 0.24), transparent 74%);
  animation: wms-fog-drift 22s ease-in-out infinite;
}
.wms-controls-bar {
  position: absolute;
  top: 96px;
  left: 20px;
  z-index: 26;
  display: flex;
  align-items: center;
  gap: 8px;
  pointer-events: auto;
}
.wms-jade-switch {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 32px;
  padding: 0 12px;
  border-radius: 4px;
  border: 1.2px solid rgba(196, 162, 92, 0.72);
  background: linear-gradient(180deg, rgba(35, 62, 60, 0.92), rgba(20, 38, 39, 0.94));
  color: #EFE4CA;
  font-family: "Huiwen-mincho", "Noto Serif SC", "Songti SC", serif;
  font-size: 12.5px;
  letter-spacing: 0.08em;
  cursor: pointer;
  box-shadow: 0 3px 12px rgba(10, 14, 12, 0.42), inset 0 0 0 1px rgba(154, 198, 184, 0.22);
  transition: transform 160ms ease, border-color 160ms ease, background 160ms ease;
}
.wms-jade-switch:hover {
  border-color: #E8CB88;
  transform: translateY(-1px);
}
.wms-jade-switch.wms-is-world {
  background: linear-gradient(180deg, rgba(142, 34, 27, 0.94), rgba(92, 20, 15, 0.95));
  border-color: rgba(235, 198, 118, 0.85);
}
.wms-compass-ctrl {
  display: inline-flex;
  align-items: center;
  height: 32px;
  border-radius: 4px;
  overflow: hidden;
  border: 1px solid rgba(196, 162, 92, 0.56);
  background: rgba(18, 15, 12, 0.84);
  box-shadow: 0 3px 10px rgba(8, 8, 6, 0.36);
}
.wms-compass-btn {
  width: 28px;
  height: 30px;
  border: none;
  background: transparent;
  color: #EBD5A5;
  font-family: "Huiwen-mincho", "Noto Serif SC", serif;
  font-size: 14px;
  cursor: pointer;
  transition: background 140ms ease;
}
.wms-compass-btn:hover {
  background: rgba(198, 161, 90, 0.24);
}
.wms-compass-btn.wms-reset {
  width: auto;
  padding: 0 8px;
  font-size: 11.5px;
  letter-spacing: 0.08em;
  border-left: 1px solid rgba(196, 162, 92, 0.25);
}
.wms-zoom-readout {
  font-size: 11px;
  color: #D7C297;
  min-width: 38px;
  text-align: center;
  padding: 0 2px;
  border-left: 1px solid rgba(196, 162, 92, 0.2);
  border-right: 1px solid rgba(196, 162, 92, 0.2);
  user-select: none;
}
.wms-route-legend {
  position: absolute;
  top: 136px;
  left: 20px;
  z-index: 20;
  display: inline-flex;
  align-items: center;
  gap: 10px;
  padding: 5px 11px;
  border-radius: 3px;
  background: rgba(244, 235, 214, 0.84);
  backdrop-filter: blur(4px);
  border: 1px solid rgba(154, 118, 64, 0.50);
  box-shadow: 0 3px 10px rgba(32, 24, 14, 0.18), inset 0 0 0 1px rgba(255, 248, 230, 0.48);
  color: #2B2219;
  font-size: 11px;
  letter-spacing: 0.05em;
  pointer-events: none;
}
.wms-legend-item {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}
.wms-legend-swatch {
  display: inline-block;
  width: 14px;
  height: 0;
  border-top: 2px dashed currentColor;
}
.wms-edge-hint {
  position: absolute;
  left: 22px;
  bottom: 98px;
  z-index: 24;
  padding: 5px 12px;
  border-radius: 3px;
  background: rgba(22, 18, 14, 0.84);
  border: 1px solid rgba(204, 169, 98, 0.56);
  color: #EFE0BC;
  font-family: "LXGW WenKai", "STKaiti", "KaiTi", serif;
  font-size: 12.5px;
  letter-spacing: 0.06em;
  pointer-events: none;
  opacity: 0;
  transform: translateY(6px);
  transition: opacity 260ms ease, transform 260ms ease;
}
.wms-edge-hint.wms-visible {
  opacity: 1;
  transform: translateY(0);
}
.wms-region-slip {
  position: absolute;
  right: 22px;
  top: 50%;
  transform: translateY(-48%);
  z-index: 36;
  width: min(312px, calc(100vw - 36px));
  max-height: calc(100vh - 170px);
  overflow-y: auto;
  scrollbar-width: none;
  padding: 13px 15px 14px;
  border-radius: 4px;
  color: #1C1712;
  background:
    radial-gradient(ellipse at 18% 12%, rgba(248, 240, 224, 0.98), rgba(228, 213, 184, 0.98) 72%, rgba(207, 189, 155, 0.99));
  background-color: #EDE1C8;
  border: 1.5px solid rgba(154, 114, 58, 0.7);
  box-shadow: 0 12px 32px rgba(14, 10, 6, 0.45), inset 0 0 0 1px rgba(255, 248, 232, 0.55);
  pointer-events: auto;
}
.wms-region-slip::-webkit-scrollbar {
  display: none;
}
.wms-slip-head {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 8px;
  border-bottom: 1px solid rgba(138, 104, 58, 0.34);
  padding-bottom: 7px;
  margin-bottom: 8px;
}
.wms-slip-title {
  margin: 0;
  font-size: 16px;
  letter-spacing: 0.08em;
  color: #1A1410;
}
.wms-slip-polity {
  font-size: 11.5px;
  color: #5C4E3C;
  margin-top: 2px;
}
.wms-slip-close {
  border: 1px solid rgba(114, 88, 56, 0.4);
  background: rgba(255, 248, 234, 0.72);
  color: #3A2C1D;
  border-radius: 3px;
  width: 24px;
  height: 24px;
  line-height: 20px;
  cursor: pointer;
  font-size: 15px;
}
.wms-slip-badge {
  display: inline-block;
  padding: 1px 7px;
  border-radius: 2px;
  font-size: 11px;
  margin-right: 6px;
  border: 1px solid transparent;
}
.wms-badge-jade { background: rgba(45, 94, 86, 0.14); border-color: rgba(45, 94, 86, 0.45); color: #204A44; }
.wms-badge-gold { background: rgba(188, 138, 44, 0.16); border-color: rgba(172, 122, 34, 0.5); color: #6B4A10; }
.wms-badge-cinnabar { background: rgba(162, 36, 28, 0.14); border-color: rgba(162, 36, 28, 0.45); color: #8D1F18; }
.wms-badge-ink { background: rgba(54, 46, 36, 0.1); border-color: rgba(54, 46, 36, 0.3); color: #3D3327; }
.wms-slip-poem {
  font-family: "LXGW WenKai", "STKaiti", "KaiTi", serif;
  font-size: 12.5px;
  line-height: 1.55;
  color: #493D30;
  padding: 5px 8px;
  margin: 7px 0;
  background: rgba(186, 156, 108, 0.14);
  border-left: 2.5px solid #9E221B;
}
.wms-att-bar-wrap {
  margin: 7px 0 8px;
}
.wms-att-label-row {
  display: flex;
  justify-content: space-between;
  font-size: 11.5px;
  color: #3D3226;
  margin-bottom: 3px;
}
.wms-att-track {
  position: relative;
  height: 7px;
  border-radius: 4px;
  background: rgba(58, 46, 32, 0.16);
  overflow: hidden;
}
.wms-att-fill {
  height: 100%;
  border-radius: 4px;
  transition: width 240ms ease;
}
.wms-meta-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 5px 8px;
  font-size: 11.5px;
  color: #3D3125;
  padding: 6px 0;
  border-top: 1px dashed rgba(130, 98, 56, 0.28);
  border-bottom: 1px dashed rgba(130, 98, 56, 0.28);
  margin-bottom: 8px;
}
.wms-last-summary {
  font-size: 11.5px;
  line-height: 1.48;
  color: #5A452C;
  margin-bottom: 8px;
}
.wms-action-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 6px;
  margin-bottom: 9px;
}
.wms-action-btn {
  padding: 6px 6px;
  border-radius: 3px;
  font-family: "Huiwen-mincho", "Noto Serif SC", serif;
  font-size: 12px;
  letter-spacing: 0.05em;
  cursor: pointer;
  border: 1px solid rgba(90, 68, 42, 0.42);
  background: rgba(250, 242, 224, 0.85);
  color: #241C14;
  transition: background 150ms ease, transform 120ms ease;
}
.wms-action-btn:hover {
  transform: translateY(-1px);
  background: #FFF9EB;
}
.wms-action-btn.wms-tone-gold { border-color: #B4832E; background: rgba(226, 184, 96, 0.22); color: #52360A; }
.wms-action-btn.wms-tone-jade { border-color: #35675F; background: rgba(54, 112, 102, 0.16); color: #1E443E; }
.wms-action-btn.wms-tone-cinnabar { border-color: #9E221B; background: rgba(158, 34, 27, 0.14); color: #7C1913; }
.wms-freeform-box {
  border-top: 1px solid rgba(138, 104, 58, 0.3);
  padding-top: 8px;
}
.wms-freeform-title {
  font-size: 11.5px;
  font-weight: 700;
  color: #7D211A;
  letter-spacing: 0.05em;
  margin-bottom: 5px;
}
.wms-freeform-input {
  width: 100%;
  min-height: 54px;
  resize: vertical;
  border-radius: 3px;
  border: 1px solid rgba(120, 90, 52, 0.46);
  background: rgba(255, 250, 238, 0.9);
  color: #1C1610;
  font-family: "LXGW WenKai", "STKaiti", "KaiTi", serif;
  font-size: 12px;
  padding: 5px 7px;
  outline: none;
}
.wms-freeform-input:focus {
  border-color: #9E221B;
  box-shadow: 0 0 0 2px rgba(158, 34, 27, 0.12);
}
.wms-freeform-send {
  margin-top: 6px;
  width: 100%;
  padding: 6px 10px;
  border-radius: 3px;
  border: 1px solid #C89B4D;
  background: linear-gradient(180deg, #A92820, #7E1B14);
  color: #F8EBD0;
  font-family: "Huiwen-mincho", "Noto Serif SC", serif;
  font-size: 12.5px;
  letter-spacing: 0.1em;
  cursor: pointer;
}
.wms-freeform-send:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}
@media (prefers-reduced-motion: reduce) {
  .wms-route-line, .wms-expedition-dot, .wms-panzoom-layer.wms-mode-ink-in {
    animation: none !important;
  }
}
`;

function WMS_injectStylesOnce() {
  if (typeof document === 'undefined' || !document.head) return;
  if (document.getElementById(WMS_STYLE_ID)) return;
  const el = document.createElement('style');
  el.id = WMS_STYLE_ID;
  el.textContent = WMS_CSS;
  document.head.appendChild(el);
}

function WMS_clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function WMS_formatSilverWan(silver) {
  const num = Number(silver || 0);
  if (!Number.isFinite(num) || num <= 0) return '—';
  const wan = num / 10000;
  return wan >= 100 ? `${Math.round(wan)}万两` : `${wan.toFixed(1)}万两`;
}

function WMS_attitudeLabel(att) {
  if (att >= 65) return '亲睦邦交';
  if (att >= 25) return '友善通和';
  if (att > -20) return '审慎观望';
  if (att > -55) return '猜忌冷淡';
  return '敌对交恶';
}

function WMS_buildCurvePath(fromNode, toNode, route) {
  const x1 = Number(fromNode.mapX || 0);
  const y1 = Number(fromNode.mapY || 0);
  const x2 = Number(toNode.mapX || 0);
  const y2 = Number(toNode.mapY || 0);

  // Special grand oceanic curves computed dynamically from exact projected endpoints so every route snaps to its real port!
  if (route?.id === 'r_sea_holland_malacca') {
    // Sweeps around Africa's Cape of Good Hope cleanly into Malacca!
    return `M ${x1.toFixed(1)} ${y1.toFixed(1)} C ${(x1 - 95).toFixed(1)} ${(y1 + 115).toFixed(1)}, 34 452, 166 472 C 270 486, ${(x2 - 42).toFixed(1)} ${(y2 + 95).toFixed(1)}, ${x2.toFixed(1)} ${y2.toFixed(1)}`;
  }
  if (route?.id === 'r_silver_manila_galleon') {
    const mx = (x1 + x2) * 0.5;
    const my = Math.min(y1, y2) - 46;
    return `M ${x1.toFixed(1)} ${y1.toFixed(1)} Q ${mx.toFixed(1)} ${my.toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}`;
  }
  if (route?.id === 'r_silver_return_pacific') {
    const mx = (x1 + x2) * 0.5;
    const my = Math.max(y1, y2) + 52;
    return `M ${x1.toFixed(1)} ${y1.toFixed(1)} Q ${mx.toFixed(1)} ${my.toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}`;
  }

  const dx = x2 - x1;
  const dy = y2 - y1;
  const dist = Math.hypot(dx, dy) || 1;
  // Gentle cartographic arc bowing subtly outward
  const bow = Math.min(44, dist * (route?.kind === 'sea' ? 0.16 : 0.10)) * (route?.kind === 'sea' ? 1 : -0.7);
  const nx = -dy / dist;
  const ny = dx / dist;
  const mx = (x1 + x2) * 0.5 + nx * bow * 0.45;
  const my = (y1 + y2) * 0.5 + ny * bow * 0.45 - Math.abs(dx) * 0.04;
  return `M ${x1.toFixed(1)} ${y1.toFixed(1)} Q ${mx.toFixed(1)} ${my.toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}`;
}

function WMS_midPointOnQuad(fromNode, toNode, route) {
  const t = 0.5;
  const inv = 1 - t;
  const x1 = Number(fromNode.mapX || 0);
  const y1 = Number(fromNode.mapY || 0);
  const x2 = Number(toNode.mapX || 0);
  const y2 = Number(toNode.mapY || 0);
  const cx = Number.isFinite(route.ctrlX) ? route.ctrlX : (x1 + x2) / 2;
  const cy = Number.isFinite(route.ctrlY) ? route.ctrlY : (y1 + y2) / 2 - Math.abs(x2 - x1) * 0.08;
  return {
    x: inv * inv * x1 + 2 * inv * t * cx + t * t * x2,
    y: inv * inv * y1 + 2 * inv * t * cy + t * t * y2,
  };
}

function WMS_normalizeRegionsAndRoutes(regionsProp, routesProp, worldNodesState) {
  let rawNodes = WMS_FALLBACK_REGIONS;
  let rawRoutes = WMS_FALLBACK_ROUTES;
  if (regionsProp && Array.isArray(regionsProp.nodes) && regionsProp.nodes.length > 0) {
    rawNodes = regionsProp.nodes;
    if (Array.isArray(regionsProp.routes) && regionsProp.routes.length > 0) {
      rawRoutes = regionsProp.routes;
    }
  } else if (Array.isArray(regionsProp) && regionsProp.length > 0) {
    rawNodes = regionsProp;
  }
  if (Array.isArray(routesProp) && routesProp.length > 0) {
    rawRoutes = routesProp;
  }

  const nodes = rawNodes.map(n => {
    const dyn = worldNodesState && worldNodesState[n.id] ? worldNodesState[n.id] : null;
    const attitude = Number.isFinite(n.attitude)
      ? n.attitude
      : dyn && Number.isFinite(dyn.attitude)
        ? dyn.attitude
        : Number(n.defaultAttitude ?? 0);
    const defaultLevel =
      n.layer === 'china' || n.id === 'joseon'
        ? 'ally'
        : n.id === 'ryukyu'
          ? 'embassy'
          : n.id === 'luzon' || n.id === 'malacca' || n.id === 'japan'
            ? 'trade'
            : n.id === 'americas'
              ? 'unknown'
              : 'heard';
    const contactLevel = n.contactLevel || (dyn && dyn.contactLevel) || defaultLevel;
    const tradeActive =
      typeof n.tradeActive === 'boolean'
        ? n.tradeActive
        : dyn && typeof dyn.tradeActive === 'boolean'
          ? dyn.tradeActive
          : n.layer === 'china' || n.id === 'joseon' || n.id === 'ryukyu';
    const lastActionSummary =
      n.lastActionSummary || (dyn && dyn.lastActionSummary) || '';
    return {
      ...n,
      attitude: WMS_clamp(Math.round(attitude), -100, 100),
      contactLevel,
      tradeActive,
      lastActionSummary,
    };
  });

  return { nodes, routes: rawRoutes };
}

function WMS_resolveUrl(assetOrUrl, resolveAssetUrl) {
  if (!assetOrUrl) return '';
  const str = String(assetOrUrl);
  if (/^(?:https?:|data:|blob:|\/|\.)/.test(str)) return str;
  if (typeof resolveAssetUrl === 'function') {
    return resolveAssetUrl(str) || str;
  }
  return str;
}

function WMS_renderFallbackWorldBackdrop(h) {
  return h(
    'svg',
    {
      className: 'wms-backdrop-img',
      viewBox: `0 0 ${WMS_VIEW_W} ${WMS_VIEW_H}`,
      preserveAspectRatio: 'xMidYMid slice',
      'aria-hidden': 'true',
    },
    h(
      'defs',
      null,
      h(
        'radialGradient',
        { id: 'wms-parchment-ocean', cx: '54%', cy: '48%', r: '62%' },
        h('stop', { offset: '0%', stopColor: '#DFCFA9' }),
        h('stop', { offset: '62%', stopColor: '#CEBA90' }),
        h('stop', { offset: '100%', stopColor: '#A9926A' })
      )
    ),
    h('rect', { x: 0, y: 0, width: WMS_VIEW_W, height: WMS_VIEW_H, fill: 'url(#wms-parchment-ocean)' }),
    h('ellipse', { cx: 500, cy: 281, rx: 478, ry: 262, fill: 'none', stroke: '#6E5838', strokeWidth: 2, opacity: 0.4 }),
    h('ellipse', { cx: 500, cy: 281, rx: 390, ry: 256, fill: 'none', stroke: '#7A6340', strokeWidth: 0.9, opacity: 0.25 }),
    h('ellipse', { cx: 500, cy: 281, rx: 240, ry: 256, fill: 'none', stroke: '#7A6340', strokeWidth: 0.9, opacity: 0.25 }),
    // Soft ink landmass silhouettes matching bg_18_kunyu_world_map.jpg layout
    h('path', {
      d: 'M 75 180 Q 140 95 270 112 Q 395 108 485 150 Q 455 215 445 270 Q 395 315 352 292 Q 315 340 285 280 Q 220 260 198 225 Q 155 220 92 212 Z',
      fill: '#7F9176',
      opacity: 0.42,
      stroke: '#3A3224',
      strokeWidth: 1,
    }),
    h('path', {
      d: 'M 65 226 Q 160 218 225 268 Q 202 395 152 438 Q 108 380 48 310 Z',
      fill: '#BFA777',
      opacity: 0.46,
      stroke: '#4F422D',
      strokeWidth: 0.9,
    }),
    h('path', {
      d: 'M 640 128 Q 760 88 860 165 Q 845 245 812 276 Q 748 258 688 188 Z',
      fill: '#899A7D',
      opacity: 0.42,
      stroke: '#3A3224',
      strokeWidth: 0.9,
    }),
    h('path', {
      d: 'M 835 288 Q 925 292 965 362 Q 922 462 885 502 Q 845 432 825 352 Z',
      fill: '#899A7D',
      opacity: 0.42,
      stroke: '#3A3224',
      strokeWidth: 0.9,
    })
  );
}

function WMS_renderCompassRose(h, cx, cy, radius) {
  const rays = [];
  for (let i = 0; i < 16; i++) {
    const angle = (i * Math.PI) / 8;
    const len = i % 2 === 0 ? 340 : 210;
    rays.push(
      h('line', {
        key: `ray_${i}`,
        x1: cx,
        y1: cy,
        x2: (cx + Math.cos(angle) * len).toFixed(1),
        y2: (cy + Math.sin(angle) * len).toFixed(1),
        stroke: '#5E492A',
        strokeWidth: i % 4 === 0 ? 0.65 : 0.35,
        opacity: i % 4 === 0 ? 0.24 : 0.13,
      })
    );
  }
  return h(
    'g',
    { 'aria-hidden': 'true' },
    rays,
    h('circle', { cx, cy, r: radius, fill: 'none', stroke: '#6E532D', strokeWidth: 1, opacity: 0.36 }),
    h('circle', { cx, cy, r: radius * 0.55, fill: 'none', stroke: '#6E532D', strokeWidth: 0.7, opacity: 0.28 }),
    h('polygon', {
      points: `${cx},${cy - radius * 1.15} ${cx + 4},${cy - 4} ${cx},${cy} ${cx - 4},${cy - 4}`,
      fill: '#9E221B',
      opacity: 0.46,
    }),
    h('polygon', {
      points: `${cx},${cy + radius * 1.15} ${cx + 4},${cy + 4} ${cx},${cy} ${cx - 4},${cy + 4}`,
      fill: '#4C3C28',
      opacity: 0.36,
    })
  );
}

function WMS_ProceduralMapCanvas({ React, mode, zoom = 1 }) {
  const canvasRef = React.useRef(null);
  const baseW = mode === 'world' ? 1920 : 1600;
  const baseH = mode === 'world' ? 1080 : 900;

  React.useEffect(() => {
    const el = canvasRef.current;
    if (!el || typeof document === 'undefined') return;
    if (el.width !== baseW || el.height !== baseH) {
      el.width = baseW;
      el.height = baseH;
    }
    const atlas = WMP_getProceduralMapCanvas(mode, baseW, baseH);
    const ctx = el.getContext('2d');
    if (ctx && atlas?.canvas) {
      ctx.clearRect(0, 0, baseW, baseH);
      ctx.drawImage(atlas.canvas, 0, 0, baseW, baseH);
    }
  }, [mode, baseW, baseH]);

  return React.createElement('canvas', {
    ref: canvasRef,
    width: baseW,
    height: baseH,
    className: 'wms-backdrop-img',
    'data-wms-pure-code': 'true',
    'data-wms-map-mode': mode,
    'data-wms-zoom': Number(zoom || 1).toFixed(2),
    'aria-hidden': 'true',
  });
}

export function createWorldMapStage({ React, resolveAssetUrl = null }) {
  const h = React.createElement;

  return function WorldMapStage(props) {
    const {
      mode = 'china',
      onModeChange,
      chinaBackdropUrl = '',
      worldBackdropUrl = 'bg_18_kunyu_world_map.jpg',
      regions = null,
      routes = null,
      worldNodesState = null,
      expeditions = [],
      chinaNodes = null,
      chinaOverlayRegions = null,
      activeRegionId = null,
      onSelectRegion,
      onWorldAction,
      onDispatchFreeform,
      playSfx,
      children,
    } = props || {};

    const stageRef = React.useRef(null);
    const dragRef = React.useRef({
      active: false,
      pointerId: null,
      startX: 0,
      startY: 0,
      originPanX: 0,
      originPanY: 0,
      movedDistance: 0,
    });
    const zoomRef = React.useRef(1);
    const panRef = React.useRef({ x: 0, y: 0 });
    const edgeTimerRef = React.useRef(null);

    const [pan, setPan] = React.useState({ x: 0, y: 0 });
    const [zoom, setZoom] = React.useState(1);
    const [isDragging, setIsDragging] = React.useState(false);
    const [smoothMove, setSmoothMove] = React.useState(false);
    const [edgeHintVisible, setEdgeHintVisible] = React.useState(false);
    const [localSelectedId, setLocalSelectedId] = React.useState(activeRegionId || null);
    const [hoveredId, setHoveredId] = React.useState(null);
    const [freeformText, setFreeformText] = React.useState('');
    const [worldBgFailed, setWorldBgFailed] = React.useState(false);
    const [chinaBgFailed, setChinaBgFailed] = React.useState(false);
    const [modeAnimKey, setModeAnimKey] = React.useState(0);
    const [layerMode, setLayerMode] = React.useState('terrain'); // 'terrain' | 'stability' | 'trade'

    zoomRef.current = zoom;
    panRef.current = pan;

    const effectiveSelectedId = activeRegionId !== null && activeRegionId !== undefined ? activeRegionId : localSelectedId;

    React.useEffect(() => {
      WMS_injectStylesOnce();
    }, []);

    React.useEffect(() => {
      setWorldBgFailed(false);
    }, [worldBackdropUrl]);

    React.useEffect(() => {
      setChinaBgFailed(false);
    }, [chinaBackdropUrl]);

    React.useEffect(() => {
      setModeAnimKey(k => k + 1);
      setSmoothMove(true);
      setZoom(1);
      setPan({ x: 0, y: 0 });
      setEdgeHintVisible(false);
      if (mode === 'china') {
        setLocalSelectedId(null);
      }
    }, [mode]);

    const computeBounds = z => {
      const rect = stageRef.current?.getBoundingClientRect?.();
      const w = rect?.width || 1280;
      const hPx = rect?.height || 720;
      const scaleExcess = Math.max(0, z - 1);
      // Allow subtle edge pan even at 1.0x so players feel the scroll breathe and can trigger the Kunyu hint.
      const slackX = z <= 1.02 ? 72 : 48;
      const slackY = z <= 1.02 ? 42 : 34;
      return {
        maxX: (w * scaleExcess) / 2 + slackX,
        maxY: (hPx * scaleExcess) / 2 + slackY,
      };
    };

    const flashEdgeHint = () => {
      if (mode !== 'china') return;
      setEdgeHintVisible(true);
      if (edgeTimerRef.current) clearTimeout(edgeTimerRef.current);
      edgeTimerRef.current = setTimeout(() => {
        setEdgeHintVisible(false);
      }, 2800);
    };

    React.useEffect(() => {
      return () => {
        if (edgeTimerRef.current) clearTimeout(edgeTimerRef.current);
      };
    }, []);

    const applyZoomAtPoint = (nextZoomRaw, clientX, clientY, smooth = false) => {
      const prevZoom = zoomRef.current;
      const nextZoom = WMS_clamp(Number(nextZoomRaw.toFixed(3)), WMS_MIN_ZOOM, WMS_MAX_ZOOM);
      const rect = stageRef.current?.getBoundingClientRect?.();
      const cx = rect ? rect.left + rect.width / 2 : 0;
      const cy = rect ? rect.top + rect.height / 2 : 0;
      const px = typeof clientX === 'number' ? clientX - cx : 0;
      const py = typeof clientY === 'number' ? clientY - cy : 0;
      const ratio = nextZoom / prevZoom;
      const rawPanX = px - (px - panRef.current.x) * ratio;
      const rawPanY = py - (py - panRef.current.y) * ratio;
      const bounds = computeBounds(nextZoom);
      const nextPan = {
        x: WMS_clamp(rawPanX, -bounds.maxX, bounds.maxX),
        y: WMS_clamp(rawPanY, -bounds.maxY, bounds.maxY),
      };
      zoomRef.current = nextZoom;
      panRef.current = nextPan;
      setSmoothMove(smooth);
      setZoom(nextZoom);
      setPan(nextPan);
    };

    // Native non-passive wheel listener so wheel zooming never scrolls parent containers.
    React.useEffect(() => {
      const el = stageRef.current;
      if (!el || typeof el.addEventListener !== 'function') return undefined;
      const onWheel = e => {
        if (e.target?.closest?.('[data-wms-no-drag="true"]')) return;
        e.preventDefault();
        const factor = e.deltaY < 0 ? 1.14 : 0.88;
        applyZoomAtPoint(zoomRef.current * factor, e.clientX, e.clientY, false);
      };
      el.addEventListener('wheel', onWheel, { passive: false });
      return () => el.removeEventListener('wheel', onWheel);
    }, []);

    const handlePointerDown = e => {
      if (e.button !== undefined && e.button !== 0) return;
      if (e.target?.closest?.('[data-wms-no-drag="true"]')) return;
      dragRef.current = {
        active: true,
        pointerId: e.pointerId ?? 1,
        startX: e.clientX ?? 0,
        startY: e.clientY ?? 0,
        originPanX: panRef.current.x,
        originPanY: panRef.current.y,
        movedDistance: 0,
      };
      setSmoothMove(false);
    };

    const handlePointerMove = e => {
      const d = dragRef.current;
      if (!d.active) return;
      const dx = (e.clientX ?? 0) - d.startX;
      const dy = (e.clientY ?? 0) - d.startY;
      const dist = Math.hypot(dx, dy);
      if (dist > d.movedDistance) {
        d.movedDistance = dist;
      }
      if (dist >= WMS_DRAG_THRESHOLD_PX && !isDragging) {
        setIsDragging(true);
      }
      const bounds = computeBounds(zoomRef.current);
      const rawX = d.originPanX + dx;
      const rawY = d.originPanY + dy;
      const clampedX = WMS_clamp(rawX, -bounds.maxX, bounds.maxX);
      const clampedY = WMS_clamp(rawY, -bounds.maxY, bounds.maxY);
      setPan({ x: clampedX, y: clampedY });

      if (
        mode === 'china' &&
        (Math.abs(rawX) > bounds.maxX * 0.78 || Math.abs(rawY) > bounds.maxY * 0.78)
      ) {
        flashEdgeHint();
      }
    };

    const finishDrag = () => {
      if (!dragRef.current.active) return;
      dragRef.current.active = false;
      dragRef.current.pointerId = null;
      setIsDragging(false);
    };

    const handleDoubleClick = e => {
      if (e.target?.closest?.('[data-wms-no-drag="true"]')) return;
      if (zoomRef.current > 1.18) {
        setSmoothMove(true);
        setZoom(1);
        setPan({ x: 0, y: 0 });
        playSfx?.('click');
      } else {
        applyZoomAtPoint(1.65, e.clientX, e.clientY, true);
        playSfx?.('scroll');
      }
    };

    const handleToggleMode = () => {
      const next = mode === 'world' ? 'china' : 'world';
      playSfx?.('scroll');
      if (typeof onModeChange === 'function') {
        onModeChange(next);
      }
    };

    const handleResetView = () => {
      playSfx?.('click');
      setSmoothMove(true);
      setZoom(1);
      setPan({ x: 0, y: 0 });
    };

    const handleSelectWorldNode = (node, e) => {
      e?.stopPropagation?.();
      if (dragRef.current.movedDistance >= WMS_DRAG_THRESHOLD_PX) return;
      playSfx?.('click');
      setLocalSelectedId(node.id);
      setFreeformText('');
      if (typeof onSelectRegion === 'function') {
        onSelectRegion(node.id, node);
      }
    };

    const handleStageBackgroundClick = e => {
      if (dragRef.current.movedDistance >= WMS_DRAG_THRESHOLD_PX) return;
      if (e.target === e.currentTarget || e.target?.dataset?.wmsCanvas === 'true') {
        if (mode === 'world' && effectiveSelectedId) {
          setLocalSelectedId(null);
          onSelectRegion?.(null, null);
        }
      }
    };

    const { nodes: rawWorldNodes, routes: worldRoutes } = WMS_normalizeRegionsAndRoutes(
      regions,
      routes,
      worldNodesState
    );
    // Project every diplomatic node strictly onto its exact Natural Earth [lon, lat] coastline coordinate!
    const worldProj = WMP_createProjection('world', WMS_VIEW_W, WMS_VIEW_H);
    const worldNodes = rawWorldNodes.map(n => {
      const [px, py] = WMP_projectNode(n.id, worldProj, (Number(n.mapX || 0) / WMS_VIEW_W) * 100, (Number(n.mapY || 0) / WMS_VIEW_H) * 100);
      return { ...n, mapX: px, mapY: py };
    });
    const nodeById = Object.fromEntries(worldNodes.map(n => [n.id, n]));
    const selectedRegion = mode === 'world' && effectiveSelectedId ? nodeById[effectiveSelectedId] || null : null;
    const focusNodeId = hoveredId || selectedRegion?.id || null;

    const resolvedWorldBg = WMS_resolveUrl(worldBackdropUrl, resolveAssetUrl);
    const resolvedChinaBg = WMS_resolveUrl(chinaBackdropUrl, resolveAssetUrl);

    const handleQuickMission = (region, missionKind) => {
      playSfx?.(missionKind === 'pressure' ? 'drum' : 'seal');
      if (typeof onWorldAction === 'function') {
        onWorldAction({
          regionId: region.id,
          regionName: region.name,
          missionKind,
          region,
        });
      } else if (typeof onDispatchFreeform === 'function') {
        onDispatchFreeform({
          kind: 'WORLD_REGION_ACTION',
          payload: { regionId: region.id, regionName: region.name, missionKind },
        });
      }
    };

    const handleSendFreeform = () => {
      if (!selectedRegion) return;
      const trimmed = freeformText.trim();
      if (!trimmed) return;
      playSfx?.('brush');
      const intent = {
        kind: 'WORLD_REGION_ACTION',
        payload: {
          regionId: selectedRegion.id,
          regionName: selectedRegion.name,
          prompt: trimmed,
        },
      };
      if (typeof onDispatchFreeform === 'function') {
        onDispatchFreeform(intent);
      } else if (typeof onWorldAction === 'function') {
        onWorldAction({
          regionId: selectedRegion.id,
          regionName: selectedRegion.name,
          missionKind: 'freeform',
          prompt: trimmed,
          region: selectedRegion,
        });
      }
      setFreeformText('');
    };

    const sealClassFor = node => {
      if (node.contactLevel === 'hostile') return 'wms-node-seal wms-seal-hostile';
      if (node.layer === 'china') {
        return 'wms-node-seal wms-seal-china' + (node.type === 'capital' ? ' wms-capital' : '');
      }
      if (node.contactLevel === 'unknown') return 'wms-node-seal wms-seal-unknown';
      if (node.type === 'tributary' || node.contactLevel === 'ally') return 'wms-node-seal wms-seal-jade';
      return 'wms-node-seal wms-seal-gold';
    };

    const showDenseLabels = zoom >= 1.25;

    const transformStyle = {
      transform: `translate3d(${pan.x.toFixed(1)}px, ${pan.y.toFixed(1)}px, 0) scale(${zoom})`,
    };

    return h(
      'div',
      {
        ref: stageRef,
        className: 'wms-root' + (isDragging ? ' wms-dragging' : ''),
        onPointerDown: handlePointerDown,
        onPointerMove: handlePointerMove,
        onPointerUp: finishDrag,
        onPointerCancel: finishDrag,
        onPointerLeave: finishDrag,
        onDoubleClick: handleDoubleClick,
        onClick: handleStageBackgroundClick,
        'data-wms-mode': mode,
      },
      // Pan/Zoom Inner Stage (moves artwork + seals/children smoothly; leaves fixed chrome unmoved)
      h(
        'div',
        { className: 'wms-viewport', 'data-wms-canvas': 'true' },
        h(
          'div',
          {
            key: `${mode}-${modeAnimKey}`,
            className:
              'wms-panzoom-layer wms-mode-ink-in' + (smoothMove ? ' wms-smooth' : ''),
            style: transformStyle,
            'data-wms-canvas': 'true',
          },
          mode === 'china'
            ? [
                h(WMS_ProceduralMapCanvas, { key: 'wms-china-proc', React, mode: 'china', zoom }),
                // Live interactive watercolor state overlay (`民情` / `海贸`) — powered by real engine data!
                layerMode !== 'terrain' && Array.isArray(chinaOverlayRegions) && chinaOverlayRegions.length > 0
                  ? h(
                      'svg',
                      {
                        key: 'wms-china-overlay',
                        className: 'wms-world-svg-layer',
                        viewBox: `0 0 ${WMS_VIEW_W} ${WMS_VIEW_H}`,
                        preserveAspectRatio: 'none',
                        'aria-hidden': 'true',
                      },
                      h(
                        'defs',
                        null,
                        h('radialGradient', { id: 'wms-wash-red' }, h('stop', { offset: '0%', stopColor: '#AC2A1E', stopOpacity: '0.42' }), h('stop', { offset: '55%', stopColor: '#AC2A1E', stopOpacity: '0.18' }), h('stop', { offset: '100%', stopColor: '#AC2A1E', stopOpacity: '0' })),
                        h('radialGradient', { id: 'wms-wash-amber' }, h('stop', { offset: '0%', stopColor: '#C4922E', stopOpacity: '0.38' }), h('stop', { offset: '55%', stopColor: '#C4922E', stopOpacity: '0.15' }), h('stop', { offset: '100%', stopColor: '#C4922E', stopOpacity: '0' })),
                        h('radialGradient', { id: 'wms-wash-jade' }, h('stop', { offset: '0%', stopColor: '#287662', stopOpacity: '0.36' }), h('stop', { offset: '55%', stopColor: '#287662', stopOpacity: '0.14' }), h('stop', { offset: '100%', stopColor: '#287662', stopOpacity: '0' })),
                        h('radialGradient', { id: 'wms-wash-gold' }, h('stop', { offset: '0%', stopColor: '#D4A43A', stopOpacity: '0.42' }), h('stop', { offset: '55%', stopColor: '#D4A43A', stopOpacity: '0.16' }), h('stop', { offset: '100%', stopColor: '#D4A43A', stopOpacity: '0' }))
                      ),
                      chinaOverlayRegions.map(reg => {
                        const cProj = WMP_createProjection('china', WMS_VIEW_W, WMS_VIEW_H);
                        const aliasMap = {
                          beizhili: 'beijing',
                          shaanxi_frontier: 'shaanxi',
                          gansu: 'gansu',
                          shanxi: 'shanxi',
                          shandong: 'shandong',
                          henan: 'henan',
                          nanzhili: 'nanjing',
                          zhejiang: 'jiangnan',
                          hugwang: 'hugwang',
                          jiangxi: 'jiangxi',
                          sichuan: 'sichuan',
                          fujian: 'yuegang',
                          guangdong: 'guangzhou',
                          yunnan_guizhou: 'yunnan',
                          liaodong: 'liaodong',
                          xuanda: 'xuanda',
                        };
                        const [cx, cy] = WMP_projectNode(aliasMap[reg.id] || reg.id, cProj, 60, 50);
                        if (!aliasMap[reg.id]) return null;
                        const labelOff = {
                          beizhili: [0, 26],
                          xuanda: [-26, -8],
                          liaodong: [0, 25],
                          shaanxi_frontier: [0, 25],
                          gansu: [0, 24],
                          nanzhili: [26, -12],
                          zhejiang: [24, 22],
                          hugwang: [-28, 2],
                          sichuan: [0, 24],
                          fujian: [0, 25],
                          guangdong: [0, 24],
                          yunnan_guizhou: [0, 24],
                        }[reg.id];
                        const showStabilityText = Boolean(labelOff);
                        if (layerMode === 'stability') {
                          const s = Number(reg.stabilityScore ?? 60);
                          const fill = s < 45 || reg.alertLevel === 'critical'
                            ? 'url(#wms-wash-red)'
                            : s < 65
                              ? 'url(#wms-wash-amber)'
                              : 'url(#wms-wash-jade)';
                          return h(
                            'g',
                            { key: reg.id },
                            h('circle', { cx, cy, r: showStabilityText ? 76 : 56, fill }),
                            showStabilityText
                              ? h(
                                  'text',
                                  {
                                    x: cx + labelOff[0],
                                    y: cy + labelOff[1],
                                    textAnchor: 'middle',
                                    fontSize: 10.2,
                                    fontWeight: 700,
                                    fill: s < 45 || reg.alertLevel === 'critical' ? '#8C1D14' : s < 65 ? '#7D5416' : '#1C5B4D',
                                    stroke: 'rgba(246,238,218,0.95)',
                                    strokeWidth: 3,
                                    paintOrder: 'stroke',
                                    fontFamily: '"Noto Serif SC", "Songti SC", serif',
                                  },
                                  `安靖 ${s}`
                                )
                              : null
                          );
                        }
                        if (layerMode === 'trade') {
                          const isPort = ['fujian', 'guangdong', 'zhejiang', 'nanzhili', 'beizhili', 'gansu'].includes(reg.id);
                          const portTags = { fujian: '月港银舶', guangdong: '岭南市舶', zhejiang: '湖丝青花', nanzhili: '漕赋总枢', beizhili: '朝贡中枢', gansu: '丝路玉关' };
                          return isPort
                            ? h(
                                'g',
                                { key: reg.id },
                                h('circle', { cx, cy, r: 72, fill: 'url(#wms-wash-gold)' }),
                                h(
                                  'text',
                                  {
                                    x: cx,
                                    y: cy + 26,
                                    textAnchor: 'middle',
                                    fontSize: 10.2,
                                    fontWeight: 700,
                                    fill: '#6E4612',
                                    stroke: 'rgba(246,238,218,0.94)',
                                    strokeWidth: 3,
                                    paintOrder: 'stroke',
                                    fontFamily: '"Noto Serif SC", "Songti SC", serif',
                                  },
                                  portTags[reg.id] || '通商港'
                                )
                              )
                            : null;
                        }
                        return null;
                      })
                    )
                  : null,
                h('div', { key: 'wms-china-mist', className: 'wms-ambient-mist', 'aria-hidden': 'true' }),
                children || null,
              ]
            : [
                h(WMS_ProceduralMapCanvas, { key: 'wms-world-proc', React, mode: 'world', zoom }),
                h('div', { key: 'wms-world-mist', className: 'wms-ambient-mist', 'aria-hidden': 'true' }),
                // SVG Animated Maritime / Silver / Silk Routes + Live Gliding Ships + Active Layer Overlays!
                h(
                  'svg',
                  {
                    key: 'wms-world-svg',
                    className: 'wms-world-svg-layer',
                    viewBox: `0 0 ${WMS_VIEW_W} ${WMS_VIEW_H}`,
                    preserveAspectRatio: 'none',
                    'aria-hidden': 'true',
                  },
                  h(
                    'defs',
                    null,
                    h('radialGradient', { id: 'wms-w-red' }, h('stop', { offset: '0%', stopColor: '#AC2A1E', stopOpacity: '0.40' }), h('stop', { offset: '55%', stopColor: '#AC2A1E', stopOpacity: '0.16' }), h('stop', { offset: '100%', stopColor: '#AC2A1E', stopOpacity: '0' })),
                    h('radialGradient', { id: 'wms-w-amber' }, h('stop', { offset: '0%', stopColor: '#C4922E', stopOpacity: '0.32' }), h('stop', { offset: '55%', stopColor: '#C4922E', stopOpacity: '0.12' }), h('stop', { offset: '100%', stopColor: '#C4922E', stopOpacity: '0' })),
                    h('radialGradient', { id: 'wms-w-jade' }, h('stop', { offset: '0%', stopColor: '#287662', stopOpacity: '0.36' }), h('stop', { offset: '55%', stopColor: '#287662', stopOpacity: '0.14' }), h('stop', { offset: '100%', stopColor: '#287662', stopOpacity: '0' })),
                    h('radialGradient', { id: 'wms-w-gold' }, h('stop', { offset: '0%', stopColor: '#D4A43A', stopOpacity: '0.42' }), h('stop', { offset: '55%', stopColor: '#D4A43A', stopOpacity: '0.15' }), h('stop', { offset: '100%', stopColor: '#D4A43A', stopOpacity: '0' }))
                  ),
                  // Dynamic watercolor feathered state/trade aura layer (`民情` / `海贸`)
                  layerMode !== 'terrain'
                    ? worldNodes.map(node => {
                        if (layerMode === 'stability') {
                          const att = Number(node.attitude ?? 0);
                          const fill = att < -10 || node.contactLevel === 'hostile'
                            ? 'url(#wms-w-red)'
                            : att >= 40
                              ? 'url(#wms-w-jade)'
                              : 'url(#wms-w-amber)';
                          return h('circle', { key: `st-${node.id}`, cx: node.mapX, cy: node.mapY, r: node.layer === 'china' ? 32 : 48, fill });
                        }
                        if (layerMode === 'trade') {
                          const pot = Number(node.tradeSilverPotential || 0);
                          const fill = node.tradeActive
                            ? 'url(#wms-w-gold)'
                            : pot >= 250000
                              ? 'url(#wms-w-amber)'
                              : 'url(#wms-w-jade)';
                          return h(
                            'g',
                            { key: `tr-${node.id}` },
                            h('circle', {
                              cx: node.mapX,
                              cy: node.mapY,
                              r: node.tradeActive ? 52 : 36,
                              fill,
                            }),
                            pot >= 280000 && node.layer === 'world' && (node.id !== 'england' || zoom >= 1.35)
                              ? (() => {
                                  const off = {
                                    malacca: [18, 16],
                                    java: [26, -4],
                                    luzon: [20, 14],
                                    japan: [20, 12],
                                    holland: [22, 13],
                                    england: [-22, 12],
                                    europe_west: [0, 20],
                                    mexico: [0, 19],
                                    americas: [0, 22],
                                  }[node.id] || [0, 18];
                                  const zs = Math.pow(Math.max(1, zoom), 0.72);
                                  return h(
                                    'text',
                                    {
                                      x: node.mapX + off[0] / zs,
                                      y: node.mapY + off[1] / zs,
                                      textAnchor: 'middle',
                                      fontSize: (9.2 / Math.pow(Math.max(1, zoom), 0.65)).toFixed(2),
                                      fontWeight: 700,
                                      fill: '#6E4612',
                                      stroke: 'rgba(246,238,218,0.95)',
                                      strokeWidth: (2.6 / Math.pow(Math.max(1, zoom), 0.65)).toFixed(2),
                                      paintOrder: 'stroke',
                                      fontFamily: '"Noto Serif SC", "Songti SC", serif',
                                    },
                                    `${Math.round(pot / 10000)}万`
                                  );
                                })()
                              : null
                          );
                        }
                        return null;
                      })
                    : null,
                  worldRoutes.map(route => {
                    const fromNode = nodeById[route.from];
                    const toNode = nodeById[route.to];
                    if (!fromNode || !toNode) return null;
                    const meta = WMS_ROUTE_META[route.kind] || WMS_ROUTE_META.sea;
                    const highlighted =
                      layerMode === 'trade' ||
                      (focusNodeId && (route.from === focusNodeId || route.to === focusNodeId));
                    const dimmed = focusNodeId && layerMode !== 'trade' && !highlighted;
                    const routeScale = Math.pow(Math.max(1, zoom), 0.72);
                    const dashNums = String(meta.dash || '6 4').split(/\s+/).map(v => (Number(v) / Math.pow(Math.max(1, zoom), 0.55)).toFixed(2)).join(' ');
                    const pathD = WMS_buildCurvePath(fromNode, toNode, route);
                    const isLivingShip = route.kind === 'silver' || (layerMode === 'trade' && route.kind === 'sea');
                    return h(
                      'g',
                      { key: route.id },
                      h('path', {
                        id: `wms-r-${route.id}`,
                        d: pathD,
                        className:
                          `wms-route-line wms-kind-${route.kind || 'sea'}` +
                          (highlighted ? ' wms-highlighted' : ''),
                        stroke: layerMode === 'trade' && route.kind === 'silver' ? '#C28A20' : meta.stroke,
                        strokeWidth: (highlighted ? 2.15 : route.kind === 'silver' ? 1.4 : 1.05) / routeScale,
                        strokeDasharray: dashNums,
                        opacity: highlighted ? 0.94 : dimmed ? 0.22 : route.kind === 'silver' ? 0.74 : 0.56,
                      }),
                      // Live gliding pure-SVG miniature Ming treasure junk / silver galleon facing along curve (`rotate="auto"`)!
                      isLivingShip
                        ? h(
                            'g',
                            { opacity: 0.94 },
                            h(
                              'g',
                              {
                                transform: `scale(${( (layerMode === 'trade' ? 1.15 : 0.88) / Math.pow(Math.max(1, zoom), 0.62) ).toFixed(3)})`,
                              },
                              // Hull + curved lateen sail
                              h('path', {
                                d: 'M -6 1 L 5 1 L 3 4 L -4 4 Z',
                                fill: route.kind === 'silver' ? '#6D4316' : '#2C4246',
                              }),
                              h('path', {
                                d: 'M -1 0.5 L -1 -7 Q 4.5 -3.5 2.5 0.5 Z',
                                fill: route.kind === 'silver' ? '#F6D984' : '#ECE3CD',
                                stroke: route.kind === 'silver' ? '#7E5118' : '#2C4E52',
                                strokeWidth: 0.6,
                              }),
                              h('path', {
                                d: 'M -2 -1 L -2 -5 Q -5.5 -2.5 -4 -1 Z',
                                fill: route.kind === 'silver' ? '#E2BC5E' : '#D5D8CE',
                              })
                            ),
                            h('animateMotion', {
                              dur: route.kind === 'silver' ? '14s' : '19s',
                              repeatCount: 'indefinite',
                              rotate: 'auto',
                              path: pathD,
                            })
                          )
                        : null
                    );
                  }),
                  // Subtle traveling ship dots for active expeditions (optional prop)
                  Array.isArray(expeditions)
                    ? expeditions.map(exp => {
                        const target = nodeById[exp.regionId];
                        if (!target) return null;
                        const origin = nodeById.yuegang || nodeById.beijing;
                        if (!origin) return null;
                        const mid = WMS_midPointOnQuad(origin, target, {});
                        return h(
                          'g',
                          { key: exp.id || exp.regionId, className: 'wms-expedition-dot' },
                          h('circle', { cx: mid.x, cy: mid.y, r: 6.5, fill: 'rgba(198, 152, 54, 0.35)' }),
                          h('circle', { cx: mid.x, cy: mid.y, r: 3.2, fill: '#9E221B', stroke: '#F8E7BF', strokeWidth: 1 })
                        );
                      })
                    : null
                ),
                // 20 Interactive Ancient Seal Nodes
                h(
                  'div',
                  { key: 'wms-world-pins', className: 'wms-world-pins-layer' },
                  worldNodes
                    .filter(node => {
                      if (zoom >= 1.9 || node.layer !== 'china') return true;
                      if (node.id === effectiveSelectedId || node.id === hoveredId) return true;
                      return ['beijing', 'yuegang'].includes(node.id);
                    })
                    .map(node => {
                    const dir = WMS_LABEL_DIRECTIONS[node.id] || 's';
                    const isActive = selectedRegion?.id === node.id;
                    const quietLabel = !showDenseLabels && !WMS_ALWAYS_VISIBLE_LABELS.has(node.id) && !isActive && hoveredId !== node.id;
                    const invScale = 1 / Math.max(1, zoom);
                    return h(
                      'button',
                      {
                        key: node.id,
                        type: 'button',
                        className: 'wms-node-btn' + (isActive ? ' wms-active' : ''),
                        style: {
                          left: `${(Number(node.mapX || 0) / WMS_VIEW_W) * 100}%`,
                          top: `${(Number(node.mapY || 0) / WMS_VIEW_H) * 100}%`,
                          transform: `translate(-50%, -50%) scale(${invScale.toFixed(3)})`,
                        },
                        'aria-label': `${node.name}（${node.polity || ''}）`,
                        title: `${node.name} · ${node.polity || ''} · 态度 ${node.attitude}`,
                        onMouseEnter: () => setHoveredId(node.id),
                        onMouseLeave: () => setHoveredId(prev => (prev === node.id ? null : prev)),
                        onClick: e => handleSelectWorldNode(node, e),
                      },
                      h(
                        'span',
                        { className: sealClassFor(node) },
                        node.sealText || node.shortTitle,
                        node.tradeActive && node.layer === 'world'
                          ? h('span', { className: 'wms-node-trade-dot', 'aria-hidden': 'true' })
                          : null
                      ),
                      h(
                        'span',
                        {
                          className: `wms-node-label wms-dir-${dir}` + (quietLabel ? ' wms-quiet' : ''),
                        },
                        node.shortTitle || node.name
                      )
                    );
                  })
                ),
              ]
        )
      ),

      // Fixed Corner Control: Jade Mode Toggle (`九州山河 ⇄ 坤舆四海`) + Compass Scale Toolbar
      h(
        'div',
        { className: 'wms-controls-bar', 'data-wms-no-drag': 'true' },
        h(
          'button',
          {
            type: 'button',
            className: 'wms-jade-switch' + (mode === 'world' ? ' wms-is-world' : ''),
            title: mode === 'world' ? '收卷返阅大明九州山河舆图' : '展阅利玛窦《坤舆万国全图》全球水墨天下',
            onClick: handleToggleMode,
          },
          h('span', { 'aria-hidden': 'true' }, mode === 'world' ? '◈' : '◇'),
          h('span', null, mode === 'world' ? '坤舆四海 ⇄ 九州山河' : '九州山河 ⇄ 坤舆四海')
        ),
        h(
          'div',
          { className: 'wms-compass-ctrl', role: 'group', 'aria-label': '舆图比例尺罗盘' },
          h(
            'button',
            {
              type: 'button',
              className: 'wms-compass-btn',
              title: '放大舆图',
              onClick: () => {
                playSfx?.('click');
                applyZoomAtPoint(zoomRef.current * 1.2, undefined, undefined, true);
              },
            },
            '＋'
          ),
          h('span', { className: 'wms-zoom-readout', 'aria-label': '当前缩放比例' }, `${zoom.toFixed(1)}×`),
          h(
            'button',
            {
              type: 'button',
              className: 'wms-compass-btn',
              title: '缩小舆图',
              onClick: () => {
                playSfx?.('click');
                applyZoomAtPoint(zoomRef.current / 1.2, undefined, undefined, true);
              },
            },
            '－'
          ),
          h(
            'button',
            {
              type: 'button',
              className: 'wms-compass-btn wms-reset',
              title: '双击或点击复原视界',
              onClick: handleResetView,
            },
            '复原'
          )
        ),
        // Live pure-code cartographic overlay pills (`山水 / 民情 / 海贸`)
        h(
          'div',
          { className: 'wms-layer-pills', role: 'group', 'aria-label': '舆图图层切换' },
          WMS_LAYER_MODES.map(lm =>
            h(
              'button',
              {
                key: lm.id,
                type: 'button',
                className: 'wms-layer-pill' + (layerMode === lm.id ? ' active' : ''),
                title: lm.title,
                onClick: () => {
                  playSfx?.('click');
                  setLayerMode(lm.id);
                },
              },
              lm.label
            )
          )
        )
      ),

      // Contextual Live Layer Legend (`山水` route keys / `民情` stability / `海贸` silver ports)
      mode === 'world' || layerMode !== 'terrain'
        ? h(
            'div',
            { className: 'wms-route-legend', 'data-wms-no-drag': 'true', 'aria-hidden': 'true' },
            layerMode === 'stability'
              ? [
                  h('span', { key: 'st-j', className: 'wms-legend-item', style: { color: '#215C4D' } }, h('span', { className: 'wms-legend-swatch' }), '安靖翠色'),
                  h('span', { key: 'st-a', className: 'wms-legend-item', style: { color: '#9D7120' } }, h('span', { className: 'wms-legend-swatch' }), '动荡琥珀'),
                  h('span', { key: 'st-r', className: 'wms-legend-item', style: { color: '#9A261D' } }, h('span', { className: 'wms-legend-swatch' }), '危急朱砂'),
                ]
              : layerMode === 'trade'
                ? [
                    h('span', { key: 'tr-g', className: 'wms-legend-item', style: { color: '#A5751C' } }, h('span', { className: 'wms-legend-swatch' }), '白银通商港（标潜银）'),
                    h('span', { key: 'tr-j', className: 'wms-legend-item', style: { color: '#235969' } }, h('span', { className: 'wms-legend-swatch' }), '郑和航路 · 帆影'),
                    h('span', { key: 'tr-s', className: 'wms-legend-item', style: { color: '#7D4427' } }, h('span', { className: 'wms-legend-swatch' }), '丝路贡道'),
                  ]
                : [
                    h('span', { key: 'r-sea', className: 'wms-legend-item', style: { color: '#235969' } }, h('span', { className: 'wms-legend-swatch' }), '郑和航线'),
                    h('span', { key: 'r-sil', className: 'wms-legend-item', style: { color: '#B07D20' } }, h('span', { className: 'wms-legend-swatch' }), '大帆船银路'),
                    h('span', { key: 'r-lnd', className: 'wms-legend-item', style: { color: '#7D4427' } }, h('span', { className: 'wms-legend-swatch' }), '陆上丝路'),
                  ]
          )
        : null,

      // Soft edge-drag hint in China Mode
      mode === 'china'
        ? h(
            'div',
            {
              className: 'wms-edge-hint' + (edgeHintVisible ? ' wms-visible' : ''),
              'aria-live': 'polite',
            },
            '轻拨或点玉印展阅坤舆万国'
          )
        : null,

      // Featherweight Xuan-Paper Kunyu Diplomatic Letter-Slip (`坤舆国书签`)
      selectedRegion
        ? h(
            'aside',
            {
              className: 'wms-region-slip',
              'data-wms-no-drag': 'true',
              'aria-label': `${selectedRegion.name}坤舆国书签`,
            },
            h(
              'div',
              { className: 'wms-slip-head' },
              h(
                'div',
                null,
                h('h3', { className: 'wms-slip-title' }, selectedRegion.name),
                h(
                  'div',
                  { className: 'wms-slip-polity' },
                  h(
                    'span',
                    {
                      className: `wms-slip-badge wms-badge-${(WMS_CONTACT_LABELS[selectedRegion.contactLevel] || WMS_CONTACT_LABELS.heard).tone}`,
                    },
                    (WMS_CONTACT_LABELS[selectedRegion.contactLevel] || WMS_CONTACT_LABELS.heard).label
                  ),
                  selectedRegion.polity || ''
                )
              ),
              h(
                'button',
                {
                  type: 'button',
                  className: 'wms-slip-close',
                  title: '收起国书签',
                  onClick: () => {
                    setLocalSelectedId(null);
                    onSelectRegion?.(null, null);
                  },
                },
                '×'
              )
            ),
            selectedRegion.poeticNote ? h('div', { className: 'wms-slip-poem' }, selectedRegion.poeticNote) : null,
            h(
              'div',
              { className: 'wms-att-bar-wrap' },
              h(
                'div',
                { className: 'wms-att-label-row' },
                h('span', null, `邦交态度 · ${WMS_attitudeLabel(selectedRegion.attitude)}`),
                h('strong', null, `${selectedRegion.attitude >= 0 ? '+' : ''}${selectedRegion.attitude}`)
              ),
              h(
                'div',
                { className: 'wms-att-track' },
                h('div', {
                  className: 'wms-att-fill',
                  style: {
                    width: `${WMS_clamp((selectedRegion.attitude + 100) / 2, 0, 100)}%`,
                    background:
                      selectedRegion.attitude >= 30
                        ? 'linear-gradient(90deg, #35675F, #5D9C8F)'
                        : selectedRegion.attitude <= -20
                          ? 'linear-gradient(90deg, #7E1B14, #C43A2E)'
                          : 'linear-gradient(90deg, #9B742E, #D8AE56)',
                  },
                })
              )
            ),
            h(
              'div',
              { className: 'wms-meta-grid' },
              h('div', null, `贸易潜银：${WMS_formatSilverWan(selectedRegion.tradeSilverPotential)}`),
              h('div', null, `单程航程：${selectedRegion.distanceMonths || 1} 月`),
              h('div', { style: { gridColumn: '1 / -1' } }, `风物特产：${selectedRegion.specialty || '奇珍异货'}`),
              selectedRegion.tradeActive
                ? h('div', { style: { gridColumn: '1 / -1', color: '#245850', fontWeight: 700 } }, '◈ 市舶航路已开通')
                : null
            ),
            selectedRegion.lastActionSummary
              ? h('div', { className: 'wms-last-summary' }, `近讯：${selectedRegion.lastActionSummary}`)
              : null,
            h(
              'div',
              { className: 'wms-action-grid' },
              WMS_MISSION_ACTIONS.map(act =>
                h(
                  'button',
                  {
                    key: act.id,
                    type: 'button',
                    className: `wms-action-btn wms-tone-${act.tone}`,
                    onClick: () => handleQuickMission(selectedRegion, act.id),
                  },
                  act.label
                )
              )
            ),
            h(
              'div',
              { className: 'wms-freeform-box' },
              h('div', { className: 'wms-freeform-title' }, '✨ 御笔远交 · 自由国书'),
              h('textarea', {
                className: 'wms-freeform-input',
                value: freeformText,
                maxLength: 220,
                placeholder: `致${selectedRegion.polity || selectedRegion.name}国书：如允准互市、求购西洋火器、或遣使册封…`,
                onChange: e => setFreeformText(e.target.value),
              }),
              h(
                'button',
                {
                  type: 'button',
                  className: 'wms-freeform-send',
                  disabled: !freeformText.trim(),
                  onClick: handleSendFreeform,
                },
                '用宝发书'
              )
            )
          )
        : null
    );
  };
}
