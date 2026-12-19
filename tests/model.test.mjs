import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { speedOfSoundMs, airAbsorptionDbPerM, sabineRt60, eyringRt60, pillarFundamentalHz, freqToPitch, evaluateMonument } from '../web/js/model.js';

const data = JSON.parse(fs.readFileSync(new URL('../web/data/monuments.json', import.meta.url), 'utf8'));
const gg = data.monuments.find((m) => m.id === 'gol-gumbaz');
const vt = data.monuments.find((m) => m.id === 'vittala-pillars');
const gc = data.monuments.find((m) => m.id === 'golconda-clap');

test('dataset includes 5 acoustic monuments with real IMD temperature data', () => {
  assert.equal(data.monuments.length, 5);
  for (const m of data.monuments) {
    assert.ok(m.imd_days > 1000, `${m.id} imd_days=${m.imd_days}`);
    assert.ok(m.imd_temp_c > 18 && m.imd_temp_c < 38);
  }
});

test('speed of sound matches textbook values at 0C and 27C', () => {
  assert.ok(Math.abs(speedOfSoundMs(0) - 331.3) < 0.1);
  assert.ok(Math.abs(speedOfSoundMs(27) - 347.3) < 0.5);
});

test('speed of sound increases strictly with temperature', () => {
  assert.ok(speedOfSoundMs(40) > speedOfSoundMs(20));
  assert.ok(speedOfSoundMs(20) > speedOfSoundMs(0));
});

test('Eyring RT60 is strictly shorter than Sabine RT60 for any alpha > 0', () => {
  assert.ok(eyringRt60(44500, 6850, 0.1) < sabineRt60(44500, 6850, 0.1));
  assert.ok(eyringRt60(44500, 6850, 0.4) < sabineRt60(44500, 6850, 0.4));
});

test('Gol Gumbaz dome exhibits long reverberation (>8 s) and multiple echoes', () => {
  const e = evaluateMonument(gg, { alpha: 0.035 });
  assert.ok(e.rtEyr > 8.0 && e.rtEyr < 35.0, `rtEyr=${e.rtEyr}`);
  assert.ok(e.distinctEchoes >= 5);
});

test('higher surface absorption shortens dome RT60 monotonically', () => {
  const hard = evaluateMonument(gg, { alpha: 0.03 });
  const soft = evaluateMonument(gg, { alpha: 0.25 });
  assert.ok(soft.rtEyr < hard.rtEyr * 0.3);
});

test('pillar fundamental frequency scales inversely with L^2', () => {
  const f1 = pillarFundamentalHz(1.0, 0.15);
  const f2 = pillarFundamentalHz(2.0, 0.15);
  assert.ok(Math.abs(f1 / f2 - 4.0) < 1e-6);
});

test('pillar fundamental frequency scales linearly with diameter', () => {
  const f1 = pillarFundamentalHz(1.6, 0.10);
  const f2 = pillarFundamentalHz(1.6, 0.20);
  assert.ok(Math.abs(f2 / f1 - 2.0) < 1e-6);
});

test('freqToPitch maps A4=440 Hz accurately', () => {
  const p = freqToPitch(440);
  assert.equal(p.note, 'A4');
  assert.equal(p.cents, 0);
});

test('explicit zero focusGainDb yields strictly lower Golconda SNR (nullish coalescing check)', () => {
  const noFocus = evaluateMonument(gc, { focusGainDb: 0 });
  const focused = evaluateMonument(gc, { focusGainDb: 18 });
  assert.ok(Math.abs(focused.snrDb - noFocus.snrDb - 18) < 1e-9);
});

test('Golconda spherical loss at 1000 m is exactly 60 dB', () => {
  const e = evaluateMonument(gc, { spanScale: 1000 / gc.relay_max_m });
  assert.ok(Math.abs(e.geomLossDb - 60) < 0.01);
});

test('air absorption increases with frequency and is positive', () => {
  assert.ok(airAbsorptionDbPerM(27, 50, 4000) > airAbsorptionDbPerM(27, 50, 1000));
  assert.ok(airAbsorptionDbPerM(27, 50, 500) > 0);
});
