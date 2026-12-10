(function () {
  'use strict';

  const { CONFIG } = window.Metro;
  const EPSILON = 1e-7;

  function waitKey(station) {
    return `${station.id}|w`;
  }

  function rideKey(station, lineId) {
    return `${station.id}|${lineId}`;
  }

  function parseKey(key) {
    const divider = key.indexOf('|');
    return {
      stationId: Number(key.slice(0, divider)),
      lineId: key.slice(divider + 1)
    };
  }

  // 以“目的站点 id”为目标的换乘路由：routes: stationId -> { station, cost, firstLineId }
  function buildRoutes(startStation, lines) {
    const routes = new Map();
    if (!startStation || !Array.isArray(lines)) {
      return routes;
    }

    const stationById = new Map([[startStation.id, startStation]]);
    const lineById = new Map();
    const linesByStation = new Map();
    const usableLines = lines.filter((line) => (
      line && line.id !== undefined && Array.isArray(line.stations) && line.stations.length >= 2
    ));

    for (const line of usableLines) {
      lineById.set(line.id, line);
      for (const station of line.stations) {
        stationById.set(station.id, station);
        if (!linesByStation.has(station.id)) {
          linesByStation.set(station.id, []);
        }
        const serving = linesByStation.get(station.id);
        if (!serving.includes(line)) {
          serving.push(line);
        }
      }
    }

    if (!linesByStation.has(startStation.id)) {
      return routes;
    }

    const distances = new Map([[waitKey(startStation), 0]]);
    const firstLines = new Map([[waitKey(startStation), null]]);
    const visited = new Set();

    const relax = (key, cost, firstLineId) => {
      const known = distances.get(key);
      if (known === undefined || cost < known - EPSILON) {
        distances.set(key, cost);
        firstLines.set(key, firstLineId);
      }
    };

    while (true) {
      let currentKey = null;
      let currentCost = Infinity;

      for (const [key, cost] of distances) {
        if (!visited.has(key) && cost < currentCost) {
          currentKey = key;
          currentCost = cost;
        }
      }

      if (currentKey === null) {
        break;
      }

      visited.add(currentKey);
      const state = parseKey(currentKey);
      const station = stationById.get(state.stationId);
      if (!station) {
        continue;
      }

      const firstLineId = firstLines.get(currentKey);

      if (state.lineId === 'w') {
        const serving = linesByStation.get(station.id) || [];
        for (const line of serving) {
          relax(
            rideKey(station, line.id),
            currentCost,
            firstLineId === null ? line.id : firstLineId
          );
        }
        continue;
      }

      const line = lineById.get(Number(state.lineId));
      if (!line) {
        continue;
      }

      relax(waitKey(station), currentCost + CONFIG.transferPenalty, firstLineId);

      const index = line.stations.indexOf(station);
      if (index < 0) {
        continue;
      }

      for (const step of [-1, 1]) {
        const neighbor = line.stations[index + step];
        if (!neighbor) {
          continue;
        }

        const rideCost = Math.hypot(neighbor.x - station.x, neighbor.y - station.y) / CONFIG.trainSpeed
          + CONFIG.trainDwell;
        relax(
          rideKey(neighbor, line.id),
          currentCost + rideCost,
          firstLineId
        );
      }
    }

    for (const [key, cost] of distances) {
      const state = parseKey(key);
      const station = stationById.get(state.stationId);
      if (!station) {
        continue;
      }

      const known = routes.get(station.id);
      if (!known || cost < known.cost - EPSILON) {
        routes.set(station.id, {
          station,
          cost,
          firstLineId: firstLines.get(key)
        });
      }
    }

    return routes;
  }

  function canBoard(routes, destId, lineId) {
    const route = routes.get(destId);
    return Boolean(route && route.firstLineId !== null && route.firstLineId === lineId);
  }

  function shouldTransfer(routes, destId, currentLineId) {
    const route = routes.get(destId);
    return Boolean(
      route
      && route.firstLineId !== null
      && route.firstLineId !== currentLineId
    );
  }

  window.Metro.Router = {
    buildRoutes,
    canBoard,
    shouldTransfer
  };
})();
