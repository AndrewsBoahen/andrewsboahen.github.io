/**
 * rocket-model.js — Simulator of a pressurised water-bottle rocket, used by the
 * surrogate-modelling / Bayesian-optimisation demonstration (rocket-demo.js).
 *
 * Inputs (the two quantities a visitor changes):
 *   fill   fraction of the bottle filled with water, in [FILL_MIN, FILL_MAX]
 *   angle  launch angle above the horizontal, degrees, in [ANGLE_MIN, ANGLE_MAX]
 * Output:
 *   horizontal distance travelled before landing, metres.
 *
 * Physics (standard textbook water-rocket model):
 *   Thrust phase. The air expands adiabatically, P = P0 (V_air,0 / V_air)^gamma.
 *   Water leaves the nozzle at u = sqrt(2 (P - P_atm) / rho_w) (Bernoulli), giving
 *   thrust F = rho_w A_n u^2 and mass loss rho_w A_n u. Thrust acts along the
 *   direction of motion; on the launch rail the direction is fixed at the
 *   launch angle.
 *   Coast phase. Gravity plus quadratic air drag, F_d = 0.5 rho_air C_d A v^2.
 * The residual air pulse after the water runs out is neglected.
 *
 * The trade-off: too little water gives little reaction mass (short thrust);
 * too much leaves little compressed air to expel it (pressure collapses).
 *
 * Exposes window.ResearchDemos.rocket. No DOM access; safe to load in Node.
 */
(function (RD) {
  'use strict';

  var P = {
    volume: 2.0e-3,        // bottle volume, m^3 (2-litre bottle)
    p0Gauge: 4.0e5,        // initial gauge pressure, Pa (about 4 bar / 58 psi)
    pAtm: 1.013e5,         // atmospheric pressure, Pa
    gamma: 1.4,            // ratio of specific heats for air
    rhoW: 1000,            // water density, kg/m^3
    rhoAir: 1.2,           // air density, kg/m^3
    nozzleD: 0.022,        // nozzle diameter, m
    bodyD: 0.10,           // bottle diameter, m
    cd: 0.5,               // drag coefficient
    dryMass: 0.15,         // empty rocket mass (bottle, fins, nose), kg
    railLength: 0.6,       // launch-rail length, m
    g: 9.81
  };

  var RANGE = { fillMin: 0.10, fillMax: 0.90, angleMin: 10, angleMax: 80 };

  /**
   * Simulate one launch. If `record` is true, the trajectory is returned as an
   * array of {t, x, y, thrust, water} samples for animation: every 4 ms while
   * thrusting and every 20 ms after; `water` is the remaining fill fraction.
   */
  function simulate(fill, angleDeg, record) {
    var An = Math.PI * P.nozzleD * P.nozzleD / 4;
    var Ab = Math.PI * P.bodyD * P.bodyD / 4;
    var kDrag = 0.5 * P.rhoAir * P.cd * Ab;
    var p0 = P.p0Gauge + P.pAtm;
    var vAir0 = (1 - fill) * P.volume;
    var vAir = vAir0;
    var mWater = fill * P.volume * P.rhoW;

    var th = angleDeg * Math.PI / 180;
    var x = 0, y = 0, vx = 0, vy = 0, t = 0, s = 0;   // s: distance along rail
    var mWater0 = mWater;
    var path = record ? [{ t: 0, x: 0, y: 0, thrust: true, water: fill }] : null;
    var nextRec = 0.004, maxY = 0;

    while (t < 60) {
      var thrusting = mWater > 0;
      var dt = thrusting ? 2e-4 : 5e-3;
      var m = P.dryMass + Math.max(mWater, 0);
      var v = Math.hypot(vx, vy);
      var onRail = s < P.railLength;

      // Direction of thrust and drag: fixed on the rail, along velocity after.
      var dx = onRail || v < 1e-6 ? Math.cos(th) : vx / v;
      var dy = onRail || v < 1e-6 ? Math.sin(th) : vy / v;

      var F = 0;
      if (thrusting) {
        var pAbs = p0 * Math.pow(vAir0 / vAir, P.gamma);
        var dp = pAbs - P.pAtm;
        if (dp > 0) {
          var u = Math.sqrt(2 * dp / P.rhoW);
          F = P.rhoW * An * u * u;
          var dmdt = P.rhoW * An * u;
          mWater -= dmdt * dt;
          vAir += dmdt / P.rhoW * dt;
        } else {
          mWater = 0;                       // pressure exhausted; leftover water stays aboard (ignored)
        }
      }

      var ax = (F * dx - kDrag * v * vx) / m;
      var ay = (F * dy - kDrag * v * vy) / m - P.g;
      if (onRail) {                          // constrained to the rail: only the along-rail component acts
        var aRail = ax * Math.cos(th) + ay * Math.sin(th);
        aRail = Math.max(aRail, 0);
        ax = aRail * Math.cos(th); ay = aRail * Math.sin(th);
      }

      vx += ax * dt; vy += ay * dt;
      var xNew = x + vx * dt, yNew = y + vy * dt;
      if (onRail) s += Math.hypot(xNew - x, yNew - y);
      t += dt;

      if (yNew < 0 && t > 0.05) {            // landed: interpolate the ground crossing
        var frac = y / (y - yNew);
        x = x + frac * (xNew - x); y = 0;
        if (record) path.push({ t: t, x: x, y: 0, thrust: false, water: 0 });
        break;
      }
      x = xNew; y = Math.max(yNew, 0);
      maxY = Math.max(maxY, y);
      if (record && t >= nextRec) {
        // Sample densely during the brief thrust phase (4 ms) and every 20 ms after.
        path.push({ t: t, x: x, y: y, thrust: mWater > 0, water: fill * Math.max(mWater, 0) / (mWater0 || 1) });
        nextRec += mWater > 0 ? 0.004 : 0.02;
      }
    }
    return { distance: x, height: maxY, flightTime: t, path: path };
  }

  /** Distance only (the "expensive simulator" seen by the optimiser). */
  function distance(fill, angleDeg) { return simulate(fill, angleDeg, false).distance; }

  /** Map between physical inputs and the unit square used by the GP. */
  function toUnit(fill, angle) {
    return [(fill - RANGE.fillMin) / (RANGE.fillMax - RANGE.fillMin),
      (angle - RANGE.angleMin) / (RANGE.angleMax - RANGE.angleMin)];
  }
  function fromUnit(u) {
    return {
      fill: RANGE.fillMin + u[0] * (RANGE.fillMax - RANGE.fillMin),
      angle: RANGE.angleMin + u[1] * (RANGE.angleMax - RANGE.angleMin)
    };
  }

  RD.rocket = {
    PARAMS: P, RANGE: RANGE,
    simulate: simulate, distance: distance,
    toUnit: toUnit, fromUnit: fromUnit
  };
})(window.ResearchDemos);
