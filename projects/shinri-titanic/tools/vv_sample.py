"""Voice samples: VOICEVOX + parameter tuning + light post-processing to sound less synthetic."""
import json, urllib.request, urllib.parse, subprocess, os, sys
B = "http://127.0.0.1:50021"
SENTS = ["1912年4月14日、深夜。", "タイタニック号が、氷山にぶつかった。", "船は、沈み始めていた。", "それなのに、慌てる人は、ほとんどいなかった。"]
GAPS = [0.35, 0.7, 0.45, 0]
V = {"A_青山龍星しっとり": (84, -0.03), "B_麒ヶ島宗麟": (53, 0.0), "C_雀松朱司": (52, -0.02), "D_玄野武宏": (11, -0.05)}
OUT = sys.argv[1]
def synth(t, sid, pitch):
    q = json.load(urllib.request.urlopen(urllib.request.Request(f"{B}/audio_query?" + urllib.parse.urlencode({"text": t, "speaker": sid}), method="POST")))
    q.update(speedScale=0.9, pitchScale=pitch, intonationScale=0.85, prePhonemeLength=0.05, postPhonemeLength=0.05, outputSamplingRate=48000)
    for ph in q["accent_phrases"]:
        if ph.get("pause_mora"): ph["pause_mora"]["vowel_length"] = max(ph["pause_mora"]["vowel_length"], 0.32)
    return urllib.request.urlopen(urllib.request.Request(f"{B}/synthesis?speaker={sid}", data=json.dumps(q).encode(), headers={"Content-Type": "application/json"})).read()
FX = "highpass=f=70,equalizer=f=140:t=q:w=1:g=2.5,equalizer=f=3200:t=q:w=1.5:g=-1.5,highshelf=f=7500:g=-3,aecho=0.8:0.5:28|47:0.10|0.06,loudnorm=I=-16:TP=-1.5"
for name, (sid, pitch) in V.items():
    parts = []
    for i, s in enumerate(SENTS):
        p = f"/tmp/claude-0/s/852838523886/scratchpad/s{i}.wav"; open(p, "wb").write(synth(s, sid, pitch)); parts.append((p, GAPS[i]))
    inputs, filt = [], []
    for k, (p, g) in enumerate(parts):
        inputs += ["-i", p]; filt.append(f"[{k}]apad=pad_dur={g}[a{k}]")
    fc = ";".join(filt) + ";" + "".join(f"[a{k}]" for k in range(len(parts))) + f"concat=n={len(parts)}:v=0:a=1,adelay=300,{FX}"
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", *inputs, "-filter_complex", fc, "-ar", "48000", "-b:a", "160k", f"{OUT}/{name}.mp3"], check=True)
    print(name)
