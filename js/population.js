(function () {
  'use strict';

  const { U } = window.Metro;

  // 人口模型：分区人口按不同速率增长，路网覆盖会带来额外吸引增长。
  class Population {
    constructor() {
      this.districts = [];
      this.totalPopulation = 0;
      this.totalGrowthPerMinute = 0;
      this.reset();
    }

    reset() {
      const definitions = window.Metro.CityMap && window.Metro.CityMap.DISTRICTS
        ? window.Metro.CityMap.DISTRICTS
        : window.Metro.DISTRICTS;
      this.districts = definitions.map((definition) => ({
        id: definition.id,
        name: definition.name,
        short: definition.short,
        en: definition.en,
        x: definition.x,
        y: definition.y,
        r: definition.r,
        base: definition.base,
        growth: definition.growth,
        color: definition.color,
        category: definition.category,
        attraction: definition.attraction,
        population: definition.base,
        growthPerSecond: definition.growth,
        growthBonus: 1,
        servedFraction: 0,
        served: false
      }));
      this.refreshTotals();
    }

    refreshTotals() {
      let total = 0;
      let growthPerMinute = 0;
      for (const district of this.districts) {
        total += district.population;
        growthPerMinute += district.growthPerSecond * 60;
      }
      this.totalPopulation = total;
      this.totalGrowthPerMinute = growthPerMinute;
    }

    update(dt, game) {
      const servedStations = new Set();
      if (game && Array.isArray(game.lines)) {
        for (const line of game.lines) {
          if (!line || line.stations.length < 2) {
            continue;
          }
          for (const station of line.stations) {
            servedStations.add(station);
          }
        }
      }

      for (const district of this.districts) {
        let covered = 0;
        if (servedStations.size > 0) {
          for (const station of servedStations) {
            if (U.dist(station.x, station.y, district.x, district.y) <= district.r * 1.3) {
              covered += 1;
            }
          }
        }

        district.servedFraction = U.clamp(covered / 2, 0, 1);
        district.served = covered > 0;
        district.growthBonus = 1 + district.servedFraction * 0.35;
        district.growthPerSecond = district.growth * district.growthBonus;
        district.population = Math.min(
          district.base * 6,
          district.population + district.growthPerSecond * dt
        );
      }

      this.refreshTotals();
    }

    // 站点周边人口：按分区实际人口做距离衰减叠加。
    coverageAt(x, y) {
      let coverage = 0;
      for (const district of this.districts) {
        const distance = U.dist(x, y, district.x, district.y);
        const reach = district.r * 1.65;
        if (distance >= reach) {
          continue;
        }
        const weight = Math.pow(1 - distance / reach, 1.7);
        coverage += district.population * weight * 0.62;
      }
      return coverage;
    }

    districtAt(x, y) {
      let best = null;
      let bestScore = 0.1;
      for (const district of this.districts) {
        const distance = U.dist(x, y, district.x, district.y);
        const score = 1 - distance / (district.r * 1.4);
        if (score > bestScore) {
          best = district;
          bestScore = score;
        }
      }
      return best;
    }

    // 站点覆盖人口的来源构成，用于卡片展示“客流来源”。
    breakdownAt(x, y, limit) {
      const items = [];
      let total = 0;
      for (const district of this.districts) {
        const distance = U.dist(x, y, district.x, district.y);
        const reach = district.r * 1.65;
        if (distance >= reach) {
          continue;
        }
        const weight = Math.pow(1 - distance / reach, 1.7);
        const value = district.population * weight * 0.62;
        total += value;
        items.push({
          id: district.id,
          name: district.name,
          short: district.short,
          value
        });
      }

      items.sort((a, b) => b.value - a.value);
      const count = Math.max(1, limit || 2);
      return items.slice(0, count).map((item) => ({
        id: item.id,
        name: item.name,
        short: item.short,
        ratio: total > 0 ? item.value / total : 0
      }));
    }

    getTotal() {
      return Math.round(this.totalPopulation);
    }

    getGrowthPerMinute() {
      return this.totalGrowthPerMinute;
    }

    labelData() {
      return this.districts.map((district) => ({
        id: district.id,
        name: district.name,
        en: district.en,
        x: district.x,
        y: district.y,
        population: district.population,
        growthPerMinute: district.growthPerSecond * 60,
        served: district.served
      }));
    }

    serialize() {
      return this.districts.map((district) => ({
        id: district.id,
        population: district.population
      }));
    }

    apply(savedList) {
      if (!Array.isArray(savedList)) {
        return;
      }

      const byId = new Map();
      for (const item of savedList) {
        if (item && typeof item.id === 'string' && Number.isFinite(item.population)) {
          byId.set(item.id, item.population);
        }
      }

      for (const district of this.districts) {
        const saved = byId.get(district.id);
        if (saved !== undefined) {
          district.population = U.clamp(saved, district.base * 0.2, district.base * 6);
        }
      }
      this.refreshTotals();
    }
  }

  window.Metro.Population = Population;
})();
