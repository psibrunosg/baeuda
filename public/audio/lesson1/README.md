# Lesson 1 Audio Files (`public/audio/lesson1/`)

One MP3 per line of `AUDIO_MANIFEST`, spoken by the [Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M) model (Apache-2.0), one voice per character. After adding or changing a line, regenerate it from the repo root (setup in the script header; voices in its `VOICES` table):

```
python scripts/generate_audio.py <key> [<key> ...]
```

While a file is missing, `AudioPlayer` falls back to the browser voice and a timed virtual clock, so lip-sync and lesson progression keep working.
