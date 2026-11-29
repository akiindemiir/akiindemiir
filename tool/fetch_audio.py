"""Diyanet Osman Şahin tilavetini ayet ayet indirir (besmeleler: s_0)."""
import json, sys, time, urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

meta = json.load(open(sys.argv[1], encoding="utf-8"))
out = Path(sys.argv[2])
BASE = "https://webdosya.diyanet.gov.tr/kuran/kuranikerim/Sound/ar_osmanSahin"
jobs = []
for s in meta["surahs"]:
    n = s["n"]
    if n not in (1, 9):
        jobs.append((n, 0))
    for a in range(1, s["ayahs"] + 1):
        jobs.append((n, a))

def get(job):
    s, a = job
    dest = out / f"{s}_{a}.mp3"
    if dest.exists() and dest.stat().st_size > 1000:
        return 0
    for attempt in range(5):
        try:
            with urllib.request.urlopen(f"{BASE}/{s}_{a}.mp3", timeout=60) as r:
                data = r.read()
            if len(data) < 1000:
                raise ValueError("too small")
            dest.write_bytes(data)
            return len(data)
        except Exception as e:  # noqa: BLE001
            time.sleep(2 ** attempt)
    print(f"FAILED {s}_{a}", flush=True)
    return -1

total = 0
fails = 0
with ThreadPoolExecutor(12) as ex:
    for i, r in enumerate(ex.map(get, jobs), 1):
        if r < 0:
            fails += 1
        else:
            total += r
        if i % 500 == 0:
            print(f"{i}/{len(jobs)} indirildi ({total/1e6:.0f} MB)", flush=True)
print(f"BITTI: {len(jobs)} dosya, {fails} hata, {total/1e6:.0f} MB", flush=True)
