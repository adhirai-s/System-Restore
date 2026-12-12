# SYSTEM RESTORE

A dark navy and cyan cyber-tech **2D HTML5 Canvas** game where players diagnose, repair, and restore a damaged computer system across two progressive recovery levels.

---

## 1. Project Overview

**SYSTEM RESTORE** is an interactive 2D puzzle and arcade-recovery game built with **HTML5**, **CSS3**, **JavaScript**, and the **HTML5 Canvas** 2D API. Players control a cyber diagnostic probe inside a glowing terminal workstation, track real-time telemetry in the **System Status** panel and central **Computer Monitor**, and complete critical recovery steps in the exact logical order before the countdown timer expires.

---

## 2. Game Objective

Recover the damaged computer system by identifying errors, selecting the correct restore points, and completing all recovery steps before time runs out:

- Complete every required recovery action in sequence from initial system diagnostics through final reboot.
- Monitor the **System Status** (`SYSTEM`, `RECOVERY`, `SECURITY`), **Diagnostic Log**, and **Recovery Progress** bar to keep track of remaining errors.
- Earn points for accurate selections while avoiding out-of-order mistakes and patrolling cyber hazards.

---

## 3. Level Descriptions

### Level 1 – System Recovery (Tutorial)
- **Goal:** Learn the recovery workflow in a guided **60-second** repair workstation.
- **Recovery Steps (4 Steps in Order):**
  1. **Scan System**
  2. **Identify Errors**
  3. **Select Restore Point**
  4. **Restart System**
- **Features & Scoring:** Highlights the next recommended step with a clear 4-step visual tracker, awards **+100 pts** per correct step (with no penalty for wrong-order practice), and unlocks **Level 2** upon completion.

### Level 2 – Advanced System Recovery (Cyber Challenge)
- **Unlock Requirement:** Unlocks automatically after completing Level 1 (or via Level Selection once unlocked).
- **Goal:** Complete an expanded **5-step** recovery sequence inside a dynamic **90-second** cyber arena while dodging moving firewall hazards.
- **Recovery Steps (5 Steps in Order):**
  1. **Scan System**
  2. **Identify Errors**
  3. **Select Restore Point**
  4. **Verify System Files**
  5. **Restart System**
- **Features & Scoring:** Awards **+150 pts** per correct checkpoint, deducts **-50 pts** for out-of-order activations, displays live per-task instructions and step progress (`S1`–`S5`), and spawns five rotating **red, orange, and yellow** cyber hazards (`-25 pts` on collision).

---

## 4. Game Features

- **Cyber-Tech Main Menu & Instructions:** Three-column Main Menu showcasing **Game Objective**, a damaged **Computer Monitor** illustration, and **Keyboard Controls**, alongside a 6-card beginner-friendly **Instructions** guide with icons, **Level Selection**, and saved stats.
- **Interactive 2D HTML5 Canvas:** Responsive `960×540` (16:9) gameplay area featuring a detailed central computer monitor with live waveforms, scan beams, diagnostic status badges, and animated background circuit traces.
- **System Status & Telemetry HUD:** Live `SYSTEM` (`DAMAGED` / `REPAIRING` / `RESTORED`), `RECOVERY` (`IN PROGRESS` / `COMPLETE`), and `SECURITY` (`ACTIVE` / `VERIFIED` / `ALERT`) indicators with a segmented recovery progress bar.
- **Rolling Score & Digital Clock Timer:** Cyber score display with animated earn/loss delta badges (`+100`, `+150`, `-50`, `-25`) and a digital `MM:SS` countdown clock that pulses in warning red when time drops to `15s` or below.
- **Pause Menu & Independent Level Restart:** Smooth fade-in/fade-out `PAUSED` overlay with **Resume** and **Restart** controls, plus a confirmation dialog that restarts Level 1 or Level 2 independently with timer, score, player position, and progress properly reset.
- **Separate Music, SFX & Mute Controls:** Web Audio API procedural sound effects and cyber-tech background music with dedicated **Music** (`ON`/`OFF`), **SFX** (`ON`/`OFF`), and master **Mute** (`ON`/`OFF`) buttons persisted via `localStorage`.
- **Victory & Game Over Screens:** Celebratory **SYSTEM RESTORED!** final victory screen with glowing particles, **LEVEL 1 VICTORY!**, and **SYSTEM RECOVERY FAILED** Game Over screen with retry support on the exact failed level.
- **Responsive Multi-Device Layout:** Adapts cleanly across desktop, laptop, tablet, and mobile viewports without horizontal scrolling or overlapping text.

---

## 5. Technologies Used

- **HTML5** — Semantic structure for the HUD, Main Menu, 6-card Instructions view, confirmation modals, and `<canvas>` element (`index.html`).
- **CSS3** — Dark navy and cyan neon theme, glowing borders, animations, and responsive breakpoints (`style.css`).
- **JavaScript (ES6+)** — Game loop, state management, collision detection, keyboard/mouse input, Web Audio API synthesis, and `localStorage` persistence (`script.js`).
- **HTML5 Canvas** — Custom 2D rendering of the central computer monitor, status panel, circuit lines, checkpoints, hazards, particle bursts, and overlays.
- **Git & GitHub** — Version control and project hosting.

---

## 6. Controls

