"""Beat grid of the music track -> beats.json, plus a waveform picture with the marks (raw/waveform.png)."""
import array, json, math, subprocess, sys

TRACK = sys.argv[1]  # run in the film's folder: python3 ../../engine/beats.py music/<track>.mp3
R = 200          # envelope samples per second
BARS = 32        # bars drawn (4 rows of 8)
ROW_W, ROW_H = 1920, 240


def envelope(filt, seconds=110):
    cmd = ["ffmpeg", "-v", "error", "-i", TRACK, "-t", str(seconds), "-ac", "1",
           "-af", filt + ",aeval=abs(val(0)),lowpass=f=25", "-ar", str(R), "-f", "f32le", "-"]
    return array.array("f", subprocess.run(cmd, capture_output=True, check=True).stdout)


def onsets(env):
    return [max(env[i] - env[i - 2], 0) for i in range(2, len(env))]


def comb(flux, lo, hi, step):
    best = (0.0, 0.0, 0.0)
    t = lo
    while t <= hi:
        per = 60 * R / t
        for p in range(32):
            ph = per * p / 32
            n = int((len(flux) - ph) / per)
            s = sum(flux[int(ph + per * k)] for k in range(n)) / n
            if s > best[0]:
                best = (s, t, ph / R)
        t += step
    return best


low = onsets(envelope("lowpass=f=150"))
_, coarse, _ = comb(low, 70, 180, 0.1)
_, bpm, phase = comb(low, coarse - 0.3, coarse + 0.3, 0.01)
beat = 60 / bpm
bar = 4 * beat
assert 60 <= bpm <= 200, bpm

# Video time 0 = the first bar line at or after the music starts (skips the silent lead-in).
full = envelope("anull")
peak = max(full)
music_start = next(i for i, v in enumerate(full) if v > peak * 0.1) / R
start = phase + bar * math.ceil((music_start - phase) / bar - 0.25)

# Accents: the strongest onsets of the full mix, as video times.
flux = onsets(full)
mean = sum(flux) / len(flux)
accents = []
for i in range(2, len(flux) - 2):
    t = i / R - start
    if 0 <= t < BARS * bar and flux[i] > 6 * mean and flux[i] == max(flux[i - 20:i + 21]):
        accents.append({"t": round(t, 3), "strength": round(flux[i] / mean, 1),
                        "offBeatMs": round((t / beat - round(t / beat)) * beat * 1000)})

levels = []
for b in range(BARS):
    a = int((start + b * bar) * R)
    seg = full[a:a + int(bar * R)]
    levels.append(round(20 * math.log10(sum(seg) / len(seg) + 1e-9), 1))

out = {"track": TRACK.split("/")[-1], "bpm": round(bpm, 2), "beat": round(beat, 4), "bar": round(bar, 4),
       "trackStart": round(start, 3), "barLevelDb": levels, "accents": accents}
json.dump(out, open("beats.json", "w"), indent=1)
on = [a for a in accents if abs(a["offBeatMs"]) <= 40]
print(json.dumps({k: out[k] for k in ("bpm", "beat", "bar", "trackStart")}))
print("accents: %d, on a beat (within 40 ms): %d" % (len(accents), len(on)))
print("level per bar (dB):", levels)

# Picture: 4 rows of 8 bars. Grey = beat, red = bar line (numbered), orange = measured accent.
rows = BARS // 8
row_s = 8 * bar
inputs, chains = [], []
for r in range(rows):
    inputs += ["-ss", "%.3f" % (start + r * row_s), "-t", "%.3f" % row_s, "-i", TRACK]
    f = "[%d:a]showwavespic=s=%dx%d:colors=0x465fff[w%d];color=white:s=%dx%d[b%d];[b%d][w%d]overlay" % (
        r, ROW_W, ROW_H, r, ROW_W, ROW_H, r, r, r)
    for k in range(32):
        x = int(k * beat / row_s * ROW_W)
        if k % 4 == 0:
            f += ",drawbox=x=%d:y=0:w=3:h=%d:color=red:t=fill" % (x, ROW_H)
        else:
            f += ",drawbox=x=%d:y=0:w=1:h=%d:color=gray@0.7:t=fill" % (x, ROW_H)
    for a in accents:
        if r * row_s <= a["t"] < (r + 1) * row_s:
            x = int((a["t"] - r * row_s) / row_s * ROW_W)
            f += ",drawbox=x=%d:y=%d:w=3:h=30:color=orange:t=fill" % (x, ROW_H - 30)
    chains.append(f + "[r%d]" % r)
graph = ";".join(chains) + ";" + "".join("[r%d]" % r for r in range(rows)) + "vstack=inputs=%d" % rows
subprocess.run(["ffmpeg", "-v", "error", "-y", *inputs, "-filter_complex", graph, "-frames:v", "1",
                "raw/waveform.png"], check=True)
# shortcut: this ffmpeg has no drawtext, so the bar labels sit in an HTML page over the picture.
labels = "".join('<b style="position:absolute;left:%.2f%%;top:%dpx">bar %d &middot; %.1fs</b>' % (
    (b % 8) * 12.5 + 0.3, (b // 8) * ROW_H + 4, b + 1, b * bar) for b in range(BARS))
open("raw/waveform.html", "w").write(
    '<body style="margin:0;font:14px sans-serif;color:red"><div style="position:relative;width:%dpx">'
    '<img src="waveform.png">%s</div><p style="color:#333;padding:8px">Red = bar line, grey = beat, '
    'orange = measured accent. %s bpm, video starts at %.2fs of the track.</p>' % (ROW_W, labels, out["bpm"], start))
print("raw/waveform.html")
