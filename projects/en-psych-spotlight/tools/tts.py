"""English narration with Kokoro. Writes public/audio/l{NN}.wav and public/timing.json."""
import json, sys, os
import soundfile as sf
import numpy as np
from kokoro_onnx import Kokoro

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MODEL = sys.argv[1] if len(sys.argv) > 1 else "/home/user/-/out/kokoro"
VOICE = os.environ.get("VOICE", "af_heart")
SPEED = float(os.environ.get("SPEED", "0.95"))
lines = json.load(open(os.path.join(ROOT, "narration.json")))
k = Kokoro(f"{MODEL}/kokoro-v1.0.onnx", f"{MODEL}/voices-v1.0.bin")
os.makedirs(os.path.join(ROOT, "public/audio"), exist_ok=True)
out = []
for i, l in enumerate(lines):
    samples, sr = k.create(l["say"], voice=VOICE, speed=SPEED, lang="en-us")
    # trim silence
    a = np.abs(samples); thr = 0.01
    idx = np.where(a > thr)[0]
    samples = samples[max(0, idx[0] - int(0.03*sr)): idx[-1] + int(0.08*sr)]
    p = f"public/audio/l{i:02d}.wav"
    sf.write(os.path.join(ROOT, p), samples, sr)
    out.append({"file": f"audio/l{i:02d}.wav", "dur": round(len(samples)/sr, 3)})
    print(i, out[-1]["dur"], l["say"][:50])
json.dump(out, open(os.path.join(ROOT, "public/timing.json"), "w"), indent=1)
