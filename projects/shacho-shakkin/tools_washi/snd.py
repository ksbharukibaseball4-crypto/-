import json, sys, numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt
OUT = sys.argv[1]; SR = 48000
TL = json.load(open(OUT + '/timeline.json')); DUR = TL['duration']; EV = json.load(open(OUT + '/write_events.json'))
N = int(DUR * SR) + SR; L = np.zeros(N); R = np.zeros(N); rg = np.random.default_rng(3)
def bp(x, lo, hi, o=2): return sosfilt(butter(o, [lo, hi], 'band', fs=SR, output='sos'), x)
def place(sig, t, pan):
    i = int(t * SR); n = min(len(sig), N - i)
    if n <= 0: return
    gl, gr = np.sqrt((1 - pan) / 2), np.sqrt((1 + pan) / 2); L[i:i + n] += sig[:n] * gl; R[i:i + n] += sig[:n] * gr
def brush(d, size):
    n = int(d * SR) + int(.08 * SR); t = np.arange(n) / SR; u = np.clip(t / d, 0, 1)
    wn = rg.normal(0, 1, n)
    # fibrous paper drag: band noise with grain flutter
    flutter = 1 + 0.5 * bp(rg.normal(0, 1, n), 6, 40, 1) * 8
    body = bp(wn, 350, 2600) * np.clip(flutter, 0.2, 2)
    hiss = bp(wn, 3000, 8000) * 0.35 * (u > .6) * (u - .6) * 2.5   # kasure: dry bristles at end
    env = np.sin(np.pi * np.clip(t / (d + .06), 0, 1)) ** .6 * (1 - .4 * u)
    touch = np.exp(-t / .012) * bp(rg.normal(0, 1, n), 120, 900) * 1.4   # brush landing
    return (body + hiss) * env * 0.22 * size + touch * 0.18 * size
def pen(d, nch):
    # pencil-ish scratch, one micro-stroke cluster per character
    n = int(d * SR) + int(.05 * SR); s = np.zeros(n); per = d / max(nch, 1)
    for k in range(nch):
        for j in range(rg.integers(2, 4)):
            t0 = k * per + rg.uniform(0, per * .6); ln = rg.uniform(.025, .06); m = int(ln * SR); i = int(t0 * SR)
            if i + m >= n: continue
            e = np.sin(np.pi * np.linspace(0, 1, m)) ** 1.5
            s[i:i + m] += bp(rg.normal(0, 1, m), rg.uniform(1800, 2600), rg.uniform(5000, 7500)) * e * rg.uniform(.5, 1)
    return s * 0.13
for e in EV:
    pan = float(np.clip(e['x'], -1, 1)) * .5
    if e['kind'] == 'brush': place(brush(e['d'], float(np.clip(0.6 + e['w'] * 8, .6, 1.2))), e['t'], pan)
    elif e['kind'] == 'pen': place(pen(e['d'], int(e['L'])), e['t'], pan * .4)
    else: place(pen(e['d'], int(e['L'])) * 1.3, e['t'], pan); place(brush(e['d'], .5) * .5, e['t'], pan)
# soft paper slide at scene changes
for s in TL['scenes'][1:]:
    n = int(.5 * SR); t = np.arange(n) / SR; env = np.sin(np.pi * t / .5) ** 2
    place(bp(rg.normal(0, 1, n), 250, 1800) * env * .05, s['start'] - .2, 0)
# tiny room reverb
from scipy.signal import fftconvolve
ir = rg.normal(0, 1, int(.6 * SR)) * np.exp(-np.arange(int(.6 * SR)) / SR / .12); ir = bp(ir, 200, 6000) * .05; ir[0] = 1
L = fftconvolve(L, ir)[:N]; R = fftconvolve(R, ir)[:N]
st = np.stack([L, R], 1)[:int(DUR * SR)]; st /= np.abs(st).max() * 1.12
sf.write(OUT + '/audio.wav', st.astype(np.float32), SR)
print('ok', len(EV))
