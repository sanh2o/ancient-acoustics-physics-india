import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { evaluateMonument } from '../web/js/model.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const data = JSON.parse(fs.readFileSync(path.join(root, 'web/data/monuments.json'), 'utf8'));

const header = 'id,name,archetype,imd_temp_c,speed_of_sound_ms,air_abs_db_per_100m,headline_metric,headline_value';
const lines = [header];
for (const m of data.monuments) {
  const e = evaluateMonument(m);
  lines.push([
    m.id, `"${m.name}"`, m.archetype, m.imd_temp_c.toFixed(1),
    e.c.toFixed(1), (e.airDbM * 100).toFixed(2),
    `"${e.headlineLabel}"`, `"${e.headlineVal}"`,
  ].join(','));
}
fs.writeFileSync(path.join(root, 'results/results.csv'), lines.join('\n') + '\n', 'utf8');

const gg = evaluateMonument(data.monuments.find((m) => m.id === 'gol-gumbaz'));
const vt = evaluateMonument(data.monuments.find((m) => m.id === 'vittala-pillars'));
const gc = evaluateMonument(data.monuments.find((m) => m.id === 'golconda-clap'));
const md = [
  '# Results — Ancient Indian Acoustic Engineering: Domes & Pillars',
  '',
  `- Monuments audited (joined with 2015–2024 IMD temperature grids): **${data.monuments.length}**`,
  `- Gol Gumbaz (Vijayapura): Eyring RT₆₀ = **${gg.rtEyr.toFixed(1)} s**, distinct echoes ≈ **${gg.distinctEchoes}**, c = **${gg.c.toFixed(1)} m/s**`,
  `- Vittala Temple granite pillar (Hampi): 2-end bending mode = **${Math.round(vt.hzArch)} Hz (${vt.pitch.note} / ${vt.pitch.swara})**`,
  `- Golconda Fateh Darwaza relay (980 m): SNR = **${gc.snrDb.toFixed(1)} dB**, max audible range ≈ **${Math.round(gc.maxAudibleM)} m**`,
  '',
].join('\n');
fs.writeFileSync(path.join(root, 'results/RESULTS.md'), md, 'utf8');
console.log(`Wrote ${data.monuments.length} monument rows to results/results.csv and results/RESULTS.md`);
