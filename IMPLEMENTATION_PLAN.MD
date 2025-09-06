
# Audio-Reactive Logo Video Generator — Implementation Spec (Three.js + GLSL + Node)

This document is a complete, implementation-ready spec you can hand to an LLM (or a developer) to build an automated pipeline that renders music-reactive GLSL animations **masked by your logo** into MP4 clips. It runs headless via Node + Puppeteer, analyzes an input audio file (MP3/WAV/etc.), drives shader uniforms from FFT features, and renders a frame-accurate video at a target FPS and resolution.

---

## 0) Goals & Requirements

**Functional**

* Input: audio file path (mp3/wav/flac/ogg) and logo mask image (PNG with alpha or solid white on black).
* Output: MP4 (H.264) video file, constant FPS, specified resolution.
* Visuals: a fullscreen GLSL fragment shader **visible only inside** the logo mask (logo = “window into shader”). Option to glow/blur outside.
* Audio reactivity:

  * Use RMS (overall loudness), and 3-band energy (bass/mid/treble).
  * Optional beat detection to trigger pulses.
  * Smoothing/attack-release so visuals feel musical (no jitter).
* Automation: single CLI command; no GUI steps.
* Deterministic: same inputs → same output.

**Non-Functional**

* Cross-platform (Mac/Win/Linux).
* Self-contained (ships `ffmpeg` via `ffmpeg-static`).
* Fast enough for 1080p\@30–60fps (rendered offline, not realtime).

---

## 1) Tech Stack

* **Node 18+**
* **Three.js** (rendering)
* **Puppeteer** (headless Chromium to run WebGL reliably)
* **Meyda** (audio features/FFT in Node)
* **audio-decode** (decode audio files to PCM Float32Array)
* **ffmpeg-static** + **execa** (encode PNG frames → MP4)
* **fast-glob** / **fs-extra** (file ops)
* (Optional) **d3-interpolate** or small helpers for color easing

---

## 2) Project Structure

```
audio-reactive-logo/
  package.json
  src/
    cli.ts
    config.ts
    audio/
      analyzeAudio.ts
      features.ts
      smoothing.ts
    render/
      launchPuppeteer.ts
      pageBootstrap.ts
      frameRenderer.ts
      videoEncoder.ts
    web/
      index.html
      entry.js
      shader/
        vertex.glsl
        fragment.glsl
      utils/
        logoMaskLoader.js
  public/
    logo-mask.png           # your logo mask (white-on-transparent PNG preferred)
  presets/
    default.json            # default config (colors, thresholds, etc.)
  out/                      # frames & final videos (gitignored)
  README.md
```

---

## 3) Installation & Scripts

**Dependencies**

```bash
npm i three puppeteer meyda audio-decode ffmpeg-static execa fs-extra fast-glob
npm i -D typescript ts-node @types/node esbuild
```

**NPM scripts**

```json
{
  "scripts": {
    "build": "esbuild src/cli.ts --bundle --platform=node --outfile=dist/cli.js",
    "generate": "node dist/cli.js",
    "dev": "ts-node src/cli.ts"
  }
}
```

---

## 4) CLI Interface

```
node dist/cli.js \
  --audio ./input/song.mp3 \
  --mask ./public/logo-mask.png \
  --out ./out/clip.mp4 \
  --fps 60 \
  --width 1920 --height 1080 \
  --start 0 --duration 0        # 0 = full length
  --preset ./presets/default.json
```

**Flags (with defaults):**

* `--audio` (required) path to audio file.
* `--mask` (default: `./public/logo-mask.png`)
* `--out` (default: `./out/output.mp4`)
* `--fps` (default: 60)
* `--width`/`--height` (default: 1920×1080)
* `--start` seconds offset (default: 0)
* `--duration` seconds (default: 0 = to end)
* `--preset` JSON config (colors, thresholds, shader params)

**Exit codes:** `0` success; `1` invalid args; `2` audio decode error; `3` render error; `4` ffmpeg error.

---

## 5) Config Schema (`presets/default.json`)

```json
{
  "shader": {
    "seed": 1,
    "speed": 1.0,
    "colorMode": "rainbow",        // "rainbow" | "duotone" | "custom"
    "duotone": ["#f8ffae", "#43c6ac"],
    "glowIntensity": 0.75,
    "maskFeatherPx": 3.0
  },
  "audio": {
    "frameWindow": 1024,
    "hopSize": 512,
    "sampleDownmix": "mono",       // "mono" | "l/r"
    "emaw": 0.6,                   // RMS smoothing (0..1)
    "emab": 0.5,                   // band smoothing
    "normalize": true,
    "beat": {
      "enabled": true,
      "threshold": 1.6,            // relative to local RMS
      "cooldownMs": 140
    },
    "bandSplitHz": [200, 2000]     // [bassUpper, midUpper] treble is rest
  },
  "render": {
    "framesChunk": 200,            // batch screenshots for memory
    "antialias": true,
    "pixelRatio": 1.0
  }
}
```

