# 🌌 Hextech Portfolio | Dhoby Bumacod

A dark, minimal portfolio with 3D hextech machinery, inspired by Arcane. Gold is structure, cyan is energy.

## 🛠️ Tech Stack
- **Core:** [React](https://react.dev/) + [Vite](https://vite.dev/)
- **3D:** [three.js](https://threejs.org/), with every shape and shader made in code (no model files)
- **Styling:** Vanilla CSS
- **Fonts:** Marcellus, Hanken Grotesk and Noto Sans Tagalog, self-hosted through Fontsource
- **Content:** Data-driven constants in `src/constants/`

## ✨ Sections
- **Hero:** the Hexcore, which bursts open on load, hover or tap and sends a wave through the page.
- **Work:** a pinned timeline. Scrolling moves the hexgates while each job opens in turn.
- **Projects:** crystal plates on an engraved wall that warms up around the cursor.
- **Expertise:** a dial that swings to each discipline as its skills decode.
- **Contact:** the email address is stored encoded and only decoded in the browser.

The glowing rings are written in Baybayin. The words are in `src/hexcore/baybayin.js`.

With reduced motion on, the page holds still. Without WebGL, line art takes the place of the 3D.

## 🚀 Getting Started

1. **Install Dependencies:**
   ```bash
   npm install
   ```

2. **Run Dev Server:**
   ```bash
   npm run dev
   ```

3. **Build for Production:**
   ```bash
   npm run build
   ```

## ✒️ Design Tokens
Defined at the top of `src/hexcore/hexcore.css`.
- **Background:** `#050d1c`, with its own ground colour per section
- **Cyan:** `#47e4d5`
- **Gold:** `#d9ae62`

---
*Developed by **Dhoby Schon Fitz Bumacod** — Engineering resilient solutions from Metro Manila, Philippines.*
