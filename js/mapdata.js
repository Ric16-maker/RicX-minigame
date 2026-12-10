(function () {
  'use strict';

  const { WORLD, U } = window.Metro;
  const W = WORLD.width;
  const H = WORLD.height;

  const DISTRICT_COLORS = [
    '#C08A5A', '#C9A66B', '#9FB6B4', '#A7B79A', '#8FA9A2', '#B59B6D',
    '#C9A0A0', '#8FAF7E', '#7F9FD0', '#9AB8C4', '#C7A6A0', '#A9B3BB'
  ];

  function point(x, y) {
    return { x, y };
  }

  // 世界坐标合理范围：过滤投影异常、NaN、null 与 [0,0] 脏点。
  const COORD_MIN_X = -200;
  const COORD_MAX_X = W + 200;
  const COORD_MIN_Y = -200;
  const COORD_MAX_Y = H + 200;

  function isFiniteWorldPoint(x, y) {
    return Number.isFinite(x) && Number.isFinite(y)
      && x >= COORD_MIN_X && x <= COORD_MAX_X
      && y >= COORD_MIN_Y && y <= COORD_MAX_Y;
  }

  function normalizePoints(points) {
    const out = [];
    if (!Array.isArray(points)) {
      return out;
    }
    for (const item of points) {
      if (Array.isArray(item) && item.length >= 2) {
        const x = Number(item[0]);
        const y = Number(item[1]);
        if (isFiniteWorldPoint(x, y)) {
          out.push({ x, y });
        }
      } else if (item && isFiniteWorldPoint(Number(item.x), Number(item.y))) {
        out.push({ x: Number(item.x), y: Number(item.y) });
      }
    }
    return out;
  }

  // ---------- 青湾旧蓝本（保留旧存档与旧地图） ----------

  function cubicPoint(p0, c1, c2, p1, t) {
    const inv = 1 - t;
    const a = inv * inv * inv;
    const b = 3 * inv * inv * t;
    const c = 3 * inv * t * t;
    const d = t * t * t;
    return {
      x: p0.x * a + c1.x * b + c2.x * c + p1.x * d,
      y: p0.y * a + c1.y * b + c2.y * c + p1.y * d
    };
  }

  function sampleCubic(p0, c1, c2, p1, steps, out) {
    for (let index = out.length === 0 ? 0 : 1; index <= steps; index += 1) {
      out.push(cubicPoint(p0, c1, c2, p1, index / steps));
    }
  }

  function wave(base, along, phase, amp) {
    return base
      + Math.sin(along / 260 + phase) * amp
      + Math.sin(along / 97 + phase * 1.7) * amp * 0.32;
  }

  function verticalRoad(base, phase, amp, from, to, step) {
    const points = [];
    for (let y = from; y <= to; y += step) {
      points.push({ x: wave(base, y, phase, amp), y });
    }
    points.push({ x: wave(base, to, phase, amp), y: to });
    return points;
  }

  function horizontalRoad(base, phase, amp, from, to, step) {
    const points = [];
    for (let x = from; x <= to; x += step) {
      points.push({ x, y: wave(base, x, phase, amp) });
    }
    points.push({ x: to, y: wave(base, to, phase, amp) });
    return points;
  }

  function buildQingwan() {
    const districts = (window.Metro.DISTRICTS || []).map((district) => ({
      id: district.id,
      name: district.name,
      short: district.short,
      en: district.en,
      category: district.category,
      attraction: district.attraction,
      x: district.x,
      y: district.y,
      r: district.r,
      base: district.base,
      growth: district.growth,
      color: district.color
    }));

    const riverPoints = [];
    sampleCubic({ x: 2240, y: -150 }, { x: 2050, y: 380 }, { x: 2260, y: 760 }, { x: 2120, y: 1100 }, 30, riverPoints);
    sampleCubic({ x: 2120, y: 1100 }, { x: 1960, y: 1370 }, { x: 1765, y: 1675 }, { x: 1680, y: 2020 }, 28, riverPoints);
    sampleCubic({ x: 1680, y: 2020 }, { x: 1600, y: 2190 }, { x: 1480, y: 2340 }, { x: 1420, y: 2540 }, 14, riverPoints);

    const arterialX = [170, 550, 920, 1380, 1800, 2260, 2720, 3160, 3480];
    const arterialY = [150, 440, 780, 1100, 1380, 1670, 1960, 2220];
    const secondaryX = [340, 710, 1130, 1540, 1990, 2440, 2900, 3310];
    const secondaryY = [290, 620, 950, 1240, 1510, 1820, 2080, 2330];
    const arterialXNames = ['西苑路', '学府路', '青年路', '和平路', '中央大道', '东港路', '科技大道', '空港大道', '东海路'];
    const arterialYNames = ['北环路', '人民大道', '中山路', '建设路', '解放路', '滨江路', '南岸大道', '南山路'];
    const secondaryXNames = ['花园路', '文华路', '体育路', '博雅路', '滨河东路', '东湖路', '创新路', '物流园路'];
    const secondaryYNames = ['站前路', '育才路', '钟楼街', '南岸横街', '江畔路', '奥体路', '南湖路', '生态路'];
    const arterialXBridges = [null, null, null, null, '中央大桥', '东港大桥', null, null, null];
    const arterialYBridges = ['北环大桥', '青湾大桥', '中山桥', '建设桥', '南岸大桥', '滨江大桥', '南山大桥', '南湖桥'];
    const localXNames = ['桂花街', '梧桐路', '榆林巷', '海棠街', '枫林路', '竹影巷', '银杏路', '石桥街', '荷香巷', '柳岸路', '松柏街', '玉兰巷', '云杉路', '清河街', '槐荫巷', '荷塘路', '青石街', '白杨路', '杏花巷', '望江街', '茶亭路', '春晓巷', '月牙街', '梅园路', '兰亭巷', '菊香街', '桃李路', '紫藤巷', '碧波街', '金沙路', '翠竹巷', '南塘街', '北苑路', '东篱巷', '西桥街', '白鹭路', '芦花巷', '稻香街', '麦浪路', '渔火巷'];
    const localYNames = ['荷风街', '柳荫路', '松涛巷', '玉泉街', '云锦路', '清溪街', '槐序巷', '荷月路', '青苔街', '白露巷', '杏坛路', '望舒街', '茶烟巷', '春熙路', '月华街', '梅影巷', '兰汀路', '菊潭街', '桃蹊巷', '紫薇街', '碧梧路', '金桂巷', '翠微街', '南薰路'];

    const roads = [];
    arterialX.forEach((x, index) => {
      roads.push({
        name: arterialXNames[index],
        cls: 'arterial',
        axis: 'x',
        bridge: true,
        bridgeName: arterialXBridges[index],
        points: verticalRoad(x, index * 1.31 + 0.4, 11, -50, H + 50, 150)
      });
    });
    arterialY.forEach((y, index) => {
      roads.push({
        name: arterialYNames[index],
        cls: 'arterial',
        axis: 'y',
        bridge: true,
        bridgeName: arterialYBridges[index],
        points: horizontalRoad(y, index * 1.77 + 1.2, 10, -50, W + 50, 150)
      });
    });
    secondaryX.forEach((x, index) => {
      roads.push({
        name: secondaryXNames[index],
        cls: 'secondary',
        axis: 'x',
        points: verticalRoad(x, index * 0.93 + 2.1, 7, -30, H + 30, 130)
      });
    });
    secondaryY.forEach((y, index) => {
      roads.push({
        name: secondaryYNames[index],
        cls: 'secondary',
        axis: 'y',
        points: horizontalRoad(y, index * 1.19 + 0.8, 7, -30, W + 30, 130)
      });
    });

    const nearAny = (value, list, gap) => list.some((item) => Math.abs(item - value) < gap);
    let localXName = 0;
    for (let x = 72; x <= W - 60; x += 64) {
      if (nearAny(x, arterialX, 34) || nearAny(x, secondaryX, 28)) {
        continue;
      }
      roads.push({
        name: localXName < localXNames.length ? localXNames[localXName++] : '',
        cls: 'local',
        axis: 'x',
        points: verticalRoad(x, x * 0.013, 3.2, -20, H + 20, 120)
      });
    }
    let localYName = 0;
    for (let y = 54; y <= H - 40; y += 60) {
      if (nearAny(y, arterialY, 32) || nearAny(y, secondaryY, 26)) {
        continue;
      }
      roads.push({
        name: localYName < localYNames.length ? localYNames[localYName++] : '',
        cls: 'local',
        axis: 'y',
        points: horizontalRoad(y, y * 0.011 + 1.1, 3, -20, W + 20, 120)
      });
    }

    roads.push(
      { name: '老城斜街', cls: 'secondary', axis: 'd', points: [point(760, 420), point(1090, 720), point(1380, 990), point(1660, 1240)] },
      { name: '南岸斜街', cls: 'secondary', axis: 'd', points: [point(700, 1230), point(1000, 1430), point(1280, 1620), point(1580, 1820)] },
      { name: '机场快速路', cls: 'arterial', axis: 'd', points: [point(2750, 180), point(2930, 420), point(3170, 700), point(3400, 980)] },
      { name: '南山快速路', cls: 'arterial', axis: 'd', points: [point(620, 2280), point(950, 2110), point(1280, 1980), point(1600, 1890)] },
      { name: '奥体大道', cls: 'secondary', axis: 'd', points: [point(2480, 2260), point(2720, 2090), point(2990, 1990), point(3340, 1960)] }
    );

    const landmarks = (window.Metro.DISTRICTS || []).map((district) => ({
      id: district.id,
      name: district.name,
      en: district.en,
      x: district.x,
      y: district.y,
      align: district.x > W * 0.5 ? 'right' : 'left'
    }));
    landmarks.push(
      { id: 'clock', name: '钟楼', en: 'CLOCK TOWER', x: 1830, y: 1020, category: '城市地标', attraction: '老城观光与拍照打卡，节假日街角人流明显' },
      { id: 'riverside', name: '滨江创意园', en: 'RIVERSIDE YARDS', x: 2250, y: 1380, category: '文创园区', attraction: '创意办公与夜间休闲混合，傍晚客流回升' },
      { id: 'bayheart', name: '湾心公园', en: 'BAY HEART PARK', x: 1580, y: 1310, category: '城市公园', attraction: '日常休闲与周末散步客流，午后较活跃' },
      { id: 'northbank', name: '北岸公园', en: 'NORTH BANK PARK', x: 740, y: 550, category: '城市公园', attraction: '滨水慢行与家庭露营，天气晴好时客流增加' },
      { id: 'southmarsh', name: '南港湿地', en: 'SOUTH MARSH', x: 2760, y: 1620, category: '生态湿地', attraction: '观鸟与生态研学为主，节假日客流波动明显' }
    );

    return {
      schema: 'qingwan-map/v1',
      id: 'qingwan',
      name: '青湾市',
      en: 'QINGWAN',
      source: 'builtin',
      note: '旧版青湾蓝本，保留用于旧存档。',
      districts,
      landmarks,
      roads,
      water: {
        rivers: [{
          name: '青湾河',
          width: 88,
          clear: 56,
          points: riverPoints,
          label: { x: 1910, y: 1430, angle: 1.24 }
        }],
        canals: [{
          width: 22,
          points: [point(2260, 870), point(2640, 900), point(2920, 800), point(3230, 690), point(3630, 730)]
        }],
        lakes: [],
        sea: null
      },
      parks: [
        { x: 0.02, y: 0.08, w: 0.07, h: 0.06 }, { x: 0.2, y: 0.11, w: 0.08, h: 0.06 },
        { x: 0.05, y: 0.34, w: 0.08, h: 0.07 }, { x: 0.17, y: 0.74, w: 0.1, h: 0.09 },
        { x: 0.37, y: 0.6, w: 0.07, h: 0.06 }, { x: 0.42, y: 0.055, w: 0.08, h: 0.05 },
        { x: 0.55, y: 0.82, w: 0.08, h: 0.07 }, { x: 0.7, y: 0.07, w: 0.1, h: 0.07 },
        { x: 0.76, y: 0.5, w: 0.08, h: 0.06 }, { x: 0.83, y: 0.36, w: 0.08, h: 0.06 },
        { x: 0.84, y: 0.77, w: 0.1, h: 0.08 }, { x: 0.3, y: 0.45, w: 0.05, h: 0.05 },
        { x: 0.46, y: 0.32, w: 0.05, h: 0.04 }, { x: 0.62, y: 0.6, w: 0.06, h: 0.05 },
        { x: 0.25, y: 0.55, w: 0.05, h: 0.04 }, { x: 0.33, y: 0.87, w: 0.08, h: 0.06 },
        { x: 0.68, y: 0.29, w: 0.05, h: 0.04 }, { x: 0.9, y: 0.16, w: 0.06, h: 0.05 },
        { x: 0.6, y: 0.12, w: 0.05, h: 0.04 }, { x: 0.1, y: 0.57, w: 0.05, h: 0.04 }
      ],
      waterLabels: [{ x: 1910, y: 1430, angle: 1.24, text: '青 湾 河' }],
      localStyle: { waveX: 3.2, waveY: 3 }
    };
  }

  // ---------- 东莞蓝本 ----------

  const DONGGUAN_DISTRICTS = [
    ['guancheng', '莞城', '莞城', 'GUANCHENG', '商业就业', '老城商业与行政中心，工作日通勤与午间出行密集', 1310, 690, 280, 180000, 20, '#C08A5A'],
    ['dongcheng', '东城', '东城', 'DONGCHENG', '商业就业', '写字楼与商圈集中，早高峰到达、晚间返程明显', 1480, 650, 330, 320000, 34, '#C9A66B'],
    ['nancheng', '南城', '南城', 'NANCHENG', '商务新区', 'CBD 与总部办公集聚，商务出行比例高', 1260, 790, 350, 300000, 38, '#9FB6B4'],
    ['wanjiang', '万江', '万江', 'WANJIANG', '居住区', '成熟居住社区，跨江向心通勤突出', 1160, 629, 300, 180000, 18, '#A7B79A'],
    ['shijie', '石碣', '石碣', 'SHIJIE', '科技产业', '电子制造岗位密集，早晚班通勤潮汐明显', 1528, 341, 260, 120000, 12, '#A9B3BB'],
    ['gaobu', '高埗', '高埗', 'GAOBU', '居住区', '滨江居住与轻工业混合，平峰客流平稳', 1216, 550, 250, 80000, 8, '#B59B6D'],
    ['zhongtang', '中堂', '中堂', 'ZHONGTANG', '居住区', '水乡居住片区，向莞城通勤需求稳定', 962, 434, 270, 70000, 7, '#8FA9A2'],
    ['machong', '麻涌', '麻涌', 'MACHONG', '生态郊野', '华阳湖休闲与科教客流，周末弹性较大', 638, 645, 260, 60000, 8, '#89A58F'],
    ['wangniudun', '望牛墩', '望牛墩', 'WANGNIUDUN', '居住区', '低密度居住与农业片区，出行以生活客流为主', 839, 725, 220, 45000, 5, '#C9B07E'],
    ['daojiao', '道滘', '道滘', 'DAOJIAO', '居住区', '水乡居住与食品产业，早晚跨镇通勤明显', 989, 833, 260, 70000, 8, '#A7B79A'],
    ['hongmei', '洪梅', '洪梅', 'HONGMEI', '居住区', '小规模水乡社区，生活出行占比高', 716, 826, 220, 40000, 5, '#B5A48C'],
    ['shatian', '沙田', '沙田', 'SHATIAN', '临港产业', '港口物流岗位通勤，全天客流较均衡', 672, 1297, 280, 65000, 9, '#9FB6B4'],
    ['houjie', '厚街', '厚街', 'HOUJIE', '商业会展', '会展与家具产业带来商务、观展双重客流', 957, 1091, 330, 220000, 24, '#C9A0A0'],
    ['humen', '虎门', '虎门', 'HUMEN', '交通枢纽', '高铁、服装商贸与历史文旅叠加，客流全天活跃', 919, 1613, 360, 300000, 28, '#C9A66B'],
    ['changan', '长安', '长安', 'CHANGAN', '科技产业', '电子制造通勤规模大，早晚高峰方向性强', 1409, 1609, 350, 280000, 30, '#9AB8C4'],
    ['dalingshan', '大岭山', '大岭山', 'DALINGSHAN', '生态郊野', '森林公园与家具产业混合，周末郊游客流增加', 1371, 1123, 300, 120000, 12, '#8FAF7E'],
    ['liaobu', '寮步', '寮步', 'LIAOBU', '居住区', '汽车产业与居住新区，跨镇通勤需求上升', 1764, 776, 300, 160000, 18, '#B59B6D'],
    ['songshan', '松山湖', '松山湖', 'SONGSHAN LAKE', '科技产业', '高新企业与科研机构集中，通勤与商务并重', 1800, 930, 320, 200000, 26, '#7F9FD0'],
    ['dalang', '大朗', '大朗', 'DALANG', '新兴居住', '毛织产业与新建社区，早高峰向园区通勤', 1990, 1001, 290, 140000, 16, '#C7A6A0'],
    ['huangjiang', '黄江', '黄江', 'HUANGJIANG', '居住区', '莞深交界居住区，跨市通勤比例较高', 2196, 1229, 260, 110000, 12, '#A7B79A'],
    ['zhangmutou', '樟木头', '樟木头', 'ZHANGMUTOU', '文旅休闲', '观音山旅游与居住混合，节假日客流放大', 2477, 1066, 270, 90000, 9, '#89A58F'],
    ['changping', '常平', '常平', 'CHANGPING', '交通枢纽', '铁路枢纽与商贸重镇，换乘与到达客流突出', 2308, 766, 320, 180000, 20, '#C9B07E'],
    ['qiaotou', '桥头', '桥头', 'QIAOTOU', '文旅休闲', '莲湖与生态乡村旅游，周末亲子客流集中', 2404, 228, 240, 60000, 6, '#8FAF7E'],
    ['qishi', '企石', '企石', 'QISHI', '生态郊野', '东江沿岸生态与产业混合，客流强度较低', 2354, 362, 230, 55000, 6, '#A9B3BB'],
    ['shipai', '石排', '石排', 'SHIPAI', '新兴居住', '红石山与新建居住区，向心通勤逐步增长', 2050, 358, 250, 65000, 7, '#C9A66B'],
    ['chashan', '茶山', '茶山', 'CHASHAN', '文旅休闲', '南社古村与茶山公仔文化，休闲客流明显', 1739, 441, 270, 90000, 10, '#B5A48C'],
    ['hengli', '横沥', '横沥', 'HENGLI', '科技产业', '模具产业岗位密集，早晚班车流稳定', 2142, 601, 260, 80000, 9, '#9FB6B4'],
    ['dongkeng', '东坑', '东坑', 'DONGKENG', '居住区', '电子产业与居住社区，生活通勤为主', 1980, 706, 250, 75000, 8, '#C7A6A0'],
    ['shilong', '石龙', '石龙', 'SHILONG', '交通枢纽', '东莞站与老城商贸，铁路到达客流稳定', 1717, 274, 260, 90000, 10, '#C9A66B'],
    ['tangxia', '塘厦', '塘厦', 'TANGXIA', '科技产业', '莞深产业转移承接区，跨市通勤显著', 2560, 1394, 330, 170000, 20, '#7F9FD0'],
    ['qingxi', '清溪', '清溪', 'QINGXI', '生态郊野', '银瓶山生态与电子产业，周末郊游与通勤并存', 2799, 1279, 280, 100000, 12, '#89A58F'],
    ['fenggang', '凤岗', '凤岗', 'FENGGANG', '科技产业', '临深片区，跨市通勤与产业岗位双高', 2686, 1675, 300, 120000, 15, '#C9A0A0']
  ].map((row, index) => ({
    id: row[0],
    name: row[1],
    short: row[2],
    en: row[3],
    category: row[4],
    attraction: row[5],
    x: row[6],
    y: row[7],
    r: row[8],
    base: row[9],
    growth: row[10],
    color: row[11] || DISTRICT_COLORS[index % DISTRICT_COLORS.length]
  }));

  // 路网采用显式坐标：高快速走廊沿地理骨架铺设，不向任一镇中心强制汇聚。
  function way(name, cls, coords, options) {
    const config = options || {};
    return {
      name,
      cls,
      points: coords,
      bridge: config.bridge === true,
      bridgeName: config.bridgeName
    };
  }

  const DONGGUAN_ROADS = [
    // ---- 市域高快速走廊 ----
    way('广深高速', 'arterial', [
      [560, 610], [680, 700], [780, 800], [850, 900], [930, 1000],
      [1020, 1090], [1080, 1160], [1100, 1250], [1010, 1400], [900, 1500],
      [896, 1582], [980, 1600], [1120, 1600], [1280, 1600], [1409, 1609]
    ], { bridge: true, bridgeName: '广深高速跨江桥' }),
    way('莞深高速', 'arterial', [
      [1300, 720], [1390, 790], [1500, 900], [1660, 1030], [1800, 1100],
      [1960, 1150], [2120, 1200], [2250, 1250], [2380, 1340], [2480, 1440],
      [2540, 1530], [2620, 1640], [2686, 1675]
    ]),
    way('从莞深高速', 'arterial', [
      [2350, 250], [2380, 380], [2350, 520], [2320, 660], [2300, 800],
      [2260, 950], [2280, 1100], [2360, 1220], [2440, 1360], [2520, 1500],
      [2600, 1620], [2686, 1675]
    ]),
    way('虎岗高速', 'arterial', [
      [896, 1582], [1060, 1580], [1220, 1540], [1360, 1480], [1480, 1380],
      [1590, 1270], [1700, 1190], [1840, 1150], [2000, 1180], [2130, 1210],
      [2196, 1229]
    ]),
    way('潮莞高速', 'arterial', [
      [640, 630], [760, 700], [900, 790], [1060, 880], [1210, 930],
      [1360, 1010], [1510, 1080], [1660, 1110], [1820, 1130], [1980, 1160],
      [2130, 1200], [2260, 1130], [2360, 1020], [2420, 900]
    ], { bridge: true, bridgeName: '潮莞高速跨江桥' }),
    way('龙林高速', 'arterial', [
      [1600, 430], [1740, 470], [1880, 540], [2020, 610], [2160, 680],
      [2280, 760], [2400, 860], [2470, 980], [2440, 1060]
    ]),
    way('滨海大道', 'arterial', [
      [672, 1297], [790, 1400], [850, 1460], [960, 1530], [1090, 1580],
      [1230, 1610], [1409, 1609], [1600, 1620], [1800, 1610], [2020, 1580],
      [2240, 1540], [2420, 1500], [2540, 1560], [2610, 1630], [2686, 1675]
    ], { bridge: true, bridgeName: '滨海大道跨江桥' }),

    // ---- 环城骨架（分段环线，不封闭成圈） ----
    way('环城北路', 'arterial', [
      [1020, 610], [1150, 590], [1300, 600], [1430, 620], [1540, 660],
      [1660, 720], [1760, 800]
    ]),
    way('环城东路', 'arterial', [
      [1760, 800], [1840, 900], [1880, 1010], [1870, 1130], [1820, 1240],
      [1740, 1330], [1640, 1390]
    ]),
    way('环城南路', 'arterial', [
      [1640, 1390], [1520, 1440], [1380, 1470], [1230, 1450], [1110, 1400],
      [1030, 1330]
    ]),
    way('环城西路', 'arterial', [
      [1030, 1330], [960, 1220], [930, 1100], [950, 980], [990, 860],
      [1020, 740], [1020, 610]
    ], { bridge: true, bridgeName: '环城西路跨江桥' }),

    // ---- 城市主干与组团联系 ----
    way('东莞大道', 'arterial', [
      [1310, 690], [1270, 780], [1210, 880], [1140, 980], [1080, 1080],
      [1060, 1160], [1000, 1280], [940, 1420], [896, 1582]
    ], { bridge: true, bridgeName: '东莞大道跨江桥' }),
    way('东城中路', 'arterial', [
      [1725, 392], [1715, 500], [1700, 620], [1670, 740], [1620, 860],
      [1580, 980], [1540, 1100], [1500, 1220]
    ], { bridge: true, bridgeName: '东莞站跨江桥' }),
    way('松山湖大道', 'arterial', [
      [1480, 650], [1560, 720], [1640, 790], [1720, 860], [1810, 930],
      [1930, 990], [2050, 1030], [2140, 1110], [2196, 1229]
    ]),
    way('莞樟路', 'arterial', [
      [1310, 690], [1480, 700], [1640, 740], [1800, 790], [1950, 850],
      [2100, 930], [2250, 1010], [2400, 1050], [2477, 1066]
    ]),
    way('常平大道', 'arterial', [
      [2404, 228], [2380, 360], [2360, 500], [2330, 640], [2290, 720],
      [2246, 760], [2200, 880], [2160, 1010]
    ]),
    way('塘厦大道', 'arterial', [
      [2477, 1066], [2450, 1170], [2434, 1293], [2450, 1380], [2520, 1460],
      [2580, 1550], [2640, 1630], [2686, 1675]
    ]),
    way('长安大道', 'arterial', [
      [896, 1582], [1000, 1590], [1120, 1595], [1250, 1600], [1409, 1609]
    ]),
    way('清凤路', 'arterial', [
      [2799, 1279], [2730, 1330], [2660, 1420], [2630, 1520], [2650, 1610],
      [2686, 1675]
    ]),
    way('虎门大道', 'arterial', [
      [896, 1582], [920, 1480], [940, 1380], [955, 1280], [957, 1091]
    ], { bridge: true, bridgeName: '虎门大道跨江桥' }),
    way('厚街大道', 'arterial', [
      [957, 1091], [1060, 1080], [1170, 1100], [1270, 1140], [1360, 1190]
    ], { bridge: true, bridgeName: '厚街跨江桥' }),
    way('万道路', 'arterial', [
      [1030, 610], [960, 680], [900, 760], [870, 860], [840, 960]
    ]),
    way('石碣大道', 'arterial', [
      [1528, 341], [1490, 410], [1450, 480], [1430, 560]
    ], { bridge: true, bridgeName: '石碣大桥' }),
    way('茶兴路', 'arterial', [
      [1528, 341], [1600, 360], [1680, 380], [1725, 392]
    ]),
    way('环莞快速', 'arterial', [
      [1180, 1000], [1320, 1070], [1470, 1130], [1620, 1180], [1780, 1220],
      [1940, 1240], [2080, 1230], [2196, 1229]
    ]),

    // ---- 组团次干路 ----
    way('西平路', 'secondary', [
      [1260, 790], [1320, 860], [1360, 940], [1380, 1030], [1360, 1120]
    ]),
    way('宏图路', 'secondary', [
      [1310, 690], [1260, 740], [1210, 790], [1180, 850]
    ]),
    way('东城路', 'secondary', [
      [1528, 341], [1540, 430], [1530, 520], [1500, 600], [1480, 650]
    ]),
    way('鸿福路', 'secondary', [
      [1160, 629], [1240, 660], [1310, 690], [1400, 700], [1480, 650]
    ], { bridge: true, bridgeName: '鸿福路桥' }),
    way('银丰路', 'secondary', [
      [1160, 629], [1200, 680], [1240, 730], [1260, 790]
    ]),
    way('中央环路', 'secondary', [
      [1310, 690], [1350, 740], [1380, 800], [1400, 860], [1410, 930]
    ]),
    way('香市路', 'secondary', [
      [1764, 776], [1820, 800], [1880, 830], [1950, 860], [1990, 1001]
    ]),
    way('大岭山大道', 'secondary', [
      [1371, 1123], [1460, 1090], [1540, 1060], [1620, 1040], [1670, 1030]
    ]),
    way('水濂山路', 'secondary', [
      [1260, 790], [1270, 880], [1280, 960], [1290, 1020]
    ]),
    way('常马路', 'secondary', [
      [2308, 766], [2370, 850], [2410, 930], [2440, 1010], [2477, 1066]
    ]),
    way('黄江大道', 'secondary', [
      [2196, 1229], [2140, 1180], [2070, 1140], [1990, 1130]
    ]),
    way('凤深大道', 'secondary', [
      [2686, 1675], [2600, 1600], [2520, 1530], [2460, 1450], [2430, 1370]
    ]),
    way('樟木头大道', 'secondary', [
      [2477, 1066], [2540, 1120], [2620, 1180], [2700, 1240], [2799, 1279]
    ]),
    way('桥头大道', 'secondary', [
      [2404, 228], [2480, 270], [2540, 330], [2580, 420]
    ]),
    way('麻涌大道', 'secondary', [
      [638, 645], [720, 700], [800, 740], [900, 760]
    ]),
    way('中堂大道', 'secondary', [
      [962, 434], [900, 500], [840, 560], [760, 600], [690, 580]
    ]),
    way('高埗大道', 'secondary', [
      [1216, 550], [1240, 620], [1260, 690], [1280, 760]
    ]),
    way('石龙大道', 'secondary', [
      [1717, 274], [1660, 330], [1600, 360], [1528, 341]
    ]),
    way('沙田大道', 'secondary', [
      [672, 1297], [760, 1240], [850, 1200], [920, 1180], [960, 1180]
    ]),
    way('道滘大道', 'secondary', [
      [989, 833], [900, 850], [820, 880], [740, 930], [672, 1000]
    ]),
    way('厚街环湖路', 'secondary', [
      [957, 1091], [1030, 1150], [1080, 1220], [1050, 1280]
    ])
  ].filter(Boolean).map((road) => ({
    ...road,
    axis: Math.abs(road.points[road.points.length - 1][1] - road.points[0][1])
      > Math.abs(road.points[road.points.length - 1][0] - road.points[0][0])
      ? 'x'
      : 'y',
    points: normalizePoints(road.points)
  }));

  const DONGGUAN_LOCAL_X = [
    '花园街', '步步高路', '金牛路', '簪花路', '彩虹路', '阳光路', '翠竹路', '运河路',
    '向阳路', '育兴路', '同沙路', '石井路', '主山路', '温南路', '塘兴路', '环湖路',
    '沁园路', '工业路', '科技路', '康乐路', '振华路', '中兴路', '新兴路', '沿河东路',
    '沿河西路', '河畔路', '禾塘路', '金鳌路', '港口大道', '站前路', '泰和路', '黄河路',
    '连升路', '莲峰路', '长青路', '德政路', '中元街', '振兴路', '沿河路', '樟罗路',
    '石新路', '荔香路', '银瓶路', '清厦路', '香芒路', '凤园路', '龙平路', '观澜路',
    '新城路', '宏图路', '西平路', '银丰路', '石竹路', '大塘头路', '温塘路', '水濂山路'
  ];
  const DONGGUAN_LOCAL_Y = [
    '东骏路', '怡丰路', '会展北路', '会展南路', '胜和路', '元美路', '三元路', '宏远路',
    '金丰路', '众利路', '泰新路', '周溪横街', '西平横街', '水濂横路', '绿色路', '植物园路',
    '同沙南路', '光明路', '莞长路', '八一路', '松山湖一路', '松山湖二路', '大学路', '新竹路',
    '红棉路', '玉兰路', '桃园路', '荔园路', '福地路', '宝地路', '康华路', '兴华路',
    '富民路', '民安路', '民乐路', '新民路', '体育横路', '旗峰一路', '旗峰二路', '黄旗山路',
    '翠峰路', '横岭路', '石鼓路', '青竹路', '龙眼路', '禾仓路', '锦厦路', '乌沙路'
  ];

  const DONGGUAN_LANDMARKS = [
    ['dg-station', '东莞站', 'DONGGUAN STATION', 1725, 392, '交通枢纽', '广深铁路普速枢纽，石龙—茶山方向的铁路到达与换乘客流稳定'],
    ['dg-east', '东莞东站', 'DONGGUAN EAST', 2353, 783, '交通枢纽', '京九铁路客运站，常平片区节假日前后的到达客流集中'],
    ['changping-station', '常平站', 'CHANGPING STATION', 2246, 733, '交通枢纽', '广深铁路与莞惠城际换乘节点，通勤与跨市客流叠加'],
    ['zhangmutou-station', '樟木头站', 'ZHANGMUTOU STATION', 2466, 1079, '交通枢纽', '广深铁路东部客运站，串联樟木头、清溪与塘厦客流'],
    ['dg-south', '东莞南站', 'DONGGUAN SOUTH', 2434, 1293, '交通枢纽', '赣深高铁南部门户，承接塘厦、凤岗与深圳方向的商务通勤'],
    ['humen-rail', '虎门高铁站', 'HUMEN HSR', 896, 1582, '交通枢纽', '广深港高铁换乘节点，商务与跨市客流突出'],
    ['keyuan', '可园', 'KEYUAN GARDEN', 1230, 700, '文旅休闲', '岭南园林与博物馆，周末文化休闲客流明显'],
    ['huangqi', '黄旗山城市公园', 'HUANGQI PARK', 1560, 800, '城市公园', '登山与城市休闲，清晨和傍晚客流活跃'],
    ['tongsha', '同沙生态公园', 'TONGSHA PARK', 1600, 855, '生态湿地', '环湖骑行与亲子露营，周末客流弹性大'],
    ['songhu', '松湖烟雨', 'SONGHU RAIN', 1740, 1015, '城市公园', '松山湖滨水景观，周末休闲与摄影客流集中'],
    ['guanyin', '观音山森林公园', 'GUANYIN MOUNTAIN', 2500, 1115, '生态郊野', '登山祈福与森林旅游，节假日客流显著放大'],
    ['yinping', '银瓶山森林公园', 'YINPING MOUNTAIN', 2810, 1205, '生态郊野', '东莞最高峰生态旅游，自驾与团队客为主'],
    ['dalingshan-park', '大岭山森林公园', 'DALINGSHAN PARK', 1280, 1115, '生态郊野', '森林徒步与郊野休闲，平峰出行比例较高'],
    ['huayang', '华阳湖湿地', 'HUAYANG LAKE', 670, 655, '生态湿地', '湿地公园与科教活动，周末亲子客流集中'],
    ['opium', '鸦片战争博物馆', 'OPIUM WAR MUSEUM', 935, 1625, '历史人文', '历史研学与旅游团队，节假日客流集中'],
    ['humen-fort', '虎门炮台', 'HUMEN FORTS', 820, 1720, '历史人文', '海防遗址与滨海观光，团体游客比例高'],
    ['changan-park', '长安公园', 'CHANGAN PARK', 1380, 1640, '城市公园', '日常健身与家庭休闲，傍晚客流回升'],
    ['basketball', '东莞篮球中心', 'BASKETBALL CENTRE', 1690, 820, '文体赛事', 'CBA 赛事与演出形成短时潮汐客流'],
    ['convention', '广东现代国际展览中心', 'EXPO CENTRE', 1000, 1130, '商业会展', '大型展会期间瞬时到达客流明显'],
    ['civic', '市民广场', 'CIVIC PLAZA', 1320, 830, '城市地标', '行政文化与城市活动，工作日午间与周末活跃'],
    ['huananmall', '华南 MALL', 'HUANAN MALL', 1100, 680, '商业就业', '大型商业综合体，晚间与周末休闲客流突出']
  ].map((row) => ({
    id: row[0],
    name: row[1],
    en: row[2],
    x: row[3],
    y: row[4],
    category: row[5],
    attraction: row[6]
  }));

  const DONGGUAN_WATER = {
    rivers: [
      {
        name: '东江',
        width: 94,
        clear: 62,
        points: normalizePoints([
          [2560, 110], [2300, 180], [2060, 250], [1840, 320], [1640, 370],
          [1440, 420], [1240, 460], [1040, 490], [860, 530], [690, 580],
          [560, 640], [470, 720]
        ]),
        label: { x: 1640, y: 385, angle: -0.12 }
      },
      {
        name: '东江南支流',
        width: 58,
        clear: 46,
        points: normalizePoints([
          [1450, 435], [1410, 560], [1360, 700], [1300, 840], [1200, 990],
          [1080, 1140], [960, 1280], [850, 1430], [760, 1580], [700, 1720]
        ]),
        label: { x: 1140, y: 1040, angle: 1.42 }
      }
    ],
    canals: [
      {
        width: 17,
        points: normalizePoints([[1440, 445], [1430, 560], [1445, 680], [1460, 780]])
      },
      {
        width: 20,
        points: normalizePoints([[1600, 420], [1750, 430], [1900, 450], [2040, 470]])
      }
    ],
    lakes: [
      { name: '松山湖', x: 1770, y: 985, rx: 150, ry: 90, angle: -0.3 },
      { name: '同沙水库', x: 1555, y: 850, rx: 100, ry: 64, angle: 0.18 },
      { name: '水濂山水库', x: 1300, y: 1045, rx: 58, ry: 40, angle: -0.32 },
      { name: '华阳湖', x: 640, y: 630, rx: 70, ry: 44, angle: 0.2 },
      { name: '雁田水库', x: 2735, y: 1575, rx: 64, ry: 72, angle: 0.34 }
    ],
    sea: {
      points: normalizePoints([
        [0, 0], [380, 0], [400, 300], [410, 600], [450, 850], [500, 1080],
        [560, 1300], [650, 1520], [800, 1760], [980, 2000], [1220, 2200],
        [1500, 2350], [1800, 2400], [0, 2400]
      ]),
      coast: normalizePoints([
        [380, 0], [400, 300], [410, 600], [450, 850], [500, 1080],
        [560, 1300], [650, 1520], [800, 1760], [980, 2000], [1220, 2200],
        [1500, 2350]
      ])
    }
  };

  const DONGGUAN_PARKS = [
    { name: '黄旗山城市公园', x: 1560, y: 795, rx: 120, ry: 82, angle: -0.2, seed: 11 },
    { name: '同沙生态公园', x: 1600, y: 862, rx: 112, ry: 72, angle: 0.16, seed: 12 },
    { name: '大岭山森林公园', x: 1280, y: 1120, rx: 190, ry: 145, angle: 0.1, seed: 13 },
    { name: '松山湖湿地公园', x: 1770, y: 1060, rx: 205, ry: 108, angle: -0.28, seed: 14 },
    { name: '观音山森林公园', x: 2500, y: 1120, rx: 122, ry: 96, angle: 0.22, seed: 15 },
    { name: '银瓶山森林公园', x: 2800, y: 1210, rx: 145, ry: 115, angle: -0.18, seed: 16 },
    { name: '华阳湖湿地公园', x: 645, y: 632, rx: 102, ry: 72, angle: 0.2, seed: 17 },
    { name: '虎门公园', x: 910, y: 1645, rx: 62, ry: 46, angle: 0.12, seed: 18 },
    { name: '长安公园', x: 1382, y: 1635, rx: 70, ry: 50, angle: -0.14, seed: 19 },
    { name: '大屏障森林公园', x: 2510, y: 1415, rx: 135, ry: 104, angle: 0.24, seed: 20 },
    { name: '清溪森林公园', x: 2810, y: 1295, rx: 118, ry: 94, angle: -0.2, seed: 21 },
    { name: '南门山森林公园', x: 2680, y: 1610, rx: 95, ry: 74, angle: 0.16, seed: 22 },
    { name: '水濂山森林公园', x: 1300, y: 1042, rx: 86, ry: 64, angle: -0.3, seed: 23 },
    { name: '榴花公园', x: 1540, y: 605, rx: 70, ry: 48, angle: 0.08, seed: 24 },
    { name: '人民公园', x: 1300, y: 700, rx: 52, ry: 38, angle: -0.12, seed: 25 },
    { name: '虎英公园', x: 1570, y: 720, rx: 75, ry: 52, angle: 0.18, seed: 26 },
    { name: '荔香湿地公园', x: 1990, y: 1030, rx: 78, ry: 56, angle: -0.16, seed: 27 },
    { name: '常平铁路公园', x: 2320, y: 800, rx: 66, ry: 46, angle: 0.1, seed: 28 }
  ];

  const DONGGUAN_TERRAIN = [
    { name: '大岭山', x: 1280, y: 1120, rx: 238, ry: 176, angle: 0.1 },
    { name: '银瓶山', x: 2800, y: 1210, rx: 218, ry: 176, angle: -0.18 },
    { name: '黄旗山', x: 1560, y: 795, rx: 158, ry: 110, angle: -0.2 },
    { name: '观音山', x: 2500, y: 1120, rx: 156, ry: 124, angle: 0.22 },
    { name: '大屏障', x: 2510, y: 1415, rx: 176, ry: 136, angle: 0.24 },
    { name: '清溪山', x: 2810, y: 1295, rx: 156, ry: 124, angle: -0.2 }
  ];

  const OSM_ROAD_CLASS = {
    motorway: { cls: 'arterial', rank: 0 },
    trunk: { cls: 'arterial', rank: 0 },
    primary: { cls: 'arterial', rank: 1 },
    secondary: { cls: 'secondary', rank: 2 },
    motorway_link: { cls: 'local', rank: 3 },
    trunk_link: { cls: 'local', rank: 3 },
    primary_link: { cls: 'local', rank: 4 },
    secondary_link: { cls: 'local', rank: 4 },
    tertiary: { cls: 'secondary', rank: 2 },
    tertiary_link: { cls: 'local', rank: 4 },
    residential: { cls: 'local', rank: 5 },
    service: { cls: 'local', rank: 5 },
    living_street: { cls: 'local', rank: 5 },
    unclassified: { cls: 'local', rank: 5 }
  };

  function osmFlatPoints(flat) {
    const points = [];
    if (!Array.isArray(flat)) {
      return points;
    }
    for (let index = 0; index < flat.length - 1; index += 2) {
      const x = Number(flat[index]);
      const y = Number(flat[index + 1]);
      if (isFiniteWorldPoint(x, y)) {
        points.push({ x, y });
      }
    }
    return points;
  }

  // 每个 Polygon 部件独立成环：外环 + 内环（孔洞）绝不与其它多边形拼接。
  function decodeRings(value) {
    if (!Array.isArray(value) || value.length === 0) {
      return [];
    }
    const rings = [];
    if (Array.isArray(value[0])) {
      for (const rawRing of value) {
        const ring = osmFlatPoints(rawRing);
        if (ring.length >= 3) {
          rings.push(ring);
        }
      }
    } else {
      const ring = osmFlatPoints(value);
      if (ring.length >= 3) {
        rings.push(ring);
      }
    }
    return rings;
  }

  function decodeDongguanOsm(osm) {
    if (!osm || !Array.isArray(osm.roads) || osm.roads.length === 0) {
      return null;
    }
    if (osm.schema === 'qingwan-osm/v2' && Array.isArray(osm.cls)) {
      const classNames = osm.cls;
      const names = Array.isArray(osm.names) ? osm.names : [];
      const roads = [];
      for (const row of osm.roads) {
        if (!Array.isArray(row) || row.length < 4) {
          continue;
        }
        const roadClass = classNames[row[0]] || 'secondary';
        const config = OSM_ROAD_CLASS[roadClass] || OSM_ROAD_CLASS.secondary;
        const points = osmFlatPoints(row[3]);
        if (points.length < 2) {
          continue;
        }
        roads.push({
          name: names[row[2]] || '',
          cls: config.cls,
          roadClass,
          rank: config.rank,
          bridge: Boolean(row[1]),
          axis: '',
          points,
          continuous: true,
          osm: true
        });
      }
      const rivers = [];
      const canals = [];
      for (const row of osm.rivers || []) {
        if (!Array.isArray(row) || row.length < 3) {
          continue;
        }
        const kind = Number(row[0]) || 1;
        const points = osmFlatPoints(row[2]);
        if (points.length < 2) {
          continue;
        }
        const item = {
          name: names[row[1]] || '',
          kind,
          points,
          width: kind === 2 ? 54 : kind === 1 ? 20 : 10,
          clear: kind === 2 ? 44 : kind === 1 ? 14 : 7,
          osm: true
        };
        (kind === 0 ? canals : rivers).push(item);
      }
      const lakes = [];
      for (const row of osm.lakes || []) {
        if (!Array.isArray(row) || row.length < 3) {
          continue;
        }
        const rings = decodeRings(row[2]);
        if (rings.length === 0) {
          continue;
        }
        lakes.push({
          name: names[row[0]] || '',
          area: Number(row[1]) || 0,
          points: rings[0],
          rings,
          osm: true
        });
      }
      const parks = [];
      for (const row of osm.parks || []) {
        if (!Array.isArray(row) || row.length < 3) {
          continue;
        }
        const rings = decodeRings(row[2]);
        if (rings.length === 0) {
          continue;
        }
        parks.push({
          name: names[row[0]] || '',
          area: Number(row[1]) || 0,
          points: rings[0],
          rings,
          osm: true
        });
      }
      return {
        roads,
        water: { rivers, canals, lakes, sea: null },
        parks,
        pois: Array.isArray(osm.pois)
          ? osm.pois.filter((poi) => poi && isFiniteWorldPoint(Number(poi.x), Number(poi.y)))
          : [],
        waterLabels: Array.isArray(osm.waterLabels)
          ? osm.waterLabels.filter((label) => label && isFiniteWorldPoint(Number(label.x), Number(label.y)))
          : []
      };
    }

    const roads = osm.roads.map((road) => {
      const roadClass = road.roadClass || road.cls || 'secondary';
      const config = OSM_ROAD_CLASS[roadClass] || OSM_ROAD_CLASS[
        road.cls === 'arterial' ? 'primary' : 'secondary'
      ] || OSM_ROAD_CLASS.secondary;
      return {
        ...road,
        roadClass,
        rank: config.rank,
        points: normalizePoints(road.points),
        continuous: true,
        osm: true
      };
    }).filter((road) => road.points.length >= 2);
    const rivers = (osm.rivers || []).map((river) => ({
      ...river,
      kind: river.kind === undefined ? 1 : river.kind,
      points: normalizePoints(river.points),
      clear: river.clear || Math.max(8, (river.width || 18) * 0.7),
      osm: true
    })).filter((river) => river.points.length >= 2);
    const canals = (osm.canals || []).map((canal) => ({
      ...canal,
      kind: 0,
      points: normalizePoints(canal.points),
      osm: true
    })).filter((canal) => canal.points.length >= 2);
    const lakes = (osm.lakes || []).map((lake) => (
      lake.points ? { ...lake, points: normalizePoints(lake.points), osm: true } : lake
    ));
    return {
      roads,
      water: { rivers, canals, lakes, sea: null },
      parks: Array.isArray(osm.parks) ? osm.parks : [],
      pois: Array.isArray(osm.pois) ? osm.pois : [],
      waterLabels: Array.isArray(osm.waterLabels) ? osm.waterLabels : []
    };
  }

  function buildDongguan() {
    const osm = window.Metro.DongguanOSM || null;
    const decoded = decodeDongguanOsm(osm);
    const useOsm = Boolean(decoded && decoded.roads.length > 0);
    const landmarks = DONGGUAN_LANDMARKS.map((landmark) => ({ ...landmark }));
    if (useOsm) {
      const seen = new Set(landmarks.map((landmark) => landmark.name));
      for (const poi of decoded.pois) {
        if (poi && poi.name && !seen.has(poi.name)) {
          landmarks.push({ ...poi });
          seen.add(poi.name);
        }
      }
    }
    return {
      schema: 'qingwan-map/v1',
      id: 'dongguan',
      name: '东莞市',
      en: 'DONGGUAN',
      source: useOsm ? 'builtin+osm' : 'builtin',
      note: useOsm
        ? '完整保留 441900 边界内的 OSM 高速、快速路、主干路、次干路与全部互通匝道，不抽稀、不按长度截断；原始导出不含 tertiary/residential，因此不伪造毛细血管道路。'
        : '依据东莞 441900 真实行政边界投影的蓝本：东江与珠江口环抱，莞城—东城—南城核心、松山湖、常平—樟木头—塘厦东部走廊与虎门—长安临海片区。',
      boundary: window.Metro.DongguanBoundary || null,
      districts: DONGGUAN_DISTRICTS.map((district) => ({ ...district })),
      landmarks,
      terrain: DONGGUAN_TERRAIN.map((zone) => ({ ...zone })),
      roads: (useOsm ? decoded.roads : DONGGUAN_ROADS).map((road) => ({
        ...road,
        points: road.points.map((p) => ({ ...p }))
      })),
      localStreets: useOsm ? null : {
        names: DONGGUAN_LOCAL_X.concat(DONGGUAN_LOCAL_Y),
        grid: 2,
        seed: 4419
      },
      water: useOsm ? decoded.water : DONGGUAN_WATER,
      parks: useOsm && decoded.parks.length ? decoded.parks : DONGGUAN_PARKS,
      waterLabels: useOsm && decoded.waterLabels.length
        ? decoded.waterLabels
        : [
          { x: 1640, y: 385, angle: -0.12, text: '东 江' },
          { x: 1120, y: 1040, angle: 1.42, text: '东江南支流' },
          { x: 430, y: 1550, angle: 1.22, text: '珠 江 口' },
          { x: 1770, y: 985, angle: -0.3, text: '松山湖', small: true },
          { x: 1555, y: 850, angle: 0.18, text: '同沙水库', small: true },
          { x: 640, y: 630, angle: 0.2, text: '华阳湖', small: true },
          { x: 2735, y: 1575, angle: 0.34, text: '雁田水库', small: true }
        ]
    };
  }

  // ---------- GeoJSON / OSM / 自定义蓝本导入 ----------

  const ROAD_CLASS = {
    motorway: 'arterial',
    motorway_link: 'arterial',
    trunk: 'arterial',
    trunk_link: 'arterial',
    primary: 'arterial',
    primary_link: 'arterial',
    secondary: 'secondary',
    secondary_link: 'secondary',
    tertiary: 'secondary',
    tertiary_link: 'secondary',
    residential: 'local',
    service: 'local',
    living_street: 'local',
    unclassified: 'local',
    pedestrian: 'local',
    footway: 'local'
  };

  function simplifyLine(points, limit) {
    const max = limit || 90;
    if (points.length <= max) {
      return points;
    }
    const step = (points.length - 1) / (max - 1);
    const out = [];
    for (let index = 0; index < max; index += 1) {
      out.push(points[Math.round(index * step)]);
    }
    return out;
  }

  function collectGeoCoords(data) {
    const coords = [];
    const walk = (node) => {
      if (!node) {
        return;
      }
      if (Array.isArray(node)) {
        if (node.length >= 2 && Number.isFinite(Number(node[0])) && Number.isFinite(Number(node[1]))) {
          coords.push({ x: Number(node[0]), y: Number(node[1]) });
        } else {
          node.forEach(walk);
        }
        return;
      }
      if (node.geometry) {
        walk(node.geometry.coordinates);
      }
      if (Array.isArray(node.geometry)) {
        walk(node.geometry);
      }
      if (Array.isArray(node.elements)) {
        node.elements.forEach(walk);
      }
      if (node.lat !== undefined && node.lon !== undefined) {
        coords.push({ x: Number(node.lon), y: Number(node.lat) });
      }
      if (Array.isArray(node.coordinates)) {
        walk(node.coordinates);
      }
    };
    walk(data.features || data.elements || [data]);
    return coords;
  }

  function buildProjection(coords) {
    if (coords.length === 0) {
      return (lon, lat) => ({ x: Number(lon), y: Number(lat) });
    }
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    for (const coord of coords) {
      minX = Math.min(minX, coord.x);
      maxX = Math.max(maxX, coord.x);
      minY = Math.min(minY, coord.y);
      maxY = Math.max(maxY, coord.y);
    }
    const lonlat = Math.abs(minX) <= 180 && Math.abs(maxX) <= 180
      && Math.abs(minY) <= 90 && Math.abs(maxY) <= 90;
    const midLat = lonlat ? ((minY + maxY) / 2) * Math.PI / 180 : 0;
    const scaleX = lonlat ? Math.cos(midLat) : 1;
    const spanX = Math.max(0.00001, (maxX - minX) * scaleX);
    const spanY = Math.max(0.00001, maxY - minY);
    const padding = 110;
    const scale = Math.min((W - padding * 2) / spanX, (H - padding * 2) / spanY);
    const offsetX = (W - spanX * scale) / 2;
    const offsetY = (H - spanY * scale) / 2;
    return (lon, lat) => ({
      x: offsetX + (Number(lon) - minX) * scaleX * scale,
      y: offsetY + (maxY - Number(lat)) * scale
    });
  }

  function featureName(props) {
    if (!props) {
      return '';
    }
    return String(
      props['name:zh'] || props.name || props['name:zh-Hans'] || props.ref || ''
    ).trim().slice(0, 18);
  }

  function featureCategory(props) {
    if (!props) {
      return '城市地标';
    }
    if (props.historic) return '历史人文';
    if (props.tourism === 'museum') return '历史人文';
    if (props.tourism === 'park' || props.leisure === 'park') return '城市公园';
    if (props.shop === 'mall' || props.amenity === 'marketplace') return '商业就业';
    if (props.railway === 'station') return '交通枢纽';
    if (props.amenity === 'university' || props.amenity === 'college') return '科教园区';
    if (props.amenity === 'hospital') return '公共医疗';
    if (props.natural === 'water' || props.water) return '生态湿地';
    return '城市地标';
  }

  function fromGeoJSON(data) {
    const features = data.type === 'FeatureCollection'
      ? (data.features || [])
      : data.type === 'Feature'
        ? [data]
        : Array.isArray(data.features)
          ? data.features
          : [];
    if (features.length === 0) {
      throw new Error('没有找到 GeoJSON 要素');
    }

    const coords = collectGeoCoords(data);
    const project = buildProjection(coords);
    const roads = [];
    const rivers = [];
    const landmarks = [];
    const districts = [];
    const lakes = [];
    const placeLimit = { city: 280000, town: 180000, suburb: 120000, quarter: 100000 };

    const addLine = (line, props) => {
      if (!Array.isArray(line) || line.length < 2) {
        return;
      }
      const points = simplifyLine(line.map((coord) => project(coord[0], coord[1])));
      const name = featureName(props);
      if (props && props.waterway && props.waterway !== 'riverbank') {
        const width = props.waterway === 'river' ? 64 : props.waterway === 'canal' ? 44 : 26;
        rivers.push({
          name: name || '河流',
          width,
          clear: Math.round(width * 0.7),
          points
        });
        return;
      }
      const highway = props && props.highway;
      const cls = ROAD_CLASS[highway] || 'local';
      roads.push({
        name: name || (highway ? '未命名道路' : ''),
        cls,
        bridge: Boolean(props && (props.bridge || props.tunnel === 'no')),
        points
      });
    };

    const addPoint = (coord, props) => {
      const p = project(coord[0], coord[1]);
      const name = featureName(props);
      if (!name) {
        return;
      }
      if (props.place && (props.place === 'city' || props.place === 'town' || props.place === 'suburb' || props.place === 'quarter')) {
        const base = placeLimit[props.place] || 90000;
        districts.push({
          id: `place-${districts.length}`,
          name,
          short: name.slice(0, 4),
          en: '',
          category: props.place === 'city' ? '商业就业' : '居住区',
          attraction: '由导入地图的 place 节点生成的城市片区',
          x: p.x,
          y: p.y,
          r: props.place === 'city' ? 380 : 260,
          base,
          growth: Math.max(4, Math.round(base / 15000)),
          color: DISTRICT_COLORS[districts.length % DISTRICT_COLORS.length]
        });
        return;
      }
      landmarks.push({
        id: `poi-${landmarks.length}`,
        name,
        en: '',
        x: p.x,
        y: p.y,
        category: featureCategory(props),
        attraction: '来自导入地图的地标点位'
      });
    };

    const addWater = (ring, props) => {
      if (!Array.isArray(ring) || ring.length < 3) {
        return;
      }
      const points = simplifyLine(ring.map((coord) => project(coord[0], coord[1])), 70);
      if (points.length < 3) {
        return;
      }
      lakes.push({
        name: featureName(props),
        x: points.reduce((sum, p) => sum + p.x, 0) / points.length,
        y: points.reduce((sum, p) => sum + p.y, 0) / points.length,
        rx: Math.max(30, (Math.max(...points.map((p) => p.x)) - Math.min(...points.map((p) => p.x))) / 2),
        ry: Math.max(24, (Math.max(...points.map((p) => p.y)) - Math.min(...points.map((p) => p.y))) / 2),
        angle: 0,
        points
      });
    };

    for (const feature of features) {
      const geometry = feature.geometry;
      if (!geometry) {
        continue;
      }
      const props = feature.properties || {};
      if (geometry.type === 'LineString') {
        addLine(geometry.coordinates, props);
      } else if (geometry.type === 'MultiLineString') {
        for (const line of geometry.coordinates || []) {
          addLine(line, props);
        }
      } else if (geometry.type === 'Point') {
        addPoint(geometry.coordinates, props);
      } else if (geometry.type === 'MultiPoint') {
        for (const coord of geometry.coordinates || []) {
          addPoint(coord, props);
        }
      } else if (geometry.type === 'Polygon') {
        const ring = geometry.coordinates && geometry.coordinates[0];
        if (props.natural === 'water' || props.water || props.waterway) {
          addWater(ring, props);
        }
      } else if (geometry.type === 'MultiPolygon') {
        for (const polygon of geometry.coordinates || []) {
          if (props.natural === 'water' || props.water || props.waterway) {
            addWater(polygon[0], props);
          }
        }
      }
    }

    return finalizeImported({
      name: (data.name || (data.properties && featureName(data.properties)) || '导入地图').toString().slice(0, 24),
      roads,
      rivers,
      landmarks,
      districts,
      lakes
    });
  }

  function fromOverpass(data) {
    const elements = Array.isArray(data.elements) ? data.elements : [];
    if (elements.length === 0) {
      throw new Error('没有找到 OSM 要素');
    }
    const coords = collectGeoCoords(data);
    const project = buildProjection(coords);
    const roads = [];
    const rivers = [];
    const landmarks = [];
    const districts = [];
    const lakes = [];

    for (const element of elements) {
      const tags = element.tags || {};
      if (element.type === 'node' && Number.isFinite(element.lon) && Number.isFinite(element.lat)) {
        const name = featureName(tags);
        if (!name) {
          continue;
        }
        const p = project(element.lon, element.lat);
        if (tags.place && tags.place !== 'isolated_dwelling') {
          districts.push({
            id: `place-${districts.length}`,
            name,
            short: name.slice(0, 4),
            en: '',
            category: '居住区',
            attraction: '由 OSM place 节点生成的片区',
            x: p.x,
            y: p.y,
            r: 260,
            base: 120000,
            growth: 9,
            color: DISTRICT_COLORS[districts.length % DISTRICT_COLORS.length]
          });
        } else {
          landmarks.push({
            id: `poi-${landmarks.length}`,
            name,
            en: '',
            x: p.x,
            y: p.y,
            category: featureCategory(tags),
            attraction: '来自 OSM 的地标点位'
          });
        }
      } else if (element.type === 'way' && Array.isArray(element.geometry) && element.geometry.length >= 2) {
        const points = simplifyLine(element.geometry.map((node) => project(node.lon, node.lat)));
        if (tags.natural === 'water' || tags.water || tags.waterway === 'riverbank') {
          lakes.push({
            name: featureName(tags),
            x: points.reduce((sum, p) => sum + p.x, 0) / points.length,
            y: points.reduce((sum, p) => sum + p.y, 0) / points.length,
            rx: Math.max(30, (Math.max(...points.map((p) => p.x)) - Math.min(...points.map((p) => p.x))) / 2),
            ry: Math.max(24, (Math.max(...points.map((p) => p.y)) - Math.min(...points.map((p) => p.y))) / 2),
            angle: 0,
            points
          });
          continue;
        }
        if (tags.waterway && tags.waterway !== 'riverbank') {
          const width = tags.waterway === 'river' ? 64 : tags.waterway === 'canal' ? 44 : 26;
          rivers.push({
            name: featureName(tags) || '河流',
            width,
            clear: Math.round(width * 0.7),
            points
          });
          continue;
        }
        const highway = tags.highway;
        if (!highway) {
          continue;
        }
        roads.push({
          name: featureName(tags) || '未命名道路',
          cls: ROAD_CLASS[highway] || 'local',
          bridge: Boolean(tags.bridge),
          points
        });
      }
    }

    return finalizeImported({
      name: (data.name || 'OSM 导入地图').toString().slice(0, 24),
      roads,
      rivers,
      landmarks,
      districts,
      lakes
    });
  }

  function finalizeImported(raw) {
    const roads = (raw.roads || []).filter((road) => road.points && road.points.length >= 2).slice(0, 900);
    if (roads.length === 0) {
      throw new Error('导入数据中没有可用的道路线');
    }
    let districts = (raw.districts || []).filter((d) => Number.isFinite(d.x) && Number.isFinite(d.y)).slice(0, 48);
    if (districts.length === 0) {
      const xs = roads.flatMap((road) => road.points.map((p) => p.x));
      const ys = roads.flatMap((road) => road.points.map((p) => p.y));
      districts = [{
        id: 'import-centre',
        name: '导入城区',
        short: '城区',
        en: '',
        category: '商业就业',
        attraction: '由导入路网自动生成的中心片区',
        x: (Math.min(...xs) + Math.max(...xs)) / 2,
        y: (Math.min(...ys) + Math.max(...ys)) / 2,
        r: 340,
        base: 180000,
        growth: 16,
        color: DISTRICT_COLORS[0]
      }];
    }

    const landmarks = (raw.landmarks || []).filter((d) => Number.isFinite(d.x) && Number.isFinite(d.y)).slice(0, 220);
    const lakes = (raw.lakes || []).slice(0, 80);
    const rivers = (raw.rivers || [])
      .filter((river) => river && Array.isArray(river.points) && river.points.length >= 2)
      .slice(0, 40)
      .map((river) => {
        const width = U.clamp(Number(river.width) || 48, 8, 140);
        return {
          name: String(river.name || '河流').slice(0, 16),
          width,
          clear: U.clamp(Number(river.clear) || width * 0.7, 4, 180),
          points: river.points
        };
      });

    let mapName = String(raw.name || '').trim();
    if (!mapName || mapName === '导入地图' || mapName === 'OSM 导入地图') {
      const anchor = districts.find((district) => district.category === '商业就业') || districts[0];
      mapName = anchor ? anchor.name : '导入地图';
    }

    return normalizeBlueprint({
      schema: 'qingwan-map/v1',
      id: 'imported',
      name: mapName.slice(0, 24),
      en: 'IMPORTED MAP',
      source: 'import',
      note: '由本地 GeoJSON / OSM 数据导入，已自动简化并保存到本地存档。',
      districts,
      landmarks,
      roads,
      water: { rivers, canals: [], lakes, sea: null },
      parks: []
    }, true);
  }

  function normalizeBlueprint(input, custom) {
    if (!input || typeof input !== 'object') {
      throw new Error('地图数据格式不正确');
    }
    if (input.type === 'FeatureCollection' || input.type === 'Feature') {
      return fromGeoJSON(input);
    }
    if (Array.isArray(input.elements)) {
      return fromOverpass(input);
    }
    if (input.map && typeof input.map === 'object') {
      return normalizeBlueprint(input.map, input.map.source === 'import' || custom);
    }

    const roads = [];
    const rawRoads = Array.isArray(input.roads) ? input.roads : [];
    for (const road of rawRoads.slice(0, 900)) {
      if (!road) {
        continue;
      }
      const points = normalizePoints(road.points || road.coordinates || road.geometry);
      if (points.length < 2) {
        continue;
      }
      const cls = road.cls === 'arterial' || road.cls === 'secondary' ? road.cls : 'local';
      roads.push({
        name: typeof road.name === 'string' ? road.name.slice(0, 18) : '',
        cls,
        axis: road.axis || '',
        bridge: road.bridge !== false,
        bridgeName: typeof road.bridgeName === 'string' ? road.bridgeName.slice(0, 18) : '',
        points
      });
    }
    if (roads.length === 0) {
      throw new Error('地图数据中没有 roads 路网');
    }

    const rawDistricts = Array.isArray(input.districts) ? input.districts : [];
    const districts = rawDistricts.slice(0, 60).map((district, index) => ({
      id: String(district.id || `d-${index}`).slice(0, 40),
      name: String(district.name || `片区${index + 1}`).slice(0, 16),
      short: String(district.short || district.name || `片区${index + 1}`).slice(0, 6),
      en: String(district.en || '').slice(0, 40),
      category: String(district.category || '城市片区').slice(0, 12),
      attraction: String(district.attraction || '片区客流特征平稳').slice(0, 80),
      x: Number(district.x) || W / 2,
      y: Number(district.y) || H / 2,
      r: U.clamp(Number(district.r) || 280, 120, 600),
      base: U.clamp(Number(district.base) || 80000, 20000, 500000),
      growth: U.clamp(Number(district.growth) || 8, 1, 80),
      color: /^#[0-9a-f]{6}$/i.test(district.color || '')
        ? district.color
        : DISTRICT_COLORS[index % DISTRICT_COLORS.length]
    }));
    if (districts.length === 0) {
      districts.push({
        id: 'centre', name: '中心城区', short: '中心', en: '', category: '商业就业',
        attraction: '导入地图的中心片区', x: W / 2, y: H / 2, r: 360, base: 180000, growth: 16,
        color: DISTRICT_COLORS[0]
      });
    }

    const landmarks = (Array.isArray(input.landmarks) ? input.landmarks : []).slice(0, 220).map((landmark, index) => ({
      id: String(landmark.id || `poi-${index}`).slice(0, 40),
      name: String(landmark.name || `地标${index + 1}`).slice(0, 16),
      en: String(landmark.en || '').slice(0, 40),
      x: Number(landmark.x) || W / 2,
      y: Number(landmark.y) || H / 2,
      category: String(landmark.category || '城市地标').slice(0, 12),
      attraction: String(landmark.attraction || '城市地标与日常出行节点').slice(0, 80)
    }));

    const rawWater = input.water && typeof input.water === 'object' ? input.water : {};
    const rivers = (Array.isArray(rawWater.rivers) ? rawWater.rivers : []).slice(0, 40).map((river) => {
      const width = U.clamp(Number(river.width) || 54, 8, 200);
      return {
        name: String(river.name || '河流').slice(0, 16),
        width,
        clear: U.clamp(Number(river.clear) || width * 0.7, 4, 220),
        points: normalizePoints(river.points),
        label: river.label || null
      };
    }).filter((river) => river.points.length >= 2);

    const lakes = (Array.isArray(rawWater.lakes) ? rawWater.lakes : []).slice(0, 80).map((lake) => {
      const points = lake.points ? normalizePoints(lake.points) : null;
      return {
        name: String(lake.name || '').slice(0, 16),
        x: Number(lake.x) || 0,
        y: Number(lake.y) || 0,
        rx: U.clamp(Number(lake.rx) || 60, 12, 500),
        ry: U.clamp(Number(lake.ry) || 40, 10, 400),
        angle: Number(lake.angle) || 0,
        points
      };
    });

    const sea = rawWater.sea && Array.isArray(rawWater.sea.points) && rawWater.sea.points.length >= 3
      ? { points: normalizePoints(rawWater.sea.points), coast: normalizePoints(rawWater.sea.coast) }
      : null;

    const parks = (Array.isArray(input.parks) ? input.parks : []).slice(0, 80).map((park) => ({
      x: Number(park.x) || 0,
      y: Number(park.y) || 0,
      w: Number(park.w) || 60,
      h: Number(park.h) || 50,
      angle: Number(park.angle) || 0
    }));

    const localStreets = input.localStreets && typeof input.localStreets === 'object'
      ? input.localStreets
      : null;

    return {
      schema: 'qingwan-map/v1',
      id: String(input.id || (custom ? 'imported' : 'custom')).slice(0, 40),
      name: String(input.name || '自定义地图').slice(0, 24),
      en: String(input.en || 'CUSTOM MAP').slice(0, 40),
      source: custom || input.source === 'import' ? 'import' : 'builtin',
      note: String(input.note || '').slice(0, 160),
      districts,
      landmarks,
      roads,
      water: { rivers, canals: [], lakes, sea },
      parks,
      localStreets,
      waterLabels: Array.isArray(input.waterLabels) ? input.waterLabels.slice(0, 30) : []
    };
  }

  function parseMapInput(raw) {
    let data = raw;
    if (typeof raw === 'string') {
      if (raw.length > 2600000) {
        throw new Error('地图数据过大，请精简到 2.6MB 以内');
      }
      try {
        data = JSON.parse(raw);
      } catch (error) {
        throw new Error('地图 JSON 格式不正确');
      }
    }
    if (!data || typeof data !== 'object') {
      throw new Error('地图数据格式不正确');
    }
    return normalizeBlueprint(data, true);
  }

  const QINGWAN_BLUEPRINT = buildQingwan();
  const DONGGUAN_BLUEPRINT = buildDongguan();

  window.Metro.MapData = {
    BUILTINS: {
      dongguan: DONGGUAN_BLUEPRINT,
      qingwan: QINGWAN_BLUEPRINT
    },
    builtin(id) {
      return this.BUILTINS[id] || null;
    },
    normalize: normalizeBlueprint,
    parse: parseMapInput,
    fromGeoJSON
  };
})();
