(function ($) {
  "use strict";

  /**
   * This version keeps ALL features, but changes preload preview behavior:
   * - During preload (windowed + fullscreen), the viewer image stays on the FIRST slide only.
   * - Preloader ring still advances with a hard minimum step interval (default 20ms).
   * - Downloads are still concurrent (default 20).
   * - Icons/controls appear immediately with HTML (but are soft-disabled until preload finishes).
   */

  // Preload tuning
  var GPS_PRELOAD_CONCURRENCY_MAIN = 20;
  var GPS_PRELOAD_CONCURRENCY_FS = 20;

  // Hard cap for how fast UI "steps" during preload (one step per N ms)
  var GPS_PRELOAD_MIN_STEP_MS = 20;

  // Defer preloading so other HTML/resources can render first
  var GPS_MAIN_PRELOAD_DELAY_MS = 200; // after window.load
  var GPS_FS_PRELOAD_DELAY_MS = 0; // after window.load (when fullscreen requested)
  var GPS_PRELOAD_USE_IDLE = true; // use requestIdleCallback if available

  // Placeholder (1x1 transparent)
  var GPS_MAIN_PLACEHOLDER_DATA_URI =
    "data:image/gif;base64,R0lGODlhAQABAAAAACw=";

  function toBool(v) {
    if (v === true || v === 1 || v === "1") return true;
    if (typeof v === "string") {
      var s = v.toLowerCase();
      return s === "true" || s === "yes" || s === "on";
    }
    return false;
  }

  function clamp(n, min, max) {
    return Math.max(min, Math.min(max, n));
  }

  function uniq(arr) {
    var out = [];
    var seen = {};
    (arr || []).forEach(function (v) {
      if (v === undefined || v === null || v === "") return;
      if (!seen[v]) {
        seen[v] = true;
        out.push(v);
      }
    });
    return out;
  }

  function pxFrom(value, unit, baseWidth) {
    var v = parseFloat(value || 0);
    if (!v) return 0;
    if (unit === "em") {
      var fs = parseFloat($("body").css("font-size")) || 16;
      return v * fs;
    }
    if (unit === "%") {
      return (v / 100) * (baseWidth || 0);
    }
    return v;
  }

  function ensureNumber(v, fallback) {
    var n = parseFloat(v);
    return isFinite(n) ? n : fallback;
  }

  function imgLoad(src) {
    return new Promise(function (resolve) {
      if (!src) {
        resolve({ ok: false, src: src });
        return;
      }
      var img = new Image();
      img.onload = function () {
        resolve({ ok: true, src: src });
      };
      img.onerror = function () {
        resolve({ ok: false, src: src });
      };
      img.src = src;
    });
  }

  /**
   * Schedule heavy work after the page finishes loading (window.load),
   * and optionally when the browser is idle.
   */
  function scheduleAfterPageSettles(fn, delayMs) {
    var delay = parseInt(delayMs || 0, 10) || 0;

    var run = function () {
      if (GPS_PRELOAD_USE_IDLE && "requestIdleCallback" in window) {
        window.requestIdleCallback(
          function () {
            fn();
          },
          { timeout: 1500 }
        );
      } else {
        setTimeout(fn, 0);
      }
    };

    if (document.readyState === "complete") {
      setTimeout(run, delay);
    } else {
      $(window).one("load.gps360", function () {
        setTimeout(run, delay);
      });
    }
  }

  /**
   * Concurrent preloading + ordered, step-capped UI advancing.
   *
   * - Downloads: concurrent pool (concurrency)
   * - Display/progress: advances ONE frame per minStepIntervalMs (capped),
   *   and only in strict original list order.
   * - Duplicate URLs: de-duped at network layer via a promise cache, but still
   *   counted/displayed in the original list order.
   *
   * onProgress(pct, logicalLoaded, logicalTotal, lastSrcShown)
   */
  function preloadListCappedOrdered(list, onProgress, opts) {
    opts = opts || {};
    var concurrency = Math.max(1, parseInt(opts.concurrency || 8, 10));
    var minStepIntervalMs = Math.max(
      0,
      parseInt(opts.minStepIntervalMs || 0, 10)
    );

    var raw = list || [];
    var sources = raw.filter(function (v) {
      return v !== undefined && v !== null && v !== "";
    });

    var displayTotal =
      typeof opts.logicalTotal === "number" && opts.logicalTotal > 0
        ? opts.logicalTotal
        : sources.length;

    var realTotal = sources.length;

    function emit(pct, logicalLoaded, lastSrcShown) {
      if (!onProgress) return;
      onProgress(
        clamp(pct, 0, 100),
        logicalLoaded,
        displayTotal,
        lastSrcShown || null
      );
    }

    if (!realTotal) {
      emit(100, displayTotal, null);
      return Promise.resolve();
    }

    var doneAtIndex = new Array(realTotal);
    for (var k = 0; k < realTotal; k++) doneAtIndex[k] = false;

    var urlPromiseCache = {};

    function loadUrl(src) {
      if (!src) return Promise.resolve({ ok: false, src: src });
      if (urlPromiseCache[src]) return urlPromiseCache[src];
      urlPromiseCache[src] = imgLoad(src);
      return urlPromiseCache[src];
    }

    var completed = 0;
    var displayed = 0;
    var nextToDisplay = 0;

    var resolveAll = null;
    var promise = new Promise(function (resolve) {
      resolveAll = resolve;
    });

    emit(0, 0, null);

    var displayTimer = null;

    function logicalLoadedFromDisplayed() {
      return Math.min(
        displayTotal,
        Math.round((displayed * displayTotal) / realTotal)
      );
    }

    function pctFromDisplayed() {
      return (displayed / realTotal) * 100;
    }

    function canAdvanceOne() {
      return nextToDisplay < realTotal && doneAtIndex[nextToDisplay] === true;
    }

    function advanceOneStep() {
      if (!canAdvanceOne()) return false;

      var lastShown = sources[nextToDisplay] || null;
      nextToDisplay++;
      displayed++;

      emit(pctFromDisplayed(), logicalLoadedFromDisplayed(), lastShown);

      if (displayed >= realTotal) {
        emit(100, displayTotal, sources[realTotal - 1] || null);
        resolveAll();
        return true;
      }

      return true;
    }

    function ensureDisplayLoop() {
      if (displayTimer) return;

      var tick = function () {
        displayTimer = null;

        if (advanceOneStep()) {
          if (canAdvanceOne()) {
            displayTimer = setTimeout(tick, minStepIntervalMs);
          }
          return;
        }
      };

      displayTimer = setTimeout(tick, minStepIntervalMs);
    }

    var i = 0;
    var active = 0;

    function pumpDownloads() {
      while (active < concurrency && i < realTotal) {
        (function (idx, src) {
          active++;
          loadUrl(src).then(function () {
            active--;
            completed++;
            doneAtIndex[idx] = true;

            if (canAdvanceOne()) {
              ensureDisplayLoop();
            }

            if (completed < realTotal) {
              pumpDownloads();
            } else {
              if (canAdvanceOne()) {
                ensureDisplayLoop();
              }
            }
          });
        })(i, sources[i]);

        i++;
      }
    }

    pumpDownloads();

    return promise;
  }

  function makeCircle(
    $preloader,
    pct,
    progressColor,
    progressBgColor,
    loadedCount,
    totalCount
  ) {
    if (!$preloader || !$preloader.length) return;
    var $circle = $preloader.find(".gps-progress-circle");
    if (!$circle.length) return;

    var $value = $circle.find(".gps-progress-value");
    var p = clamp(Math.round(pct), 0, 100);
    var angle = p * 3.6;

    $circle.css(
      "background",
      "conic-gradient(" +
        progressColor +
        " 0deg " +
        angle +
        "deg, " +
        progressBgColor +
        " " +
        angle +
        "deg 360deg)"
    );

    if ($value.length) {
      if (typeof totalCount === "number" && totalCount > 0) {
        var l = typeof loadedCount === "number" ? loadedCount : 0;
        l = clamp(Math.floor(l), 0, totalCount);
        $value.text(l + "/" + totalCount);
      } else {
        $value.text("");
      }
    }
  }

  function now() {
    return Date.now ? Date.now() : +new Date();
  }

  $(function () {
    $(".gps-sphere-viewer").each(function () {
      var $viewer = $(this);

      var autoplaySpeed = parseInt($viewer.data("autoplay-speed"), 10) || 0;
      var resumeSpeed = parseInt($viewer.data("resume-speed"), 10) || 0;

      var dragHValue = ensureNumber($viewer.data("drag-horizontal"), 20);
      var dragHUnit = $viewer.data("drag-horizontal-unit") || "px";
      var dragVValue = ensureNumber($viewer.data("drag-vertical"), 20);
      var dragVUnit = $viewer.data("drag-vertical-unit") || "px";

      var cyclicVertical = toBool($viewer.data("cyclic-vertical"));
      var mouseDragEnabled = toBool($viewer.data("mouse-drag"));
      var touchDragEnabled = toBool($viewer.data("touch-drag"));

      var reverseH = toBool($viewer.data("reverse-horizontal"));
      var reverseV = toBool($viewer.data("reverse-vertical"));

      var fullscreenEnabled = toBool($viewer.data("fullscreen"));
      var microscopeEnabled = toBool($viewer.data("microscope"));
      var microscopeBg = $viewer.data("microscope-bg") || "#111111";

      var progressColor = $viewer.data("progress-color") || "#00ff00";
      var progressBgColor =
        $viewer.data("progress-background-color") ||
        $viewer.data("progress-bg-color") ||
        "#333333";
      var processPanBg = $viewer.data("process-pan-bg") || "#ffffff";
      var loadingWordColor = $viewer.data("loading-word-color") || "#000000";

      var $windowed = $viewer.find(".gps-windowed-viewer");
      var $windowImg = $viewer.find(".gps-viewer-image");
      var $windowPreloader = $windowed.find(".gps-preloader");

      var $fsViewer = $viewer.find(".gps-fullscreen-viewer");
      var $fsImg = $viewer.find(".gps-viewer-image-fullscreen");
      var $fsPreloader = $fsViewer.find(".gps-preloader");

      var $controls = $viewer.find(".control-icons");
      var $controlsFs = $viewer.find(".control-icons-fullscreen");

      var $extendIcon = $viewer.find(".extend-icon");
      var $shrinkIcon = $viewer.find(".shrink-icon");

      var $vectorOverlay = $viewer.find(".gps-vector-overlay");
      var $vectorOverlayFs = $viewer.find(".gps-vector-overlay-fullscreen");

      var $magnifier = $viewer.find(".gps-magnifier");

      if (!$windowed.length || !$windowImg.length) return;

      var $innerDiskMain = null;
      var $innerDiskFs = null;

      function setupProgressCircle($preloader, isFullscreen) {
        if (!$preloader || !$preloader.length) return;

        var $circle = $preloader.find(".gps-progress-circle");
        if (!$circle.length) return;

        var $value = $circle.find(".gps-progress-value");
        if ($value.length) {
          $value.css({
            color: loadingWordColor,
            fontWeight: 600,
            lineHeight: 1
          });
        }

        var baseSize = isFullscreen ? "140px" : "120px";
        $circle.css({ width: baseSize, height: baseSize });

        var $inner = $circle.find(".gps-progress-inner");
        if (!$inner.length) {
          $inner = $("<div class='gps-progress-inner'></div>").appendTo($circle);
        }
        $inner.css({ backgroundColor: processPanBg });

        var $center = $circle.find(".gps-progress-center");
        if (!$center.length) {
          $center = $("<div class='gps-progress-center'></div>").appendTo(
            $circle
          );
        }

        if ($value.length && !$center.find(".gps-progress-value").length) {
          $value.appendTo($center);
        }

        if (isFullscreen) $innerDiskFs = $inner;
        else $innerDiskMain = $inner;
      }

      function updateInnerThumbByUrl(url) {
        if (!url) return;
        if ($innerDiskMain && $innerDiskMain.length) {
          $innerDiskMain.css({ backgroundImage: "url(" + url + ")" });
        }
        if ($innerDiskFs && $innerDiskFs.length) {
          $innerDiskFs.css({ backgroundImage: "url(" + url + ")" });
        }
      }

      function updateInnerThumb(frame) {
        if (!frame) return;
        var bg = frame.thumb || frame.src || frame.fullFs || frame.full || "";
        if (!bg) {
          if ($innerDiskMain) $innerDiskMain.css({ backgroundImage: "none" });
          if ($innerDiskFs) $innerDiskFs.css({ backgroundImage: "none" });
          return;
        }
        updateInnerThumbByUrl(bg);
      }

      function setWindowedControlsEnabled(enabled) {
        var pe = enabled ? "auto" : "none";
        var op = enabled ? 1 : 0.7;
        if ($controls.length) $controls.css({ pointerEvents: pe, opacity: op });
        if ($vectorOverlay.length)
          $vectorOverlay.css({ pointerEvents: pe, opacity: op });
        if (fullscreenEnabled && $extendIcon.length)
          $extendIcon.css({ pointerEvents: pe, opacity: op });
      }

      function setFullscreenControlsEnabled(enabled) {
        var pe = enabled ? "auto" : "none";
        var op = enabled ? 1 : 0.7;
        if ($controlsFs.length) $controlsFs.css({ pointerEvents: pe, opacity: op });
        if ($vectorOverlayFs.length)
          $vectorOverlayFs.css({ pointerEvents: pe, opacity: op });
        if ($shrinkIcon.length)
          $shrinkIcon.css({ pointerEvents: "auto", opacity: 1 });
      }

      var frames = { main: [], top: {}, bottom: {} };
      var arrayOrderTop = [];
      var arrayOrderBottom = [];

      $viewer.find(".gps-frame-list").each(function () {
        var $list = $(this);
        var group = ($list.data("group") || "main").toString();
        var ai = $list.data("array-index");
        var arrayIndex =
          ai !== undefined && ai !== null && ai !== ""
            ? parseInt(ai, 10)
            : null;

        $list.find("img").each(function () {
          var $img = $(this);
          var f = {
            thumb: $img.data("thumb") || $img.attr("src") || "",
            src: $img.data("src") || $img.attr("src") || "",
            full:
              $img.data("full") || $img.data("src") || $img.attr("src") || "",
            fullFs:
              $img.data("full-fs") ||
              $img.data("fullFs") ||
              $img.data("full_fs") ||
              ""
          };

          if (group === "main") {
            frames.main.push(f);
          } else if (group === "top") {
            if (!frames.top[arrayIndex]) {
              frames.top[arrayIndex] = [];
              arrayOrderTop.push(arrayIndex);
            }
            frames.top[arrayIndex].push(f);
          } else if (group === "bottom") {
            if (!frames.bottom[arrayIndex]) {
              frames.bottom[arrayIndex] = [];
              arrayOrderBottom.push(arrayIndex);
            }
            frames.bottom[arrayIndex].push(f);
          }
        });
      });

      arrayOrderTop = uniq(arrayOrderTop).sort(function (a, b) {
        return a - b;
      });
      arrayOrderBottom = uniq(arrayOrderBottom).sort(function (a, b) {
        return a - b;
      });

      var totalFrames = 0;
      totalFrames += frames.main.length;
      arrayOrderTop.forEach(function (idx) {
        totalFrames += (frames.top[idx] || []).length;
      });
      arrayOrderBottom.forEach(function (idx) {
        totalFrames += (frames.bottom[idx] || []).length;
      });

      function collectSmallSources() {
        var smalls = [];
        frames.main.forEach(function (f) {
          if (f.src) smalls.push(f.src);
          else if (f.thumb) smalls.push(f.thumb);
        });
        arrayOrderTop.forEach(function (idx) {
          (frames.top[idx] || []).forEach(function (f) {
            if (f.src) smalls.push(f.src);
            else if (f.thumb) smalls.push(f.thumb);
          });
        });
        arrayOrderBottom.forEach(function (idx) {
          (frames.bottom[idx] || []).forEach(function (f) {
            if (f.src) smalls.push(f.src);
            else if (f.thumb) smalls.push(f.thumb);
          });
        });
        return smalls;
      }

      function collectFullSources() {
        var fulls = [];
        frames.main.forEach(function (f) {
          if (f.fullFs) fulls.push(f.fullFs);
          else if (f.full) fulls.push(f.full);
          else if (f.src) fulls.push(f.src);
          else if (f.thumb) fulls.push(f.thumb);
        });
        arrayOrderTop.forEach(function (idx) {
          (frames.top[idx] || []).forEach(function (f) {
            if (f.fullFs) fulls.push(f.fullFs);
            else if (f.full) fulls.push(f.full);
            else if (f.src) fulls.push(f.src);
            else if (f.thumb) fulls.push(f.thumb);
          });
        });
        arrayOrderBottom.forEach(function (idx) {
          (frames.bottom[idx] || []).forEach(function (f) {
            if (f.fullFs) fulls.push(f.fullFs);
            else if (f.full) fulls.push(f.full);
            else if (f.src) fulls.push(f.src);
            else if (f.thumb) fulls.push(f.thumb);
          });
        });
        return uniq(fulls);
      }

      var currentGroup = "main";
      var currentArrayIndex = null;
      var currentIndex = 0;

      var isFullscreen = false;
      var isDragging = false;
      var dragStartX = 0;
      var dragStartY = 0;
      var lastMoveAt = 0;

      var thresholdH = 10;
      var thresholdV = 10;

      var autoplayTimer = null;
      var resumeTimer = null;
      var isPaused = false;
      var autoReverse = false;

      var microscopeOn = false;
      var zoomLevel = 2;

      var groupSequence = (function () {
        var seq = [];
        arrayOrderTop.forEach(function (idx) {
          var list = frames.top[idx] || [];
          if (list.length) seq.push({ group: "top", index: idx });
        });
        seq.push({ group: "main", index: null });
        arrayOrderBottom.forEach(function (idx) {
          var list = frames.bottom[idx] || [];
          if (list.length) seq.push({ group: "bottom", index: idx });
        });
        return seq;
      })();
      var groupPos = 0;

      var loadedFull = {};
      var fsFullyPreloaded = false;
      var fsPreloadToken = 0;

      var isMainPreloading = true;
      var isFsPreloading = false;

      var mainTotal = totalFrames || 1;
      var fsTotal = totalFrames || 1;

      // Cached first images (stay displayed during preload)
      var firstWindowedSrc = "";
      var firstFullscreenSrc = "";

      function isLocked() {
        return isMainPreloading || isFsPreloading;
      }

      function getCurrentList() {
        if (currentGroup === "main") return frames.main;
        if (currentGroup === "top") return frames.top[currentArrayIndex] || [];
        if (currentGroup === "bottom")
          return frames.bottom[currentArrayIndex] || [];
        return [];
      }

      function getCurrentFrame() {
        var list = getCurrentList();
        if (!list.length) return null;
        currentIndex = clamp(currentIndex, 0, list.length - 1);
        return list[currentIndex];
      }

      function syncGroupPos() {
        for (var i = 0; i < groupSequence.length; i++) {
          var g = groupSequence[i];
          if (g.group === currentGroup && g.index === currentArrayIndex) {
            groupPos = i;
            return;
          }
        }
        for (var j = 0; j < groupSequence.length; j++) {
          if (groupSequence[j].group === "main") {
            groupPos = j;
            currentGroup = "main";
            currentArrayIndex = null;
            return;
          }
        }
      }

      function resetToFirstFrameAndRender() {
        currentGroup = "main";
        currentArrayIndex = null;
        currentIndex = 0;
        syncGroupPos();
        renderFrame();
      }

      function showPreloaderMain() {
        isMainPreloading = true;
        if (!$windowPreloader || !$windowPreloader.length) return;
        setupProgressCircle($windowPreloader, false);
        $windowPreloader.css({ display: "flex", pointerEvents: "auto" });
        makeCircle(
          $windowPreloader,
          0,
          progressColor,
          progressBgColor,
          0,
          mainTotal
        );
      }

      function hidePreloaderMain() {
        isMainPreloading = false;
        if (!$windowPreloader || !$windowPreloader.length) return;
        $windowPreloader.fadeOut(150, function () {
          $windowPreloader.css({ display: "none", pointerEvents: "none" });
        });
      }

      function showPreloaderFs() {
        isFsPreloading = true;
        if (!$fsPreloader || !$fsPreloader.length) return;
        setupProgressCircle($fsPreloader, true);
        $fsPreloader.css({ display: "flex", pointerEvents: "auto" });
        makeCircle(
          $fsPreloader,
          0,
          progressColor,
          progressBgColor,
          0,
          fsTotal
        );
      }

      function hidePreloaderFs() {
        isFsPreloading = false;
        if (!$fsPreloader || !$fsPreloader.length) return;
        $fsPreloader.fadeOut(150, function () {
          $fsPreloader.css({ display: "none", pointerEvents: "none" });
        });
      }

      function showControlsWindowed() {
        if ($controls.length) $controls.show();
        if ($vectorOverlay.length) $vectorOverlay.show();
        if (fullscreenEnabled && $extendIcon.length) $extendIcon.show();
      }

      function showControlsFullscreen() {
        if ($controlsFs.length) $controlsFs.show();
        if ($vectorOverlayFs.length) $vectorOverlayFs.show();
        if ($shrinkIcon.length) $shrinkIcon.show();
      }

      function hideControlsFullscreen() {
        if ($controlsFs.length) $controlsFs.hide();
        if ($vectorOverlayFs.length) $vectorOverlayFs.hide();
        if ($shrinkIcon.length) $shrinkIcon.hide();
      }

      function preloadFullscreenAll(onProgress) {
        if (fsFullyPreloaded) {
          if (onProgress) onProgress(100, fsTotal, fsTotal, null);
          return Promise.resolve();
        }

        var fulls = collectFullSources();
        fsTotal = totalFrames || fulls.length || 1;
        var token = ++fsPreloadToken;

        return preloadListCappedOrdered(
          fulls,
          function (pct, logicalLoaded, logicalTotal, lastSrcShown) {
            if (token !== fsPreloadToken) return;
            fsTotal = logicalTotal || fsTotal;
            if (onProgress) onProgress(pct, logicalLoaded, fsTotal, lastSrcShown);
          },
          {
            concurrency: GPS_PRELOAD_CONCURRENCY_FS,
            logicalTotal: fsTotal,
            minStepIntervalMs: GPS_PRELOAD_MIN_STEP_MS
          }
        ).then(function () {
          if (token !== fsPreloadToken) return;
          fulls.forEach(function (u) {
            if (u) loadedFull[u] = true;
          });
          fsFullyPreloaded = true;
        });
      }

      function renderFrame() {
        var frame = getCurrentFrame();
        if (!frame) return;

        updateInnerThumb(frame);

        var smallSrc = frame.src || frame.thumb || frame.fullFs || frame.full;
        if (smallSrc) {
          $windowImg.attr("src", smallSrc);
        }

        if (isFullscreen && $fsImg.length) {
          var bestFull = frame.fullFs || frame.full || frame.src || frame.thumb;
          if (bestFull) {
            $fsImg.attr("src", bestFull);
          }
        }
      }

      function nextFrame() {
        var list = getCurrentList();
        if (!list.length) return;
        currentIndex = (currentIndex + 1) % list.length;
        renderFrame();
      }

      function prevFrame() {
        var list = getCurrentList();
        if (!list.length) return;
        currentIndex = (currentIndex - 1 + list.length) % list.length;
        renderFrame();
      }

      function switchVertical(directionUp) {
        if (!groupSequence.length) return;

        syncGroupPos();
        var step = directionUp ? -1 : 1;
        if (reverseV) step = -step;

        if (cyclicVertical) {
          groupPos =
            (groupPos + step + groupSequence.length) % groupSequence.length;
        } else {
          var nextPos = groupPos + step;
          if (nextPos < 0 || nextPos >= groupSequence.length) return;
          groupPos = nextPos;
        }

        var target = groupSequence[groupPos];
        currentGroup = target.group;
        currentArrayIndex = target.index;

        var list = getCurrentList();
        if (!list.length) {
          currentGroup = "main";
          currentArrayIndex = null;
          currentIndex = 0;
        } else {
          currentIndex = clamp(currentIndex, 0, list.length - 1);
        }

        renderFrame();
      }

      function stopAutoplay() {
        if (autoplayTimer) {
          clearInterval(autoplayTimer);
          autoplayTimer = null;
        }
      }

      function startAutoplay() {
        if (autoplaySpeed <= 0) return;
        if (isPaused) return;
        if (microscopeOn) return;
        if (isLocked()) return;
        stopAutoplay();
        autoplayTimer = setInterval(function () {
          if (autoReverse) {
            prevFrame();
          } else {
            nextFrame();
          }
        }, autoplaySpeed);
      }

      function scheduleResume() {
        if (resumeTimer) {
          clearTimeout(resumeTimer);
          resumeTimer = null;
        }
        if (resumeSpeed <= 0) return;
        if (isPaused) return;
        if (microscopeOn) return;
        if (isLocked()) return;
        resumeTimer = setTimeout(function () {
          if (!isPaused && !microscopeOn && !isLocked()) {
            startAutoplay();
          }
        }, resumeSpeed);
      }

      function pauseUI() {
        $viewer.find(".gps-pause-icon, .gps-pause-icon-fullscreen").hide();
        $viewer.find(".gps-play-icon, .gps-play-icon-fullscreen").show();
      }

      function playUI() {
        $viewer.find(".gps-play-icon, .gps-play-icon-fullscreen").hide();
        $viewer.find(".gps-pause-icon, .gps-pause-icon-fullscreen").show();
      }

      function pause() {
        isPaused = true;
        stopAutoplay();
        pauseUI();
      }

      function play() {
        if (isLocked()) return;
        isPaused = false;
        playUI();
        startAutoplay();
      }

      function openFullscreen() {
        if (!fullscreenEnabled || !$fsViewer.length) return;
        if (isFullscreen) return;

        stopAutoplay();

        isFullscreen = true;
        $("body").css({ overflow: "hidden" });

        $fsViewer.css({
          position: "fixed",
          top: 0,
          left: 0,
          width: "100%",
          height: "100%",
          zIndex: 999999,
          display: "flex"
        });

        showControlsFullscreen();
        setFullscreenControlsEnabled(false);

        if (!firstFullscreenSrc) {
          var frame = getCurrentFrame();
          if (frame) {
            firstFullscreenSrc =
              frame.src || frame.thumb || frame.fullFs || frame.full || "";
          }
        }
        if (firstFullscreenSrc) {
          $fsImg.attr("src", firstFullscreenSrc);
          updateInnerThumbByUrl(firstFullscreenSrc);
        }

        if (fsFullyPreloaded) {
          hidePreloaderFs();
          setFullscreenControlsEnabled(true);
          resetToFirstFrameAndRender();
          isPaused = false;
          playUI();
          startAutoplay();
          return;
        }

        showPreloaderFs();

        scheduleAfterPageSettles(function () {
          if (!isFullscreen) return;

          preloadFullscreenAll(function (pct, logicalLoaded, total) {
            if (!isFullscreen) return;
            fsTotal = total || fsTotal;

            makeCircle(
              $fsPreloader,
              pct,
              progressColor,
              progressBgColor,
              logicalLoaded,
              fsTotal
            );
          }).then(function () {
            if (!isFullscreen) return;
            makeCircle(
              $fsPreloader,
              100,
              progressColor,
              progressBgColor,
              fsTotal,
              fsTotal
            );

            setTimeout(function () {
              if (!isFullscreen) return;
              hidePreloaderFs();
              setFullscreenControlsEnabled(true);
              resetToFirstFrameAndRender();
              isPaused = false;
              playUI();
              startAutoplay();
            }, 150);
          });
        }, GPS_FS_PRELOAD_DELAY_MS);
      }

      function closeFullscreen() {
        if (!isFullscreen) return;

        isFullscreen = false;
        fsPreloadToken++;
        $("body").css({ overflow: "" });

        $fsViewer.fadeOut(150, function () {
          hidePreloaderFs();
          hideControlsFullscreen();
        });

        renderFrame();
        scheduleResume();
      }

      function setMicroscope(on) {
        if (!microscopeEnabled || !$magnifier.length) return;
        if (isLocked()) return;

        microscopeOn = !!on;

        if (!microscopeOn) {
          $magnifier.hide();
          $viewer.find(".gps-microscope-icon").removeClass("active");
          scheduleResume();
          return;
        }

        pause();
        $viewer.find(".gps-microscope-icon").addClass("active");

        var size = $magnifier.width() || 160;

        $magnifier.css({
          display: "none",
          width: size,
          height: size,
          backgroundColor: microscopeBg,
          zIndex: 9999
        });
      }

      function updateMagnifier(pageX, pageY) {
        if (!microscopeOn || !$magnifier.length) return;

        var frame = getCurrentFrame();
        if (!frame) return;

        var offset = $windowed.offset();
        if (!offset) return;

        var x = pageX - offset.left;
        var y = pageY - offset.top;

        var w = $windowed.width();
        var h = $windowed.height();
        if (w <= 0 || h <= 0) return;

        var size = $magnifier.outerWidth() || 160;
        var half = size / 2;

        x = clamp(x, half, w - half);
        y = clamp(y, half, h - half);

        var hi = frame.fullFs || frame.full || frame.src || frame.thumb;
        if (!hi) return;

        $magnifier
          .show()
          .css({ left: x - half + "px", top: y - half + "px" });

        var bgX = x * zoomLevel - half;
        var bgY = y * zoomLevel - half;

        $magnifier.css({
          backgroundImage: "url(" + hi + ")",
          backgroundSize: w * zoomLevel + "px " + h * zoomLevel + "px",
          backgroundPosition: "-" + bgX + "px -" + bgY + "px"
        });
      }

      function initThresholds() {
        thresholdH = pxFrom(dragHValue, dragHUnit, $viewer.width());
        thresholdV = pxFrom(dragVValue, dragVUnit, $viewer.width());
        if (!thresholdH) thresholdH = 10;
        if (!thresholdV) thresholdV = 10;
      }

      function canStartDrag(isTouch) {
        if (isLocked()) return false;
        return isTouch ? touchDragEnabled : mouseDragEnabled;
      }

      // NEW: helper to detect clicks on enlarge/shrink so they don't start drag/pause
      function isFsToggleEvent(e) {
        var $t = $(e.target);
        return $t.closest(".extend-icon, .shrink-icon").length > 0;
      }

      function startDrag(point) {
        if (isLocked()) return;
        isDragging = true;
        dragStartX = point.pageX;
        dragStartY = point.pageY;
        lastMoveAt = now();
        pause();
      }

      function moveDrag(point) {
        if (!isDragging) return;
        if (isLocked()) return;

        var dx = point.pageX - dragStartX;
        var dy = point.pageY - dragStartY;

        var t = now();
        if (t - lastMoveAt < 12) return;
        lastMoveAt = t;

        if (Math.abs(dx) >= thresholdH) {
          var goPrev = dx > 0;
          if (reverseH) goPrev = !goPrev;

          if (goPrev) {
            prevFrame();
            autoReverse = true;
          } else {
            nextFrame();
            autoReverse = false;
          }

          dragStartX = point.pageX;
        }

        if (Math.abs(dy) >= thresholdV) {
          var up = dy < 0;
          switchVertical(up);
          dragStartY = point.pageY;
        }
      }

      function endDrag() {
        isDragging = false;
      }

      function bind() {
        initThresholds();
        $(window).on("resize.gps360", function () {
          initThresholds();
          renderFrame();
        });

        $viewer.on("click", ".gps-prev-icon", function (e) {
          e.preventDefault();
          if (isLocked()) return;
          stopAutoplay();
          prevFrame();
          autoReverse = true;
          scheduleResume();
        });

        $viewer.on("click", ".gps-next-icon", function (e) {
          e.preventDefault();
          if (isLocked()) return;
          stopAutoplay();
          nextFrame();
          autoReverse = false;
          scheduleResume();
        });

        $viewer.on("click", ".gps-pause-icon", function (e) {
          e.preventDefault();
          if (isLocked()) return;
          pause();
        });

        $viewer.on("click", ".gps-play-icon", function (e) {
          e.preventDefault();
          if (isLocked()) return;
          play();
        });

        $viewer.on("click", ".gps-prev-icon-fullscreen", function (e) {
          e.preventDefault();
          if (isLocked()) return;
          stopAutoplay();
          prevFrame();
          autoReverse = true;
          scheduleResume();
        });

        $viewer.on("click", ".gps-next-icon-fullscreen", function (e) {
          e.preventDefault();
          if (isLocked()) return;
          stopAutoplay();
          nextFrame();
          autoReverse = false;
          scheduleResume();
        });

        $viewer.on("click", ".gps-pause-icon-fullscreen", function (e) {
          e.preventDefault();
          if (isLocked()) return;
          pause();
        });

        $viewer.on("click", ".gps-play-icon-fullscreen", function (e) {
          e.preventDefault();
          if (isLocked()) return;
          play();
        });

        if (fullscreenEnabled) {
          $viewer.on("click", ".extend-icon", function (e) {
            e.preventDefault();
            openFullscreen();
          });

          $viewer.on("click", ".shrink-icon", function (e) {
            e.preventDefault();
            closeFullscreen();
          });

          $(document).on("keydown.gps360fs", function (e) {
            if (e.key === "Escape" || e.keyCode === 27) {
              if (microscopeOn) setMicroscope(false);
              else closeFullscreen();
            }
          });
        } else {
          $(document).on("keydown.gps360mic", function (e) {
            if (e.key === "Escape" || e.keyCode === 27) {
              if (microscopeOn) setMicroscope(false);
            }
          });
        }

        $viewer.on(
          "wheel",
          ".gps-windowed-viewer, .gps-fullscreen-viewer",
          function (e) {
            if (isLocked()) return;
            if (microscopeOn) return;

            e.preventDefault();

            // Same behavior as mouse dragging:
            // Pause autoplay and switch UI to "paused" (show play icon), no auto resume
            pause();

            var dy = e.originalEvent.deltaY || 0;

            if (dy < 0) {
              if (reverseH) {
                nextFrame();
                autoReverse = false;
              } else {
                prevFrame();
                autoReverse = true;
              }
            } else {
              if (reverseH) {
                prevFrame();
                autoReverse = true;
              } else {
                nextFrame();
                autoReverse = false;
              }
            }
          }
        );

        if (microscopeEnabled) {
          $viewer.on("click", ".gps-microscope-icon", function (e) {
            e.preventDefault();
            e.stopPropagation();
            if (isLocked()) return;
            setMicroscope(!microscopeOn);
          });

          $viewer.on("click", ".gps-windowed-viewer", function () {
            if (microscopeOn) setMicroscope(false);
          });

          $viewer.on("mousemove", ".gps-windowed-viewer", function (e) {
            if (!microscopeOn) return;
            updateMagnifier(e.pageX, e.pageY);
          });

          $viewer.on("touchmove", ".gps-windowed-viewer", function (e) {
            if (!microscopeOn) return;
            var t = e.originalEvent.touches && e.originalEvent.touches[0];
            if (!t) return;
            updateMagnifier(t.pageX, t.pageY);
          });

          $(document).on(
            "mouseup.gps360mic touchend.gps360mic touchcancel.gps360mic",
            function () {
              if (microscopeOn && $magnifier.length) $magnifier.hide();
            }
          );
        }

        $viewer.on(
          "mousedown",
          ".gps-windowed-viewer, .gps-fullscreen-viewer",
          function (e) {
            // NEW: clicking enlarge/shrink should not start drag or pause
            if (isFsToggleEvent(e)) return;
            if (!canStartDrag(false)) return;
            if (microscopeOn) return;
            e.preventDefault();
            startDrag(e);
          }
        );

        $viewer.on(
          "touchstart",
          ".gps-windowed-viewer, .gps-fullscreen-viewer",
          function (e) {
            // NEW: tapping enlarge/shrink should not start drag or pause
            if (isFsToggleEvent(e)) return;
            if (!canStartDrag(true)) return;
            if (microscopeOn) return;
            var t = e.originalEvent.touches && e.originalEvent.touches[0];
            if (!t) return;
            startDrag(t);
          }
        );

        $(document).on("mousemove.gps360drag", function (e) {
          if (!isDragging) return;
          moveDrag(e);
        });

        $(document).on("touchmove.gps360drag", function (e) {
          if (!isDragging) return;
          var t = e.originalEvent.touches && e.originalEvent.touches[0];
          if (!t) return;
          moveDrag(t);
        });

        $(document).on(
          "mouseup.gps360drag touchend.gps360drag touchcancel.gps360drag",
          function () {
            endDrag();
          }
        );
      }

      function init() {
        // Make windowed icons visible immediately with HTML
        showControlsWindowed();
        setWindowedControlsEnabled(false);

        // Fullscreen UI remains hidden until fullscreen is opened
        if ($fsViewer.length) $fsViewer.hide();
        hideControlsFullscreen();

        setupProgressCircle($windowPreloader, false);
        if ($fsPreloader.length) setupProgressCircle($fsPreloader, true);

        // Bind events immediately (actions are blocked by isLocked() until preload finishes)
        bind();

        // Show placeholder immediately
        $windowImg.attr("src", GPS_MAIN_PLACEHOLDER_DATA_URI);

        // Set the first windowed image and keep it during preload
        var first = frames.main[0] || null;
        if (first) {
          firstWindowedSrc = first.thumb || first.src || "";
        }
        if (firstWindowedSrc) {
          $windowImg.attr("src", firstWindowedSrc);
          updateInnerThumbByUrl(firstWindowedSrc);
        }

        var smalls = collectSmallSources();
        mainTotal = totalFrames || 1;

        showPreloaderMain();

        // Main slides preload starts after page load + idle
        scheduleAfterPageSettles(function () {
          preloadListCappedOrdered(
            smalls,
            function (pct, logicalLoaded, logicalTotal) {
              mainTotal = logicalTotal || mainTotal;

              // Do NOT swap windowed image during preload; only update the ring
              makeCircle(
                $windowPreloader,
                pct,
                progressColor,
                progressBgColor,
                logicalLoaded,
                mainTotal
              );
            },
            {
              concurrency: GPS_PRELOAD_CONCURRENCY_MAIN,
              logicalTotal: mainTotal,
              minStepIntervalMs: GPS_PRELOAD_MIN_STEP_MS
            }
          ).then(function () {
            makeCircle(
              $windowPreloader,
              100,
              progressColor,
              progressBgColor,
              mainTotal,
              mainTotal
            );

            setTimeout(function () {
              hidePreloaderMain();

              // Enable windowed controls after preload
              setWindowedControlsEnabled(true);

              // After preload completes: reset to first frame and autoplay
              resetToFirstFrameAndRender();
              isPaused = false;
              playUI();
              startAutoplay();
            }, 150);
          });
        }, GPS_MAIN_PRELOAD_DELAY_MS);
      }

      init();
    });
  });
})(jQuery);
