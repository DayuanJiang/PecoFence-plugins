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

Hover over the fence to switch styles (`‹` / `›`) or sensitivity (`Auto`, `x1.0`, `x1.7`, `x2.6`).

## Local Audio Bridge

WebView2 cannot capture Windows system loopback audio directly. To visualize all system audio in real time, run the companion open-source Windows WASAPI loopback bridge on `127.0.0.1:18765`:

https://github.com/sxk-sxk/pecofence-audio-visualizer-bridge

Without the bridge running, the visualizer stays in a calm breathing idle animation and consumes minimal resources. Animations and polling stop automatically while the fence is hidden.

## Permissions & Privacy

- `local.loopback` (`Audio Visualizer Bridge`, port `18765`): sends local HTTP `GET /fft` and `GET /cover/<name>` requests (the cached cover filename only) to `Audio Visualizer Bridge` on `127.0.0.1:18765` on this computer to receive 32-band FFT amplitudes and the current track's album cover. Nothing is sent over the internet.
- `media: "read"`: reads the currently playing track's title, artist, and cover from Windows Media Session to display the optional track pill and the TrapNation center cover.
