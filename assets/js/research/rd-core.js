/**
 * rd-core.js — Shared numerical and plotting utilities for the interactive
 * demonstrations on the Research page.
 *
 * Exposes a single global namespace, `window.ResearchDemos` (alias `RD`), with:
 *   RD.kernels      Covariance functions (squared exponential, Matérn 3/2, 5/2)
 *   RD.linalg       Cholesky factorisation and triangular solves
 *   RD.gp           Exact Gaussian-process posterior, sampling, log-marginal likelihood
 *                   (scalar inputs, or vector inputs with per-dimension lengthscales)
 *   RD.stats        Standard-normal pdf/cdf and a seedable random-number generator
 *   RD.Plot         Lightweight, DPI-aware canvas plotting helper
 *   RD.ui           Small helpers for wiring sliders and readouts
 *   RD.register     Registry that initialises every demo found on the page
 *
 * No external dependencies. All demos are one-dimensional and small (n < 200),
 * so dense O(n^3) linear algebra in plain JavaScript is entirely adequate.
 */
(function (global) {
  'use strict';

  var RD = (global.ResearchDemos = global.ResearchDemos || {});

  /* ------------------------------------------------------------------ */
  /* Colour palette: matches the site (sea, bright blue, ink, rust)      */
  /* ------------------------------------------------------------------ */
  RD.colors = {
    accent: '#006d99',      // site "sea" blue: posterior mean / primary series
    bright: '#00a0d1',      // site bright blue
    band: 'rgba(0,160,209,0.20)',
    data: '#16354a',        // site ink: observations, outlines
    truth: '#8a9aa5',       // reference curves (dashed)
    highlight: '#a54a19',   // site rust accent: newest point / selection
    secondary: '#a54a19',
    sample: 'rgba(0,109,153,0.55)',
    grid: '#cbdfea',
    axis: '#9fb6c4',
    text: '#385569'
  };

  /* ------------------------------------------------------------------ */
  /* Utilities                                                           */
  /* ------------------------------------------------------------------ */

  /** Evenly spaced grid of n points on [a, b]. */
  RD.linspace = function (a, b, n) {
    var out = new Array(n);
    for (var i = 0; i < n; i++) out[i] = a + (b - a) * i / (n - 1);
    return out;
  };

  RD.argmax = function (arr) {
    var k = 0;
    for (var i = 1; i < arr.length; i++) if (arr[i] > arr[k]) k = i;
    return k;
  };

  RD.argmin = function (arr) {
    var k = 0;
    for (var i = 1; i < arr.length; i++) if (arr[i] < arr[k]) k = i;
    return k;
  };

  /* ------------------------------------------------------------------ */
  /* Kernels: each has signature k(r, ell, sf2) with r = |x - x'|        */
  /* ------------------------------------------------------------------ */
  RD.kernels = {
    se: function (r, ell, sf2) {
      return sf2 * Math.exp(-0.5 * (r * r) / (ell * ell));
    },
    matern32: function (r, ell, sf2) {
      var a = Math.sqrt(3) * r / ell;
      return sf2 * (1 + a) * Math.exp(-a);
    },
    matern52: function (r, ell, sf2) {
      var a = Math.sqrt(5) * r / ell;
      return sf2 * (1 + a + a * a / 3) * Math.exp(-a);
    }
  };

  /* ------------------------------------------------------------------ */
  /* Dense linear algebra (row-major arrays of arrays)                   */
  /* ------------------------------------------------------------------ */
  RD.linalg = {
    /**
     * Lower-triangular Cholesky factor L with A = L L^T.
     * Adds increasing jitter to the diagonal if A is numerically indefinite.
     */
    cholesky: function (A) {
      var n = A.length;
      var jitter = 0;
      for (var attempt = 0; attempt < 6; attempt++) {
        var L = [], ok = true;
        for (var i = 0; i < n; i++) L.push(new Float64Array(n));
        for (var j = 0; j < n && ok; j++) {
          var s = A[j][j] + jitter;
          for (var k = 0; k < j; k++) s -= L[j][k] * L[j][k];
          if (!(s > 0)) { ok = false; break; }
          var d = Math.sqrt(s);
          L[j][j] = d;
          for (var i2 = j + 1; i2 < n; i2++) {
            var t = A[i2][j];
            for (var k2 = 0; k2 < j; k2++) t -= L[i2][k2] * L[j][k2];
            L[i2][j] = t / d;
          }
        }
        if (ok) return L;
        jitter = jitter === 0 ? 1e-10 : jitter * 100;
      }
      throw new Error('Cholesky factorisation failed');
    },

    /** Solve L x = b for lower-triangular L. */
    solveLower: function (L, b) {
      var n = b.length, x = new Float64Array(n);
      for (var i = 0; i < n; i++) {
        var s = b[i];
        for (var k = 0; k < i; k++) s -= L[i][k] * x[k];
        x[i] = s / L[i][i];
      }
      return x;
    },

    /** Solve L^T x = b for lower-triangular L. */
    solveUpperT: function (L, b) {
      var n = b.length, x = new Float64Array(n);
      for (var i = n - 1; i >= 0; i--) {
        var s = b[i];
        for (var k = i + 1; k < n; k++) s -= L[k][i] * x[k];
        x[i] = s / L[i][i];
      }
      return x;
    }
  };

  /* ------------------------------------------------------------------ */
  /* Random numbers                                                      */
  /* ------------------------------------------------------------------ */
  RD.stats = {
    /** Mulberry32: small, fast, seedable uniform generator on [0, 1). */
    rng: function (seed) {
      var a = (seed >>> 0) || 1;
      return function () {
        a = (a + 0x6D2B79F5) | 0;
        var t = Math.imul(a ^ (a >>> 15), 1 | a);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      };
    },

    /** Standard-normal draw via Box–Muller using the supplied uniform generator. */
    randn: function (unif) {
      var u = 0, v = 0;
      while (u === 0) u = unif();
      while (v === 0) v = unif();
      return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
    },

    pdf: function (z) { return Math.exp(-0.5 * z * z) / Math.sqrt(2 * Math.PI); },

    /** Standard-normal CDF (Abramowitz–Stegun 7.1.26; |error| < 1.5e-7). */
    cdf: function (z) {
      var x = Math.abs(z) / Math.SQRT2;
      var t = 1 / (1 + 0.3275911 * x);
      var y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t
        - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x);
      return z >= 0 ? 0.5 * (1 + y) : 0.5 * (1 - y);
    }
  };

  /* ------------------------------------------------------------------ */
  /* Gaussian-process regression                                         */
  /* ------------------------------------------------------------------ */

  /**
   * Kernel value between two inputs. Inputs are either numbers (1-D) or
   * arrays (d-D). For arrays, distances are scaled by h.ells (one lengthscale
   * per dimension) if given, otherwise by the common lengthscale h.ell.
   */
  function kernelValue(a, b, h) {
    var k = RD.kernels[h.kernel || 'se'];
    if (typeof a === 'number') return k(Math.abs(a - b), h.ell, h.sf2);
    var s = 0;
    for (var i = 0; i < a.length; i++) {
      var d = (a[i] - b[i]) / (h.ells ? h.ells[i] : h.ell);
      s += d * d;
    }
    return k(Math.sqrt(s), 1, h.sf2);
  }

  /** Covariance matrix K(X1, X2) for hyperparameters h = {kernel, ell | ells, sf2}. */
  function covMatrix(X1, X2, h) {
    var K = [];
    for (var i = 0; i < X1.length; i++) {
      var row = new Float64Array(X2.length);
      for (var j = 0; j < X2.length; j++) row[j] = kernelValue(X1[i], X2[j], h);
      K.push(row);
    }
    return K;
  }

  RD.gp = {
    covMatrix: covMatrix,

    /**
     * Fit an exact zero-mean GP (after subtracting a constant mean) to (X, y).
     * h = {kernel, ell, sf2, sn2, mean}. Returns a model object used by predict().
     */
    fit: function (X, y, h) {
      var n = X.length;
      var m0 = h.mean || 0;
      var K = covMatrix(X, X, h);
      for (var i = 0; i < n; i++) K[i][i] += h.sn2;
      var L = RD.linalg.cholesky(K);
      var r = new Float64Array(n);
      for (var j = 0; j < n; j++) r[j] = y[j] - m0;
      var alpha = RD.linalg.solveUpperT(L, RD.linalg.solveLower(L, r));
      return { X: X, y: y, h: h, L: L, alpha: alpha, resid: r };
    },

    /**
     * Posterior mean and latent standard deviation at test inputs Xs.
     * If opts.fullCov is true the full posterior covariance is also returned.
     */
    predict: function (model, Xs, opts) {
      opts = opts || {};
      var h = model.h, m0 = h.mean || 0;
      var Ks = covMatrix(model.X, Xs, h);          // n x m
      var n = model.X.length, m = Xs.length;
      var mu = new Float64Array(m), sd = new Float64Array(m);
      var V = [];                                  // V = L^{-1} Ks, n x m (stored column-wise)
      for (var j = 0; j < m; j++) {
        var col = new Float64Array(n);
        var s = m0;
        for (var i = 0; i < n; i++) { col[i] = Ks[i][j]; s += Ks[i][j] * model.alpha[i]; }
        mu[j] = s;
        var v = n ? RD.linalg.solveLower(model.L, col) : col;
        V.push(v);
        var q = 0;
        for (var i2 = 0; i2 < n; i2++) q += v[i2] * v[i2];
        sd[j] = Math.sqrt(Math.max(h.sf2 - q, 1e-12));
      }
      var out = { mu: mu, sd: sd };
      if (opts.fullCov) {
        var C = covMatrix(Xs, Xs, h);
        for (var a = 0; a < m; a++) {
          for (var b = 0; b <= a; b++) {
            var dot = 0;
            for (var k = 0; k < n; k++) dot += V[a][k] * V[b][k];
            C[a][b] -= dot; C[b][a] = C[a][b];
          }
        }
        out.cov = C;
      }
      return out;
    },

    /** Log marginal likelihood log p(y | X, h) of a fitted model. */
    logMarginal: function (model) {
      var n = model.X.length, lml = 0;
      for (var i = 0; i < n; i++) {
        lml -= 0.5 * model.resid[i] * model.alpha[i];
        lml -= Math.log(model.L[i][i]);
      }
      return lml - 0.5 * n * Math.log(2 * Math.PI);
    },

    /** Draw `count` joint samples from N(mu, C). Returns an array of Float64Arrays. */
    sampleMVN: function (mu, C, count, unif) {
      var m = mu.length;
      var Cj = C.map(function (row, i) {
        var r = Float64Array.from(row); r[i] += 1e-8; return r;
      });
      var L = RD.linalg.cholesky(Cj);
      var draws = [];
      for (var s = 0; s < count; s++) {
        var z = new Float64Array(m);
        for (var i = 0; i < m; i++) z[i] = RD.stats.randn(unif);
        var f = new Float64Array(m);
        for (var i2 = 0; i2 < m; i2++) {
          var acc = mu[i2];
          for (var k = 0; k <= i2; k++) acc += L[i2][k] * z[k];
          f[i2] = acc;
        }
        draws.push(f);
      }
      return draws;
    }
  };

  /* ------------------------------------------------------------------ */
  /* Canvas plotting                                                     */
  /* ------------------------------------------------------------------ */

  /**
   * Minimal plot object bound to a <canvas>. Handles device-pixel ratio,
   * data-to-pixel transforms, and a handful of primitives.
   *   new RD.Plot(canvas, {xlim: [0,1], ylim: [-2,2], xlabel, ylabel})
   */
  function Plot(canvas, opts) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.xlim = opts.xlim;
    this.ylim = opts.ylim;
    this.xlabel = opts.xlabel || '';
    this.ylabel = opts.ylabel || '';
    this.pad = Object.assign({ l: 44, r: 12, t: 12, b: 34 }, opts.pad || {});
    this.resize();
  }

  Plot.prototype.resize = function () {
    var dpr = global.devicePixelRatio || 1;
    var w = this.canvas.clientWidth || 600;
    var h = this.canvas.clientHeight || 260;
    this.canvas.width = Math.round(w * dpr);
    this.canvas.height = Math.round(h * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.w = w; this.h = h;
  };

  Plot.prototype.px = function (x) {
    var p = this.pad;
    return p.l + (x - this.xlim[0]) / (this.xlim[1] - this.xlim[0]) * (this.w - p.l - p.r);
  };
  Plot.prototype.py = function (y) {
    var p = this.pad;
    return this.h - p.b - (y - this.ylim[0]) / (this.ylim[1] - this.ylim[0]) * (this.h - p.t - p.b);
  };
  /** Inverse transform: pixel coordinates (relative to canvas) -> data coordinates. */
  Plot.prototype.toData = function (px, py) {
    var p = this.pad;
    return {
      x: this.xlim[0] + (px - p.l) / (this.w - p.l - p.r) * (this.xlim[1] - this.xlim[0]),
      y: this.ylim[0] + (this.h - p.b - py) / (this.h - p.t - p.b) * (this.ylim[1] - this.ylim[0])
    };
  };

  Plot.prototype.clear = function () {
    this.ctx.clearRect(0, 0, this.w, this.h);
  };

  /** Draw light grid, axes, tick labels and axis titles. opts: xticks, yticks, xfmt, yfmt, hideXTicks, hideYTicks. */
  Plot.prototype.axes = function (opts) {
    opts = opts || {};
    var c = this.ctx, C = RD.colors, self = this;
    var nx = opts.xticks || 5, ny = opts.yticks || 4;
    c.save();
    c.font = '11px system-ui, -apple-system, Segoe UI, sans-serif';
    c.fillStyle = C.text;
    c.strokeStyle = C.grid;
    c.lineWidth = 1;
    var fmt = function (v) {
      var a = Math.abs(v);
      return a >= 10 ? v.toFixed(0) : v.toFixed(1);
    };
    var xfmt = opts.xfmt || fmt, yfmt = opts.yfmt || fmt;
    for (var i = 0; i <= nx; i++) {
      var xv = this.xlim[0] + (this.xlim[1] - this.xlim[0]) * i / nx, X = this.px(xv);
      c.beginPath(); c.moveTo(X, this.pad.t); c.lineTo(X, this.h - this.pad.b); c.stroke();
      c.textAlign = 'center'; c.textBaseline = 'top';
      if (!opts.hideXTicks) c.fillText(xfmt(xv), X, this.h - this.pad.b + 4);
    }
    for (var j = 0; j <= ny; j++) {
      var yv = this.ylim[0] + (this.ylim[1] - this.ylim[0]) * j / ny, Y = this.py(yv);
      c.beginPath(); c.moveTo(this.pad.l, Y); c.lineTo(this.w - this.pad.r, Y); c.stroke();
      c.textAlign = 'right'; c.textBaseline = 'middle';
      if (!opts.hideYTicks) c.fillText(yfmt(yv), this.pad.l - 6, Y);
    }
    c.strokeStyle = C.axis;
    c.strokeRect(this.pad.l, this.pad.t, this.w - this.pad.l - this.pad.r, this.h - this.pad.t - this.pad.b);
    if (self.xlabel) {
      c.textAlign = 'center'; c.textBaseline = 'bottom';
      c.fillText(self.xlabel, (this.pad.l + this.w - this.pad.r) / 2, this.h - 2);
    }
    if (self.ylabel) {
      c.translate(11, (this.pad.t + this.h - this.pad.b) / 2);
      c.rotate(-Math.PI / 2);
      c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText(self.ylabel, 0, 0);
    }
    c.restore();
  };

  /** Clip subsequent drawing to the plotting region. Pair with ctx.restore(). */
  Plot.prototype.clip = function () {
    var c = this.ctx;
    c.save();
    c.beginPath();
    c.rect(this.pad.l, this.pad.t, this.w - this.pad.l - this.pad.r, this.h - this.pad.t - this.pad.b);
    c.clip();
  };

  Plot.prototype.line = function (xs, ys, color, width, dash) {
    var c = this.ctx;
    c.save();
    c.strokeStyle = color; c.lineWidth = width || 2;
    c.setLineDash(dash || []);
    c.lineJoin = 'round';
    c.beginPath();
    for (var i = 0; i < xs.length; i++) {
      var X = this.px(xs[i]), Y = this.py(ys[i]);
      if (i === 0) c.moveTo(X, Y); else c.lineTo(X, Y);
    }
    c.stroke();
    c.restore();
  };

  Plot.prototype.band = function (xs, lo, hi, color) {
    var c = this.ctx;
    c.save();
    c.fillStyle = color;
    c.beginPath();
    for (var i = 0; i < xs.length; i++) c.lineTo(this.px(xs[i]), this.py(hi[i]));
    for (var j = xs.length - 1; j >= 0; j--) c.lineTo(this.px(xs[j]), this.py(lo[j]));
    c.closePath(); c.fill();
    c.restore();
  };

  Plot.prototype.points = function (xs, ys, color, r, ring) {
    var c = this.ctx;
    c.save();
    for (var i = 0; i < xs.length; i++) {
      c.beginPath();
      c.arc(this.px(xs[i]), this.py(ys[i]), r || 4, 0, 2 * Math.PI);
      if (ring) { c.strokeStyle = color; c.lineWidth = 2; c.stroke(); }
      else { c.fillStyle = color; c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 1; c.stroke(); }
    }
    c.restore();
  };

  Plot.prototype.vline = function (x, color, dash) {
    var c = this.ctx;
    c.save();
    c.strokeStyle = color; c.lineWidth = 1.5; c.setLineDash(dash || [4, 4]);
    c.beginPath(); c.moveTo(this.px(x), this.pad.t); c.lineTo(this.px(x), this.h - this.pad.b); c.stroke();
    c.restore();
  };

  /**
   * Small legend: items = [{label, color, dash, kind}].
   * position: 'left' (default, top-left), 'right' (top-right) or 'bottom-right'.
   */
  Plot.prototype.legend = function (items, position) {
    var c = this.ctx, x = this.pad.l + 8, y = this.pad.t + 10;
    c.save();
    c.font = '11px system-ui, -apple-system, Segoe UI, sans-serif';
    c.textBaseline = 'middle';
    // Translucent backing box so the legend stays legible over data.
    var wMax = 0;
    items.forEach(function (it) { wMax = Math.max(wMax, c.measureText(it.label).width); });
    if (position === 'right' || position === 'bottom-right') x = this.w - this.pad.r - wMax - 34;
    if (position === 'bottom-right') y = this.h - this.pad.b - items.length * 16 + 2;
    c.fillStyle = 'rgba(255,255,255,0.85)';
    c.fillRect(x - 5, y - 9, wMax + 34, items.length * 16 + 2);
    items.forEach(function (it) {
      c.strokeStyle = it.color; c.fillStyle = it.color; c.lineWidth = 2;
      c.setLineDash(it.dash || []);
      if (it.kind === 'point') { c.beginPath(); c.arc(x + 9, y, 3.5, 0, 2 * Math.PI); c.fill(); }
      else if (it.kind === 'band') { c.fillRect(x, y - 5, 18, 10); }
      else { c.beginPath(); c.moveTo(x, y); c.lineTo(x + 18, y); c.stroke(); }
      c.setLineDash([]);
      c.fillStyle = RD.colors.text;
      c.fillText(it.label, x + 24, y);
      y += 16;
    });
    c.restore();
  };

  RD.Plot = Plot;

  /* ------------------------------------------------------------------ */
  /* UI helpers                                                          */
  /* ------------------------------------------------------------------ */
  RD.ui = {
    /** Query a single element inside a demo root by its data-rd attribute. */
    el: function (root, name) { return root.querySelector('[data-rd="' + name + '"]'); },

    /** Bind a range input to a callback; optionally mirror its formatted value. */
    slider: function (root, name, onChange, format) {
      var input = RD.ui.el(root, name);
      var out = root.querySelector('[data-rd-out="' + name + '"]');
      var update = function () {
        var v = parseFloat(input.value);
        if (out) out.textContent = format ? format(v) : v;
        onChange(v);
      };
      input.addEventListener('input', update);
      return { input: input, value: function () { return parseFloat(input.value); }, refresh: update };
    },

    /** Redraw on container resize (throttled to animation frames). */
    onResize: function (el, fn) {
      var pending = false;
      var run = function () {
        if (pending) return;
        pending = true;
        global.requestAnimationFrame(function () { pending = false; fn(); });
      };
      if (global.ResizeObserver) new global.ResizeObserver(run).observe(el);
      else global.addEventListener('resize', run);
    }
  };

  /* ------------------------------------------------------------------ */
  /* Demo registry: each demo calls RD.register(name, initFn).           */
  /* On DOMContentLoaded, every element with data-rd-demo="name" is      */
  /* passed to the matching init function.                               */
  /* ------------------------------------------------------------------ */
  var registry = {};
  RD.register = function (name, init) { registry[name] = init; };

  function boot() {
    var nodes = document.querySelectorAll('[data-rd-demo]');
    Array.prototype.forEach.call(nodes, function (node) {
      var init = registry[node.getAttribute('data-rd-demo')];
      if (init && !node.__rdInit) {
        node.__rdInit = true;
        try { init(node); } catch (e) { console.error('[ResearchDemos]', e); }
      }
    });
  }
  RD.boot = boot;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else global.setTimeout(boot, 0);
})(window);
