import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import L from '../lib.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(here, '..');
const libSource = readFileSync(path.join(root, 'lib.js'), 'utf8');
const pageSource = readFileSync(path.join(root, 'index.html'), 'utf8');

const near = (got, want, tol) => Math.abs(got - want) <= tol;

test('a red helium-neon photon carries 1.96 eV', () => {
  const p = L.photon(632.8);
  assert.ok(near(p.energyEv, 1.9593, 0.0002));
  assert.ok(near(p.energyJ, 3.1391e-19, 1e-22));
  assert.ok(near(p.frequencyHz, 4.7376e14, 1e11));
});

test('a green photon is more energetic than a red one', () => {
  assert.ok(L.photon(532).energyEv > L.photon(632.8).energyEv);
  assert.ok(near(L.photon(500).energyEv, 2.4797, 0.0002));
});

test('the wavelength of a photon is the inverse of its energy', () => {
  const w = L.wavelengthForEnergy(1.9589);
  assert.ok(near(w.wavelengthNm, 632.9, 0.2));
  assert.ok(near(L.photon(w.wavelengthNm).energyEv, 1.9589, 0.0002));
});

test('in thermal equilibrium the upper level is almost empty', () => {
  const r = L.thermalRatio(1.9589, 0, 300);
  assert.ok(r.ratio < 1e-30);
  assert.ok(near(r.gapEv, 1.9589, 1e-9));
  assert.ok(L.thermalRatio(1.9589, 0, 600).ratio > r.ratio);
});

test('half the atoms in the upper level would need about 32800 K', () => {
  const t = L.inversionTemperature(1.9589, 0, 0.5);
  assert.ok(near(t.tempK, 32795, 40));
  assert.ok(near(L.thermalRatio(1.9589, 0, t.tempK).ratio, 0.5, 1e-6));
});

test('a ratio of one or more is refused, because heat alone cannot invert', () => {
  assert.throws(() => L.inversionTemperature(1.9589, 0, 1), /الاتزان الحراري مستحيل/);
  assert.throws(() => L.inversionTemperature(1.9589, 0, 2), /الاتزان الحراري مستحيل/);
});

test('the pump photon keeps 93 percent of its energy as laser light', () => {
  const r = L.pumpEfficiency(590, 632.8);
  assert.ok(near(r.efficiency, 0.9324, 0.0005));
  assert.ok(near(r.lostEv, 0.1421, 0.001));
});

test('a pump wavelength longer than the laser line is refused', () => {
  assert.throws(() => L.pumpEfficiency(650, 632.8), /لازم يكون أقصر من طول موجة الليزر/);
  assert.throws(() => L.pumpEfficiency(632.8, 632.8), /لازم يكون أقصر/);
});

test('a one picometre line stays coherent for forty centimetres', () => {
  const c = L.coherence(632.8, 0.001);
  assert.ok(near(c.lengthM, 0.4004, 0.001));
  assert.ok(near(c.timeS, 1.336e-9, 1e-11));
  assert.ok(L.coherence(632.8, 1).lengthM < c.lengthM);
});

test('a one millimetre beam spreads to about 15 mm across ten metres', () => {
  const b = L.beam(632.8, 1, 10);
  assert.ok(near(b.halfAngleMrad, 0.772, 0.002));
  assert.ok(near(b.spotDiameterM, 0.01545, 0.0002));
  assert.equal(L.beam(632.8, 1, 0).spotRadiusM, 0);
});

test('a one joule pulse in ten nanoseconds peaks at a hundred megawatts', () => {
  const p = L.pulse(1, 10, 10);
  assert.ok(near(p.peakPowerW, 1e8, 1));
  assert.equal(p.averagePowerW, 10);
  assert.ok(near(p.dutyCycle, 1e-7, 1e-12));
});

test('every refusal carries its Arabic message', () => {
  assert.throws(() => L.photon(0), /الطول الموجي لازم يكون أكبر من صفر/);
  assert.throws(() => L.photon(-5), /الطول الموجي لازم يكون أكبر من صفر/);
  assert.throws(() => L.wavelengthForEnergy(0), /الطاقة لازم تكون أكبر من صفر/);
  assert.throws(() => L.thermalRatio(1.9, 0, 0), /درجة الحرارة لازم تكون أكبر من صفر/);
  assert.throws(() => L.thermalRatio(1.9, 2.0, 300), /المستوى الأعلى لازم يكون أعلى/);
  assert.throws(() => L.coherence(632.8, 0), /عرض النطاق لازم يكون أكبر من صفر/);
  assert.throws(() => L.beam(632.8, 0, 10), /قطر الفتحة لازم يكون أكبر من صفر/);
  assert.throws(() => L.beam(632.8, 1, -1), /المسافة مش ممكن تكون سالبة/);
  assert.throws(() => L.pulse(1, 0, 10), /مدة النبضة لازم تكون أكبر من صفر/);
  assert.throws(() => L.pulse(1, 10, -1), /معدل التكرار مش ممكن يكون سالب/);
});

test('the constants the page uses are the defined ones', () => {
  assert.equal(L.H, 6.62607015e-34);
  assert.equal(L.C, 2.99792458e8);
  assert.equal(L.EV, 1.602176634e-19);
});

test('the library works in a bare context with no module object', () => {
  const sandbox = {};
  vm.createContext(sandbox);
  vm.runInContext(libSource, sandbox);
  assert.ok(sandbox.Laser);
  assert.ok(near(sandbox.Laser.photon(632.8).energyEv, 1.9593, 0.0002));
});

test('the page loads the same library and does no physics of its own', () => {
  const tags = pageSource.match(/<script src="lib\.js[^"]*"><\/script>/g) || [];
  assert.equal(tags.length, 1);
  ['Laser.photon', 'Laser.thermalRatio', 'Laser.inversionTemperature', 'Laser.pumpEfficiency', 'Laser.coherence', 'Laser.beam', 'Laser.pulse'].forEach((call) => {
    assert.ok(pageSource.includes(call), 'the page must call ' + call);
  });
  assert.ok(!/6\.626|2\.998|1\.381|1\.602/.test(pageSource), 'the page must not carry the constants itself');
});
