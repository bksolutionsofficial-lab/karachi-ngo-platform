#!/usr/bin/env python3
"""
FACT PULSE — Audio build for "The Dyatlov Pass Mystery"
Builds: narration timeline (trimmed, gap-controlled), synthesized cinematic score,
SFX hits, ducked mix, and the standalone voiceover deliverable.
"""
import json, os, subprocess, struct, wave
import numpy as np

SR = 48000
BASE = os.path.dirname(os.path.abspath(__file__))
AUD = os.path.join(BASE, "..", "audio")
FF = __import__("imageio_ffmpeg").get_ffmpeg_exe()

# ---------------------------------------------------------------- narration
SEGMENTS = [f"seg{i:02d}" for i in range(1, 11)]
# gap (seconds) inserted AFTER each segment
GAPS = [0.34, 0.30, 0.32, 0.30, 0.34, 0.32, 0.36, 0.32, 0.40, 0.0]
# segments where the score should swell/drop for a breath
BREAKS = {2, 4, 6, 8}


def run(cmd):
    p = subprocess.run(cmd, capture_output=True, text=True)
    if p.returncode != 0:
        raise RuntimeError(" ".join(cmd) + "\n" + p.stderr[-3000:])
    return p


def wav_read(path):
    with wave.open(path, "rb") as w:
        n, ch, sw = w.getnframes(), w.getnchannels(), w.getsampwidth()
        raw = w.readframes(n)
    assert sw == 2, sw
    a = np.frombuffer(raw, dtype="<i2").astype(np.float64) / 32768.0
    if ch > 1:
        a = a.reshape(-1, ch).mean(axis=1)
    return a


def wav_write(path, data, ch=2):
    data = np.clip(data, -1.0, 1.0)
    pcm = (data * 32767.0).astype("<i2")
    with wave.open(path, "wb") as w:
        w.setnchannels(ch)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(pcm.tobytes())


def trim_edges(a, thresh=0.012, pad_head=0.05, pad_tail=0.12):
    env = np.abs(a)
    win = int(SR * 0.02)
    k = np.ones(win) / win
    e = np.convolve(env, k, mode="same")
    idx = np.where(e > thresh)[0]
    if len(idx) == 0:
        return a
    s = max(0, idx[0] - int(pad_head * SR))
    t = min(len(a), idx[-1] + int(pad_tail * SR))
    return a[s:t]


print("== decoding narration segments")
nar = []
for s in SEGMENTS:
    mp3 = os.path.join(AUD, s + ".mp3")
    wv = os.path.join(AUD, s + "_48k.wav")
    run([FF, "-hide_banner", "-loglevel", "error", "-y", "-i", mp3,
         "-af", "atempo=1.13", "-ac", "1", "-ar", str(SR), "-c:a", "pcm_s16le", wv])
    a = trim_edges(wav_read(wv))
    # gentle high-pass to remove rumble, then presence lift
    a = np.asarray(a, dtype=np.float64)
    nar.append(a)
    print(f"   {s}: {len(a)/SR:6.2f}s")

# place on timeline
timeline = []
t = 0.9  # opening beat of score before first word
placements = []
for i, a in enumerate(nar):
    placements.append((t, a))
    timeline.append({"seg": i + 1, "start": round(t, 3), "end": round(t + len(a) / SR, 3)})
    t += len(a) / SR + GAPS[i]

VOICE_END = timeline[-1]["end"]
TOTAL = VOICE_END + 2.2
nsamp = int(TOTAL * SR)
voice = np.zeros(nsamp)
for start, a in placements:
    s = int(start * SR)
    voice[s:s + len(a)] += a

# normalise voice to a consistent broadcast level
peak = np.max(np.abs(voice))
voice = voice * (0.89 / peak)
rms = np.sqrt(np.mean(voice[voice != 0] ** 2))
print(f"== voice peak-normalised; rms {20*np.log10(rms):.1f} dBFS, end {VOICE_END:.2f}s")

# ---------------------------------------------------------------- score
print("== synthesising score")
rng = np.random.default_rng(1959)
N = nsamp
tt = np.arange(N) / SR


def env_ad(n, atk, dec, sus=0.0, rel=0.5):
    a = int(atk * SR); d = int(dec * SR); r = int(rel * SR)
    e = np.ones(n) * sus
    a = min(a, n); e[:a] = np.linspace(0, 1, a)
    if d < n - a:
        e[a:a + d] = np.linspace(1, sus, d)
    tail = min(r, n)
    e[n - tail:] *= np.linspace(1, 0, tail)
    return e


