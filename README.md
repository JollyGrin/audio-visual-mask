# 🎵 Audio-Reactive Logo Video Generator

Transform your logo into stunning music visualizations! This tool creates dynamic videos where your logo acts as a window into colorful, audio-reactive effects synchronized with your music.

## ✨ Features

- 🎵 **Real-time audio analysis** - FFT, frequency bands, beat detection
- 🎨 **Dynamic visual effects** - Audio-reactive gradients and animations  
- 🖼️ **Logo masking** - Your logo becomes a window into the effects
- 🎬 **High-quality video output** - MP4 with synchronized audio
- 🚀 **Headless rendering** - No GUI needed, works on servers
- ⚡ **Fast processing** - Optimized Canvas 2D renderer

## 🚀 Quick Start

### 1. Install & Build
```bash
npm install
npm run build
```

### 2. Prepare Your Files
- **Audio**: Any MP3, WAV, FLAC, or OGG file
- **Logo**: SVG or PNG with transparent background

### 3. Generate Your Video

**Basic usage (with SVG logo):**
```bash
# Convert SVG to mask first
node convert-svg-to-mask.js your-logo.svg public/logo-mask.png

# Generate video
node dist/cli.js --audio your-song.mp3 --duration 10
```

**Quick test with included files:**
```bash
node dist/cli.js --audio public/song.mp3 --mask public/logo-mask-fixed.png --duration 5
```

Your video will be saved to `exports/output.mp4` with audio included! 🎉

## 📁 File Organization

```
your-project/
├── public/           # Put your audio and logo files here
│   ├── song.mp3     
│   └── logo.svg     
├── exports/          # Generated videos appear here
│   └── output.mp4
└── convert-svg-to-mask.js  # Converts SVG to PNG mask
```

## 🎯 Usage Examples

```bash
# Generate 30-second clip with custom resolution
node dist/cli.js --audio music.mp3 --duration 30 --width 1920 --height 1080

# High-quality 4K render
node dist/cli.js --audio music.mp3 --fps 60 --width 3840 --height 2160

# Extract specific section (2 minutes starting at 1:30)
node dist/cli.js --audio music.mp3 --start 90 --duration 120

# Custom output location
node dist/cli.js --audio music.mp3 --out my-video.mp4
```

## 🛠️ CLI Options

| Option | Default | Description |
|--------|---------|-------------|
| `--audio <path>` | **required** | Path to audio file (mp3/wav/flac/ogg) |
| `--mask <path>` | `./public/logo-mask.png` | Path to logo mask image |
| `--out <path>` | `./exports/output.mp4` | Output video path |
| `--fps <number>` | 60 | Frames per second (lower = faster render) |
| `--width <number>` | 1920 | Video width in pixels |
| `--height <number>` | 1080 | Video height in pixels |
| `--start <number>` | 0 | Start time in seconds |
| `--duration <number>` | 0 | Duration in seconds (0 = full length) |
| `--preset <path>` | default | JSON config preset path |
| `--no-cleanup` | false | Keep temporary frame files |

## 🎨 Working with Logos

### SVG Logos (Recommended)
1. **Convert to mask:**
   ```bash
   node convert-svg-to-mask.js your-logo.svg public/logo-mask.png 1024
   ```

2. **Use the generated mask:**
   ```bash
   node dist/cli.js --audio your-song.mp3 --mask public/logo-mask.png
   ```

### PNG Logos
- Use PNG with transparent background
- White logo shape works best
- Any resolution (automatically scaled)

### Logo Tips
- ✅ **Good**: Simple, bold shapes with clear edges
- ✅ **Good**: High contrast (white logo on transparent background)
- ❌ **Avoid**: Very thin lines (may not render well)
- ❌ **Avoid**: Complex gradients within the logo

## ⚡ Performance Tips

**For faster rendering:**
- Use `--fps 20` or `--fps 30` instead of 60
- Lower resolution: `--width 1280 --height 720`
- Shorter duration for testing: `--duration 10`

**For best quality:**
- Use `--fps 60` for smooth animation
- Higher resolution: `--width 3840 --height 2160`
- Full song length (omit `--duration`)

## 🎵 How It Works

1. **Audio Analysis**: Extracts features from your music
   - Overall loudness (RMS)
   - Bass (0-200Hz), Mid (200-2000Hz), Treble (2000Hz+)
   - Beat detection with automatic threshold

2. **Visual Generation**: Creates audio-reactive effects
   - Dynamic color gradients that pulse with the music
   - Animated particles that move with frequency bands
   - Glow effects that respond to beats

3. **Logo Masking**: Your logo acts as a window
   - Preserves original logo proportions
   - Adds subtle glow effects around edges
   - Maintains transparency and smooth edges

4. **Video Encoding**: Combines everything
   - Renders frames using headless browser
   - Synchronizes visual effects with original audio
   - Outputs high-quality H.264/AAC video

## 🔧 Troubleshooting

**No audio in output video?**
- This was fixed in the latest version - all videos now include audio

**Logo looks stretched?**
- Use the SVG converter: `node convert-svg-to-mask.js logo.svg public/mask.png`
- This preserves the original aspect ratio

**Render is too slow?**
- Lower FPS: `--fps 20`
- Smaller resolution: `--width 1280 --height 720`
- Shorter test clips: `--duration 5`

**Browser crashes or black frames?**
- The tool automatically uses Canvas 2D fallback for compatibility
- Ensure you have enough RAM (4GB+ recommended)

**Getting started issues?**
1. Make sure you ran `npm install` and `npm run build`
2. Check that your audio file exists and is playable
3. Try the test command first: `node dist/cli.js --audio public/song.mp3 --duration 3`

## 🎯 Example Workflow

```bash
# 1. Start with a quick test
node dist/cli.js --audio your-song.mp3 --duration 5 --fps 20

# 2. If it works, try your logo
node convert-svg-to-mask.js your-logo.svg public/your-mask.png
node dist/cli.js --audio your-song.mp3 --mask public/your-mask.png --duration 10

# 3. Generate the full video
node dist/cli.js --audio your-song.mp3 --mask public/your-mask.png --fps 60
```

## 📋 Requirements

- Node.js 16+
- 4GB+ RAM recommended
- FFmpeg (included via ffmpeg-static)

## 📄 License

MIT - Feel free to use for personal and commercial projects!

---

**Made something cool?** Share it! This tool works great for:
- Music video intros/outros
- Social media content
- Podcast visualizations  
- Brand animations
- Live stream overlays