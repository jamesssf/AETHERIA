# Renders the focus music to a seamless loop (same piece the game used to synthesize live).
import numpy as np, wave, sys
SR = 32000; CH = 11.0; CYCLES = 4
CHORDS = [[45, 57, 60, 64, 67, 71], [41, 57, 60, 64, 65, 69], [48, 55, 59, 62, 64, 67], [43, 55, 59, 62, 64, 69]]
PENTA = [69, 72, 74, 76, 79, 81, 84]
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
L = CH * len(CHORDS) * CYCLES; N = int(L * SR); TAIL = int(20 * SR)
out = np.zeros(N + TAIL)
rng = np.random.default_rng(7)
def tri(f, t, det):
    ph = (f * 2 ** (det / 1200) * t) % 1.0
    return 4 * np.abs(ph - 0.5) - 1
for c in range(len(CHORDS) * CYCLES):
    t0 = c * CH; dur = CH + 5; n0 = int(t0 * SR); n = int(dur * SR)
    t = np.arange(n) / SR
    env = np.minimum(1, t / 3.5) * np.clip((dur - t) / 5, 0, 1)
    for k, m in enumerate(CHORDS[c % len(CHORDS)]):
        f = hz(m)
        if k == 0: sig = 0.11 * np.sin(2 * np.pi * f * t)
        else: sig = 0.055 * 0.5 * (tri(f, t, -5) + tri(f, t, 5))
        out[n0:n0 + n] += sig * env
# plucks
t = 4.0
while t < L:
    m = PENTA[rng.integers(len(PENTA))]; n = int(2.7 * SR); tt = np.arange(n) / SR; n0 = int(t * SR)
    env = np.minimum(1, tt / 0.02) * np.exp(-tt * 2.9)
    out[n0:n0 + n] += 0.05 * env * np.sin(2 * np.pi * hz(m) * tt)
    t += 1.8 + rng.random() * 3.2
# delay (0.46 s, feedback 0.38, wet 0.32), applied to the whole mix
D = int(0.46 * SR); y = out.copy()
for s in range(D, len(y), D):
    e = min(s + D, len(y)); y[s:e] += 0.38 * y[s - D:e - D]
mix = out + 0.32 * (y - out) / 0.38 * 0.38
# gentle lowpass ~1400 Hz (one-pole, run twice)
a = np.exp(-2 * np.pi * 1400 / SR)
from scipy.signal import lfilter
mix = lfilter([1 - a], [1, -a], lfilter([1 - a], [1, -a], mix))
# fold the tail into the start for a seamless loop
loop = mix[:N].copy(); loop[:TAIL] += mix[N:N + TAIL]
loop = loop / np.max(np.abs(loop)) * 0.7
pcm = (loop * 32767).astype(np.int16)
with wave.open(sys.argv[1], 'wb') as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())
print('seconds', N / SR)
