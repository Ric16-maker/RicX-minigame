(function () {
  'use strict';

  const {
    CONFIG,
    WORLD,
    LINE_DEFS,
    LINE_PALETTE,
    TRAIN_MODELS,
    TRAIN_MODEL_ORDER,
    GRADES,
    GRADE_DEFS,
    U,
    Passenger,
    Station,
    MetroLine,
    Train,
    Router,
    CityMap,
    Population,
    SaveStore
  } = window.Metro;

  const FONT_UI = '"Avenir Next", "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif';
  const FONT_MONO = 'ui-monospace, "SFMono-Regular", "Cascadia Code", "Roboto Mono", Consolas, monospace';
  const GRADE_NAMES = {
    small: '小站',
    medium: '中站',
    large: '大站'
  };
  const GRADE_ORDER = ['small', 'medium', 'large'];
  const TOOL_NAMES = {
    select: '选择',
    network: '线路',
    build: '建站',
    move: '移动',
    delete: '删除'
  };

  class MetroGame {
    constructor() {
      this.canvas = document.getElementById('gameCanvas');
      this.ctx = this.canvas.getContext('2d');

      this.scoreEl = document.getElementById('scoreValue');
      this.deliveredEl = document.getElementById('deliveredValue');
      this.waitingEl = document.getElementById('waitingValue');
      this.populationEl = document.getElementById('populationValue');
      this.populationBlock = this.populationEl ? this.populationEl.closest('.score-block') : null;
      this.finalScoreEl = document.getElementById('finalScore');
      this.finalDeliveredEl = document.getElementById('finalDelivered');
      this.gameOverEl = document.getElementById('gameOver');
      this.pauseOverlayEl = document.getElementById('pauseOverlay');
      this.toastEl = document.getElementById('toast');
      this.coachHintEl = document.getElementById('coachHint');
      this.coachTextEl = document.getElementById('coachText');
      this.tipsEl = document.getElementById('tips');
      this.undoBtn = document.getElementById('undoBtn');
      this.restartBtn = document.getElementById('restartBtn');

      this.archiveBtn = document.getElementById('archiveBtn');
      this.archiveDialog = document.getElementById('archiveDialog');
      this.archiveMetaEl = document.getElementById('archiveMeta');
      this.closeArchiveBtn = document.getElementById('closeArchiveBtn');
      this.archiveActionButtons = Array.from(document.querySelectorAll('[data-archive]'));
      this.jsonPanel = document.getElementById('jsonPanel');
      this.jsonLabel = document.getElementById('jsonLabel');
      this.jsonText = document.getElementById('jsonText');
      this.jsonStatusEl = document.getElementById('jsonStatus');
      this.copyJsonBtn = document.getElementById('copyJsonBtn');
      this.downloadJsonBtn = document.getElementById('downloadJsonBtn');
      this.applyImportBtn = document.getElementById('applyImportBtn');

      this.zoomInBtn = document.getElementById('zoomInBtn');
      this.zoomOutBtn = document.getElementById('zoomOutBtn');
      this.zoomFitBtn = document.getElementById('zoomFitBtn');

      this.poiPanel = document.getElementById('poiPanel');
      this.poiBackBtn = document.getElementById('poiBackBtn');
      this.poiCloseBtn = document.getElementById('poiCloseBtn');
      this.poiCategoryEl = document.getElementById('poiCategory');
      this.poiNameEl = document.getElementById('poiName');
      this.poiEnEl = document.getElementById('poiEn');
      this.poiPopulationLabel = document.getElementById('poiPopulationLabel');
      this.poiGrowthLabel = document.getElementById('poiGrowthLabel');
      this.poiPopulationEl = document.getElementById('poiPopulation');
      this.poiGrowthEl = document.getElementById('poiGrowth');
      this.poiStationsEl = document.getElementById('poiStations');
      this.poiWaitingEl = document.getElementById('poiWaiting');
      this.poiAttractionEl = document.getElementById('poiAttraction');
      this.poiCoverageEl = document.getElementById('poiCoverage');
      this.poiResidentsEl = document.getElementById('poiResidents');
      this.poiJobsEl = document.getElementById('poiJobs');
      this.poiJobsMoodEl = document.getElementById('poiJobsMood');
      this.poiFacilitiesEl = document.getElementById('poiFacilities');
      this.poiPurposeEl = document.getElementById('poiPurpose');
      this.poiCoverageRateEl = document.getElementById('poiCoverageRate');

      this.stationPanel = document.getElementById('stationPanel');
      this.stationBackBtn = document.getElementById('stationBackBtn');
      this.stationCloseBtn = document.getElementById('stationCloseBtn');
      this.stationTagEl = document.getElementById('stationTag');
      this.stationTitleEl = document.getElementById('stationTitle');
      this.stationSubEl = document.getElementById('stationSub');
      this.stationRenameInput = document.getElementById('stationRename');
      this.stationRenameBtn = document.getElementById('stationRenameBtn');
      this.stationWaitingEl = document.getElementById('stationWaiting');
      this.stationCapacityEl = document.getElementById('stationCapacity');
      this.stationDeliveredEl = document.getElementById('stationDelivered');
      this.stationCoverageEl = document.getElementById('stationCoverage');
      this.stationCapacityBar = document.getElementById('stationCapacityBar');
      this.stationPurposeEl = document.getElementById('stationPurpose');
      this.stationLinesEl = document.getElementById('stationLines');
      this.stationDestinationsEl = document.getElementById('stationDestinations');
      this.stationFacilitiesEl = document.getElementById('stationFacilities');
      this.stationDeleteBtn = document.getElementById('stationDeleteBtn');
      this.stationGradeButtons = Array.from(document.querySelectorAll('[data-station-grade]'));

      this.brandNameEl = document.getElementById('brandName');
      this.brandSubEl = document.getElementById('brandSub');
      this.mapBadgeEl = document.getElementById('mapBadge');
      this.networkCoverageEl = document.getElementById('networkCoverage');
      this.networkCoverageBar = document.getElementById('networkCoverageBar');
      this.networkLinesEl = document.getElementById('networkLines');
      this.networkStationsEl = document.getElementById('networkStations');
      this.networkTransfersEl = document.getElementById('networkTransfers');

      this.mapCurrentEl = document.getElementById('mapCurrent');
      this.mapMetaEl = document.getElementById('mapMeta');
      this.mapButtons = Array.from(document.querySelectorAll('[data-map]'));
      this.mapFileInput = document.getElementById('mapFileInput');
      this.mapPasteBtn = document.getElementById('mapPasteBtn');
      this.mapPanel = document.getElementById('mapPanel');
      this.mapText = document.getElementById('mapText');
      this.mapStatusEl = document.getElementById('mapStatus');
      this.applyMapBtn = document.getElementById('applyMapBtn');

      this.linePicker = document.getElementById('linePicker');
      this.addLineBtn = document.getElementById('addLineBtn');
      this.lineDetailBtn = document.getElementById('lineDetailBtn');
      this.lineButtons = [];

      this.linePanel = document.getElementById('linePanel');
      this.linePanelCloseBtn = document.getElementById('linePanelCloseBtn');
      this.lineAccent = document.getElementById('lineAccent');
      this.linePanelCode = document.getElementById('linePanelCode');
      this.linePanelTitle = document.getElementById('linePanelTitle');
      this.linePanelSub = document.getElementById('linePanelSub');
      this.lineNameInput = document.getElementById('lineNameInput');
      this.lineNameBtn = document.getElementById('lineNameBtn');
      this.lineStationCountEl = document.getElementById('lineStationCount');
      this.lineTrainTotalEl = document.getElementById('lineTrainTotal');
      this.lineCapacityEl = document.getElementById('lineCapacity');
      this.lineTotalCapacityEl = document.getElementById('lineTotalCapacity');
      this.lineTrainMinus = document.getElementById('lineTrainMinus');
      this.lineTrainPlus = document.getElementById('lineTrainPlus');
      this.lineTrainCountValue = document.getElementById('lineTrainCountValue');
      this.lineModelButtons = Array.from(document.querySelectorAll('[data-line-model]'));
      this.trainRoster = document.getElementById('trainRoster');
      this.mergeLineSelect = document.getElementById('mergeLineSelect');
      this.lineMergeBtn = document.getElementById('lineMergeBtn');
      this.speedButtons = Array.from(document.querySelectorAll('.speed-btn'));
      this.toolButtons = Array.from(document.querySelectorAll('.tool-btn'));
      this.gradeButtons = Array.from(document.querySelectorAll('.grade-btn'));
      this.gradePicker = document.querySelector('.grade-picker');

      this.width = 0;
      this.height = 0;
      this.dpr = 1;
      this.animTime = 0;
      this.lastFrame = 0;

      this.camera = {
        x: WORLD.width / 2,
        y: WORLD.height / 2,
        zoom: 0.8
      };

      this.population = new Population();
      this.cityLabels = this.population.labelData();
      this.labelTimer = 0;

      this.stations = [];
      this.lines = [];
      this.nextLineId = LINE_DEFS.length;
      this.selectedLineIndex = 0;
      this.score = 0;
      this.delivered = 0;
      this.time = 0;
      this.speed = 1;
      this.paused = false;
      this.over = false;

      this.tool = 'select';
      this.buildGrade = 'medium';
      this.inspectedStation = null;
      this.inspectUntil = 0;
      this.selectedPoiId = null;
      this.poiPanelTimer = 0;
      this.selectedStationId = null;
      this.stationPanelTimer = 0;
      this.networkStatsTimer = 0;
      this.lastNetworkStats = {};
      this.navHistory = [];
      this.cameraTween = null;
      this.qualityAccum = 0;
      this.qualityPeople = 0;

      this.popups = [];
      this.pointer = { x: 0, y: 0, inside: false };
      this.hover = { station: null, segment: null, district: null };
      this.drag = null;
      this.touchPoints = new Map();
      this.pinch = null;
      this.toastTimer = null;
      this.nextStationId = 0;

      this.autoSaveTimer = CONFIG.autoSaveInterval;
      this.lastSavedAt = null;
      this.lastSaveMode = null;
      this.storageBlocked = false;
      this.archiveWasPaused = false;
      this.jsonMode = null;
      this.lastHud = { score: null, delivered: null, waiting: null, population: null };

      this.bindEvents();
      this.resize();

      const restored = this.loadAutoSave();
      if (!restored) {
        this.reset();
        this.saveLocal({ automatic: true, silent: true });
      }

      this.lastFrame = performance.now();
      requestAnimationFrame((now) => this.frame(now));
    }

    get selectedLine() {
      return this.lines[this.selectedLineIndex];
    }

    bindEvents() {
      this.canvas.addEventListener('pointerdown', (event) => this.onPointerDown(event));
      window.addEventListener('pointermove', (event) => this.onPointerMove(event));
      window.addEventListener('pointerup', (event) => this.onPointerUp(event));
      window.addEventListener('pointercancel', () => this.cancelInteraction());
      this.canvas.addEventListener('pointerleave', () => {
        this.pointer.inside = false;
        if (!this.drag) {
          this.hover = { station: null, segment: null, district: null };
          this.updateCursor();
        }
      });
      window.addEventListener('blur', () => this.cancelInteraction());
      window.addEventListener('resize', () => this.resize());
      this.canvas.addEventListener('wheel', (event) => this.onWheel(event), { passive: false });
      this.canvas.addEventListener('dblclick', (event) => {
        if (this.over) {
          return;
        }
        const point = this.pointerFromEvent(event);
        const world = this.screenToWorld(point.x, point.y);
        const station = this.hitStation(world.x, world.y);
        if (station) {
          event.preventDefault();
          this.cycleStationGrade(station);
        }
      });

      this.linePicker.addEventListener('click', (event) => {
        const button = event.target.closest('.line-btn');
        if (!button) {
          return;
        }
        this.setTool('network');
        this.selectLine(Number(button.dataset.line));
      });

      if (this.addLineBtn) {
        this.addLineBtn.addEventListener('click', () => this.addLine());
      }

      if (this.lineDetailBtn) {
        this.lineDetailBtn.addEventListener('click', () => this.openLinePanel());
      }
      if (this.linePanel) {
        this.linePanel.addEventListener('pointerdown', (event) => event.stopPropagation());
      }
      if (this.linePanelCloseBtn) {
        this.linePanelCloseBtn.addEventListener('click', () => this.closeLinePanel());
      }
      if (this.lineNameBtn) {
        this.lineNameBtn.addEventListener('click', () => this.renameSelectedLine());
      }
      if (this.lineNameInput) {
        this.lineNameInput.addEventListener('keydown', (event) => {
          if (event.key === 'Enter') {
            event.preventDefault();
            this.renameSelectedLine();
            this.lineNameInput.blur();
          }
        });
      }
      if (this.lineTrainMinus) {
        this.lineTrainMinus.addEventListener('click', () => this.stepLineTrainCount(-1));
      }
      if (this.lineTrainPlus) {
        this.lineTrainPlus.addEventListener('click', () => this.stepLineTrainCount(1));
      }
      this.lineModelButtons.forEach((button) => {
        button.addEventListener('click', () => this.setSelectedLineModel(button.dataset.lineModel));
      });
      if (this.trainRoster) {
        this.trainRoster.addEventListener('change', (event) => {
          const select = event.target.closest('[data-train-model]');
          if (!select) {
            return;
          }
          const line = this.selectedLine;
          const train = line ? line.trains[Number(select.dataset.trainModel)] : null;
          if (train) {
            train.setModel(select.value);
            this.markDirty();
            this.updateLinePanel();
          }
        });
      }
      if (this.lineMergeBtn) {
        this.lineMergeBtn.addEventListener('click', () => this.mergeSelectedLine());
      }

      this.speedButtons.forEach((button) => {
        button.addEventListener('click', () => {
          this.handleSpeedButton(button.dataset.mode);
        });
      });

      this.toolButtons.forEach((button) => {
        button.addEventListener('click', () => {
          this.setTool(button.dataset.tool);
        });
      });

      this.gradeButtons.forEach((button) => {
        button.addEventListener('click', () => {
          this.setBuildGrade(button.dataset.grade);
        });
      });

      if (this.zoomInBtn) {
        this.zoomInBtn.addEventListener('click', () => this.zoomBy(1.28));
      }
      if (this.zoomOutBtn) {
        this.zoomOutBtn.addEventListener('click', () => this.zoomBy(1 / 1.28));
      }
      if (this.zoomFitBtn) {
        this.zoomFitBtn.addEventListener('click', () => this.fitCity());
      }

      this.undoBtn.addEventListener('click', () => this.undoLastStation());
      this.restartBtn.addEventListener('click', () => this.handleReset(false));
      if (this.poiCloseBtn) {
        this.poiCloseBtn.addEventListener('click', () => this.closePoiPanel());
      }
      if (this.poiBackBtn) {
        this.poiBackBtn.addEventListener('click', () => this.navigateBack());
      }
      if (this.stationBackBtn) {
        this.stationBackBtn.addEventListener('click', () => this.navigateBack());
      }
      const bindFacilityList = (list) => {
        if (!list) {
          return;
        }
        list.addEventListener('click', (event) => {
          const target = event.target && event.target.closest
            ? event.target.closest('[data-nav-type]')
            : null;
          if (!target) {
            return;
          }
          this.navigateFacility(target.dataset.navType, target.dataset.navId);
        });
      };
      bindFacilityList(this.poiFacilitiesEl);
      bindFacilityList(this.stationFacilitiesEl);
      if (this.poiPanel) {
        this.poiPanel.addEventListener('pointerdown', (event) => event.stopPropagation());
      }
      if (this.stationPanel) {
        this.stationPanel.addEventListener('pointerdown', (event) => event.stopPropagation());
      }
      if (this.stationCloseBtn) {
        this.stationCloseBtn.addEventListener('click', () => this.closeStationPanel());
      }
      if (this.stationRenameBtn) {
        this.stationRenameBtn.addEventListener('click', () => this.renameSelectedStation());
      }
      if (this.stationRenameInput) {
        this.stationRenameInput.addEventListener('keydown', (event) => {
          if (event.key === 'Enter') {
            event.preventDefault();
            this.renameSelectedStation();
            this.stationRenameInput.blur();
          }
        });
      }
      this.stationGradeButtons.forEach((button) => {
        button.addEventListener('click', () => this.setSelectedStationGrade(button.dataset.stationGrade));
      });
      if (this.stationDeleteBtn) {
        this.stationDeleteBtn.addEventListener('click', () => {
          const station = this.getSelectedStation();
          if (station) {
            this.deleteStation(station);
          }
        });
      }

      this.mapButtons.forEach((button) => {
        button.addEventListener('click', () => this.requestMapSwitch(button.dataset.map));
      });
      if (this.mapPasteBtn) {
        this.mapPasteBtn.addEventListener('click', () => {
          if (this.mapPanel) {
            this.mapPanel.classList.toggle('is-hidden');
          }
        });
      }
      if (this.applyMapBtn) {
        this.applyMapBtn.addEventListener('click', () => this.applyMapText());
      }
      if (this.mapFileInput) {
        this.mapFileInput.addEventListener('change', () => this.handleMapFile());
      }

      this.archiveBtn.addEventListener('click', () => this.openArchive());
      this.closeArchiveBtn.addEventListener('click', () => this.closeArchive());
      this.archiveDialog.addEventListener('click', (event) => {
        if (event.target === this.archiveDialog) {
          this.closeArchive();
        }
      });

      this.archiveActionButtons.forEach((button) => {
        button.addEventListener('click', () => {
          this.handleArchiveAction(button.dataset.archive);
        });
      });

      this.copyJsonBtn.addEventListener('click', () => this.copyJsonText());
      this.downloadJsonBtn.addEventListener('click', () => this.downloadJson());
      this.applyImportBtn.addEventListener('click', () => this.applyImport());

      window.addEventListener('keydown', (event) => this.onKeyDown(event));

      document.addEventListener('visibilitychange', () => {
        if (document.hidden) {
          if (!this.over) {
            this.saveLocal({ automatic: true, silent: true });
          }
          if (!this.paused && !this.over) {
            this.paused = true;
            this.cancelInteraction();
            this.syncControls();
          }
        }
      });

      window.addEventListener('beforeunload', () => {
        if (!this.over) {
          this.saveLocal({ automatic: true, silent: true });
        }
      });
    }

    createInitialLines() {
      return LINE_DEFS.map((definition) => new MetroLine({
        ...definition,
        contrast: definition.contrast || U.colorContrast(definition.color)
      }));
    }

    reset() {
      this.lines = this.createInitialLines();
      this.nextLineId = LINE_DEFS.length;
      this.stations = [];
      this.selectedLineIndex = 0;
      this.score = 0;
      this.delivered = 0;
      this.qualityAccum = 0;
      this.qualityPeople = 0;
      this.navHistory = [];
      this.cameraTween = null;
      this.time = 0;
      this.speed = 1;
      this.paused = false;
      this.over = false;
      this.tool = 'select';
      this.buildGrade = 'medium';
      this.inspectedStation = null;
      this.inspectUntil = 0;
      this.selectedStationId = null;
      this.popups = [];
      this.drag = null;
      this.pinch = null;
      this.touchPoints.clear();
      this.hover = { station: null, segment: null, district: null };
      this.nextStationId = 0;
      this.labelTimer = 0;
      this.networkStatsTimer = 0;
      this.autoSaveTimer = CONFIG.autoSaveInterval;
      this.lastHud = { score: null, delivered: null, waiting: null, population: null };

      this.population.reset();
      this.cityLabels = this.population.labelData();
      this.resetCamera();
      this.closePoiPanel();
      this.closeStationPanel();
      this.closeLinePanel();

      this.hideGameOver();
      this.hideToast();
      this.hidePause();
      this.canvas.style.cursor = 'default';

      this.rebuildLinePicker();
      this.refreshMapUi();
      this.syncHud();
      this.syncControls();
      this.updateNetworkStats(true);
      this.updateCoachHint();
      this.lastFrame = performance.now();
    }

    currentCityName() {
      return CityMap && CityMap.blueprint ? CityMap.blueprint.name : '东莞市';
    }

    makeStationName(x, y, id) {
      const district = this.population.districtAt(x, y);
      const raw = this.currentCityName().replace(/市$/, '');
      const prefix = district ? district.short : (raw.slice(0, 3) || '新城');
      return `${prefix}${id + 1}`;
    }

    addStation(x, y, grade, bornAt) {
      const safeGrade = GRADES.includes(grade) ? grade : 'medium';
      const id = this.nextStationId;
      const station = new Station(
        id,
        x,
        y,
        safeGrade,
        bornAt === undefined ? this.time : bornAt,
        this.makeStationName(x, y, id)
      );
      station.demandTimer = U.rand(1.6, 3.4);
      station.coverage = this.population.coverageAt(x, y);
      this.nextStationId += 1;
      this.stations.push(station);
      return station;
    }

    getWorldBounds() {
      const margin = CONFIG.buildMargin;
      return {
        left: margin,
        top: margin,
        right: WORLD.width - margin,
        bottom: WORLD.height - margin
      };
    }

    getDefaultZoom() {
      return U.clamp(
        Math.min(this.width / 2200, this.height / 1400),
        0.32,
        1
      );
    }

    resetCamera() {
      this.camera = {
        x: WORLD.width / 2,
        y: WORLD.height / 2,
        zoom: this.getDefaultZoom()
      };
      this.clampCamera();
    }

    clampCamera() {
      const zoom = U.clamp(this.camera.zoom, CONFIG.minZoom, CONFIG.maxZoom);
      const viewWidth = this.width / zoom;
      const viewHeight = this.height / zoom;

      if (viewWidth >= WORLD.width) {
        this.camera.x = WORLD.width / 2;
      } else {
        this.camera.x = U.clamp(this.camera.x, viewWidth / 2, WORLD.width - viewWidth / 2);
      }

      if (viewHeight >= WORLD.height) {
        this.camera.y = WORLD.height / 2;
      } else {
        this.camera.y = U.clamp(this.camera.y, viewHeight / 2, WORLD.height - viewHeight / 2);
      }

      this.camera.zoom = zoom;
    }

    screenToWorld(x, y) {
      const zoom = this.camera.zoom;
      return {
        x: this.camera.x + (x - this.width / 2) / zoom,
        y: this.camera.y + (y - this.height / 2) / zoom
      };
    }

    worldToScreen(x, y) {
      const zoom = this.camera.zoom;
      return {
        x: (x - this.camera.x) * zoom + this.width / 2,
        y: (y - this.camera.y) * zoom + this.height / 2
      };
    }

    pointerWorld() {
      return this.screenToWorld(this.pointer.x, this.pointer.y);
    }

    applyCamera(ctx) {
      ctx.translate(this.width / 2, this.height / 2);
      ctx.scale(this.camera.zoom, this.camera.zoom);
      ctx.translate(-this.camera.x, -this.camera.y);
    }

    resize() {
      const rect = this.canvas.getBoundingClientRect();
      const width = Math.max(1, rect.width || window.innerWidth);
      const height = Math.max(1, rect.height || window.innerHeight);
      const dpr = Math.min(window.devicePixelRatio || 1, CONFIG.maxDPR);

      this.width = width;
      this.height = height;
      this.dpr = dpr;

      this.canvas.width = Math.round(width * dpr);
      this.canvas.height = Math.round(height * dpr);
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      this.clampCamera();
    }

    frame(now) {
      const rawDelta = Math.max(0, Math.min(0.05, (now - this.lastFrame) / 1000));
      this.lastFrame = now;
      this.animTime += rawDelta;

      if (!this.paused && !this.over) {
        this.update(rawDelta * this.speed);
      }

      if (!this.over) {
        this.autoSaveTimer -= rawDelta;
        if (this.autoSaveTimer <= 0) {
          this.autoSaveTimer = CONFIG.autoSaveInterval;
          this.saveLocal({ automatic: true, silent: true });
        }
      }

      if (this.selectedPoiId) {
        this.poiPanelTimer -= rawDelta;
        if (this.poiPanelTimer <= 0) {
          this.poiPanelTimer = 0.4;
          this.updatePoiPanel();
        }
      }

      if (this.selectedStationId !== null) {
        this.stationPanelTimer -= rawDelta;
        if (this.stationPanelTimer <= 0) {
          this.stationPanelTimer = 0.35;
          this.updateStationPanel();
        }
      }

      this.networkStatsTimer -= rawDelta;
      if (this.networkStatsTimer <= 0) {
        this.networkStatsTimer = 0.5;
        this.updateNetworkStats();
      }

      this.updateCameraTween(rawDelta);

      this.render();
      requestAnimationFrame((nextNow) => this.frame(nextNow));
    }

    update(dt) {
      this.time += dt;
      if (CityMap && CityMap.updateTraffic) {
        CityMap.updateTraffic(dt);
      }
      this.population.update(dt, this);
      this.updateStationCoverage(dt);
      this.updateStationDemand(dt);

      for (const line of this.lines) {
        line.flash = Math.max(0, line.flash - dt * 2.2);
        for (const train of line.trains) {
          train.update(dt, this);
        }
      }

      this.updateOverloadTimers(dt);
      this.updatePopups(dt);
      this.syncHud();
    }

    getServedStations() {
      const served = new Set();
      for (const line of this.lines) {
        if (line.stations.length < 2) {
          continue;
        }
        for (const station of line.stations) {
          served.add(station);
        }
      }
      return served;
    }

    updateStationCoverage(dt) {
      this.labelTimer -= dt;
      if (this.labelTimer > 0) {
        return;
      }

      this.labelTimer = 0.45;
      this.cityLabels = this.population.labelData();
      for (const station of this.stations) {
        station.coverage = this.population.coverageAt(station.x, station.y);
      }
    }

    updateStationDemand(dt) {
      if (this.over || this.stations.length === 0) {
        return;
      }

      const served = this.getServedStations();

      for (const station of this.stations) {
        station.demandTimer -= dt;
        if (station.demandTimer > 0) {
          continue;
        }

        if (!served.has(station)) {
          station.demandTimer = 1.5;
          continue;
        }

        if (station.waitingPeople() >= this.overloadLimit(station) + 160) {
          station.demandTimer = 4;
          continue;
        }

        const spawned = this.spawnPassengerAt(station);
        station.demandTimer = spawned
          ? this.nextDemandDelay(station)
          : 2.5;
      }
    }

    overloadLimit(station) {
      const grade = GRADE_DEFS[station.grade] || GRADE_DEFS.medium;
      return grade.limit;
    }

    nextDemandDelay(station) {
      const grade = GRADE_DEFS[station.grade] || GRADE_DEFS.medium;
      const coverage = Math.max(2500, (station.coverage || 2500) * grade.coverageFactor);
      const interval = CONFIG.demandBaseInterval
        * Math.pow(CONFIG.demandReference / coverage, 0.8)
        * grade.spawnFactor;
      return U.clamp(interval, CONFIG.demandMinInterval, CONFIG.demandMaxInterval)
        * U.rand(0.85, 1.15);
    }

    spawnPassengerAt(station) {
      if (this.over || !station) {
        return false;
      }

      const routes = Router.buildRoutes(station, this.lines);
      const reachable = [];
      for (const route of routes.values()) {
        if (route.station.id !== station.id) {
          reachable.push(route.station);
        }
      }
      if (reachable.length === 0) {
        return false;
      }

      // 目的站按站级加权：大站吸引更多客流，但发车节奏仍受队列上限约束。
      const destination = U.weightedPick(reachable, (target) => {
        const grade = GRADE_DEFS[target.grade] || GRADE_DEFS.medium;
        return grade.attract;
      });
      const grade = GRADE_DEFS[station.grade] || GRADE_DEFS.medium;
      const baseSize = station.grade === 'large' ? 34 : station.grade === 'small' ? 16 : 24;
      const coverageFactor = U.clamp(Math.sqrt(Math.max(2500, station.coverage || 2500) / 26000), 0.62, 2.6);
      const size = Math.max(
        4,
        Math.round(baseSize * coverageFactor * grade.spawnFactor * U.rand(0.72, 1.35))
      );
      station.passengers.push(new Passenger(destination.id, this.time, size));
      this.evaluateOverload(station);
      this.syncHud();
      return true;
    }

    evaluateOverload(station) {
      if (station.waitingPeople() > this.overloadLimit(station)) {
        if (station.overloadRemaining === null) {
          station.overloadRemaining = CONFIG.overloadGrace;
        }
      } else {
        station.overloadRemaining = null;
      }
    }

    updateOverloadTimers(dt) {
      for (const station of this.stations) {
        if (station.overloadRemaining === null) {
          continue;
        }

        station.overloadRemaining -= dt;
        if (station.overloadRemaining <= 0) {
          station.overloadRemaining = 0;
          this.endGame();
          return;
        }
      }
    }

    onDelivery(count, station, line, meta) {
      if (count <= 0) {
        return;
      }
      const info = meta || {};
      const avgWait = Number.isFinite(info.avgWait) ? info.avgWait : 0;
      const loadFactor = Number.isFinite(info.loadFactor) ? info.loadFactor : 0;
      const waitingBefore = Number.isFinite(info.waitingBefore) ? info.waitingBefore : 0;
      const waitQuality = U.clamp(1.32 - avgWait / 52, 0.55, 1.25);
      const crowdQuality = U.clamp(1.24 - Math.max(0, loadFactor - 0.58) * 0.9, 0.6, 1.08);
      const evacuationQuality = U.clamp(
        1.2 - waitingBefore / Math.max(1, this.overloadLimit(station) * 0.82),
        0.6,
        1.08
      );
      const quality = waitQuality * 0.46 + crowdQuality * 0.3 + evacuationQuality * 0.24;
      const gained = count * 0.15 * quality;

      this.score += gained;
      this.delivered += count;
      this.qualityAccum += quality * count;
      this.qualityPeople += count;
      this.addPopup(station.x, station.y - 32, `+${U.formatPeople(count)}`, line.color);
      this.syncHud();
      this.markDirty();
    }

    onBoard(count, station) {
      if (count <= 0) {
        return;
      }
      station.countChangedAt = this.time;
      this.syncHud();
      if (this.selectedStationId === station.id) {
        this.updateStationPanel();
      }
    }

    requeuePassengers(station, passengers) {
      if (!station || !passengers || passengers.length === 0) {
        return;
      }

      for (const passenger of passengers) {
        passenger.bornAt = this.time;
        station.passengers.push(passenger);
      }

      this.evaluateOverload(station);
    }

    addPopup(x, y, text, color) {
      this.popups.push({
        x,
        y,
        text,
        color,
        life: 0.95,
        maxLife: 0.95
      });
    }

    updatePopups(dt) {
      for (const popup of this.popups) {
        popup.life -= dt;
      }
      this.popups = this.popups.filter((popup) => popup.life > 0);
    }

    endGame() {
      if (this.over) {
        return;
      }

      this.over = true;
      this.drag = null;
      this.pinch = null;
      this.hover = { station: null, segment: null, district: null };
      this.inspectedStation = null;
      this.closePoiPanel();
      this.closeStationPanel();
      this.canvas.style.cursor = 'default';
      this.hideToast();
      this.pauseOverlayEl.classList.add('is-hidden');
      this.updateCoachHint();

      this.finalScoreEl.textContent = U.formatPeople(this.score);
      this.finalDeliveredEl.textContent = `${U.formatPeople(this.delivered)}人`;
      this.gameOverEl.classList.remove('is-hidden');
      this.gameOverEl.setAttribute('aria-hidden', 'false');
      this.syncControls();
    }

    hideGameOver() {
      this.gameOverEl.classList.add('is-hidden');
      this.gameOverEl.setAttribute('aria-hidden', 'true');
    }

    hidePause() {
      this.pauseOverlayEl.classList.add('is-hidden');
    }

    selectLine(index) {
      if (!Number.isFinite(index)) {
        return;
      }

      const clamped = U.clamp(index, 0, this.lines.length - 1);
      if (clamped === this.selectedLineIndex) {
        this.syncControls();
        if (this.linePanel && !this.linePanel.classList.contains('is-hidden')) {
          this.updateLinePanel();
        }
        return;
      }

      this.drag = null;
      this.selectedLineIndex = clamped;
      this.syncControls();
      this.updateCursor();
      this.scrollLineIntoView(clamped);
      if (this.linePanel && !this.linePanel.classList.contains('is-hidden')) {
        this.updateLinePanel();
      }
    }

    scrollLineIntoView(index) {
      if (!this.linePicker) {
        return;
      }
      const button = this.linePicker.children[index];
      if (!button) {
        return;
      }
      const left = button.offsetLeft;
      const right = left + button.offsetWidth;
      if (left < this.linePicker.scrollLeft) {
        this.linePicker.scrollLeft = left - 6;
      } else if (right > this.linePicker.scrollLeft + this.linePicker.clientWidth) {
        this.linePicker.scrollLeft = right - this.linePicker.clientWidth + 6;
      }
    }

    rebuildLinePicker() {
      if (!this.linePicker) {
        return;
      }
      this.linePicker.innerHTML = '';
      this.lines.forEach((line, index) => {
        const button = document.createElement('button');
        button.className = 'line-btn';
        button.type = 'button';
        button.dataset.line = String(index);
        button.style.setProperty('--line-color', line.color);
        button.style.setProperty('--line-contrast', line.contrast);
        button.title = `${line.name}（${index + 1}）`;
        button.setAttribute('aria-label', `选择${line.name}`);

        const dot = document.createElement('span');
        dot.className = 'line-dot';

        const name = document.createElement('span');
        name.className = 'line-name';
        name.textContent = line.name;

        const key = document.createElement('span');
        key.className = 'line-key';
        key.textContent = index < 9 ? String(index + 1) : '·';

        button.append(dot, name, key);
        this.linePicker.appendChild(button);
      });
      this.lineButtons = Array.from(this.linePicker.querySelectorAll('.line-btn'));
    }

    lineModel(line) {
      return (line && TRAIN_MODELS[line.trainModel]) || TRAIN_MODELS.b6;
    }

    openLinePanel() {
      const line = this.selectedLine;
      if (!line || !this.linePanel) {
        return;
      }
      this.closeStationPanel();
      this.closePoiPanel();
      this.drag = null;
      this.updateLinePanel();
      this.linePanel.classList.remove('is-hidden');
      this.linePanel.setAttribute('aria-hidden', 'false');
    }

    closeLinePanel() {
      if (!this.linePanel) {
        return;
      }
      this.linePanel.classList.add('is-hidden');
      this.linePanel.setAttribute('aria-hidden', 'true');
      if (this.lineNameInput) {
        this.lineNameInput.blur();
      }
    }

    updateLinePanel() {
      const line = this.selectedLine;
      if (!line || !this.linePanel) {
        return;
      }

      const model = this.lineModel(line);
      const trains = line.trains.length;
      const total = line.trainCapacity();
      this.linePanel.style.setProperty('--line-accent', line.color);
      if (this.lineAccent) {
        this.lineAccent.style.background = line.color;
      }
      if (this.linePanelCode) {
        this.linePanelCode.textContent = `LINE ${this.selectedLineIndex + 1}`;
      }
      if (this.linePanelTitle) {
        this.linePanelTitle.textContent = line.name;
      }
      if (this.linePanelSub) {
        this.linePanelSub.textContent = `${line.stations.length} 站 · ${trains} 列 · 单列定员 ${model.capacity.toLocaleString('zh-CN')} 人`;
      }
      if (this.lineNameInput && document.activeElement !== this.lineNameInput) {
        this.lineNameInput.value = line.name;
      }
      if (this.lineStationCountEl) {
        this.lineStationCountEl.textContent = String(line.stations.length);
      }
      if (this.lineTrainTotalEl) {
        this.lineTrainTotalEl.textContent = String(trains);
      }
      if (this.lineCapacityEl) {
        this.lineCapacityEl.textContent = model.capacity.toLocaleString('zh-CN');
      }
      if (this.lineTotalCapacityEl) {
        this.lineTotalCapacityEl.textContent = total.toLocaleString('zh-CN');
      }
      if (this.lineTrainCountValue) {
        this.lineTrainCountValue.textContent = `${trains} / ${CONFIG.maxTrainsPerLine}`;
      }
      if (this.lineTrainMinus) {
        this.lineTrainMinus.disabled = trains <= 1;
      }
      if (this.lineTrainPlus) {
        this.lineTrainPlus.disabled = trains >= CONFIG.maxTrainsPerLine;
      }
      this.lineModelButtons.forEach((button) => {
        button.classList.toggle('is-active', button.dataset.lineModel === line.trainModel);
      });

      if (this.trainRoster) {
        this.trainRoster.innerHTML = '';
        line.trains.forEach((train, index) => {
          const row = document.createElement('div');
          row.className = 'train-row';

          const label = document.createElement('span');
          label.textContent = `列车 ${index + 1}`;

          const info = document.createElement('em');
          info.textContent = `${train.model.name} · ${train.capacity.toLocaleString('zh-CN')}人`;

          const select = document.createElement('select');
          select.dataset.trainModel = String(index);
          select.setAttribute('aria-label', `列车 ${index + 1} 车型`);
          for (const id of TRAIN_MODEL_ORDER) {
            const option = document.createElement('option');
            option.value = id;
            option.textContent = TRAIN_MODELS[id].name;
            option.selected = train.modelId === id;
            select.appendChild(option);
          }

          row.append(label, info, select);
          this.trainRoster.appendChild(row);
        });
      }

      this.updateMergeOptions(line);
    }

    updateMergeOptions(line) {
      if (!this.mergeLineSelect || !this.lineMergeBtn) {
        return;
      }
      const candidates = this.findMergeCandidates(line);
      this.mergeLineSelect.innerHTML = '';
      if (candidates.length === 0) {
        const option = document.createElement('option');
        option.value = '';
        option.textContent = '没有首末相连的线路';
        this.mergeLineSelect.appendChild(option);
        this.mergeLineSelect.disabled = true;
        this.lineMergeBtn.disabled = true;
        return;
      }
      this.mergeLineSelect.disabled = false;
      this.lineMergeBtn.disabled = false;
      for (const candidate of candidates) {
        const option = document.createElement('option');
        option.value = String(candidate.line.id);
        option.textContent = `${candidate.line.name}（${candidate.line.stations.length} 站）`;
        this.mergeLineSelect.appendChild(option);
      }
    }

    findMergeCandidates(line) {
      if (!line || line.stations.length === 0) {
        return [];
      }
      const result = [];
      for (const other of this.lines) {
        if (other === line || other.stations.length === 0) {
          continue;
        }
        if (this.mergeStationsFor(line, other)) {
          result.push({ line: other });
        }
      }
      return result;
    }

    mergeStationsFor(a, b) {
      const first = a.stations;
      const second = b.stations;
      if (!first.length || !second.length) {
        return null;
      }
      const aStart = first[0];
      const aEnd = first[first.length - 1];
      const bStart = second[0];
      const bEnd = second[second.length - 1];
      if (aEnd === bStart) {
        return first.concat(second.slice(1));
      }
      if (aEnd === bEnd) {
        return first.concat(second.slice(0, -1).reverse());
      }
      if (aStart === bEnd) {
        return second.concat(first.slice(1));
      }
      if (aStart === bStart) {
        return first.slice().reverse().concat(second.slice(1));
      }
      return null;
    }

    mergeSelectedLine() {
      const line = this.selectedLine;
      if (!line || !this.mergeLineSelect) {
        return;
      }
      const targetId = Number(this.mergeLineSelect.value);
      const target = this.lines.find((item) => item.id === targetId && item !== line);
      if (!target) {
        return;
      }
      const merged = this.mergeStationsFor(line, target);
      if (!merged) {
        this.showToast('两条线路的首末站没有相连，无法并线');
        return;
      }

      this.cancelDrag();
      const allTrains = line.trains.concat(target.trains);
      const positions = new Map();
      for (const train of allTrains) {
        positions.set(train, train.getPosition());
      }

      line.stations = merged;
      line.flash = 1;
      for (const train of target.trains) {
        train.line = line;
        line.trains.push(train);
      }

      while (line.trains.length > CONFIG.maxTrainsPerLine) {
        const train = line.trains.pop();
        positions.delete(train);
        const station = train.currentStation || line.stations[0] || null;
        if (station && train.passengers.length > 0) {
          this.requeuePassengers(station, train.passengers);
        }
        train.passengers = [];
        train.visible = false;
      }
      line.trainCount = line.trains.length;

      for (const train of line.trains) {
        train.onRouteChanged(this, positions.get(train) || null);
      }

      this.lines = this.lines.filter((item) => item !== target);
      this.selectedLineIndex = Math.max(0, this.lines.indexOf(line));
      this.rebuildLinePicker();
      this.updateLinePanel();
      this.markDirty();
      this.syncControls();
      this.updateNetworkStats(true);
      this.updateCoachHint();
      this.showToast(`${line.name} 已与 ${target.name} 并线，列车贯通运行`);
    }

    renameSelectedLine() {
      const line = this.selectedLine;
      if (!line || !this.lineNameInput) {
        return;
      }
      const next = this.lineNameInput.value.trim().slice(0, 12);
      if (!next) {
        this.showToast('线路名称不能为空');
        return;
      }
      if (next === line.name) {
        return;
      }
      line.name = next;
      this.rebuildLinePicker();
      this.syncControls();
      this.updateLinePanel();
      this.markDirty();
      this.showToast(`线路已更名为 ${next}`);
    }

    stepLineTrainCount(delta) {
      const line = this.selectedLine;
      if (!line) {
        return;
      }
      const next = U.clamp(
        line.trains.length + delta,
        1,
        CONFIG.maxTrainsPerLine
      );
      if (next === line.trains.length) {
        return;
      }
      line.setTrainCount(next, this);
      this.updateLinePanel();
      this.markDirty();
    }

    setSelectedLineModel(modelId) {
      const line = this.selectedLine;
      if (!line || !TRAIN_MODELS[modelId]) {
        return;
      }
      line.setTrainModel(modelId, this);
      this.updateLinePanel();
      this.markDirty();
    }

    nearestStationTo(x, y) {
      let nearest = null;
      let best = Infinity;
      for (const station of this.stations) {
        const distance = U.dist(x, y, station.x, station.y);
        if (distance < best) {
          best = distance;
          nearest = station;
        }
      }
      return nearest;
    }

    deleteSegment(line, segmentIndex) {
      if (!line || this.over) {
        return;
      }
      if (segmentIndex < 0 || segmentIndex >= line.stations.length - 1) {
        return;
      }

      this.cancelDrag();
      const oldStations = line.stations.slice();
      const left = oldStations.slice(0, segmentIndex + 1);
      const right = oldStations.slice(segmentIndex + 1);
      const oldPositions = new Map();
      for (const train of line.trains) {
        oldPositions.set(train, train.getPosition());
      }

      const bothServiceable = left.length >= 2 && right.length >= 2;
      if (!bothServiceable) {
        const keep = left.length >= right.length ? left : right;
        const orphan = left.length >= right.length ? right[0] : left[0];
        line.stations = keep;
        line.flash = 1;
        for (const train of line.trains) {
          train.onRouteChanged(this, oldPositions.get(train) || null);
        }
        line.trainCount = line.trains.length;
        if (this.linePanel && !this.linePanel.classList.contains('is-hidden')) {
          this.updateLinePanel();
        }
        this.markDirty();
        this.syncHud();
        this.syncControls();
        this.updateNetworkStats(true);
        this.updateCoachHint();
        this.showToast(
          orphan
            ? `已拆除末端线段，${orphan.name} 保留在地图上但暂未接入线路`
            : '已拆除末端线段'
        );
        return;
      }

      const leftIsPrimary = left.length >= right.length;
      const primaryStations = leftIsPrimary ? left : right;
      const secondaryStations = leftIsPrimary ? right : left;
      const primaryTrains = [];
      const secondaryTrains = [];

      for (const train of line.trains) {
        if (!bothServiceable) {
          primaryTrains.push(train);
          continue;
        }
        const onLeft = train.segment < segmentIndex
          || (train.segment === segmentIndex && train.t <= 0.5);
        const goesPrimary = leftIsPrimary ? onLeft : !onLeft;
        if (goesPrimary) {
          primaryTrains.push(train);
        } else {
          secondaryTrains.push(train);
        }
      }

      if (primaryStations.length >= 2 && primaryTrains.length === 0) {
        const train = new Train(line, { modelId: line.trainModel });
        primaryTrains.push(train);
      }
      if (secondaryStations.length >= 2 && secondaryTrains.length === 0) {
        const train = new Train(line, { modelId: line.trainModel });
        secondaryTrains.push(train);
      }

      line.stations = primaryStations;
      line.trains = primaryTrains;
      line.trainCount = primaryTrains.length;
      line.flash = 1;
      for (const train of primaryTrains) {
        train.line = line;
        train.onRouteChanged(this, oldPositions.get(train) || null);
      }

      const definition = this.nextLineDefinition();
      let branchName = definition.name;
      let suffix = 2;
      while (this.lines.some((item) => item.name === branchName)) {
        branchName = `${definition.name}${suffix}`;
        suffix += 1;
      }
      const branch = new MetroLine({
        ...definition,
        name: branchName,
        trainModel: line.trainModel
      });
      this.nextLineId = definition.id + 1;
      branch.stations = secondaryStations;
      branch.trains = secondaryTrains;
      branch.flash = 1;
      for (const train of secondaryTrains) {
        train.line = branch;
        train.onRouteChanged(this, oldPositions.get(train) || null);
      }
      if (branch.trains.length === 0) {
        const train = new Train(branch, { modelId: branch.trainModel });
        train.placeAtFraction(0.5);
        branch.trains.push(train);
      }
      branch.trainCount = branch.trains.length;

      this.lines.push(branch);
      this.selectedLineIndex = Math.max(0, this.lines.indexOf(line));
      this.rebuildLinePicker();
      this.updateLinePanel();
      this.markDirty();
      this.syncHud();
      this.syncControls();
      this.updateNetworkStats(true);
      this.updateCoachHint();
      this.updateCursor();
      this.showToast(`已拆除单段：${line.name} 与 ${branch.name} 现为两条独立线路`);
    }

    nextLineDefinition() {
      const used = new Set(this.lines.map((line) => line.color.toLowerCase()));
      const available = LINE_PALETTE.filter((entry) => !used.has(entry.color.toLowerCase()));
      let name;
      let color;
      if (available.length > 0) {
        const picked = available[Math.floor(Math.random() * available.length)];
        name = picked.name;
        color = picked.color;
      } else {
        name = `线路${this.lines.length + 1}`;
        color = U.generateLineColor(used);
      }
      return {
        id: this.nextLineId,
        name,
        color,
        contrast: U.colorContrast(color)
      };
    }

    addLine() {
      if (this.over) {
        return;
      }
      const definition = this.nextLineDefinition();
      const line = new MetroLine(definition);
      this.nextLineId = definition.id + 1;
      this.lines.push(line);
      this.rebuildLinePicker();
      this.tool = 'network';
      this.selectedLineIndex = this.lines.length - 1;
      this.inspectedStation = null;
      this.syncControls();
      this.updateCoachHint();
      this.updateCursor();
      this.scrollLineIntoView(this.selectedLineIndex);
      this.markDirty();
      if (this.linePanel && !this.linePanel.classList.contains('is-hidden')) {
        this.updateLinePanel();
      }
      this.showToast(`已新建${line.name}，可拖动端点铺设线路`);
    }

    handleSpeedButton(mode) {
      if (this.over) {
        return;
      }

      if (mode === 'pause') {
        this.togglePause();
        return;
      }

      this.paused = false;
      this.speed = mode === 'fast' ? 2 : 1;
      this.syncControls();
    }

    togglePause() {
      if (this.over) {
        return;
      }

      this.paused = !this.paused;
      this.syncControls();
    }

    undoLastStation() {
      if (this.over) {
        return;
      }

      const line = this.selectedLine;
      if (!line || line.stations.length === 0) {
        return;
      }

      this.cancelDrag();
      const oldPositions = new Map();
      for (const train of line.trains) {
        oldPositions.set(train, train.getPosition());
      }
      line.stations.pop();
      line.flash = 1;
      for (const train of line.trains) {
        train.onRouteChanged(this, oldPositions.get(train));
      }

      if (this.linePanel && !this.linePanel.classList.contains('is-hidden')) {
        this.updateLinePanel();
      }
      this.markDirty();
      this.syncHud();
      this.syncControls();
      this.updateCoachHint();
      this.updateCursor();
    }

    setTool(tool) {
      if (!TOOL_NAMES[tool] || this.over) {
        return;
      }

      if (this.tool === tool) {
        this.syncControls();
        return;
      }

      this.cancelDrag();
      this.tool = tool;
      this.inspectedStation = null;
      this.closeStationPanel();
      if (tool !== 'select') {
        this.closePoiPanel();
      }
      this.syncControls();
      this.updateCoachHint();
      this.updateCursor();
    }

    setBuildGrade(grade) {
      if (!GRADES.includes(grade) || this.over) {
        return;
      }

      this.buildGrade = grade;
      if (this.tool !== 'build') {
        this.setTool('build');
      } else {
        this.syncControls();
        this.updateCoachHint();
      }
    }

    setStationGrade(station, grade) {
      if (!station || this.over || !GRADES.includes(grade)) {
        return;
      }
      if (station.grade === grade) {
        return;
      }
      station.grade = grade;
      station.demandTimer = Math.min(station.demandTimer, 2.2);
      station.coverage = this.population.coverageAt(station.x, station.y);
      this.evaluateOverload(station);
      this.markDirty();
      this.syncControls();
      this.updateStationPanel();
      this.showToast(
        `${station.name} 已改为${GRADE_NAMES[grade]} · 承载上限 ${this.overloadLimit(station).toLocaleString('zh-CN')} 人`
      );
    }

    cycleStationGrade(station) {
      if (!station || this.over) {
        return;
      }
      const index = GRADE_ORDER.indexOf(station.grade);
      const next = GRADE_ORDER[(index + 1) % GRADE_ORDER.length];
      this.setStationGrade(station, next);
    }

    getPlacementError(x, y, ignoreStation) {
      const bounds = this.getWorldBounds();
      if (x < bounds.left || x > bounds.right || y < bounds.top || y > bounds.bottom) {
        return `请在${this.currentCityName()}范围内建站`;
      }

      for (const station of this.stations) {
        if (station === ignoreStation) {
          continue;
        }
        if (U.dist(x, y, station.x, station.y) < CONFIG.buildGap) {
          return '离现有站点太近，请换个位置';
        }
      }

      return '';
    }

    tryBuildStation(x, y) {
      if (this.over) {
        return;
      }

      const error = this.getPlacementError(x, y, null);
      if (error) {
        this.showToast(error);
        return;
      }

      const station = this.addStation(x, y, this.buildGrade, this.time);
      this.cityLabels = this.population.labelData();
      this.markDirty();
      this.syncControls();
      this.updateCoachHint();
      this.showToast(`已建设${GRADE_NAMES[this.buildGrade]} ${station.name}`);
    }

    deleteStation(station) {
      if (!station || this.over) {
        return;
      }

      this.cancelDrag();
      const oldPositions = new Map();
      for (const line of this.lines) {
        if (line.hasStation(station)) {
          for (const train of line.trains) {
            oldPositions.set(train, train.getPosition());
          }
          line.stations = line.stations.filter((item) => item !== station);
          line.flash = 1;
        }
      }

      const index = this.stations.indexOf(station);
      if (index >= 0) {
        this.stations.splice(index, 1);
      }
      this.retargetPassengers(station.id);

      const waiting = station.passengers.slice();
      if (waiting.length > 0 && this.stations.length > 0) {
        let nearest = this.stations[0];
        let nearestDistance = Infinity;
        for (const candidate of this.stations) {
          const distance = U.dist(station.x, station.y, candidate.x, candidate.y);
          if (distance < nearestDistance) {
            nearest = candidate;
            nearestDistance = distance;
          }
        }
        this.requeuePassengers(nearest, waiting);
      }

      for (const [train, oldPosition] of oldPositions) {
        train.onRouteChanged(this, oldPosition);
      }

      if (this.inspectedStation === station) {
        this.inspectedStation = null;
      }
      if (this.selectedStationId === station.id) {
        this.closeStationPanel();
      }
      if (this.linePanel && !this.linePanel.classList.contains('is-hidden')) {
        this.updateLinePanel();
      }

      this.markDirty();
      this.syncHud();
      this.syncControls();
      this.updateNetworkStats(true);
      this.updateCoachHint();
      this.updateCursor();
      this.showToast(waiting.length > 0 ? '站点已删除，候车乘客已转移' : '站点已删除');
    }

    retargetPassengers(removedId) {
      const remaining = this.stations;
      const fix = (passenger, holderId) => {
        if (passenger.destId !== removedId) {
          return true;
        }
        if (remaining.length === 0) {
          return false;
        }
        const pool = remaining.filter((item) => item.id !== holderId);
        passenger.destId = U.choice(pool.length > 0 ? pool : remaining).id;
        return true;
      };

      for (const station of this.stations) {
        station.passengers = station.passengers.filter((passenger) => fix(passenger, station.id));
      }
      for (const line of this.lines) {
        for (const train of line.trains) {
          train.passengers = train.passengers.filter((passenger) => fix(passenger, null));
        }
      }
    }

    beginStationMove(station, point) {
      this.drag = {
        type: 'move-station',
        station,
        offsetX: station.x - point.x,
        offsetY: station.y - point.y,
        startX: station.x,
        startY: station.y,
        moved: false
      };
      this.canvas.style.cursor = 'grabbing';
    }

    updateStationMove(point) {
      const drag = this.drag;
      if (!drag || drag.type !== 'move-station') {
        return;
      }

      const bounds = this.getWorldBounds();
      const station = drag.station;
      station.x = U.clamp(point.x + drag.offsetX, bounds.left, bounds.right);
      station.y = U.clamp(point.y + drag.offsetY, bounds.top, bounds.bottom);
      drag.moved = drag.moved || U.dist(station.x, station.y, drag.startX, drag.startY) > 2;

      for (const line of this.lines) {
        if (line.hasStation(station)) {
          for (const train of line.trains) {
            train.updateTransform();
          }
        }
      }
    }

    finishStationMove() {
      const drag = this.drag;
      if (!drag || drag.type !== 'move-station') {
        return;
      }

      const station = drag.station;
      const error = this.getPlacementError(station.x, station.y, station);
      if (error) {
        station.x = drag.startX;
        station.y = drag.startY;
        for (const line of this.lines) {
          if (line.hasStation(station)) {
            for (const train of line.trains) {
              train.updateTransform();
            }
          }
        }
        this.showToast('移动失败：' + error);
      } else if (drag.moved) {
        station.coverage = this.population.coverageAt(station.x, station.y);
        this.markDirty();
      }

      this.drag = null;
      this.syncControls();
      this.updateStationPanel();
      this.updateNetworkStats(true);
      this.updateCursor();
    }

    syncHud() {
      if (this.lastHud.score !== this.score) {
        this.scoreEl.textContent = U.formatPeople(this.score);
        const avgQuality = this.qualityPeople > 0 ? this.qualityAccum / this.qualityPeople : null;
        this.scoreEl.title = `运营得分 ${Math.round(this.score).toLocaleString('zh-CN')} · 平均服务质量 ${avgQuality === null ? '--' : `${Math.round(avgQuality * 100)}%`} · 按有效疏散、换乘效率与拥挤控制结算`;
        this.lastHud.score = this.score;
      }
      if (this.lastHud.delivered !== this.delivered) {
        this.deliveredEl.textContent = U.formatPeople(this.delivered);
        this.deliveredEl.title = `累计运送 ${Math.round(this.delivered).toLocaleString('zh-CN')} 人`;
        this.lastHud.delivered = this.delivered;
      }
      const waiting = this.getWaitingCount();
      if (this.lastHud.waiting !== waiting) {
        this.waitingEl.textContent = U.formatPeople(waiting);
        this.lastHud.waiting = waiting;
      }

      const total = this.population.getTotal();
      if (this.lastHud.population !== total) {
        this.lastHud.population = total;
        if (this.populationEl) {
          this.populationEl.textContent = U.formatPeople(total);
        }
        if (this.populationBlock) {
          this.populationBlock.title = `城市总人口 ${total.toLocaleString('zh-CN')} · 每分钟 ${U.formatGrowth(this.population.getGrowthPerMinute())}`;
        }
      }
    }

    getWaitingCount() {
      let total = 0;
      for (const station of this.stations) {
        total += station.waitingPeople();
      }
      return total;
    }

    syncControls() {
      this.lineButtons.forEach((button) => {
        const active = Number(button.dataset.line) === this.selectedLineIndex;
        button.classList.toggle('is-active', active);
        button.setAttribute('aria-pressed', active ? 'true' : 'false');
      });

      this.toolButtons.forEach((button) => {
        const active = button.dataset.tool === this.tool;
        button.classList.toggle('is-active', active);
        button.setAttribute('aria-pressed', active ? 'true' : 'false');
      });

      this.gradeButtons.forEach((button) => {
        const active = button.dataset.grade === this.buildGrade;
        button.classList.toggle('is-active', active);
        button.setAttribute('aria-pressed', active ? 'true' : 'false');
      });
      if (this.gradePicker) {
        this.gradePicker.classList.toggle('is-muted', this.tool !== 'build');
      }

      const pauseButton = this.speedButtons.find((button) => button.dataset.mode === 'pause');
      const normalButton = this.speedButtons.find((button) => button.dataset.mode === 'normal');
      const fastButton = this.speedButtons.find((button) => button.dataset.mode === 'fast');

      if (pauseButton) {
        pauseButton.classList.toggle('is-active', this.paused);
        pauseButton.setAttribute('aria-pressed', this.paused ? 'true' : 'false');
      }
      if (normalButton) {
        normalButton.classList.toggle('is-active', !this.paused && this.speed === 1);
        normalButton.setAttribute('aria-pressed', !this.paused && this.speed === 1 ? 'true' : 'false');
      }
      if (fastButton) {
        fastButton.classList.toggle('is-active', !this.paused && this.speed === 2);
        fastButton.setAttribute('aria-pressed', !this.paused && this.speed === 2 ? 'true' : 'false');
      }

      if (this.zoomInBtn) {
        this.zoomInBtn.disabled = this.camera.zoom >= CONFIG.maxZoom - 0.001;
      }
      if (this.zoomOutBtn) {
        this.zoomOutBtn.disabled = this.camera.zoom <= CONFIG.minZoom + 0.001;
      }

      const line = this.selectedLine;
      this.undoBtn.disabled = !line || line.stations.length === 0;
      this.pauseOverlayEl.classList.toggle('is-hidden', !this.paused || this.over);
    }

    updateNetworkStats(force) {
      if (!this.networkCoverageEl) {
        return;
      }
      const servedStations = Array.from(this.getServedStations());
      let covered = 0;
      let total = 0;
      for (const district of this.population.districts) {
        total += district.population;
        const hit = servedStations.some((station) => (
          U.dist(station.x, station.y, district.x, district.y) <= district.r * 1.22
        ));
        if (hit) {
          covered += district.population;
        }
      }
      const coverage = total > 0 ? U.clamp(covered / total, 0, 1) : 0;

      const lineCountForStation = new Map();
      for (const line of this.lines) {
        if (line.stations.length < 2) {
          continue;
        }
        const seen = new Set();
        for (const station of line.stations) {
          if (seen.has(station.id)) {
            continue;
          }
          seen.add(station.id);
          lineCountForStation.set(station.id, (lineCountForStation.get(station.id) || 0) + 1);
        }
      }
      let transfers = 0;
      for (const count of lineCountForStation.values()) {
        if (count >= 2) {
          transfers += 1;
        }
      }
      const activeLines = this.lines.filter((line) => line.stations.length >= 2).length;
      const next = {
        coverage: Math.round(coverage * 100),
        lines: activeLines,
        stations: this.stations.length,
        transfers
      };
      const changed = force
        || next.coverage !== this.lastNetworkStats.coverage
        || next.lines !== this.lastNetworkStats.lines
        || next.stations !== this.lastNetworkStats.stations
        || next.transfers !== this.lastNetworkStats.transfers;
      if (!changed) {
        return;
      }
      this.lastNetworkStats = next;
      this.networkCoverageEl.textContent = `${next.coverage}%`;
      if (this.networkCoverageBar) {
        this.networkCoverageBar.style.width = `${next.coverage}%`;
      }
      if (this.networkLinesEl) {
        this.networkLinesEl.textContent = String(next.lines);
      }
      if (this.networkStationsEl) {
        this.networkStationsEl.textContent = String(next.stations);
      }
      if (this.networkTransfersEl) {
        this.networkTransfersEl.textContent = String(next.transfers);
      }
    }

    refreshMapUi() {
      const name = this.currentCityName();
      const short = name.replace(/市$/, '');
      const blueprint = CityMap && CityMap.blueprint ? CityMap.blueprint : null;
      document.title = `${name}地铁 — 城市客流规划`;
      if (this.brandNameEl) {
        this.brandNameEl.textContent = `${short}地铁`;
      }
      if (this.brandSubEl) {
        this.brandSubEl.textContent = blueprint && blueprint.en
          ? `${blueprint.en} TRANSIT`
          : 'METRO TRANSIT';
      }
      if (this.mapBadgeEl) {
        this.mapBadgeEl.textContent = blueprint && blueprint.source === 'import'
          ? '导入地图'
          : `${short}蓝本`;
      }
      if (this.mapCurrentEl) {
        this.mapCurrentEl.textContent = name;
      }
      if (CityMap) {
        const stats = CityMap.stats;
        const activeBlueprint = CityMap.blueprint;
        if (this.mapMetaEl && stats && activeBlueprint) {
          this.mapMetaEl.textContent = `${stats.districts} 个片区 · ${stats.arterial + stats.secondary + stats.local} 条道路 · ${(activeBlueprint.landmarks || []).length} 处地标`;
        }
        this.mapButtons.forEach((button) => {
          const active = activeBlueprint
            && activeBlueprint.source !== 'import'
            && button.dataset.map === activeBlueprint.id;
          button.classList.toggle('is-active', active);
        });
      }
    }

    updateCoachHint() {
      let text = '';
      if (this.over) {
        text = '';
      } else if (this.tool === 'build') {
        text = this.stations.length === 0
          ? `点击${this.currentCityName()}空旷处放置第一个站点 · 拖拽空白处平移地图`
          : `在空白街区点击放置${GRADE_NAMES[this.buildGrade]} · 点击站点打开档案与改名`;
      } else if (this.tool === 'select') {
        text = '点击片区、镇街或地标查看人口、岗位、设施与地铁覆盖详情';
      } else if (this.tool === 'move') {
        text = '拖动站点调整位置，线路与列车会同步移动';
      } else if (this.tool === 'delete') {
        text = '点击站点删除，经过该站的线路会自动重排';
      } else if (this.stations.length === 0) {
        text = '切换到“建站”模式，先在城市中放置站点';
      } else if (!this.lines.some((line) => line.stations.length >= 2)) {
        text = '从一个站点拖向另一个站点，铺设第一条线路';
      }

      const lineExists = this.lines.some((line) => line.stations.length >= 2);
      const shouldShow = !this.over && (this.tool === 'select'
        ? !this.selectedPoiId && this.selectedStationId === null
        : (this.tool !== 'network' || !lineExists));
      this.coachTextEl.textContent = text;
      this.coachHintEl.classList.toggle('is-hidden', !shouldShow);

      if (this.tool === 'build') {
        this.tipsEl.textContent = '点击放置站点 · 点击站点改名/换站级 · 拖拽空白平移';
      } else if (this.tool === 'select') {
        this.tipsEl.textContent = '点击片区或地标查看详情 · 点击空白收起面板 · 拖拽平移';
      } else if (this.tool === 'move') {
        this.tipsEl.textContent = '拖动站点调整位置 · 拖拽空白处平移 · 滚轮缩放';
      } else if (this.tool === 'delete') {
        this.tipsEl.textContent = '点击站点删除 · 拖拽空白处平移 · 滚轮缩放';
      } else {
        this.tipsEl.textContent = '拖动端点延伸线路 · 点击站点查看档案 · 双击切换站级';
      }
    }

    panBy(dx, dy) {
      this.cameraTween = null;
      this.camera.x += dx / this.camera.zoom;
      this.camera.y += dy / this.camera.zoom;
      this.clampCamera();
      this.markDirty();
    }

    focusOnPoint(x, y, zoom) {
      const targetZoom = U.clamp(zoom || 1.05, CONFIG.minZoom, CONFIG.maxZoom);
      const panelBias = Math.min(320, this.width * 0.34) / 2;
      this.cameraTween = {
        elapsed: 0,
        duration: 0.62,
        fromX: this.camera.x,
        fromY: this.camera.y,
        fromZoom: this.camera.zoom,
        toX: x + panelBias / targetZoom,
        toY: y,
        toZoom: targetZoom
      };
    }

    updateCameraTween(dt) {
      const tween = this.cameraTween;
      if (!tween) {
        return;
      }
      tween.elapsed += dt;
      const t = U.clamp(tween.elapsed / tween.duration, 0, 1);
      const eased = 1 - Math.pow(1 - t, 3);
      this.camera.x = U.lerp(tween.fromX, tween.toX, eased);
      this.camera.y = U.lerp(tween.fromY, tween.toY, eased);
      this.camera.zoom = U.lerp(tween.fromZoom, tween.toZoom, eased);
      this.clampCamera();
      if (t >= 1) {
        this.cameraTween = null;
      }
    }

    zoomAt(screenX, screenY, nextZoom) {
      this.cameraTween = null;
      const zoom = U.clamp(nextZoom, CONFIG.minZoom, CONFIG.maxZoom);
      if (Math.abs(zoom - this.camera.zoom) < 0.0001) {
        return;
      }

      const anchor = this.screenToWorld(screenX, screenY);
      this.camera.zoom = zoom;
      this.camera.x = anchor.x - (screenX - this.width / 2) / zoom;
      this.camera.y = anchor.y - (screenY - this.height / 2) / zoom;
      this.clampCamera();
      this.markDirty();
      this.syncControls();
    }

    zoomBy(factor) {
      this.zoomAt(this.width / 2, this.height / 2, this.camera.zoom * factor);
    }

    fitCity() {
      const zoom = U.clamp(
        Math.min((this.width - 36) / WORLD.width, (this.height - 36) / WORLD.height),
        CONFIG.minZoom,
        1.2
      );
      this.camera.x = WORLD.width / 2;
      this.camera.y = WORLD.height / 2;
      this.camera.zoom = zoom;
      this.clampCamera();
      this.markDirty();
      this.syncControls();
    }

    onWheel(event) {
      if (this.over) {
        return;
      }
      event.preventDefault();
      const point = this.pointerFromEvent(event);
      const factor = Math.exp(-event.deltaY * 0.0014);
      this.zoomAt(point.x, point.y, this.camera.zoom * factor);
    }

    showToast(message) {
      window.clearTimeout(this.toastTimer);
      this.toastEl.textContent = message;
      this.toastEl.classList.add('is-visible');
      this.toastTimer = window.setTimeout(() => {
        this.toastEl.classList.remove('is-visible');
      }, 1900);
    }

    hideToast() {
      window.clearTimeout(this.toastTimer);
      this.toastTimer = null;
      this.toastEl.classList.remove('is-visible');
    }

    onKeyDown(event) {
      if (event.repeat) {
        return;
      }

      const tagName = event.target && event.target.tagName;
      const typing = tagName === 'INPUT' || tagName === 'TEXTAREA' || tagName === 'SELECT';
      const archiveOpen = !this.archiveDialog.classList.contains('is-hidden');
      const saveShortcut = (event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 's';

      if (archiveOpen) {
        if (event.key === 'Escape') {
          event.preventDefault();
          this.closeArchive();
        } else if (saveShortcut) {
          event.preventDefault();
          this.saveLocal({ automatic: false, silent: false });
        }
        return;
      }

      if (typing) {
        return;
      }

      if (saveShortcut) {
        event.preventDefault();
        this.saveLocal({ automatic: false, silent: false });
        return;
      }

      if (this.over) {
        if (event.key.toLowerCase() === 'r' || event.key === 'Enter') {
          event.preventDefault();
          this.handleReset(false);
        }
        return;
      }

      if (event.code === 'Space') {
        if (tagName === 'BUTTON' || tagName === 'A') {
          return;
        }
        event.preventDefault();
        this.togglePause();
        return;
      }

      if (event.key === '+' || event.key === '=') {
        event.preventDefault();
        this.zoomBy(1.25);
        return;
      }

      if (event.key === '-' || event.key === '_') {
        event.preventDefault();
        this.zoomBy(1 / 1.25);
        return;
      }

      if (event.key === '0') {
        event.preventDefault();
        this.fitCity();
        return;
      }

      const key = event.key.toLowerCase();
      if (key === 'arrowleft' || key === 'arrowright' || key === 'arrowup' || key === 'arrowdown') {
        event.preventDefault();
        const step = event.shiftKey ? 260 : 110;
        if (key === 'arrowleft') this.panBy(step, 0);
        if (key === 'arrowright') this.panBy(-step, 0);
        if (key === 'arrowup') this.panBy(0, step);
        if (key === 'arrowdown') this.panBy(0, -step);
        return;
      }

      const lineShortcut = Number(event.key);
      if (Number.isInteger(lineShortcut) && lineShortcut >= 1 && lineShortcut <= this.lines.length) {
        this.setTool('network');
        this.selectLine(lineShortcut - 1);
        return;
      }

      if (key === 'escape') {
        if (this.drag) {
          this.cancelDrag();
        } else if (this.selectedStationId !== null) {
          this.closeStationPanel();
        } else if (this.selectedPoiId) {
          this.closePoiPanel();
        } else {
          this.setTool('select');
        }
        return;
      }

      if (key === 'z') {
        event.preventDefault();
        this.undoLastStation();
      } else if (key === 'b') {
        this.setTool('build');
      } else if (key === 'v') {
        this.setTool('select');
      } else if (key === 'l') {
        this.setTool('network');
      } else if (key === 'm') {
        this.setTool('move');
      } else if (key === 'x') {
        this.setTool('delete');
      }
    }

    pointerFromEvent(event) {
      const rect = this.canvas.getBoundingClientRect();
      const width = Math.max(1, rect.width);
      const height = Math.max(1, rect.height);
      return {
        x: (event.clientX - rect.left) * (this.width / width),
        y: (event.clientY - rect.top) * (this.height / height)
      };
    }

    onPointerDown(event) {
      if (event.pointerType === 'mouse' && event.button !== 0) {
        return;
      }

      const point = this.pointerFromEvent(event);

      if (event.pointerType === 'touch') {
        this.touchPoints.set(event.pointerId, point);
        if (this.touchPoints.size === 2) {
          this.startPinch();
          return;
        }
        if (this.touchPoints.size > 2) {
          return;
        }
      }

      this.pointer = { x: point.x, y: point.y, inside: true };

      if (this.over) {
        return;
      }

      event.preventDefault();
      this.inspectedStation = null;
      const world = this.screenToWorld(point.x, point.y);

      if (this.tool === 'select') {
        this.beginPan(point);
        return;
      }

      if (this.tool === 'delete') {
        const station = this.hitStation(world.x, world.y);
        if (station) {
          this.deleteStation(station);
          return;
        }
        const segment = this.hitSegment(world.x, world.y);
        if (segment) {
          this.deleteSegment(segment.line, segment.index);
          return;
        }
        this.beginPan(point);
        return;
      }

      if (this.tool === 'move') {
        const station = this.hitStation(world.x, world.y);
        if (station) {
          this.beginStationMove(station, world);
          return;
        }
        this.beginPan(point);
        return;
      }

      if (this.tool === 'build') {
        this.beginPan(point);
        return;
      }

      const station = this.hitStation(world.x, world.y);
      if (station) {
        this.beginStationDrag(station);
        return;
      }

      const segment = this.hitSegment(world.x, world.y);
      if (segment) {
        this.beginInsertDrag(segment);
        return;
      }

      this.beginPan(point);
    }

    onPointerMove(event) {
      const point = this.pointerFromEvent(event);

      if (event.pointerType === 'touch' && this.touchPoints.has(event.pointerId)) {
        this.touchPoints.set(event.pointerId, point);
      }

      if (this.pinch && this.touchPoints.size >= 2) {
        this.updatePinch();
        return;
      }

      this.pointer = {
        x: point.x,
        y: point.y,
        inside: point.x >= 0 && point.x <= this.width && point.y >= 0 && point.y <= this.height
      };

      if (this.drag) {
        if (this.drag.type === 'move-station') {
          this.updateStationMove(this.screenToWorld(point.x, point.y));
        } else if (this.drag.type === 'pan') {
          this.updatePan(point);
        }
        this.canvas.style.cursor = 'grabbing';
        return;
      }

      if (this.over) {
        this.canvas.style.cursor = 'default';
        return;
      }

      const world = this.screenToWorld(point.x, point.y);
      this.hover = this.findHover(world.x, world.y);
      this.updateCursor();
    }

    onPointerUp(event) {
      const wasPinch = Boolean(this.pinch);
      if (event.pointerType === 'touch') {
        this.touchPoints.delete(event.pointerId);
        if (this.pinch && this.touchPoints.size < 2) {
          this.pinch = null;
        }
      }
      if (wasPinch) {
        this.drag = null;
        this.updateCursor();
        return;
      }

      if (!this.drag) {
        return;
      }

      const point = this.pointerFromEvent(event);
      this.pointer = { x: point.x, y: point.y, inside: true };

      if (this.drag.type === 'pan') {
        this.finishPan(point);
      } else if (this.drag.type === 'move-station') {
        this.finishStationMove();
      } else {
        this.finishDrag();
      }

      const world = this.screenToWorld(point.x, point.y);
      this.hover = this.findHover(world.x, world.y);
      this.updateCursor();
    }

    startPinch() {
      const points = Array.from(this.touchPoints.values());
      if (points.length < 2) {
        return;
      }

      this.cancelDrag();
      const center = {
        x: (points[0].x + points[1].x) / 2,
        y: (points[0].y + points[1].y) / 2
      };
      const distance = U.dist(points[0].x, points[0].y, points[1].x, points[1].y);

      this.pinch = {
        distance: Math.max(8, distance),
        startZoom: this.camera.zoom,
        anchor: this.screenToWorld(center.x, center.y)
      };
    }

    updatePinch() {
      if (!this.pinch) {
        return;
      }

      const points = Array.from(this.touchPoints.values());
      if (points.length < 2) {
        return;
      }

      const center = {
        x: (points[0].x + points[1].x) / 2,
        y: (points[0].y + points[1].y) / 2
      };
      const distance = U.dist(points[0].x, points[0].y, points[1].x, points[1].y);
      const zoom = U.clamp(
        this.pinch.startZoom * (distance / this.pinch.distance),
        CONFIG.minZoom,
        CONFIG.maxZoom
      );

      this.camera.zoom = zoom;
      this.camera.x = this.pinch.anchor.x - (center.x - this.width / 2) / zoom;
      this.camera.y = this.pinch.anchor.y - (center.y - this.height / 2) / zoom;
      this.clampCamera();
      this.markDirty();
    }

    cancelInteraction() {
      this.pinch = null;
      this.touchPoints.clear();
      this.cancelDrag();
    }

    beginPan(point) {
      this.cameraTween = null;
      this.drag = {
        type: 'pan',
        start: { x: point.x, y: point.y },
        camera: { x: this.camera.x, y: this.camera.y },
        moved: false
      };
      this.canvas.style.cursor = 'grabbing';
    }

    updatePan(point) {
      const drag = this.drag;
      if (!drag || drag.type !== 'pan') {
        return;
      }

      const dx = (point.x - drag.start.x) / this.camera.zoom;
      const dy = (point.y - drag.start.y) / this.camera.zoom;
      this.camera.x = drag.camera.x - dx;
      this.camera.y = drag.camera.y - dy;
      this.clampCamera();
      if (Math.hypot(point.x - drag.start.x, point.y - drag.start.y) > 4) {
        drag.moved = true;
      }
    }

    finishPan(point) {
      const drag = this.drag;
      this.drag = null;
      if (!drag) {
        return;
      }

      if (!drag.moved) {
        const world = this.screenToWorld(point.x, point.y);
        const poiHit = () => (!CityMap || !CityMap.hitPoi
          ? null
          : CityMap.hitPoi(
            this.camera,
            { width: this.width, height: this.height },
            point.x,
            point.y
          ));

        if (this.tool === 'select') {
          const station = this.hitStation(world.x, world.y);
          if (station) {
            this.inspectedStation = station;
            this.inspectUntil = this.animTime + 3.6;
            this.openStationPanel(station);
          } else {
            const segmentHit = this.hitSegment(world.x, world.y);
            if (segmentHit) {
              this.selectLine(segmentHit.line.id);
              this.openLinePanel();
            } else {
              const poi = poiHit();
              const district = poi
                ? null
                : (CityMap && CityMap.hitDistrict
                  ? CityMap.hitDistrict(world.x, world.y)
                  : null);
              if (poi) {
                this.openPoiPanel(poi.id);
              } else if (district) {
                this.openPoiPanel(district.id);
              } else {
                this.closeStationPanel();
                this.closePoiPanel();
              }
            }
          }
        } else {
          const station = this.tool === 'build' ? this.hitStation(world.x, world.y) : null;
          const poi = station ? null : poiHit();

          if (station) {
            this.inspectedStation = station;
            this.inspectUntil = this.animTime + 3.6;
            this.openStationPanel(station);
          } else if (poi) {
            this.openPoiPanel(poi.id);
          } else {
            this.closeStationPanel();
            if (this.selectedPoiId) {
              this.closePoiPanel();
            } else if (this.tool === 'build' && !this.over) {
              this.tryBuildStation(world.x, world.y);
            }
          }
        }
      } else {
        this.markDirty();
      }

      this.syncControls();
      this.updateCursor();
    }

    beginStationDrag(station) {
      const line = this.selectedLine;
      if (!line) {
        return;
      }

      if (line.stations.length === 0) {
        this.drag = {
          type: 'new',
          line,
          startStation: station
        };
        this.canvas.style.cursor = 'grabbing';
        return;
      }

      if (line.stations.length === 1 && line.stations[0] === station) {
        this.drag = {
          type: 'single',
          line,
          startStation: station
        };
        this.canvas.style.cursor = 'grabbing';
        return;
      }

      if (line.isEndpoint(station)) {
        this.drag = {
          type: 'extend',
          line,
          startStation: station,
          side: line.stations[0] === station ? 'start' : 'end'
        };
        this.canvas.style.cursor = 'grabbing';
        return;
      }

      this.inspectedStation = station;
      this.inspectUntil = this.animTime + 3.6;
      this.openStationPanel(station);
    }

    beginInsertDrag(segmentInfo) {
      const { line, index } = segmentInfo;
      this.selectLine(line.id);
      this.drag = {
        type: 'insert',
        line,
        segmentIndex: index,
        startStation: line.stations[index],
        endStation: line.stations[index + 1]
      };
      this.canvas.style.cursor = 'grabbing';
    }

    cancelDrag() {
      if (!this.drag) {
        return;
      }

      if (this.drag.type === 'move-station') {
        const drag = this.drag;
        drag.station.x = drag.startX;
        drag.station.y = drag.startY;
        for (const line of this.lines) {
          if (line.hasStation(drag.station)) {
            for (const train of line.trains) {
              train.updateTransform();
            }
          }
        }
      }

      this.drag = null;
      this.updateCursor();
    }

    finishDrag() {
      const drag = this.drag;
      if (!drag) {
        return;
      }

      const world = this.pointerWorld();
      const target = this.hitStation(world.x, world.y);
      if (!target) {
        this.drag = null;
        return;
      }

      if (target === drag.startStation) {
        this.inspectedStation = target;
        this.inspectUntil = this.animTime + 3.6;
        this.drag = null;
        this.openStationPanel(target);
        this.updateCursor();
        return;
      }

      if (!this.isTargetValid(drag, target)) {
        if (drag.line.hasStation(target)) {
          this.showToast('这个站点已经在这条线路上');
        } else {
          this.showToast('请把线路拖到一个空白站点上');
        }
        this.drag = null;
        return;
      }

      const line = drag.line;
      const oldPositions = new Map();
      for (const train of line.trains) {
        oldPositions.set(train, train.getPosition());
      }
      line.flash = 1;

      if (drag.type === 'new') {
        line.stations = [drag.startStation, target];
        line.resetTrains(this);
      } else if (drag.type === 'single') {
        line.stations.push(target);
        line.resetTrains(this);
      } else if (drag.type === 'extend') {
        if (drag.side === 'start') {
          line.stations.unshift(target);
        } else {
          line.stations.push(target);
        }
        for (const train of line.trains) {
          train.onRouteChanged(this, oldPositions.get(train));
        }
      } else if (drag.type === 'insert') {
        line.stations.splice(drag.segmentIndex + 1, 0, target);
        for (const train of line.trains) {
          train.onRouteChanged(this, oldPositions.get(train));
        }
      }

      this.drag = null;
      this.markDirty();
      this.syncHud();
      this.syncControls();
      this.updateCoachHint();
      if (this.linePanel && !this.linePanel.classList.contains('is-hidden')) {
        this.updateLinePanel();
      }
    }

    isTargetValid(drag, target) {
      if (!target) {
        return false;
      }
      if (target === drag.startStation) {
        return false;
      }
      return !drag.line.hasStation(target);
    }

    hitStation(x, y) {
      const limit = Math.max(CONFIG.stationHitRadius, 9 / this.camera.zoom);
      let best = null;
      let bestDistance = limit * limit;

      for (const station of this.stations) {
        const dx = x - station.x;
        const dy = y - station.y;
        const distance = dx * dx + dy * dy;
        if (distance <= bestDistance) {
          best = station;
          bestDistance = distance;
        }
      }

      return best;
    }

    hitSegment(x, y) {
      const threshold = CONFIG.lineWidth / 2 + Math.max(3, 7 / this.camera.zoom);
      const thresholdSq = threshold * threshold;
      let best = null;

      for (const line of this.lines) {
        for (let index = 0; index < line.stations.length - 1; index += 1) {
          const a = line.stations[index];
          const b = line.stations[index + 1];
          const hit = U.pointSegment(x, y, a.x, a.y, b.x, b.y);

          if (hit.d2 > thresholdSq) {
            continue;
          }

          const preference = line === this.selectedLine ? 12 : 0;
          const score = hit.d2 - preference;
          if (!best || score < best.score) {
            best = {
              line,
              index,
              d2: hit.d2,
              score
            };
          }
        }
      }

      return best;
    }

    findHover(x, y) {
      const station = this.hitStation(x, y);
      if (station) {
        return { station, segment: null, district: null };
      }

      const segment = this.hitSegment(x, y);
      if (segment) {
        return { station: null, segment, district: null };
      }

      return {
        station: null,
        segment: null,
        district: this.population.districtAt(x, y)
      };
    }

    isStationActionable(station) {
      const line = this.selectedLine;
      if (!line) {
        return false;
      }
      if (line.stations.length === 0) {
        return true;
      }
      if (line.stations.length === 1 && line.stations[0] === station) {
        return true;
      }
      return line.isEndpoint(station);
    }

    updateCursor() {
      if (this.over) {
        this.canvas.style.cursor = 'default';
        return;
      }
      if (this.drag) {
        this.canvas.style.cursor = 'grabbing';
        return;
      }

      if (this.tool === 'select') {
        const poiHover = CityMap && CityMap.hitPoi
          ? CityMap.hitPoi(
            this.camera,
            { width: this.width, height: this.height },
            this.pointer.x,
            this.pointer.y
          )
          : null;
        let districtHover = null;
        if (!poiHover && CityMap && CityMap.hitDistrict) {
          const world = this.screenToWorld(this.pointer.x, this.pointer.y);
          districtHover = CityMap.hitDistrict(world.x, world.y);
        }
        this.canvas.style.cursor = this.hover.station || poiHover || districtHover
          ? 'pointer'
          : 'default';
        return;
      }

      if (this.tool === 'build') {
        this.canvas.style.cursor = 'crosshair';
        return;
      }

      if (this.tool === 'move') {
        this.canvas.style.cursor = 'grab';
        return;
      }

      if (this.tool === 'delete') {
        this.canvas.style.cursor = this.hover.station || this.hover.segment ? 'pointer' : 'grab';
        return;
      }

      if (this.hover.station && this.isStationActionable(this.hover.station)) {
        this.canvas.style.cursor = 'grab';
        return;
      }
      if (this.hover.segment) {
        this.canvas.style.cursor = 'grab';
        return;
      }
      if (
        CityMap && CityMap.hitPoi
        && CityMap.hitPoi(
          this.camera,
          { width: this.width, height: this.height },
          this.pointer.x,
          this.pointer.y
        )
      ) {
        this.canvas.style.cursor = 'pointer';
        return;
      }
      this.canvas.style.cursor = 'grab';
    }

    render() {
      const ctx = this.ctx;
      ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      ctx.clearRect(0, 0, this.width, this.height);

      ctx.fillStyle = CONFIG.background;
      ctx.fillRect(0, 0, this.width, this.height);

      if (CityMap && CityMap.drawBase) {
        CityMap.drawBase(
          ctx,
          this.camera,
          { width: this.width, height: this.height },
          this.dpr,
          this.selectedPoiId
        );
      } else if (CityMap) {
        ctx.save();
        this.applyCamera(ctx);
        CityMap.draw(ctx, this.camera.zoom, this.selectedPoiId);
        ctx.restore();
      }

      ctx.save();
      this.applyCamera(ctx);
      if (CityMap && CityMap.drawTraffic) {
        CityMap.drawTraffic(
          ctx,
          this.camera.zoom,
          this.camera,
          { width: this.width, height: this.height }
        );
      }
      ctx.restore();

      if (CityMap && CityMap.drawLabels) {
        CityMap.drawLabels(
          ctx,
          this.camera,
          { width: this.width, height: this.height },
          this.cityLabels,
          this.selectedPoiId
        );
      }

      ctx.save();
      this.applyCamera(ctx);
      this.drawLines(ctx);
      this.drawHoveredSegment(ctx);
      this.drawDragPreview(ctx);
      this.drawTrains(ctx);
      this.drawStations(ctx);
      this.drawTransferPulses(ctx);
      this.drawEndpointHandles(ctx);
      this.drawOverloadRings(ctx);
      this.drawDragTarget(ctx);
      this.drawBuildGhost(ctx);
      ctx.restore();

      this.drawPassengerCounts(ctx);
      this.drawDemandCard(ctx);
      this.drawPopups(ctx);
    }

    drawLines(ctx) {
      const orderedLines = this.lines
        .filter((line) => line.stations.length >= 2)
        .slice()
        .sort((a, b) => {
          const aSelected = a === this.selectedLine ? 1 : 0;
          const bSelected = b === this.selectedLine ? 1 : 0;
          return aSelected - bSelected;
        });

      for (const line of orderedLines) {
        const points = line.stations;
        const selected = line === this.selectedLine;
        const glow = selected ? 0.16 : line.flash * 0.12;

        ctx.save();
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';

        if (glow > 0.005) {
          ctx.strokeStyle = U.hexToRgba(line.color, glow);
          ctx.lineWidth = CONFIG.lineWidth + 10;
          U.traceRoundedPath(ctx, points, CONFIG.cornerRadius);
          ctx.stroke();
        }

        ctx.strokeStyle = CONFIG.background;
        ctx.lineWidth = CONFIG.lineCasing;
        U.traceRoundedPath(ctx, points, CONFIG.cornerRadius);
        ctx.stroke();

        ctx.strokeStyle = line.color;
        ctx.lineWidth = CONFIG.lineWidth;
        U.traceRoundedPath(ctx, points, CONFIG.cornerRadius);
        ctx.stroke();
        ctx.restore();
      }
    }

    drawHoveredSegment(ctx) {
      if (this.tool !== 'network' || this.drag || !this.hover.segment) {
        return;
      }

      const { line, index } = this.hover.segment;
      const a = line.stations[index];
      const b = line.stations[index + 1];
      if (!a || !b) {
        return;
      }

      ctx.save();
      ctx.lineCap = 'round';
      ctx.strokeStyle = U.hexToRgba(line.color, 0.18);
      ctx.lineWidth = CONFIG.lineWidth + 8;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
      ctx.restore();
    }

    drawDragPreview(ctx) {
      if (!this.drag || this.drag.type === 'move-station' || this.drag.type === 'pan') {
        return;
      }

      const drag = this.drag;
      const line = drag.line;
      const pointer = this.pointerWorld();
      const target = this.hitStation(pointer.x, pointer.y);
      const targetPoint = target || pointer;
      let points = null;

      if (drag.type === 'new' || drag.type === 'single') {
        points = [drag.startStation, targetPoint];
      } else if (drag.type === 'extend') {
        points = drag.side === 'start'
          ? [targetPoint, drag.startStation]
          : [drag.startStation, targetPoint];
      } else if (drag.type === 'insert') {
        points = [drag.startStation, targetPoint, drag.endStation];

        ctx.save();
        ctx.lineCap = 'round';
        ctx.strokeStyle = U.hexToRgba(line.color, 0.16);
        ctx.lineWidth = CONFIG.lineWidth + 7;
        ctx.beginPath();
        ctx.moveTo(drag.startStation.x, drag.startStation.y);
        ctx.lineTo(drag.endStation.x, drag.endStation.y);
        ctx.stroke();
        ctx.restore();
      }

      if (!points || points.length < 2) {
        return;
      }

      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = line.color;
      ctx.globalAlpha = 0.65;
      ctx.lineWidth = 4;
      ctx.setLineDash([7, 8]);
      ctx.lineDashOffset = -this.animTime * 18;
      U.traceRoundedPath(ctx, points, 14);
      ctx.stroke();
      ctx.restore();
    }

    drawTrains(ctx) {
      const orderedLines = this.lines
        .filter((line) => line.stations.length >= 2)
        .slice()
        .sort((a, b) => {
          const aSelected = a === this.selectedLine ? 1 : 0;
          const bSelected = b === this.selectedLine ? 1 : 0;
          return aSelected - bSelected;
        });

      for (const line of orderedLines) {
        for (const train of line.trains) {
          if (!train.visible) {
            continue;
          }
          this.drawTrain(ctx, line, train);
        }
      }
    }

    drawTrain(ctx, line, train) {
      const length = train.bodyLength;
      const height = train.bodyHeight;
      const left = -length / 2;
      const top = -height / 2;
      const radius = height / 2;
      const load = U.clamp(train.passengers.length / Math.max(1, train.capacity), 0, 1);

      ctx.save();
      ctx.translate(train.x, train.y);
      ctx.rotate(train.angle);

      ctx.fillStyle = CONFIG.paper;
      ctx.strokeStyle = CONFIG.ink;
      ctx.lineWidth = 1.3;

      if (train.modelId === 'express') {
        ctx.beginPath();
        ctx.moveTo(left + 2, top);
        ctx.lineTo(length / 2 - height * 0.9, top);
        ctx.quadraticCurveTo(length / 2 + 1.5, 0, length / 2 - height * 0.9, height / 2);
        ctx.lineTo(left + 2, height / 2);
        ctx.quadraticCurveTo(left, height / 2, left, 0);
        ctx.quadraticCurveTo(left, top, left + 2, top);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else {
        U.roundedRectPath(ctx, left, top, length, height, radius);
        ctx.fill();
        ctx.stroke();
      }

      ctx.save();
      ctx.beginPath();
      if (train.modelId === 'express') {
        ctx.moveTo(left + 2, top);
        ctx.lineTo(length / 2 - height * 0.9, top);
        ctx.quadraticCurveTo(length / 2 + 1.5, 0, length / 2 - height * 0.9, height / 2);
        ctx.lineTo(left + 2, height / 2);
        ctx.quadraticCurveTo(left, height / 2, left, 0);
        ctx.quadraticCurveTo(left, top, left + 2, top);
      } else {
        U.roundedRectPath(ctx, left, top, length, height, radius);
      }
      ctx.closePath();
      ctx.clip();

      const windowCount = Math.max(4, train.cars);
      const slot = (length - 8) / windowCount;
      const windowWidth = slot * 0.6;
      const windowHeight = height * 0.36;
      const filled = Math.round(load * windowCount);
      for (let index = 0; index < windowCount; index += 1) {
        const x = left + 4 + slot * index + (slot - windowWidth) / 2;
        ctx.fillStyle = index < filled
          ? U.hexToRgba(line.color, 0.78)
          : 'rgba(26, 26, 26, 0.13)';
        U.roundedRectPath(ctx, x, -windowHeight / 2, windowWidth, windowHeight, 1.1);
        ctx.fill();
      }

      ctx.fillStyle = line.color;
      ctx.fillRect(left, height / 2 - 2.2, length, 2.2);
      ctx.restore();

      ctx.strokeStyle = 'rgba(26, 26, 26, 0.2)';
      ctx.lineWidth = 0.8;
      for (let index = 1; index < train.cars; index += 1) {
        const x = left + (length / train.cars) * index;
        ctx.beginPath();
        ctx.moveTo(x, top + 1.6);
        ctx.lineTo(x, height / 2 - 2.6);
        ctx.stroke();
      }

      ctx.restore();
    }

    gradeRadius(grade) {
      const definition = GRADE_DEFS[grade] || GRADE_DEFS.medium;
      return definition.radius;
    }

    stationRadius(station) {
      return this.gradeRadius(station.grade);
    }

    traceStationBody(ctx, station, colors, zoom) {
      const radius = this.stationRadius(station);
      const ringColors = Array.isArray(colors) ? colors : [];
      const ringWidth = Math.max(2.8, radius * 0.44);
      const px = 1 / Math.max(0.08, zoom || this.camera.zoom);
      const outline = 3 * px;
      const outer = radius + ringWidth / 2 + 0.4;

      // 深色外描边（屏幕 3px）+ 纯白底，未连线站点同样醒目。
      ctx.beginPath();
      ctx.arc(0, 0, outer + outline, 0, Math.PI * 2);
      ctx.fillStyle = '#1E242B';
      ctx.fill();

      ctx.beginPath();
      ctx.arc(0, 0, outer + outline * 0.12, 0, Math.PI * 2);
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();

      if (ringColors.length === 0) {
        ctx.beginPath();
        ctx.arc(0, 0, radius, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(30, 36, 43, 0.7)';
        ctx.lineWidth = 1.5 * px;
        ctx.setLineDash([4 * px, 3 * px]);
        ctx.stroke();
        ctx.setLineDash([]);
      } else {
        const count = ringColors.length;
        const gap = count > 1 ? 0.055 : 0;
        ctx.lineCap = 'butt';
        for (let index = 0; index < count; index += 1) {
          const start = -Math.PI / 2 + (Math.PI * 2 * index) / count + gap / 2;
          const end = -Math.PI / 2 + (Math.PI * 2 * (index + 1)) / count - gap / 2;
          ctx.beginPath();
          ctx.arc(0, 0, radius, start, end);
          ctx.strokeStyle = ringColors[index];
          ctx.lineWidth = ringWidth;
          ctx.stroke();
        }
        ctx.beginPath();
        ctx.arc(0, 0, radius - ringWidth / 2 - 0.4, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(30, 36, 43, 0.26)';
        ctx.lineWidth = 0.9 * px;
        ctx.stroke();
      }

      ctx.beginPath();
      ctx.arc(0, 0, radius - ringWidth / 2 - 1.6, 0, Math.PI * 2);
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();

      if (station.grade !== 'small') {
        ctx.beginPath();
        ctx.arc(0, 0, station.grade === 'large' ? 2.2 : 1.5, 0, Math.PI * 2);
        ctx.fillStyle = CONFIG.ink;
        ctx.fill();
      }
    }

    drawStations(ctx) {
      const colorsByStation = new Map();
      for (const line of this.lines) {
        for (const station of line.stations) {
          let colors = colorsByStation.get(station.id);
          if (!colors) {
            colors = [];
            colorsByStation.set(station.id, colors);
          }
          if (colors.indexOf(line.color) === -1) {
            colors.push(line.color);
          }
        }
      }

      for (const station of this.stations) {
        const age = this.time - station.bornAt;
        const spawnScale = 0.58 + 0.42 * U.easeOutCubic(U.clamp(age / 0.38, 0, 1));
        const radius = this.stationRadius(station);
        const ringWidth = Math.max(2.8, radius * 0.44);
        const outerRadius = radius + ringWidth / 2;

        if (age >= 0 && age < 0.9) {
          ctx.save();
          ctx.globalAlpha = (1 - age / 0.9) * 0.24;
          ctx.strokeStyle = CONFIG.ink;
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.arc(station.x, station.y, outerRadius + 3 + age * 30, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }

        ctx.beginPath();
        ctx.arc(station.x, station.y, outerRadius + 2.6, 0, Math.PI * 2);
        ctx.fillStyle = CONFIG.background;
        ctx.fill();

        ctx.save();
        ctx.translate(station.x, station.y);
        ctx.scale(spawnScale, spawnScale);
        this.traceStationBody(ctx, station, colorsByStation.get(station.id), this.camera.zoom);
        ctx.restore();

        if (station.id === this.selectedStationId) {
          const pulse = 0.5 + 0.5 * Math.sin(this.animTime * 3.1);
          ctx.save();
          ctx.strokeStyle = `rgba(26, 26, 26, ${0.34 + pulse * 0.16})`;
          ctx.lineWidth = 1.5 / Math.min(1.4, this.camera.zoom);
          ctx.setLineDash([4, 4]);
          ctx.lineDashOffset = -this.animTime * 7;
          ctx.beginPath();
          ctx.arc(station.x, station.y, outerRadius + 5 + pulse * 1.5, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }

        if (!this.drag && this.hover.station === station && station.id !== this.selectedStationId) {
          ctx.save();
          ctx.strokeStyle = 'rgba(26, 26, 26, 0.2)';
          ctx.lineWidth = 1.3 / Math.min(1.4, this.camera.zoom);
          ctx.beginPath();
          ctx.arc(station.x, station.y, outerRadius + 3.6, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
      }
    }

    drawTransferPulses(ctx) {
      for (const station of this.stations) {
        const age = this.time - station.transferPulseAt;
        if (age < 0 || age > 0.72) {
          continue;
        }

        const progress = U.clamp(age / 0.72, 0, 1);
        const alpha = (1 - progress) * 0.42;

        ctx.save();
        ctx.strokeStyle = U.hexToRgba(station.transferPulseColor, alpha);
        ctx.lineWidth = 1.2 + (1 - progress);
        ctx.beginPath();
        ctx.arc(
          station.x,
          station.y,
          this.stationRadius(station) + 6 + progress * 12,
          0,
          Math.PI * 2
        );
        ctx.stroke();
        ctx.restore();
      }
    }

    drawEndpointHandles(ctx) {
      if (this.tool !== 'network' || this.drag) {
        return;
      }

      const line = this.selectedLine;
      if (!line || line.stations.length === 0) {
        return;
      }

      const endpoints = [];
      endpoints.push(line.stations[0]);
      if (line.stations.length > 1) {
        endpoints.push(line.stations[line.stations.length - 1]);
      }

      for (const station of endpoints) {
        const pulse = 0.5 + 0.5 * Math.sin(this.animTime * 2.8 + station.id);
        ctx.save();
        ctx.strokeStyle = line.color;
        ctx.globalAlpha = 0.2 + pulse * 0.15;
        ctx.lineWidth = 1.4 / Math.min(1.3, this.camera.zoom);
        ctx.setLineDash([3, 5]);
        ctx.lineDashOffset = -this.animTime * 8;
        ctx.beginPath();
        ctx.arc(station.x, station.y, this.stationRadius(station) + 6, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }

    drawOverloadRings(ctx) {
      for (const station of this.stations) {
        if (station.overloadRemaining === null) {
          continue;
        }

        const ratio = U.clamp(station.overloadRemaining / station.overloadTotal, 0, 1);
        const pulse = 0.5 + 0.5 * Math.sin(this.animTime * 4.6 + station.id);
        const radius = this.stationRadius(station) + 10;

        ctx.save();
        ctx.globalAlpha = 0.035 + pulse * 0.035;
        ctx.fillStyle = CONFIG.danger;
        ctx.beginPath();
        ctx.arc(station.x, station.y, radius + 4 + pulse * 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        ctx.save();
        ctx.lineCap = 'round';
        ctx.strokeStyle = U.hexToRgba(CONFIG.danger, 0.16);
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(station.x, station.y, radius, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = CONFIG.danger;
        ctx.lineWidth = 2.8;
        ctx.beginPath();
        ctx.arc(
          station.x,
          station.y,
          radius,
          -Math.PI / 2,
          -Math.PI / 2 + Math.PI * 2 * ratio
        );
        ctx.stroke();
        ctx.restore();
      }
    }

    drawPassengerCounts(ctx) {
      for (const station of this.stations) {
        const count = station.waitingPeople();

        const limit = this.overloadLimit(station);
        const overloaded = station.overloadRemaining !== null;
        const warning = !overloaded && count >= limit * 0.82;
        const countText = count >= 10000
          ? `${(count / 1000).toFixed(0)}k`
          : count >= 1000
            ? `${(count / 1000).toFixed(1)}k`
            : String(count);
        const point = this.worldToScreen(station.x, station.y);
        if (
          point.x < -40 || point.x > this.width + 40
          || point.y < -24 || point.y > this.height + 24
        ) {
          continue;
        }

        const nameFont = `600 10.5px ${FONT_UI}`;
        const countFont = `700 9.5px ${FONT_MONO}`;
        const name = station.name;
        ctx.font = nameFont;
        const nameWidth = ctx.measureText(name).width;
        ctx.font = countFont;
        const countWidth = ctx.measureText(countText).width;
        const separator = 6;
        const padding = 8;
        const badgeWidth = Math.max(18, padding * 2 + nameWidth + separator + countWidth);
        const badgeHeight = 20;
        const outerRadius = (this.stationRadius(station) * 1.22 + 2) * this.camera.zoom + 8;

        let x = point.x + outerRadius;
        if (x + badgeWidth > this.width - 4) {
          x = point.x - outerRadius - badgeWidth;
        }
        x = U.clamp(x, 4, Math.max(4, this.width - badgeWidth - 4));
        let y = point.y - badgeHeight / 2;
        y = U.clamp(y, 100, Math.max(100, this.height - 148));

        const changedAge = this.time - (station.countChangedAt || -Infinity);
        const changedScale = changedAge >= 0 && changedAge < 0.25
          ? 1 + (1 - changedAge / 0.25) * 0.08
          : 1;

        let fill = 'rgba(253, 252, 249, 0.94)';
        let stroke = 'rgba(26, 26, 26, 0.18)';
        let nameColor = CONFIG.ink;
        let countColor = count > 0 ? CONFIG.ink : '#8A969B';
        if (warning) {
          fill = '#E0A100';
          stroke = 'rgba(26, 26, 26, 0.18)';
          nameColor = CONFIG.ink;
          countColor = CONFIG.ink;
        }
        if (overloaded) {
          fill = CONFIG.danger;
          stroke = 'rgba(226, 58, 58, 0.2)';
          nameColor = CONFIG.paper;
          countColor = CONFIG.paper;
        }

        ctx.save();
        ctx.translate(x + badgeWidth / 2, y + badgeHeight / 2);
        ctx.scale(changedScale, changedScale);
        ctx.fillStyle = fill;
        ctx.strokeStyle = stroke;
        ctx.lineWidth = 1;
        U.roundedRectPath(ctx, -badgeWidth / 2, -badgeHeight / 2, badgeWidth, badgeHeight, badgeHeight / 2);
        ctx.save();
        ctx.shadowColor = 'rgba(255, 255, 255, 0.95)';
        ctx.shadowBlur = 7;
        ctx.fill();
        ctx.restore();
        ctx.stroke();

        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        const textY = 0.5;
        let cursor = -badgeWidth / 2 + padding;

        ctx.font = nameFont;
        ctx.fillStyle = nameColor;
        ctx.fillText(name, cursor, textY);
        cursor += nameWidth + separator;

        ctx.beginPath();
        ctx.arc(cursor - separator / 2, textY, 1.2, 0, Math.PI * 2);
        ctx.fillStyle = countColor;
        ctx.globalAlpha = 0.45;
        ctx.fill();
        ctx.globalAlpha = 1;
        ctx.font = countFont;
        ctx.fillStyle = countColor;
        ctx.fillText(countText, cursor, textY + 0.3);
        ctx.restore();
      }
    }

    getDestinationCounts(station) {
      const byId = new Map(this.stations.map((item) => [item.id, item]));
      const counts = new Map();
      for (const passenger of station.passengers) {
        counts.set(passenger.destId, (counts.get(passenger.destId) || 0) + (passenger.size || 1));
      }
      return Array.from(counts.entries())
        .map(([destId, count]) => {
          const target = byId.get(destId);
          return {
            name: target ? target.name : '已撤销',
            count
          };
        })
        .sort((a, b) => b.count - a.count);
    }

    drawDemandCard(ctx) {
      const inspected = this.inspectedStation && this.animTime < this.inspectUntil
        ? this.inspectedStation
        : null;
      const station = inspected || (this.tool !== 'build' ? this.hover.station : null);
      if (!station || this.drag || this.selectedStationId === station.id) {
        return;
      }

      const destinations = this.getDestinationCounts(station);
      const total = station.waitingPeople();
      const district = this.population.districtAt(station.x, station.y);
      const sources = this.population.breakdownAt(station.x, station.y, 2);
      const point = this.worldToScreen(station.x, station.y);
      if (
        point.x < 0 || point.x > this.width
        || point.y < 0 || point.y > this.height
      ) {
        return;
      }
      const cardWidth = 198;
      const cardHeight = 88;
      let x = point.x + 24;
      let y = point.y + 16;

      if (x + cardWidth > this.width - 10) {
        x = point.x - cardWidth - 24;
      }
      if (y + cardHeight > this.height - 148) {
        y = point.y - cardHeight - 16;
      }
      x = U.clamp(x, 10, Math.max(10, this.width - cardWidth - 10));
      y = U.clamp(y, 102, Math.max(102, this.height - cardHeight - 148));

      ctx.save();
      ctx.fillStyle = 'rgba(251, 248, 240, 0.97)';
      ctx.strokeStyle = 'rgba(26, 26, 26, 0.14)';
      ctx.lineWidth = 1;
      U.roundedRectPath(ctx, x, y, cardWidth, cardHeight, 9);
      ctx.fill();
      ctx.stroke();

      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.font = `600 8px ${FONT_UI}`;
      ctx.fillStyle = CONFIG.muted;
      ctx.fillText(district ? district.name : '周边街区', x + 10, y + 12);

      ctx.textAlign = 'right';
      ctx.fillText(
        `附近人口 ${U.formatPeople(station.coverage || 0)}`,
        x + cardWidth - 10,
        y + 12
      );

      ctx.textAlign = 'left';
      ctx.font = `600 9px ${FONT_UI}`;
      ctx.fillStyle = CONFIG.ink;
      ctx.fillText(
        `${station.name} · ${GRADE_NAMES[station.grade] || '中站'} · 候车 ${total}/${this.overloadLimit(station)}`,
        x + 10,
        y + 29
      );

      const overloaded = station.overloadRemaining !== null;
      if (overloaded) {
        ctx.fillStyle = CONFIG.danger;
        ctx.font = `700 8px ${FONT_UI}`;
        ctx.textAlign = 'right';
        ctx.fillText(
          `超载 ${Math.ceil(station.overloadRemaining)}s`,
          x + cardWidth - 10,
          y + 29
        );
      }

      const sourceText = sources.length > 0
        ? sources.map((source) => `${source.short} ${Math.round(source.ratio * 100)}%`).join(' · ')
        : '暂无';
      ctx.textAlign = 'left';
      ctx.font = `500 8px ${FONT_UI}`;
      ctx.fillStyle = 'rgba(105, 98, 86, 0.78)';
      ctx.fillText(`来源 ${sourceText}`, x + 10, y + 45);

      if (destinations.length > 0) {
        const shown = destinations.slice(0, 2)
          .map((item) => `${item.name} ${item.count}`)
          .join('  ');
        const extra = destinations.length > 2 ? `  +${destinations.length - 2}` : '';
        ctx.fillStyle = CONFIG.ink;
        ctx.font = `600 8px ${FONT_UI}`;
        ctx.fillText(`前往 ${shown}${extra}`, x + 10, y + 62);
      } else {
        ctx.fillStyle = 'rgba(105, 98, 86, 0.62)';
        ctx.font = `500 8px ${FONT_UI}`;
        ctx.fillText('暂无候车 · 点击站点可切换站级', x + 10, y + 62);
      }

      ctx.fillStyle = 'rgba(105, 98, 86, 0.48)';
      ctx.font = `500 7px ${FONT_UI}`;
      ctx.fillText('站级越大，覆盖人口与客流吸引越高', x + 10, y + 77);

      ctx.restore();
    }

    nearestDistrictFor(x, y) {
      let best = null;
      let bestDistance = Infinity;
      for (const district of this.population.districts) {
        const distance = U.dist(x, y, district.x, district.y);
        if (distance < bestDistance) {
          best = district;
          bestDistance = distance;
        }
      }
      return best;
    }

    nearbyStationStats(x, y, radius) {
      let count = 0;
      let waiting = 0;
      for (const station of this.stations) {
        if (U.dist(x, y, station.x, station.y) <= radius) {
          count += 1;
          waiting += station.waitingPeople();
        }
      }
      return { count, waiting };
    }

    currentPanelState() {
      if (this.selectedPoiId) {
        return { type: 'poi', id: this.selectedPoiId };
      }
      if (this.selectedStationId !== null) {
        return { type: 'station', id: this.selectedStationId };
      }
      return null;
    }

    rememberPanel(state) {
      if (!state) {
        return;
      }
      const last = this.navHistory[this.navHistory.length - 1];
      if (last && last.type === state.type && last.id === state.id) {
        return;
      }
      this.navHistory.push(state);
      if (this.navHistory.length > 24) {
        this.navHistory.shift();
      }
    }

    updateBackButtons() {
      const visible = this.navHistory.length > 0;
      for (const button of [this.poiBackBtn, this.stationBackBtn]) {
        if (button) {
          button.classList.toggle('is-hidden', !visible);
        }
      }
    }

    navigateFacility(type, id) {
      if (type === 'station') {
        const station = this.stations.find((item) => String(item.id) === String(id));
        if (station) {
          this.openStationPanel(station, { focus: true });
        }
        return;
      }
      this.openPoiPanel(id, { focus: true });
    }

    navigateBack() {
      while (this.navHistory.length > 0) {
        const target = this.navHistory.pop();
        if (target.type === 'station') {
          const station = this.stations.find((item) => item.id === target.id);
          if (station) {
            this.openStationPanel(station, { record: false, focus: true });
            return;
          }
        } else if (CityMap && CityMap.getPoi && CityMap.getPoi(target.id)) {
          this.openPoiPanel(target.id, { record: false, focus: true });
          return;
        }
      }
      this.updateBackButtons();
    }

    openPoiPanel(id, options) {
      if (!CityMap || !CityMap.getPoi || !this.poiPanel) {
        return;
      }
      const poi = CityMap.getPoi(id);
      if (!poi) {
        return;
      }
      const opts = options || {};
      const previous = this.currentPanelState();
      if (opts.record !== false && previous && (previous.type !== 'poi' || previous.id !== poi.id)) {
        this.rememberPanel(previous);
      }
      this.closeStationPanel();
      this.closeLinePanel();
      this.selectedPoiId = poi.id;
      this.poiPanel.classList.remove('is-hidden');
      this.poiPanel.setAttribute('aria-hidden', 'false');
      this.poiPanel.dataset.kind = poi.kind;
      this.poiPanelTimer = 0.4;
      this.updatePoiPanel();
      this.updateBackButtons();
      if (opts.focus) {
        this.focusOnPoint(poi.x, poi.y, opts.zoom || 1.04);
      }
    }

    closePoiPanel() {
      this.selectedPoiId = null;
      if (!this.poiPanel) {
        return;
      }
      this.poiPanel.classList.add('is-hidden');
      this.poiPanel.setAttribute('aria-hidden', 'true');
      this.updateBackButtons();
    }

    collectFacilities(x, y, options) {
      const opts = options || {};
      const items = [];

      for (const poi of (CityMap && CityMap.POIS) || []) {
        if (opts.excludePoiId && poi.id === opts.excludePoiId) {
          continue;
        }
        const limit = poi.kind === 'district'
          ? (opts.districtRadius || 720)
          : (opts.landmarkRadius || 1500);
        const distance = U.dist(x, y, poi.x, poi.y);
        if (distance > limit) {
          continue;
        }
        items.push({
          type: 'poi',
          id: poi.id,
          name: poi.name,
          kind: poi.kind === 'district' ? '邻近片区' : (poi.category || '城市地标'),
          distance
        });
      }

      const stationRadius = opts.stationRadius || 760;
      for (const station of this.stations) {
        if (opts.excludeStationId !== undefined && station.id === opts.excludeStationId) {
          continue;
        }
        const distance = U.dist(x, y, station.x, station.y);
        if (distance > stationRadius) {
          continue;
        }
        const lineNames = this.stationLineNames(station);
        items.push({
          type: 'station',
          id: station.id,
          name: station.name,
          kind: lineNames.length
            ? `地铁站 · ${lineNames[0]}${lineNames.length > 1 ? ` 等${lineNames.length}条` : ''}`
            : '地铁站 · 待接入线路',
          distance
        });
      }

      items.sort((a, b) => a.distance - b.distance);
      return items.slice(0, opts.max || 6);
    }

    renderFacilities(listEl, facilities, emptyText) {
      if (!listEl) {
        return;
      }
      const signature = facilities
        .map((facility) => `${facility.type}:${facility.id}:${Math.round(facility.distance)}:${facility.kind}`)
        .join('|');
      if (listEl.__facilitySignature === signature) {
        return;
      }
      listEl.__facilitySignature = signature;
      listEl.innerHTML = '';
      if (!facilities.length) {
        const empty = document.createElement('li');
        empty.className = 'facility-empty';
        empty.textContent = emptyText || '周边暂无重要设施记录';
        listEl.appendChild(empty);
        return;
      }
      for (const facility of facilities) {
        const item = document.createElement('li');
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'facility-link';
        button.dataset.navType = facility.type;
        button.dataset.navId = String(facility.id);

        const kind = document.createElement('span');
        kind.className = 'facility-kind';
        kind.textContent = facility.kind;

        const name = document.createElement('span');
        name.className = 'facility-name';
        name.textContent = facility.name;

        const distance = document.createElement('em');
        distance.textContent = facility.distance >= 1000
          ? `${(facility.distance / 1000).toFixed(1)} 公里`
          : `${Math.max(30, Math.round(facility.distance))} 米`;

        button.appendChild(kind);
        button.appendChild(name);
        button.appendChild(distance);
        item.appendChild(button);
        listEl.appendChild(item);
      }
    }

    updatePoiPanel() {
      if (!this.selectedPoiId || !CityMap || !CityMap.getPoi || !this.poiPanel) {
        return;
      }
      const poi = CityMap.getPoi(this.selectedPoiId);
      if (!poi) {
        this.closePoiPanel();
        return;
      }

      const district = poi.kind === 'district'
        ? this.population.districts.find((item) => item.id === poi.id)
        : null;
      const nearest = district || this.nearestDistrictFor(poi.x, poi.y);
      const radius = district ? Math.max(280, district.r * 0.95) : 330;
      const nearby = this.nearbyStationStats(poi.x, poi.y, radius);
      const livePopulation = district
        ? district.population
        : this.population.coverageAt(poi.x, poi.y);
      const growthPerMinute = nearest ? nearest.growthPerSecond * 60 : 0;
      const attractionScore = livePopulation / 50000 + Math.min(1, nearby.waiting / 32) * 0.35;
      const attractionLevel = attractionScore >= 1.15
        ? '很强'
        : attractionScore >= 0.8
          ? '较强'
          : attractionScore >= 0.5
            ? '中等'
            : '平稳';

      this.poiCategoryEl.textContent = poi.category || '城市片区';
      this.poiNameEl.textContent = poi.label;
      this.poiEnEl.textContent = poi.en || '';
      this.poiPopulationLabel.textContent = district ? '实时人口' : '周边人口';
      this.poiGrowthLabel.textContent = district ? '每分钟增长' : '参考增速';
      this.poiPopulationEl.textContent = U.formatPeople(livePopulation);
      this.poiGrowthEl.textContent = U.formatGrowth(growthPerMinute);
      this.poiStationsEl.textContent = `${nearby.count} 座`;
      this.poiWaitingEl.textContent = `${U.formatPeople(nearby.waiting)} 人`;
      this.poiAttractionEl.textContent = `出行吸引 ${attractionLevel} · ${poi.attraction || '客流平稳'}`;

      const role = this.districtRoleShare(poi.category || '');
      const jobs = livePopulation * role.work;
      if (this.poiResidentsEl) {
        this.poiResidentsEl.textContent = U.formatPeople(livePopulation * role.home);
      }
      if (this.poiJobsEl) {
        this.poiJobsEl.textContent = U.formatPeople(jobs);
      }
      if (this.poiPurposeEl) {
        const mix = this.purposeMixForCategory(poi.category || '');
        const rows = [
          { label: '通勤', value: mix[0] },
          { label: '生活', value: mix[1] },
          { label: '休闲', value: mix[2] }
        ];
        this.poiPurposeEl.innerHTML = rows.map((row) => (
          `<div class="purpose-row"><span>${row.label}</span><i><b style="width:${Math.round(row.value * 100)}%"></b></i><em>${Math.round(row.value * 100)}%</em></div>`
        )).join('');
      }

      const coverageShare = district
        ? district.servedFraction
        : Math.min(1, nearby.count * 0.32);
      const jobScore = jobs / 90000 + coverageShare * 0.9;
      const jobLevel = jobScore >= 1.6
        ? '很强'
        : jobScore >= 1.1
          ? '较强'
          : jobScore >= 0.65
            ? '中等'
            : '平稳';
      if (this.poiJobsMoodEl) {
        const coverageShort = district
          ? (district.served ? '地铁覆盖良好' : '地铁待接入')
          : (nearby.count > 0 ? `周边 ${nearby.count} 座地铁站` : '周边待建站');
        this.poiJobsMoodEl.textContent = `就业吸引力 ${jobLevel} · ${coverageShort}`;
      }

      if (this.poiFacilitiesEl) {
        const facilities = this.collectFacilities(poi.x, poi.y, {
          excludePoiId: poi.id,
          max: 6
        });
        this.renderFacilities(this.poiFacilitiesEl, facilities, '周边暂无重要设施记录');
      }

      const coverageRate = district
        ? district.servedFraction * 100
        : Math.min(100, nearby.count * 36);
      if (this.poiCoverageRateEl) {
        this.poiCoverageRateEl.textContent = `${Math.round(coverageRate)}%`;
      }

      let coverageText = '';
      if (district) {
        coverageText = district.served
          ? `地铁已覆盖 · 增长加成 ×${district.growthBonus.toFixed(2)}`
          : '周边尚无已接入线路的地铁站';
      } else {
        coverageText = nearby.count > 0
          ? `${radius} 米内地铁覆盖 ${nearby.count} 座站点`
          : `${Math.round(radius)} 米内尚未建立地铁站`;
      }
      this.poiCoverageEl.textContent = coverageText;
    }

    getSelectedStation() {
      if (this.selectedStationId === null) {
        return null;
      }
      return this.stations.find((station) => station.id === this.selectedStationId) || null;
    }

    openStationPanel(station, options) {
      if (!station || !this.stationPanel) {
        return;
      }
      const opts = options || {};
      const previous = this.currentPanelState();
      if (opts.record !== false && previous
        && (previous.type !== 'station' || previous.id !== station.id)) {
        this.rememberPanel(previous);
      }
      this.closePoiPanel();
      this.closeLinePanel();
      this.selectedStationId = station.id;
      this.stationPanel.classList.remove('is-hidden');
      this.stationPanel.setAttribute('aria-hidden', 'false');
      this.stationPanelTimer = 0.3;
      this.updateStationPanel();
      this.updateBackButtons();
      if (opts.focus) {
        this.focusOnPoint(station.x, station.y, opts.zoom || 1.18);
      }
    }

    closeStationPanel() {
      this.selectedStationId = null;
      if (!this.stationPanel) {
        return;
      }
      this.stationPanel.classList.add('is-hidden');
      this.stationPanel.setAttribute('aria-hidden', 'true');
      this.updateBackButtons();
      if (this.stationRenameInput) {
        this.stationRenameInput.blur();
      }
    }

    renameSelectedStation() {
      const station = this.getSelectedStation();
      if (!station || !this.stationRenameInput) {
        return;
      }
      const raw = this.stationRenameInput.value.trim().replace(/\s+/g, ' ');
      if (!raw) {
        this.showToast('站名不能为空');
        this.stationRenameInput.value = station.name;
        return;
      }
      const name = raw.slice(0, 12);
      if (name === station.name) {
        return;
      }
      station.name = name;
      this.stationRenameInput.value = name;
      this.markDirty();
      this.updateStationPanel();
      this.showToast(`站点已改名为“${name}”`);
    }

    setSelectedStationGrade(grade) {
      const station = this.getSelectedStation();
      if (station) {
        this.setStationGrade(station, grade);
      }
    }

    stationLineNames(station) {
      return this.lines
        .filter((line) => line.stations.includes(station))
        .map((line) => line.name);
    }

    purposeMixForCategory(category) {
      if (/居住/.test(category)) {
        return [0.42, 0.38, 0.2];
      }
      if (/商业|就业|商务/.test(category)) {
        return [0.54, 0.32, 0.14];
      }
      if (/科教|科技|产业/.test(category)) {
        return [0.5, 0.35, 0.15];
      }
      if (/文体|文旅|生态|郊野/.test(category)) {
        return [0.16, 0.3, 0.54];
      }
      if (/交通|枢纽|物流|空港/.test(category)) {
        return [0.48, 0.38, 0.14];
      }
      return [0.44, 0.36, 0.2];
    }

    stationPurposeMix(station) {
      const district = this.population.districtAt(station.x, station.y);
      return this.purposeMixForCategory(district ? district.category : '');
    }

    districtRoleShare(category) {
      if (/居住/.test(category)) {
        return { home: 0.78, work: 0.22 };
      }
      if (/商业|就业|商务/.test(category)) {
        return { home: 0.26, work: 0.74 };
      }
      if (/科教|科技|产业/.test(category)) {
        return { home: 0.36, work: 0.64 };
      }
      if (/文体|文旅|生态|郊野/.test(category)) {
        return { home: 0.58, work: 0.42 };
      }
      if (/交通|枢纽|物流|空港/.test(category)) {
        return { home: 0.24, work: 0.76 };
      }
      return { home: 0.56, work: 0.44 };
    }

    updateStationPanel() {
      if (this.selectedStationId === null || !this.stationPanel) {
        return;
      }
      const station = this.getSelectedStation();
      if (!station) {
        this.closeStationPanel();
        return;
      }

      const capacity = this.overloadLimit(station);
      const waiting = station.waitingPeople();
      const ratio = capacity > 0 ? waiting / capacity : 0;
      const lineNames = this.stationLineNames(station);
      const district = this.population.districtAt(station.x, station.y);
      const purposes = this.stationPurposeMix(station);
      const destinations = this.getDestinationCounts(station).slice(0, 3);

      this.stationTitleEl.textContent = station.name;
      this.stationTagEl.textContent = district ? district.name : '城市街区';
      this.stationSubEl.textContent = `${GRADE_NAMES[station.grade]} · 容量 ${capacity.toLocaleString('zh-CN')} 人`;
      this.stationWaitingEl.textContent = `${U.formatPeople(waiting)} 人`;
      this.stationCapacityEl.textContent = `${Math.round(ratio * 100)}%`;
      this.stationDeliveredEl.textContent = `${U.formatPeople(station.delivered || 0)}`;
      this.stationCoverageEl.textContent = `${U.formatPeople(station.coverage || 0)}`;

      if (this.stationCapacityBar) {
        this.stationCapacityBar.style.width = `${Math.min(100, Math.round(ratio * 100))}%`;
        this.stationCapacityBar.classList.toggle('is-warning', ratio >= 0.72 && ratio <= 1);
        this.stationCapacityBar.classList.toggle('is-danger', ratio > 1);
      }

      if (this.stationPurposeEl) {
        const rows = [
          { key: 'commute', label: '通勤', value: purposes[0] },
          { key: 'daily', label: '生活', value: purposes[1] },
          { key: 'leisure', label: '休闲', value: purposes[2] }
        ];
        this.stationPurposeEl.innerHTML = rows.map((row) => (
          `<div class="purpose-row"><span>${row.label}</span><i><b data-purpose="${row.key}" style="width:${Math.round(row.value * 100)}%"></b></i><em>${Math.round(row.value * 100)}%</em></div>`
        )).join('');
      }

      if (this.stationLinesEl) {
        this.stationLinesEl.textContent = lineNames.length > 0
          ? `接驳线路 · ${lineNames.join(' / ')}`
          : '尚未接入线路，拖拽站点即可铺设';
      }
      if (this.stationDestinationsEl) {
        this.stationDestinationsEl.textContent = destinations.length > 0
          ? `主要去向 · ${destinations.map((item) => `${item.name} ${U.formatPeople(item.count)}`).join('，')}`
          : '暂无候车旅客';
      }

      if (this.stationFacilitiesEl) {
        const facilities = this.collectFacilities(station.x, station.y, {
          excludeStationId: station.id,
          stationRadius: 820,
          max: 6
        });
        this.renderFacilities(this.stationFacilitiesEl, facilities, '周边暂无重要设施记录');
      }

      if (this.stationRenameInput && document.activeElement !== this.stationRenameInput) {
        this.stationRenameInput.value = station.name;
      }
      this.stationGradeButtons.forEach((button) => {
        const active = button.dataset.stationGrade === station.grade;
        button.classList.toggle('is-active', active);
        button.setAttribute('aria-pressed', active ? 'true' : 'false');
      });
    }

    drawDragTarget(ctx) {
      if (!this.drag || this.drag.type === 'move-station' || this.drag.type === 'pan') {
        return;
      }

      const pointer = this.pointerWorld();
      const target = this.hitStation(pointer.x, pointer.y);
      const line = this.drag.line;

      if (target) {
        const valid = this.isTargetValid(this.drag, target);
        const color = valid ? line.color : CONFIG.danger;
        const pulse = 0.5 + 0.5 * Math.sin(this.animTime * 5.2);

        const radius = this.stationRadius(target);
        ctx.save();
        ctx.fillStyle = U.hexToRgba(color, 0.06);
        ctx.beginPath();
        ctx.arc(target.x, target.y, radius + 7 + pulse * 1.5, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = color;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(target.x, target.y, radius + 6 + pulse * 2, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
        return;
      }

      if (this.pointer.inside) {
        ctx.save();
        ctx.fillStyle = CONFIG.paper;
        ctx.strokeStyle = line.color;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(pointer.x, pointer.y, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
    }

    drawBuildGhost(ctx) {
      if (this.tool !== 'build' || this.drag || !this.pointer.inside) {
        return;
      }

      const world = this.pointerWorld();
      const bounds = this.getWorldBounds();
      if (
        world.x < bounds.left
        || world.x > bounds.right
        || world.y < bounds.top
        || world.y > bounds.bottom
      ) {
        return;
      }

      const error = this.getPlacementError(world.x, world.y, null);
      const color = error ? CONFIG.danger : CONFIG.ink;

      const radius = this.gradeRadius(this.buildGrade);

      ctx.save();
      ctx.globalAlpha = 0.52;
      ctx.translate(world.x, world.y);
      ctx.beginPath();
      ctx.arc(0, 0, radius, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(251, 248, 240, 0.78)';
      ctx.fill();
      ctx.strokeStyle = color;
      ctx.lineWidth = Math.max(1.1, 1.8 / this.camera.zoom);
      ctx.setLineDash([4, 4]);
      ctx.stroke();

      if (this.buildGrade === 'medium') {
        ctx.beginPath();
        ctx.arc(0, 0, 2.4, 0, Math.PI * 2);
        ctx.fillStyle = color;
        ctx.fill();
      } else if (this.buildGrade === 'large') {
        ctx.beginPath();
        ctx.arc(0, 0, radius * 0.58, 0, Math.PI * 2);
        ctx.strokeStyle = color;
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(0, 0, 2.6, 0, Math.PI * 2);
        ctx.fillStyle = color;
        ctx.fill();
      }

      ctx.globalAlpha = 0.42;
      ctx.setLineDash([]);
      ctx.beginPath();
      ctx.arc(0, 0, radius + 4.5, 0, Math.PI * 2);
      ctx.strokeStyle = color;
      ctx.lineWidth = Math.max(0.8, 1.1 / this.camera.zoom);
      ctx.stroke();
      ctx.restore();
    }

    drawPopups(ctx) {
      if (this.popups.length === 0) {
        return;
      }

      ctx.save();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = `700 15px ${FONT_UI}`;

      for (const popup of this.popups) {
        const alpha = U.clamp(popup.life / popup.maxLife, 0, 1);
        const point = this.worldToScreen(popup.x, popup.y);
        const y = point.y - (1 - alpha) * 24;

        ctx.globalAlpha = alpha;
        ctx.lineWidth = 3.5;
        ctx.strokeStyle = CONFIG.background;
        ctx.strokeText(popup.text, point.x, y);
        ctx.fillStyle = popup.color;
        ctx.fillText(popup.text, point.x, y);
      }

      ctx.restore();
    }

    markDirty() {
      this.autoSaveTimer = Math.min(this.autoSaveTimer, 1.25);
    }

    saveLocal(options) {
      const settings = options || {};
      const automatic = Boolean(settings.automatic);
      const silent = Boolean(settings.silent);
      if (automatic && this.storageBlocked) {
        return false;
      }

      try {
        const data = SaveStore.serialize(this);
        SaveStore.writeLocal(data);
        this.storageBlocked = false;
        this.lastSavedAt = data.savedAt;
        this.lastSaveMode = automatic ? 'auto' : 'manual';
        this.refreshArchiveMeta();
        if (!silent) {
          this.showToast(automatic ? '已自动保存到本机' : '已保存到本机浏览器');
        }
        return true;
      } catch (error) {
        if (automatic) {
          this.storageBlocked = true;
        }
        if (!silent) {
          this.showToast('本地存档不可用，请使用导出 JSON');
        }
        return false;
      }
    }

    loadAutoSave() {
      try {
        const data = SaveStore.readLocal();
        if (!data) {
          return false;
        }

        this.applySave(data);
        this.lastSavedAt = data.savedAt;
        this.lastSaveMode = 'auto';
        this.refreshArchiveMeta();
        window.setTimeout(() => {
          if (!this.over) {
            this.showToast('已恢复上次自动存档');
          }
        }, 650);
        return true;
      } catch (error) {
        window.setTimeout(() => {
          this.showToast('自动存档损坏，已开始新城市');
        }, 650);
        return false;
      }
    }

    applySave(data) {
      if (!data || !data.game) {
        throw new Error('存档数据不完整');
      }

      const state = data.game;
      const margin = CONFIG.buildMargin - 20;

      const mapState = state.map && state.map.id
        ? state.map
        : { id: 'qingwan', name: '青湾市', custom: false, data: null };
      try {
        CityMap.applyMapState(mapState);
      } catch (error) {
        CityMap.useBuiltin('dongguan');
      }

      this.cancelDrag();
      this.closePoiPanel();
      this.closeStationPanel();
      this.closeLinePanel();
      this.lines = state.lines.map((definition) => new MetroLine({
        id: definition.id,
        name: definition.name,
        color: definition.color,
        contrast: definition.contrast
      }));
      this.nextLineId = Math.max(
        state.nextLineId || 0,
        ...this.lines.map((line) => line.id + 1),
        LINE_DEFS.length
      );
      this.stations = [];
      this.population.reset();
      this.population.apply(state.populations);
      this.cityLabels = this.population.labelData();
      this.score = state.score;
      this.delivered = state.delivered;
      this.qualityAccum = 0;
      this.qualityPeople = 0;
      this.navHistory = [];
      this.cameraTween = null;
      this.time = state.time;
      this.speed = state.speed;
      this.paused = false;
      this.over = false;
      this.buildGrade = 'medium';
      this.inspectedStation = null;
      this.inspectUntil = 0;
      this.popups = [];
      this.drag = null;
      this.pinch = null;
      this.touchPoints.clear();
      this.hover = { station: null, segment: null, district: null };
      this.lastHud = { score: null, delivered: null, waiting: null, population: null };
      this.autoSaveTimer = CONFIG.autoSaveInterval;
      this.labelTimer = 0;

      const stationById = new Map();
      for (const savedStation of state.stations) {
        const x = U.clamp(savedStation.x, margin, WORLD.width - margin);
        const y = U.clamp(savedStation.y, margin, WORLD.height - margin);
        const station = new Station(
          savedStation.id,
          x,
          y,
          savedStation.grade,
          savedStation.bornAt,
          savedStation.name
        );
        station.passengers = savedStation.passengers.map((passenger) => (
          new Passenger(passenger.destId, passenger.bornAt, passenger.size)
        ));
        station.demandTimer = savedStation.demandTimer;
        station.coverage = this.population.coverageAt(x, y);
        station.overloadRemaining = savedStation.overloadRemaining;
        station.overloadTotal = savedStation.overloadTotal;
        station.delivered = savedStation.delivered || 0;
        station.deliveredTrips = savedStation.deliveredTrips || 0;
        station.boarded = savedStation.boarded || 0;
        station.boardedTrips = savedStation.boardedTrips || 0;
        this.stations.push(station);
        stationById.set(station.id, station);
      }

      this.nextStationId = Math.max(
        state.nextStationId,
        ...this.stations.map((station) => station.id + 1),
        0
      );

      const lineById = new Map(state.lines.map((line) => [line.id, line]));
      for (const line of this.lines) {
        const savedLine = lineById.get(line.id);
        if (!savedLine) {
          continue;
        }

        line.stations = savedLine.stationIds
          .map((id) => stationById.get(id))
          .filter(Boolean);
        line.trainModel = TRAIN_MODELS[savedLine.trainModel] ? savedLine.trainModel : 'b6';
        const legacyTrain = savedLine.train && typeof savedLine.train === 'object' ? savedLine.train : null;
        const savedTrains = Array.isArray(savedLine.trains) && savedLine.trains.length > 0
          ? savedLine.trains
          : (legacyTrain ? [legacyTrain] : []);
        const requestedCount = U.clamp(
          Math.round(Number(savedLine.trainCount) || savedTrains.length || 1),
          1,
          CONFIG.maxTrainsPerLine
        );
        line.trains = [];
        for (let index = 0; index < requestedCount; index += 1) {
          const savedTrain = savedTrains[index] || savedTrains[savedTrains.length - 1] || {};
          const modelId = TRAIN_MODELS[savedTrain.modelId] ? savedTrain.modelId : line.trainModel;
          const train = new Train(line, { modelId });
          const rawPassengers = Array.isArray(savedTrain.passengers) ? savedTrain.passengers : [];
          train.passengers = rawPassengers.map((passenger) => (
            new Passenger(passenger.destId, passenger.bornAt, passenger.size)
          ));
          train.segment = U.clamp(
            Number.isFinite(savedTrain.segment) ? savedTrain.segment : 0,
            0,
            Math.max(0, line.stations.length - 2)
          );
          train.t = U.clamp(Number.isFinite(savedTrain.t) ? savedTrain.t : 0, 0, 1);
          train.dir = savedTrain.dir < 0 ? -1 : 1;
          train.dwell = Math.max(0, Number.isFinite(savedTrain.dwell) ? savedTrain.dwell : 0);
          const currentStation = stationById.get(savedTrain.currentStationId);
          train.currentStation = currentStation && line.stations.includes(currentStation)
            ? currentStation
            : null;

          if (line.stations.length >= 2) {
            train.visible = true;
            train.updateTransform();
          } else {
            const fallback = line.stations[0] || null;
            if (fallback && train.passengers.length > 0) {
              this.requeuePassengers(fallback, train.passengers);
            }
            train.passengers = [];
            train.visible = false;
            train.segment = 0;
            train.t = 0;
            train.currentStation = fallback;
            if (fallback) {
              train.x = fallback.x;
              train.y = fallback.y;
            } else {
              train.x = 0;
              train.y = 0;
            }
          }
          line.trains.push(train);
        }
        line.trainCount = line.trains.length;
      }

      this.selectedLineIndex = U.clamp(
        state.selectedLineIndex,
        0,
        this.lines.length - 1
      );

      if (state.camera) {
        this.camera = {
          x: state.camera.x,
          y: state.camera.y,
          zoom: state.camera.zoom
        };
      } else if (this.stations.length > 0) {
        let sumX = 0;
        let sumY = 0;
        for (const station of this.stations) {
          sumX += station.x;
          sumY += station.y;
        }
        this.camera = {
          x: sumX / this.stations.length,
          y: sumY / this.stations.length,
          zoom: U.clamp(this.getDefaultZoom(), 0.55, 1.05)
        };
      } else {
        this.resetCamera();
      }
      this.clampCamera();

      this.tool = 'select';

      this.hideGameOver();
      this.hidePause();
      this.hideToast();
      this.canvas.style.cursor = 'default';
      this.rebuildLinePicker();
      this.refreshMapUi();
      this.syncHud();
      this.syncControls();
      this.updateNetworkStats(true);
      this.updateCoachHint();
      this.updateCursor();
      this.lastFrame = performance.now();
    }

    refreshArchiveMeta() {
      if (!this.lastSavedAt) {
        this.archiveMetaEl.textContent = '暂无本机存档';
        this.archiveBtn.title = '打开本地存档与导入导出';
        return;
      }

      const date = new Date(this.lastSavedAt);
      const time = this.formatDate(date, true);
      const modeLabel = this.lastSaveMode === 'auto'
        ? '自动'
        : this.lastSaveMode === 'import'
          ? '导入'
          : '手动';
      this.archiveMetaEl.textContent = `上次本机存档 ${time} · ${modeLabel}`;
      this.archiveBtn.title = `存档 · 上次保存 ${time}`;
    }

    formatDate(date, withSeconds) {
      const pad = (value) => String(value).padStart(2, '0');
      const day = `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
      const time = `${pad(date.getHours())}:${pad(date.getMinutes())}${withSeconds ? ':' + pad(date.getSeconds()) : ''}`;
      return `${day} ${time}`;
    }

    setJsonStatus(message, tone) {
      this.jsonStatusEl.textContent = message;
      this.jsonStatusEl.classList.toggle('is-error', tone === 'error');
      this.jsonStatusEl.classList.toggle('is-success', tone === 'success');
    }

    openArchive() {
      if (this.over) {
        return;
      }

      this.cancelDrag();
      this.closePoiPanel();
      this.closeStationPanel();
      this.archiveWasPaused = this.paused;
      if (!this.paused) {
        this.paused = true;
        this.syncControls();
      }

      this.jsonMode = null;
      this.jsonPanel.classList.add('is-hidden');
      this.jsonText.value = '';
      this.setJsonStatus('导出后可复制到笔记或下载为文件。', '');
      if (this.mapPanel) {
        this.mapPanel.classList.add('is-hidden');
      }
      if (this.mapStatusEl) {
        this.mapStatusEl.textContent = '支持 GeoJSON / OSM Overpass JSON / 本游戏地图数据；导入后仅保存在本机。';
        this.mapStatusEl.classList.remove('is-error', 'is-success');
      }
      this.refreshMapUi();
      this.refreshArchiveMeta();
      this.archiveDialog.classList.remove('is-hidden');
      this.archiveDialog.setAttribute('aria-hidden', 'false');
      this.archiveBtn.setAttribute('aria-expanded', 'true');
    }

    closeArchive(restorePause) {
      const shouldRestore = restorePause !== false;
      this.archiveDialog.classList.add('is-hidden');
      this.archiveDialog.setAttribute('aria-hidden', 'true');
      this.archiveBtn.setAttribute('aria-expanded', 'false');
      this.jsonMode = null;

      if (shouldRestore && !this.over) {
        this.paused = this.archiveWasPaused;
        this.syncControls();
      }
      this.updateCursor();
    }

    handleArchiveAction(action) {
      if (action === 'save') {
        const saved = this.saveLocal({ automatic: false, silent: true });
        if (!saved) {
          this.archiveMetaEl.textContent = '无法写入 localStorage，请使用导出 JSON 备份';
        } else {
          this.setJsonStatus('已保存到本机浏览器。', 'success');
        }
        return;
      }

      if (action === 'load') {
        try {
          const data = SaveStore.readLocal();
          if (!data) {
            this.archiveMetaEl.textContent = '暂无本机存档，请先保存或导入';
            return;
          }
          this.applySave(data);
          this.lastSavedAt = data.savedAt;
          this.lastSaveMode = 'manual';
          this.closeArchive(false);
          this.refreshArchiveMeta();
          this.showToast('已读取本机存档');
        } catch (error) {
          this.archiveMetaEl.textContent = `读取失败：${error.message || '存档格式不正确'}`;
        }
        return;
      }

      if (action === 'export') {
        this.openJsonPanel('export');
        return;
      }

      if (action === 'import') {
        this.openJsonPanel('import');
        return;
      }

      if (action === 'reset') {
        const confirmed = window.confirm('重置会覆盖当前进度与本机自动存档，确定重新开局吗？');
        if (!confirmed) {
          return;
        }
        this.closeArchive(false);
        this.reset();
        this.saveLocal({ automatic: true, silent: true });
        this.showToast(`已重置${this.currentCityName()}开局`);
      }
    }

    openJsonPanel(mode) {
      this.jsonMode = mode;
      this.jsonPanel.classList.remove('is-hidden');

      if (mode === 'export') {
        let text = '';
        try {
          text = JSON.stringify(SaveStore.serialize(this), null, 2);
          this.setJsonStatus('已生成当前进度 JSON，可复制或下载。', 'success');
        } catch (error) {
          this.setJsonStatus('导出失败，请稍后重试。', 'error');
        }
        this.jsonText.readOnly = true;
        this.jsonText.value = text;
        this.jsonLabel.textContent = '导出存档 JSON';
        this.copyJsonBtn.classList.remove('is-hidden');
        this.downloadJsonBtn.classList.remove('is-hidden');
        this.applyImportBtn.classList.add('is-hidden');
        this.jsonText.scrollTop = 0;
      } else {
        this.jsonText.readOnly = false;
        this.jsonText.value = '';
        this.jsonLabel.textContent = '粘贴存档 JSON';
        this.setJsonStatus('粘贴地铁存档 JSON 后，点击“导入并恢复”。', '');
        this.copyJsonBtn.classList.add('is-hidden');
        this.downloadJsonBtn.classList.add('is-hidden');
        this.applyImportBtn.classList.remove('is-hidden');
        window.setTimeout(() => this.jsonText.focus(), 30);
      }
    }

    legacyCopy(text) {
      try {
        this.jsonText.focus();
        this.jsonText.select();
        const copied = document.execCommand('copy');
        if (copied) {
          this.setJsonStatus('JSON 文本已复制到剪贴板。', 'success');
        } else {
          this.setJsonStatus('复制失败，请手动全选文本框内容。', 'error');
        }
      } catch (error) {
        this.setJsonStatus('复制失败，请手动全选文本框内容。', 'error');
      }
    }

    copyJsonText() {
      const text = this.jsonText.value;
      if (!text) {
        this.setJsonStatus('没有可复制的存档文本。', 'error');
        return;
      }

      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text)
          .then(() => this.setJsonStatus('JSON 文本已复制到剪贴板。', 'success'))
          .catch(() => this.legacyCopy(text));
      } else {
        this.legacyCopy(text);
      }
    }

    downloadJson() {
      const text = this.jsonText.value || (() => {
        try {
          return JSON.stringify(SaveStore.serialize(this), null, 2);
        } catch (error) {
          return '';
        }
      })();

      if (!text) {
        this.setJsonStatus('没有可下载的存档文本。', 'error');
        return;
      }

      const now = new Date();
      const pad = (value) => String(value).padStart(2, '0');
      const stamp = `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}-${pad(now.getHours())}${pad(now.getMinutes())}`;
      const blob = new Blob([text], { type: 'application/json;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `metro-save-${stamp}.json`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      this.setJsonStatus('JSON 存档文件已生成下载。', 'success');
    }

    applyImport() {
      const raw = this.jsonText.value.trim();
      if (!raw) {
        this.setJsonStatus('请先粘贴存档 JSON。', 'error');
        return;
      }

      try {
        const parsed = SaveStore.parse(raw);
        this.applySave(parsed);
        parsed.savedAt = Date.now();
        this.lastSavedAt = parsed.savedAt;
        this.lastSaveMode = 'import';
        let stored = true;
        try {
          SaveStore.writeLocal(parsed);
        } catch (error) {
          stored = false;
        }
        this.closeArchive(false);
        this.refreshArchiveMeta();
        this.showToast(stored ? '存档已导入并恢复' : '已导入，但浏览器禁止本地存档');
      } catch (error) {
        this.setJsonStatus(error.message || '导入失败，请检查 JSON 内容。', 'error');
      }
    }

    requestMapSwitch(id) {
      const blueprint = window.Metro.MapData && window.Metro.MapData.BUILTINS
        ? window.Metro.MapData.BUILTINS[id]
        : null;
      if (!blueprint) {
        return;
      }
      if (CityMap.blueprint && CityMap.blueprint.id === id && CityMap.blueprint.source !== 'import') {
        this.showToast(`当前已是${blueprint.name}`);
        return;
      }
      const confirmed = window.confirm(
        `切换到${blueprint.name}会重新开局，并覆盖当前本机自动存档。确定继续吗？`
      );
      if (!confirmed) {
        return;
      }
      try {
        CityMap.useBuiltin(id);
        this.closeArchive(false);
        this.reset();
        this.saveLocal({ automatic: true, silent: true });
        this.showToast(`已切换到${blueprint.name}`);
      } catch (error) {
        this.showToast(error.message || '地图切换失败');
      }
    }

    handleMapFile() {
      if (!this.mapFileInput || !this.mapFileInput.files || this.mapFileInput.files.length === 0) {
        return;
      }
      const file = this.mapFileInput.files[0];
      if (this.mapStatusEl) {
        this.mapStatusEl.textContent = `正在读取 ${file.name}…`;
        this.mapStatusEl.classList.remove('is-error', 'is-success');
      }
      const reader = new FileReader();
      reader.onload = () => {
        if (this.mapText) {
          this.mapText.value = String(reader.result || '');
        }
        if (this.mapPanel) {
          this.mapPanel.classList.remove('is-hidden');
        }
        if (this.mapStatusEl) {
          this.mapStatusEl.textContent = `已读取 ${file.name}，点击“应用地图”开始新城市。`;
          this.mapStatusEl.classList.add('is-success');
        }
      };
      reader.onerror = () => {
        if (this.mapStatusEl) {
          this.mapStatusEl.textContent = `读取 ${file.name} 失败，请重试。`;
          this.mapStatusEl.classList.add('is-error');
        }
      };
      reader.readAsText(file);
      this.mapFileInput.value = '';
    }

    applyMapText() {
      if (!this.mapText) {
        return;
      }
      const raw = this.mapText.value.trim();
      if (!raw) {
        if (this.mapStatusEl) {
          this.mapStatusEl.textContent = '请先选择 GeoJSON 文件或粘贴地图数据。';
          this.mapStatusEl.classList.add('is-error');
        }
        return;
      }
      const confirmed = window.confirm('导入地图会重新开局，并覆盖当前本机自动存档。确定应用吗？');
      if (!confirmed) {
        return;
      }
      try {
        const blueprint = CityMap.importMap(raw);
        if (this.mapStatusEl) {
          this.mapStatusEl.textContent = `已载入${blueprint.name}：${blueprint.roads.length} 条道路，${blueprint.districts.length} 个片区。`;
          this.mapStatusEl.classList.add('is-success');
          this.mapStatusEl.classList.remove('is-error');
        }
        this.closeArchive(false);
        this.reset();
        this.saveLocal({ automatic: true, silent: true });
        this.showToast(`已导入地图：${blueprint.name}`);
      } catch (error) {
        if (this.mapStatusEl) {
          this.mapStatusEl.textContent = error.message || '地图数据解析失败。';
          this.mapStatusEl.classList.add('is-error');
          this.mapStatusEl.classList.remove('is-success');
        }
      }
    }

    handleReset(confirmRequired) {
      if (confirmRequired && !window.confirm('确定重新开始吗？当前进度会被覆盖。')) {
        return;
      }
      if (!this.archiveDialog.classList.contains('is-hidden')) {
        this.closeArchive(false);
      }
      this.reset();
      this.saveLocal({ automatic: true, silent: true });
      this.showToast(`已重置${this.currentCityName()}开局`);
    }
  }

  function boot() {
    window.__metroGame = new MetroGame();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
