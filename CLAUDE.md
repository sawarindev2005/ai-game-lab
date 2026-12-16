# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

AI GAME LAB is a website for a Thai kids' class, "สร้างเกมด้วย AI": a retro pixel / dinosaur site with a playable game menu and a page that links to a Google Form for submitting work. All UI text is Thai, and the teacher (the user) writes in Thai. It is deployed on Vercel (Vite preset, output `dist/`) from the GitHub repo, so pushing to `main` redeploys the site.

## Commands

```powershell
npm install        # three.js is a dependency; the build fails to resolve "three" if node_modules is stale
npm run dev        # http://localhost:5173
npm run build      # outputs dist/; the BlockLand chunk-size warning is expected
npm run preview
```

There are no tests and no linter. Check changes with `npm run build` and by opening the page in the browser. The user often has their own `npm run dev` running on :5173. Reuse it, because a second Vite instance fails with a command-lock error.

## Architecture

- **Stack:** React 19, Vite, and react-router-dom with a **HashRouter** (`#/games/:id`). `base: './'`, so the build works from any path and needs no server rewrites. There is no UI library, no image files and no audio files.
- **Everything is drawn in code.** Sprites in `src/lib/sprites.js` are arrays of strings (one letter = one pixel) plus a palette object. The same data renders as SVG through `components/PixelSprite.jsx` or on canvas through `drawSprite()`.
- **No emoji anywhere in the UI.** Use the coloured pixel icons in `src/lib/icons.js`. In JSX, use `<PixelIcon name="PLAY" />`. On canvas, use `iconLabel(ctx, ICONS.PLAY, 'text', cx, cy)` from `games/shared.js`. Each icon is `make(rows, palette)`, and `make()` adds the dark outline automatically. Plain text symbols such as ★ ← ✕ ☰ are fine.
- **Theme (dark/light):** `data-theme` on `<html>` is set by `lib/theme.js` (`applyTheme`, `setTheme`, `useTheme`, `useTokens`). It is stored under localStorage `agl-theme`, and the first visit is always dark. Colours live in three places that must stay in sync:
  - CSS variables in `styles/global.css` for the page;
  - `TOKENS` in `theme.js` for the colours of the SVG pixel art;
  - `GAME_THEMES` / `gameTheme()` in `games/shared.js` for canvas games. Canvas games read the theme every frame, so a mid-game toggle recolours them.
- **Games:** each game lives in its own folder under `src/games/` and is listed in `games/registry.js`. The `GAMES` entries hold the id, Thai text, level, controls, a `thumb` sprite and the `component`. `hidden: true` hides a game from the menu, but `#/games/<id>` still works. `pages/Play.jsx` renders the component inside `<Suspense>`, which is how the lazily loaded `BlockLand` (three.js) is handled. Each game is one of three kinds:
  - DOM-based with its own CSS, like `DinoMemory` and `EggPop`;
  - a single `<canvas>` with a fixed logical size (`setupCanvas(cvs, W, H)` and a `requestAnimationFrame` loop in `useEffect`), like `DinoJump`, `FruitCatch`, `WormRush` and `RoadSmash`. Canvas UI uses the local `button()` / `hz()` helpers, which take an optional `icon`;
  - `BlockLand`: three.js WebGL plus a 2D overlay canvas for the HUD, with the world data in `world.js`.
- **Shared libs:** `lib/sound.js` makes 8-bit Web Audio sound effects (`sfx.*`, plus the engine hum for RoadSmash), and mute is stored under `agl-muted`. Best scores and saves use localStorage keys prefixed `agl-`, through `loadBest` / `saveBest`.
- **Submit page:** `pages/Submit.jsx` holds `FORM_URL`, the Google Form. Embedding the form in an iframe only shows a Google sign-in screen, because the form requires login, so the main button opens it in a new tab.

## Conventions

- Comments and game-tuning constants are often in Thai. Each game exposes its settings at the top of the file so the kids can tweak them.
- Several files use CRLF line endings, and git has `core.autocrlf=true`. When doing scripted find-and-replace on multi-line strings, match `\r\n`.
- Visible text should be in Thai. Use the Mitr font for Thai text, and use Press Start 2P only for Latin pixel headings, because that font has no Thai glyphs.
