import { AUDIO_MANIFEST } from '../src/content/audioManifest';

console.log(JSON.stringify(Object.entries(AUDIO_MANIFEST).map(([key, line]) => [key, line.phrase])));
