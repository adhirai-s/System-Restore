# SYSTEM RESTORE

A dark cyber-tech 2D HTML5 Canvas game where you diagnose and repair a damaged computer system across two progressive recovery levels.

---

## 1. Project Overview

**SYSTEM RESTORE** is a 2D cyber-tech puzzle and recovery game built with HTML5, CSS3, and JavaScript. Players take control of a diagnostic probe inside an interactive workstation interface and must restore a corrupted computer system by executing the proper recovery steps in the correct sequence before the countdown timer expires.

---

## 2. Game Objectives

- **Primary Objective:** Recover the damaged computer system by completing all required recovery steps in the exact logical order before time runs out.
- **Level 1 Challenge (Repair Tutorial):** Diagnose a damaged workstation, resolve four active system errors within **60 seconds**, and unlock Level 2.
- **Level 2 Challenge (Cyber Challenge):** Navigate a hazardous cyber arena around the central monitor, reach five recovery checkpoints in order within **90 seconds**, avoid moving red cyber hazards, and prevent score penalties from wrong selections or hazard collisions.

---

## 3. Game Features

- **Two Playable Levels:**
  - **Level 1 – System Recovery:** Guided computer repair tutorial with 4 recovery steps (`Scan System` → `Identify Errors` → `Select Restore Point` → `Restart System`).
  - **Level 2 – Advanced System Recovery:** Unlocks after completing Level 1, adding a 5th step (`Verify System Files` before `Restart System`) inside a dynamic hazard arena.
- **Interactive 2D Canvas:** Responsive `960×540` (16:9) HTML5 Canvas featuring a central computer monitor with live waveforms, scan beams, glitch effects, error logs, animated blue circuit traces, and floating score popups.
- **Keyboard Movement & Mouse Interaction:** Move the cyber probe indicator smoothly using **WASD** or **Arrow Keys**, or aim and click directly with the mouse.
- **Recovery Checkpoints:** Interactive recovery pads linked to the central computer monitor with step-specific animations (sector scan sweep, detected error readout, restore point lock, file checksum verification, and system reboot).
- **Cyber Hazards:** Five moving red/orange hazards patrolling the Level 2 arena with collision detection, warning alerts, screen shake, and `-25` point penalties.
- **Score and Countdown Timer:** Real-time HUD displaying current level, score, countdown timer (`60s` in Level 1, `90s` in Level 2), and visual step progress.
- **High Score and Statistics:** Automatically saves `High Score`, `Steps Completed`, `Correct / Incorrect Selections`, and level completion times in browser `localStorage`, with an in-menu **Reset Statistics** confirmation option.
- **Sound Effects and Mute Control:** Procedural Web Audio API sound effects (correct step, step completion, error buzz, hazard hit, level completion, game over) and soft cyber-tech background music that stays muted until the game starts, paired with **Mute / Unmute** and **Music: On / Off** buttons.
- **Victory and Game Over Screens:** Dedicated Level 1 Victory, Level 2 Victory, and Game Over screens displaying final statistics, time taken, high score status, **Continue to Level 2**, **Play Again**, and **Main Menu** actions.

---

## 4. Technologies Used

- **HTML5** — Semantic page structure, HUD, Main Menu, Instructions view, and `<canvas>` element (`index.html`).
- **CSS3** — Dark cyber-tech styling, neon glow effects, and responsive viewport scaling (`style.css`).
- **JavaScript (ES6+)** — Game loop, state management, keyboard/mouse input, Web Audio API sound synthesis, and `localStorage` persistence (`script.js`).
- **HTML5 Canvas** — 2D rendering of the central computer monitor, circuit board animations, checkpoints, hazards, and end-game modals.
- **Git & GitHub** — Version control and repository hosting.

---

## 5. Controls

| Action | Keyboard | Mouse |
| :--- | :--- | :--- |
| **Move Player Indicator** | `Arrow Keys` or `W` `A` `S` `D` | Move cursor inside the Canvas |
| **Select / Activate Step** | `Space`, `Enter`, or `E` on a checkpoint | Left-click a recovery step / checkpoint |
| **Pause / Resume** | `P` or `Esc` | Click **Pause** / **Resume** in the HUD |
| **Audio Controls** | — | Click **Mute / Unmute** or **Music: On / Off** |
| **Menu & Restart** | — | Click **Restart Game** or **Main Menu** |

---

## 6. How to Play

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

## 7. Installation and Running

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

## 8. Screenshots (Placeholders)

> **Note:** Replace the placeholder image files below with real browser captures saved inside the `screenshots/` folder.

### Main Menu
*Cyber-tech main menu with High Score & Statistics strip, Start Game, Instructions, and Level Selection.*

![Main Menu](screenshots/main-menu.png)

### Level 1 Gameplay
*Guided repair tutorial featuring the central workstation monitor, System Status Panel, and four recovery steps.*

![Level 1 Gameplay](screenshots/level-1.png)

### Level 2 Gameplay
*Advanced cyber challenge arena with five surrounding recovery checkpoints, moving blue energy patterns, and red cyber hazards.*

![Level 2 Gameplay](screenshots/level-2.png)

### Victory Screen
*Level completion and final statistics summary displaying score, high score, steps completed, and level time taken.*

![Victory Screen](screenshots/victory.png)

---

## Project Structure

```text
System Restore/
├── index.html     # Main HTML layout, HUD, Main Menu, Instructions, and Canvas
├── style.css      # Cyber-tech dark neon styling and responsive layout
├── script.js      # Game loop, Level 1 & 2 logic, animations, Web Audio, and localStorage stats
├── screenshots/   # Folder for browser screenshots (main-menu.png, level-1.png, level-2.png, victory.png)
└── README.md      # Project documentation
```
