# Audio Visualizer

A real-time white desktop music visualizer for PecoFence (`layer: "web"`) with 10 switchable styles and Material 3 Expressive hover controls.

## Styles

- **Lines** — dense thin vertical spectrum lines
- **Lano** — solid rounded-cap equalizer bars resting as minimal pills when quiet
- **Monstercat** — sharp-cornered high-contrast vertical spectrum bars
- **Cube** — segmented white LED brick equalizer
- **Wave** — symmetrical smooth glowing waveform
- **Dots** — white dot-matrix spectrum with floating peak dots
- **TrapNation** — multi-layer smooth radial spectrum with upper bass lobes, stardust particles, and the current track's album cover in the center
- **Frost** — flat glowing baseline with soft blurred mist rising above it
- **Ocean** — smooth solid mountain-like spectrum silhouette on a flat baseline
- **The Dark Triad** — rotating white triangle with continuous outward spectrum lines and stationary center title

Hover over the fence to switch styles (`‹` / `›`), sensitivity (`Auto`, `x1.0`, `x1.7`, `x2.6`), or start built-in audio capture.

## Audio Sources

1. **Built-in System Audio (`Sys`)** — works out of the box with no extra downloads. Click `Sys` and choose a screen/window with **Share system audio** enabled (`getDisplayMedia`, video track is stopped immediately; only audio is analyzed locally with Web Audio `AnalyserNode`).
2. **Built-in Microphone / Stereo Mix (`Mic`)** — works out of the box with a microphone, Stereo Mix, or virtual audio cable (`getUserMedia` + Web Audio `AnalyserNode`).
3. **Optional Local Audio Bridge (`127.0.0.1:18765`)** — for zero-click automatic Windows WASAPI loopback capture and TrapNation album art, run the open-source companion bridge:
   https://github.com/sxk-sxk/pecofence-audio-visualizer-bridge

Animations and polling pause automatically while the fence is hidden.

## Permissions & Privacy

- `screen`: used only when you click `Sys` to capture system audio via `getDisplayMedia`; the video track is discarded immediately and audio is analyzed purely in memory on your PC.
- `microphone`: used only when you click `Mic` to capture microphone or Stereo Mix audio via `getUserMedia`; audio is analyzed purely in memory on your PC and never recorded or transmitted.
- `local.loopback` (`Audio Visualizer Bridge`, port `18765`): sends local HTTP `GET /fft` and `GET /cover/<name>` requests (the cached cover filename only) to `Audio Visualizer Bridge` on `127.0.0.1:18765` on this computer to receive 32-band FFT amplitudes and the current track's album cover. Nothing is sent over the internet.
- `links` (`github.com`): clicking the offline status badge opens the companion bridge repository on GitHub.
- `media: "read"`: reads the currently playing track's title, artist, and cover from Windows Media Session to display the optional track pill and the TrapNation center cover.
