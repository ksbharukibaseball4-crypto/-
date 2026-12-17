# math-shorts — 進捗メモ

仕様はユーザーから受け取った SPEC.md（縦型「数学×物理」ショート動画の自動生成）です。

## Phase 1（済）: Race の映像だけの試作
- 映像のみで音なし、固定シード 625、30秒、1080×1920、60fps。
- 完成品は `samples/race_s625.mp4`、確認用の一覧画像は `samples/race_s625_sheet.jpg`。最初の脱出は 22.62s、勝者は青。
- 物理: 240Hz の固定ステップで計算し、60fps に間引く。シード付き乱数（mulberry32）で最初に全フレーム分を計算し、`frame` 番号で状態を引く（`src/formats/race/simulate.ts`）。
- 決定論の確認: `npx tsx scripts/checkDeterminism.ts 625` でシミュレーションのハッシュが一致。同じフレームを2回レンダリングした PNG の md5 も一致。
- **仕様との違い**: 隙間の半幅 GW は仕様では 0.42rad だが、この値だと 1〜3秒でボールが出てしまう（r/R = 0.076 の場合）。0.13rad にすると、シードの約1割で脱出が 20〜26s に入る。`npm run find-seed -- 1 800` で候補を出せる。
- 輪と文字は画面の真ん中（x=540）にそろえる（ユーザーの指示）。輪の右端は x=920 で、右のセーフゾーン（160px）にはかからない。
- 文字はすべて英語（ユーザーの指示）。冒頭は「Which color escapes? / Guess right = IQ 120」、脱出後は「● escapes! / Got it? You're IQ 120」。

## Phase 2（済）: Guess の映像だけの試作
- 映像のみで音なし、シード 7（正解はハート、候補は fish / heart / cat）、30秒。
- 完成品は `samples/guess_s7.mp4`、一覧画像は `samples/guess_s7_sheet.jpg`。5つの形の完成画面は `samples/guess_5shapes_sheet.jpg`。
- 形（`src/formats/guess/shapes.ts`）: heart / star / fish / house / cat。どれも 200×200 の枠に収めた自作の輪郭線1本。
- フーリエ（`fourier.ts`）: 弧長で N=512 点に等間隔リサンプリング → k=-60..60 の DFT → 振幅の大きい順に並べる（中心 k=0 は先頭）。半径 0.4px 未満の円は捨てる。
- シードで決まるもの（`params.ts`）: 正解、ハズレ2つ、候補の並び順、描き始める位置。
- 画面: 上に「What will it draw? / Guess right = IQ 120」、下に灰色の候補3つ（下端 1435px で下のセーフゾーンより上）。1.5〜25秒で1周描く。25秒で線が閉じると光り、正解のアイコンだけ色がつく。続いて「It's a heart! / Got it? You're IQ 120」。
- Race と同じく、文字はすべて英語で画面の真ん中（x=540）にそろえる。
- 確認用に形ごとのコンポジション `Guess-heart` などもある。

## 次
- Phase 3: 効果音の合成（人が聴いてOKを出すまで調整する）。
