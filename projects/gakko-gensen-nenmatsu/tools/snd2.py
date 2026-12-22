"""Place real CC0 writing recordings on drawing events."""
import json, sys, numpy as np, soundfile as sf
from scipy.signal import fftconvolve, butter, sosfilt
OUT, SFX = sys.argv[1], sys.argv[2]; SR = 44100
TL = json.load(open(OUT + '/timeline.json')); DUR = TL['duration']; E = json.load(open(OUT + '/write_events.json'))
def load(n):
    x, sr = sf.read(f'{SFX}/{n}.wav', always_2d=True); x = x.mean(1) if x.shape[1] > 1 else x[:, 0]
    x = sosfilt(butter(2, 90, 'high', fs=SR, output='sos'), x)   # remove rumble
    return x / (np.abs(x).max() + 1e-9)
BANK = {'marker': [load('Thicc_Tip_Writing_1'), load('Thicc_Tip_Writing_2'), load('Thicc_Tip_Lines_2'), load('Thicc_Tip_Scribbles_1')],
        'pen': [load('Fine_Felt_Writing_1'), load('Fine_Felt_Writing_2'), load('Pen_Writing_1'), load('Pen_Writing_4')],
        'pencil': [load('Mech_Pencil_Lines_1'), load('Mech_Pencil_Writing_1')]}
def env(x, win=2048):
    e = np.sqrt(np.convolve(x ** 2, np.ones(win) / win, 'same')); return e
ENV = {k: [env(x) for x in v] for k, v in BANK.items()}
rg = np.random.default_rng(7)
N = int(DUR * SR) + SR; L = np.zeros(N); R = np.zeros(N)
def seg(kind, d):
    i = rg.integers(len(BANK[kind])); x, e = BANK[kind][i], ENV[kind][i]; n = max(int(d * SR), 2000)
    if n >= len(x) - 10: n = len(x) - 10
    # pick the start with most energy among random candidates
    cands = rg.integers(0, len(x) - n, 24); st = max(cands, key=lambda s: e[s:s + n].mean())
    y = x[st:st + n].copy(); f = min(int(.02 * SR), n // 4)
    y[:f] *= np.linspace(0, 1, f); y[-f * 2:] *= np.linspace(1, 0, f * 2); return y
def place(y, t, g, pan):
    i = int(t * SR); m = min(len(y), N - i)
    if m <= 0: return
    L[i:i + m] += y[:m] * g * np.sqrt((1 - pan) / 2); R[i:i + m] += y[:m] * g * np.sqrt((1 + pan) / 2)
for ev in E['ev']:
    if ev['kind'] == 'pen': place(seg('pen', ev['d']), ev['t'], 0.30, rg.uniform(-.15, .15))
    elif ev['kind'] == 'brushtext': place(seg('marker', ev['d']), ev['t'], 0.55, rg.uniform(-.25, .25))
    else:
        kind = 'pencil' if ev['w'] < 0.02 and ev['d'] < 0.2 else 'marker'
        place(seg(kind, ev['d'] + 0.05), ev['t'], 0.5 if kind == 'marker' else 0.35, rg.uniform(-.3, .3))
# opening: page laid down
pt = load('Page_Turn_1'); place(pt[:int(1.2 * SR)] * np.linspace(1, 0, int(1.2 * SR)), 0.0, 0.25, 0)
# small room
ir = rg.normal(0, 1, int(.4 * SR)) * np.exp(-np.arange(int(.4 * SR)) / SR / .07) * .03; ir[0] = 1
L = fftconvolve(L, ir)[:N]; R = fftconvolve(R, ir)[:N]
st = np.stack([L, R], 1)[:int(DUR * SR)]; st /= np.abs(st).max() * 1.1
sf.write(OUT + '/audio.wav', st.astype(np.float32), SR); print('ok', len(E['ev']))
