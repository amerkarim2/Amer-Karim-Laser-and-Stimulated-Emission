# Amer Karim · Laser and Stimulated Emission

Five calculations that decide what a laser does: the photon, the population inversion that heat cannot give you, the pump, the coherence and the beam, and the pulse. In Arabic.

**Live:** https://amerkarim2.github.io/Amer-Karim-Laser-and-Stimulated-Emission/

## What it does

1. **The photon.** A wavelength in nanometres gives the photon energy in joules and electronvolts, and the frequency.
2. **Thermal equilibrium against inversion.** The Boltzmann ratio `N₂/N₁ = exp(−ΔE/kT)` at any temperature, shown beside the temperature that would be needed for a wanted ratio. At 300 K the upper level of a red line holds about one atom in 10³³, which is the whole reason a laser is pumped and not heated. A ratio of one or more is refused in Arabic: no temperature does that.
3. **The pump.** The pump photon has to be more energetic than the laser photon, so its wavelength has to be shorter. The ratio of the two wavelengths is the quantum efficiency, and the difference in electronvolts is what ends up as heat in the crystal. A longer pump wavelength is refused.
4. **Coherence and the beam.** `L = λ²/Δλ` gives the coherence length and the time light takes to cross it; `1.22 λ / d` gives the half angle of a beam leaving an aperture of diameter `d`, and the spot it makes at a distance.
5. **The pulse.** Peak power from the energy and the pulse length, average power from the repetition rate, and the duty cycle.

## The library

`lib.js` is a UMD module: the page loads it with a `<script>` tag and the tests import the same file.

```js
Laser.photon(632.8)                          // 1.9593 eV
Laser.thermalRatio(1.9589, 0, 300).ratio     // about 1.2e-33
Laser.inversionTemperature(1.9589, 0, 0.5)   // about 32800 K
Laser.pumpEfficiency(590, 632.8)             // 0.9324
Laser.coherence(632.8, 0.001).lengthM        // about 0.40 m
Laser.beam(632.8, 1, 10).spotDiameterM       // about 0.0155 m
Laser.pulse(1, 10, 10).peakPowerW            // 1e8 W
```

## Tests

```bash
npm test
```

Fifteen tests with the built-in `node:test` runner: the helium-neon photon, green against red, the wavelength of a given energy, the almost-empty upper level at 300 K, the 32800 K that half filling would take, the refusal of a ratio of one or more, the pump efficiency and its refusal, the coherence length, the beam spread, the pulse powers, ten refusals with their Arabic messages, the defined constants, the library in a bare `vm` context, and the page loading that same library without carrying the constants itself.

CI runs the suite on Node 18, 20 and 22 on every push.

MIT © Amer Karim
