"""Postcode narration in JIN's cloned voice, one file per line.

    python scripts/postcode/make-vo.py --bank <common-audio-bank> --dry-run              # text and cost only
    python scripts/postcode/make-vo.py --bank <common-audio-bank> --only L03,L11 --dry-run
    python scripts/postcode/make-vo.py --bank <common-audio-bank> --only L03,L11         # remake two lines (credits)
    python scripts/postcode/make-vo.py --bank <common-audio-bank>                        # all lines (credits)

Run from the repo root (on Windows set PYTHONUTF8=1). <common-audio-bank> is JIN's
sound bank with lib_voiceover.py in it (on JIN's PC:
C:/Users/weoiq/Desktop/remotion/common-audio-bank-preview/common-audio-bank).

  · lines: id + tts from src/postcode/content.ts (read through node), cleaned with
    lib_voiceover.clean_text: [邮编:39000] is read digit by digit, shown as 39000. The tts
    can spell a word the way it should sound while the caption keeps the real word
    (2026-12-02: "冠丹" for 关丹, which came out as 管丹; "咔件" for 卡件, which came out as
    恰件); the captions written here carry the caption's characters;
  · voice: lib_voiceover.tts_with_timestamps, "Jin chinese" (nfnS9XEGyOARdXUVQ0Hk),
    eleven_multilingual_v2, stability 0.55, similarity 0.80, style 0.18, speaker boost
    (JIN, 2026-12-02: looser, more like talking than 0.75 / 0.10; the nine lines kept from
    the cloud session were made with 0.75 / 0.80 / 0.10); each request carries the text
    before / after it, so the lines read as one take;
  · cache: lib_voiceover keys a response by text, settings, the text before / after and the
    earlier request ids, so changing one line's text changes the keys of all the others
    too. --only sends just the named lines; the others are not requested and their files
    are left alone;
  · each line is cut 30 ms before its first character and 150 ms after its last. A full
    run gives all lines one gain (together -14 LUFS, true peak <= -1.5 dBTP); with --only,
    each new line is set to the loudness of the file it replaces (the old one is kept as
    vo_LXX.prev.mp3), so it sits with the lines around it;
  · captions: one entry per character (digits after the first one of a number are
    grouped by lib_voiceover), shifted by the cut, for scripts/postcode/prep-vo.ts.

Writes public/postcode/vo/vo_LXX.mp3 + vo_LXX.captions.json + vo_LXX.meta.json. That folder
is not committed (JIN's cloned voice, see CLAUDE.md); keep a copy in the private repo
weoiquan-art/motion-music, voice/postcode/.

The API key comes from the ELEVENLABS_API_KEY environment variable, or from the repo's .env
file (ELEVENLABS_API_KEY=..., in .gitignore). It is never printed or written anywhere.
"""

from __future__ import annotations

import argparse
import base64
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
import wave
from datetime import date
from pathlib import Path

REPO = Path(__file__).resolve().parents[2]
OUT = REPO / "public" / "postcode" / "vo"
SR = 48000
VOICE_ID = "nfnS9XEGyOARdXUVQ0Hk"
MODEL = "eleven_multilingual_v2"
FORMAT = "mp3_44100_128"
SETTINGS = {"stability": 0.55, "similarity_boost": 0.80, "style": 0.18, "use_speaker_boost": True}
HEAD_MS = 30
TAIL_MS = 150
TARGET_I = -14.0
TARGET_TP = -1.5
UNIT = re.compile(r"[\u3400-\u9fff\u30070-9]")


def units_per_phrase(text: str) -> list[int]:
    text = re.sub(r"\[邮编:(\d+)\]", r"\1", text)
    counts = [len(UNIT.findall(p)) for p in re.split(r"(?<=[，。？：；！])", text)]
    return [n for n in counts if n > 0]


def load_lines() -> list[dict]:
    code = 'import { VO } from "./src/postcode/content.ts"; console.log(JSON.stringify(VO));'
    out = subprocess.run(
        ["node", "--disable-warning=MODULE_TYPELESS_PACKAGE_JSON", "--input-type=module", "-e", code],
        cwd=REPO, check=True, capture_output=True, text=True, encoding="utf-8",
    ).stdout
    return json.loads(out)


def api_key() -> str:
    """ELEVENLABS_API_KEY from the environment, else from the repo's .env. Never printed."""
    key = os.environ.get("ELEVENLABS_API_KEY") or ""
    env = REPO / ".env"
    if not key and env.exists():
        for raw in env.read_text(encoding="utf-8-sig").splitlines():
            line = raw.strip()
            if line.startswith("#") or "=" not in line:
                continue
            name, value = line.split("=", 1)
            if name.strip() == "ELEVENLABS_API_KEY":
                key = value.strip().strip('"').strip("'")
    return key


