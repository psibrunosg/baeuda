"""Speaks every line of AUDIO_MANIFEST into public/audio/lesson1/<key>.mp3, one voice per character.

Needs `pip install kokoro-onnx`, ffmpeg, and kokoro-v1.0.onnx + voices-v1.0.bin in ~/.cache/kokoro-v1.0
(or KOKORO_DIR). Run from the repo root: `python scripts/generate_audio.py [key ...]`.
"""

import json
import os
import pathlib
import re
import shutil
import subprocess
import sys

NARRATOR = "af_heart"
SPEED = 0.9

# First match wins; anything unmatched (objects, jobs, city phrases) is the narrator.
VOICES = [
    (r"customer_|cafe_guest_|cafe_shift_order_", "af_bella"),
    (r"hi_leo|demo_|word_|ask_|thanks_|recast_|pour_|choice_|echo_|farewell_|cafe_|quest_leo_", "am_michael"),
    (r"market_", "af_sarah"),
    (r"plaza_", "am_puck"),
    (r"quest_mechanic_", "am_puck"),
    (r"bakery_", "am_fenrir"),
    (r"npc_", "am_adam"),
    (r"barber_", "am_puck"),
    (r"school_", "af_aoede"),
    (r"bookshop_(?!word_)", "af_kore"),
    (r"petshop_(?!word_)|pet_shop_done", "am_puck"),
    (r"postbank_(?!word_)|post_bank_done", "am_fenrir"),
    (r"boutique_(?!word_)", "af_nova"),
    (r"techshop_(?!word_)", "am_eric"),
    (r"tireshop_(?!word_)", "am_puck"),
    (r"buildsite_(?!word_)", "am_onyx"),
    (r"station_claire_", "af_bella"),
    (r"station_(?!word_)", "am_echo"),
    (r"lighthouse_(?!word_)", "am_onyx"),
    (r"airport_(?!word_)", "af_nicole"),
    (r"mountain_(?!word_)", "am_onyx"),
    (r"supermarket_(?!word_)", "af_jessica"),
    (r"hospital_(?!word_)", "af_alloy"),
    (r"museum_(?!word_)", "af_river"),
    (r"hotel_(?!word_)", "am_liam"),
    (r"cavern_(?!word_)", "af_bella"),
    (r"observatory_(?!word_)", "af_sky"),
    (r"eco_(?!word_)", "af_kore"),
    (r"camp_(?!word_)|campsite_done", "af_nova"),
    (r"wild_(?!word_)", "af_kore"),
    (r"orchard_(?!word_)", "af_sarah"),
    (r"rainforest_(?!word_)", "bf_emma"),
    (r"desert_(?!word_)", "af_jessica"),
    (r"hall_sam", "am_puck"),
    (r"hall_nina", "af_bella"),
    (r"hall_omar", "am_onyx"),
    (r"hall_(?!word_)", "af_alloy"),
    (r"news_(?!word_)", "af_bella"),
    (r"services_(?!word_)", "af_nicole"),
    (r"wellness_(?!word_)", "af_kore"),
    (r"civic_rosa_", "bf_isabella"),
    (r"civic_(?!word_)", "bm_george"),
    (r"lake_(invite|done|max_)", "am_michael"),
    (r"lake_(?!word_)", "af_river"),
    (r"restaurant_(?!word_)", "am_adam"),
    (r"office_(?!word_)", "bf_isabella"),
    (r"festival_(ask_lantern|musician_soon)", "bm_lewis"),
    (r"festival_(?!word_)", "af_nova"),
    (r"sports_(?!word_)", "bm_daniel"),
    (r"cinema_(?!word_)", "bm_lewis"),
    (r"harbor_(?!word_)", "bf_lily"),
    (r"castle_(?!word_)", "bm_fable"),
    (r"night_mia_|night_that_", "af_sky"),
    (r"night_luis_", "am_onyx"),
    (r"night_mei_", "af_aoede"),
    (r"night_sam_", "bm_daniel"),
    (r"flea_(done|artisan_)", "bf_isabella"),
    (r"flea_(?!word_)", "bm_george"),
    (r"pier_(done|lia_)", "af_nova"),
    (r"pier_(?!word_)", "am_eric"),
    (r"winter_(?!word_)", "bf_alice"),
    (r"pizza_", "am_fenrir"),
    (r"pharm_", "af_sarah"),
    (r"family_(grandma|cookie)", "af_kore"),
    (r"family_brother", "am_puck"),
    (r"family_(?!that_|time_|tv|swing|grill)", "af_sarah"),
]


def voice_for(key: str) -> str:
    return next((voice for pattern, voice in VOICES if re.match(pattern, key)), NARRATOR)


def main() -> None:
    import numpy as np
    from kokoro_onnx import Kokoro

    root = pathlib.Path(__file__).resolve().parent.parent
    model = pathlib.Path(os.environ.get("KOKORO_DIR", pathlib.Path.home() / ".cache" / "kokoro-v1.0"))
    out = root / "public" / "audio" / "lesson1"
    dump = subprocess.run(
        [shutil.which("npx"), "vite-node", "scripts/dump-speech.ts"],
        cwd=root, check=True, capture_output=True, encoding="utf-8",
    )
    lines = dict(json.loads(dump.stdout))
    keys = sys.argv[1:] or list(lines)
    unknown = [key for key in keys if key not in lines]
    if unknown:
        sys.exit(f"unknown keys: {unknown}")

    kokoro = Kokoro(str(model / "kokoro-v1.0.onnx"), str(model / "voices-v1.0.bin"))
    for number, key in enumerate(keys, 1):
        samples, rate = kokoro.create(lines[key], voice=voice_for(key), speed=SPEED, lang="en-us")
        peak = float(np.abs(samples).max())
        if peak < 0.01:
            sys.exit(f"{key}: silent output")
        subprocess.run(
            ["ffmpeg", "-y", "-loglevel", "error", "-f", "f32le", "-ar", str(rate), "-ac", "1",
             "-i", "-", "-b:a", "48k", str(out / f"{key}.mp3")],
            input=(samples * (0.9 / peak)).astype("<f4").tobytes(),
            check=True,
        )
        print(f"{number}/{len(keys)} {key} {voice_for(key)} {len(samples) / rate:.2f}s", flush=True)


if __name__ == "__main__":
    main()