---

## 6) Audio Analysis

### 6.1 Decode

* Use `audio-decode` to produce `{ sampleRate, numberOfChannels, getChannelData(i) }`.
* Trim to `[start, start + duration]` if `--duration > 0`.

### 6.2 Feature Extraction

* Windowed analysis loop stepping by `hopSize` samples:

  * Compute **RMS** (`meyda.extract(['rms'])`).
  * Compute **power spectrum** (`'powerSpectrum'`) and map into 3 bands:

    * Bass: 0–`bandSplitHz[0]`
    * Mid: `bandSplitHz[0]`–`bandSplitHz[1]`
    * Treble: `bandSplitHz[1]`–Nyquist
  * Optionally **spectralCentroid** for brightness mapping.

### 6.3 Normalization & Smoothing

* Normalize RMS and bands to roughly `0…1` per track using percentile scaling (e.g., divide by 95th percentile) to avoid outliers.
* Apply EMA smoothing per feature:

  ```
  s(t) = α*x(t) + (1-α)*s(t-1)
  ```

  Use `emaw` for RMS, `emab` for bands.

### 6.4 Beat Detection

* Maintain rolling mean of RMS over \~200ms; beat when current RMS > mean \* `threshold` and outside cooldown.
* Emit `beatFrames[]` booleans aligned to **render FPS** (map analysis frames → render frames via time).

### 6.5 Frame Mapping

* For video frame `f` at time `t = f / fps` seconds:

  * Sample nearest (or linear-interpolate) feature values from analysis arrays.
  * Provide uniforms: `u_level` (RMS), `u_bass`, `u_mid`, `u_treble`, `u_beat` (0/1), `u_time` (seconds).

**Deliverables from analysis step:**

```ts
interface AudioFeatures {
  duration: number;            // seconds
  fps: number;
  frames: number;
  level: Float32Array;         // per video frame, 0..1
  bass: Float32Array;
  mid: Float32Array;
  treble: Float32Array;
  centroid?: Float32Array;     // optional
  beat: Uint8Array;            // 0/1
}
```

---

## 7) Web Rendering (Puppeteer + Three.js)

### 7.1 Page Bootstrap (`src/render/pageBootstrap.ts`)

* Serve `web/index.html` via `page.setContent()` with inlined scripts OR `file://` URL.
* Inject **serialized**:

  * Render params (width/height/pixelRatio/antialias).
  * The **logo mask** as a `data:` URL (base64 PNG).
  * The **AudioFeatures** arrays (typed arrays can be sent as plain arrays).
  * The **preset** object.
* Expose a function on window: `window.renderFrame(i)` that:

  * Updates shader uniforms for frame `i`.
  * Renders once to the canvas.
  * Returns a PNG buffer via `canvas.toDataURL('image/png')` (or `page.screenshot({ clip })`).

### 7.2 Three.js Page (`src/web/index.html` + `entry.js`)

* Create `WebGLRenderer` with provided size, `preserveDrawingBuffer: true`.
* Scene: a single screen-aligned plane (`PlaneGeometry(2,2)`), OR a fragment-only full-screen quad via `THREE.Mesh` + `ShaderMaterial`.
* Load logo mask texture from data URL; set `minFilter: LinearFilter`, `magFilter: LinearFilter`, `wrapS/T: ClampToEdgeWrapping`.
* **Uniforms**:

  ```glsl
  uniform float u_time;
  uniform float u_level;
  uniform float u_bass;
  uniform float u_mid;
  uniform float u_treble;
  uniform float u_beat;      // 0/1
  uniform vec2  u_res;
  uniform sampler2D u_mask;  // RGBA, use A or L
  uniform float u_glow;      // from preset
  uniform float u_maskFeatherPx;
  ```
* Rendering flow:

  * On `renderFrame(i)`, compute `t = i / fps`, set uniforms from arrays, render.
  * Return PNG as base64 string to Node; Node writes `out/frames/frame_####.png`.

### 7.3 Shader (minimal but musical)

**`vertex.glsl`**

```glsl
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
```

**`fragment.glsl`** (illustrative; LLM can refine)

