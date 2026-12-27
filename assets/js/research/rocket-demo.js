/**
 * rocket-demo.js — "How far can a water rocket fly?": a two-input simulator,
 * a Gaussian-process surrogate built from the launches so far, and Bayesian
 * optimization by expected improvement.
 *
 *   Left canvas   The rocket on its launcher. Both inputs show on the object
 *                 itself: the water level in the bottle and its tilt.
 *                 "Launch" runs the simulator and animates the flight.
 *   Right canvas  The surrogate's map of predicted distance (or, toggled, its
 *                 uncertainty) over every combination of the two inputs,
 *                 built only from the launches made so far. Clicking the map
 *                 selects that setting.
 *   BO button     Chooses the setting with the highest expected improvement,
 *                 marks it on the map, explains the choice, and launches it.
 *
 * Markup (in _pages/research.md): an element with data-rd-demo="rocket"
 * containing elements tagged data-rd="canvas-scene", "canvas-map", "fill",
 * "angle", "launch", "bo", "map-mode", "reset", "readout", and outputs
 * tagged data-rd-out="fill" and data-rd-out="angle". The element may start
 * with the `hidden` attribute; it is revealed when the script runs, so the
 * figure only appears for visitors with JavaScript.
 *
 * Depends on: rd-core.js (GP, plotting, sliders), rocket-model.js (simulator).
 */
