"""Ayet ayet indirilen tilaveti ~30 dakikalık parçalarda birleştirir ve ayet zaman indeksini yazar.

Kullanım: python3 pack_audio.py META RAW_DIR OUT_DIR [BITRATE_K] [PART_MIN]

Ayetler (ve sûre başı besmeleleri) mushaf sırasıyla tek PCM akışında
birleştirilir; parça sınırları her zaman ayet sınırına denk gelir ve bir
parça birden çok sûre içerebilir. Her parça AAC-LC (MP4, faststart) olarak
kodlanır. `index.json`: her ayet için [parça no, başlangıç ms, bitiş ms
(-1: parçanın son ayeti)].
"""
import json
import subprocess
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

META, RAW, OUT = sys.argv[1], Path(sys.argv[2]), Path(sys.argv[3])
BR = int(sys.argv[4]) if len(sys.argv) > 4 else 48
PART_SEC = float(sys.argv[5]) * 60 if len(sys.argv) > 5 else 1800.0
RATE = 44100
import os
CODEC = os.environ.get("CODEC", "aac")  # test için: webm (Opus)
ONLY = [int(x) for x in os.environ.get("ONLY_SURAHS", "").split(",") if x]
OUT.mkdir(parents=True, exist_ok=True)
meta = json.load(open(META, encoding="utf-8"))


def pcm(key):
    s, a = key
    data = subprocess.run(
        ["ffmpeg", "-v", "error", "-i", str(RAW / f"{s}_{a}.mp3"), "-f", "s16le", "-ac", "1", "-ar", str(RATE), "-"],
        check=True, capture_output=True,
    ).stdout
    return key, len(data)


keys = []
for s in meta["surahs"]:
    if ONLY and s["n"] not in ONLY:
        continue
    if s["n"] not in (1, 9):
        keys.append((s["n"], 0))
    keys += [(s["n"], a) for a in range(1, s["ayahs"] + 1)]

# 1) Süreleri ölç (PCM bayt sayısı) ve parçalara böl.
with ThreadPoolExecutor(8) as ex:
    lengths = dict(ex.map(pcm, keys))
parts: list[list[tuple[int, int]]] = [[]]
acc = 0
for k in keys:
    if parts[-1] and acc + lengths[k] / 2 / RATE > PART_SEC:
        parts.append([])
        acc = 0
    parts[-1].append(k)
    acc += lengths[k] / 2 / RATE


# 2) Her parçayı tek seferde kodla (PCM uzunlukları kodlamayla aynı kalır).
def encode(job):
    pi, part = job
    name = f"p{pi:03d}." + {"webm": "webm", "mp3": "mp3"}.get(CODEC, "mp4")
    buf = bytearray()
    for s, a in part:
        buf += subprocess.run(
            ["ffmpeg", "-v", "error", "-i", str(RAW / f"{s}_{a}.mp3"), "-f", "s16le", "-ac", "1", "-ar", str(RATE), "-"],
            check=True, capture_output=True,
        ).stdout
    subprocess.run(
        ["ffmpeg", "-v", "error", "-y", "-f", "s16le", "-ar", str(RATE), "-ac", "1", "-i", "-",
         *({"webm": ["-c:a", "libopus", "-b:a", f"{BR}k"],
            "mp3": ["-c:a", "libmp3lame", "-b:a", f"{BR}k"]}.get(
             CODEC, ["-c:a", "aac", "-b:a", f"{BR}k", "-movflags", "+faststart"])), str(OUT / name)],
        input=bytes(buf), check=True,
    )
    return name


with ThreadPoolExecutor(6) as ex:
    files = list(ex.map(encode, enumerate(parts, 1)))

surahs = {s["n"]: [None] * (s["ayahs"] + 1) for s in meta["surahs"]}
for pi, part in enumerate(parts):
    pos = 0
    for j, (s, a) in enumerate(part):
        start = round(pos / 2 / RATE * 1000)
        pos += lengths[(s, a)]
        end = -1 if j == len(part) - 1 else round(pos / 2 / RATE * 1000)
        surahs[s][a] = [pi, start, end]

index = {
    "reciter": "diyanet_osman_sahin",
    "codec": f"{CODEC} {BR}k mono",
    "mime": {"webm": "audio/webm", "mp3": "audio/mpeg"}.get(CODEC, "audio/mp4"),
    "files": files,
    "surahs": [surahs[n] for n in sorted(surahs)],
}
(OUT / "index.local.json").write_text(json.dumps(index, separators=(",", ":")), encoding="utf-8")
total = sum(lengths.values()) / 2 / RATE
size = sum((OUT / f).stat().st_size for f in files)
print(f"{len(files)} parça, {total / 3600:.2f} saat, {size / 1e6:.1f} MB, en büyük "
      f"{max((OUT / f).stat().st_size for f in files) / 1e6:.1f} MB")