def note(freq, dur, amp=0.2, detune=0.0, harmonics=(1.0, 0.4, 0.18, 0.08), decay=1.0):
    n = int(dur * SR)
    t = np.arange(n) / SR
    out = np.zeros(n)
    for i, h in enumerate(harmonics):
        f = freq * (i + 1) * (1 + detune)
        out += h * np.sin(2 * np.pi * f * t + rng.uniform(0, 6.28))
    out /= sum(harmonics)
    e = np.exp(-t * (1.6 / decay))
    a = int(min(0.03 * SR, n))
    e[:a] *= np.linspace(0, 1, a)
    return out * e * amp


def drone(freq, amp=0.1, wobble=0.07, seg_dur=None):
    out = np.zeros(N)
    for det in (-0.004, 0.0, 0.005):
        out += np.sin(2 * np.pi * freq * (1 + det) * tt + rng.uniform(0, 6.28))
    out /= 3
    # slow amplitude breathing
    lfo = 1.0 + wobble * np.sin(2 * np.pi * 0.045 * tt + rng.uniform(0, 6.28))
    return out * lfo * amp


score = np.zeros(N)
# --- foundation: low D minor drone bed with slow filter-ish shaping
D1, A1, D2, F2, A2, C3, D3 = 36.71, 55.0, 73.42, 87.31, 110.0, 130.81, 146.83
bed = (drone(D2, 0.115) + drone(A2, 0.075) + drone(D3, 0.032, 0.11) + drone(F2, 0.030, 0.09))
# global shape: build through first half, breathe at the science, resolve at the end
shape = np.interp(tt,
                  [0, 12, 26, 40, 55, 70, 88, 104, 112, VOICE_END, TOTAL],
                  [0.0, 0.55, 0.75, 0.85, 0.8, 0.95, 0.72, 1.0, 0.85, 0.5, 0.0])
score += bed * shape

# --- wind layer: filtered noise, slowly moving
noise = rng.normal(0, 1, N)
spec = np.fft.rfft(noise)
freqs = np.fft.rfftfreq(N, 1 / SR)
bp = np.exp(-((np.log(np.maximum(freqs, 1)) - np.log(520)) ** 2) / (2 * 0.55 ** 2))
wind = np.fft.irfft(spec * bp, N)
wind /= np.max(np.abs(wind)) + 1e-9
wind *= 0.075 * np.interp(tt, [0, 8, 30, 60, 95, 108, VOICE_END, TOTAL],
                          [0, 0.7, 1.0, 0.75, 1.0, 0.6, 0.3, 0])
score += wind

# --- sparse "memory" motif: D minor pentatonic, widely spaced
motif = [D3, F2 * 2, A2 * 2, C3 * 2, D3 * 2, A2, F2 * 2]
times = [2.0, 9.5, 15.0, 21.5, 27.0, 34.0, 41.0, 47.5, 54.0, 61.0, 67.0,
         74.0, 81.0, 88.5, 96.0, 103.0, 108.5]
gains = [0.16, 0.13, 0.15, 0.12, 0.16, 0.12, 0.15, 0.12, 0.14, 0.12, 0.16,
         0.13, 0.15, 0.14, 0.17, 0.15, 0.13]
for k, (tm, f, g) in enumerate(zip(times, (motif * 3)[:len(times)], gains)):
    if tm >= TOTAL - 1:
        continue
    dur = min(7.0, TOTAL - tm)
    n = note(f, dur, amp=g, harmonics=(1.0, 0.28, 0.10, 0.04), decay=2.4)
    s = int(tm * SR)
    e = min(s + len(n), N)
    score[s:e] += n[:e - s] * (1.0 if k % 2 == 0 else 0.75)

# --- tension pulses in the investigative middle
for tm in np.arange(46.0, 92.0, 4.0):
    dur = 1.6
    n = int(dur * SR)
    t = np.arange(n) / SR
    sweep = np.sin(2 * np.pi * (58 - 22 * t) * t)
    e = np.exp(-t * 3.2)
    s = int(tm * SR)
    if s + n < N:
        score[s:s + n] += sweep * e * 0.10

