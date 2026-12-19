#!/usr/bin/env python3
"""Domain QA invariants for ancient-acoustics-physics-india."""
import json
import math
from pathlib import Path

DATA = Path(__file__).resolve().parent.parent / "web" / "data" / "monuments.json"


def main() -> None:
    d = json.loads(DATA.read_text(encoding="utf-8"))
    ms = d["monuments"]
    assert len(ms) == 5
    for m in ms:
        assert math.isfinite(m["imd_temp_c"]) and 15 <= m["imd_temp_c"] <= 40
        assert m["imd_days"] >= 3000, f"{m['id']} expected ~10yr IMD days, got {m['imd_days']}"
    assert {m["archetype"] for m in ms} == {"dome", "pillar", "relay"}
    print(f"OK: {len(ms)} monuments, IMD 2015–2024 climatology verified")


if __name__ == "__main__":
    main()
