import json, sys, numpy as np, wave
from scipy.signal import butter, sosfilt
O = sys.argv[1]; TL = json.load(open(O + '/timeline.json')); SR = 48000; D = TL['duration']
N = int(D * SR) + SR; L = np.zeros(N); R = np.zeros(N); rg = np.random.default_rng(5)
def put(sig, t, pan=0.0, g=1.0):
    i = int(t * SR); n = min(len(sig), N - i)
    if n <= 0: return
    L[i:i + n] += sig[:n] * g * np.sqrt(0.5 * (1 - pan)); R[i:i + n] += sig[:n] * g * np.sqrt(0.5 * (1 + pan))
def bell(f, dur=2.5, br=1.0):
    t = np.arange(int(dur * SR)) / SR; s = 0
    for k, (m, a, d) in enumerate([(1, 1, 1.6), (2.76, 0.35 * br, 0.9), (5.4, 0.18 * br, 0.5), (8.9, 0.08 * br, 0.3)]):
        s = s + a * np.sin(2 * np.pi * f * m * t + k) * np.exp(-t / d)
    return s * (1 - np.exp(-t / 0.004))
def whoosh(dur=1.4, lo=300, hi=2500):
    n = int(dur * SR); x = rg.normal(0, 1, n); t = np.arange(n) / n
    sos = butter(2, [lo, hi], 'bandpass', fs=SR, output='sos'); y = sosfilt(sos, x)
    return y * np.sin(np.pi * t) ** 2 * 0.5
def boom(f=55, dur=2.2):
    t = np.arange(int(dur * SR)) / SR; return np.sin(2 * np.pi * f * t * (1 - 0.15 * t)) * np.exp(-t / 0.7) * (1 - np.exp(-t / 0.01))
def ping(f): t = np.arange(int(0.35 * SR)) / SR; return np.sin(2 * np.pi * f * t) * np.exp(-t / 0.07) + 0.3 * np.sin(2 * np.pi * f * 2.4 * t) * np.exp(-t / 0.04)
# pentatonic notes (A minor-ish, gentle)
SCALE = [220, 261.6, 293.7, 329.6, 392, 440, 523.3, 587.3, 659.3, 784]
sc = TL['scenes']
plan = {1: 'boom', 2: 'bell', 3: 'whoosh', 4: 'low', 5: 'bell', 6: 'rise', 7: 'big', 8: 'big', 9: 'whoosh', 10: 'big', 11: 'drip', 12: 'big', 13: 'big', 14: 'whoosh', 15: 'rise', 16: 'bell', 17: 'whoosh', 18: 'bell', 19: 'rise', 20: 'end'}
notes = [0, 4, 2, 0, 3, 5, 6, 4, 2, 7, 3, 8, 9, 5, 6, 4, 2, 6, 8, 0]
for i, s in enumerate(sc, 1):
    t0 = s['start'] + 0.05; f = SCALE[notes[i - 1]]; p = plan[i]; pan = rg.uniform(-0.3, 0.3)
    if p == 'boom': put(boom(), 0.1, 0, 0.5); put(bell(f, 3.5, 0.6), 0.15, 0, 0.22)
    elif p == 'bell': put(bell(f, 2.6), t0, pan, 0.2)
    elif p == 'low': put(bell(f / 2, 2.5, 0.4), t0, pan, 0.25); put(bell(f * 0.75, 2.0, 0.5), t0 + 0.6, -pan, 0.12)
    elif p == 'whoosh': put(whoosh(1.5), t0 - 0.2, pan, 0.18); put(bell(f, 2.0, 0.5), t0 + 0.4, pan, 0.1)
    elif p == 'rise':
        for k, fr in enumerate([f, f * 1.25, f * 1.5, f * 2]): put(bell(fr, 2.5, 0.7), t0 + k * 0.18, -0.4 + k * 0.27, 0.12)
    elif p == 'big': put(bell(f, 3.0, 1.2), t0 + 0.1, 0, 0.18); put(bell(f * 2, 1.5, 0.6), t0 + 0.12, 0.2, 0.06)
    elif p == 'drip': put(bell(f, 2.0), t0, pan, 0.14)
    elif p == 'end':
        for k, fr in enumerate([220, 329.6, 440, 554.4]): put(bell(fr, 4.0, 0.5), t0 + k * 0.05, -0.3 + k * 0.2, 0.1)
# gentle coin tinkles while gold falls (scenes 11-16)
a, b = sc[10]['start'], sc[15]['end']
tt = a + 0.4
while tt < b - 0.3:
    put(ping(rg.choice([2093, 2349, 2637, 3136, 2794])), tt, rg.uniform(-0.5, 0.5), rg.uniform(0.015, 0.035)); tt += rg.exponential(0.22)
x = np.stack([L, R], 1)[:int(D * SR)]; x = x / (np.abs(x).max() + 1e-9) * 0.7
with wave.open(O + '/audio.wav', 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((x * 32767).astype(np.int16).tobytes())
print('ok', D)
