// Southern Vancouver Island, Jordan River to Victoria and up the Malahat to Duncan. The roads and shores were
// traced by eye from OpenStreetMap (© OpenStreetMap contributors). Numbers are map pixels (about 22 m each);
// at() turns them into game ground. North is up, as on the map.
export const K = .8;
export const at = ([x, y]) => ({ x: (x - 1350) * K, z: (y + 280) * K });
export const BOUND = { x0: -1350, x1: 1180, z0: -1200, z1: 920 };

// a, b: the junctions each road joins (used by the patrol cars)
export const ROADS = [
  // Highway 14, the west coast road: Port Renfrew side, Jordan River, Shirley, Otter Point
  { a: 'west', b: 'fork', pts: [[10, 330], [40, 395], [60, 400], [110, 418], [135, 415], [140, 385], [170, 395], [200, 420], [230, 445], [270, 470], [310, 485], [330, 500], [350, 535], [380, 548], [420, 545], [460, 540], [480, 555], [520, 550], [560, 560], [600, 575], [645, 580], [665, 575], [670, 540], [700, 545], [725, 560], [735, 590], [740, 615], [760, 625], [790, 635], [810, 650], [840, 665], [870, 690], [890, 720], [910, 745], [930, 738]] },
  { a: 'fork', b: 'otterw', pts: [[930, 738], [950, 735], [990, 715]] },
  // Sooke Road round the basin to Langford
  { a: 'sooke', b: 'langford', pts: [[1201, 648], [1266, 625], [1306, 597], [1341, 590], [1376, 580], [1416, 560], [1446, 550], [1471, 560], [1481, 585], [1506, 590], [1536, 560], [1566, 545], [1601, 535], [1621, 555], [1646, 560], [1666, 540], [1706, 520], [1711, 480], [1716, 430], [1746, 400], [1786, 390], [1846, 370], [1906, 360], [1945, 330], [1955, 290], [1930, 250]] },
  // Highway 1 into town, and the old way round through Colwood
  { a: 'langford', b: 'tillicum', pts: [[1930, 250], [1940, 252], [1990, 232], [2050, 192], [2080, 202], [2140, 204], [2200, 195], [2265, 197], [2320, 222]] },
  { a: 'tillicum', b: 'victoria', pts: [[2320, 222], [2380, 227], [2415, 242], [2435, 287], [2450, 347], [2450, 380]] },
  { a: 'langford', b: 'victoria', pts: [[1930, 250], [1990, 330], [2070, 315], [2130, 285], [2200, 285], [2270, 290], [2340, 300], [2390, 340], [2450, 380]] },
  // the Malahat: Goldstream, the summit, Mill Bay, Duncan
  { a: 'langford', b: 'duncan', pts: [[1930, 250], [1895, 240], [1850, 215], [1822, 170], [1818, 135], [1810, 40], [1805, -60], [1799, -161], [1765, -211], [1749, -261], [1759, -291], [1809, -327], [1865, -341], [1903, -381], [1893, -451], [1859, -561], [1845, -621], [1825, -691], [1789, -781], [1769, -871], [1709, -971], [1629, -1061], [1559, -1151], [1449, -1241], [1389, -1341], [1315, -1380], [1309, -1440]] },
  // Highway 18, out west from Duncan to Lake Cowichan
  { a: 'duncan', b: 'cowichan', pts: [[1309, -1440], [1285, -1485], [1210, -1500], [1100, -1490], [980, -1525], [860, -1548], [750, -1600], [620, -1622], [500, -1600], [380, -1628], [260, -1660], [150, -1676]] },
  // the old logging roads: up from Sooke to Boneyard Main, and on up beside the Sooke River
  { a: 'sooke', b: 'mill', gravel: 1, pts: [[1201, 648], [1180, 610], [1140, 575], [1115, 530], [1123, 498]] },
  { a: 'mill', b: 'boneyard', gravel: 1, pts: [[1123, 498], [1158, 507], [1168, 485], [1170, 440], [1171, 397], [1176, 360]] },
  { a: 'boneyard', b: 'river', gravel: 1, pts: [[1176, 360], [1181, 337], [1182, 300], [1182, 262], [1180, 230], [1178, 202], [1195, 175], [1215, 147], [1238, 125], [1259, 100]] },
  { a: 'mill', b: 'fork', gravel: 1, pts: [[1123, 498], [1060, 520], [1010, 570], [955, 620], [965, 680], [930, 738]] },
  // Whiffin Spit Road, down to the gravel spit at the harbour mouth
  // Tillicum Road, down to the Art Farm by the Gorge
  { a: 'tillicum', b: 'artfarm', quiet: 1, pts: [[2320, 222], [2332, 240], [2338, 262]] },
  { a: 'sooke', b: 'spit', gravel: 1, pts: [[1201, 648], [1192, 672], [1187, 700], [1190, 722], [1200, 737], [1226, 748], [1256, 759]] },
  { a: 'otterw', b: 'ottere', pts: [[990, 715], [1030, 705], [1060, 678]] },
  { a: 'ottere', b: 'sooke', pts: [[1060, 678], [1100, 670], [1140, 672], [1180, 665], [1201, 648]] },
  // Otter Point Road loops up off the highway; Kemp Lake Road leaves it at the top
  { a: 'otterw', b: 'kemp', pts: [[990, 715], [995, 692], [1018, 668]] },
  { a: 'kemp', b: 'ottere', pts: [[1018, 668], [1042, 662], [1060, 678]] },
  { a: 'kemp', b: 'lake', quiet: 1, pts: [[1018, 668], [1008, 650], [990, 640], [968, 645]] },
];

