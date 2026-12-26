# AGENTS.md

## Project Overview

This is an interactive professional portfolio with a dark, minimal **Hextech / Arcane** look and 3D details. It is a single-page React application built with Vite, styled with vanilla CSS, with three.js for the 3D.

Sections, all laid out in `src/hexcore/Hexcore.jsx`:
- **Hero**: the 3D Hexcore, which bursts open and sends a wave through the backdrop and title.
- **Work**: pinned timeline; scroll moves the hexgates and picks the job, which then opens on its own.
- **Projects**: three plates with crystals.
- **Expertise**: skill groups around a 3D dial.
- **Contact**: portrait, email (stored base64-encoded, decoded after mount) and links.

---

## Environment & Tech Stack

- **Runtime**: Node.js
- **Package Manager**: `npm` (always use standard `npm` commands, never `yarn` or `pnpm` unless configured)
- **Framework**: React 19 (`react` + `react-dom`)
- **Build Tool**: Vite 8 (uses standard ESM modules)
- **3D**: three.js (loaded after the text; no model files)
- **Styling**: Vanilla CSS (CSS custom properties, keyframe animations)
- **Dev Tools**: ESLint (modern flat config), HMR

---

## Important Commands

Always run these commands from the root directory:

```bash
# Install dependencies
npm install

# Start local development server
npm run dev

# Lint code using ESLint
npm run lint

# Build production bundle
npm run build

# Preview production build locally
npm run preview
```

---

## Project Structure

```
personal-website/
├── AGENTS.md                   # Agent instructions and context (this file)
├── public/                     # Static assets directly copied to root on build
├── src/
│   ├── assets/                 # Image and SVG graphic assets
│   │   ├── photos/
│   │   └── readme-gitfiles/
│   ├── constants/              # Data-driven content
│   │   ├── hexcore.js          # Layout copy and links; builds on the files below
│   │   ├── history.js          # Professional history timeline entries
│   │   ├── projects.jsx        # Projects
│   │   └── tags.js             # Skill categories and project tags
│   ├── hexcore/                # The page
│   │   ├── Hexcore.jsx         # Sections and layout
│   │   ├── hexcore.css         # All styles and design tokens
│   │   ├── scene.js            # Every 3D scene, drawn by one shared renderer
│   │   ├── motifs.js           # Section backdrops
│   │   └── baybayin.js         # Words written on the rings
│   ├── App.jsx                 # Application root component
│   └── main.jsx                # Application entry point
├── eslint.config.js            # Linter configuration (Flat config format)
├── index.html                  # HTML entry page
├── package.json                # Project dependencies and scripts
└── vite.config.js              # Vite bundler configuration
```

---

## Design System & Styling Conventions

This project relies heavily on its unique CSS custom properties defined in `src/hexcore/hexcore.css`. When creating or editing components, follow these conventions:

### Color Palette (Hextech / Piltover Theme)
- **Deep Midnight Background**: `#050d1c` (`--ground`, which each section overrides)
- **Hextech Cyan**: `#47e4d5` (primary interactive elements, active borders, energetic filaments)
- **Piltover Gold**: `#d9ae62` (structure: rings, lines, edges, links)

### UI Styles & Guidelines
- **Shape**: the chevron-notched ring is the signature; section edges, buttons and plates carry the same notch.
- **Reduced motion and no WebGL**: every animation needs a still version, and every 3D view needs its `.fallback` line art.
- **Dynamic Interactions**: Maintain high tactile response on user hover/focus:
  - Concentric rotating elements must animate asynchronously.
  - Hover states should simulate depth via inner-shadow modifications and glow transitions.
- **Responsiveness**: Ensure the design remains cohesive and readable across mobile, tablet, and desktop viewports.

---

## Code Conventions

- **Data-Driven Architecture**: Avoid hardcoding list items (like skills, projects, or work history) directly into the React JSX. Instead, add or update them inside the appropriate module under `src/constants/` (e.g., `history.js`, `tags.js`).
- **CSS Modularity**: Write styling rules in `src/hexcore/hexcore.css` under well-structured semantic selectors. Keep class names clear and descriptive.
- **HMR Compliance**: Ensure components use standard React export defaults to prevent Vite's Hot Module Replacement (HMR) from triggering full-page reloads.

---

## Boundaries

- Do **NOT** install CSS frameworks like TailwindCSS, Bootstrap, or Tailwind-based UI libraries unless explicitly requested by the user. Rely entirely on CSS custom properties and standard Vanilla CSS.
- Ensure that any code changes do not break the high-performance non-linear animations or dynamic lighting effects in the Hero and Project sections.
- Keep dependency additions minimal and always verify standard build steps (`npm run build`) before finishing a task.
