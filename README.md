# Ancient Indian Acoustic Engineering: Domes & Pillars

Interactive physics audit of **five Indian acoustic monuments** (Gol Gumbaz, Vittala Temple Musical Pillars, Golconda Fort Fateh Darwaza Relay, Brihadisvara Maha Mandapa, and Airavatesvara Musical Steps) joined with **2015–2024 IMD 1°×1° daily temperature archives**.

**Live app:** https://sanh2o.github.io/ancient-acoustics-physics-india/

## Run Locally
```bash
python3 scripts/build_data.py
node --test tests/model.test.mjs
node scripts/results.mjs
python3 scripts/qa_domain.py
```

## License
MIT (see `LICENSE`).
