(function () {
  'use strict';

  const WORLD = { width: 3600, height: 2400 };

  const CONFIG = {
    background: '#F2F4F3',
    paper: '#FBF8F0',
    ink: '#1A1A1A',
    muted: '#7C766B',
    danger: '#E23A3A',

    lineWidth: 7,
    lineCasing: 12.5,
    cornerRadius: 14,

    stationHitRadius: 15,
    buildGap: 34,
    buildMargin: 70,

    trainSpeed: 150,
    trainDwell: 0.65,
    maxTrainsPerLine: 12,

    demandReference: 25000,
    demandBaseInterval: 3.8,
    demandMinInterval: 1.6,
    demandMaxInterval: 9,

    overloadGrace: 15,
    transferAlightLimit: 12,
    transferPenalty: 4,
    autoSaveInterval: 7,

    minZoom: 0.1,
    maxZoom: 2.6,
    maxDPR: 2
  };

  // 站点等级：等级越高，覆盖范围、发客频率、承载上限与目的地吸引力越强。
  const GRADES = ['small', 'medium', 'large'];

  const GRADE_DEFS = {
    small: {
      name: '小站',
      radius: 5.8,
      coverageFactor: 0.82,
      spawnFactor: 1.12,
      attract: 1,
      capacity: 2500,
      limit: 2500
    },
    medium: {
      name: '中站',
      radius: 7.9,
      coverageFactor: 1,
      spawnFactor: 1,
      attract: 1.55,
      capacity: 5000,
      limit: 5000
    },
    large: {
      name: '大站',
      radius: 10.4,
      coverageFactor: 1.35,
      spawnFactor: 0.84,
      attract: 2.3,
      capacity: 10000,
      limit: 10000
    }
  };

  // 线路配色材料库：前 6 色为开局线路，用尽后会自动生成高区分度颜色。
  const LINE_PALETTE = [
    { name: '红线', color: '#F03A4C' },
    { name: '蓝线', color: '#2C63E6' },
    { name: '绿线', color: '#1B9E5E' },
    { name: '黄线', color: '#E0A100' },
    { name: '紫线', color: '#7C4DFF' },
    { name: '橙线', color: '#F26A2E' },
    { name: '青线', color: '#0E93A0' },
    { name: '粉线', color: '#DE3F8B' },
    { name: '棕线', color: '#7A4B2A' },
    { name: '岩线', color: '#5E6B70' }
  ];

  const LINE_DEFS = LINE_PALETTE.slice(0, 6).map((entry, id) => ({
    id,
    name: entry.name,
    color: entry.color
  }));

  // 车型：capacity 为单列定员，speed 为相对基础速度的倍率，cars 决定车身长度。
  const TRAIN_MODELS = {
    b4: {
      id: 'b4',
      name: '4节B型',
      short: 'B4',
      capacity: 800,
      speed: 1,
      cars: 4,
      bodyLength: 26,
      bodyHeight: 12
    },
    b6: {
      id: 'b6',
      name: '6节B型',
      short: 'B6',
      capacity: 1400,
      speed: 1,
      cars: 6,
      bodyLength: 34,
      bodyHeight: 12.5
    },
    a8: {
      id: 'a8',
      name: '8节A型',
      short: 'A8',
      capacity: 2200,
      speed: 0.95,
      cars: 8,
      bodyLength: 43,
      bodyHeight: 13.5
    },
    express: {
      id: 'express',
      name: '市域快线',
      short: 'EXP',
      capacity: 1200,
      speed: 1.45,
      cars: 6,
      bodyLength: 38,
      bodyHeight: 11.5
    }
  };

  const TRAIN_MODEL_ORDER = ['b4', 'b6', 'a8', 'express'];

  // 青湾各片区：人口基数、每秒自然增长（人/秒）、覆盖半径（世界坐标）与客流特征。
  const DISTRICTS = [
    {
      id: 'station',
      name: '青湾火车站',
      short: '火车站',
      en: 'QINGWAN STATION',
      category: '交通枢纽',
      attraction: '全城通勤与换乘枢纽，早晚高峰到达客流明显',
      x: 1020,
      y: 730,
      r: 300,
      base: 26000,
      growth: 10,
      color: '#C9A66B'
    },
    {
      id: 'oldtown',
      name: '老城就业中心',
      short: '老城',
      en: 'OLD TOWN WORKS',
      category: '商业就业',
      attraction: '就业岗位密集，工作日通勤到达强，午间短途出行多',
      x: 1520,
      y: 780,
      r: 380,
      base: 46000,
      growth: 17,
      color: '#C08A5A'
    },
    {
      id: 'west',
      name: '西苑片区',
      short: '西苑',
      en: 'WEST GARDENS',
      category: '居住区',
      attraction: '成熟居住区，早间向心通勤与晚间返程客流明显',
      x: 700,
      y: 1080,
      r: 310,
      base: 13000,
      growth: 4,
      color: '#A7B79A'
    },
    {
      id: 'university',
      name: '青湾大学',
      short: '青大',
      en: 'QINGWAN UNIVERSITY',
      category: '科教园区',
      attraction: '师生日常往返与周末进城客流，夜间相对平缓',
      x: 1120,
      y: 1460,
      r: 290,
      base: 18000,
      growth: 6,
      color: '#8FA9A2'
    },
    {
      id: 'southbank',
      name: '南岸居民区',
      short: '南岸',
      en: 'SOUTH BANK',
      category: '居住区',
      attraction: '大型居住社区，早晚跨河通勤流量突出',
      x: 1760,
      y: 1580,
      r: 400,
      base: 34000,
      growth: 12,
      color: '#C9A0A0'
    },
    {
      id: 'sports',
      name: '青湾体育中心',
      short: '体育',
      en: 'SPORTS CENTRE',
      category: '文体赛事',
      attraction: '赛事与演出时出现集中爆发客流，平日以健身休闲为主',
      x: 2480,
      y: 1200,
      r: 300,
      base: 16000,
      growth: 7,
      color: '#C9B07E'
    },
    {
      id: 'eastport',
      name: '东港新区',
      short: '东港',
      en: 'EAST HARBOUR',
      category: '商务新区',
      attraction: '滨水商务与总部办公，平峰商务出行比例较高',
      x: 2610,
      y: 720,
      r: 350,
      base: 11000,
      growth: 9,
      color: '#9FB6B4'
    },
    {
      id: 'botanical',
      name: '青湾植物园',
      short: '植物园',
      en: 'BOTANICAL GARDEN',
      category: '文旅休闲',
      attraction: '周末亲子与赏花客流显著，节假日上午到达集中',
      x: 800,
      y: 1980,
      r: 360,
      base: 9000,
      growth: 5,
      color: '#8FAF7E'
    },
    {
      id: 'zoo',
      name: '青湾动物园',
      short: '动物园',
      en: 'QINGWAN ZOO',
      category: '文旅休闲',
      attraction: '家庭亲子出行集中，周末与节假日客流弹性很大',
      x: 820,
      y: 320,
      r: 330,
      base: 8000,
      growth: 4,
      color: '#B59B6D'
    },
    {
      id: 'olympic',
      name: '奥体体育馆',
      short: '奥体',
      en: 'OLYMPIC ARENA',
      category: '文体赛事',
      attraction: '大型赛事形成短时潮汐客流，散场后返程需求集中',
      x: 2940,
      y: 1900,
      r: 380,
      base: 12000,
      growth: 8,
      color: '#7F9FD0'
    },
    {
      id: 'hitech',
      name: '高新开发区',
      short: '高新',
      en: 'HI-TECH PARK',
      category: '科技产业',
      attraction: '科技企业通勤稳定，早高峰到达与晚高峰返程明显',
      x: 3180,
      y: 1150,
      r: 360,
      base: 20000,
      growth: 14,
      color: '#9AB8C4'
    },
    {
      id: 'northnew',
      name: '城北新区',
      short: '城北',
      en: 'NORTH NEW TOWN',
      category: '新兴居住',
      attraction: '新迁入人口增长快，向核心区通勤需求持续上升',
      x: 1880,
      y: 300,
      r: 340,
      base: 15000,
      growth: 11,
      color: '#C7A6A0'
    },
    {
      id: 'airport',
      name: '空港物流园',
      short: '空港',
      en: 'AIRPORT LOGISTICS',
      category: '空港物流',
      attraction: '航空与物流岗位通勤、旅客接驳，全天客流较均衡',
      x: 3260,
      y: 420,
      r: 380,
      base: 7000,
      growth: 6,
      color: '#A9B3BB'
    },
    {
      id: 'nanshan',
      name: '南山生态区',
      short: '南山',
      en: 'NANSHAN ECO ZONE',
      category: '生态郊野',
      attraction: '低密度生态与周末郊游客流，平峰出行占比高',
      x: 1400,
      y: 2150,
      r: 420,
      base: 10000,
      growth: 4,
      color: '#89A58F'
    }
  ];

  function hexChannels(hex) {
    const raw = String(hex || '').replace('#', '');
    const value = raw.length === 3
      ? raw.split('').map((char) => char + char).join('')
      : raw;
    const number = Number.parseInt(value, 16);
    return {
      r: (number >> 16) & 255,
      g: (number >> 8) & 255,
      b: number & 255
    };
  }

  const U = {
    clamp(value, min, max) {
      return Math.max(min, Math.min(max, value));
    },

    lerp(a, b, t) {
      return a + (b - a) * t;
    },

    dist(ax, ay, bx, by) {
      return Math.hypot(bx - ax, by - ay);
    },

    rand(min, max) {
      return min + Math.random() * (max - min);
    },

    randInt(min, max) {
      return Math.floor(min + Math.random() * (max - min + 1));
    },

    choice(list) {
      return list[Math.floor(Math.random() * list.length)];
    },

    weightedPick(list, weightOf) {
      let total = 0;
      for (const item of list) {
        total += Math.max(0, weightOf(item));
      }
      if (total <= 0) {
        return list[0];
      }
      let roll = Math.random() * total;
      for (const item of list) {
        roll -= Math.max(0, weightOf(item));
        if (roll <= 0) {
          return item;
        }
      }
      return list[list.length - 1];
    },

    shuffle(list) {
      const copy = list.slice();
      for (let i = copy.length - 1; i > 0; i -= 1) {
        const j = Math.floor(Math.random() * (i + 1));
        const tmp = copy[i];
        copy[i] = copy[j];
        copy[j] = tmp;
      }
      return copy;
    },

    easeOutCubic(t) {
      const p = 1 - U.clamp(t, 0, 1);
      return 1 - p * p * p;
    },

    hexToRgba(hex, alpha) {
      const { r, g, b } = hexChannels(hex);
      return `rgba(${r}, ${g}, ${b}, ${alpha})`;
    },

    colorContrast(hex) {
      const { r, g, b } = hexChannels(hex);
      const yiq = (r * 299 + g * 587 + b * 114) / 1000;
      return yiq > 150 ? '#1A1A1A' : '#FFFFFF';
    },

    colorDistance(a, b) {
      const ca = hexChannels(a);
      const cb = hexChannels(b);
      const dr = ca.r - cb.r;
      const dg = ca.g - cb.g;
      const db = ca.b - cb.b;
      return Math.sqrt(dr * dr * 0.9 + dg * dg * 1.2 + db * db * 0.9);
    },

    hslToHex(hue, saturation, lightness) {
      const s = saturation / 100;
      const l = lightness / 100;
      const chroma = (1 - Math.abs(2 * l - 1)) * s;
      const h = ((hue % 360) + 360) % 360 / 60;
      const x = chroma * (1 - Math.abs((h % 2) - 1));
      let r = 0;
      let g = 0;
      let b = 0;
      if (h < 1) { r = chroma; g = x; }
      else if (h < 2) { r = x; g = chroma; }
      else if (h < 3) { g = chroma; b = x; }
      else if (h < 4) { g = x; b = chroma; }
      else if (h < 5) { r = x; b = chroma; }
      else { r = chroma; b = x; }
      const m = l - chroma / 2;
      const toHex = (value) => Math.round((value + m) * 255)
        .toString(16)
        .padStart(2, '0');
      return `#${toHex(r)}${toHex(g)}${toHex(b)}`.toUpperCase();
    },

    // 在色相环上做大间隔采样，挑一个与现有线路色距离最大的高对比色。
    generateLineColor(usedColors) {
      const usedSet = new Set(
        Array.from(usedColors || []).filter(Boolean).map((color) => String(color).toLowerCase())
      );
      const used = Array.from(usedSet);
      const candidateCount = Math.max(96, used.length * 4);
      let best = '';
      let bestScore = -1;
      for (let index = 0; index < candidateCount; index += 1) {
        const hue = (index * 137.508 + 17) % 360;
        const sat = [62, 72, 82][index % 3];
        const light = [38, 46, 54, 62][index % 4];
        const candidate = U.hslToHex(hue, sat, light);
        if (usedSet.has(candidate.toLowerCase())) {
          continue;
        }
        let score = Infinity;
        for (const color of used) {
          score = Math.min(score, U.colorDistance(candidate, color));
        }
        if (score > bestScore) {
          bestScore = score;
          best = candidate;
        }
      }
      if (best) {
        return best;
      }
      // 极端情况下兜底：逐格偏移亮度与色相，直到得到未占用的颜色。
      for (let salt = 0; salt < 10000; salt += 1) {
        const candidate = U.hslToHex((salt * 47 + 13) % 360, 68, 34 + (salt % 5) * 7);
        if (!usedSet.has(candidate.toLowerCase())) {
          return candidate;
        }
      }
      return '#1A1A1A';
    },

    formatPeople(value) {
      const number = Math.max(0, Math.round(value));
      if (number >= 100000000) {
        const yi = (number / 100000000).toFixed(2).replace(/\.?0+$/, '');
        return `${yi}亿`;
      }
      if (number >= 10000) {
        const wan = (number / 10000).toFixed(1).replace(/\.0$/, '');
        return `${wan}万`;
      }
      if (number >= 1000) {
        const qian = (number / 1000).toFixed(1).replace(/\.0$/, '');
        return `${qian}千`;
      }
      return String(number);
    },

    formatGrowth(perMinute) {
      const value = Math.max(0, perMinute);
      if (value >= 1000) {
        return `+${(value / 1000).toFixed(1).replace(/\.0$/, '')}千/分`;
      }
      return `+${Math.round(value)}/分`;
    },

    pointSegment(px, py, ax, ay, bx, by) {
      const abx = bx - ax;
      const aby = by - ay;
      const lengthSq = abx * abx + aby * aby;
      let t = 0;
      if (lengthSq > 0.000001) {
        t = U.clamp(((px - ax) * abx + (py - ay) * aby) / lengthSq, 0, 1);
      }
      const x = ax + abx * t;
      const y = ay + aby * t;
      const dx = px - x;
      const dy = py - y;
      return { x, y, t, d2: dx * dx + dy * dy };
    },

    closestOnPolyline(points, px, py) {
      if (!points || points.length === 0) {
        return null;
      }
      if (points.length === 1) {
        const dx = px - points[0].x;
        const dy = py - points[0].y;
        return {
          segment: 0,
          t: 0,
          x: points[0].x,
          y: points[0].y,
          d2: dx * dx + dy * dy
        };
      }

      let best = null;
      for (let index = 0; index < points.length - 1; index += 1) {
        const a = points[index];
        const b = points[index + 1];
        const hit = U.pointSegment(px, py, a.x, a.y, b.x, b.y);
        if (!best || hit.d2 < best.d2) {
          best = {
            segment: index,
            t: hit.t,
            x: hit.x,
            y: hit.y,
            d2: hit.d2
          };
        }
      }
      return best;
    },

    traceRoundedPath(ctx, points, radius) {
      if (!points || points.length < 2) {
        return;
      }

      ctx.beginPath();
      ctx.moveTo(points[0].x, points[0].y);

      for (let index = 1; index < points.length - 1; index += 1) {
        const prev = points[index - 1];
        const current = points[index];
        const next = points[index + 1];
        const inX = prev.x - current.x;
        const inY = prev.y - current.y;
        const outX = next.x - current.x;
        const outY = next.y - current.y;
        const inLength = Math.hypot(inX, inY);
        const outLength = Math.hypot(outX, outY);

        if (inLength < 0.001 || outLength < 0.001) {
          ctx.lineTo(current.x, current.y);
          continue;
        }

        const corner = Math.min(radius, inLength * 0.45, outLength * 0.45);
        const beforeX = current.x + (inX / inLength) * corner;
        const beforeY = current.y + (inY / inLength) * corner;
        const afterX = current.x + (outX / outLength) * corner;
        const afterY = current.y + (outY / outLength) * corner;

        ctx.lineTo(beforeX, beforeY);
        ctx.quadraticCurveTo(current.x, current.y, afterX, afterY);
      }

      const last = points[points.length - 1];
      ctx.lineTo(last.x, last.y);
    },

    roundedRectPath(ctx, x, y, width, height, radius) {
      const r = Math.min(radius, width / 2, height / 2);
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.arcTo(x + width, y, x + width, y + height, r);
      ctx.arcTo(x + width, y + height, x, y + height, r);
      ctx.arcTo(x, y + height, x, y, r);
      ctx.arcTo(x, y, x + width, y, r);
      ctx.closePath();
    }
  };

  window.Metro = {
    CONFIG,
    WORLD,
    DISTRICTS,
    GRADES,
    GRADE_DEFS,
    LINE_PALETTE,
    LINE_DEFS,
    TRAIN_MODELS,
    TRAIN_MODEL_ORDER,
    U
  };
})();
