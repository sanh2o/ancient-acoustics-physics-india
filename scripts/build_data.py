#!/usr/bin/env python3
"""Build offline data for ancient-acoustics-physics-india joined with IMD 1-deg temperature binaries."""
from __future__ import annotations

import json
import struct
from pathlib import Path

IMD_DIR = Path.home() / "hydrodata" / "raw" / "imd_temp"
OUT_PATH = Path(__file__).resolve().parent.parent / "web" / "data" / "monuments.json"


def sample_imd_temp(lat: float, lon: float, years: range = range(2015, 2025)) -> dict:
    """Sample IMD 31x31 1-deg daily float32 binary grid (7.5N..37.5N, 67.5E..97.5E)."""
    ilat = max(0, min(30, round(lat - 7.5)))
    ilon = max(0, min(30, round(lon - 67.5)))
    cell = ilat * 31 + ilon
    daily_max_all = []
    daily_min_all = []
    for yr in years:
        fmax = IMD_DIR / f"tmax_{yr}.bin"
        fmin = IMD_DIR / f"tmin_{yr}.bin"
        if not (fmax.is_file() and fmin.is_file()):
            continue
        bmax = fmax.read_bytes()
        bmin = fmin.read_bytes()
        ndays = len(bmax) // (31 * 31 * 4)
        for d in range(ndays):
            off = (d * 31 * 31 + cell) * 4
            vx = struct.unpack_from("<f", bmax, off)[0]
            vn = struct.unpack_from("<f", bmin, off)[0]
            if -10.0 < vx < 60.0 and -10.0 < vn < 50.0:
                daily_max_all.append(vx)
                daily_min_all.append(vn)
    if not daily_max_all:
        return {"mean_c": 27.0, "winter_min_c": 16.0, "summer_max_c": 38.0, "n_days": 0}
    daily_max_all.sort()
    daily_min_all.sort()
    mean_c = (sum(daily_max_all) + sum(daily_min_all)) / (2 * len(daily_max_all))
    winter_min = daily_min_all[int(0.05 * (len(daily_min_all) - 1))]
    summer_max = daily_max_all[int(0.95 * (len(daily_max_all) - 1))]
    return {
        "mean_c": round(mean_c, 1),
        "winter_min_c": round(winter_min, 1),
        "summer_max_c": round(summer_max, 1),
        "n_days": len(daily_max_all),
    }


def main() -> None:
    specs = [
        {
            "id": "gol-gumbaz",
            "name": "Gol Gumbaz (Whispering Gallery)",
            "place": "Vijayapura, Karnataka",
            "era": "1656 CE · Adil Shahi",
            "archetype": "dome",
            "lat": 16.83, "lon": 75.73,
            "volume_m3": 44500.0,
            "surface_m2": 6850.0,
            "span_m": 37.9,
            "height_m": 51.0,
            "alpha_base": 0.035,
            "rh_pct": 48.0,
            "note": "Internal dome diameter ~37.9 m (gallery ring ~33.2 m). Hard lime-plaster concavity produces 7–10 distinct echoes across the 38 m span and hugs faint whispers along the perimeter.",
        },
        {
            "id": "vittala-pillars",
            "name": "Vittala Temple Musical Pillars",
            "place": "Hampi, Karnataka",
            "era": "15th–16th c. CE · Vijayanagara",
            "archetype": "pillar",
            "volume_m3": 0.0,
            "surface_m2": 0.0,
            "span_m": 1.62,
            "height_m": 1.62,
            "pillar_diam_m": 0.145,
            "pillar_E_gpa": 58.0,
            "pillar_rho_kg_m3": 2720.0,
            "lat": 15.34, "lon": 76.47,
            "alpha_base": 0.02,
            "rh_pct": 45.0,
            "note": "Slender monolithic granite colonnettes (Saregama pillars) behave as fixed-free/fixed-fixed Euler-Bernoulli beams; silica/feldspar mineral density and diameter tune distinct pitches.",
        },
        {
            "id": "golconda-clap",
            "name": "Golconda Fort Fateh Darwaza Relay",
            "place": "Hyderabad, Telangana",
            "era": "16th c. CE · Qutb Shahi",
            "archetype": "relay",
            "volume_m3": 0.0,
            "surface_m2": 0.0,
            "span_m": 91.0,
            "relay_max_m": 980.0,
            "height_m": 120.0,
            "lat": 17.38, "lon": 78.40,
            "alpha_base": 0.05,
            "rh_pct": 52.0,
            "note": "Clap under the diamond-vaulted Fateh Darwaza porch (91 m elevation below Bala Hissar); spherical spreading alone drops ~60 dB at 1 km, requiring parabolic focusing + quiet night ambient noise (~30 dB).",
        },
        {
            "id": "brihadisvara-hall",
            "name": "Brihadisvara Maha Mandapa",
            "place": "Thanjavur, Tamil Nadu",
            "era": "1010 CE · Chola",
            "archetype": "dome",
            "lat": 10.78, "lon": 79.13,
            "volume_m3": 9800.0,
            "surface_m2": 2950.0,
            "span_m": 18.0,
            "height_m": 11.5,
            "alpha_base": 0.048,
            "rh_pct": 68.0,
            "note": "Dense Chola granite interior with low surface absorption sustains resonant chanting while humid coastal air slightly increases high-frequency molecular attenuation.",
        },
        {
            "id": "airavatesvara-steps",
            "name": "Airavatesvara Musical Steps",
            "place": "Darasuram, Tamil Nadu",
            "era": "12th c. CE · Chola",
            "archetype": "pillar",
            "volume_m3": 0.0,
            "surface_m2": 0.0,
            "span_m": 1.15,
            "height_m": 1.15,
            "pillar_diam_m": 0.16,
            "pillar_E_gpa": 55.0,
            "pillar_rho_kg_m3": 2690.0,
            "lat": 10.95, "lon": 79.36,
            "alpha_base": 0.03,
            "rh_pct": 70.0,
            "note": "Carved granite stair slabs & balusters span varying effective free lengths and thicknesses, shifting bending eigenfrequencies into distinct struck notes.",
        },
    ]

    monuments = []
    for sp in specs:
        clim = sample_imd_temp(sp["lat"], sp["lon"])
        m = {**sp, "imd_temp_c": clim["mean_c"], "imd_winter_c": clim["winter_min_c"], "imd_summer_c": clim["summer_max_c"], "imd_days": clim["n_days"]}
        monuments.append(m)

    payload = {
        "source": "Architectural monograph dimensions + IMD 1°×1° daily tmax/tmin binary archives (2015–2024)",
        "monuments": monuments,
        "swara_notes": [
            {"swara": "Sa", "western": "C", "ratio": 1.0},
            {"swara": "Re", "western": "D", "ratio": 1.1225},
            {"swara": "Ga", "western": "E", "ratio": 1.2599},
            {"swara": "Ma", "western": "F", "ratio": 1.3348},
            {"swara": "Pa", "western": "G", "ratio": 1.4983},
            {"swara": "Dha", "western": "A", "ratio": 1.6818},
            {"swara": "Ni", "western": "B", "ratio": 1.8877},
        ],
    }
    OUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    OUT_PATH.write_text(json.dumps(payload, indent=2, sort_keys=True) + "\n", encoding="utf-8")
    print(f"Wrote {len(monuments)} acoustic monuments with IMD climatology -> {OUT_PATH}")


if __name__ == "__main__":
    main()
