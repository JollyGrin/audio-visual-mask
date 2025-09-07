# Usage Guide - Audio-Reactive Logo Video Generator

## Quick Start

### 1. Install and Build
```bash
npm install
npm run build
```

### 2. Prepare Your Logo

#### If you have an SVG:
```bash
node convert-svg-to-mask.js your-logo.svg public/logo-mask.png 1024
```

#### If you have a PNG logo:
- Make sure it has a transparent background
- White/colored logo on transparent background works best
- Place it at `public/logo-mask.png`

### 3. Generate Your Video

Basic usage:
```bash
node dist/cli.js --audio your-song.mp3
```

With all options:
```bash
node dist/cli.js \
  --audio ./music/song.mp3 \
  --mask ./public/logo-mask.png \
  --out ./output/my-video.mp4 \
  --fps 60 \
  --width 1920 \
  --height 1080 \
  --duration 30 \
  --start 0
```

## Command Options

| Option | Default | Description |
|--------|---------|-------------|
| `--audio` | required | Path to your audio file (mp3/wav/ogg/flac) |
| `--mask` | `./public/logo-mask.png` | Path to your logo mask |
| `--out` | `./out/output.mp4` | Where to save the video |
| `--fps` | 60 | Frames per second (30 or 60 recommended) |
| `--width` | 1920 | Video width in pixels |
| `--height` | 1080 | Video height in pixels |
| `--start` | 0 | Start time in seconds |
| `--duration` | 0 | Duration in seconds (0 = full song) |
| `--preset` | default | Visual style preset |

## Examples

### 1080p Instagram Video (1:1 square):
```bash
node dist/cli.js --audio song.mp3 --width 1080 --height 1080 --fps 30
```

### 4K YouTube Video:
```bash
node dist/cli.js --audio song.mp3 --width 3840 --height 2160 --fps 60
```

### 30-second Preview:
```bash
node dist/cli.js --audio song.mp3 --duration 30 --fps 30
```

### Start at 1 minute:
```bash
node dist/cli.js --audio song.mp3 --start 60 --duration 60
```

## Visual Customization

Edit `presets/default.json` to customize:

```json
{
  "shader": {
    "glowIntensity": 0.75,      // Glow effect strength (0-1)
    "maskFeatherPx": 3.0,        // Edge softness in pixels
    "speed": 1.0,                // Animation speed multiplier
    "colorMode": "rainbow"       // Color palette
  },
  "audio": {
    "beat": {
      "threshold": 1.6,          // Beat sensitivity (higher = less sensitive)
      "cooldownMs": 140          // Minimum time between beats
    }
  }
}
```

## Tips

1. **Logo Requirements:**
   - PNG with transparent background
   - White or light colored logo works best
   - Higher resolution = better quality
   - Simple shapes work better than complex ones

2. **Performance:**
   - Lower resolution for faster rendering
   - 30fps is usually enough for social media
   - First run might take longer (downloading dependencies)

3. **Audio Formats:**
   - MP3, WAV, OGG, FLAC supported
   - Stereo or mono
   - Any bitrate

4. **Output:**
   - H.264 MP4 format
   - Compatible with all platforms
   - Includes original audio

## Troubleshooting

### "Invalid data URL for frame 0"
- The logo mask might not be loading properly
- Try using a simpler PNG image
- Make sure the path is correct

### Video is black
- Check that your logo is white/light on transparent
- Try increasing glowIntensity in the preset

### Out of memory
- Reduce resolution or FPS
- Render shorter segments

### Beats not detected
- Adjust beat threshold in preset
- Songs with clear drums work best

## Advanced Usage

### Batch Processing
```bash
for audio in ./music/*.mp3; do
  node dist/cli.js --audio "$audio" --out "./output/$(basename "$audio" .mp3).mp4"
done
```

### Different Presets
Create custom presets in the `presets/` folder:
```bash
node dist/cli.js --audio song.mp3 --preset ./presets/neon.json
```