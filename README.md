# Audio-Reactive Logo Video Generator

Generate stunning audio-reactive logo animations using Three.js and GLSL shaders. Your logo acts as a window into dynamic, music-driven visual effects.

## Features

- 🎵 Real-time audio analysis with frequency band separation
- 🎨 Dynamic GLSL shaders that react to music
- 🖼️ Logo masking with feathering and glow effects
- 🎬 High-quality MP4 output (H.264)
- 🚀 Headless rendering via Puppeteer
- ⚡ Configurable presets for different visual styles

## Installation

```bash
npm install
npm run build
```

## Quick Start

```bash
# Basic usage
node dist/cli.js --audio ./music.mp3

# With custom logo mask
node dist/cli.js --audio ./music.mp3 --mask ./my-logo.png --out ./my-video.mp4

# High quality render
node dist/cli.js --audio ./music.mp3 --fps 60 --width 3840 --height 2160

# Partial render (30 seconds starting at 1:00)
node dist/cli.js --audio ./music.mp3 --start 60 --duration 30
```

## Logo Mask Requirements

- PNG format with transparency (recommended)
- White shape on transparent background works best
- Any resolution (will be scaled to video size)
- Place in `public/logo-mask.png` for default usage

## CLI Options

| Option | Default | Description |
|--------|---------|-------------|
| `--audio` | required | Path to audio file (mp3/wav/flac/ogg) |
| `--mask` | `./public/logo-mask.png` | Path to logo mask image |
| `--out` | `./out/output.mp4` | Output video path |
| `--fps` | 60 | Frames per second |
| `--width` | 1920 | Video width in pixels |
| `--height` | 1080 | Video height in pixels |
| `--start` | 0 | Start time in seconds |
| `--duration` | 0 | Duration (0 = full length) |
| `--preset` | default | JSON config preset path |
| `--no-cleanup` | false | Keep frame files after encoding |

## Customization

### Presets

Create custom visual styles by copying and modifying `presets/default.json`:

```json
{
  "shader": {
    "colorMode": "rainbow",
    "glowIntensity": 0.75,
    "maskFeatherPx": 3.0
  },
  "audio": {
    "beat": {
      "threshold": 1.6,
      "cooldownMs": 140
    },
    "bandSplitHz": [200, 2000]
  }
}
```

### Shader Modification

Edit the fragment shader in `src/web/shader/fragment.glsl` to create your own visual effects.

## Audio Analysis

The system analyzes:
- **RMS Level**: Overall loudness
- **Frequency Bands**: Bass (0-200Hz), Mid (200-2000Hz), Treble (2000Hz+)
- **Beat Detection**: Automatic beat detection with configurable threshold
- **Smoothing**: EMA smoothing for fluid animations

## Troubleshooting

- **Black frames**: Ensure WebGL is working properly. Try `--no-headless` flag
- **Green/purple video**: This is normal, ffmpeg is encoding properly
- **Performance**: Lower `--fps` or `--width`/`--height` for faster renders
- **Memory issues**: Reduce `framesChunk` in preset

## License

MIT