export const SEA = [
  // Cowichan Lake, running west from the town
  // its east end wraps behind Jeff's, so the whole back of the property is lake front
  [[88, -1668], [102, -1690], [119, -1708], [137, -1724], [163, -1738], [205, -1750], [190, -1772], [60, -1776], [-60, -1765], [-200, -1730], [-330, -1690], [-320, -1645], [-200, -1655], [-80, -1640], [30, -1640], [70, -1650]],
  // the Strait of Juan de Fuca, round East Sooke, Metchosin, Colwood and Victoria
  [[-300, 300], [0, 385], [60, 422], [130, 432], [200, 448], [290, 492], [345, 548], [400, 567], [480, 572], [540, 642], [580, 665], [640, 648], [740, 638], [800, 668], [860, 705], [900, 762], [960, 755], [1020, 728], [1060, 700], [1140, 695], [1180, 690], [1183, 728], [1196, 748], [1262, 772], [1298, 768], [1304, 792], [1276, 830], [1366, 890], [1546, 905], [1700, 900], [1850, 830], [1896, 780], [1976, 700], [2046, 620], [2040, 547], [2030, 487], [2110, 407], [2160, 340], [2172, 323], [2230, 323], [2250, 330], [2330, 350], [2385, 400], [2390, 447], [2450, 487], [2550, 497], [2630, 470], [2660, 547], [2700, 447], [2800, 297], [2750, 197], [2700, 60], [2900, 60], [2900, 1300], [-300, 1300]],
  // Sooke harbour and basin
  [[1206, 706], [1230, 668], [1285, 640], [1345, 620], [1420, 612], [1470, 605], [1545, 615], [1575, 655], [1520, 700], [1420, 705], [1340, 672], [1300, 700], [1298, 769], [1268, 769], [1264, 748], [1206, 728]],
  // Saanich Inlet, under the Malahat
  [[1520, -1330], [1629, -1311], [1749, -1191], [1829, -1051], [1880, -911], [1900, -791], [1915, -671], [1949, -551], [1975, -431], [1965, -311], [1945, -230], [2040, -260], [2089, -391], [2109, -511], [2069, -671], [2089, -811], [2029, -951], [2100, -1100], [2500, -1150], [2500, -1600], [1520, -1600]],
];

// where you pull up for each place; lab is where its name sits on the big map
export const PLACES = {
  jordan: { name: 'Jordan River', p: [135, 415], col: '#2ac8d8', lab: [0, 34] },
  boneyard: { name: 'The Boneyard', p: [1176, 360], col: '#ff8a2a', lab: [0, -24] },
  castle: { name: 'The Castle', p: [1416, 560], col: '#c8c2b4', lab: [42, 30] },
  village: { name: 'Village Pizza', p: [1201, 648], col: '#4aa86a', lab: [-6, 40] },
  banners: { name: "Banner's Auto", p: [1306, 597], col: '#4a7ad0', lab: [-10, -24] },
  whiffin: { name: 'Whiffin Spit', p: [1256, 759], col: '#e0c080', lab: [36, 30] },
  timmys: { name: "Timmy's", p: [1254, 630], col: '#c8202a', lab: [-4, -22] },
  home: { name: 'Home Base', p: [1004, 648], col: '#ff5aa0', lab: [-58, -10] },
  casino: { name: 'The Casino', p: [2070, 315], col: '#e8b820', lab: [0, -24] },
  nanna: { name: "Nanna's Condo", p: [2200, 285], col: '#c090e0', lab: [8, -24] },
  buffys: { name: "Buffy's", p: [1100, 670], col: '#e05a48', lab: [-54, 4] },
  megamart: { name: 'Mega Mart', p: [1940, 252], col: '#3a8ad8', lab: [30, -24] },
  barn: { name: 'Builder Barn', p: [1990, 330], col: '#e08a20', lab: [6, 32] },
  victoria: { name: 'Victoria', p: [2450, 380], col: '#4ac0a0', lab: [0, 34] },
  artfarm: { name: "Stef's Art Farm", p: [2338, 262], col: '#e0302a', lab: [-20, 30] },
  malahat: { name: 'Malahat Summit', p: [1865, -341], col: '#d8a81c', lab: [-110, 0] },
  millbay: { name: 'Mill Bay', p: [1789, -781], col: '#b06ad0', lab: [-78, 0] },
  cowichan: { name: "The Villa, Cowichan Lake", p: [150, -1676], col: '#8ac040', lab: [40, 34] },
  duncan: { name: 'Duncan', p: [1309, -1440], col: '#d86a8a', lab: [-60, 0] },
};
