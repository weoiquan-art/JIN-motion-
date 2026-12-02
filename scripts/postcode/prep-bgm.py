"""Beat grids and loudness curves of the two Postcode soundtracks -> src/postcode/bgm-data.ts.

    python -I scripts/postcode/prep-bgm.py        (repo root; on Windows set PYTHONUTF8=1)

Needs numpy + scipy and ffmpeg on PATH.

eleven  common-audio-bank/bgm/bgm_doc_trap_01.mp3 (copy it to public/postcode/bank/bgm/ first).
        Generated at 90 BPM, so the grid is a straight line t = t0 + n * 2/3 s; t0 is fitted to
        the clicks of the hits after the drop (700 Hz high-pass attacks, see eleven()).
        The 808 hits every 4 beats from beat 31 on, so bars start on beat 3 (beats 0-2 are a
        pickup) and the drop is beat 31 (21.03 s; the bank's manifest says 21.02 s).
        Bars 8-22 are a 4-bar loop (chroma + low-band pattern similarity >= 0.99, measured
        2026-12-02), bars 24-28 are the song's quiet ending: a film longer than the song keeps
        the groove going by repeating bars 19-22 from film bar 23 on.
classic The PenangBridge BGM (an uploaded Douyin track, see docs/NOTES.md). Its mp3 lived in the
        cloud session and is not on JIN's PC; out/penang-bridge.mp4 (committed) carries its first
        68.1 s at volume 0.7 (src/Root.tsx), so the film takes the music from there (gain 1/0.7).
        Beats, accents and the loudness curve come from public/data/penang-bgm.json
        (scripts/penang/analyze-bgm.py, run on the full mp3), the same data PenangBridge's
        makeClock reads. The first full-energy downbeat is beat 32 (bar 8, 17.43 s). Bars 8-30
        loop every 8 bars (similarity 0.999-1.0): from film bar 31 on, bars 16-23 repeat. The
        Douyin voice tag at the end of the mp3 (after 183.6 s) is never reached.
"""

import hashlib
import json
import subprocess
from pathlib import Path

import numpy as np
from scipy.signal import butter, sosfilt

ROOT = Path(__file__).resolve().parents[2]
TRAP = ROOT / "public/postcode/bank/bgm/bgm_doc_trap_01.mp3"
PENANG_JSON = ROOT / "public/data/penang-bgm.json"
PENANG_FILM = ROOT / "out/penang-bridge.mp4"
PENANG_MP3 = ROOT / "public/penang/audio/bgm.mp3"
OUT = ROOT / "src/postcode/bgm-data.ts"
SR = 48000
FPS = 30


def decode(path: Path) -> np.ndarray:
    raw = subprocess.run(
        ["ffmpeg", "-v", "error", "-i", str(path), "-map", "0:a:0", "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"],
        capture_output=True, check=True,
    ).stdout
    return np.frombuffer(raw, dtype=np.float32).astype(np.float64)


