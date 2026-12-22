# 作り方（手書き横スクロール版）
- `wa4.py`（描画、`wa3_head.py` の和紙・筆の部品を使う。実行前に `cat wa3_head.py` 相当の内容が先頭に入った wa4.py をそのまま使う）、`snd2.py`（CC0録音の筆記音を配置）
- フォント: @fontsource の zen-old-mincho / yuji-syuku / klee-one（npm pack で取得、パスは wa3_head.py 冒頭）
```
O=out/gensen-nenmatsu  # scenes.json を置いて tts.py --engine none で timeline.json を作る
python3 wa4.py $O --still 10 20         # 静止画
python3 wa4.py $O --events && python3 snd2.py $O projects/gakko-gensen-nenmatsu/sfx
for i in 0 1 2 3; do python3 wa4.py $O --chunk $i 4 & done; wait   # seg_i.mp4
ffmpeg -f concat -safe 0 -i segs.txt -c copy $O/visual.mp4 && mux.py --out $O && final_check.py
```
