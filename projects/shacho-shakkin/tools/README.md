# 再ビルド手順（3D版：three.js をヘッドレス Chromium で描画）
1. `cd .claude/skills/kinyu-kaisetsu-douga/render3d && npm install`（three@0.170）
2. 作業フォルダに `tools3d/` の3ファイル、`timeline.json`・`scenes.json`、`node_modules`（上のシンボリックリンク）、
   `fonts/`（`@fontsource/zen-kaku-gothic-new@5.2.5` の japanese 300/400/500/700/900 woff2）を置く
3. `tts.py scenes.json --out OUT --engine none` → `python3 tools/hsnd.py OUT`（効果音）
4. 静止画: `node drive.js still st 2.0 28.0` ／ 本番: `for i in 0 1 2; do node drive.js chunk . $i 3 & done; wait`（約12分）
5. seg_*.mp4 を concat → OUT/visual.mp4 → `mux.py --out OUT` → `final_check.py`
（tools/hv.py は旧2D版）
