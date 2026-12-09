# Eigene Musik für die Werbe-Videos (frei von Rechten Dritter): 128 BPM, Am–F–C–G, mit Spannungsaufbau am Anfang
# und Schlussakkord. python3 music.py <bars> <out.wav>   (8 Takte = 15 s, 16 Takte = 30 s)
import sys, numpy as np, wave
from scipy.signal import butter, lfilter
SR = 48000; BPM = 128; BEAT = 60 / BPM; BAR = 4 * BEAT
bars = int(sys.argv[1]); out = sys.argv[2]
N = int(round(bars * BAR * SR)); L = np.zeros(N); R = np.zeros(N); DL = np.zeros(N); DR = np.zeros(N)   # Musik (pumpt) / Schlagzeug (pumpt nicht)
rng = np.random.default_rng(7)
def add(sig, t0, gain=1.0, pan=0.0, drum=False):
    i = int(round(t0 * SR));
    if i >= N: return
    s = sig[:max(0, N - i)] * gain; a, b = (DL, DR) if drum else (L, R)
    a[i:i + len(s)] += s * (1 - max(0, pan)); b[i:i + len(s)] += s * (1 + min(0, pan))
def env(n, a=0.002, d=0.2):
    t = np.arange(n) / SR; e = np.minimum(1, t / a) * np.exp(-t / d); return e
def lp(x, f): b, a = butter(2, f / (SR / 2)); return lfilter(b, a, x)
def hp(x, f): b, a = butter(2, f / (SR / 2), 'high'); return lfilter(b, a, x)
def bp(x, f1, f2): b, a = butter(2, [f1 / (SR / 2), f2 / (SR / 2)], 'band'); return lfilter(b, a, x)
def saw(f, n, ph=0.0): t = np.arange(n) / SR; return 2 * ((t * f + ph) % 1) - 1
def sq(f, n): t = np.arange(n) / SR; return np.sign(np.sin(2 * np.pi * f * t))
def note(m): return 440 * 2 ** ((m - 69) / 12)
# Instrumente
def kick():
    n = int(.38 * SR); t = np.arange(n) / SR; f = 45 + 95 * np.exp(-t * 28); ph = 2 * np.pi * np.cumsum(f) / SR
    return np.sin(ph) * np.exp(-t * 9) * 1.0 + np.sin(ph * 2) * np.exp(-t * 40) * .15
def snare():
    n = int(.22 * SR); t = np.arange(n) / SR; nz = bp(rng.standard_normal(n), 900, 7000) * np.exp(-t * 16)
    return nz * .45 + np.sin(2 * np.pi * 190 * t) * np.exp(-t * 30) * .35
def hat(open_=False):
    n = int((.16 if open_ else .045) * SR); t = np.arange(n) / SR
    return hp(rng.standard_normal(n), 7000) * np.exp(-t * (14 if open_ else 70)) * .14
def boom():
    n = int(1.6 * SR); t = np.arange(n) / SR; f = 32 + 60 * np.exp(-t * 6)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 2.2) * .9 + lp(rng.standard_normal(n), 900) * np.exp(-t * 5) * .25
def riser(dur):
    n = int(dur * SR); t = np.arange(n) / SR; x = rng.standard_normal(n)
    out = np.zeros(n); seg = 2048
    for i in range(0, n, seg):
        f = 400 + 7000 * (i / n) ** 2; out[i:i + seg] = bp(x[i:i + seg], f * .7, min(f * 1.4, 20000))
    return out * (t / dur) ** 2 * .35
CH = [(57, [57, 60, 64]), (53, [53, 57, 60]), (48, [48, 52, 55]), (55, [55, 59, 62])]   # Am F C G (Grundton, Akkord)
# Pumpen nach jeder Kick (Sidechain-Gefühl)
pump = np.ones(N)
def duck(t0):
    i = int(t0 * SR); n = int(BEAT * SR); e = 1 - .65 * np.exp(-np.arange(n) / SR / .09)
    pump[i:i + n] = np.minimum(pump[i:i + n], e[:max(0, min(n, N - i))])
last = bars - 1
for b in range(bars):
    t0 = b * BAR; root, chord = CH[b % 4]
    intro = b == 0; outro = b == last
    if intro:
        add(riser(BAR), t0, 1.0, 0, True)
        # Pad schon leise im Intro
    if outro:
        add(boom(), t0, .9, 0, True); n = int(BAR * SR)
        for m in chord:   # Schlussakkord, lang ausklingend
            for d in (-.12, 0, .12): add(lp(saw(note(m + 12) * 2 ** (d / 12), n), 2600) * env(n, .01, .9) * .09, t0, 1, d * 3)
        add(lp(saw(note(root - 12), n), 400) * env(n, .01, .7) * .35, t0)
        continue
    for k in range(4):   # Viertel-Kick, Snare auf 2 und 4
        tb = t0 + k * BEAT
        if not intro: add(kick(), tb, .95, 0, True); duck(tb)
        if k in (1, 3) and not intro: add(snare(), tb, .8, .05, True)
        for e8 in range(2):
            add(hat(open_=e8 == 1 and not intro), tb + e8 * BEAT / 2, .9 if not intro else .5, .25, True)
    if b == 1: add(boom(), t0, .7, 0, True)   # Einschlag nach dem Spannungsaufbau
    # Bass: Achtel auf dem Grundton, Oktave auf der Zählzeit "und"
    if not intro:
        for e8 in range(8):
            m = root - 12 + (12 if e8 % 2 else 0); n = int(BEAT / 2 * SR * .9)
            add(lp(saw(note(m), n), 700) * env(n, .003, .16) * .42, t0 + e8 * BEAT / 2)
    # Flächen-Akkord (3 leicht verstimmte Sägezähne je Ton)
    n = int(BAR * SR)
    pad = np.zeros(n)
    for m in chord:
        for d in (-.1, 0, .1): pad += saw(note(m + 12) * 2 ** (d / 12), n, rng.random())
    pad = lp(pad, 1800 if not intro else 900) * env(n, .05, 3.0) * (.05 if not intro else .035)
    add(pad, t0)
    # Arpeggio-Melodie in Sechzehnteln ab Takt 2
    if b >= 2:
        pat = [0, 1, 2, 1, 0, 2, 1, 2, 0, 1, 2, 1, 2, 1, 0, 2]
        for s16 in range(16):
            m = chord[pat[s16]] + 24; n = int(BEAT / 4 * SR)
            add(lp(sq(note(m), n), 3800) * env(n, .002, .07) * .06, t0 + s16 * BEAT / 4, 1, .3 if s16 % 2 else -.3)
mix_l = L * pump + DL; mix_r = R * pump + DR
# Kick/Snare sollen nicht mitpumpen: Rhythmusspur getrennt ist hier vereinfacht – leichtes Anheben am Ende
st = np.stack([mix_l, mix_r], 1)
st = np.tanh(st * 1.6) / np.tanh(1.6)
fade = int(.05 * SR); st[:fade] *= np.linspace(0, 1, fade)[:, None]; st[-int(.6 * SR):] *= np.linspace(1, 0, int(.6 * SR))[:, None]
st = st / np.max(np.abs(st)) * 10 ** (-1 / 20)
with wave.open(out, 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((st * 32767).astype('<i2').tobytes())
print(out, round(N / SR, 2), 's')