# --- resolve: soft D major-ish colour at the end
for tm, f in [(VOICE_END - 7.0, D2), (VOICE_END - 7.0, F2 * 2), (VOICE_END - 7.0, A2 * 2.02)]:
    n = note(f, 9.0, amp=0.11, harmonics=(1.0, 0.3, 0.12), decay=3.0)
    s = int(tm * SR)
    e = min(s + len(n), N)
    score[s:e] += n[:e - s]


# --- synthetic reverb (exponentially decaying noise IR)
def make_ir(dur=2.6, decay=0.85, seed=7):
    r2 = np.random.default_rng(seed)
    n = int(dur * SR)
    t = np.arange(n) / SR
    ir = r2.normal(0, 1, n) * np.exp(-t / (decay * 0.6))
    ir[:int(0.012 * SR)] *= np.linspace(0, 1, int(0.012 * SR))
    ir /= np.sqrt(np.sum(ir ** 2))
    return ir


def convolve(a, ir):
    L = 1 << int(np.ceil(np.log2(len(a) + len(ir))))
    y = np.fft.irfft(np.fft.rfft(a, L) * np.fft.rfft(ir, L), L)[:len(a)]
    return y


IR = make_ir()
wet = convolve(score, IR)
score = score * 0.62 + wet * 0.55

# ---------------------------------------------------------------- SFX
print("== synthesising SFX")
sfx = np.zeros(N)


def boom(t0, amp=0.5, f0=68, f1=30, dur=2.4):
    n = int(dur * SR)
    t = np.arange(n) / SR
    f = f0 * np.exp(np.log(f1 / f0) * (t / dur))
    body = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 1.5)
    burst = rng.normal(0, 1, n) * np.exp(-t * 22) * 0.5
    x = (body + burst) * amp
    s = int(t0 * SR)
    e = min(s + n, N)
    sfx[s:e] += x[:e - s]


def whoosh(t0, dur=1.1, amp=0.16, f_lo=250, f_hi=1400):
    """Band-passed noise swell with a rising pitch centre, done block-wise."""
    n = int(dur * SR)
    x = rng.normal(0, 1, n)
    blocks = 12
    bs = n // blocks
    y = np.zeros(n)
    for b in range(blocks):
        s0, s1 = b * bs, (b + 1) * bs if b < blocks - 1 else n
        seg = x[s0:s1]
        m = len(seg)
        sp = np.fft.rfft(seg)
        fr = np.fft.rfftfreq(m, 1 / SR)
        c = f_lo + (f_hi - f_lo) * (b / (blocks - 1)) ** 1.5
        bw = c * 0.55
        k = np.exp(-((fr - c) ** 2) / (2 * bw ** 2))
        y[s0:s1] = np.fft.irfft(sp * k, m)
    y /= np.max(np.abs(y)) + 1e-9
    env = np.sin(np.linspace(0, np.pi, n)) ** 1.6
    s = int(t0 * SR)
    e = min(s + n, N)
    sfx[s:e] += (y * env * amp)[:e - s]


def riser(t0, dur=2.2, amp=0.13):
    n = int(dur * SR)
    t = np.arange(n) / SR
    x = rng.normal(0, 1, n)
    sp = np.fft.rfft(x)
    fr = np.fft.rfftfreq(n, 1 / SR)
    b = np.exp(-((fr - 1800.0) ** 2) / (2 * 900.0 ** 2))
    y = np.fft.irfft(sp * b, n)
    y /= np.max(np.abs(y)) + 1e-9
    env = (t / dur) ** 2.2
    s = int(t0 * SR)
    e = min(s + n, N)
    sfx[s:e] += (y * env * amp)[:e - s]


# hit on the opening revelation, on "Murdon ka Pahaar", on the injuries, on the science
boom(0.35, 0.60, 70, 28, 3.0)
whoosh(0.6, 1.4, 0.13)
let = {d["seg"]: d["start"] for d in timeline}
boom(let[4] - 0.15, 0.40, 62, 26, 2.6)      # "Murdon ka Pahaar"
boom(let[6] - 0.10, 0.42, 58, 24, 2.8)      # the injuries
riser(let[7] - 1.6, 1.9, 0.11)              # into the investigation
whoosh(let[8] - 0.05, 1.5, 0.12, 300, 2200) # the science
boom(let[9] - 0.05, 0.34, 66, 30, 2.6)      # the slab
boom(let[10] - 0.05, 0.30, 50, 26, 3.4)     # closing

