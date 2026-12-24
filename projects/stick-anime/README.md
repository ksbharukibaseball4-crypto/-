# stick-anime（海外向けショートアニメ）

- `stickanim/` … 骨格（rig.py：ポーズとIK）、動き（motions.py：歩く・走る・構え・斬る・膝をつく等）、2D描画（render.py）、フォント（OFL）
- `b3d/` … Blender（bpyモジュール）で描く3D版。`nd.py` がステージ（階段・カーテン・照明）とキャラ（メタボールの人形体型）
  - `python3 b3d/solo.py talent out.png final` … キャラ1体の静止画
  - `python3 b3d/design.py out.png` … 階段に並べた構図
  - `python3 b3d/label.py in.png out.jpg "NAME" "SUB"` … 頭上のラベル
- `videos/v01_ten_thousand/plan.md` … 最初の企画案（剣の対決版。参考の方向転換で見直し中）
- `designs/` … 提案したデザイン案
