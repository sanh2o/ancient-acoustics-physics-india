// Pure ES module: Architectural acoustics, ISO 9613-1 air absorption & Euler-Bernoulli pillar physics

export function speedOfSoundMs(tempC = 27) {
  return 331.3 * Math.sqrt(Math.max(0.1, 1 + tempC / 273.15));
}

// Simplified ISO 9613-1-like attenuation coefficient alpha (dB/m) at 2 kHz
export function airAbsorptionDbPerM(tempC = 27, rhPct = 50, freqHz = 2000) {
  const f = freqHz / 1000; // kHz
  const rh = Math.max(5, Math.min(99, rhPct));
  // Humidity peak around 20-30% RH at 2 kHz; hot dry air absorbs more than humid moderate air
  const humidFactor = 1.0 + 0.65 * Math.exp(-Math.pow((rh - 22) / 18, 2));
  const tempFactor = 1.0 + 0.008 * (tempC - 20);
  return Math.max(0.0005, 0.0045 * Math.pow(f, 1.35) * humidFactor * tempFactor);
}

export function sabineRt60(volumeM3, surfaceM2, alpha, airM = 0.002) {
  const A = surfaceM2 * Math.max(0.005, Math.min(0.99, alpha)) + 4 * airM * volumeM3;
  return (0.161 * volumeM3) / Math.max(1e-6, A);
}

export function eyringRt60(volumeM3, surfaceM2, alpha, airM = 0.002) {
  const a = Math.max(0.005, Math.min(0.99, alpha));
  const A = -surfaceM2 * Math.log(1 - a) + 4 * airM * volumeM3;
  return (0.161 * volumeM3) / Math.max(1e-6, A);
}

// Euler-Bernoulli solid circular cantilever beam first bending mode (beta1 = 1.875)
export function pillarFundamentalHz(lengthM, diamM, eGpa = 58, rho = 2720, fixityFactor = 1.0) {
  const E = eGpa * 1e9;
  const r = diamM / 2;
  const sqrtIoverA = r / 2; // solid circle: sqrt((pi r^4 / 4) / (pi r^2)) = r / 2
  const baseHz = (Math.pow(1.8751, 2) / (2 * Math.PI * Math.pow(Math.max(0.1, lengthM), 2))) * Math.sqrt(E / rho) * sqrtIoverA;
  return baseHz * fixityFactor;
}

const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const SWARA_NAMES = ['Sa', 'komal Re', 'Re', 'komal Ga', 'Ga', 'Ma', 'tivra Ma', 'Pa', 'komal Dha', 'Dha', 'komal Ni', 'Ni'];

export function freqToPitch(hz) {
  if (!(hz > 0)) return { note: '—', swara: '—', cents: 0 };
  const midi = 69 + 12 * Math.log2(hz / 440);
  const nearest = Math.round(midi);
  const cents = Math.round((midi - nearest) * 100);
  const idx = ((nearest % 12) + 12) % 12;
  const oct = Math.floor(nearest / 12) - 1;
  return { note: `${NOTE_NAMES[idx]}${oct}`, swara: SWARA_NAMES[idx], cents };
}

export function evaluateMonument(m, params = {}) {
  const tempC = params.tempC ?? m.imd_temp_c ?? 27;
  const rhPct = params.rhPct ?? m.rh_pct ?? 50;
  const alpha = params.alpha ?? m.alpha_base ?? 0.04;
  const spanScale = params.spanScale ?? 1.0;
  const focusGainDb = params.focusGainDb ?? 18;
  const sourceDb = params.sourceDb ?? 96; // loud clap at 1m ~96 dB
  const ambientDb = params.ambientDb ?? 32;

  const c = speedOfSoundMs(tempC);
  const airDbM = airAbsorptionDbPerM(tempC, rhPct, 2000);
  const airM = airDbM / 4.3429; // convert dB/m to Sabine power attenuation m (1/m)

  if (m.archetype === 'dome') {
    const V = m.volume_m3 * Math.pow(spanScale, 3);
    const S = m.surface_m2 * Math.pow(spanScale, 2);
    const span = m.span_m * spanScale;
    const rtSab = sabineRt60(V, S, alpha, airM);
    const rtEyr = eyringRt60(V, S, alpha, airM);
    const echoDelaySec = span / c;
    const distinctEchoes = Math.min(20, Math.max(1, Math.floor(rtEyr / Math.max(0.03, echoDelaySec * 2.5))));
    // Whispering-gallery circumference transit time
    const ringTransitSec = (Math.PI * span) / c;
    return {
      id: m.id, name: m.name, archetype: m.archetype,
      c, airDbM, rtSab, rtEyr, echoDelaySec, distinctEchoes, ringTransitSec,
      headlineLabel: 'Eyring RT60', headlineVal: `${rtEyr.toFixed(1)} s`,
      metricSec: rtEyr, maxAudibleM: span, pitch: null,
    };
  }

  if (m.archetype === 'pillar') {
    const L = m.height_m * spanScale;
    const d = m.pillar_diam_m ?? 0.145;
    const hzCant = pillarFundamentalHz(L, d, m.pillar_E_gpa ?? 58, m.pillar_rho_kg_m3 ?? 2720, 1.0);
    // Double-anchored colonnette (semi-fixed ends raise fundamental ~3.1-4.5x relative to pure cantilever)
    const hzArch = pillarFundamentalHz(L, d, m.pillar_E_gpa ?? 58, m.pillar_rho_kg_m3 ?? 2720, 4.2);
    const pitch = freqToPitch(hzArch);
    return {
      id: m.id, name: m.name, archetype: m.archetype,
      c, airDbM, hzCant, hzArch, pitch, lengthM: L, diamM: d,
      headlineLabel: 'Granite pitch (2-end)', headlineVal: `${Math.round(hzArch)} Hz (${pitch.swara})`,
      metricSec: 1 / Math.max(1, hzArch), maxAudibleM: 35,
    };
  }

  // Outdoor clap relay (Golconda)
  const distM = (m.relay_max_m ?? 980) * spanScale;
  const geomLossDb = 20 * Math.log10(Math.max(1, distM));
  const airLossDb = airDbM * distM;
  const rxDb = sourceDb + focusGainDb - geomLossDb - airLossDb;
  const snrDb = rxDb - ambientDb;
  const transitSec = distM / c;
  // Max range where SNR >= 0 dB (bisection)
  let lo = 10, hi = 2500;
  for (let i = 0; i < 32; i++) {
    const mid = (lo + hi) / 2;
    const s = sourceDb + focusGainDb - 20 * Math.log10(mid) - airDbM * mid - ambientDb;
    if (s > 0) lo = mid; else hi = mid;
  }
  return {
    id: m.id, name: m.name, archetype: m.archetype,
    c, airDbM, distM, geomLossDb, airLossDb, rxDb, snrDb, transitSec, maxAudibleM: lo,
    headlineLabel: 'Relay SNR @ target', headlineVal: `${snrDb >= 0 ? '+' : ''}${snrDb.toFixed(1)} dB`,
    metricSec: transitSec, pitch: null,
  };
}