sfx_wet = convolve(sfx, IR)
sfx = sfx * 0.75 + sfx_wet * 0.5

# ---------------------------------------------------------------- mix
print("== mixing")
voice_st = np.stack([voice, voice], axis=1)
score_st = np.stack([score, score * 0.96], axis=1)   # slight width
sfx_st = np.stack([sfx, np.roll(sfx, 240)], axis=1)

# duck music under narration
def envelope(a, atk=0.03, rel=0.45):
    e = np.abs(a)
    win = int(SR * 0.03)
    e = np.convolve(e, np.ones(win) / win, mode="same")
    out = np.empty_like(e)
    ga = np.exp(-1 / (atk * SR))
    gr = np.exp(-1 / (rel * SR))
    prev = 0.0
    for i in range(0, len(e), 1):
        c = e[i]
        prev = ga * prev + (1 - ga) * c if c > prev else gr * prev + (1 - gr) * c
        out[i] = prev
    return out


duck_env = envelope(voice, 0.02, 0.30)
duck_env = np.clip(duck_env / (np.max(duck_env) + 1e-9), 0, 1)
duck_gain = 1.0 - 0.62 * duck_env          # ~8.4 dB reduction while speaking

music = score_st * duck_gain[:, None] * 0.55    # score sits clearly below the voice
sfxm = sfx_st * (1.0 - 0.35 * duck_env)[:, None] * 0.62

mix = voice_st * 1.0 + music + sfxm

# fade in/out
fi = int(1.2 * SR)
mix[:fi] *= np.linspace(0, 1, fi)[:, None]
fo = int(2.0 * SR)
mix[-fo:] *= np.linspace(1, 0, fo)[:, None]

# soft limiter
pk = np.max(np.abs(mix))
if pk > 0.97:
    mix = np.tanh(mix / pk * 1.25) * 0.94
mix += rng.normal(0, 0.00006, mix.shape)  # dither

mix_path = os.path.join(AUD, "final_mix_48k.wav")
wav_write(mix_path, mix)
print(f"   mix peak {np.max(np.abs(mix)):.3f}  len {len(mix)/SR:.2f}s")

# measured loudness
p = subprocess.run([FF, "-hide_banner", "-i", mix_path, "-af", "loudnorm=print_format=json",
                    "-f", "null", "-"], capture_output=True, text=True)
try:
    j = json.loads(p.stderr[p.stderr.rindex("{"):p.stderr.rindex("}") + 1])
    print(f"   integrated {j['input_i']} LUFS, true peak {j['input_tp']} dBTP, LRA {j['input_lra']}")
except Exception:
    j = {}

# ---------------------------------------------------------------- deliverables
# 1) clean standalone voiceover (voice only, +2 dB presence, no music)
vo = voice.copy()
vo = vo * (0.95 / (np.max(np.abs(vo)) + 1e-9))
vo_st = np.stack([vo, vo], axis=1)
vo_path = os.path.join(AUD, "voiceover_only.wav")
wav_write(vo_path, vo_st)
run([FF, "-hide_banner", "-loglevel", "error", "-y", "-i", vo_path,
     "-af", "highpass=f=75,equalizer=f=220:t=q:w=1.0:g=-1.5,equalizer=f=3200:t=q:w=1.4:g=+2.0,"
            "acompressor=threshold=0.16:ratio=2.6:attack=8:release=180,"
            "loudnorm=I=-16:TP=-1.5:LRA=9",
     "-c:a", "libmp3lame", "-b:a", "192k",
     os.path.join(BASE, "..", "deliverables", "Final_Voiceover.mp3")])

# 2) final AAC for muxing
mux_aac = os.path.join(AUD, "final_mix.m4a")
run([FF, "-hide_banner", "-loglevel", "error", "-y", "-i", mix_path,
     "-af", "loudnorm=I=-14:TP=-1.0:LRA=11", "-c:a", "aac", "-b:a", "256k", "-ar", "48000", mux_aac])

timing = {"total": round(TOTAL, 3), "voice_end": round(VOICE_END, 3),
          "segments": timeline, "mix_duration": round(len(mix) / SR, 3)}
with open(os.path.join(BASE, "timing.json"), "w") as f:
    json.dump(timing, f, indent=2)
print(json.dumps(timing, indent=2))
print("done")
