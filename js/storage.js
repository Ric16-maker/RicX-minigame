(function () {
  'use strict';

  const { CONFIG, WORLD, GRADES, LINE_DEFS, LINE_PALETTE, TRAIN_MODELS } = window.Metro;
  const VERSION = 6;
  const SAVE_KEY = 'qingwan-metro-save-v2';
  const LEGACY_KEY = 'qingwan-metro-save-v1';
  const LEGACY_WORLD = { width: 2600, height: 1600 };
  const WORLD_SHIFT_X = 400;
  const WORLD_SHIFT_Y = 300;
  const gradeSet = new Set(GRADES);

  function finite(value, fallback) {
    return Number.isFinite(value) ? value : fallback;
  }

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  function safeColor(raw, fallback) {
    return typeof raw === 'string' && /^#[0-9a-f]{6}$/i.test(raw) ? raw : fallback;
  }

  function legacyGrade(shape) {
    if (shape === 'triangle') {
      return 'medium';
    }
    if (shape === 'square') {
      return 'large';
    }
    return 'small';
  }

  function defaultLineDef(id) {
    const known = LINE_DEFS.find((line) => line.id === id);
    if (known) {
      return { ...known };
    }
    const palette = LINE_PALETTE[id % LINE_PALETTE.length];
    return {
      id,
      name: palette ? palette.name : `线路${id + 1}`,
      color: palette ? palette.color : '#5E6B70'
    };
  }

  function currentMapState() {
    if (window.Metro.CityMap && window.Metro.CityMap.getMapState) {
      return window.Metro.CityMap.getMapState();
    }
    return { id: 'dongguan', name: '东莞市', custom: false, data: null };
  }

  function serialize(game) {
    const camera = game.camera || {};
    return {
      version: VERSION,
      savedAt: Date.now(),
      game: {
        map: currentMapState(),
        score: game.score,
        delivered: game.delivered,
        time: game.time,
        nextStationId: game.nextStationId,
        nextLineId: game.nextLineId,
        selectedLineIndex: game.selectedLineIndex,
        speed: game.speed,
        camera: {
          x: finite(camera.x, WORLD.width / 2),
          y: finite(camera.y, WORLD.height / 2),
          zoom: clamp(finite(camera.zoom, 0.8), CONFIG.minZoom, CONFIG.maxZoom)
        },
        populations: game.population ? game.population.serialize() : [],
        stations: game.stations.map((station) => ({
          id: station.id,
          x: station.x,
          y: station.y,
          grade: station.grade,
          name: station.name,
          bornAt: station.bornAt,
          demandTimer: finite(station.demandTimer, 2.5),
          overloadRemaining: station.overloadRemaining,
          overloadTotal: station.overloadTotal,
          delivered: station.delivered || 0,
          deliveredTrips: station.deliveredTrips || 0,
          boarded: station.boarded || 0,
          boardedTrips: station.boardedTrips || 0,
          passengers: station.passengers.map((passenger) => ({
            destId: passenger.destId,
            bornAt: passenger.bornAt,
            size: passenger.size || 1
          }))
        })),
        lines: game.lines.map((line) => ({
          id: line.id,
          name: line.name,
          color: line.color,
          contrast: line.contrast,
          stationIds: line.stations.map((station) => station.id),
          trainModel: line.trainModel,
          trainCount: line.trains.length,
          trains: line.trains.map((train) => ({
            modelId: train.modelId,
            segment: train.segment,
            t: train.t,
            dir: train.dir,
            dwell: train.dwell,
            currentStationId: train.currentStation ? train.currentStation.id : null,
            passengers: train.passengers.map((passenger) => ({
              destId: passenger.destId,
              bornAt: passenger.bornAt,
              size: passenger.size || 1
            }))
          }))
        }))
      }
    };
  }

  function parse(raw) {
    let data = raw;
    if (typeof raw === 'string') {
      try {
        data = JSON.parse(raw);
      } catch (error) {
        throw new Error('JSON 格式不正确，请检查粘贴内容');
      }
    }

    if (!data || typeof data !== 'object' || !data.game || typeof data.game !== 'object') {
      throw new Error('缺少游戏存档数据');
    }

    const version = Math.max(1, Math.floor(finite(Number(data.version), 1)));
    if (version > VERSION) {
      throw new Error('存档版本高于当前游戏版本');
    }

    const source = data.game;
    const needsWorldShift = version < 4;
    const shiftX = needsWorldShift ? WORLD_SHIFT_X : 0;
    const shiftY = needsWorldShift ? WORLD_SHIFT_Y : 0;
    const time = Math.max(0, finite(source.time, 0));

    let mapState;
    const rawMap = source.map && typeof source.map === 'object' ? source.map : null;
    if (rawMap) {
      const custom = rawMap.custom === true && rawMap.data && typeof rawMap.data === 'object';
      mapState = {
        id: typeof rawMap.id === 'string' && rawMap.id ? rawMap.id : 'dongguan',
        name: typeof rawMap.name === 'string' && rawMap.name ? rawMap.name.slice(0, 24) : '导入地图',
        custom,
        data: custom ? rawMap.data : null
      };
    } else {
      const legacyId = version < 5 ? 'qingwan' : 'dongguan';
      mapState = {
        id: legacyId,
        name: legacyId === 'qingwan' ? '青湾市' : '东莞市',
        custom: false,
        data: null
      };
    }
    const stations = [];
    const rawPassengers = new Map();
    const legacyShapeById = new Map();
    const seenStationIds = new Set();
    const margin = CONFIG.buildMargin - 20;

    if (Array.isArray(source.stations)) {
      for (const item of source.stations) {
        if (!item || !Number.isInteger(item.id) || seenStationIds.has(item.id)) {
          continue;
        }

        let x = null;
        let y = null;
        if (Number.isFinite(item.x) && Number.isFinite(item.y)) {
          x = item.x + shiftX;
          y = item.y + shiftY;
        } else if (Number.isFinite(item.u) && Number.isFinite(item.v)) {
          // v1 使用旧版 2600×1600 的归一化坐标，再迁移到扩展后的世界。
          x = item.u * LEGACY_WORLD.width + WORLD_SHIFT_X;
          y = item.v * LEGACY_WORLD.height + WORLD_SHIFT_Y;
        }
        if (x === null || y === null) {
          continue;
        }

        const grade = gradeSet.has(item.grade)
          ? item.grade
          : legacyGrade(item.shape);

        seenStationIds.add(item.id);
        stations.push({
          id: item.id,
          x: clamp(x, margin, WORLD.width - margin),
          y: clamp(y, margin, WORLD.height - margin),
          grade,
          name: typeof item.name === 'string' && item.name.trim()
            ? item.name.trim().slice(0, 16)
            : `站点${item.id + 1}`,
          bornAt: Math.min(time, finite(item.bornAt, time)),
          demandTimer: clamp(finite(item.demandTimer, 2.5), 0, 60),
          overloadRemaining: item.overloadRemaining === null
            ? null
            : Math.max(0, finite(item.overloadRemaining, 0)),
          overloadTotal: Math.max(1, finite(item.overloadTotal, CONFIG.overloadGrace)),
          delivered: Math.max(0, Math.floor(finite(item.delivered, 0))),
          deliveredTrips: Math.max(0, Math.floor(finite(item.deliveredTrips, 0))),
          boarded: Math.max(0, Math.floor(finite(item.boarded, 0))),
          boardedTrips: Math.max(0, Math.floor(finite(item.boardedTrips, 0))),
          passengers: []
        });
        rawPassengers.set(item.id, Array.isArray(item.passengers) ? item.passengers : []);
        if (typeof item.shape === 'string') {
          legacyShapeById.set(item.id, item.shape);
        }
      }
    }

    const legacyDestByShape = new Map();
    for (const station of stations) {
      const shape = legacyShapeById.get(station.id);
      if (shape && !legacyDestByShape.has(shape)) {
        legacyDestByShape.set(shape, station.id);
      }
    }

    const resolvePassengers = (list) => {
      if (!Array.isArray(list)) {
        return [];
      }
      const resolved = [];
      for (const passenger of list) {
        if (!passenger) {
          continue;
        }
        let destId = null;
        if (Number.isInteger(passenger.destId) && seenStationIds.has(passenger.destId)) {
          destId = passenger.destId;
        } else if (typeof passenger.destShape === 'string' && legacyDestByShape.has(passenger.destShape)) {
          destId = legacyDestByShape.get(passenger.destShape);
        }
        if (destId === null) {
          continue;
        }
        resolved.push({
          destId,
          bornAt: Math.min(time, Math.max(0, finite(passenger.bornAt, time))),
          size: Math.max(1, Math.min(240, Math.round(finite(passenger.size, 1))))
        });
      }
      return resolved;
    };

    for (const station of stations) {
      station.passengers = resolvePassengers(rawPassengers.get(station.id));
    }

    const lineStates = new Map();
    const lineOrder = [];
    if (Array.isArray(source.lines)) {
      for (const item of source.lines) {
        if (!item) {
          continue;
        }
        const id = Math.floor(Number(item.id));
        if (!Number.isInteger(id) || id < 0 || lineStates.has(id)) {
          continue;
        }

        const stationIds = Array.isArray(item.stationIds)
          ? item.stationIds.filter((stationId, index, list) => (
            seenStationIds.has(stationId) && list.indexOf(stationId) === index
          ))
          : [];
        const fallback = defaultLineDef(id);
        const legacyTrain = item.train && typeof item.train === 'object' ? item.train : null;
        const rawTrains = Array.isArray(item.trains) && item.trains.length > 0
          ? item.trains.filter((train) => train && typeof train === 'object')
          : (legacyTrain ? [legacyTrain] : []);
        const trainModel = TRAIN_MODELS[item.trainModel] ? item.trainModel : 'b6';
        const trainCount = clamp(
          Math.round(finite(Number(item.trainCount), rawTrains.length || 1)),
          1,
          CONFIG.maxTrainsPerLine
        );
        const trains = [];
        for (let index = 0; index < trainCount; index += 1) {
          const raw = rawTrains[index] || rawTrains[rawTrains.length - 1] || {};
          const modelId = TRAIN_MODELS[raw.modelId] ? raw.modelId : trainModel;
          trains.push({
            modelId,
            segment: Math.max(0, Math.floor(finite(raw.segment, 0))),
            t: Math.max(0, Math.min(1, finite(raw.t, 0))),
            dir: finite(raw.dir, 1) < 0 ? -1 : 1,
            dwell: Math.max(0, finite(raw.dwell, 0)),
            currentStationId: seenStationIds.has(raw.currentStationId)
              ? raw.currentStationId
              : null,
            passengers: resolvePassengers(raw.passengers)
          });
        }

        lineStates.set(id, {
          id,
          name: typeof item.name === 'string' && item.name.trim()
            ? item.name.trim().slice(0, 12)
            : fallback.name,
          color: safeColor(item.color, fallback.color),
          contrast: safeColor(item.contrast, null),
          stationIds,
          trainModel,
          trainCount,
          trains
        });
        lineOrder.push(id);
      }
    }

    const lines = lineOrder.length > 0
      ? lineOrder.map((id) => lineStates.get(id))
      : LINE_DEFS.map((definition) => ({
        ...definition,
        stationIds: [],
        trainModel: 'b6',
        trainCount: 1,
        trains: [{
          modelId: 'b6',
          segment: 0,
          t: 0,
          dir: 1,
          dwell: 0,
          currentStationId: null,
          passengers: []
        }]
      }));

    let nextStationId = Math.max(0, Math.floor(finite(source.nextStationId, 0)));
    for (const station of stations) {
      nextStationId = Math.max(nextStationId, station.id + 1);
    }

    let nextLineId = Math.max(
      LINE_DEFS.length,
      Math.floor(finite(source.nextLineId, 0)),
      ...lines.map((line) => line.id + 1)
    );

    const populations = [];
    if (Array.isArray(source.populations)) {
      for (const item of source.populations) {
        if (item && typeof item.id === 'string' && Number.isFinite(item.population)) {
          populations.push({
            id: item.id,
            population: Math.max(0, item.population)
          });
        }
      }
    }

    let camera = null;
    if (source.camera && typeof source.camera === 'object') {
      const zoom = clamp(
        finite(Number(source.camera.zoom), 0.8),
        CONFIG.minZoom,
        CONFIG.maxZoom
      );
      camera = {
        x: clamp(finite(Number(source.camera.x), WORLD.width / 2) + shiftX, 0, WORLD.width),
        y: clamp(finite(Number(source.camera.y), WORLD.height / 2) + shiftY, 0, WORLD.height),
        zoom
      };
    }

    return {
      version: VERSION,
      savedAt: Math.max(1, finite(data.savedAt, Date.now())),
      game: {
        map: mapState,
        score: Math.max(0, Math.floor(finite(source.score, 0))),
        delivered: Math.max(0, Math.floor(finite(source.delivered, 0))),
        time,
        nextStationId,
        nextLineId,
        selectedLineIndex: Math.max(
          0,
          Math.min(lines.length - 1, Math.floor(finite(source.selectedLineIndex, 0)))
        ),
        speed: Number(source.speed) === 2 ? 2 : 1,
        camera,
        populations,
        stations,
        lines
      }
    };
  }

  function readLocal() {
    const raw = window.localStorage.getItem(SAVE_KEY)
      || window.localStorage.getItem(LEGACY_KEY);
    return raw ? parse(raw) : null;
  }

  function writeLocal(data) {
    window.localStorage.setItem(SAVE_KEY, JSON.stringify(data));
  }

  function clearLocal() {
    window.localStorage.removeItem(SAVE_KEY);
    window.localStorage.removeItem(LEGACY_KEY);
  }

  window.Metro.SaveStore = {
    VERSION,
    SAVE_KEY,
    LEGACY_KEY,
    serialize,
    parse,
    readLocal,
    writeLocal,
    clearLocal
  };
})();
