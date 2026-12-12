/*
 * Laser physics: the photon, population inversion, coherence and the beam.
 * Every number on the page comes from this file, and the tests run this file.
 * Amer Karim - MIT
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.Laser = factory();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  var H = 6.62607015e-34;      // Planck, J s
  var C = 2.99792458e8;        // speed of light, m/s
  var EV = 1.602176634e-19;    // joule per electronvolt
  var K = 1.380649e-23;        // Boltzmann, J/K

  function fail(message) {
    throw new Error(message);
  }

  function positive(value, message) {
    var v = Number(value);
    if (!isFinite(v) || v <= 0) fail(message);
    return v;
  }

  function nonNegative(value, message) {
    var v = Number(value);
    if (!isFinite(v) || v < 0) fail(message);
    return v;
  }

  /* One photon: E = hc / lambda, and the frequency that goes with it. */
  function photon(wavelengthNm) {
    var nm = positive(wavelengthNm, 'الطول الموجي لازم يكون أكبر من صفر');
    var m = nm * 1e-9;
    var e = H * C / m;
    return {
      wavelengthM: m,
      frequencyHz: C / m,
      energyJ: e,
      energyEv: e / EV
    };
  }

  /* The wavelength of a photon carrying this energy, in electronvolts. */
  function wavelengthForEnergy(energyEv) {
    var e = positive(energyEv, 'الطاقة لازم تكون أكبر من صفر');
    var joule = e * EV;
    return { wavelengthNm: H * C / joule * 1e9, frequencyHz: joule / H };
  }

  /* N2 / N1 in thermal equilibrium at temperature T, from Boltzmann. */
  function thermalRatio(upperEv, lowerEv, tempK) {
    var up = positive(upperEv, 'طاقة المستوى الأعلى لازم تكون أكبر من صفر');
    var low = nonNegative(lowerEv, 'طاقة المستوى الأسفل مش ممكن تكون سالبة');
    var t = positive(tempK, 'درجة الحرارة لازم تكون أكبر من صفر');
    if (up <= low) fail('المستوى الأعلى لازم يكون أعلى من المستوى الأسفل');
    var delta = (up - low) * EV;
    return { gapJ: delta, gapEv: up - low, ratio: Math.exp(-delta / (K * t)) };
  }

  /* The temperature that would give a wanted ratio. Above one there is none:
     thermal equilibrium always leaves the upper level emptier, which is why a
     laser needs pumping rather than heating. */
  function inversionTemperature(upperEv, lowerEv, targetRatio) {
    var up = positive(upperEv, 'طاقة المستوى الأعلى لازم تكون أكبر من صفر');
    var low = nonNegative(lowerEv, 'طاقة المستوى الأسفل مش ممكن تكون سالبة');
    if (up <= low) fail('المستوى الأعلى لازم يكون أعلى من المستوى الأسفل');
    var target = positive(targetRatio, 'النسبة المطلوبة لازم تكون أكبر من صفر');
    if (target >= 1) fail('النسبة لازم تكون أقل من 1، لأن الاتزان الحراري مستحيل يخلي المستوى الأعلى أكتظ');
    var delta = (up - low) * EV;
    return { tempK: -delta / (K * Math.log(target)), gapJ: delta };
  }

  /* How much of a pump photon survives as laser light: lambda_pump / lambda_laser. */
  function pumpEfficiency(pumpWavelengthNm, laserWavelengthNm) {
    var pump = positive(pumpWavelengthNm, 'طول موجة الضخ لازم يكون أكبر من صفر');
    var laser = positive(laserWavelengthNm, 'طول موجة الليزر لازم يكون أكبر من صفر');
    if (pump >= laser) fail('طول موجة الضخ لازم يكون أقصر من طول موجة الليزر، لأن فوتون الضخ لازم يكون أعلى طاقة');
    return {
      efficiency: pump / laser,
      pumpPhotonEv: photon(pump).energyEv,
      laserPhotonEv: photon(laser).energyEv,
      lostEv: photon(pump).energyEv - photon(laser).energyEv
    };
  }

  /* Coherence: L = lambda^2 / delta lambda, and the time that light takes to cross it. */
  function coherence(wavelengthNm, bandwidthNm) {
    var nm = positive(wavelengthNm, 'الطول الموجي لازم يكون أكبر من صفر');
    var bw = positive(bandwidthNm, 'عرض النطاق لازم يكون أكبر من صفر');
    var m = nm * 1e-9;
    var length = m * m / (bw * 1e-9);
    return { lengthM: length, timeS: length / C };
  }

  /* Diffraction sets the beam: half angle 1.22 lambda / d, and the spot that makes at a distance. */
  function beam(wavelengthNm, apertureMm, distanceM) {
    var nm = positive(wavelengthNm, 'الطول الموجي لازم يكون أكبر من صفر');
    var d = positive(apertureMm, 'قطر الفتحة لازم يكون أكبر من صفر');
    var dist = nonNegative(distanceM, 'المسافة مش ممكن تكون سالبة');
    var halfAngle = 1.22 * (nm * 1e-9) / (d * 1e-3);
    var radius = dist * Math.tan(halfAngle);
    return { halfAngleRad: halfAngle, halfAngleMrad: halfAngle * 1e3, spotRadiusM: radius, spotDiameterM: 2 * radius };
  }

  /* A pulse: peak power from its energy and length, average power from its repetition rate. */
  function pulse(energyJ, durationNs, repHz) {
    var e = positive(energyJ, 'طاقة النبضة لازم تكون أكبر من صفر');
    var t = positive(durationNs, 'مدة النبضة لازم تكون أكبر من صفر');
    var rep = nonNegative(repHz, 'معدل التكرار مش ممكن يكون سالب');
    var seconds = t * 1e-9;
    return {
      peakPowerW: e / seconds,
      averagePowerW: e * rep,
      dutyCycle: seconds * rep
    };
  }

  return {
    H: H, C: C, EV: EV, K: K,
    photon: photon,
    wavelengthForEnergy: wavelengthForEnergy,
    thermalRatio: thermalRatio,
    inversionTemperature: inversionTemperature,
    pumpEfficiency: pumpEfficiency,
    coherence: coherence,
    beam: beam,
    pulse: pulse
  };
});