```glsl
precision highp float;

uniform float u_time;
uniform float u_level, u_bass, u_mid, u_treble, u_beat;
uniform vec2  u_res;
uniform sampler2D u_mask;
uniform float u_glow;
uniform float u_maskFeatherPx;

varying vec2 vUv;

// Hash/Noise helpers (short versions)
float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123); }
float noise(vec2 p){
  vec2 i = floor(p), f = fract(p);
  float a = hash(i), b = hash(i+vec2(1,0)), c = hash(i+vec2(0,1)), d = hash(i+vec2(1,1));
  vec2 u = f*f*(3.0-2.0*f);
  return mix(a, b, u.x) + (c - a)*u.y*(1.0 - u.x) + (d - b)*u.x*u.y;
}

// Palette
vec3 palette(float t){
  // bass pushes towards warm; treble towards cool
  float hue = mod(t*0.1 + u_bass*0.15 - u_treble*0.08, 1.0);
  float s = 0.8 + 0.2*u_level;
  float l = 0.45 + 0.25*u_mid;
  // HSL to RGB (approx)
  vec3 c = clamp(abs(mod(hue*6.0+vec3(0,4,2), 6.0)-3.0)-1.0, 0.0, 1.0);
  c = c*c*(3.0-2.0*c);
  float m = l - s*0.5;
  return m + s*c;
}

void main() {
  vec2 uv = (gl_FragCoord.xy / u_res.xy);
  vec2 p = (uv - 0.5) * vec2(u_res.x/u_res.y, 1.0);

  // Flow noise field; speed modulated by audio
  float spd = mix(0.05, 0.40, u_level);
  float n = 0.0;
  vec2 q = p;
  for (int i=0; i<4; i++){
    n += (0.5/float(i+1)) * noise(q*2.0 + u_time*spd*float(i+1));
    q *= 1.9;
  }

  // Beat pulse
  float pulse = smoothstep(0.0, 1.0, u_beat) * 0.5;

  vec3 col = palette(n + pulse);

  // Read mask alpha and feather
  float maskA = texture2D(u_mask, uv).a;
  if (u_maskFeatherPx > 0.0){
    float d = fwidth(maskA) * u_maskFeatherPx;
    maskA = smoothstep(0.0, d, maskA);
  }

  // Glow outside mask (subtle)
  float glow = u_glow * smoothstep(0.0, 1.0, maskA) * (0.2 + 0.8*u_level);
  vec3 bg = vec3(0.0);
  vec3 finalCol = mix(bg, col + glow, maskA);

  gl_FragColor = vec4(finalCol, 1.0);
}
```

> Note: If your logo mask is **white shape on transparent** background, using `.a` works perfectly. If it’s grayscale, sample `.r` instead.

---

## 8) Frame Rendering & Encoding

### 8.1 Frame Writer (`frameRenderer.ts`)

* Loop `i = 0..frames-1`:

  * `const dataUrl = await page.evaluate((i)=>renderFrame(i), i)`
  * Decode base64 → Buffer → write `out/frames/frame_0001.png`
* Use `framesChunk` to process in batches (avoid huge memory spikes).
* Ensure **deterministic timing**: do not rely on `requestAnimationFrame`; render on demand per frame index.

### 8.2 MP4 Encoding (`videoEncoder.ts`)

* Use `ffmpeg-static` path and `execa`:

```bash
ffmpeg -y -framerate <fps> -i frame_%04d.png \
  -c:v libx264 -pix_fmt yuv420p -crf 18 -preset veryslow <out.mp4>
```

* Clean up `out/frames/` on success (configurable).

---

## 9) Mask Handling

* Accept PNG with alpha (preferred). If mask is black\&white JPEG/PNG, convert to alpha on the page:

  * Sample `.r` and treat as alpha.
* Optional **mask feathering** (uniform `u_maskFeatherPx`) to soften edges.
* Optional **outer glow** controlled by `u_glow` and audio level.

---

## 10) Implementation Notes (Key Code Outlines)

### 10.1 CLI (`src/cli.ts`)

* Parse args → load preset → call `analyzeAudio()` → `launchPuppeteer()` → `renderFrames()` → `encodeVideo()`.

### 10.2 `analyzeAudio.ts` (high level)

```ts
export async function analyzeAudio(file, preset, fps, start, duration): Promise<AudioFeatures> {
  // 1) decode via audio-decode
  // 2) trim segment
  // 3) for loop windowed: meyda.extract(['rms','powerSpectrum', 'spectralCentroid'])
  // 4) sum power bins into bass/mid/treble by frequency
  // 5) percentile normalization
  // 6) EMA smoothing
  // 7) beat detection (rolling mean + threshold + cooldown)
  // 8) resample/align to FPS (nearest or linear)
  // 9) return typed arrays for every video frame
}
```

### 10.3 Puppeteer Page Contract

* Before rendering:

  * `window.__INIT__ = { width, height, fps, maskDataUrl, features, preset }`
  * `await page.addScriptTag({ path: 'web/entry.js' })`
