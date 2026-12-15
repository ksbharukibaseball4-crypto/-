"""Extra SFX + soft ambient pad for this video (written into public/sfx)."""
import os, sys, numpy as np, soundfile as sf
sys.path.insert(0, "/home/user/-/.claude/skills/kinyu-kaisetsu-douga/scripts")
import sfx, sfx_more as m
SR = sfx.SR
D = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "public/sfx")
w = lambda n, x: sf.write(f"{D}/{n}.wav", np.asarray(x, np.float32), SR)
w("lamp", np.concatenate([m.click(3), np.zeros(int(.01*SR))]) * 1.0)
w("kalimba", m.kalimba(880))
w("kalimba_lo", m.kalimba(659))
w("glass", m.glass())
w("swoop_up", m.swoop_up()); w("swoop_down", m.swoop_down())
w("pop", m.pop(620)); w("pop_hi", m.pop(900))
w("drip", sfx.bubble(520))
w("tick_roll", m.tick_roll(12))
w("heartbeat", m.heartbeat())
w("soft_error", m.soft_error()); w("success", m.success())
# ambient pad: slow evolving minor-ish chord with gentle tremolo, 70 s
dur = 70; t = np.arange(int(dur*SR))/SR
chords = [(220.0, 261.63, 329.63, 392.0), (174.61, 220.0, 261.63, 329.63), (196.0, 246.94, 293.66, 392.0), (164.81, 220.0, 261.63, 329.63)]
seg = 8.0; pad = np.zeros_like(t)
for i in range(int(dur/seg)+1):
    c = chords[i % 4]; s0 = i*seg
    env = np.clip((t-s0)/2.5, 0, 1) * np.clip((s0+seg+2.5-t)/2.5, 0, 1)
    for k, f in enumerate(c):
        pad += env * (np.sin(2*np.pi*f*t + k) + 0.3*np.sin(2*np.pi*2*f*t)) * (0.6 if k == 0 else 0.35)
pad *= 1 + 0.15*np.sin(2*np.pi*0.2*t)
pad = m._lp(pad.astype(np.float64), 1400)
pad = pad/np.abs(pad).max()*0.5
fade = np.clip(t/3, 0, 1)*np.clip((dur-t)/4, 0, 1)
sf.write(f"{D}/pad.wav", (pad*fade).astype(np.float32), SR)
print("ok")
