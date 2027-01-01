"""Extract frame-centred music features. Requires ffmpeg, ffprobe and numpy."""
import json
from pathlib import Path
from subprocess import check_output
import numpy as np

root = Path(__file__).resolve().parents[1]
track = str(root / "audio.mp3")
duration = float(check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration",
                               "-of", "csv=p=0", track]))
sr, fps, nfft = 48000, 60, 4096
hop = sr // fps
pcm = np.frombuffer(check_output(["ffmpeg", "-v", "error", "-i", track, "-ac", "1",
                                  "-ar", str(sr), "-f", "f32le", "-"]), dtype="<f4")
count = int(np.ceil(duration * fps))
samples = np.pad(pcm, (nfft//2, nfft + max(0, count * hop - len(pcm))))
frames = np.lib.stride_tricks.sliding_window_view(samples, nfft)[::hop][:count]
window = np.hanning(nfft)
freqs = np.fft.rfftfreq(nfft, 1/sr)
bands = [(28, 180), (180, 3400), (3400, 15000)]
masks = [(freqs >= a) & (freqs < b) for a, b in bands]
out = np.zeros((count, 5))
prev = np.zeros(len(freqs))
for start in range(0, count, 240):
    block = frames[start:start+240]
    spectrum = abs(np.fft.rfft(block * window))
    data = out[start:start+len(block)]
    data[:, 0] = np.sqrt((block ** 2).mean(axis=1))
    for bi, mask in enumerate(masks, 1):
        data[:, bi] = np.sqrt((spectrum[:, mask] ** 2).mean(axis=1))
    logs = np.log1p(spectrum * 3)
    data[:, 4] = np.maximum(0, np.diff(logs, axis=0, prepend=prev[None])).mean(axis=1)
    prev = logs[-1]

flux = out[:, 4]
out[:, 4] = np.maximum(0, flux - 1.16*np.convolve(flux, np.ones(23)/23, 'same'))
out = np.clip(out / np.quantile(out, .994, axis=0), 0, 1)
out[:, :4] **= 0.7
for i in range(1, count):
    out[i, :4] = np.maximum(out[i, :4], out[i-1, :4] * .903)
    out[i, 4] = max(out[i, 4], out[i-1, 4] * .82)
target = root / "src/data/audioEnvelope.json"
target.parent.mkdir(exist_ok=True, parents=True)
target.write_text(json.dumps(dict(duration=duration, fps=fps,
    bands=["rms", "bass", "vocal", "chime", "onset"],
    samples=np.rint(out*65535).astype(int).tolist()), separators=(',', ':')))
print(f"{duration}s, {count} frames @ {fps}Hz. First RMS > 0.01 at {np.argmax(out[:,0] > .01)/fps:.3f}s")