def sha256(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def band(x: np.ndarray, lo: float | None = None, hi: float | None = None) -> np.ndarray:
    if lo and hi:
        sos = butter(4, [lo, hi], btype="band", fs=SR, output="sos")
    elif lo:
        sos = butter(4, lo, btype="high", fs=SR, output="sos")
    else:
        sos = butter(4, hi, btype="low", fs=SR, output="sos")
    return sosfilt(sos, x)


def env_db(x: np.ndarray) -> np.ndarray:
    """Energy in dB on a 1 ms hop (2 ms window)."""
    e = np.convolve(x * x, np.ones(96) / 96, mode="same")[::48]
    return 10 * np.log10(e + 1e-12)


def energy30(x: np.ndarray) -> list[float]:
    """RMS per 1/30 s, mapped -30 dB -> 0 and -4 dB -> 1 like penang-bgm.json."""
    hop = SR // FPS
    n = len(x) // hop
    r = np.sqrt(np.mean(x[: n * hop].reshape(n, hop) ** 2, axis=1) + 1e-12)
    return [round(float(v), 3) for v in np.clip((20 * np.log10(r) + 30) / 26, 0, 1)]


def eleven() -> dict:
    y = decode(TRAP)
    period = 2 / 3
    low = env_db(band(y, hi=120))
    mid = env_db(band(y, 800, 3000))
    # The grid is fitted to the click of each hit, where the ear puts the beat: the strongest
    # attack (700 Hz high-pass, next 2 ms vs. the previous 15 ms, as scripts/postcode/onset.ts)
    # within 40 ms of a first guess, on every beat from the drop on that has one (>= 12 dB).
    # The 808's low-band rise is no use for this: it starts 0-40 ms early under the tail of
    # the 808 before.
    hp = band(y, lo=700)
    cum = np.concatenate([[0.0], np.cumsum(hp * hp)])

    def ratio(i: int) -> float:
        a = (cum[i + 96] - cum[i]) / 96
        b = (cum[i] - cum[i - 720]) / 720
        return 10 * np.log10((a + 1e-12) / (b + 1e-12))

    guess = 0.3653
    offsets = []
    for n in range(31, int((len(y) / SR - guess) / period)):
        tp = guess + n * period
        best = max(range(int((tp - 0.04) * SR), int((tp + 0.04) * SR), 12), key=ratio)
        if ratio(best) >= 12:
            offsets.append(best / SR - tp)
    t0 = guess + float(np.median(offsets))
    nbeats = int((len(y) / SR - t0) / period) + 1
    beats = [round(t0 + n * period, 5) for n in range(nbeats)]
    # accent: loudest low + mid level in the first 120 ms of the beat, 24 dB under the
    # file's 95th percentile -> 0, at it -> 1
    both = np.maximum(low, mid)
    ref = np.percentile(both, 95)
    accent = []
    for t in beats:
        i = int(t * 1000)
        accent.append(round(float(np.clip((both[i : i + 120].max() - (ref - 24)) / 24, 0, 1)), 3))
    drop = 31
    assert low[int(beats[drop] * 1000) + 20] > np.median(low[int(beats[drop - 4] * 1000) : int(beats[drop] * 1000)]) + 15, "no 808 drop on beat 31"
    print(f"eleven: t0 {t0:.4f} s from {len(offsets)} attacks (median offset {np.median(offsets) * 1000:+.1f} ms, 10-90 % spread {np.percentile(offsets, 90) * 1000 - np.percentile(offsets, 10) * 1000:.1f} ms); drop beat 31 at {beats[drop]:.3f} s")
    return {
        "file": "public/postcode/bank/bgm/bgm_doc_trap_01.mp3",
        "source": "common-audio-bank bgm_doc_trap_01 (ElevenLabs-generated, 90 BPM)",
        "sha256": sha256(TRAP),
        "durationS": round(len(y) / SR, 3),
        "usableS": round(len(y) / SR, 3),
        "gain": 1.0,
        "bpm": 90,
        "beats": beats,
        "barPhase": 3,
        "dropBeat": drop,
        "identityBars": 23,
        "loopFrom": 19,
        "loopLen": 4,
        "loopAnchor": 23,
        "accent": accent,
        "energyFps": FPS,
        "energy": energy30(y),
    }


def classic() -> dict:
    pj = json.loads(PENANG_JSON.read_text(encoding="utf-8"))
    if PENANG_MP3.exists():
        print("note: public/penang/audio/bgm.mp3 is here; this script still uses the film's track (see the docstring)")
    y = decode(PENANG_FILM)
    usable = len(y) / SR - 0.3  # Root.tsx fades the last 0.3 s
    beats = [b for b in pj["beats"] if b < usable]
    # check the film track against the JSON (both from the same mp3): hi-band attacks
    # near the beats after the drop should sit where the JSON says
    hi = env_db(band(y, lo=4000))
    offs = []
    for t in beats[32:]:
        i = int(t * 1000)
        pre = np.median(hi[i - 60 : i - 25])
        win = hi[i - 25 : i + 25]
        hit = np.nonzero(win > pre + 9)[0]
        if len(hit):
            offs.append((i - 25 + hit[0]) / 1000 - t)
    med = float(np.median(offs)) * 1000
    print(f"classic: {len(beats)} beats in the film's {usable:.2f} s; hi-band attacks vs penang-bgm.json beats: median {med:+.1f} ms ({len(offs)} beats); drop beat 32 at {beats[32]:.3f} s")
    if abs(med) > 8:
        raise SystemExit("the film track does not line up with penang-bgm.json")
    fps = pj["energy"]["fps"]
    return {
        "file": "out/penang-bridge.mp4",
        "source": "PenangBridge BGM (Douyin track) as mixed into out/penang-bridge.mp4 at volume 0.7",
        "sha256": sha256(PENANG_FILM),
        "durationS": round(len(y) / SR, 3),
        "usableS": round(usable, 3),
        "gain": round(1 / 0.7, 5),
        "bpm": round(pj["tempo"]["bpm"], 4),
        "beats": [round(b, 5) for b in beats],
        "barPhase": 0,
        "dropBeat": 32,
        "identityBars": 31,
        "loopFrom": 16,
        "loopLen": 8,
        "loopAnchor": 16,
        "accent": [round(a, 3) for a in pj["beatAccent"][: len(beats)]],
        "energyFps": fps,
        "energy": [round(v, 3) for v in pj["energy"]["values"][: int(usable * fps) + 1]],
    }


def main() -> None:
    data = {"eleven": eleven(), "classic": classic()}
    head = (
        "// Generated by scripts/postcode/prep-bgm.py. Do not edit by hand.\n"
        "// Beat times (s, from the start of the source), bar phase, drop, bar loop and loudness curve\n"
        "// of the two Postcode soundtracks; src/postcode/clock.ts turns them into film clocks.\n\n"
        "export type BgmData = {\n"
        "  file: string;\n  source: string;\n  sha256: string;\n  durationS: number;\n  usableS: number;\n  gain: number;\n"
        "  bpm: number;\n  beats: number[];\n  barPhase: number;\n  dropBeat: number;\n"
        "  identityBars: number;\n  loopFrom: number;\n  loopLen: number;\n  loopAnchor: number;\n"
        "  accent: number[];\n  energyFps: number;\n  energy: number[];\n};\n\n"
    )
    body = "export const BGM_DATA: Record<\"eleven\" | \"classic\", BgmData> = " + json.dumps(data, ensure_ascii=False, separators=(",", ":")) + ";\n"
    OUT.write_text(head + body, encoding="utf-8")
    print(f"{OUT.relative_to(ROOT)}: {OUT.stat().st_size // 1024} KB")


if __name__ == "__main__":
    main()