* `entry.js` reads `window.__INIT__`, builds scene, exposes:

  * `window.renderFrame = (i) => { /* set uniforms; renderer.render(...); return canvas.toDataURL() */ }`

### 10.4 `entry.js` (core steps)

* Import Three via `<script src="https://unpkg.com/three@0.158.0/build/three.min.js"></script>` or bundle with esbuild into the page.
* Create renderer with `preserveDrawingBuffer: true`.
* Create mesh+shader; load `u_mask` from provided data URL using `new THREE.TextureLoader().load(maskDataUrl)`.
* Prebind uniform objects; on each `renderFrame(i)`, set:

  * `u_time.value = i / fps`
  * `u_level.value = features.level[i]` etc.

---

## 11) Visual Controls (Mapping)

* **Global brightness**: `brightness = 0.6 + 0.6 * level`
* **Speed**: `baseSpeed * mix(0.8, 2.0, level)`
* **Color drift**: hue offset += `0.02 * (0.3 + treble)`
* **Beat pulse**: short exponential decay (e.g., `pulse = max(0, pulse*0.9); if beat: pulse = 1.0`)

All constants configurable in `preset`.

---

## 12) Performance & Quality

* Prefer `fps=60` for smooth glow; `crf 18–20`.
* Set `renderer.setPixelRatio(preset.render.pixelRatio)`; `1.0` for speed, `1.5–2.0` for quality.
* Avoid per-frame texture loads; load once.
* Use batched screenshots (`framesChunk`) and write files streaming.

---

## 13) Testing Checklist

* ✅ Different audio formats decode.
* ✅ Feature arrays length == frames.
* ✅ Beat detection ticks on real kick drums.
* ✅ Mask edges clean; feathering works.
* ✅ Deterministic output (same seed & inputs → identical frames).
* ✅ Output MP4 playable in Premiere/Resolve (yuv420p).

---

## 14) Troubleshooting

* **Black frames**: ensure WebGL context created; Puppeteer sometimes needs `--use-gl=swiftshader` (Puppeteer default headless uses it).
* **Green/purple MP4**: force `-pix_fmt yuv420p`.
* **Performance slow**: reduce `fps`, `pixelRatio`, or use simpler shader loops.
* **Mask inverted**: sample `.r` instead of `.a` or invert in shader: `maskA = 1.0 - maskA`.

---

## 15) Extensibility

* Multi-shader presets (switch via `--preset`).
* Color palettes per track (seeded by audio hash).
* Batch mode: folder of audios → clips.
* Alpha output (ProRes 4444) if you want to composite later: render PNGs with alpha and encode via ProRes (requires platform ffmpeg build).

---

## 16) Acceptance Criteria

* Running the CLI with a valid audio file produces an MP4 where:

  * The shader is **only visible inside the logo**.
  * Color/speed clearly react to bass/mid/treble and overall loudness.
  * Strong beats trigger visible pulses.
  * Duration matches input (or `--duration`).
  * No manual GUI work.

---

## 17) Minimal Reference Snippets

### 17.1 Passing features into the page

```ts
await page.exposeFunction('getInitData', () => initObj);
await page.evaluate(async () => {
  window.__INIT__ = await (window as any).getInitData();
});
```

### 17.2 Frame capture loop

```ts
for (let i = 0; i < features.frames; i++) {
  const dataUrl = await page.evaluate((i)=>window.renderFrame(i), i);
  const b64 = dataUrl.split(',')[1];
  await fs.promises.writeFile(framePath(i), Buffer.from(b64, 'base64'));
}
```

### 17.3 FFmpeg command (Node)

```ts
await execa(ffmpegPath, [
  '-y',
  '-framerate', String(fps),
  '-i', path.join(framesDir, 'frame_%04d.png'),
  '-c:v', 'libx264',
  '-pix_fmt', 'yuv420p',
  '-crf', '18',
  '-preset', 'veryslow',
  outFile
], { stdio: 'inherit' });
```

---

## 18) Deliverables

* Working CLI (`dist/cli.js`) with all code files described.
* Example `presets/default.json`.
* Example `public/logo-mask.png` and demo audio for quick test.
* README with quickstart, CLI examples, and known issues.

---

## 19) Nice-to-Haves (Optional)

* Web UI wrapper to preview in browser with live audio.
* Keyframe system for camera/crop/glow timed to sections.
* CSV/JSON export of detected beats for syncing edits elsewhere.

---

### Final Note

This spec assumes **Puppeteer headless rendering** for simplicity and reliability across machines; it avoids native `headless-gl` complexity. If you later want a pure Node/WebGL stack without Chromium, swap Puppeteer for `headless-gl` + `three` with an **offscreen canvas** adapter—but keep the same audio/feature pipeline and frame encoder.