(function (RD) {
  'use strict';

  /* ---------------- Settings ---------------- */
  var MAP_N = 50;              // surrogate map resolution (MAP_N x MAP_N)
  var FIELD_M = 72;            // meters of field shown in the scene
  var D_MAX = 65;              // top of the color scale, meters
  var XI = 0.01;               // EI exploration margin (standardized units)
  var SAMPLES_PER_FRAME = 2;   // animation speed
  var START = { fill: 0.6, angle: 65 };
  // Starter launches, made silently on load and on Reset, so the map is
  // visible from the start. Chosen away from the optimum.
  var STARTERS = [[0.20, 70], [0.60, 25], [0.80, 55]];

  var M = RD.rocket, RG = M.RANGE;

  /* ---------------- Colour scales (site palette) ---------------- */
  // Predicted distance: white -> pale blue -> bright blue -> sea -> ink.
  var SCALE_MEAN = [[255, 255, 255], [198, 234, 250], [0, 160, 209], [0, 109, 153], [22, 53, 74]];
  // Uncertainty: white -> sand -> rust.
  var SCALE_SD = [[255, 255, 255], [245, 222, 205], [214, 140, 96], [165, 74, 25]];

  function lerpColor(stops, v) {
    v = Math.min(1, Math.max(0, v));
    var k = Math.min(stops.length - 2, Math.floor(v * (stops.length - 1)));
    var f = v * (stops.length - 1) - k, a = stops[k], b = stops[k + 1];
    return [a[0] + f * (b[0] - a[0]), a[1] + f * (b[1] - a[1]), a[2] + f * (b[2] - a[2])];
  }
  function css(rgb) { return 'rgb(' + rgb.map(Math.round).join(',') + ')'; }

  /* ------------------------------------------------------------------ */
  /* Surrogate                                                           */
  /* ------------------------------------------------------------------ */

  /**
   * Fit a GP to standardized distances with a Matérn-5/2 kernel and one
   * lengthscale per input, chosen by maximizing the log marginal likelihood
   * over a 9 x 9 grid.
   */
  function fitSurrogate(U, y) {
    var n = y.length;
    var mean = y.reduce(function (s, v) { return s + v; }, 0) / n;
    var sd = n > 1 ? Math.sqrt(y.reduce(function (s, v) { return s + (v - mean) * (v - mean); }, 0) / n) : 0;
    if (!(sd > 1e-9)) sd = 10;
    var z = y.map(function (v) { return (v - mean) / sd; });
    var grid = RD.linspace(Math.log10(0.08), Math.log10(1.5), 9).map(function (v) { return Math.pow(10, v); });
    var best = null;
    grid.forEach(function (a) {
      grid.forEach(function (b) {
        var model = RD.gp.fit(U, z, { kernel: 'matern52', ells: [a, b], sf2: 1, sn2: 1e-4 });
        var lml = RD.gp.logMarginal(model);
        if (!best || lml > best.lml) best = { lml: lml, model: model };
      });
    });
    return { model: best.model, mean: mean, sd: sd, zmax: Math.max.apply(null, z) };
  }

  /** Predicted mean and sd (metres) and expected improvement on the map grid. */
  function predictMap(fit) {
    var pts = [];
    for (var j = 0; j < MAP_N; j++) for (var i = 0; i < MAP_N; i++) pts.push([i / (MAP_N - 1), j / (MAP_N - 1)]);
    var p = RD.gp.predict(fit.model, pts);
    var mu = new Float64Array(pts.length), sd = new Float64Array(pts.length), ei = new Float64Array(pts.length);
    for (var k = 0; k < pts.length; k++) {
      mu[k] = fit.mean + fit.sd * p.mu[k];
      sd[k] = fit.sd * p.sd[k];
      var imp = p.mu[k] - fit.zmax - XI, q = imp / p.sd[k];
      ei[k] = imp * RD.stats.cdf(q) + p.sd[k] * RD.stats.pdf(q);
    }
    return { pts: pts, mu: mu, sd: sd, ei: ei };
  }

  /* ------------------------------------------------------------------ */
  /* Bottle drawing                                                      */
  /* ------------------------------------------------------------------ */

  function polyArea(poly) {
    var a = 0;
    for (var i = 0; i < poly.length; i++) {
      var p = poly[i], q = poly[(i + 1) % poly.length];
      a += p[0] * q[1] - q[0] * p[1];
    }
    return Math.abs(a) / 2;
  }

  /** Part of a convex polygon below the horizontal line y = level (screen y grows downward). */
  function clipBelow(poly, level) {
    var out = [];
    for (var i = 0; i < poly.length; i++) {
      var p = poly[i], q = poly[(i + 1) % poly.length];
      var pin = p[1] >= level, qin = q[1] >= level;
      if (pin) out.push(p);
      if (pin !== qin) {
        var t = (level - p[1]) / (q[1] - p[1]);
        out.push([p[0] + t * (q[0] - p[0]), level]);
      }
    }
    return out;
  }

  function tracePath(c, pts) {
    c.beginPath();
    pts.forEach(function (p, i) { if (i) c.lineTo(p[0], p[1]); else c.moveTo(p[0], p[1]); });
    c.closePath();
  }

  /**
   * Draw the bottle centred at (cx, cy) with its nose along angle `dir`, and a
   * level water surface holding fraction `water` of the body. Returns the
   * nozzle position (for the spray).
   */
  function drawBottle(c, cx, cy, dir, water, len, wid, C) {
    var ux = Math.cos(dir), uy = -Math.sin(dir), nx = -uy, ny = ux;
    function pt(a, b) { return [cx + a * ux + b * nx, cy + a * uy + b * ny]; }
    var back = -len / 2, front = back + 0.72 * len;
    var body = [pt(back, -wid / 2), pt(front, -wid / 2), pt(front, wid / 2), pt(back, wid / 2)];

    // Fins.
    c.fillStyle = C.highlight;
    [-1, 1].forEach(function (s) {
      tracePath(c, [pt(back + 0.02 * len, s * wid / 2), pt(back + 0.22 * len, s * wid / 2), pt(back - 0.06 * len, s * wid * 0.95)]);
      c.fill();
    });

    // Bottle body (clear plastic), then the water below a level surface.
    c.fillStyle = 'rgba(255,255,255,0.92)';
    tracePath(c, body); c.fill();
    if (water > 0.001) {
      var total = polyArea(body), ys = body.map(function (p) { return p[1]; });
      var lo = Math.min.apply(null, ys), hi = Math.max.apply(null, ys);
      for (var it = 0; it < 30; it++) {
        var mid = (lo + hi) / 2;
        if (polyArea(clipBelow(body, mid)) / total > water) lo = mid; else hi = mid;
      }
      c.fillStyle = 'rgba(0,160,209,0.75)';
      tracePath(c, clipBelow(body, (lo + hi) / 2)); c.fill();
    }
    c.strokeStyle = C.data; c.lineWidth = 1.6;
    tracePath(c, body); c.stroke();

    // Nose cone and nozzle.
    var tip = pt(back + len, 0), n1 = pt(front, -wid / 2), n2 = pt(front, wid / 2);
    var k1 = pt(front + 0.22 * len, -wid / 2), k2 = pt(front + 0.22 * len, wid / 2);
    c.fillStyle = '#f2f9fd';
    c.beginPath(); c.moveTo(n1[0], n1[1]);
    c.quadraticCurveTo(k1[0], k1[1], tip[0], tip[1]);
    c.quadraticCurveTo(k2[0], k2[1], n2[0], n2[1]);
    c.closePath(); c.fill(); c.stroke();
    c.fillStyle = C.data;
    tracePath(c, [pt(back, -wid * 0.18), pt(back - 0.05 * len, -wid * 0.18), pt(back - 0.05 * len, wid * 0.18), pt(back, wid * 0.18)]);
    c.fill();
    return pt(back - 0.05 * len, 0);
  }

  /* ------------------------------------------------------------------ */
  /* Demo                                                                */
  /* ------------------------------------------------------------------ */
  RD.register('rocket', function (root) {
    root.hidden = false;                                         // reveal before measuring canvases
    var ui = RD.ui, C = RD.colors;
    var cScene = ui.el(root, 'canvas-scene');
    var cMap = ui.el(root, 'canvas-map');
    var btnLaunch = ui.el(root, 'launch');
    var btnBO = ui.el(root, 'bo');
    var btnMode = ui.el(root, 'map-mode');
    var btnReset = ui.el(root, 'reset');
    var readout = ui.el(root, 'readout');

    var state = { fill: START.fill, angle: START.angle, mapMode: 'mean' };
    var launches = [];          // {fill, angle, distance, path, byBO, starter}
    var fit = null, map = null, suggestion = null, bestPossible = null;
    var anim = null;            // {path, idx, launch}
    var message = '';

    var fillS = ui.slider(root, 'fill', function (v) { state.fill = v / 100; suggestion = null; drawAll(); },
      function (v) { return Math.round(v) + '%'; });
    var angleS = ui.slider(root, 'angle', function (v) { state.angle = v; suggestion = null; drawAll(); },
      function (v) { return Math.round(v) + '°'; });

    function setInputs(fill, angle) {
      fillS.input.value = Math.round(fill * 100);
      angleS.input.value = Math.round(angle);
      fillS.refresh(); angleS.refresh();
    }

    var mapPlot = new RD.Plot(cMap, {
      xlim: [RG.fillMin * 100, RG.fillMax * 100], ylim: [RG.angleMin, RG.angleMax],
      xlabel: 'water in bottle (%)', ylabel: 'launch angle (°)', pad: { r: 54 }
    });

    /* ---------------- Data and surrogate ---------------- */
    function record(fill, angle, byBO, starter) {
      var sim = M.simulate(fill, angle, true);
      return { fill: fill, angle: angle, distance: sim.distance, path: sim.path, byBO: !!byBO, starter: !!starter };
    }

    function refit() {
      var U = launches.map(function (l) { return M.toUnit(l.fill, l.angle); });
      var y = launches.map(function (l) { return l.distance; });
      fit = fitSurrogate(U, y);
      map = predictMap(fit);
    }

    function bestLaunch() {
      var b = null;
      launches.forEach(function (l) { if (!b || l.distance > b.distance) b = l; });
      return b;
    }

    /** Best distance on a 40 x 40 grid of the simulator, computed once. */
    function getBestPossible() {
      if (bestPossible === null) {
        bestPossible = 0;
        for (var j = 0; j < 40; j++) {
          for (var i = 0; i < 40; i++) {
            var p = M.fromUnit([i / 39, j / 39]);
            bestPossible = Math.max(bestPossible, M.distance(p.fill, p.angle));
          }
        }
      }
      return bestPossible;
    }

    /* ---------------- Scene ---------------- */
    function drawScene() {
      var dpr = window.devicePixelRatio || 1, w = cScene.clientWidth, h = cScene.clientHeight;
      cScene.width = w * dpr; cScene.height = h * dpr;
      var c = cScene.getContext('2d');
      c.setTransform(dpr, 0, 0, dpr, 0, 0);

      var ground = h - 30, left = 44;
      var s = Math.min((w - left - 10) / FIELD_M, (ground - 20) / 26);   // pixels per metre
      function X(m) { return left + m * s; }
      function Y(m) { return ground - m * s; }

      var sky = c.createLinearGradient(0, 0, 0, ground);
      sky.addColorStop(0, '#e3f3fb'); sky.addColorStop(1, '#ffffff');
      c.fillStyle = sky; c.fillRect(0, 0, w, ground);
      c.fillStyle = '#e3ecd9'; c.fillRect(0, ground, w, h - ground);
      c.fillStyle = C.text; c.font = '11px system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'top';
      for (var m = 10; m <= FIELD_M; m += 10) {
        c.fillRect(X(m) - 0.5, ground, 1, 5);
        c.fillText(m + ' m', X(m), ground + 8);
      }

      // Earlier flights: faint; the best one in sea blue.
      var best = bestLaunch();
      launches.forEach(function (l) {
        if (anim && l === anim.launch) return;
        var isBest = l === best;
        c.strokeStyle = isBest ? C.accent : 'rgba(56,85,105,0.22)';
        c.lineWidth = isBest ? 2 : 1.2;
        c.beginPath();
        l.path.forEach(function (p, i) { if (i) c.lineTo(X(p.x), Y(p.y)); else c.moveTo(X(p.x), Y(p.y)); });
        c.stroke();
        c.fillStyle = isBest ? C.accent : 'rgba(56,85,105,0.45)';
        c.beginPath(); c.arc(X(l.distance), ground, 3.2, 0, 2 * Math.PI); c.fill();
      });

      // Launch rail.
      var th = state.angle * Math.PI / 180;
      c.strokeStyle = '#8a9aa5'; c.lineWidth = 3;
      c.beginPath(); c.moveTo(X(0), ground); c.lineTo(X(0) + 40 * Math.cos(th), ground - 40 * Math.sin(th)); c.stroke();

      // Rocket: on the rail, or in flight with its tail at the trajectory point.
      var len = 64, wid = 20, pos, dir, water, thrusting = false;
      if (anim) {
        var path = anim.path, k = Math.min(anim.idx, path.length - 1), p = path[k];
        var q = path[Math.min(k + 1, path.length - 1)], r = path[Math.max(k - 1, 0)];
        dir = k === 0 ? th : Math.atan2(q.y - r.y, q.x - r.x);
        c.strokeStyle = C.bright; c.lineWidth = 2.2;
        c.beginPath();
        for (var i = 0; i <= k; i++) { if (i) c.lineTo(X(path[i].x), Y(path[i].y)); else c.moveTo(X(path[i].x), Y(path[i].y)); }
        c.stroke();
        pos = [X(p.x) + 0.5 * len * Math.cos(dir), Y(p.y) - 0.5 * len * Math.sin(dir) - 4];
        pos[1] = Math.min(pos[1], ground - 0.5 * len * Math.abs(Math.sin(dir)) - wid / 2);
        water = p.water; thrusting = p.thrust;
      } else {
        pos = [X(0) + 0.5 * len * Math.cos(th), ground - 0.5 * len * Math.sin(th) - 4];
        dir = th; water = state.fill;
      }
      var nozzle = drawBottle(c, pos[0], pos[1], dir, water, len, wid, C);
      if (thrusting) {
        c.fillStyle = 'rgba(0,160,209,0.7)';
        for (var d = 0; d < 14; d++) {
          var spread = (Math.random() - 0.5) * 0.6, dist = 6 + Math.random() * 30;
          c.beginPath();
          c.arc(nozzle[0] - dist * Math.cos(dir + spread), nozzle[1] + dist * Math.sin(dir + spread), 1.5 + Math.random() * 1.5, 0, 2 * Math.PI);
          c.fill();
        }
      }

      // Most recent distance, large.
      var last = launches[launches.length - 1];
      if (!anim && last && !last.starter) {
        c.textAlign = 'left'; c.textBaseline = 'top';
        c.fillStyle = C.text; c.font = '12px system-ui, sans-serif';
        c.fillText(last.byBO ? 'Chosen by Bayesian optimization' : 'Your launch', 10, 8);
        c.fillStyle = C.data; c.font = '26px Georgia, serif';
        c.fillText(last.distance.toFixed(1) + ' m', 10, 24);
      }
    }

    /* ---------------- Surrogate map ---------------- */
    var off = document.createElement('canvas');
    function drawMap() {
      var sdMode = state.mapMode === 'sd';
      mapPlot.resize(); mapPlot.clear();
      var p = mapPlot.pad, x0 = p.l, y0 = p.t, pw = mapPlot.w - p.l - p.r, ph = mapPlot.h - p.t - p.b;
      var c = mapPlot.ctx;
      var scale = sdMode ? SCALE_SD : SCALE_MEAN;
      var vmax = sdMode ? Math.max(5, Math.ceil(fit.sd)) : D_MAX;
      var values = sdMode ? map.sd : map.mu;

      off.width = MAP_N; off.height = MAP_N;
      var octx = off.getContext('2d'), img = octx.createImageData(MAP_N, MAP_N);
      for (var j = 0; j < MAP_N; j++) {
        for (var i = 0; i < MAP_N; i++) {
          var rgb = lerpColor(scale, values[j * MAP_N + i] / vmax);
          var o = ((MAP_N - 1 - j) * MAP_N + i) * 4;               // flip so high angles are at the top
          img.data[o] = rgb[0]; img.data[o + 1] = rgb[1]; img.data[o + 2] = rgb[2]; img.data[o + 3] = 255;
        }
      }
      octx.putImageData(img, 0, 0);
      c.save(); c.imageSmoothingEnabled = true; c.drawImage(off, x0, y0, pw, ph); c.restore();
      mapPlot.axes({ xticks: 4, yticks: 7, xfmt: function (v) { return v.toFixed(0); } });

      // Colour bar with its label.
      var bx = mapPlot.w - p.r + 12, bw = 10;
      for (var k = 0; k < ph; k++) { c.fillStyle = css(lerpColor(scale, 1 - k / ph)); c.fillRect(bx, y0 + k, bw, 1.5); }
      c.strokeStyle = C.axis; c.strokeRect(bx, y0, bw, ph);
      c.fillStyle = C.text; c.font = '10px system-ui, sans-serif'; c.textAlign = 'left'; c.textBaseline = 'middle';
      c.fillText((sdMode ? '±' : '') + vmax + ' m', bx + bw + 3, y0 + 4);
      c.fillText('0 m', bx + bw + 3, y0 + ph - 4);
      c.save(); c.translate(bx + bw + 30, y0 + ph / 2); c.rotate(Math.PI / 2); c.textAlign = 'center';
      c.fillText(sdMode ? 'uncertainty' : 'predicted distance', 0, 0);
      c.restore();

      // Launches (starters hollow, newest in rust), best ringed, current setting, BO pick.
      var best = bestLaunch();
      launches.forEach(function (l, i) {
        var px = mapPlot.px(l.fill * 100), py = mapPlot.py(l.angle);
        c.beginPath(); c.arc(px, py, 4.2, 0, 2 * Math.PI);
        c.fillStyle = l.starter ? '#ffffff' : (i === launches.length - 1 ? C.highlight : C.data);
        c.fill(); c.strokeStyle = C.data; c.lineWidth = 1.3; c.stroke();
        if (l === best) { c.beginPath(); c.arc(px, py, 8.5, 0, 2 * Math.PI); c.lineWidth = 1.6; c.stroke(); }
      });
      var cx = mapPlot.px(state.fill * 100), cy = mapPlot.py(state.angle);
      c.strokeStyle = C.data; c.lineWidth = 1; c.setLineDash([3, 3]);
      c.beginPath(); c.moveTo(cx - 11, cy); c.lineTo(cx + 11, cy); c.moveTo(cx, cy - 11); c.lineTo(cx, cy + 11); c.stroke();
      c.setLineDash([]);
      if (suggestion) {
        var sx = mapPlot.px(suggestion.fill * 100), sy = mapPlot.py(suggestion.angle);
        c.strokeStyle = '#ffffff'; c.lineWidth = 6;
        c.beginPath(); c.moveTo(sx - 7, sy - 7); c.lineTo(sx + 7, sy + 7); c.moveTo(sx + 7, sy - 7); c.lineTo(sx - 7, sy + 7); c.stroke();
        c.strokeStyle = C.highlight; c.lineWidth = 3; c.stroke();
      }
    }

    /* ---------------- Text below the figure ---------------- */
    function drawReadout() {
      var b = bestLaunch(), n = launches.filter(function (l) { return !l.starter; }).length;
      var txt = message ? message + ' ' : '';
      txt += 'Best so far: ' + b.distance.toFixed(1) + ' m (' + Math.round(b.fill * 100) + '% water, ' +
        Math.round(b.angle) + '°)';
      txt += n ? ', after ' + n + ' launch' + (n === 1 ? '' : 'es') + ' beyond the three starters.' : '.';
      if (bestPossible !== null && b.distance >= bestPossible - 1) txt += ' That is within a meter of the longest possible flight.';
      readout.textContent = txt;
    }

    function drawAll() { drawScene(); drawMap(); drawReadout(); }

    /* ---------------- Launching ---------------- */
    function setBusy(on) {
      [btnLaunch, btnBO, btnReset, fillS.input, angleS.input].forEach(function (el) { el.disabled = on; });
    }

    function launch(byBO, why) {
      if (anim) return;
      var rec = record(state.fill, state.angle, byBO, false);
      anim = { path: rec.path, idx: 0, launch: rec };
      setBusy(true);
      var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      (function frame() {
        anim.idx += reduce ? anim.path.length : SAMPLES_PER_FRAME;
        if (anim.idx >= anim.path.length) {
          anim = null;
          launches.push(rec);
          message = (why || 'Your launch') + ' went ' + rec.distance.toFixed(1) + ' m.';
          suggestion = null;
          refit();
          setBusy(false);
          drawAll();
          return;
        }
        drawScene();
        window.requestAnimationFrame(frame);
      })();
    }

    btnLaunch.addEventListener('click', function () { launch(false); });

    btnBO.addEventListener('click', function () {
      if (anim) return;
      var k = RD.argmax(map.ei), u = map.pts[k], target = M.fromUnit(u);
      var b = bestLaunch();
      // Explain the choice: exploitation if the predicted mean already beats the
      // best launch, otherwise exploration of an uncertain region.
      var reason = map.mu[k] > b.distance
        ? 'the map predicts it will beat the best launch so far'
        : 'the map is still uncertain there (±' + (2 * map.sd[k]).toFixed(0) + ' m), so it might beat the best launch';
      var why = 'Bayesian optimization chose ' + Math.round(target.fill * 100) + '% water at ' +
        Math.round(target.angle) + '° because ' + reason + '. It';
      setInputs(target.fill, target.angle);
      suggestion = target;                                       // set after refresh(), which clears it
      drawMap();
      setTimeout(function () { launch(true, why); }, 500);
    });

    btnMode.addEventListener('click', function () {
      state.mapMode = state.mapMode === 'mean' ? 'sd' : 'mean';
      btnMode.textContent = state.mapMode === 'mean' ? 'Show uncertainty' : 'Show predicted distance';
      btnMode.setAttribute('aria-pressed', String(state.mapMode === 'sd'));
      drawMap();
    });

    function reset() {
      launches = STARTERS.map(function (s) { return record(s[0], s[1], false, true); });
      message = 'Three starter launches are shown. Can you beat them?';
      suggestion = null;
      refit();
      setInputs(START.fill, START.angle);
    }
    btnReset.addEventListener('click', reset);

    cMap.addEventListener('click', function (ev) {
      if (anim) return;
      var r = cMap.getBoundingClientRect(), d = mapPlot.toData(ev.clientX - r.left, ev.clientY - r.top);
      if (d.x < RG.fillMin * 100 || d.x > RG.fillMax * 100 || d.y < RG.angleMin || d.y > RG.angleMax) return;
      setInputs(d.x / 100, d.y);
    });

    reset();
    ui.onResize(root, drawAll);
    setTimeout(getBestPossible, 1500);                          // ~0.3 s of simulation, off the first paint
  });
})(window.ResearchDemos);
