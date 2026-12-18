"""Soft low tones: one at each real Earth-Venus closest approach, a warm low chord when the pentagram draws."""
import numpy as np, wave, subprocess, ast
SR, DUR = 48000, 20.5
ev = [6.0, 7.967, 9.922, 11.877, 13.832, 15.978]   # from `python3 render.py events`
t = np.arange(int(SR * DUR)) / SR; out = np.zeros_like(t)
def tone(t0, f0, amp, decay=4.0):
    tt = t - t0; m = tt >= 0; x = tt[m]
    env = np.minimum(1, x / 0.06) ** 2 * np.exp(-x / decay)
    s = np.zeros_like(x)
    for h, a, dk in ((1, 1.0, 1.0), (2, 0.45, 0.6), (3, 0.12, 0.35), (1.003, 0.5, 1.0)):
        s += a * np.sin(2 * np.pi * f0 * h * x) * np.exp(-x / (decay * dk))
    out[m] += amp * env * s
notes = [73.42, 82.41, 92.50, 110.0, 123.47, 146.83]   # D2 E2 F#2 A2 B2 D3 (low, D pentatonic)
for e, n in zip(ev, notes): tone(e, n, 0.5)
for n in (73.42, 110.0, 146.83, 185.0): tone(16.3, n, 0.22, 5.0)   # pentagram chord
tone(19.0, 55.0 * 2, 0.18, 4.0)                                     # spiral completes
out *= np.minimum(1, (DUR - t) / 0.8)
out = (out / np.abs(out).max() * 0.8 * 32767).astype(np.int16)
with wave.open('../../out/venus/venus.wav', 'wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes(out.tobytes())