### Keyboard Controls
- **`W`** – Move Up
- **`A`** – Move Left
- **`S`** – Move Down
- **`D`** – Move Right
- **`Arrow Keys`** – Movement
- **`Space` / `Enter` / `E`** – Activate highlighted recovery step or checkpoint
- **`P` / `Esc`** – Pause or resume the game (and cancel confirmation prompts)

### Mouse Controls
- **Move Cursor** – Steer the cyber probe indicator inside the Canvas
- **Left-Click** – Select recovery steps, checkpoints, menu options, audio toggles, and HUD/modal buttons

---

## 7. How to Play

1. **Launch the Main Menu:** Open the game to view the Main Menu, your saved High Score & Statistics, **Instructions**, and **Level Selection**.
2. **Start Level 1:** Click **Start Game** (or select **Level 1**). Complete the four steps in order before the `60s` timer reaches zero:
   1. **Scan System**
   2. **Identify Errors**
   3. **Select Restore Point**
   4. **Restart System**
3. **Advance to Level 2:** On the **Level 1 Victory** screen, click **Continue to Level 2** (Level 2 also unlocks in the Main Menu's Level Selection).
4. **Complete Level 2:** Move around the central monitor using `WASD`/`Arrow Keys` or the mouse, dodge the moving red hazards (`-25 pts` per hit), and activate all five checkpoints in order within `90s` without clicking out of order (`-50 pts` per wrong click):
   1. **Scan System**
   2. **Identify Errors**
   3. **Select Restore Point**
   4. **Verify System Files**
   5. **Restart System**
5. **Review Final Stats:** View your score, high score, accuracy, and level times on the **Level 2 Victory** (or **Game Over**) screen, then click **Play Again** or **Main Menu**.

---

## 8. Installation and Running

### Clone the Repository

```bash
git clone <your-repository-url>
cd "System Restore"
```

### Run Using a Local Development Server

Open the project folder and serve `index.html` using any static local server (recommended for consistent `localStorage` and Web Audio behavior):

- **VS Code Live Server:**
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
  Then open `http://localhost:8000/index.html` in your browser.

---

## 9. Game Screenshots

> **Status:** The `screenshots/` folder currently contains no image files yet (only `.gitkeep`). To avoid broken image links, active `![...](screenshots/...)` tags are omitted until real browser captures are saved into `screenshots/`.

| Screen | What It Shows | Target Folder & Status |
| :--- | :--- | :--- |
| **Main Menu** | Cyber-tech `SYSTEM RESTORE` header, **Game Objective**, central **Computer Monitor** SVG, **Keyboard Controls**, **START GAME**, **INSTRUCTIONS**, High Score strip, and **Level Selection** | `screenshots/` *(awaiting capture)* |
| **Level 1 Gameplay** | **System Recovery** tutorial workstation with the larger central monitor, live **System Status** panel, 4-step guide (`Scan → Errors → Restore → Restart`), and highlighted next choice | `screenshots/` *(awaiting capture)* |
| **Level 2 Gameplay** | **Advanced System Recovery** cyber arena with 5 surrounding checkpoints, moving **red/orange/yellow** hazards, live task card, and step progress pips (`S1`–`S5`) | `screenshots/` *(awaiting capture)* |
| **Final Victory Screen** | **`SYSTEM RESTORED!`** celebration modal with glowing particles, congratulatory message, **FINAL SCORE**, full run statistics, **Play Again**, and **Main Menu** | `screenshots/` *(awaiting capture)* |

### Adding Real Screenshots

Once you save your PNG/JPG captures into the `screenshots/` folder, replace the **Target Folder & Status** cells (or add a neat 2×2 gallery below) using relative paths matching your actual filenames, for example:

```markdown
| Main Menu | Level 1 Gameplay |
| :---: | :---: |
| ![Main Menu](screenshots/<your-main-menu-file>.png) | ![Level 1 Gameplay](screenshots/<your-level-1-file>.png) |

| Level 2 Gameplay | Final Victory Screen |
| :---: | :---: |
| ![Level 2 Gameplay](screenshots/<your-level-2-file>.png) | ![Victory Screen](screenshots/<your-victory-file>.png) |
```

---

## 10. Project Structure

```text
System Restore/
├── index.html     # Main HTML layout, HUD, Main Menu, Instructions, Confirm Modal, and Canvas
├── style.css      # Dark navy & cyan cyber-tech styling, animations, and responsive breakpoints
├── script.js      # Game loop, Level 1 & 2 logic, Canvas visuals, Web Audio, and localStorage stats
├── screenshots/   # Folder for project gameplay screenshots
├── .vscode/       # Workspace settings and Live Server extension recommendation
└── README.md      # Project documentation
```

---

## 11. Future Improvements

- **Additional Levels:** Add Level 3+ scenarios featuring multi-node server clusters, timed firewall breaches, and dynamic obstacle patterns.
- **Difficulty Modes:** Introduce Easy, Normal, and Hard presets adjusting timer limits, hazard speeds, and score multipliers.
- **Audio Volume Sliders:** Expand the Music/SFX toggles with independent volume sliders and selectable cyber-tech soundtrack loops.
- **Touch & On-Screen D-Pad:** Add optional on-screen directional controls for mobile and tablet players during Level 2 hazard navigation.
- **Time-Bonus Scoring & Badges:** Award bonus points for fast level completion and unlockable diagnostic achievement badges.
