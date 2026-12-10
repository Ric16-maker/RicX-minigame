(function () {
  'use strict';

  const { CONFIG, U, Router, TRAIN_MODELS } = window.Metro;

  let passengerSequence = 0;

  class Passenger {
    constructor(destId, bornAt, size) {
      passengerSequence += 1;
      this.id = passengerSequence;
      this.destId = destId;
      this.bornAt = bornAt;
      this.size = Math.max(1, Math.round(size || 1));
    }
  }

  class Station {
    constructor(id, x, y, grade, bornAt, name) {
      this.id = id;
      this.x = x;
      this.y = y;
      this.grade = grade;
      this.name = name || `站点${id + 1}`;
      this.bornAt = bornAt;
      this.passengers = [];
      this.overloadRemaining = null;
      this.overloadTotal = CONFIG.overloadGrace;
      this.transferPulseAt = -Infinity;
      this.transferPulseColor = CONFIG.ink;
      this.demandTimer = 2 + Math.random() * 3;
      this.coverage = 0;
      this.countChangedAt = -Infinity;
      this.delivered = 0;
      this.deliveredTrips = 0;
      this.boarded = 0;
      this.boardedTrips = 0;
      this.lastBoardAt = -Infinity;
    }

    waitingPeople() {
      let total = 0;
      for (const passenger of this.passengers) {
        total += passenger.size || 1;
      }
      return total;
    }
  }

  class MetroLine {
    constructor(definition) {
      this.id = definition.id;
      this.name = definition.name;
      this.color = definition.color;
      this.contrast = definition.contrast || U.colorContrast(definition.color);
      this.stations = [];
      this.flash = 0;
      this.trainModel = TRAIN_MODELS[definition.trainModel]
        ? definition.trainModel
        : 'b6';
      this.trainCount = U.clamp(
        Math.round(definition.trainCount || 1),
        1,
        CONFIG.maxTrainsPerLine
      );
      this.trains = [];
      for (let index = 0; index < this.trainCount; index += 1) {
        this.trains.push(new Train(this, { modelId: this.trainModel }));
      }
    }

    hasStation(station) {
      return this.stations.includes(station);
    }

    isEndpoint(station) {
      if (this.stations.length === 0) {
        return false;
      }
      return this.stations[0] === station || this.stations[this.stations.length - 1] === station;
    }

    trainCapacity() {
      let total = 0;
      for (const train of this.trains) {
        total += train.capacity;
      }
      return total;
    }

    distributeTrains(game) {
      const count = Math.max(1, this.trains.length);
      this.trains.forEach((train, index) => {
        train.placeAtFraction(index / count);
      });
      void game;
    }

    setTrainCount(count, game) {
      const next = U.clamp(Math.round(count), 1, CONFIG.maxTrainsPerLine);
      while (this.trains.length > next) {
        const train = this.trains.pop();
        const station = train.currentStation
          || this.stations[0]
          || null;
        if (game && station && train.passengers.length > 0) {
          game.requeuePassengers(station, train.passengers);
        }
        train.passengers = [];
        train.visible = false;
      }
      while (this.trains.length < next) {
        this.trains.push(new Train(this, { modelId: this.trainModel }));
      }
      this.trainCount = next;
      this.distributeTrains(game);
    }

    setTrainModel(modelId, game) {
      if (!TRAIN_MODELS[modelId]) {
        return;
      }
      this.trainModel = modelId;
      for (const train of this.trains) {
        train.setModel(modelId);
      }
      void game;
    }

    resetTrains(game) {
      this.distributeTrains(game);
    }
  }

  class Train {
    constructor(line, options) {
      const config = options || {};
      this.line = line;
      this.modelId = TRAIN_MODELS[config.modelId]
        ? config.modelId
        : (line && TRAIN_MODELS[line.trainModel] ? line.trainModel : 'b6');
      this.applyModel();
      this.passengers = [];
      this.segment = 0;
      this.t = 0;
      this.dir = 1;
      this.dwell = 0;
      this.visible = false;
      this.currentStation = null;
      this.x = 0;
      this.y = 0;
      this.angle = 0;
      this.updateTransform();
    }

    applyModel() {
      const model = TRAIN_MODELS[this.modelId] || TRAIN_MODELS.b6;
      this.model = model;
      this.capacity = model.capacity;
      this.speed = CONFIG.trainSpeed * model.speed;
      this.bodyLength = model.bodyLength;
      this.bodyHeight = model.bodyHeight;
      this.cars = model.cars;
    }

    setModel(modelId) {
      if (!TRAIN_MODELS[modelId]) {
        return;
      }
      this.modelId = modelId;
      this.applyModel();
    }

    placeAtFraction(fraction) {
      const route = this.line.stations;
      if (route.length < 2) {
        this.visible = false;
        this.segment = 0;
        this.t = 0;
        this.currentStation = route[0] || null;
        if (this.currentStation) {
          this.x = this.currentStation.x;
          this.y = this.currentStation.y;
        }
        return;
      }

      let total = 0;
      const lengths = [];
      for (let index = 0; index < route.length - 1; index += 1) {
        const length = Math.max(0.001, U.dist(
          route[index].x, route[index].y,
          route[index + 1].x, route[index + 1].y
        ));
        lengths.push(length);
        total += length;
      }

      let target = U.clamp(fraction, 0, 0.999) * total;
      let segment = 0;
      for (let index = 0; index < lengths.length; index += 1) {
        if (target <= lengths[index]) {
          segment = index;
          break;
        }
        target -= lengths[index];
        segment = index;
      }

      this.segment = U.clamp(segment, 0, route.length - 2);
      this.t = U.clamp(target / lengths[this.segment], 0, 1);
      this.dir = 1;
      this.dwell = 0;
      this.currentStation = null;
      this.visible = true;
      this.updateTransform();
    }

    resetToStart(game) {
      const route = this.line.stations;
      this.passengers = [];
      this.segment = 0;
      this.t = 0;
      this.dir = 1;
      this.dwell = CONFIG.trainDwell;
      this.currentStation = route[0] || null;
      this.visible = route.length >= 2;
      this.updateTransform();

      if (game && route.length >= 2) {
        this.serviceStation(route[0], game);
      }
    }

    getPosition() {
      const route = this.line.stations;
      if (route.length === 0) {
        return null;
      }
      if (route.length === 1 || !this.visible) {
        const station = route[U.clamp(this.segment, 0, route.length - 1)] || route[0];
        return { x: station.x, y: station.y };
      }

      const safeSegment = U.clamp(this.segment, 0, route.length - 2);
      const a = route[safeSegment];
      const b = route[safeSegment + 1];
      const t = U.clamp(this.t, 0, 1);
      return {
        x: U.lerp(a.x, b.x, t),
        y: U.lerp(a.y, b.y, t)
      };
    }

    updateTransform() {
      const route = this.line.stations;
      if (route.length < 2) {
        this.visible = false;
        return;
      }

      this.visible = true;
      this.segment = U.clamp(this.segment, 0, route.length - 2);
      this.t = U.clamp(this.t, 0, 1);

      const a = route[this.segment];
      const b = route[this.segment + 1];
      this.x = U.lerp(a.x, b.x, this.t);
      this.y = U.lerp(a.y, b.y, this.t);

      const dx = (b.x - a.x) * this.dir;
      const dy = (b.y - a.y) * this.dir;
      if (Math.abs(dx) + Math.abs(dy) > 0.001) {
        this.angle = Math.atan2(dy, dx);
      }
    }

    update(dt, game) {
      const route = this.line.stations;
      if (route.length < 2) {
        this.visible = false;
        return;
      }

      this.visible = true;

      if (this.dwell > 0) {
        this.dwell -= dt;
        this.updateTransform();
        return;
      }

      let budget = this.speed * dt;
      let guard = 0;

      while (budget > 0 && guard < 8) {
        guard += 1;
        this.segment = U.clamp(this.segment, 0, route.length - 2);
        const a = route[this.segment];
        const b = route[this.segment + 1];
        const length = Math.max(0.0001, U.dist(a.x, a.y, b.x, b.y));
        const remaining = this.dir === 1 ? (1 - this.t) * length : this.t * length;

        if (budget < remaining) {
          this.t += (this.dir * budget) / length;
          budget = 0;
          break;
        }

        budget -= remaining;

        if (this.dir === 1) {
          this.t = 1;
          const arrivedStation = route[this.segment + 1];
          this.serviceStation(arrivedStation, game);
          this.currentStation = arrivedStation;

          if (this.segment >= route.length - 2) {
            this.dir = -1;
          } else {
            this.segment += 1;
            this.t = 0;
          }
        } else {
          this.t = 0;
          const arrivedStation = route[this.segment];
          this.serviceStation(arrivedStation, game);
          this.currentStation = arrivedStation;

          if (this.segment <= 0) {
            this.dir = 1;
          } else {
            this.segment -= 1;
            this.t = 1;
          }
        }

        this.dwell = CONFIG.trainDwell;
        this.updateTransform();
        break;
      }

      this.updateTransform();
    }

    serviceStation(station, game) {
      if (!station) {
        return;
      }

      const routes = this.passengers.length > 0 || station.passengers.length > 0
        ? Router.buildRoutes(station, game.lines)
        : new Map();

      let delivered = 0;
      let deliveredTrips = 0;
      let waitWeighted = 0;
      const waitingBefore = station.waitingPeople();
      const loadFactor = this.capacity > 0 ? this.passengers.length / this.capacity : 0;
      const transferPassengers = [];
      const stayingAboard = [];
      const transferSlots = Math.max(
        0,
        CONFIG.transferAlightLimit - station.passengers.length
      );

      for (const passenger of this.passengers) {
        if (passenger.destId === station.id) {
          const size = passenger.size || 1;
          delivered += size;
          deliveredTrips += 1;
          waitWeighted += Math.max(0, game.time - passenger.bornAt) * size;
        } else if (
          transferPassengers.length < transferSlots
          && Router.shouldTransfer(routes, passenger.destId, this.line.id)
        ) {
          transferPassengers.push(passenger);
        } else {
          stayingAboard.push(passenger);
        }
      }

      this.passengers = stayingAboard;

      if (delivered > 0) {
        station.delivered += delivered;
        station.deliveredTrips += deliveredTrips;
        game.onDelivery(delivered, station, this.line, {
          trips: deliveredTrips,
          avgWait: waitWeighted / delivered,
          loadFactor,
          waitingBefore
        });
      }

      if (transferPassengers.length > 0) {
        for (const passenger of transferPassengers) {
          passenger.bornAt = game.time;
          station.passengers.push(passenger);
        }
        station.transferPulseAt = game.time;
        station.transferPulseColor = this.line.color;
        game.evaluateOverload(station);
      }

      let freeSeats = this.capacity - this.passengers.length;
      const stillWaiting = [];
      let boarded = 0;
      let boardedTrips = 0;

      for (const passenger of station.passengers) {
        const canBoard = freeSeats > 0
          && Router.canBoard(routes, passenger.destId, this.line.id);

        if (canBoard) {
          this.passengers.push(passenger);
          freeSeats -= 1;
          boarded += passenger.size || 1;
          boardedTrips += 1;
        } else {
          stillWaiting.push(passenger);
        }
      }

      if (boarded > 0) {
        station.passengers = stillWaiting;
        station.boarded += boarded;
        station.boardedTrips += boardedTrips;
        station.lastBoardAt = game.time;
        game.onBoard(boarded, station, this.line, boardedTrips);
        game.evaluateOverload(station);
      }
    }

    onRouteChanged(game, oldPosition) {
      const route = this.line.stations;
      const oldPoint = oldPosition || this.getPosition();

      if (route.length < 2) {
        const fallback = this.findNearestStation(route, oldPoint);
        if (fallback && this.passengers.length > 0) {
          game.requeuePassengers(fallback, this.passengers);
        }
        this.passengers = [];
        this.visible = false;
        this.segment = 0;
        this.t = 0;
        this.currentStation = route[0] || null;
        return;
      }

      this.visible = true;

      const closest = U.closestOnPolyline(route, oldPoint ? oldPoint.x : route[0].x, oldPoint ? oldPoint.y : route[0].y);
      if (closest) {
        this.segment = closest.segment;
        this.t = closest.t;
      }

      this.currentStation = null;
      this.updateTransform();
    }

    findNearestStation(route, point) {
      if (!route || route.length === 0) {
        return null;
      }
      if (!point) {
        return route[0];
      }

      let nearest = route[0];
      let nearestDistance = Infinity;

      for (const station of route) {
        const dx = station.x - point.x;
        const dy = station.y - point.y;
        const distance = dx * dx + dy * dy;
        if (distance < nearestDistance) {
          nearestDistance = distance;
          nearest = station;
        }
      }

      return nearest;
    }
  }

  window.Metro.Passenger = Passenger;
  window.Metro.Station = Station;
  window.Metro.MetroLine = MetroLine;
  window.Metro.Train = Train;
})();
