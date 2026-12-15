"""Beat loop + race SFX for money-league (offline synthesis)."""
import os, sys, numpy as np, soundfile as sf
sys.path.insert(0, "/home/user/-/.claude/skills/kinyu-kaisetsu-douga/scripts")
import sfx, sfx_more as m
SR = sfx.SR; D = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "public/sfx")
t = lambda d: np.arange(int(d * SR)) / SR
def kick():
    x = t(0.35); f = 50 + 120 * np.exp(-x * 30); return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-x * 9)
def hat():
    x = t(0.05); return np.random.default_rng(1).uniform(-1, 1, len(x)) * np.exp(-x * 90) * 0.25
def snare():
    x = t(0.2); return (np.random.default_rng(2).uniform(-1, 1, len(x)) * 0.5 + np.sin(2 * np.pi * 190 * x) * 0.4) * np.exp(-x * 22)
def bass(f, d):
    x = t(d); s = np.sign(np.sin(2 * np.pi * f * x)) * 0.5 + np.sin(2 * np.pi * f * x) * 0.5
    return m._lp(s * np.exp(-x * 3), 700)
BPM = 128; beat = 60 / BPM; dur = 16
out = np.zeros(int(dur * SR))
def put(x, at, g=1.0):
    i = int(at * SR); n = min(len(x), len(out) - i)
    if n > 0: out[i:i + n] += x[:n] * g
roots = [55.0, 55.0, 65.41, 49.0]
start = 1.6  # beat starts at GO
for b in range(int((dur - start) / beat)):
    at = start + b * beat
    put(kick(), at, 0.9)
    put(hat(), at + beat / 2, 0.7)
    if b % 2 == 1: put(snare(), at, 0.35)
    put(bass(roots[(b // 4) % 4], beat * 0.9), at, 0.28)
# pre-GO pulse
for k in range(3): put(kick(), 0.2 + k * 0.4, 0.5)
out = out / np.abs(out).max() * 0.6
fade = np.clip((dur - np.arange(len(out)) / SR) / 1.0, 0, 1); out *= fade
sf.write(f"{D}/beat.wav", out.astype(np.float32), SR)
sf.write(f"{D}/beep.wav", (np.sin(2 * np.pi * 880 * t(0.12)) * np.exp(-t(0.12) * 18) * 0.5).astype(np.float32), SR)
sf.write(f"{D}/go.wav", sfx.chord((880, 1108.7, 1318.5), 0.6).astype(np.float32), SR)
sf.write(f"{D}/tick.wav", sfx.tick(2600).astype(np.float32), SR)
sf.write(f"{D}/tick2.wav", sfx.tick(3300).astype(np.float32), SR)
for k, f in enumerate([1046.5, 880, 784, 659.3, 587.3, 440]):
    sf.write(f"{D}/fin{k}.wav", m.kalimba(f).astype(np.float32), SR)
burst = np.concatenate([m.pop(380, 0.12), np.zeros(1)]); sf.write(f"{D}/burst.wav", burst.astype(np.float32), SR)
sf.write(f"{D}/down.wav", m.swoop_down(0.7).astype(np.float32), SR)
print("ok")
