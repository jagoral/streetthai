"""Six levelled presses, one per second from 1 s, faded out by 60 ms. Usage: level.py <source.mp3> <peak dB> <out.mp3>"""
import array, math, subprocess, sys
source, peak, out = sys.argv[1], float(sys.argv[2]), sys.argv[3]
R = 48000
raw = subprocess.run(["ffmpeg", "-loglevel", "error", "-i", source, "-ac", "1", "-ar", str(R), "-f", "f32le", "-"], capture_output=True, check=True).stdout
x = array.array("f", raw)
fade = lambda i: 1.0 if i < 0.045 * R else 0.5 * (1 + math.cos(math.pi * (i - 0.045 * R) / (0.015 * R)))
takes = [[x[t * R + i] * fade(i) for i in range(int(0.06 * R))] for t in range(1, 7)]
rms = [math.sqrt(sum(v * v for v in t) / len(t)) for t in takes]
takes = [[v / r for v in t] for t, r in zip(takes, rms)]
top = max(abs(v) for t in takes for v in t)
gain = 10 ** (peak / 20) / top
y = array.array("f", bytes(4 * int(6.5 * R)))
for n, t in enumerate(takes, 1):
    for i, v in enumerate(t): y[n * R + i] = v * gain
subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-f", "f32le", "-ar", str(R), "-ac", "1", "-i", "-", "-map_metadata", "-1", "-metadata", "copyright=Copyright (c) 2026-present Josh Comeau, MIT License, github.com/joshwcomeau/button-sounds", "-fflags", "+bitexact", "-c:a", "libmp3lame", "-q:a", "4", out], input=y.tobytes(), check=True)
