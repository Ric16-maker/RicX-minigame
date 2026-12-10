(function () {
  'use strict';

  const { CONFIG, WORLD, U } = window.Metro;
  const FONT_UI = '"Avenir Next", "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif';
  const W = WORLD.width;
  const H = WORLD.height;

  // 线宽按屏幕像素控制：绘制前除以 zoom，放大时不会变成粗白条。
  const ROAD_RANK_STYLE = {
    0: { color: 'rgba(202, 182, 149, 0.82)', width: 2.0, minZoom: 0.08, fade: 0.05 },
    1: { color: 'rgba(255, 255, 252, 1)', width: 1.15, minZoom: 0.1, fade: 0.06, casing: 'rgba(146, 151, 144, 0.62)', casingWidth: 0.9 },
    2: { color: 'rgba(254, 254, 250, 0.99)', width: 1.0, minZoom: 0.14, fade: 0.05, casing: 'rgba(152, 157, 150, 0.56)', casingWidth: 0.8 },
    3: { color: 'rgba(224, 208, 181, 0.72)', width: 0.95, minZoom: 0.15, fade: 0.07 },
    4: { color: 'rgba(252, 252, 248, 0.94)', width: 0.78, minZoom: 0.16, fade: 0.07, casing: 'rgba(168, 172, 165, 0.46)', casingWidth: 0.6 },
    5: { color: 'rgba(253, 253, 250, 0.84)', width: 0.52, minZoom: 0.7, fade: 0.14 }
  };
  const ROAD_RANK_DRAW_ORDER = [5, 4, 3, 2, 1, 0];

  const CAR_COLORS = ['#F7F4EC', '#D8D2C6', '#70757B', '#2F3338', '#3E7FB8', '#E0B64C', '#6E9B6C', '#B65B4C'];

  let CITY = null;
  const STATIC_CACHE = { current: null, timer: 0, pending: null };
  const CACHE_PAD_RATIO = 0.36;
  const CACHE_ZOOM_EPSILON = 0.0008;
  const CACHE_REBUILD_DELAY = 90;

  function resample(points, step) {
    const out = [points[0]];
    for (let index = 0; index < points.length - 1; index += 1) {
      const a = points[index];
      const b = points[index + 1];
      const length = U.dist(a.x, a.y, b.x, b.y);
      const count = Math.max(1, Math.ceil(length / step));
      for (let part = 1; part <= count; part += 1) {
        const t = part / count;
        out.push({ x: U.lerp(a.x, b.x, t), y: U.lerp(a.y, b.y, t) });
      }
    }
    return out;
  }

  function makeRandom(seed) {
    let state = (seed >>> 0) || 1;
    return function random() {
      state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
      return state / 4294967296;
    };
  }

  function smoothPoints(points, segments) {
    if (!points || points.length < 3) {
      return (points || []).map(clonePoint);
    }
    if (points.length > 90) {
      return points.map(clonePoint);
    }
    const count = segments || 5;
    const out = [clonePoint(points[0])];
    for (let index = 0; index < points.length - 1; index += 1) {
      const p0 = points[index - 1] || points[index];
      const p1 = points[index];
      const p2 = points[index + 1];
      const p3 = points[index + 2] || p2;
      for (let step = 1; step <= count; step += 1) {
        const t = step / count;
        const t2 = t * t;
        const t3 = t2 * t;
        out.push({
          x: 0.5 * (2 * p1.x
            + (-p0.x + p2.x) * t
            + (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2
            + (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3),
          y: 0.5 * (2 * p1.y
            + (-p0.y + p2.y) * t
            + (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2
            + (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3)
        });
      }
    }
    return out;
  }

  function organicPath(points) {
    const path = new Path2D();
    if (!points || points.length < 3) {
      return path;
    }
    const mid = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
    const first = mid(points[points.length - 1], points[0]);
    path.moveTo(first.x, first.y);
    for (let index = 0; index < points.length; index += 1) {
      const current = points[index];
      const next = points[(index + 1) % points.length];
      const middle = mid(current, next);
      path.quadraticCurveTo(current.x, current.y, middle.x, middle.y);
    }
    path.closePath();
    return path;
  }

  function polygonPath(points) {
    const path = new Path2D();
    if (!points || points.length < 3) {
      return path;
    }
    path.moveTo(points[0].x, points[0].y);
    for (let index = 1; index < points.length; index += 1) {
      path.lineTo(points[index].x, points[index].y);
    }
    path.closePath();
    return path;
  }

  function boundsOfPoints(points) {
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    for (const p of points || []) {
      if (!Number.isFinite(p.x) || !Number.isFinite(p.y)) {
        continue;
      }
      if (p.x < minX) minX = p.x;
      if (p.x > maxX) maxX = p.x;
      if (p.y < minY) minY = p.y;
      if (p.y > maxY) maxY = p.y;
    }
    if (minX > maxX) {
      return null;
    }
    return { minX, maxX, minY, maxY };
  }

  function appendPolyline(path, points) {
    if (!points || points.length < 2) {
      return false;
    }
    path.moveTo(points[0].x, points[0].y);
    for (let index = 1; index < points.length; index += 1) {
      path.lineTo(points[index].x, points[index].y);
    }
    return true;
  }

  // 外环与孔洞一起进同一条 Path2D，fill 时用 evenodd 才能正确挖空。
  function appendRings(path, rings) {
    if (!Array.isArray(rings)) {
      return false;
    }
    let added = false;
    for (const ring of rings) {
      if (!ring || ring.length < 3) {
        continue;
      }
      path.moveTo(ring[0].x, ring[0].y);
      for (let index = 1; index < ring.length; index += 1) {
        path.lineTo(ring[index].x, ring[index].y);
      }
      path.closePath();
      added = true;
    }
    return added;
  }

  function ringsPath(rings) {
    const path = new Path2D();
    appendRings(path, rings);
    return path;
  }

  function boundsHit(bounds, view) {
    if (!view || !bounds) {
      return true;
    }
    return !(bounds.maxX < view.minX || bounds.minX > view.maxX
      || bounds.maxY < view.minY || bounds.minY > view.maxY);
  }

  function roundedPath(x, y, w, h, radius) {
    const path = new Path2D();
    const r = Math.max(0, Math.min(radius, Math.min(w, h) / 2));
    path.moveTo(x + r, y);
    path.lineTo(x + w - r, y);
    path.arcTo(x + w, y, x + w, y + r, r);
    path.lineTo(x + w, y + h - r);
    path.arcTo(x + w, y + h, x + w - r, y + h, r);
    path.lineTo(x + r, y + h);
    path.arcTo(x, y + h, x, y + h - r, r);
    path.lineTo(x, y + r);
    path.arcTo(x, y, x + r, y, r);
    path.closePath();
    return path;
  }

  function clipHalfPlane(polygon, nx, ny, c) {
    const out = [];
    for (let index = 0; index < polygon.length; index += 1) {
      const a = polygon[index];
      const b = polygon[(index + 1) % polygon.length];
      const da = nx * a.x + ny * a.y - c;
      const db = nx * b.x + ny * b.y - c;
      if (da <= 0) {
        out.push(a);
      }
      if ((da < 0 && db > 0) || (da > 0 && db < 0)) {
        const t = da / (da - db);
        out.push({ x: U.lerp(a.x, b.x, t), y: U.lerp(a.y, b.y, t) });
      }
    }
    return out;
  }

  function buildDistrictCells(districts) {
    const frame = [
      { x: -60, y: -60 },
      { x: W + 60, y: -60 },
      { x: W + 60, y: H + 60 },
      { x: -60, y: H + 60 }
    ];
    for (const district of districts) {
      let polygon = frame.map(clonePoint);
      for (const other of districts) {
        if (other === district) {
          continue;
        }
        const nx = 2 * (other.x - district.x);
        const ny = 2 * (other.y - district.y);
        if (!nx && !ny) {
          continue;
        }
        const c = other.x * other.x + other.y * other.y
          - district.x * district.x - district.y * district.y;
        polygon = clipHalfPlane(polygon, nx, ny, c);
        if (polygon.length < 3) {
          break;
        }
      }
      district.cell = {
        points: polygon,
        path: polygonPath(polygon)
      };
    }
    return districts;
  }

  function pointInPolygon(x, y, polygon) {
    if (!polygon || polygon.length < 3) {
      return false;
    }
    let inside = false;
    for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
      const xi = polygon[i].x;
      const yi = polygon[i].y;
      const xj = polygon[j].x;
      const yj = polygon[j].y;
      const intersect = ((yi > y) !== (yj > y))
        && (x < (xj - xi) * (y - yi) / ((yj - yi) || 0.00001) + xi);
      if (intersect) {
        inside = !inside;
      }
    }
    return inside;
  }

  function pointInEllipse(x, y, ellipse) {
    const cos = Math.cos(-ellipse.angle || 0);
    const sin = Math.sin(-ellipse.angle || 0);
    const dx = x - ellipse.x;
    const dy = y - ellipse.y;
    const rx = Math.max(1, ellipse.rx || 1);
    const ry = Math.max(1, ellipse.ry || 1);
    const lx = dx * cos - dy * sin;
    const ly = dx * sin + dy * cos;
    return (lx * lx) / (rx * rx) + (ly * ly) / (ry * ry) <= 1;
  }

  function lakeContains(x, y, lake) {
    if (lake.points && lake.points.length >= 3) {
      return pointInPolygon(x, y, lake.points);
    }
    return pointInEllipse(x, y, lake);
  }

  function partLength(part) {
    let length = 0;
    for (let index = 0; index < part.length - 1; index += 1) {
      length += U.dist(part[index].x, part[index].y, part[index + 1].x, part[index + 1].y);
    }
    return length;
  }

  function clonePoint(p) {
    return { x: p.x, y: p.y };
  }

  function riverDistance(river, x, y) {
    let best = Infinity;
    for (let index = 0; index < river.points.length - 1; index += 1) {
      const a = river.points[index];
      const b = river.points[index + 1];
      const hit = U.pointSegment(x, y, a.x, a.y, b.x, b.y);
      if (hit.d2 < best) {
        best = hit.d2;
      }
    }
    return Math.sqrt(best);
  }

  function buildRiver(definition) {
    const points = definition.osm
      ? definition.points.map(clonePoint)
      : resample(smoothPoints(definition.points, 6), 18);
    const path = new Path2D();
    path.moveTo(points[0].x, points[0].y);
    for (let index = 1; index < points.length; index += 1) {
      path.lineTo(points[index].x, points[index].y);
    }
    return {
      name: definition.name,
      kind: definition.kind === undefined ? (definition.width >= 60 ? 2 : 1) : definition.kind,
      width: definition.width,
      clear: definition.clear,
      points,
      path,
      bounds: boundsOfPoints(points),
      label: definition.label || null,
      osm: Boolean(definition.osm)
    };
  }

  function buildTerrain(blueprint) {
    return (blueprint.terrain || []).map((zone) => ({
      name: zone.name || '',
      x: zone.x,
      y: zone.y,
      rx: Math.max(36, zone.rx || 120),
      ry: Math.max(32, zone.ry || 90),
      angle: zone.angle || 0
    })).filter((zone) => Number.isFinite(zone.x) && Number.isFinite(zone.y));
  }

  function buildDistrictDefs(blueprint) {
    return blueprint.districts.map((district, index) => ({
      ...district,
      color: district.color || ['#C08A5A', '#9FB6B4', '#A7B79A', '#C9A66B'][index % 4]
    }));
  }

  function buildParks(blueprint) {
    return (blueprint.parks || []).map((park, index) => {
      const organic = park.rx || park.ry;
      const normalized = park.x <= 1.2 && park.y <= 1.2
        && (organic
          ? park.rx <= 1.2 && park.ry <= 1.2
          : park.w <= 1.2 && park.h <= 1.2);
      const x = normalized ? park.x * W : park.x;
      const y = normalized ? park.y * H : park.y;
      const angle = park.angle || 0;
      const random = makeRandom(park.seed || (index + 1) * 97);

      if (Array.isArray(park.points) && park.points.length >= 3) {
        const rings = Array.isArray(park.rings) && park.rings.length
          ? park.rings.filter((ring) => Array.isArray(ring) && ring.length >= 3).map((ring) => ring.map(clonePoint))
          : [park.points.map(clonePoint)];
        const points = rings[0] || park.points.map(clonePoint);
        const bounds = boundsOfPoints(points) || { minX: 0, maxX: 0, minY: 0, maxY: 0 };
        const { minX, maxX, minY, maxY } = bounds;
        const area = Math.max(1, (maxX - minX) * (maxY - minY));
        const treeCount = park.osm ? 0 : U.clamp(Math.round(area / 2600), 5, 24);
        const trees = [];
        for (let step = 0; step < treeCount * 4 && trees.length < treeCount; step += 1) {
          const tx = minX + random() * (maxX - minX);
          const ty = minY + random() * (maxY - minY);
          if (pointInPolygon(tx, ty, points)) {
            trees.push({ x: tx, y: ty });
          }
        }
        return {
          name: park.name || '',
          points,
          rings,
          bounds,
          path: park.osm ? ringsPath(rings) : organicPath(points),
          trees,
          osm: Boolean(park.osm)
        };
      }

      if (organic) {
        const rx = normalized ? park.rx * W : Math.max(18, park.rx || 0);
        const ry = normalized ? park.ry * H : Math.max(18, park.ry || 0);
        const count = 22;
        const points = [];
        for (let step = 0; step < count; step += 1) {
          const theta = (step / count) * Math.PI * 2;
          const wobble = 0.86 + random() * 0.2;
          const lx = Math.cos(theta) * rx * wobble;
          const ly = Math.sin(theta) * ry * wobble;
          points.push({
            x: x + lx * Math.cos(angle) - ly * Math.sin(angle),
            y: y + lx * Math.sin(angle) + ly * Math.cos(angle)
          });
        }
        const treeCount = U.clamp(Math.round((rx * ry) / 2400), 6, 30);
        const trees = [];
        for (let step = 0; step < treeCount; step += 1) {
          const theta = random() * Math.PI * 2;
          const radius = Math.sqrt(random()) * 0.78;
          trees.push({
            x: x + Math.cos(theta) * rx * radius,
            y: y + Math.sin(theta) * ry * radius * 0.82
          });
        }
        return {
          name: park.name || '',
          x, y, rx, ry, angle,
          points,
          path: organicPath(points),
          trees
        };
      }

      const w = normalized ? park.w * W : park.w;
      const h = normalized ? park.h * H : park.h;
      const treeCount = U.clamp(Math.round((w * h) / 9000), 5, 26);
      const trees = [];
      for (let step = 0; step < treeCount; step += 1) {
        trees.push({
          x: x - w / 2 + (0.1 + random() * 0.8) * w,
          y: y - h / 2 + (0.12 + random() * 0.76) * h
        });
      }
      return {
        name: park.name || '',
        x, y, w, h, angle,
        path: roundedPath(x - w / 2, y - h / 2, w, h, Math.min(w, h) * 0.3),
        trees
      };
    });
  }

  // 每个镇街生成一组旋转正交街巷，形成街区尺度网格，而不是围绕镇中心的放射弧线。
  function buildLocalRoads(blueprint) {
    const config = blueprint.localStreets;
    if (!config) {
      return [];
    }
    const districts = blueprint.districts || [];
    const names = config.names || (config.namesX || []).concat(config.namesY || []);
    const baseSeed = config.seed || 4419;
    const grid = U.clamp(Math.round(config.grid || 2), 1, 3);
    let nameIndex = 0;
    const nextName = () => (names.length ? names[nameIndex++ % names.length] : '');
    const roads = [];

    districts.forEach((district, districtIndex) => {
      const random = makeRandom(baseSeed + districtIndex * 131);
      const radius = district.r || 240;
      const rotation = districtIndex % 2 === 0
        ? (random() - 0.5) * 0.34
        : Math.PI / 2 + (random() - 0.5) * 0.34;
      const cos = Math.cos(rotation);
      const sin = Math.sin(rotation);
      const span = radius * (0.6 + random() * 0.12);
      const offsets = [];
      for (let step = 0; step < grid; step += 1) {
        const ratio = grid === 1
          ? 0
          : -0.32 + (step / Math.max(1, grid - 1)) * 0.64;
        offsets.push(ratio * radius);
      }

      const toWorld = (u, v) => ({
        x: district.x + u * cos - v * sin,
        y: district.y + u * sin + v * cos
      });

      for (const offset of offsets) {
        const wobble = (random() - 0.5) * radius * 0.06;
        roads.push({
          name: nextName(),
          cls: 'local',
          axis: Math.abs(sin) > Math.abs(cos) ? 'x' : 'y',
          bridge: false,
          points: [
            toWorld(-span, offset),
            toWorld(0, offset + wobble),
            toWorld(span, offset)
          ]
        });
        roads.push({
          name: nextName(),
          cls: 'local',
          axis: Math.abs(cos) > Math.abs(sin) ? 'x' : 'y',
          bridge: false,
          points: [
            toWorld(offset, -span),
            toWorld(offset + wobble, 0),
            toWorld(offset, span)
          ]
        });
      }
    });

    return roads;
  }

  function segmentIntersection(a, b, c, d) {
    const rX = b.x - a.x;
    const rY = b.y - a.y;
    const sX = d.x - c.x;
    const sY = d.y - c.y;
    const denom = rX * sY - rY * sX;
    if (Math.abs(denom) < 0.0001) {
      return null;
    }
    const t = ((c.x - a.x) * sY - (c.y - a.y) * sX) / denom;
    const u = ((c.x - a.x) * rY - (c.y - a.y) * rX) / denom;
    if (t < 0 || t > 1 || u < 0 || u > 1) {
      return null;
    }
    return { x: a.x + rX * t, y: a.y + rY * t };
  }

  function buildBoundary(blueprint) {
    const def = blueprint.boundary;
    if (!def || !Array.isArray(def.ring) || def.ring.length < 3 || !def.transform) {
      return null;
    }
    const origin = def.origin || [113.9, 22.95];
    const t = def.transform;
    const points = [];
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    for (const coord of def.ring) {
      const u = coord[0] - origin[0];
      const v = coord[1] - origin[1];
      const point = {
        x: t.a * u + t.b * v + t.tx,
        y: t.c * u + t.d * v + t.ty
      };
      points.push(point);
      minX = Math.min(minX, point.x);
      maxX = Math.max(maxX, point.x);
      minY = Math.min(minY, point.y);
      maxY = Math.max(maxY, point.y);
    }
    const path = new Path2D();
    path.moveTo(points[0].x, points[0].y);
    for (let index = 1; index < points.length; index += 1) {
      path.lineTo(points[index].x, points[index].y);
    }
    path.closePath();
    return { points, path, minX, maxX, minY, maxY };
  }

  function buildLake(definition, index) {
    if (definition.points && definition.points.length >= 3) {
      const rings = Array.isArray(definition.rings) && definition.rings.length
        ? definition.rings.filter((ring) => Array.isArray(ring) && ring.length >= 3)
        : [definition.points];
      return {
        ...definition,
        rings,
        path: definition.osm ? ringsPath(rings) : organicPath(definition.points),
        bounds: boundsOfPoints(rings[0] || definition.points)
      };
    }
    const random = makeRandom(definition.seed || (7919 + index * 131));
    const count = 24;
    const points = [];
    for (let step = 0; step < count; step += 1) {
      const theta = (step / count) * Math.PI * 2;
      const wobble = 0.86 + random() * 0.2;
      const lx = Math.cos(theta) * Math.max(12, definition.rx || 0) * wobble;
      const ly = Math.sin(theta) * Math.max(12, definition.ry || 0) * wobble;
      points.push({
        x: definition.x + lx * Math.cos(definition.angle || 0) - ly * Math.sin(definition.angle || 0),
        y: definition.y + lx * Math.sin(definition.angle || 0) + ly * Math.cos(definition.angle || 0)
      });
    }
    return { ...definition, points, rings: [points], path: organicPath(points), bounds: boundsOfPoints(points) };
  }

  function createCity(blueprint) {
    const districts = buildDistrictCells(buildDistrictDefs(blueprint));
    const parks = buildParks(blueprint);
    const terrain = buildTerrain(blueprint);
    const boundary = buildBoundary(blueprint);
    const sea = boundary ? null : (blueprint.water && blueprint.water.sea ? blueprint.water.sea : null);
    const rivers = ((blueprint.water && blueprint.water.rivers) || []).map(buildRiver);
    const lakes = ((blueprint.water && blueprint.water.lakes) || [])
      .map((lake, index) => buildLake(lake, index));
    const canals = ((blueprint.water && blueprint.water.canals) || []).slice();

    function outsideBoundary(x, y) {
      if (!boundary) {
        return false;
      }
      if (x < boundary.minX || x > boundary.maxX || y < boundary.minY || y > boundary.maxY) {
        return true;
      }
      return !pointInPolygon(x, y, boundary.points);
    }

    function waterTypeAt(x, y) {
      for (const river of rivers) {
        if (riverDistance(river, x, y) < river.clear) {
          return 1;
        }
      }
      if (boundary) {
        if (outsideBoundary(x, y)) {
          return 2;
        }
      } else if (sea && sea.points && pointInPolygon(x, y, sea.points)) {
        return 2;
      }
      for (const lake of lakes) {
        if (lakeContains(x, y, lake)) {
          return 3;
        }
      }
      return 0;
    }

    function buildRoad(definition) {
      const points = definition.points && definition.points.length >= 2
        ? definition.points.map(clonePoint)
        : [];
      if (points.length < 2) {
        return null;
      }
      let minX = Infinity;
      let maxX = -Infinity;
      let minY = Infinity;
      let maxY = -Infinity;
      for (const p of points) {
        minX = Math.min(minX, p.x);
        maxX = Math.max(maxX, p.x);
        minY = Math.min(minY, p.y);
        maxY = Math.max(maxY, p.y);
      }
      const axis = definition.axis
        || (maxX - minX >= maxY - minY ? 'y' : 'x');
      const rank = Number.isFinite(definition.rank)
        ? definition.rank
        : (definition.cls === 'arterial' ? 1 : definition.cls === 'secondary' ? 2 : 5);
      if (definition.continuous || definition.osm) {
        return {
          cls: definition.cls,
          roadClass: definition.roadClass || definition.cls,
          rank,
          name: definition.name || '',
          axis,
          parts: [points],
          bridges: []
        };
      }
      const sampled = resample(smoothPoints(points, points.length < 12 ? 6 : 3), 14);
      const types = sampled.map((p) => waterTypeAt(p.x, p.y));
      const parts = [];
      const runs = [];
      let current = [];
      let runStart = -1;
      let runType = 0;

      for (let index = 0; index <= sampled.length; index += 1) {
        const type = index < sampled.length ? types[index] : 0;
        if (type > 0) {
          if (current.length > 1) {
            parts.push(current);
          }
          current = [];
          if (runStart < 0) {
            runStart = index;
            runType = type;
          }
          continue;
        }
        if (runStart >= 0) {
          runs.push({ start: runStart, end: index - 1, type: runType });
          runStart = -1;
        }
        if (index < sampled.length) {
          current.push(sampled[index]);
        }
      }
      if (current.length > 1) {
        parts.push(current);
      }

      const cleanParts = parts.filter((part) => partLength(part) > 18);
      const bridges = [];
      if (definition.bridge) {
        for (const run of runs) {
          if (run.type !== 1 && run.type !== 3) {
            continue;
          }
          if (run.start <= 0 || run.end >= sampled.length - 1) {
            continue;
          }
          const tunnel = run.type === 3;
          const suffix = tunnel ? '湖底隧道' : '桥';
          const baseName = definition.bridgeName
            || (definition.name ? `${definition.name}${suffix}` : (tunnel ? '湖底隧道' : '跨江桥'));
          bridges.push({
            a: sampled[run.start - 1],
            b: sampled[run.end + 1],
            name: baseName,
            cls: definition.cls,
            tunnel
          });
        }
      }

      return {
        cls: definition.cls,
        roadClass: definition.roadClass || definition.cls,
        rank,
        name: definition.name || '',
        axis,
        parts: cleanParts,
        bridges
      };
    }

    const localRoads = buildLocalRoads(blueprint);
    const rawRoads = (blueprint.roads || []).concat(localRoads);
    const roads = rawRoads.map(buildRoad).filter(Boolean);
    const bridges = [];
    for (const road of roads) {
      for (const bridge of road.bridges) {
        bridges.push(bridge);
      }
    }

    // 预计算每段道路的 bbox：静态底图重建时按视口裁剪，同等级合并后只 stroke 一次。
    const roadParts = [];
    for (const road of roads) {
      const rank = Number.isFinite(road.rank) ? road.rank : 5;
      for (const part of road.parts) {
        if (!part || part.length < 2) {
          continue;
        }
        const bounds = boundsOfPoints(part);
        if (bounds) {
          roadParts.push({ rank, points: part, bounds });
        }
      }
    }

    function partInfo(part, fraction) {
      const total = partLength(part);
      let target = total * fraction;
      for (let index = 0; index < part.length - 1; index += 1) {
        const a = part[index];
        const b = part[index + 1];
        const length = U.dist(a.x, a.y, b.x, b.y);
        if (target <= length) {
          const t = length > 0 ? target / length : 0;
          return {
            x: U.lerp(a.x, b.x, t),
            y: U.lerp(a.y, b.y, t),
            angle: Math.atan2(b.y - a.y, b.x - a.x),
            length: total
          };
        }
        target -= length;
      }
      const last = part[part.length - 1];
      const prev = part[part.length - 2] || last;
      return {
        x: last.x,
        y: last.y,
        angle: Math.atan2(last.y - prev.y, last.x - prev.x),
        length: total
      };
    }

    function isOpenWater(x, y) {
      if (boundary && outsideBoundary(x, y)) {
        return true;
      }
      if (!boundary && sea && sea.points && pointInPolygon(x, y, sea.points)) {
        return true;
      }
      for (const lake of lakes) {
        if (lakeContains(x, y, lake)) {
          return true;
        }
      }
      return false;
    }

    function buildRoadLabels() {
      const bestByName = new Map();
      for (const road of roads) {
        if (!road.name || !road.axis || road.rank > 2 || !road.parts.length) {
          continue;
        }
        let bestPart = null;
        let bestLength = 0;
        for (const part of road.parts) {
          const length = partLength(part);
          if (length > bestLength) {
            bestLength = length;
            bestPart = part;
          }
        }
        const threshold = road.rank === 0 ? 220 : road.rank === 1 ? 280 : 360;
        if (!bestPart || bestLength < threshold) {
          continue;
        }
        const current = bestByName.get(road.name);
        if (current && (current.rank < road.rank
          || (current.rank === road.rank && current.length >= bestLength))) {
          continue;
        }
        bestByName.set(road.name, { road, part: bestPart, length: bestLength });
      }

      const labels = [];
      for (const entry of bestByName.values()) {
        const info = partInfo(entry.part, 0.45);
        if (isOpenWater(info.x, info.y)) {
          continue;
        }
        labels.push({
          x: info.x,
          y: info.y,
          angle: info.angle,
          text: entry.road.name,
          minZoom: entry.road.rank === 0 ? 0.22 : entry.road.rank === 1 ? 0.38 : 0.6,
          cls: entry.road.cls,
          rank: entry.road.rank,
          kind: 'road',
          priority: entry.road.rank + 1
        });
      }

      for (const bridge of bridges) {
        if (!bridge.name || isOpenWater((bridge.a.x + bridge.b.x) / 2, (bridge.a.y + bridge.b.y) / 2)) {
          continue;
        }
        labels.push({
          x: (bridge.a.x + bridge.b.x) / 2,
          y: (bridge.a.y + bridge.b.y) / 2,
          angle: Math.atan2(bridge.b.y - bridge.a.y, bridge.b.x - bridge.a.x),
          text: bridge.name,
          minZoom: 0.52,
          cls: 'bridge',
          rank: 2,
          kind: 'bridge',
          priority: 2.4
        });
      }

      return labels
        .sort((a, b) => a.priority - b.priority || a.minZoom - b.minZoom)
        .slice(0, 240);
    }

    const roadLabels = buildRoadLabels();

    function selectTrafficRoads() {
      // 全量道路参与拓扑：快速路、主干、次干与立交匝道全部保留，只剔除退化碎段。
      return roads.filter((road) => {
        const rank = Number.isFinite(road.rank) ? road.rank : 5;
        if (rank > 4) {
          return false;
        }
        let length = 0;
        for (const part of road.parts) {
          length += partLength(part);
        }
        return length >= 8;
      });
    }

    const trafficRoads = selectTrafficRoads();

    function makeEdge(points, cls, kind) {
      const filtered = [];
      for (const point of points) {
        const prev = filtered[filtered.length - 1];
        if (!prev || U.dist(prev.x, prev.y, point.x, point.y) > 0.4) {
          filtered.push(point);
        }
      }
      if (filtered.length < 2) {
        return null;
      }
      const cumulative = [0];
      let length = 0;
      for (let index = 1; index < filtered.length; index += 1) {
        length += U.dist(filtered[index - 1].x, filtered[index - 1].y, filtered[index].x, filtered[index].y);
        cumulative.push(length);
      }
      if (length < 8) {
        return null;
      }
      return { points: filtered, cumulative, length, cls, kind, a: -1, b: -1 };
    }

    function partCumulative(part) {
      const cumulative = [0];
      for (let index = 1; index < part.length; index += 1) {
        cumulative[index] = cumulative[index - 1]
          + U.dist(part[index - 1].x, part[index - 1].y, part[index].x, part[index].y);
      }
      return cumulative;
    }

    function pointAtDistance(part, cumulative, target) {
      if (target <= 0) {
        return clonePoint(part[0]);
      }
      const total = cumulative[cumulative.length - 1];
      if (target >= total) {
        return clonePoint(part[part.length - 1]);
      }
      let low = 0;
      let high = cumulative.length - 1;
      while (low + 1 < high) {
        const middle = (low + high) >> 1;
        if (cumulative[middle] <= target) {
          low = middle;
        } else {
          high = middle;
        }
      }
      const span = cumulative[low + 1] - cumulative[low] || 1;
      const t = (target - cumulative[low]) / span;
      return {
        x: U.lerp(part[low].x, part[low + 1].x, t),
        y: U.lerp(part[low].y, part[low + 1].y, t)
      };
    }

    function slicePart(part, cumulative, from, to) {
      const out = [pointAtDistance(part, cumulative, from)];
      for (let index = 1; index < part.length - 1; index += 1) {
        if (cumulative[index] > from + 0.5 && cumulative[index] < to - 0.5) {
          out.push(clonePoint(part[index]));
        }
      }
      out.push(pointAtDistance(part, cumulative, to));
      return out;
    }

    function buildTrafficGraph() {
      const segments = [];
      for (const road of trafficRoads) {
        for (const part of road.parts) {
          const cumulative = partCumulative(part);
          for (let index = 0; index < part.length - 1; index += 1) {
            const a = part[index];
            const b = part[index + 1];
            segments.push({
              id: segments.length,
              part,
              start: cumulative[index],
              a,
              b,
              cls: road.cls,
              minX: Math.min(a.x, b.x),
              maxX: Math.max(a.x, b.x),
              minY: Math.min(a.y, b.y),
              maxY: Math.max(a.y, b.y)
            });
          }
        }
      }

      const CELL = 120;
      const grid = new Map();
      for (const segment of segments) {
        const x0 = Math.floor(segment.minX / CELL);
        const x1 = Math.floor(segment.maxX / CELL);
        const y0 = Math.floor(segment.minY / CELL);
        const y1 = Math.floor(segment.maxY / CELL);
        for (let cx = x0; cx <= x1; cx += 1) {
          for (let cy = y0; cy <= y1; cy += 1) {
            const key = `${cx}:${cy}`;
            let bucket = grid.get(key);
            if (!bucket) {
              bucket = [];
              grid.set(key, bucket);
            }
            bucket.push(segment);
          }
        }
      }

      const hits = new Map();
      const addHit = (part, distance, point) => {
        let list = hits.get(part);
        if (!list) {
          list = [];
          hits.set(part, list);
        }
        list.push({ d: distance, x: point.x, y: point.y });
      };

      const seenPairs = new Set();
      for (const bucket of grid.values()) {
        for (let i = 0; i < bucket.length; i += 1) {
          for (let j = i + 1; j < bucket.length; j += 1) {
            const a = bucket[i];
            const b = bucket[j];
            if (a.part === b.part) {
              continue;
            }
            if (a.maxX < b.minX || b.maxX < a.minX || a.maxY < b.minY || b.maxY < a.minY) {
              continue;
            }
            const key = a.id < b.id ? `${a.id}:${b.id}` : `${b.id}:${a.id}`;
            if (seenPairs.has(key)) {
              continue;
            }
            seenPairs.add(key);
            const hit = segmentIntersection(a.a, a.b, b.a, b.b);
            if (!hit) {
              continue;
            }
            addHit(a.part, a.start + U.dist(a.a.x, a.a.y, hit.x, hit.y), hit);
            addHit(b.part, b.start + U.dist(b.a.x, b.a.y, hit.x, hit.y), hit);
          }
        }
      }

      const nodes = [];
      const nodeKeys = new Map();
      function nodeAt(x, y) {
        const cx = Math.round(x / 4);
        const cy = Math.round(y / 4);
        for (let dx = -2; dx <= 2; dx += 1) {
          for (let dy = -2; dy <= 2; dy += 1) {
            const bucket = nodeKeys.get(`${cx + dx}:${cy + dy}`);
            if (!bucket) {
              continue;
            }
            for (const node of bucket) {
              if (U.dist(node.x, node.y, x, y) < 5.6) {
                return node;
              }
            }
          }
        }
        const node = { id: nodes.length, x, y, links: [] };
        nodes.push(node);
        const key = `${cx}:${cy}`;
        let bucket = nodeKeys.get(key);
        if (!bucket) {
          bucket = [];
          nodeKeys.set(key, bucket);
        }
        bucket.push(node);
        return node;
      }

      const edges = [];
      const connect = (start, end, edge) => {
        edge.a = start.id;
        edge.b = end.id;
        edges.push(edge);
        start.links.push({ edge, from: start, to: end });
        end.links.push({ edge, from: end, to: start });
      };

      for (const road of trafficRoads) {
        for (const part of road.parts) {
          const cumulative = partCumulative(part);
          const total = cumulative[cumulative.length - 1];
          const partHits = (hits.get(part) || []).slice().sort((a, b) => a.d - b.d);
          const cuts = [0];
          for (const hit of partHits) {
            if (hit.d > 4 && hit.d < total - 4 && hit.d - cuts[cuts.length - 1] > 5) {
              cuts.push(hit.d);
            }
          }
          cuts.push(total);
          for (let index = 0; index < cuts.length - 1; index += 1) {
            const from = cuts[index];
            const to = cuts[index + 1];
            if (to - from < 9) {
              continue;
            }
            const points = slicePart(part, cumulative, from, to);
            const start = nodeAt(points[0].x, points[0].y);
            const end = nodeAt(points[points.length - 1].x, points[points.length - 1].y);
            if (start === end) {
              continue;
            }
            const edge = makeEdge(points, road.cls, 'road');
            if (edge) {
              connect(start, end, edge);
            }
          }
        }
      }

      function nearestNode(point, radius) {
        let best = null;
        let bestDist = radius;
        for (const node of nodes) {
          const distance = U.dist(node.x, node.y, point.x, point.y);
          if (distance <= bestDist) {
            best = node;
            bestDist = distance;
          }
        }
        return best;
      }

      for (const bridge of bridges) {
        const start = nearestNode(bridge.a, 26) || nodeAt(bridge.a.x, bridge.a.y);
        const end = nearestNode(bridge.b, 26) || nodeAt(bridge.b.x, bridge.b.y);
        if (start === end) {
          continue;
        }
        const edge = makeEdge([bridge.a, bridge.b], bridge.cls || 'arterial', 'bridge');
        if (edge) {
          connect(start, end, edge);
        }
      }

      return { nodes, edges };
    }

    function buildTraffic() {
      const graph = buildTrafficGraph();
      const edges = graph.edges;
      const nodes = graph.nodes;
      const classConfig = {
        arterial: { spawn: 40, speed: 58, weight: 2.9 },
        secondary: { spawn: 34, speed: 45, weight: 2.05 },
        local: { spawn: 10, speed: 33, weight: 1.3 },
        bridge: { spawn: 0, speed: 50, weight: 2.4 }
      };

      const weighted = new Map();
      for (const edge of edges) {
        const middle = laneAtDistance(edge, edge.length * 0.5);
        let prosperity = 0;
        for (const district of districts) {
          const distance = U.dist(middle.x, middle.y, district.x, district.y);
          prosperity += district.base * Math.max(0, 1 - distance / (district.r * 2.8));
        }
        const lengthFactor = 0.35 + U.clamp(edge.length / 520, 0, 1);
        weighted.set(edge, lengthFactor * (0.4 + U.clamp(prosperity / 52000, 0, 1) * 1.6));
      }

      const pickEdge = (list) => {
        let total = 0;
        for (const edge of list) {
          total += weighted.get(edge);
        }
        let roll = Math.random() * total;
        for (const edge of list) {
          roll -= weighted.get(edge);
          if (roll <= 0) {
            return edge;
          }
        }
        return list[list.length - 1];
      };

      const cars = [];
      for (const cls of ['arterial', 'secondary', 'local']) {
        const pool = edges.filter((edge) => edge.kind === 'road' && edge.cls === cls);
        if (!pool.length) {
          continue;
        }
        for (let index = 0; index < classConfig[cls].spawn; index += 1) {
          const edge = pickEdge(pool);
          const dir = Math.random() < 0.5 ? 1 : -1;
          const car = {
            edge,
            lane: edge,
            dir,
            distance: Math.random() * edge.length,
            speed: classConfig[cls].speed * U.rand(0.82, 1.18),
            laneSide: dir > 0 ? 1 : -1,
            color: U.choice(CAR_COLORS),
            x: 0,
            y: 0,
            angle: 0,
            normalX: 0,
            normalY: 0,
            prevEdge: null,
            targetX: 0,
            targetY: 0,
            targetAge: 0
          };
          updateCarTransform(car);
          assignTarget(car, edges);
          cars.push(car);
        }
      }

      return { nodes, edges, cars, classConfig };
    }

    function buildPois() {
      const items = [];
      const seen = new Set();
      for (const district of districts) {
        const minZoom = 0.16 + U.clamp(1 - district.base / 360000, 0, 1) * 0.02;
        items.push({
          id: district.id,
          label: district.name,
          name: district.name,
          en: district.en || '',
          x: district.x,
          y: district.y,
          align: district.x < W * 0.52 ? 'left' : 'right',
          kind: 'district',
          category: district.category,
          attraction: district.attraction,
          minZoom,
          priority: 1000000 + district.base
        });
        seen.add(district.id);
      }
      for (const landmark of blueprint.landmarks || []) {
        if (seen.has(landmark.id)) {
          continue;
        }
        items.push({
          id: landmark.id,
          label: landmark.name,
          name: landmark.name,
          en: landmark.en || '',
          x: landmark.x,
          y: landmark.y,
          align: landmark.align || (landmark.x < W * 0.52 ? 'left' : 'right'),
          kind: 'landmark',
          category: landmark.category || '城市地标',
          attraction: landmark.attraction || '城市地标与日常出行节点',
          minZoom: 0.42,
          priority: 500000 + (landmark.priority || 0)
        });
        seen.add(landmark.id);
      }
      return items;
    }

    const pois = buildPois();
    const poiById = new Map(pois.map((poi) => [poi.id, poi]));
    const traffic = buildTraffic();

    return {
      blueprint,
      districts,
      parks,
      boundary,
      sea,
      rivers,
      lakes,
      canals,
      roads,
      roadParts,
      bridges,
      roadLabels,
      terrain,
      pois,
      poiById,
      waterTypeAt,
      isOpenWater,
      lanes: traffic.edges,
      trafficNodes: traffic.nodes,
      cars: traffic.cars
    };
  }

  function updateCarTransform(car) {
    const point = laneAtDistance(car.lane, car.distance);
    car.x = point.x;
    car.y = point.y;
    car.angle = car.dir > 0 ? point.angle : point.angle + Math.PI;
    car.normalX = -Math.sin(point.angle);
    car.normalY = Math.cos(point.angle);
  }

  function laneAtDistance(lane, distance) {
    const clamped = U.clamp(distance, 0, lane.length);
    let low = 0;
    let high = lane.cumulative.length - 1;
    while (low + 1 < high) {
      const middle = (low + high) >> 1;
      if (lane.cumulative[middle] <= clamped) {
        low = middle;
      } else {
        high = middle;
      }
    }
    const a = lane.points[low];
    const b = lane.points[Math.min(lane.points.length - 1, low + 1)];
    const segment = lane.cumulative[low + 1] - lane.cumulative[low] || 1;
    const t = (clamped - lane.cumulative[low]) / segment;
    return {
      x: U.lerp(a.x, b.x, t),
      y: U.lerp(a.y, b.y, t),
      angle: Math.atan2(b.y - a.y, b.x - a.x)
    };
  }

  function assignTarget(car, pool) {
    if (!pool || !pool.length) {
      return;
    }
    const edge = U.choice(pool);
    const point = laneAtDistance(edge, edge.length * U.rand(0.3, 0.7));
    car.targetX = point.x;
    car.targetY = point.y;
    car.targetAge = 0;
  }

  function chooseNextLink(node, car) {
    if (!node || !node.links.length) {
      return null;
    }
    let options = node.links.filter((link) => link.edge !== car.edge);
    if (!options.length) {
      options = node.links;
    }
    const points = car.edge.points;
    const last = points[points.length - 1];
    const before = points[Math.max(0, points.length - 2)];
    let hx = last.x - before.x;
    let hy = last.y - before.y;
    if (car.dir < 0) {
      hx = -hx;
      hy = -hy;
    }
    const headingLength = Math.hypot(hx, hy) || 1;
    hx /= headingLength;
    hy /= headingLength;

    const targetX = car.targetX - node.x;
    const targetY = car.targetY - node.y;
    const targetLength = Math.hypot(targetX, targetY) || 1;

    let total = 0;
    const scored = [];
    for (const link of options) {
      const edgePoints = link.edge.points;
      const forward = link.from.id === link.edge.a;
      const a = forward ? edgePoints[0] : edgePoints[edgePoints.length - 1];
      const b = forward ? edgePoints[1] : edgePoints[edgePoints.length - 2];
      const vx = b.x - a.x;
      const vy = b.y - a.y;
      const length = Math.hypot(vx, vy) || 1;
      const ux = vx / length;
      const uy = vy / length;
      const dot = ux * hx + uy * hy;
      const destDot = (ux * targetX + uy * targetY) / targetLength;
      const classWeight = link.edge.kind === 'bridge'
        ? 1.4
        : link.edge.cls === 'arterial'
          ? 2.05
          : link.edge.cls === 'secondary'
            ? 1.5
            : 1;
      const straightFactor = 0.72 + Math.max(0, dot) * 0.5;
      const destinationFactor = 0.6 + Math.max(0, destDot) * 1.35;
      const recencyFactor = link.edge === car.prevEdge ? 0.16 : 1;
      const weight = classWeight * straightFactor * destinationFactor * recencyFactor * (0.75 + Math.random() * 0.5);
      total += weight;
      scored.push({ link, weight });
    }
    let roll = Math.random() * total;
    for (const entry of scored) {
      roll -= entry.weight;
      if (roll <= 0) {
        return entry.link;
      }
    }
    return scored[scored.length - 1].link;
  }

  function updateTraffic(dt) {
    if (!CITY || !Number.isFinite(dt) || dt <= 0) {
      return;
    }
    const nodes = CITY.trafficNodes;
    for (const car of CITY.cars) {
      car.targetAge += dt;
      if (car.targetAge > 55 || U.dist(car.x, car.y, car.targetX, car.targetY) < 165) {
        assignTarget(car, CITY.lanes);
      }
      car.distance += car.dir * car.speed * dt;
      let guard = 0;
      while (guard < 4) {
        guard += 1;
        let arriveNode = null;
        let overflow = 0;
        if (car.dir > 0 && car.distance >= car.edge.length) {
          overflow = car.distance - car.edge.length;
          arriveNode = nodes[car.edge.b];
        } else if (car.dir < 0 && car.distance <= 0) {
          overflow = -car.distance;
          arriveNode = nodes[car.edge.a];
        } else {
          break;
        }

        const link = chooseNextLink(arriveNode, car);
        if (!link) {
          car.dir = -car.dir;
          car.distance = car.dir > 0 ? 0 : car.edge.length;
          break;
        }

        const forward = link.from.id === link.edge.a;
        const previousEdge = car.edge;
        car.edge = link.edge;
        car.lane = link.edge;
        car.prevEdge = previousEdge;
        car.dir = forward ? 1 : -1;
        car.distance = U.clamp(
          forward ? overflow : link.edge.length - overflow,
          0,
          link.edge.length
        );
        car.laneSide = car.dir > 0 ? 1 : -1;
      }
      updateCarTransform(car);
    }
  }

  function drawCar(ctx, car, zoom) {
    const scale = 1 / zoom;
    const detailScale = U.clamp(0.72 + (zoom - 0.85) * 0.35, 0.72, 1.15);
    const offset = car.laneSide * 1.6 * detailScale * scale;
    const x = car.x + car.normalX * offset;
    const y = car.y + car.normalY * offset;

    if (zoom < 0.85) {
      ctx.fillStyle = car.color;
      ctx.globalAlpha = 0.92;
      ctx.beginPath();
      ctx.arc(x, y, 1.5 * scale, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
      return;
    }

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(car.angle);
    ctx.scale(scale * detailScale, scale * detailScale);

    ctx.fillStyle = 'rgba(36, 32, 25, 0.18)';
    U.roundedRectPath(ctx, -5.7, -3.1, 12.4, 6.7, 2.7);
    ctx.fill();

    ctx.fillStyle = '#2A2D30';
    for (const wheelX of [-4.2, 2.5]) {
      U.roundedRectPath(ctx, wheelX, -3.6, 2, 1.3, 0.6);
      ctx.fill();
      U.roundedRectPath(ctx, wheelX, 2.3, 2, 1.3, 0.6);
      ctx.fill();
    }

    ctx.fillStyle = car.color;
    ctx.strokeStyle = 'rgba(47, 43, 36, 0.42)';
    ctx.lineWidth = 0.75;
    U.roundedRectPath(ctx, -6, -3.1, 12, 6.2, 2.6);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = 'rgba(38, 48, 55, 0.55)';
    U.roundedRectPath(ctx, -2.1, -2.4, 5.3, 4.8, 1.7);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.38)';
    ctx.lineWidth = 0.55;
    ctx.beginPath();
    ctx.moveTo(0.8, -2.3);
    ctx.lineTo(0.8, 2.3);
    ctx.stroke();

    ctx.fillStyle = car.color;
    U.roundedRectPath(ctx, -0.9, -1.7, 3.4, 3.4, 1.1);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.24)';
    ctx.lineWidth = 0.45;
    ctx.stroke();

    ctx.fillStyle = 'rgba(255, 236, 171, 0.95)';
    U.roundedRectPath(ctx, 4.9, -2.5, 1.2, 1.3, 0.4);
    ctx.fill();
    U.roundedRectPath(ctx, 4.9, 1.2, 1.2, 1.3, 0.4);
    ctx.fill();
    ctx.fillStyle = 'rgba(184, 62, 52, 0.8)';
    ctx.fillRect(-6.2, -2.5, 0.8, 1.2);
    ctx.fillRect(-6.2, 1.3, 0.8, 1.2);
    ctx.restore();
  }

  function drawTraffic(ctx, zoom, camera, viewport) {
    if (!CITY || zoom < 0.13) {
      return;
    }
    let minX = -Infinity;
    let maxX = Infinity;
    let minY = -Infinity;
    let maxY = Infinity;
    if (camera && viewport) {
      const pad = 36 / zoom;
      minX = camera.x - viewport.width / (2 * zoom) - pad;
      maxX = camera.x + viewport.width / (2 * zoom) + pad;
      minY = camera.y - viewport.height / (2 * zoom) - pad;
      maxY = camera.y + viewport.height / (2 * zoom) + pad;
    }
    ctx.save();
    for (const car of CITY.cars) {
      if (car.x < minX || car.x > maxX || car.y < minY || car.y > maxY) {
        continue;
      }
      drawCar(ctx, car, zoom);
    }
    ctx.restore();
  }

  function getTrafficSnapshot() {
    if (!CITY) {
      return [];
    }
    return CITY.cars.slice(0, 12).map((car) => ({
      x: Number(car.x.toFixed(2)),
      y: Number(car.y.toFixed(2)),
      distance: Number(car.distance.toFixed(2)),
      cls: car.lane.cls,
      kind: car.lane.kind
    }));
  }

  function drawDistrictWashes(ctx, zoom, selectedPoiId) {
    const scale = 1 / zoom;
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.setLineDash([4 * scale, 5.5 * scale]);
    for (const district of CITY.districts) {
      if (!district.cell) {
        continue;
      }
      const selected = selectedPoiId === district.id;
      ctx.fillStyle = U.hexToRgba(district.color, selected ? 0.1 : 0.032);
      ctx.fill(district.cell.path);
      ctx.strokeStyle = selected
        ? U.hexToRgba(district.color, 0.48)
        : 'rgba(112, 122, 116, 0.2)';
      ctx.lineWidth = (selected ? 1.15 : 0.7) * scale;
      ctx.stroke(district.cell.path);
    }
    ctx.setLineDash([]);
    ctx.restore();
  }

  function drawTerrain(ctx) {
    for (const zone of CITY.terrain) {
      ctx.save();
      ctx.translate(zone.x, zone.y);
      ctx.rotate(zone.angle);
      ctx.scale(1, zone.ry / zone.rx);
      const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, zone.rx);
      gradient.addColorStop(0, 'rgba(139, 164, 139, 0.17)');
      gradient.addColorStop(0.45, 'rgba(151, 174, 150, 0.1)');
      gradient.addColorStop(0.78, 'rgba(164, 184, 162, 0.035)');
      gradient.addColorStop(1, 'rgba(164, 184, 162, 0)');
      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.arc(0, 0, zone.rx, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  function drawPark(ctx, park) {
    ctx.save();
    if (park.w && park.angle) {
      ctx.translate(park.x, park.y);
      ctx.rotate(park.angle);
      ctx.translate(-park.x, -park.y);
    }
    ctx.fillStyle = park.osm ? 'rgba(150, 176, 148, 0.17)' : 'rgba(159, 183, 151, 0.2)';
    ctx.fill(park.path, park.rings && park.rings.length > 1 ? 'evenodd' : 'nonzero');
    ctx.restore();
  }

  // OSM 绿地合并为一条路径，一次填充；孔洞用 evenodd 挖空。
  function drawParks(ctx, view) {
    const merged = new Path2D();
    let mergedUsed = false;
    for (const park of CITY.parks) {
      const bounds = park.bounds || (park.w
        ? { minX: park.x - park.w / 2, maxX: park.x + park.w / 2, minY: park.y - park.h / 2, maxY: park.y + park.h / 2 }
        : null);
      if (!boundsHit(bounds, view)) {
        continue;
      }
      if (Array.isArray(park.rings) && park.rings.length) {
        mergedUsed = appendRings(merged, park.rings) || mergedUsed;
      } else {
        drawPark(ctx, park);
      }
    }
    if (mergedUsed) {
      ctx.fillStyle = 'rgba(150, 176, 148, 0.17)';
      ctx.fill(merged, 'evenodd');
    }
  }

  function drawSea(ctx) {
    if (!CITY.sea || !CITY.sea.points) {
      return;
    }
    const path = new Path2D();
    path.moveTo(CITY.sea.points[0].x, CITY.sea.points[0].y);
    for (let index = 1; index < CITY.sea.points.length; index += 1) {
      path.lineTo(CITY.sea.points[index].x, CITY.sea.points[index].y);
    }
    path.closePath();
    ctx.fillStyle = 'rgba(203, 224, 238, 0.9)';
    ctx.fill(path);
  }

  function drawBoundaryBase(ctx, zoom) {
    const boundary = CITY.boundary;
    if (!boundary) {
      return;
    }
    ctx.save();
    ctx.fillStyle = '#EFF1F0';
    ctx.fill(boundary.path);

    const mask = new Path2D();
    mask.rect(0, 0, W, H);
    mask.addPath(boundary.path);
    ctx.fillStyle = CONFIG.background;
    ctx.fill(mask, 'evenodd');

    const scale = 1 / zoom;
    ctx.lineJoin = 'round';
    ctx.setLineDash([6 * scale, 8 * scale]);
    ctx.strokeStyle = 'rgba(118, 131, 124, 0.3)';
    ctx.lineWidth = 0.9 * scale;
    ctx.stroke(boundary.path);
    ctx.setLineDash([]);
    ctx.restore();
  }

  function drawRivers(ctx, zoom, view) {
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const scale = 1 / zoom;
    const minor = new Path2D();
    const major = new Path2D();
    let hasMinor = false;
    let hasMajor = false;
    for (const river of CITY.rivers) {
      const kind = river.kind === undefined ? 1 : river.kind;
      if (kind === 0 || !boundsHit(river.bounds, view)) {
        continue;
      }
      if (kind === 2) {
        hasMajor = appendPolyline(major, river.points) || hasMajor;
      } else {
        hasMinor = appendPolyline(minor, river.points) || hasMinor;
      }
    }
    const lift = U.clamp(0.82 + zoom * 0.26, 0.82, 1.32);
    if (hasMinor) {
      ctx.strokeStyle = 'rgba(131, 171, 199, 0.48)';
      ctx.lineWidth = 1.0 * lift * scale;
      ctx.stroke(minor);
    }
    if (hasMajor) {
      ctx.strokeStyle = 'rgba(114, 158, 190, 0.58)';
      ctx.lineWidth = 1.9 * lift * scale;
      ctx.stroke(major);
    }
    ctx.restore();
  }

  function drawCanals(ctx, zoom, view) {
    if (CITY.canals.length === 0 || zoom < 0.28) {
      return;
    }
    const path = new Path2D();
    let used = false;
    for (const canal of CITY.canals) {
      const points = canal.points || [];
      if (points.length < 2) {
        continue;
      }
      const bounds = canal.bounds || boundsOfPoints(points);
      if (!boundsHit(bounds, view)) {
        continue;
      }
      used = appendPolyline(path, points) || used;
    }
    if (!used) {
      return;
    }
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const scale = 1 / zoom;
    const lift = U.clamp(0.8 + zoom * 0.24, 0.8, 1.25);
    ctx.strokeStyle = 'rgba(143, 181, 207, 0.42)';
    ctx.lineWidth = 0.68 * lift * scale;
    ctx.stroke(path);
    ctx.restore();
  }

  function drawLakes(ctx, view) {
    const path = new Path2D();
    let used = false;
    for (const lake of CITY.lakes) {
      if (!boundsHit(lake.bounds, view)) {
        continue;
      }
      if (Array.isArray(lake.rings) && lake.rings.length) {
        used = appendRings(path, lake.rings) || used;
      } else if (lake.points && lake.points.length >= 3) {
        used = appendRings(path, [lake.points]) || used;
      } else {
        ctx.save();
        ctx.beginPath();
        ctx.ellipse(lake.x, lake.y, lake.rx, lake.ry, lake.angle, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(203, 224, 238, 0.94)';
        ctx.fill();
        ctx.restore();
      }
    }
    if (used) {
      ctx.fillStyle = 'rgba(203, 224, 238, 0.94)';
      ctx.fill(path, 'evenodd');
    }
  }

  function drawWaterLabel(ctx, zoom) {
    const labels = CITY.blueprint.waterLabels || [];
    if (labels.length === 0) {
      return;
    }
    const scale = 1 / zoom;
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const label of labels) {
      if (zoom < (label.small ? 0.42 : 0.2)) {
        continue;
      }
      ctx.save();
      ctx.translate(label.x, label.y);
      ctx.rotate(label.angle || 0);
      const size = label.small ? 8.6 : 10;
      ctx.font = `600 ${Math.round(size * scale)}px ${FONT_UI}`;
      ctx.fillStyle = label.small
        ? 'rgba(47, 101, 116, 0.26)'
        : 'rgba(47, 101, 116, 0.31)';
      ctx.fillText(label.text, 0, 0);
      ctx.restore();
    }
    ctx.restore();
  }

  function drawRoads(ctx, zoom, view) {
    const scale = 1 / zoom;
    const paths = {};
    for (const part of CITY.roadParts) {
      if (!boundsHit(part.bounds, view)) {
        continue;
      }
      const path = paths[part.rank] || (paths[part.rank] = new Path2D());
      appendPolyline(path, part.points);
    }
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const rank of ROAD_RANK_DRAW_ORDER) {
      const path = paths[rank];
      const style = ROAD_RANK_STYLE[rank];
      if (!path || !style) {
        continue;
      }
      const alpha = U.clamp((zoom - style.minZoom) / style.fade, 0, 1);
      if (alpha <= 0.001) {
        continue;
      }
      if (style.casing) {
        ctx.globalAlpha = alpha;
        ctx.strokeStyle = style.casing;
        ctx.lineWidth = (style.width + style.casingWidth) * scale;
        ctx.stroke(path);
      }
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = style.color;
      ctx.lineWidth = style.width * scale;
      ctx.stroke(path);
    }
    ctx.globalAlpha = 1;
    ctx.restore();
  }

  function drawBridge(ctx, bridge, zoom) {
    const dx = bridge.b.x - bridge.a.x;
    const dy = bridge.b.y - bridge.a.y;
    const length = Math.hypot(dx, dy);
    if (length < 24) {
      return;
    }
    const scale = 1 / zoom;
    const deck = 9.6 * scale;
    const angle = Math.atan2(dy, dx);

    ctx.save();
    ctx.translate(bridge.a.x, bridge.a.y);
    ctx.rotate(angle);

    ctx.fillStyle = 'rgba(102, 96, 84, 0.28)';
    for (const t of [0.24, 0.5, 0.76]) {
      const pierX = length * t;
      ctx.fillRect(pierX - 1.7 * scale, -deck * 0.8, 3.4 * scale, deck * 1.6);
    }

    ctx.fillStyle = '#FBF8F0';
    ctx.strokeStyle = 'rgba(120, 111, 96, 0.42)';
    ctx.lineWidth = 1.1 * scale;
    ctx.beginPath();
    ctx.rect(0, -deck / 2, length, deck);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = 'rgba(58, 54, 47, 0.32)';
    ctx.lineWidth = 0.9 * scale;
    for (const side of [-1, 1]) {
      const railY = side * (deck / 2 - 1.1 * scale);
      ctx.beginPath();
      ctx.moveTo(2 * scale, railY);
      ctx.lineTo(length - 2 * scale, railY);
      ctx.stroke();
    }

    ctx.fillStyle = 'rgba(120, 111, 96, 0.34)';
    for (const end of [0, length]) {
      ctx.fillRect(end - 2.6 * scale, -deck * 0.72, 5.2 * scale, deck * 1.44);
    }
    ctx.restore();
  }

  function drawTunnel(ctx, tunnel, zoom) {
    const dx = tunnel.b.x - tunnel.a.x;
    const dy = tunnel.b.y - tunnel.a.y;
    const length = Math.hypot(dx, dy);
    if (length < 24) {
      return;
    }
    const scale = 1 / zoom;
    const angle = Math.atan2(dy, dx);
    ctx.save();
    ctx.translate(tunnel.a.x, tunnel.a.y);
    ctx.rotate(angle);
    ctx.lineCap = 'butt';
    ctx.strokeStyle = 'rgba(84, 96, 99, 0.24)';
    ctx.lineWidth = 7.6 * scale;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(length, 0);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(246, 244, 236, 0.82)';
    ctx.lineWidth = 1.4 * scale;
    ctx.setLineDash([5 * scale, 4 * scale]);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(96, 104, 102, 0.32)';
    for (const end of [0, length]) {
      ctx.fillRect(end - 2 * scale, -4.4 * scale, 4 * scale, 8.8 * scale);
    }
    ctx.restore();
  }

  function drawBridges(ctx, zoom) {
    for (const bridge of CITY.bridges) {
      if (bridge.tunnel) {
        drawTunnel(ctx, bridge, zoom);
      } else {
        drawBridge(ctx, bridge, zoom);
      }
    }
  }

  function drawStaticLayers(ctx, zoom, selectedPoiId, view) {
    if (!CITY) {
      return;
    }
    const area = view || { minX: 0, minY: 0, maxX: W, maxY: H };
    ctx.save();
    ctx.fillStyle = CONFIG.background;
    ctx.fillRect(area.minX, area.minY, Math.max(1, area.maxX - area.minX), Math.max(1, area.maxY - area.minY));
    if (CITY.boundary) {
      drawBoundaryBase(ctx, zoom);
      ctx.save();
      ctx.clip(CITY.boundary.path);
    }
    drawTerrain(ctx);
    drawParks(ctx, view);
    if (!CITY.boundary) {
      drawSea(ctx);
    }
    drawLakes(ctx, view);
    drawRivers(ctx, zoom, view);
    drawCanals(ctx, zoom, view);
    drawDistrictWashes(ctx, zoom, selectedPoiId);
    drawRoads(ctx, zoom, view);
    drawWaterLabel(ctx, zoom);
    if (CITY.boundary) {
      ctx.restore();
    }
    ctx.restore();
  }

  function draw(ctx, zoom, selectedPoiId) {
    drawStaticLayers(ctx, zoom, selectedPoiId, null);
  }

  function staticViewBounds(camera, viewport, padCss) {
    const padWorld = (padCss || 0) / camera.zoom;
    return {
      minX: camera.x - viewport.width / (2 * camera.zoom) - padWorld,
      maxX: camera.x + viewport.width / (2 * camera.zoom) + padWorld,
      minY: camera.y - viewport.height / (2 * camera.zoom) - padWorld,
      maxY: camera.y + viewport.height / (2 * camera.zoom) + padWorld
    };
  }

  function buildStaticCache(snapshot) {
    const camera = snapshot.camera;
    const viewport = snapshot.viewport;
    const dpr = snapshot.dpr || 1;
    const padCss = Math.round(Math.max(viewport.width, viewport.height) * CACHE_PAD_RATIO);
    const cssW = Math.max(1, Math.ceil(viewport.width + padCss * 2));
    const cssH = Math.max(1, Math.ceil(viewport.height + padCss * 2));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.ceil(cssW * dpr));
    canvas.height = Math.max(1, Math.ceil(cssH * dpr));
    const c = canvas.getContext('2d');
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.translate(cssW / 2, cssH / 2);
    c.scale(camera.zoom, camera.zoom);
    c.translate(-camera.x, -camera.y);
    drawStaticLayers(c, camera.zoom, snapshot.selectedPoiId, staticViewBounds(camera, viewport, padCss));
    return {
      canvas,
      cssW,
      cssH,
      dpr,
      zoom: camera.zoom,
      camX: camera.x,
      camY: camera.y,
      viewWidth: viewport.width,
      viewHeight: viewport.height,
      selectedPoiId: snapshot.selectedPoiId || null
    };
  }

  function staticCacheRect(cache, camera, viewport) {
    const scale = camera.zoom / cache.zoom;
    const width = cache.cssW * scale;
    const height = cache.cssH * scale;
    return {
      x: (cache.camX - camera.x) * camera.zoom + viewport.width / 2 - width / 2,
      y: (cache.camY - camera.y) * camera.zoom + viewport.height / 2 - height / 2,
      width,
      height
    };
  }

  function blitStaticCache(ctx, cache, camera, viewport) {
    const rect = staticCacheRect(cache, camera, viewport);
    if (Math.abs(camera.zoom / cache.zoom - 1) < 1e-6) {
      rect.x = Math.round(rect.x);
      rect.y = Math.round(rect.y);
    }
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(cache.canvas, rect.x, rect.y, rect.width, rect.height);
    ctx.restore();
  }

  function cancelStaticRebuild() {
    if (STATIC_CACHE.timer) {
      clearTimeout(STATIC_CACHE.timer);
      STATIC_CACHE.timer = 0;
    }
  }

  function scheduleStaticRebuild(snapshot) {
    STATIC_CACHE.pending = snapshot;
    cancelStaticRebuild();
    STATIC_CACHE.timer = setTimeout(() => {
      STATIC_CACHE.timer = 0;
      const pending = STATIC_CACHE.pending;
      STATIC_CACHE.pending = null;
      if (pending && CITY) {
        STATIC_CACHE.current = buildStaticCache(pending);
      }
    }, CACHE_REBUILD_DELAY);
  }

  function invalidateStaticCache() {
    cancelStaticRebuild();
    STATIC_CACHE.current = null;
    STATIC_CACHE.pending = null;
  }

  // 底图缓存直接在屏幕空间贴图：平移时只做 drawImage，不再重绘路网。
  function drawBase(ctx, camera, viewport, dpr, selectedPoiId) {
    if (!CITY || !camera || !viewport) {
      return;
    }
    const snapshot = {
      camera: { x: camera.x, y: camera.y, zoom: camera.zoom },
      viewport: { width: viewport.width, height: viewport.height },
      dpr: dpr || 1,
      selectedPoiId: selectedPoiId || null
    };
    const cache = STATIC_CACHE.current;
    const sameFrame = cache && cache.dpr === snapshot.dpr
      && cache.viewWidth === viewport.width
      && cache.viewHeight === viewport.height
      && (cache.selectedPoiId || null) === snapshot.selectedPoiId;
    if (!sameFrame) {
      cancelStaticRebuild();
      STATIC_CACHE.current = buildStaticCache(snapshot);
      STATIC_CACHE.pending = null;
      blitStaticCache(ctx, STATIC_CACHE.current, camera, viewport);
      return;
    }
    const rect = staticCacheRect(cache, camera, viewport);
    const covered = rect.x <= 0.5 && rect.y <= 0.5
      && rect.x + rect.width >= viewport.width - 0.5
      && rect.y + rect.height >= viewport.height - 0.5;
    if (!covered) {
      cancelStaticRebuild();
      STATIC_CACHE.current = buildStaticCache(snapshot);
      STATIC_CACHE.pending = null;
      blitStaticCache(ctx, STATIC_CACHE.current, camera, viewport);
      return;
    }
    blitStaticCache(ctx, cache, camera, viewport);
    if (Math.abs(cache.zoom - camera.zoom) > CACHE_ZOOM_EPSILON) {
      scheduleStaticRebuild(snapshot);
    }
  }

  function poiLabelLayout(poi, point, zoom) {
    const compact = poi.kind === 'district' && zoom < 0.42;
    const fontSize = compact ? 8.4 : (poi.kind === 'district' ? 10.8 : 10);
    const width = poi.label.length * fontSize + 10;
    const markHalfH = poi.kind === 'district' ? 5.2 : 3.9;
    const markHalfW = markHalfH * 0.72;
    const markY = point.y - 3;
    let textX;
    let markX;
    if (poi.align === 'right') {
      textX = point.x - 13;
      markX = textX - width - 9;
    } else {
      textX = point.x + 13;
      markX = point.x;
    }
    const textLeft = poi.align === 'right' ? textX - width : textX;
    const textRight = poi.align === 'right' ? textX : textX + width;
    return {
      compact,
      fontSize,
      width,
      textX,
      markX,
      markY,
      markHalfW,
      markHalfH,
      rect: {
        left: Math.min(textLeft, markX - markHalfW - 2),
        right: Math.max(textRight, markX + markHalfW + 2),
        top: Math.min(point.y - 13, markY - markHalfH - 2),
        bottom: Math.max(point.y + 8, markY + markHalfH + 2)
      }
    };
  }

  function poiMarkAlpha(poi, zoom) {
    const fade = poi.kind === 'district' ? 0.06 : 0.1;
    return U.clamp((zoom - poi.minZoom) / fade, 0, 1);
  }

  // 实心菱形标点：镇街略大略深，地标精致，均随缩放淡入。
  function drawPoiDiamond(ctx, x, y, halfW, halfH, color, alpha) {
    if (alpha <= 0.01) {
      return;
    }
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x, y - halfH);
    ctx.lineTo(x + halfW, y);
    ctx.lineTo(x, y + halfH);
    ctx.lineTo(x - halfW, y);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function textBounds(x, y, angle, width, height) {
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const halfW = width / 2;
    const halfH = height / 2;
    const corners = [
      { x: -halfW, y: -halfH },
      { x: halfW, y: -halfH },
      { x: halfW, y: halfH },
      { x: -halfW, y: halfH }
    ].map((corner) => ({
      x: x + corner.x * cos - corner.y * sin,
      y: y + corner.x * sin + corner.y * cos
    }));
    return {
      left: Math.min(...corners.map((corner) => corner.x)),
      right: Math.max(...corners.map((corner) => corner.x)),
      top: Math.min(...corners.map((corner) => corner.y)),
      bottom: Math.max(...corners.map((corner) => corner.y))
    };
  }

  function overlaps(a, b, padding) {
    const pad = padding || 0;
    return !(
      a.right + pad < b.left
      || a.left - pad > b.right
      || a.bottom + pad < b.top
      || a.top - pad > b.bottom
    );
  }

  function readableAngle(angle) {
    let next = angle;
    if (next > Math.PI / 2) {
      next -= Math.PI;
    } else if (next < -Math.PI / 2) {
      next += Math.PI;
    }
    return next;
  }

  function drawRoadLabels(ctx, camera, viewport, occupied) {
    const zoom = camera.zoom;
    const project = (x, y) => ({
      x: (x - camera.x) * zoom + viewport.width / 2,
      y: (y - camera.y) * zoom + viewport.height / 2
    });
    const labels = CITY.roadLabels
      .filter((label) => zoom >= label.minZoom)
      .sort((a, b) => a.priority - b.priority || a.minZoom - b.minZoom);

    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';

    for (const label of labels) {
      const point = project(label.x, label.y);
      if (
        point.x < -80 || point.x > viewport.width + 80
        || point.y < -80 || point.y > viewport.height + 80
      ) {
        continue;
      }
      const angle = readableAngle(label.angle);
      const fontSize = label.kind === 'bridge'
        ? 7.6
        : label.rank === 0
          ? 8.2
          : label.rank === 1
            ? 7.9
            : 7.2;
      const width = label.text.length * fontSize + 9;
      const bounds = textBounds(point.x, point.y, angle, width, fontSize + 6);
      if (occupied.some((rect) => overlaps(bounds, rect, 3))) {
        continue;
      }
      occupied.push(bounds);

      ctx.save();
      ctx.translate(point.x, point.y);
      ctx.rotate(angle);
      ctx.font = `600 ${fontSize}px ${FONT_UI}`;
      ctx.strokeStyle = 'rgba(241, 243, 242, 0.94)';
      ctx.lineWidth = 2.4;
      ctx.strokeText(label.text, 0, 0);
      ctx.fillStyle = label.kind === 'bridge'
        ? 'rgba(83, 97, 97, 0.5)'
        : label.rank === 0
          ? 'rgba(114, 106, 91, 0.5)'
          : 'rgba(112, 109, 101, 0.42)';
      ctx.fillText(label.text, 0, 0);
      ctx.restore();
    }
    ctx.restore();
  }

  function drawLabels(ctx, camera, viewport, populationLabels, selectedPoiId) {
    if (!CITY) {
      return;
    }
    const zoom = camera.zoom;
    const project = (x, y) => ({
      x: (x - camera.x) * zoom + viewport.width / 2,
      y: (y - camera.y) * zoom + viewport.height / 2
    });
    const occupied = [];
    const visible = [];
    const pois = CITY.pois
      .filter((poi) => zoom >= poi.minZoom)
      .sort((a, b) => b.priority - a.priority);

    for (const poi of pois) {
      const point = project(poi.x, poi.y);
      if (
        point.x < -20 || point.x > viewport.width + 20
        || point.y < -20 || point.y > viewport.height + 20
      ) {
        continue;
      }
      const layout = poiLabelLayout(poi, point, zoom);
      if (
        layout.compact && selectedPoiId !== poi.id
        && occupied.some((item) => overlaps(layout.rect, item, 2))
      ) {
        continue;
      }
      visible.push({ poi, point, layout });
      occupied.push(layout.rect);
    }

    drawRoadLabels(ctx, camera, viewport, occupied);

    ctx.save();
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';

    for (const item of visible) {
      const { poi, point, layout } = item;
      const selected = selectedPoiId === poi.id;
      const alpha = poiMarkAlpha(poi, zoom);
      const markScale = selected ? 1.16 : 1;
      const markColor = selected
        ? '#1E242B'
        : (poi.kind === 'district' ? '#3B4D5E' : '#46576A');

      drawPoiDiamond(
        ctx,
        layout.markX,
        layout.markY,
        layout.markHalfW * markScale,
        layout.markHalfH * markScale,
        markColor,
        alpha * (poi.kind === 'district' ? 0.94 : 0.88)
      );

      ctx.globalAlpha = alpha;
      ctx.textAlign = poi.align;
      ctx.font = `${selected ? 700 : 600} ${layout.fontSize}px ${FONT_UI}`;
      ctx.strokeStyle = 'rgba(250, 251, 250, 0.96)';
      ctx.lineWidth = 3.4;
      ctx.strokeText(poi.label, layout.textX, point.y - 3);
      ctx.fillStyle = selected
        ? 'rgba(26, 26, 26, 0.85)'
        : (poi.kind === 'district'
          ? 'rgba(68, 76, 84, 0.62)'
          : 'rgba(78, 83, 88, 0.56)');
      ctx.fillText(poi.label, layout.textX, point.y - 3);
    }
    ctx.globalAlpha = 1;
    ctx.restore();
    void populationLabels;
  }

  function hitPoi(camera, viewport, screenX, screenY) {
    if (!CITY) {
      return null;
    }
    const zoom = camera.zoom;
    let best = null;
    let bestScore = Infinity;
    const pois = CITY.pois
      .filter((poi) => zoom >= poi.minZoom)
      .sort((a, b) => b.priority - a.priority);
    for (const poi of pois) {
      const x = (poi.x - camera.x) * zoom + viewport.width / 2;
      const y = (poi.y - camera.y) * zoom + viewport.height / 2;
      const layout = poiLabelLayout(poi, { x, y }, zoom);
      const markerDistance = Math.hypot(screenX - layout.markX, screenY - layout.markY);
      const markRadius = poi.kind === 'district' ? 17 : 14;
      const inLabel = screenX >= layout.rect.left && screenX <= layout.rect.right
        && screenY >= layout.rect.top && screenY <= layout.rect.bottom;
      let score = Infinity;
      if (markerDistance <= markRadius) {
        score = markerDistance;
      } else if (inLabel) {
        score = 18 + Math.abs(screenY - y);
      }
      if (score < bestScore) {
        bestScore = score;
        best = poi;
      }
    }
    return best;
  }

  function hitDistrict(x, y) {
    if (!CITY) {
      return null;
    }
    if (CITY.boundary && !pointInPolygon(x, y, CITY.boundary.points)) {
      return null;
    }
    let best = null;
    let bestDistance = Infinity;
    for (const district of CITY.districts) {
      const distance = U.dist(x, y, district.x, district.y);
      if (distance < bestDistance) {
        bestDistance = distance;
        best = district;
      }
    }
    return best ? (CITY.poiById.get(best.id) || null) : null;
  }

  function activate(blueprint) {
    CITY = createCity(blueprint);
    invalidateStaticCache();
    window.Metro.DISTRICTS = CITY.districts;
    return CITY;
  }

  function useBuiltin(id) {
    const blueprint = window.Metro.MapData && window.Metro.MapData.BUILTINS
      ? window.Metro.MapData.BUILTINS[id]
      : null;
    if (!blueprint) {
      throw new Error('未知地图蓝本');
    }
    activate(blueprint);
    return CITY.blueprint;
  }

  function importMap(raw) {
    if (!window.Metro.MapData) {
      throw new Error('地图模块不可用');
    }
    const blueprint = window.Metro.MapData.parse(raw);
    activate(blueprint);
    return blueprint;
  }

  function applyMapState(state) {
    if (state && state.custom && state.data && window.Metro.MapData) {
      const blueprint = window.Metro.MapData.normalize(state.data, true);
      activate(blueprint);
      return blueprint;
    }
    const id = state && state.id ? state.id : 'dongguan';
    if (window.Metro.MapData && window.Metro.MapData.BUILTINS[id]) {
      return useBuiltin(id);
    }
    return useBuiltin('dongguan');
  }

  function getMapState() {
    const blueprint = CITY.blueprint;
    const custom = blueprint.source === 'import';
    return {
      id: blueprint.id,
      name: blueprint.name,
      custom,
      data: custom ? blueprint : null
    };
  }

  const initial = (window.Metro.MapData && window.Metro.MapData.BUILTINS.dongguan)
    || (window.Metro.MapData && window.Metro.MapData.BUILTINS.qingwan);
  activate(initial);

  window.Metro.CityMap = {
    draw,
    drawBase,
    invalidateStaticCache,
    drawLabels,
    drawTraffic,
    updateTraffic,
    getTrafficSnapshot,
    hitPoi,
    hitDistrict,
    get POIS() { return CITY.pois; },
    get LANDMARKS() { return CITY.blueprint.landmarks || []; },
    get DISTRICTS() { return CITY.districts; },
    get ROAD_LABELS() { return CITY.roadLabels; },
    get blueprint() { return CITY.blueprint; },
    getPoi(id) {
      return CITY.poiById.get(id) || null;
    },
    useBuiltin,
    importMap,
    applyMapState,
    getMapState,
    stats: {
      get arterial() { return CITY.roads.filter((road) => road.cls === 'arterial').length; },
      get secondary() { return CITY.roads.filter((road) => road.cls === 'secondary').length; },
      get local() { return CITY.roads.filter((road) => road.cls === 'local').length; },
      get bridges() { return CITY.bridges.length; },
      get roadLabels() { return CITY.roadLabels.length; },
      get trafficLanes() { return CITY.lanes.length; },
      get trafficRoadLanes() { return CITY.lanes.filter((lane) => lane.kind === 'road').length; },
      get trafficNodes() { return CITY.trafficNodes.length; },
      get trafficBridgeLanes() { return CITY.lanes.filter((lane) => lane.kind === 'bridge').length; },
      get trafficCars() { return CITY.cars.length; },
      get trafficMix() {
        const mix = { arterial: 0, secondary: 0, local: 0, bridge: 0 };
        for (const car of CITY.cars) {
          const key = car.edge.kind === 'bridge' ? 'bridge' : car.edge.cls;
          if (mix[key] !== undefined) {
            mix[key] += 1;
          }
        }
        return mix;
      },
      get districts() { return CITY.districts.length; },
      get pois() { return CITY.pois.length; }
    }
  };
})();
