"""Makes the voice of the thing in the machine: every line in exhibit/voice/lines.json is spoken
by a female and a male Korean voice (Microsoft Edge neural voices, through edge-tts), and the two
are bent onto the same timing, word by word, and mixed into one uncanny voice with ffmpeg. A line whose text has not changed is not made again.
  pip install edge-tts==7.4.2   (and ffmpeg on the PATH)
  python tools/voice/make.py

Writes exhibit/voice/<id>.mp3 and exhibit/voice/index.json:
  { id: { "text": ..., "hash": ..., "ms": length, "words": [[start_ms, end_ms, word], ...] } }
"""
import asyncio, hashlib, json, os, pathlib, subprocess, sys, tempfile

import edge_tts

ROOT = pathlib.Path(__file__).resolve().parents[2] / "exhibit" / "voice"
PROXY = os.environ.get("HTTPS_PROXY") or None
# ARTIFICIAL: the two voices and how slowly and low they speak.
FEMALE = dict(voice="ko-KR-SunHiNeural", rate="-16%", pitch="-14Hz")
MALE = dict(voice="ko-KR-InJoonNeural", rate="-16%", pitch="+0Hz")
RECIPE = json.loads(os.environ["VOICE_RECIPE"]) if os.environ.get("VOICE_RECIPE") else {"down": 0.80, "sub": 0.6, "male_up": 1.0, "male": 1.0, "subvol": 0.5, "v": 2}


async def speak(text, voice, path, words=None):
    talk = edge_tts.Communicate(text, boundary="WordBoundary", proxy=PROXY, **voice)
    with open(path, "wb") as out:
        async for chunk in talk.stream():
            if chunk["type"] == "audio":
                out.write(chunk["data"])
            elif chunk["type"] == "WordBoundary" and words is not None:
                start = chunk["offset"] / 10000
                words.append([round(start), round(start + chunk["duration"] / 10000), chunk["text"]])


def length(path):
    out = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(path)], capture_output=True, text=True, check=True)
    return float(out.stdout.strip())


def segments(words_f, words_m, total_f, total_m):
    """Pairs of time spans (ms): each word of the male voice, with the silence before it, against
    the same word of the female voice. Both voices read the same text, so the words match one to
    one; when they do not (rare), one span covers the whole line."""
    if len(words_f) != len(words_m) or not words_f:
        return [((0, total_m), (0, total_f))]
    cuts_f = [0] + [w[0] for w in words_f[1:]] + [total_f]
    cuts_m = [0] + [w[0] for w in words_m[1:]] + [total_m]
    return [((cuts_m[i], cuts_m[i + 1]), (cuts_f[i], cuts_f[i + 1])) for i in range(len(cuts_f) - 1)]


def align(male, words_f, words_m, total_f, total_m, target):
    """The male voice, bent word by word onto the timing of the female one, so that the two speak
    every word together instead of one after the other."""
    parts = []
    chain = []
    for i, ((m0, m1), (f0, f1)) in enumerate(segments(words_f, words_m, total_f, total_m)):
        dm, df = max(1, m1 - m0), max(1, f1 - f0)
        tempo = dm / df
        stages = []
        while tempo > 2.0:
            stages.append("atempo=2.0"); tempo /= 2.0
        while tempo < 0.5:
            stages.append("atempo=0.5"); tempo /= 0.5
        stages.append(f"atempo={tempo:.5f}")
        chain.append(f"[0:a]atrim=start={m0/1000:.4f}:end={m1/1000:.4f},asetpts=PTS-STARTPTS,{','.join(stages)},apad=whole_dur={df/1000:.4f},atrim=end={df/1000:.4f}[p{i}]")
        parts.append(f"[p{i}]")
    graph = ";".join(chain) + f";{''.join(parts)}concat=n={len(parts)}:v=0:a=1[out]"
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(male), "-filter_complex", graph, "-map", "[out]", "-ar", "24000", str(target)], check=True)


def mix(female, male_aligned, target):
    """The female voice leads, pitched down; the male one (already on the same timing) a little
    higher under it, so that the two never quite agree. A very low copy of the female voice and a
    short room reflection make the space around it."""
    r = RECIPE
    graph = (
        f"[0:a]aresample=24000,asplit=2[f][s];"
        f"[f]asetrate={24000*r['down']:.0f},aresample=24000,atempo={1/r['down']:.4f}[fa];"
        f"[s]asetrate={24000*r['sub']:.0f},aresample=24000,atempo={1/r['sub']:.4f},lowpass=f=900,volume={r['subvol']}[sa];"
        f"[1:a]aresample=24000,asetrate={24000*r['male_up']:.0f},aresample=24000,atempo={1/r['male_up']:.4f},volume={r['male']}[ma];"
        f"[fa][ma][sa]amix=inputs=3:normalize=0:duration=first,"
        f"aecho=0.8:0.5:18|37:0.25|0.15,highpass=f=70,"
        f"acompressor=threshold=0.2:ratio=3:attack=5:release=120,alimiter=limit=0.95,"
        f"apad=pad_dur=0.25[out]"
    )
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(female), "-i", str(male_aligned), "-filter_complex", graph,
                    "-ac", "1", "-ar", "24000", "-b:a", "48k", "-map", "[out]", str(target)], check=True)


async def one(key, text, digest, tmp, index):
    words, words_m = [], []
    for attempt in range(5):
        try:
            words.clear(); words_m.clear()
            await speak(text, FEMALE, tmp / f"{key}.f.mp3", words)
            await speak(text, MALE, tmp / f"{key}.m.mp3", words_m)
            break
        except Exception as error:  # the service drops a connection now and then
            print("retry", key, error, file=sys.stderr)
            await asyncio.sleep(2 + attempt * 3)
    else:
        raise SystemExit(f"could not speak {key}")
    target = ROOT / f"{key}.mp3"
    f, m = tmp / f"{key}.f.mp3", tmp / f"{key}.m.mp3"
    total = round(length(f) * 1000)
    align(m, words, words_m, total, round(length(m) * 1000), tmp / f"{key}.ma.wav")
    mix(f, tmp / f"{key}.ma.wav", target)
    index[key] = {"text": text, "hash": digest, "ms": round(length(target) * 1000), "words": words}
    print("made", key, text)


async def main():
    lines = json.loads((ROOT / "lines.json").read_text(encoding="utf-8"))
    index_path = ROOT / "index.json"
    index = json.loads(index_path.read_text(encoding="utf-8")) if index_path.exists() else {}
    todo = []
    for key, text in lines.items():
        digest = hashlib.sha1(json.dumps([FEMALE, MALE, RECIPE, text], ensure_ascii=False).encode()).hexdigest()[:12]
        if index.get(key, {}).get("hash") != digest or not (ROOT / f"{key}.mp3").exists():
            todo.append((key, text, digest))
    with tempfile.TemporaryDirectory() as tmp:
        gate = asyncio.Semaphore(6)
        async def run(job):
            async with gate:
                await one(*job, pathlib.Path(tmp), index)
        await asyncio.gather(*(run(job) for job in todo))
    for key in [k for k in index if k not in lines]:  # lines that were removed
        index.pop(key)
        (ROOT / f"{key}.mp3").unlink(missing_ok=True)
    ordered = {k: index[k] for k in lines if k in index}
    index_path.write_text(json.dumps(ordered, ensure_ascii=False, separators=(",", ":")).replace('},"', '},\n"'), encoding="utf-8")
    print(f"{len(todo)} made, {len(ordered)} in all")


asyncio.run(main())
