<div align="center">

# 🏓 Pong

**The 1972 arcade classic, rebuilt in about 280 lines of plain JavaScript.**

No framework, no build step, no install. Open it and play, on a laptop or a phone.

[![Play now](https://img.shields.io/badge/▶_Play_now-pong.toufikhasan.com-22C55E?style=for-the-badge)](http://pong.toufikhasan.com/)

[![HTML5 Canvas](https://img.shields.io/badge/HTML5-Canvas-E34F26?logo=html5&logoColor=white)](#how-its-built)
[![JavaScript](https://img.shields.io/badge/JavaScript-vanilla-F7DF1E?logo=javascript&logoColor=black)](#how-its-built)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

<br />

<img src="screenshorts/screenshort01.png" width="720" alt="Pong game in the browser" />

</div>

---

## How to play

You're the paddle on the left. The computer is on the right. Keep the ball in play.

| | Move your paddle |
|---|---|
| 🖱️ **Mouse** | Move the mouse up and down |
| ⌨️ **Keyboard** | <kbd>↑</kbd> and <kbd>↓</kbd> |
| 📱 **Touch** | Drag your finger up and down on the game |

The **green** counter goes up every time you return the ball. The **red** one goes up every time it gets past you.
Try to keep red at zero for as long as you can.

## What makes it feel right

Pong looks simple, but a few small details decide whether it's fun:

- **A beatable computer.** The opponent doesn't snap to the ball. It eases towards it, so it's quick but not perfect, and you can catch it out with a sharp angle.
- **Same game on any screen.** The court keeps a 900 × 550 shape and resizes with the window. Paddle and ball speeds scale with it, so a phone plays like a desktop.
- **Smooth motion.** The game loop runs on `requestAnimationFrame`, in step with your screen's refresh rate.

## Run it locally

```bash
git clone https://github.com/toufikforyou/pong-game.git
cd pong-game
```

Then open `index.html` in any modern browser. That's it.

If you'd rather serve it, any static server works, for example `python3 -m http.server 8000`.

## How it's built

```text
index.html      the page and the <canvas>
css/style.css   layout and the responsive court
js/script.js    the game: loop, physics, computer paddle, scoring and controls
```

## Contributing

Ideas welcome: sound effects, a two-player mode, or a difficulty setting. See [docs/contribution.md](docs/contribution.md), then open a pull request.

## Author

Built by **MH TOUFIK** · [@toufikforyou](https://github.com/toufikforyou) · [toufikforyou.dev](https://www.toufikforyou.dev)

## License

Released under the [MIT License](LICENSE).
