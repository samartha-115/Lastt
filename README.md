# Shape Shifter

A minimalist, browser-based interactive web app inspired by Doraemon's 22nd-century **Shape Shifter** gadget. Point the virtual torch at any object on the stage, type what you want it to become, and watch it transform with beam targeting, morph animations, and particle effects.

## Key Features

- **Landing View & Main App Screen**: Includes an introductory overview card (`Landing View`) with a one-sentence explanation, 3-step summary, and launch CTA (`Start Shape Shifting →`), plus top-bar navigation (`Overview` / `Open App`) to switch between the landing page and the interactive stage.
- **Interactive Torch & Beam**:
  - Toggle the torch on/off with the **Turn Torch ON / Turn Torch OFF** button (or press `Space` while in the main app view).
  - Aim across the stage with your mouse or touch (`mousemove` / `touchmove`) to rotate the torch and sweep its SVG light beam.
  - Select objects by hovering in the beam (~160 ms dwell) or clicking/tapping directly on an object (clicking an object also powers on the torch automatically).
- **26 Custom SVG Objects & Fallback Emblem Renderer**:
  - Built-in custom SVG illustrations for **26 objects** (*Dorayaki*, *Coffee Mug*, *Alarm Clock*, *Toy Car*, *Potted Cactus*, *Book*, *Rocket*, *Cat*, *Bicycle*, *Airplane*, *Robot*, *Guitar*, *Castle*, *Butterfly*, *Pizza*, *Ice Cream*, *Doraemon*, *Anywhere Door*, *Tree*, *Crown*, *Diamond*, *UFO*, *Dragon*, *Soccer Ball*, *Laptop*, and *Camera*), alongside alias and prefix matching.
  - Any unrecognized object name renders a deterministic hexagonal hologram emblem with a matched semantic emoji or 2-letter monogram.
- **Morph Animations & Particle FX**: Transformations play CSS out/in morph animations and spawn a blue particle burst on the stage's 2D `<canvas>` overlay.
- **Screen State Previews**: A state toolbar (`Live`, `Empty`, `Loading`, `Finished`, `Error`) lets you inspect and test every stage overlay state directly. Submitting an empty input, `"error"`, `"fail"`, or a name over 32 characters triggers the `Error` state.
- **Quick-Pick Chips**: Displays 6 one-click suggestion chips (*Rocket*, *Cat*, *Doraemon*, *Anywhere Door*, *Bicycle*, *Castle*) beneath the prompt input for instant transformations.
- **Transformation History Log**: Prepends each completed transformation (`From → To`) to the **History** panel, with a **Clear** button to wipe the log.
- **Reset, Sound & Keyboard Controls**:
  - Top-bar **Sound: ON / Sound: OFF** button toggles synthesized Web Audio sound effects (torch power, target lock, and morph tones).
  - Stage **Clear** empties the stage into the `Empty` state; **Reset** restores the 6 default starting objects (*Dorayaki*, *Coffee Mug*, *Alarm Clock*, *Toy Car*, *Potted Cactus*, *Book*).
  - Press `Escape` or click **Cancel** to deselect the active object.
- **Zero-Dependency Static Build**: Pure client-side HTML, CSS, and vanilla JavaScript (SVG, 2D Canvas, and Web Audio API). No build step or backend server is required.

## Getting Started

1. Download or clone this repository.
2. Open [index.html](index.html) directly in any modern web browser (no server or build tools required).

## Usage Guide

1. **Enter the App**: Click **Start Shape Shifting →** on the overview card (or **Open App** in the top navigation bar).
2. **Power On the Torch**: Click **Turn Torch ON** below the stage (or press `Space`).
3. **Target an Object**: Move your cursor or finger across the stage to aim the torch beam at an object, or click/tap an object directly to lock onto it.
4. **Transform It**:
   - Type any target object name in the **Transform Object** input and click **Shape Shift Now**, **or**
   - Click one of the 6 quick-pick suggestion chips to transform immediately.
5. **Manage the Stage & History**:
   - Click **Shift Another** (or switch back to **Live**) after a transformation completes.
   - Use **Clear** / **Reset** above the stage to empty or restore the default 6 objects, and **Clear** in the **History** card to reset the transformation log.

## Project Files

- `index.html` — Page structure for the top bar, landing view, simulation stage, prompt panel, and history list.
- `styles.css` — Minimalist light theme, torch/beam/object styling, state overlays, animations, and responsive breakpoints (`860px` and `600px`).
- `objects.js` — 26 custom SVG object definitions, aliases, emoji/monogram hologram fallback renderer, initial stage objects, and quick suggestions.
- `app.js` — View switching, torch aiming and beam hit detection, state overlay rendering, morph workflow, particle canvas loop, history logging, and keyboard shortcuts.
