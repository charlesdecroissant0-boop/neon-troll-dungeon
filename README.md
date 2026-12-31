# Neon Troll Dungeon

*A retro-futuristic arcade dungeon crawler with neon aesthetics*

![Neon Troll Dungeon](screenshot-placeholder.png)

## 🎮 How to Play

### Objective
Navigate through the dungeon levels, collect all neon orbs, and reach the glowing green exit portal. Avoid the patrolling magenta trolls!

### Controls
| Key | Action |
|-----|--------|
| `W` / `↑` | Move Up |
| `A` / `←` | Move Left |
| `S` / `↓` | Move Down |
| `D` / `→` | Move Right |

### Gameplay
- **Collectibles** (★ yellow stars): Worth 100 points each
- **Exit Portal** (green ring): Complete the level, bonus 500×level points
- **Enemies** (🔺 magenta triangles): Patrol set paths, chase if they spot you
- **Lives**: 3 lives, lose one on enemy contact
- **Invulnerability**: Brief flashing period after taking damage

## 📁 File Structure

```
neon-troll-dungeon/
├── index.html      # Main HTML entry point
├── style.css       # Neon/cyberpunk styling with CRT scanlines
├── levels.js       # Level definitions (ES module)
├── engine.js       # Game engine (ES module)
└── README.md       # This file
```

## 🚀 How to Run

Simply open `index.html` in any modern browser:

```bash
# On desktop
open index.html          # macOS
start index.html         # Windows
xdg-open index.html      # Linux

# On Android
# Copy folder to /sdcard/Download/ and open in Chrome
```

No build step, no dependencies, no server required — pure vanilla HTML/CSS/JS.

## 🛠 Tech Stack

- **HTML5 Canvas** — Rendering
- **Vanilla JavaScript (ES Modules)** — Game logic
- **CSS Custom Properties** — Theming
- **requestAnimationFrame** — Game loop
- **No frameworks, no build tools**

## 🎨 Features

- 3 hand-crafted levels with increasing difficulty
- Smooth pixel-perfect movement with interpolation
- Neon glow effects using canvas gradients
- CRT scanline overlay for retro feel
- Enemy AI: patrol paths + line-of-sight chase
- Responsive design (mobile & desktop)
- Score tracking and lives system
- Level transition animations

## 📱 Mobile Support

- Touch-friendly: uses keyboard events (works with Bluetooth keyboards)
- Canvas scales to fit screen while maintaining aspect ratio
- Viewport meta tag configured for mobile browsers

## 📄 License

MIT License — feel free to use, modify, and distribute.

## 👾 Credits

Created as a demo project for vanilla JS game development.
Inspired by classic arcade games and synthwave aesthetics.

---

*Enter the dungeon. Survive the neon.* ⚡