def ffmpeg(*args: str) -> str:
    cp = subprocess.run(["ffmpeg", "-hide_banner", "-y", *args], check=True, capture_output=True, text=True, encoding="utf-8", errors="replace")
    return cp.stderr


def wav_ms(path: Path) -> float:
    with wave.open(str(path), "rb") as w:
        return w.getnframes() / w.getframerate() * 1000.0


def loudness(path: Path) -> tuple[float, float]:
    """Integrated loudness (LUFS) and true peak (dBTP) with ffmpeg's ebur128."""
    err = ffmpeg("-nostats", "-i", str(path), "-af", "ebur128=peak=true", "-f", "null", "-")
    summary = err[err.rfind("Summary:"):]
    i = float(re.search(r"I:\s+(-?[\d.]+) LUFS", summary).group(1))
    tp = float(re.search(r"Peak:\s+(-?[\d.]+) dBFS", summary).group(1))
    return i, tp


def respell(caps: list, display: str, zh: str) -> None:
    """Give the captions the caption's characters: same spoken units, unit by unit (the tts
    may spell a word by its sound, "冠丹" for 关丹)."""
    norm = lambda s: [c for c in re.sub(r"\[邮编:(\d+)\]", r"\1", s) if UNIT.match(c)]
    src, dst = norm(display), norm(zh)
    if len(src) != len(dst):
        raise SystemExit(f"caption and voice text have different spoken units: {display} / {zh}")
    k = 0
    for cp in caps:
        out = []
        for ch in cp.text:
            if UNIT.match(ch) and k < len(dst):
                out.append(dst[k])
                k += 1
            else:
                out.append(ch)
        cp.text = "".join(out)


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__.split("\n\n")[0])
    ap.add_argument("--bank", required=True, help="common-audio-bank folder (has lib_voiceover.py)")
    ap.add_argument("--dry-run", action="store_true", help="show the text sent to the voice and the cost; no API call")
    ap.add_argument("--only", default="", help="comma-separated line ids to (re)make, e.g. L03,L11; the others are not requested")
    args = ap.parse_args()
    bank = Path(args.bank).resolve()
    sys.path.insert(0, str(bank))
    import lib_voiceover as vo  # noqa: E402  (JIN's bank)

    lines = load_lines()
    only = [x.strip() for x in args.only.split(",") if x.strip()]
    if only and any(x not in {l["id"] for l in lines} for x in only):
        print(f"unknown line in --only: {only}", file=sys.stderr)
        return 1
    cleaned = [vo.clean_text(l["tts"]) for l in lines]
    todo = [i for i, l in enumerate(lines) if not only or l["id"] in only]
    total = 0
    bad = []
    for i, (l, c) in enumerate(zip(lines, cleaned)):
        if units_per_phrase(c.display) != units_per_phrase(l["zh"]):
            bad.append(l["id"])
        if i in todo:
            total += len(c.tts)
            if args.dry_run:
                print(f"[{l['id']}] {len(c.tts)} chars\n  voice:   {c.tts}\n  caption: {l['zh']}")
    if bad:
        print(f"caption and voice text have different spoken units per phrase in {bad}; fix content.ts first", file=sys.stderr)
        return 1
    print(f"{len(todo)} of {len(lines)} lines, {total} characters sent to ElevenLabs (~{total} credits with {MODEL}; cached responses cost nothing); settings {SETTINGS}")
    if args.dry_run:
        return 0

    key = api_key()
    if not key:
        print("No ELEVENLABS_API_KEY: put it in the repo's .env (ELEVENLABS_API_KEY=...) or set it in this shell. Do not paste it into a chat.", file=sys.stderr)
        return 2

    OUT.mkdir(parents=True, exist_ok=True)
    cache = bank / "cache" / "voiceover"
    records = []
    with tempfile.TemporaryDirectory(prefix="pc-vo-") as td:
        tmp = Path(td)
        cut: list[Path] = []
        for i in todo:
            l, c = lines[i], cleaned[i]
            prev = "".join(x.tts for x in cleaned[:i]) or None
            nxt = "".join(x.tts for x in cleaned[i + 1:]) or None
            rec = vo.tts_with_timestamps(
                api_key=key, voice_id=VOICE_ID, text=c.tts, model=MODEL, output_format=FORMAT,
                voice_settings=SETTINGS, previous_text=prev, next_text=nxt,
                previous_request_ids=[], cache_dir=cache,
            )
            resp = rec["response"]
            raw = tmp / f"{l['id']}.mp3"
            raw.write_bytes(base64.b64decode(resp["audio_base64"]))
            full = tmp / f"{l['id']}.full.wav"
            ffmpeg("-i", str(raw), "-ac", "1", "-ar", str(SR), "-c:a", "pcm_s16le", str(full))
            caps, _ = vo.build_alignment_captions(c, resp.get("alignment") or resp.get("normalized_alignment") or {}, max_cjk_chars=1, time_offset_s=0.0)
            if not caps:
                print(f"[{l['id']}] no timestamps came back", file=sys.stderr)
                return 1
            respell(caps, c.display, l["zh"])
            full_ms = wav_ms(full)
            a = max(0, caps[0].start_ms - HEAD_MS)
            b = min(full_ms, caps[-1].end_ms + TAIL_MS)
            out_wav = tmp / f"{l['id']}.wav"
            dur = (b - a) / 1000
            ffmpeg("-i", str(full), "-af", f"atrim=start={a / 1000:.4f}:end={b / 1000:.4f},asetpts=PTS-STARTPTS,afade=t=in:st=0:d=0.005,afade=t=out:st={max(0.0, dur - 0.02):.4f}:d=0.02", "-c:a", "pcm_s16le", str(out_wav))
            for cp in caps:
                cp.start_ms = max(0, cp.start_ms - a)
                cp.end_ms = max(cp.start_ms, cp.end_ms - a)
                cp.timestamp_ms = cp.start_ms
            cut.append(out_wav)
            records.append({
                "id": l["id"], "tts": c.tts, "display": c.display, "caption": l["zh"], "chars": len(c.tts),
                "rawMs": round(full_ms, 1), "cutFromMs": a, "cutToMs": round(b, 1),
                "requestId": rec.get("request_id") or "", "fromCache": bool(rec.get("_from_cache")),
                "captions": [cp.to_json() for cp in caps],
            })
            print(f"[{l['id']}] {'cache' if rec.get('_from_cache') else 'new  '} {full_ms:7.0f} ms → {b - a:7.0f} ms")

        gains: list[float] = []
        if only:
            # each new line at the loudness of the file it replaces
            for p, r in zip(cut, records):
                old = OUT / f"vo_{r['id']}.mp3"
                ni, ntp = loudness(p)
                if old.exists():
                    oi, _ = loudness(old)
                    g = min(oi - ni, TARGET_TP - ntp)
                    r["matchedTo"] = {"file": old.name, "lufs": oi}
                else:
                    g = min(TARGET_I - ni, TARGET_TP - ntp)
                gains.append(g)
        else:
            # one gain for every line: the lines together at -14 LUFS, true peak within -1.5 dBTP
            joined = tmp / "joined.wav"
            gap = b"\x00\x00" * int(SR * 0.3)
            with wave.open(str(joined), "wb") as w:
                w.setnchannels(1)
                w.setsampwidth(2)
                w.setframerate(SR)
                for p in cut:
                    with wave.open(str(p), "rb") as rd:
                        w.writeframes(rd.readframes(rd.getnframes()))
                    w.writeframes(gap)
            li, tp = loudness(joined)
            gains = [min(TARGET_I - li, TARGET_TP - tp)] * len(cut)
        for p, r, g in zip(cut, records, gains):
            mp3 = OUT / f"vo_{r['id']}.mp3"
            if only and mp3.exists():
                for ext in (".mp3", ".captions.json", ".meta.json"):
                    src = OUT / f"vo_{r['id']}{ext}"
                    if src.exists():
                        shutil.copyfile(src, OUT / f"vo_{r['id']}.prev{ext}")
            ffmpeg("-i", str(p), "-af", f"volume={g:.2f}dB", "-ar", str(SR), "-c:a", "libmp3lame", "-b:a", "192k", str(mp3))
            (OUT / f"vo_{r['id']}.captions.json").write_text(json.dumps(r.pop("captions"), ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
            r["durMs"] = round(wav_ms(p), 1)
            r["gainDb"] = round(g, 2)
            meta = {
                "made": date.today().isoformat(), "script": "scripts/postcode/make-vo.py",
                "voiceId": VOICE_ID, "voiceName": "Jin chinese", "model": MODEL, "outputFormat": FORMAT, "settings": SETTINGS,
                "cutMs": {"head": HEAD_MS, "tail": TAIL_MS}, **r,
            }
            (OUT / f"vo_{r['id']}.meta.json").write_text(json.dumps(meta, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
            print(f"[{r['id']}] gain {g:+.2f} dB → {mp3.relative_to(REPO)}")

    print(f"{sum(not r['fromCache'] for r in records)} new requests")
    print("next: npm run prep:postcode && npm run audio:postcode && the two renders && npm run check:postcode -- eleven / classic")
    return 0


if __name__ == "__main__":
    sys.exit(main())
