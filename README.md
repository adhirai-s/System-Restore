# SYSTEM RESTORE

> A dark navy and cyan cyber-tech **2D HTML5 Canvas** puzzle-recovery game where players diagnose, repair, and restore a damaged computer system across two timed levels.

![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=flat-square&logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=flat-square&logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-ES6%2B-F7DF1E?style=flat-square&logo=javascript&logoColor=111827)
![HTML5 Canvas](https://img.shields.io/badge/HTML5_Canvas-2D_API-00D4FF?style=flat-square)
![Web Audio API](https://img.shields.io/badge/Web_Audio-Procedural_SFX-22C55E?style=flat-square)

---

## Table of Contents

- [1. Project Overview](#1-project-overview)
- [2. Game Objective](#2-game-objective)
- [3. Main Game Features](#3-main-game-features)
- [4. Level Descriptions](#4-level-descriptions)
- [5. Technologies and Tools](#5-technologies-and-tools)
- [6. Controls](#6-controls)
- [7. How to Play](#7-how-to-play)
- [8. Game Screenshots](#8-game-screenshots)
- [9. Installation and Running](#9-installation-and-running)
- [10. Project Structure](#10-project-structure)
- [11. Project Architecture](#11-project-architecture)
- [12. Future Enhancements](#12-future-enhancements)

---

## 1. Project Overview

**SYSTEM RESTORE** puts you inside a glowing cyber diagnostic terminal tasked with rescuing a compromised computer system before time runs out. Built from the ground up with vanilla **HTML5**, **CSS3**, **JavaScript**, and the **HTML5 Canvas 2D API**, the game blends logical step-sequencing with interactive probe movement, real-time system telemetry, procedural Web Audio feedback, and a responsive cyber-tech interface.

From an animated boot sequence and accessible Main Menu through Level 1 guided repairs, Level 2 firewall-hazard dodging, and a card-based **Game Statistics** breakdown, every screen is designed to feel cohesive, readable, and beginner-friendly.

---

## 2. Game Objective

Restore full health to the damaged computer system before the countdown timer hits zero:

- **Follow the Recovery Order:** Complete every recovery task in the exact logical sequence from initial diagnostics through system reboot.
- **Track System Telemetry:** Monitor the live **System Status** indicators (`SYSTEM`, `RECOVERY`, `SECURITY`), **Diagnostic Log**, and **Recovery Progress** bar (`Done` vs `Remaining` tasks).
- **Maximize Your Score:** Earn points for every accurate selection while avoiding out-of-order mistakes and patrolling cyber hazards in Level 2.

---

## 3. Main Game Features

- **Computer System Boot Animation:** One-time startup sequence (`SYSTEM INITIALIZING`) with an animated monitor core & scan beam, glowing cyan progress bar, and live boot stages (*Checking system files...*, *Loading recovery tools...*, *Initializing security...*, *System ready.*), plus an instant **Enter Terminal Now** skip option and smooth transition to the Main Menu.
- **Cyber-Tech Main Menu & Beginner Guide:** Three-column showcase displaying **Game Objective**, an illustrated **Computer Monitor**, and **Keyboard Controls**, paired with a 6-card **Instructions** screen and **Level Selection** cards.
- **Live Game Statistics Cards:** Dark navy and cyan statistic cards beneath the play screen—and a 2×2 card grid on the **`SYSTEM RESTORED!`** Final Victory screen—tracking **Total Score**, **Completed Levels**, **Recovery Tasks Completed**, and **Incorrect Selections** with `localStorage` persistence and confirmation-protected reset.
- **Animated Level Progress Tracking:** Both the top HUD and Canvas header display the current level (`1 / 2`, `2 / 2`), completed tasks, remaining tasks (`LEFT`), percentage readout, and smooth animated cyan-to-green progress bars with explicit **`LEVEL 1 COMPLETED!`** and **`SYSTEM RESTORED!`** completion screens.
- **Interactive 2D Canvas & Monitor Visuals:** `960×540` (16:9) play area featuring a central diagnostic monitor with per-step animations (scan sweep, error readout, restore lock, file verification blocks, reboot spinner), background circuit traces, and particle effects.
- **Pause, Resume & Independent Restart:** Smooth fade-in/out **PAUSED** overlay that freezes gameplay and timers, plus a confirmation modal allowing Level 1 or Level 2 to restart independently from a clean state.
- **Procedural Sound & Audio Controls:** Web Audio API synthesized cyber-tech music and distinct sound effects for correct steps, errors, step completions, hazards, level victory, and game over—controlled via dedicated **Music**, **SFX**, and master **Mute** toggles (`ON`/`OFF`).
- **Accessibility & Performance:** Visible yellow `:focus-visible` outlines, descriptive `aria-label` and `aria-live` support, `Tab`/Arrow-key menu navigation, non-color status shapes/labels (`✓`, `!`, `✕`, `PAUSED`, `LOW`), offscreen canvas/gradient caching, and responsive desktop/laptop/tablet/mobile layouts.

---

## 4. Level Descriptions

### Level 1 – System Recovery (Repair Tutorial)
- **Time Limit:** `60 seconds`
- **Unlock Status:** Unlocked by default.
- **Required Recovery Tasks (4 Steps in Order):**
  1. `Scan System`
  2. `Identify Errors`
  3. `Select Restore Point`
  4. `Restart System`
- **Gameplay & Scoring:** Highlights the next recommended recovery option, displays live monitor repair animations, awards **+100 pts** per correct step (with no penalty for wrong-order practice), and unlocks **Level 2** upon completion (`LEVEL 1 COMPLETED!`).

### Level 2 – Advanced System Recovery (Cyber Challenge)
- **Time Limit:** `90 seconds`
- **Unlock Status:** Unlocks automatically after completing Level 1.
- **Required Recovery Tasks (5 Steps in Order):**
  1. `Scan System`
  2. `Identify Errors`
  3. `Select Restore Point`
  4. `Verify System Files`
  5. `Restart System`
- **Gameplay & Scoring:** Places checkpoints around the central computer inside a cyber arena guarded by five moving **red, orange, and yellow** warning-triangle hazards (`-25 pts` on collision). Awards **+150 pts** per correct checkpoint, deducts **-50 pts** for out-of-order clicks, and leads to the **`SYSTEM RESTORED!`** Final Victory screen with full statistics.

---

## 5. Technologies and Tools

| Technology / Tool | Purpose in Project |
| :--- | :--- |
| **HTML5** | Defines the semantic game structure in `index.html`, including the boot overlay, top HUD bar, Main Menu, Instructions view, Game Statistics panel, confirmation modals, and `<canvas>` element. |
| **CSS3** | Handles visual styling and responsive design in `style.css`, including the dark navy and cyan neon theme, animations, accessible focus rings, and multi-device breakpoints. |
| **JavaScript (ES6+)** | Powers the core game logic and interactions in `script.js`, managing the animation loop, level states, countdown timers, scoring, collision detection, keyboard/mouse controls, Web Audio sound synthesis, and `localStorage` statistics. |
| **HTML5 Canvas** | Provides custom 2D game rendering inside `#gameCanvas`, drawing the cyber background grid, animated circuits, central monitor, System Status panel, recovery buttons/checkpoints, Level 2 hazards, player indicator, and result overlays. |
| **Git** | Tracks source code changes, commits, and development history locally across iterations. |
| **GitHub** | Hosts the project repository remotely for backup, sharing, and collaboration. |
| **Antigravity** | Used as the AI-assisted development environment for building, refining, reviewing, and organizing project files. |

---

## 6. Controls

### Keyboard Controls
- **`W`** or **`↑`** – Move Up
- **`A`** or **`←`** – Move Left
- **`S`** or **`↓`** – Move Down
- **`D`** or **`→`** – Move Right
- **`Space` / `Enter` / `E`** – Activate the highlighted recovery step or checkpoint
- **`P` / `Esc`** – Pause or resume gameplay (and close open confirmation or instructions views)
- **`Tab` / `Arrow Keys` / `Home` / `End`** – Navigate menu and dialog buttons, **`Enter`/`Space`** to activate

### Mouse Controls
- **Move Cursor** – Steer the player probe inside the Canvas
- **Left-Click** – Select recovery steps/checkpoints, menu buttons, audio toggles, and overlay controls

---

## 7. How to Play

1. **Boot & Main Menu:** Launch the game to watch the short **SYSTEM INITIALIZING** boot sequence (or click **Enter Terminal Now** / press `Enter` to skip directly to the Main Menu).
2. **Read Rules (Optional):** Click **INSTRUCTIONS** for a quick overview of controls, scoring, and hazards, or check the **Keyboard Controls** and **Game Objective** panels right on the Main Menu.
3. **Play Level 1:** Click **START GAME** (or select **Level 1**). Complete `Scan System` → `Identify Errors` → `Select Restore Point` → `Restart System` in order before the `60s` clock expires.
4. **Unlock & Beat Level 2:** Click **Continue to Level 2** on the **LEVEL 1 COMPLETED!** screen. Move between the five surrounding checkpoints using `WASD`/`Arrows` or the mouse, avoid patrolling hazards, and finish all 5 steps in order within `90s`.
5. **Check Results:** View your **Total Score**, **Completed Levels**, **Recovery Tasks Completed**, and **Incorrect Selections** on the **`SYSTEM RESTORED!`** Final Victory screen (or retry from the **SYSTEM RECOVERY FAILED** Game Over screen).

---

## 8. Game Screenshots

> **Note:** The `screenshots/` directory currently contains only `.gitkeep` (no captured `.png` or `.jpg` files yet). Placeholder image links are intentionally omitted so the README contains no broken images.

| Screen | Description | Folder & Capture Status |
| :--- | :--- | :--- |
| **Boot & Main Menu** | `SYSTEM INITIALIZING` startup screen and 3-column Main Menu (**Game Objective**, **Monitor SVG**, **Keyboard Controls**, **START GAME**, **Level Selection**) | `screenshots/` *(ready for capture)* |
| **Level 1 Gameplay** | Guided **System Recovery** screen with central monitor, live **System Status** panel, smooth progress bar, and 4 ordered recovery buttons | `screenshots/` *(ready for capture)* |
| **Level 2 Gameplay** | **Advanced System Recovery** arena featuring 5 checkpoints, patrolling warning-triangle hazards, live **Game Statistics** panel, and task instructions | `screenshots/` *(ready for capture)* |
| **Final Victory Screen** | **`SYSTEM RESTORED!`** victory overlay with celebration particles, high score banner, and 4 dark navy & cyan **Game Statistics** cards | `screenshots/` *(ready for capture)* |

### How to Add Your Captures

1. Open the game in your browser and capture screenshots of the **Main Menu**, **Level 1 Gameplay**, **Level 2 Gameplay**, and **Final Victory Screen**.
2. Save them inside the `screenshots/` folder (for example as PNG files).
3. Replace the table above or add a clean gallery using matching relative paths:

```markdown
| Main Menu | Level 1 Gameplay |
| :---: | :---: |
| ![Main Menu](screenshots/<main-menu>.png) | ![Level 1 Gameplay](screenshots/<level-1>.png) |

| Level 2 Gameplay | Final Victory Screen |
| :---: | :---: |
| ![Level 2 Gameplay](screenshots/<level-2>.png) | ![Victory Screen](screenshots/<victory>.png) |
```

---

## 9. Installation and Running

### 1. Clone the Repository

```bash
git clone <your-repository-url>
cd "System Restore"
```

### 2. Run on a Local Development Server

Serving `index.html` over HTTP is recommended for consistent `localStorage` statistics persistence and Web Audio playback:

- **VS Code Live Server (Recommended):**
  1. Open the `"System Restore"` folder in VS Code.
  2. Right-click `index.html` and select **Open with Live Server**.

- **Node.js (`serve`):**
  ```bash
  npx serve .
  ```

- **Python 3:**
  ```bash
  python -m http.server 8000
  ```
  Then open `http://localhost:8000/index.html` in Google Chrome or any modern browser.

---

## 10. Project Structure

```text
System Restore/
├── index.html     # Boot screen, HUD, Main Menu, Instructions, Game Statistics cards, and Canvas
├── style.css      # Dark navy & cyan cyber-tech theme, boot animations, focus rings, responsive CSS
├── script.js      # Boot controller, game loop, Level 1 & 2 mechanics, Canvas rendering, Web Audio & stats
├── screenshots/   # Directory reserved for real browser gameplay screenshots
├── .vscode/       # Workspace settings and Live Server extension recommendations
└── README.md      # Project documentation
```

---

## 11. Project Architecture

**SYSTEM RESTORE** follows a clean, beginner-friendly **three-file client-side web architecture** with no external libraries or backend server required. Structure, styling, and game logic are separated cleanly into `index.html`, `style.css`, and `script.js`, powered directly by built-in browser APIs (`HTML5 Canvas`, `Web Audio API`, and `localStorage`).

### Architecture Diagram

```text
+-----------------------------------------------------------------------+
|                         SYSTEM RESTORE (Browser)                      |
+-----------------------------------------------------------------------+
|                                                                       |
|  1. index.html (Structure & UI Containers)                            |
|     ├── Top HUD Bar (Level, Score, Digital Timer, Task Progress)      |
|     ├── Screen Frame                                                  |
|     │    ├── #loadingScreen (Boot Animation Overlay)                  |
|     │    ├── #startScreen (Main Menu & Instructions Overlay)          |
|     │    ├── #restartConfirmOverlay (Restart Confirmation Modal)      |
|     │    └── <canvas id="gameCanvas"> (960x540 2D Gameplay Screen)    |
|     ├── #gameStatsPanel (Live 4-Card Statistics Bar)                  |
|     └── Bottom Status Footer                                          |
|                                                                       |
|  2. style.css (Visual Design & Responsive Layout)                     |
|     ├── Dark Navy & Cyan Neon Theme Variables (:root)                 |
|     ├── Boot, HUD, Card & Modal Styling + Focus Indicators            |
|     └── Responsive 16:9 Scaling (Desktop, Laptop, Tablet, Mobile)     |
|                                                                       |
|  3. script.js (Game Engine, Rendering & Controls)                     |
|     ├── Input Listeners (Mouse, Keyboard WASD/Arrows/Space/P/Esc)     |
|     ├── Game State Machine ("start" -> "playing" -> "win"/"gameover") |
|     ├── Update Loop (Timer, Movement, Step Order, Hazard Collisions)  |
|     ├── HTML5 Canvas 2D Renderer (Monitor, Circuits, Hazards, Modals) |
|     ├── DOM Sync (HUD Pills, Progress Bars, Live Statistics Cards)    |
|     ├── Web Audio API Synth (Music Loop + Procedural SFX + Mute)      |
|     └── localStorage (High Score, Lifetime Stats & Sound Preferences) |
+-----------------------------------------------------------------------+
```

### How Each File Works

- **`index.html` — Structure & Semantic Containers:**
  Defines the page layout, top **HUD** (`LEVEL`, `SCORE`, `TIME`, `TASKS`), the `<canvas id="gameCanvas">` (`960×540`) play area, the HTML overlays (**Boot Screen**, **Main Menu**, **Instructions**, and **Restart Confirmation**), the 4-card **Game Statistics** panel, and accessible ARIA attributes (`aria-label`, `aria-live`).
- **`style.css` — Visual Design & Responsive Styling:**
  Controls the visual presentation outside the Canvas—including dark navy backgrounds, cyan neon borders and text glows, CSS keyframe animations (boot ring/beam, HUD pulses, menu transitions), high-visibility `:focus-visible` focus rings, and responsive breakpoints that scale the `16:9` container smoothly across laptop, desktop, tablet, and mobile screens.
- **`script.js` — Game Loop, Logic & Browser APIs:**
  Connects user input, gameplay rules, rendering, audio, and persistence in organized sections:
  - **HTML5 Canvas Usage:** Draws the interactive 2D playfield inside `#gameCanvas`—using offscreen-cached cyber grid backgrounds, animated circuit lines, the live **System Status** panel, the central diagnostic monitor with per-step animations, clickable recovery steps/checkpoints, Level 2 moving hazards, player indicator, and Canvas overlays (**PAUSED**, **LEVEL 1 COMPLETED!**, **`SYSTEM RESTORED!`**, and **SYSTEM RECOVERY FAILED**).
  - **JavaScript Gameplay Control:** Runs a smooth `requestAnimationFrame` loop (`animate` → `update(deltaTime)` → `render(deltaTime)`) that tracks `gameState`, updates countdown timers only while actively playing, moves the player probe, checks Level 2 hazard collisions, validates recovery steps in exact order, updates HUD/statistics cards only when values change, and synthesizes music/SFX via the Web Audio API while saving scores and preferences in `localStorage`.

---

## 12. Future Enhancements

> **Note:** The items listed below are **planned future ideas** for expanding **SYSTEM RESTORE**. None of these enhancements are implemented in the current release yet.

- **1. Additional Recovery Levels:** Planned **Level 3+** stages that build upon Level 1 and Level 2 with longer recovery sequences, tighter countdown timers, and escalating hazard patterns.
- **2. More System Recovery Challenges:** Potential additions such as **Easy / Normal / Hard** difficulty presets, temporary firewall gates that unlock only after specific tasks, and branching repair dependencies.
- **3. New Computer Environments:** Visual themes beyond the single workstation—for example, server-room mainframes, cloud database clusters, and kernel-level diagnostic rooms.
- **4. Improved Visual Effects:** Expanded Canvas particle bursts, enhanced damage/repair glitch transitions on the monitor, and richer ambient circuit lighting effects.
- **5. Additional Sound Effects:** More granular audio cues for individual recovery tools, countdown tension alerts, selectable background synth tracks, and dedicated Music/SFX volume sliders.
- **6. More Interactive Gameplay Elements:** Optional power-ups such as temporary firewall shields, slow-time pickups, bonus diagnostic packets, and multi-stage mini-tasks.
- **7. Improved Mobile Support:** An optional on-screen touch D-pad or drag-to-move joystick and gesture controls tailored for phones and tablets during hazard dodging.
- **8. Additional Player Statistics:** Expanded lifetime tracking such as fastest clear times per level, zero-error win streaks, hazard-dodge counts, and unlockable diagnostic badges.
