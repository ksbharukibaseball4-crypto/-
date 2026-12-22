# 再ビルド手順（光る円盤スタイル）
1. フォント: `npm pack @fontsource/zen-kaku-gothic-new@5.2.5` を展開し、hv.py の FD のパスを合わせる
2. `python3 .claude/skills/kinyu-kaisetsu-douga/scripts/tts.py scenes.json --out OUT --engine none`（timeline.json）
3. `python3 tools/hsnd.py OUT`（効果音 audio.wav）
4. `for i in 0 1 2 3; do python3 tools/hv.py OUT --chunk $i 4 & done; wait` → seg_*.mp4 を concat して visual.mp4
5. `mux.py --out OUT` → `final_check.py scenes.json --out OUT`
