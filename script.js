const canvas = document.getElementById("game-canvas");
const ctx = canvas.getContext("2d");

const GAME_WIDTH = canvas.width;
const GAME_HEIGHT = canvas.height;

const ARENA = {
  x: 36,
  y: 28,
  width: GAME_WIDTH - 72,
  height: GAME_HEIGHT - 56,
};

const THEME = {
  bg: "#050b14",
  arenaBg: "#07101f",
  grid: "rgba(14, 165, 233, 0.08)",
  trace: "rgba(14, 165, 233, 0.3)",
  traceGlow: "#00e5ff",
  restored: "#22c55e",
  danger: "#ff3b5c",
  warning: "#f59e0b",
  nodeFill: "#081426",
  textPrimary: "#e0f2fe",
  textAccent: "#00e5ff",
  textMuted: "#64748b",
  font: "JetBrains Mono, Consolas, monospace",
};

const INITIAL_TIME = 90;

const gameState = {
  screen: "menu", // "menu" | "playing" | "restored" | "lost"
  level: 1,
  level2Unlocked: false,
  soundEnabled: true,
  restoreStep: 1, // 1: SCAN, 2: PATCH, 3: REBOOT
  restoredCount: 0,
  displayProgress: 0, // Smoothly animated 0..100
  score: 0,
  timeRemaining: INITIAL_TIME,
};

// DOM Elements
const mainMenuEl = document.getElementById("main-menu");
const instructionsModalEl = document.getElementById("instructions-modal");
const levelCompleteModalEl = document.getElementById("level-complete-modal");
const completeTitleEl = document.getElementById("complete-title");
const completeSubtitleEl = document.getElementById("complete-subtitle");
const completeScoreEl = document.getElementById("complete-score");
const completeRecoveryEl = document.getElementById("complete-recovery");
const btnContinue = document.getElementById("btn-continue");
const gameOverModalEl = document.getElementById("game-over-modal");
const gameOverScoreEl = document.getElementById("gameover-score");
const btnRestart = document.getElementById("btn-restart");
const btnHudMute = document.getElementById("btn-hud-mute");
const btnStart = document.getElementById("btn-start");
const btnInstructions = document.getElementById("btn-instructions");
const btnCloseInstructions = document.getElementById("btn-close-instructions");
const btnSound = document.getElementById("btn-sound");
const hudStatusEl = document.getElementById("hud-status");
const hudScoreEl = document.getElementById("hud-score");
const hudTimerEl = document.getElementById("hud-timer");
const hudProgressBarEl = document.getElementById("hud-progress-bar");
const hudProgressTextEl = document.getElementById("hud-progress-text");

function updateHUD() {
  hudScoreEl.textContent = String(gameState.score).padStart(4, "0");

  const mins = Math.floor(gameState.timeRemaining / 60);
  const secs = Math.ceil(gameState.timeRemaining % 60) % 60;
  hudTimerEl.textContent = `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  hudTimerEl.style.color = gameState.timeRemaining <= 10 ? THEME.danger : "";

  const total = interactiveObjects.length;
  const pct = Math.round((gameState.restoredCount / total) * 100);
  hudProgressBarEl.style.width = `${pct}%`;
  hudProgressTextEl.textContent = `${pct}%`;

  hudStatusEl.classList.remove("status-damaged", "status-recovering", "status-restored");
  if (gameState.screen === "lost") {
    hudStatusEl.textContent = "FAILED";
    hudStatusEl.classList.add("status-damaged");
    hudProgressBarEl.classList.remove("complete");
  } else if (gameState.restoredCount >= total) {
    hudStatusEl.textContent = "RESTORED";
    hudStatusEl.classList.add("status-restored");
    hudProgressBarEl.classList.add("complete");
  } else if (gameState.restoredCount > 0) {
    hudStatusEl.textContent = "RECOVERING";
    hudStatusEl.classList.add("status-recovering");
    hudProgressBarEl.classList.remove("complete");
  } else {
    hudStatusEl.textContent = "DAMAGED";
    hudStatusEl.classList.add("status-damaged");
    hudProgressBarEl.classList.remove("complete");
  }
}

// Lightweight Web Audio synth for cyber UI, alerts, success & ambient music
let audioCtx = null;
let bgmTimer = null;
const bgmNotes = [110, 130.81, 146.83, 164.81, 196, 164.81, 146.83, 130.81];
let bgmStep = 0;

function ensureAudioContext() {
  if (!audioCtx) {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return null;
    audioCtx = new AudioContextClass();
  }
  if (audioCtx.state === "suspended") {
    audioCtx.resume();
  }
  return audioCtx;
}

function playTone(freq, duration = 0.08, type = "sine", volume = 0.08) {
  if (!gameState.soundEnabled) return;
  const ctxAudio = ensureAudioContext();
  if (!ctxAudio) return;

  const osc = ctxAudio.createOscillator();
  const gain = ctxAudio.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, ctxAudio.currentTime);
  gain.gain.setValueAtTime(volume, ctxAudio.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctxAudio.currentTime + duration);

  osc.connect(gain);
  gain.connect(ctxAudio.destination);
  osc.start();
  osc.stop(ctxAudio.currentTime + duration);
}

function playRestoreSuccessSound() {
  playTone(523.25, 0.12, "triangle", 0.08);
  setTimeout(() => playTone(659.25, 0.14, "triangle", 0.08), 70);
  setTimeout(() => playTone(783.99, 0.2, "sine", 0.09), 140);
}

function playAlertSound() {
  playTone(220, 0.1, "sawtooth", 0.06);
  setTimeout(() => playTone(180, 0.14, "sawtooth", 0.06), 90);
}

function startBackgroundMusic() {
  if (!gameState.soundEnabled || bgmTimer) return;
  ensureAudioContext();
  bgmTimer = setInterval(() => {
    if (!gameState.soundEnabled || gameState.screen !== "playing") return;
    const freq = bgmNotes[bgmStep % bgmNotes.length];
    bgmStep += 1;
    playTone(freq, 0.35, "sine", 0.025);
  }, 420);
}

function stopBackgroundMusic() {
  if (bgmTimer) {
    clearInterval(bgmTimer);
    bgmTimer = null;
  }
}

function syncSoundUI() {
  const label = gameState.soundEnabled ? "SOUND: ON" : "SOUND: OFF";
  btnSound.setAttribute("aria-pressed", String(gameState.soundEnabled));
  btnSound.querySelector(".btn-text").textContent = label;
  btnHudMute.setAttribute("aria-pressed", String(gameState.soundEnabled));
  btnHudMute.querySelector(".btn-text").textContent = label;
}

// Menu Interactions
btnStart.addEventListener("click", () => {
  playTone(660, 0.12, "triangle", 0.1);
  gameState.screen = "playing";
  mainMenuEl.classList.add("hidden");
  instructionsModalEl.classList.add("hidden");
  updateHUD();
}

function deductPoints(amount = 25) {);

btnInstructions.addEventListener("click", () => {
  playTone(520, 0.08, "sine", 0.08);
  mainMenuEl.classList.add("hidden");
  instructionsModalEl.classList.remove("hidden");
});

btnCloseInstructions.addEventListener("click", () => {
  playTone(440, 0.08, "sine", 0.08);
  instructionsModalEl.classList.add("hidden");
  mainMenuEl.classList.remove("hidden");
});

btnContinue.addEventListener("click", () => {
  if (!gameState.level2Unlocked) return;
  playTone(660, 0.12, "triangle", 0.1);
  levelCompleteModalEl.classList.add("hidden");
  if (gameState.level === 1) {
    startLevel(2);
  } else {
    gameState.score = 0;
    startLevel(1);
  }
});

btnRestart.addEventListener("click", () => {
  playTone(660, 0.12, "triangle", 0.1);
  gameOverModalEl.classList.add("hidden");
  gameState.score = 0;
  startLevel(1);
});

function toggleSound() {
  gameState.soundEnabled = !gameState.soundEnabled;
  syncSoundUI();
  if (gameState.soundEnabled) {
    playTone(580, 0.09, "sine", 0.08);
    if (gameState.screen === "playing") startBackgroundMusic();
  } else {
    stopBackgroundMusic();
  }
}

btnSound.addEventListener("click", toggleSound);
btnHudMute.addEventListener("click", toggleSound);

const input = {
  keys: new Set(),
  mouse: { x: 0, y: 0, hoveredTarget: null },
};

// Player Repair Drone sprite state
const player = {
  x: 240,
  y: 270,
  radius: 14,
  speed: 220,
  pulseTimer: 0,
  targetX: null,
  targetY: null,
  pendingNode: null,
};

function getCanvasCoords(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * GAME_WIDTH,
    y: ((event.clientY - rect.top) / rect.height) * GAME_HEIGHT,
  };
}

function isPointInMonitor(x, y) {
  const cx = GAME_WIDTH / 2;
  const cy = GAME_HEIGHT / 2;
  return x >= cx - 100 && x <= cx + 100 && y >= cy - 78 && y <= cy + 62;
}

function repairNode(obj) {
  if (obj.repaired) return;

  // In Level 2, require restoring nodes in sequence: OBJ-CPU -> OBJ-GPU -> OBJ-PWR
  if (gameState.level >= 2) {
    const expectedNode = interactiveObjects[gameState.restoredCount];
    if (expectedNode && obj.id !== expectedNode.id) {
      deductPoints(25);
      return;
    }
  }

  obj.repaired = true;
  gameState.restoredCount += 1;
  gameState.score += 250;
  player.pulseTimer = 0.35;
  playTone(920, 0.16, "sine", 0.1);

  if (gameState.restoredCount === 1) gameState.restoreStep = 2;
  if (gameState.restoredCount >= interactiveObjects.length) {
    gameState.restoreStep = 3;
    gameState.score += 500;
    gameState.screen = "restored";
    if (gameState.level === 1) {
      gameState.level2Unlocked = true;
    }
    playTone(1040, 0.25, "triangle", 0.12);

    completeTitleEl.textContent =
      gameState.level === 1 ? "LEVEL 1 COMPLETED" : "SYSTEM RESTORED!";
    completeSubtitleEl.textContent =
      gameState.level === 1
        ? "System core stabilized. Level 2 is now unlocked."
        : "Victory! All system sectors have been successfully restored.";
    completeScoreEl.textContent = String(gameState.score).padStart(4, "0");
    completeRecoveryEl.textContent = "100%";
    btnContinue.querySelector(".btn-text").textContent =
      gameState.level === 1 ? "CONTINUE TO LEVEL 2" : "RESTART GAME";
    levelCompleteModalEl.classList.remove("hidden");
  }

  updateHUD();
}

function deductPoints(amount = 25) {

// Level 2 moving obstacles & pulsing hazard zones
const movingObstacles = [
  { x: 320, y: 165, vx: 130, vy: 0, minX: 250, maxX: 710, radius: 13 },
  { x: 640, y: 375, vx: -130, vy: 0, minX: 250, maxX: 710, radius: 13 },
];

const hazardZones = [
  { x: 205, y: 110, radius: 34, phase: 0 },
  { x: 755, y: 270, radius: 34, phase: Math.PI * 0.66 },
  { x: 205, y: 430, radius: 34, phase: Math.PI * 1.33 },
];

let damageCooldown = 0;

function startLevel(levelNum) {
  gameState.level = levelNum;
  gameState.screen = "playing";
  gameState.restoreStep = 1;
  gameState.restoredCount = 0;
  gameState.displayProgress = 0;
  gameState.timeRemaining = levelNum === 1 ? 90 : 60;
  damageCooldown = 0;

  player.x = 240;
  player.y = 270;
  player.targetX = null;
  player.targetY = null;
  player.pendingNode = null;

  for (const obj of interactiveObjects) {
    obj.repaired = false;
  }

  updateHUD();
}

function deductPoints(amount = 25) {
  gameState.score = Math.max(0, gameState.score - amount);
  playTone(220, 0.12, "sawtooth", 0.06);
  updateHUD();
}

function deductPoints(amount = 25) {

function interactWithMonitor() {
  if (gameState.screen !== "playing") return;
  player.pulseTimer = 0.35;
  if (gameState.restoredCount >= interactiveObjects.length) {
    playTone(1040, 0.2, "triangle", 0.12);
  } else {
    deductPoints(25);
  }
}

// Interactive repairable objects placed near system components
const interactiveObjects = [
  { id: "OBJ-CPU", x: 205, y: 110, radius: 13, repaired: false, label: "CPU PATCH" },
  { id: "OBJ-GPU", x: 755, y: 270, radius: 13, repaired: false, label: "GPU SYNC" },
  { id: "OBJ-PWR", x: 205, y: 430, radius: 13, repaired: false, label: "PWR CELL" },
];

function triggerRestorePulse() {
  const targetProgress = (gameState.restoredCount / interactiveObjects.length) * 100;
  gameState.displayProgress += (targetProgress - gameState.displayProgress) * Math.min(1, dt * 6);

  if (gameState.screen !== "playing") return;
  player.pulseTimer = 0.35;
  playTone(720, 0.1, "triangle", 0.07);

  for (const obj of interactiveObjects) {
    if (!obj.repaired) {
      const dist = Math.hypot(player.x - obj.x, player.y - obj.y);
      if (dist <= 44) {
        repairNode(obj);
        return;
      }
    }
  }

  if (isPointInMonitor(player.x, player.y) || Math.hypot(player.x - GAME_WIDTH / 2, player.y - GAME_HEIGHT / 2) <= 125) {
    interactWithMonitor();
    return;
  }

  deductPoints(25);
}

canvas.addEventListener("mousemove", (event) => {
  const pos = getCanvasCoords(event);
  input.mouse.x = pos.x;
  input.mouse.y = pos.y;

  let hovered = null;
  for (const obj of interactiveObjects) {
    if (!obj.repaired && Math.hypot(pos.x - obj.x, pos.y - obj.y) <= obj.radius + 8) {
      hovered = obj.id;
      break;
    }
  }
  if (!hovered && isPointInMonitor(pos.x, pos.y)) {
    hovered = "MONITOR";
  }

  input.mouse.hoveredTarget = hovered;
  canvas.style.cursor = hovered ? "pointer" : "crosshair";
});

canvas.addEventListener("click", (event) => {
  const targetProgress = (gameState.restoredCount / interactiveObjects.length) * 100;
  gameState.displayProgress += (targetProgress - gameState.displayProgress) * Math.min(1, dt * 6);

  if (gameState.screen !== "playing") return;
  const pos = getCanvasCoords(event);

  for (const obj of interactiveObjects) {
    if (Math.hypot(pos.x - obj.x, pos.y - obj.y) <= obj.radius + 10) {
      if (obj.repaired) {
        deductPoints(25);
        return;
      }
      if (Math.hypot(player.x - obj.x, player.y - obj.y) <= 44) {
        repairNode(obj);
      } else {
        player.targetX = obj.x;
        player.targetY = obj.y;
        player.pendingNode = obj;
        playTone(600, 0.06, "sine", 0.05);
      }
      return;
    }
  }

  if (isPointInMonitor(pos.x, pos.y)) {
    interactWithMonitor();
    return;
  }

  player.targetX = pos.x;
  player.targetY = pos.y;
  player.pendingNode = null;
});

window.addEventListener("keydown", (event) => {
  input.keys.add(event.code);
  if ((event.code === "Space" || event.code === "Enter") && !event.repeat) {
    triggerRestorePulse();
  }
});

window.addEventListener("keyup", (event) => {
  input.keys.delete(event.code);
});

// Circuit board traces connecting surrounding components to the central monitor
const circuitTraces = [
  { points: [[130, 110], [250, 110], [310, 170], [390, 170]], pulseOffset: 0.1 },
  { points: [[830, 110], [710, 110], [650, 170], [570, 170]], pulseOffset: 0.55 },
  { points: [[130, 430], [250, 430], [310, 370], [390, 370]], pulseOffset: 0.3 },
  { points: [[830, 430], [710, 430], [650, 370], [570, 370]], pulseOffset: 0.8 },
  { points: [[130, 270], [260, 270], [320, 270], [390, 270]], pulseOffset: 0.2 },
  { points: [[830, 270], [700, 270], [640, 270], [570, 270]], pulseOffset: 0.65 },
  { points: [[480, 72], [480, 150]], pulseOffset: 0.4 },
  { points: [[480, 468], [480, 372]], pulseOffset: 0.9 },
];

// System hardware components around the circuit board
const systemComponents = [
  { id: "CPU", label: "CPU CORE", x: 76, y: 78, w: 92, h: 62, status: "warn", icon: "cpu" },
  { id: "RAM", label: "RAM BANK", x: 792, y: 78, w: 92, h: 62, status: "ok", icon: "ram" },
  { id: "IO", label: "I/O BUS", x: 76, y: 239, w: 92, h: 62, status: "ok", icon: "io" },
  { id: "GPU", label: "GPU NODE", x: 792, y: 239, w: 92, h: 62, status: "warn", icon: "gpu" },
  { id: "PWR", label: "POWER UNIT", x: 76, y: 400, w: 92, h: 62, status: "danger", icon: "pwr" },
  { id: "BIOS", label: "BIOS CHIP", x: 792, y: 400, w: 92, h: 62, status: "ok", icon: "bios" },
];

let elapsed = 0;
let lastTimestamp = 0;

function update(dt) {
  elapsed += dt;

  if (player.pulseTimer > 0) {
    player.pulseTimer = Math.max(0, player.pulseTimer - dt);
  }

  const targetProgress = (gameState.restoredCount / interactiveObjects.length) * 100;
  gameState.displayProgress += (targetProgress - gameState.displayProgress) * Math.min(1, dt * 6);

  if (gameState.screen !== "playing") return;

  if (gameState.restoredCount < interactiveObjects.length) {
    gameState.timeRemaining = Math.max(0, gameState.timeRemaining - dt);
    if (gameState.timeRemaining <= 0) {
      gameState.screen = "lost";
      playTone(160, 0.35, "sawtooth", 0.12);
      gameOverScoreEl.textContent = String(gameState.score).padStart(4, "0");
      gameOverModalEl.classList.remove("hidden");
    }
    updateHUD();
  }

  if (damageCooldown > 0) {
    damageCooldown = Math.max(0, damageCooldown - dt);
  }

  // Level 2 moving obstacles & hazard collisions
  if (gameState.level >= 2) {
    for (const obs of movingObstacles) {
      obs.x += obs.vx * dt;
      if (obs.x <= obs.minX || obs.x >= obs.maxX) {
        obs.vx *= -1;
        obs.x = Math.max(obs.minX, Math.min(obs.maxX, obs.x));
      }
      if (damageCooldown <= 0 && Math.hypot(player.x - obs.x, player.y - obs.y) <= player.radius + obs.radius) {
        damageCooldown = 1.0;
        deductPoints(50);
      }
    }

    for (const hz of hazardZones) {
      const cycle = Math.sin(elapsed * 2.2 + hz.phase);
      if (cycle > 0.72 && damageCooldown <= 0 && Math.hypot(player.x - hz.x, player.y - hz.y) <= hz.radius) {
        damageCooldown = 1.0;
        deductPoints(35);
      }
    }
  }

  let dx = 0;
  let dy = 0;
  if (input.keys.has("KeyW") || input.keys.has("ArrowUp")) dy -= 1;
  if (input.keys.has("KeyS") || input.keys.has("ArrowDown")) dy += 1;
  if (input.keys.has("KeyA") || input.keys.has("ArrowLeft")) dx -= 1;
  if (input.keys.has("KeyD") || input.keys.has("ArrowRight")) dx += 1;

  if (dx !== 0 || dy !== 0) {
    player.targetX = null;
    player.targetY = null;
    player.pendingNode = null;
    const len = Math.hypot(dx, dy);
    player.x += (dx / len) * player.speed * dt;
    player.y += (dy / len) * player.speed * dt;
  } else if (player.targetX !== null && player.targetY !== null) {
    const tdx = player.targetX - player.x;
    const tdy = player.targetY - player.y;
    const dist = Math.hypot(tdx, tdy);
    const step = player.speed * dt;

    if (dist <= step) {
      player.x = player.targetX;
      player.y = player.targetY;
      player.targetX = null;
      player.targetY = null;
      if (player.pendingNode) {
        repairNode(player.pendingNode);
        player.pendingNode = null;
      }
    } else {
      player.x += (tdx / dist) * step;
      player.y += (tdy / dist) * step;
    }
  }

  const minX = ARENA.x + player.radius + 6;
  const maxX = ARENA.x + ARENA.width - player.radius - 6;
  const minY = ARENA.y + player.radius + 6;
  const maxY = ARENA.y + ARENA.height - player.radius - 6;
  player.x = Math.max(minX, Math.min(maxX, player.x));
  player.y = Math.max(minY, Math.min(maxY, player.y));
}

function drawArenaBoundary() {
  ctx.fillStyle = THEME.arenaBg;
  ctx.fillRect(ARENA.x, ARENA.y, ARENA.width, ARENA.height);

  ctx.save();
  ctx.beginPath();
  ctx.rect(ARENA.x, ARENA.y, ARENA.width, ARENA.height);
  ctx.clip();

  const step = 40;
  ctx.strokeStyle = THEME.grid;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = ARENA.x + step; x < ARENA.x + ARENA.width; x += step) {
    ctx.moveTo(x, ARENA.y);
    ctx.lineTo(x, ARENA.y + ARENA.height);
  }
  for (let y = ARENA.y + step; y < ARENA.y + ARENA.height; y += step) {
    ctx.moveTo(ARENA.x, y);
    ctx.lineTo(ARENA.x + ARENA.width, y);
  }
  ctx.stroke();
  ctx.restore();

  // Glowing arena border (flashes red on hazard hit)
  ctx.save();
  ctx.strokeStyle = damageCooldown > 0 ? THEME.danger : "rgba(0, 229, 255, 0.35)";
  ctx.lineWidth = damageCooldown > 0 ? 3 : 2;
  ctx.strokeRect(ARENA.x, ARENA.y, ARENA.width, ARENA.height);

  const b = 16;
  ctx.strokeStyle = THEME.traceGlow;
  ctx.lineWidth = 2.5;
  ctx.shadowColor = THEME.traceGlow;
  ctx.shadowBlur = 10;
  ctx.beginPath();
  ctx.moveTo(ARENA.x, ARENA.y + b);
  ctx.lineTo(ARENA.x, ARENA.y);
  ctx.lineTo(ARENA.x + b, ARENA.y);
  ctx.moveTo(ARENA.x + ARENA.width - b, ARENA.y);
  ctx.lineTo(ARENA.x + ARENA.width, ARENA.y);
  ctx.lineTo(ARENA.x + ARENA.width, ARENA.y + b);
  ctx.moveTo(ARENA.x, ARENA.y + ARENA.height - b);
  ctx.lineTo(ARENA.x, ARENA.y + ARENA.height);
  ctx.lineTo(ARENA.x + b, ARENA.y + ARENA.height);
  ctx.moveTo(ARENA.x + ARENA.width - b, ARENA.y + ARENA.height);
  ctx.lineTo(ARENA.x + ARENA.width, ARENA.y + ARENA.height);
  ctx.lineTo(ARENA.x + ARENA.width, ARENA.y + ARENA.height - b);
  ctx.stroke();
  ctx.restore();
}

function getPointOnPolyline(points, t) {
  const segments = [];
  let totalLength = 0;

  for (let i = 0; i < points.length - 1; i++) {
    const dx = points[i + 1][0] - points[i][0];
    const dy = points[i + 1][1] - points[i][1];
    const len = Math.hypot(dx, dy);
    segments.push({ start: points[i], end: points[i + 1], len });
    totalLength += len;
  }

  let target = (t % 1) * totalLength;
  for (const seg of segments) {
    if (target <= seg.len) {
      const ratio = seg.len === 0 ? 0 : target / seg.len;
      return [
        seg.start[0] + (seg.end[0] - seg.start[0]) * ratio,
        seg.start[1] + (seg.end[1] - seg.start[1]) * ratio,
      ];
    }
    target -= seg.len;
  }
  return points[points.length - 1];
}

function drawCircuitTraces() {
  for (const trace of circuitTraces) {
    const pts = trace.points;

    ctx.save();
    ctx.strokeStyle = THEME.trace;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) {
      ctx.lineTo(pts[i][0], pts[i][1]);
    }
    ctx.stroke();

    const end = pts[pts.length - 1];
    ctx.fillStyle = THEME.nodeFill;
    ctx.strokeStyle = THEME.traceGlow;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(end[0], end[1], 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    const pulsePos = getPointOnPolyline(pts, elapsed * 0.28 + trace.pulseOffset);
    ctx.shadowColor = THEME.traceGlow;
    ctx.shadowBlur = 12;
    ctx.fillStyle = THEME.traceGlow;
    ctx.beginPath();
    ctx.arc(pulsePos[0], pulsePos[1], 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawComponentIcon(icon, cx, cy, color) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 1.5;

  if (icon === "cpu") {
    ctx.strokeRect(cx - 8, cy - 8, 16, 16);
    ctx.fillRect(cx - 3, cy - 3, 6, 6);
  } else if (icon === "ram") {
    for (let i = -6; i <= 6; i += 6) {
      ctx.fillRect(cx + i - 2, cy - 7, 4, 14);
    }
  } else if (icon === "io") {
    ctx.beginPath();
    ctx.moveTo(cx - 9, cy - 3);
    ctx.lineTo(cx + 9, cy - 3);
    ctx.moveTo(cx - 9, cy + 3);
    ctx.lineTo(cx + 9, cy + 3);
    ctx.stroke();
  } else if (icon === "gpu") {
    ctx.beginPath();
    ctx.arc(cx, cy, 8, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cy, 3, 0, Math.PI * 2);
    ctx.fill();
  } else if (icon === "pwr") {
    ctx.beginPath();
    ctx.moveTo(cx + 2, cy - 8);
    ctx.lineTo(cx - 4, cy + 1);
    ctx.lineTo(cx + 1, cy + 1);
    ctx.lineTo(cx - 2, cy + 8);
    ctx.lineTo(cx + 5, cy - 1);
    ctx.lineTo(cx, cy - 1);
    ctx.closePath();
    ctx.fill();
  } else if (icon === "bios") {
    ctx.strokeRect(cx - 7, cy - 6, 14, 12);
    ctx.beginPath();
    ctx.arc(cx, cy, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawSystemComponents() {
  for (const comp of systemComponents) {
    const statusColor =
      comp.status === "danger"
        ? THEME.danger
        : comp.status === "warn"
        ? THEME.warning
        : THEME.traceGlow;

    ctx.save();

    ctx.fillStyle = "rgba(14, 165, 233, 0.45)";
    for (let i = 0; i < 4; i++) {
      const py = comp.y + 12 + i * 12;
      ctx.fillRect(comp.x - 5, py, 5, 4);
      ctx.fillRect(comp.x + comp.w, py, 5, 4);
    }

    ctx.fillStyle = "#081426";
    ctx.strokeStyle = "rgba(14, 165, 233, 0.5)";
    ctx.lineWidth = 1.5;
    ctx.fillRect(comp.x, comp.y, comp.w, comp.h);
    ctx.strokeRect(comp.x, comp.y, comp.w, comp.h);

    // Component icon
    drawComponentIcon(comp.icon, comp.x + comp.w / 2, comp.y + 22, statusColor);

    // Status LED
    const blink = comp.status === "danger" ? Math.sin(elapsed * 8) > 0 : true;
    ctx.fillStyle = blink ? statusColor : "rgba(255, 59, 92, 0.25)";
    ctx.shadowColor = statusColor;
    ctx.shadowBlur = blink ? 8 : 0;
    ctx.beginPath();
    ctx.arc(comp.x + comp.w - 10, comp.y + 10, 3, 0, Math.PI * 2);
    ctx.fill();

    // Label
    ctx.shadowBlur = 0;
    ctx.fillStyle = THEME.textPrimary;
    ctx.font = `bold 10px ${THEME.font}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(comp.label, comp.x + comp.w / 2, comp.y + comp.h - 12);

    ctx.restore();
  }
}

function drawRestoreStepIndicator() {
  const steps = ["1. SCAN", "2. PATCH", "3. REBOOT"];
  const startX = GAME_WIDTH / 2 - 150;
  const y = 52;

  ctx.save();
  for (let i = 0; i < steps.length; i++) {
    const stepNum = i + 1;
    const x = startX + i * 110;
    const isDone = gameState.restoreStep > stepNum || gameState.screen === "restored";
    const isActive = gameState.restoreStep === stepNum && gameState.screen !== "restored";

    const color = isDone
      ? THEME.restored
      : isActive
      ? THEME.traceGlow
      : THEME.textMuted;

    ctx.fillStyle = "rgba(8, 16, 29, 0.9)";
    ctx.strokeStyle = color;
    ctx.lineWidth = isActive ? 2 : 1;
    ctx.fillRect(x, y - 12, 92, 22);
    ctx.strokeRect(x, y - 12, 92, 22);

    ctx.fillStyle = color;
    ctx.font = `bold 10px ${THEME.font}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(steps[i], x + 46, y - 1);
  }

  // Animated in-canvas recovery progress bar
  const barW = 312;
  const barH = 10;
  const barX = GAME_WIDTH / 2 - barW / 2;
  const barY = 74;
  const pct = Math.round(gameState.displayProgress);
  const fillW = (barW * Math.max(0, Math.min(100, gameState.displayProgress))) / 100;
  const barColor = pct >= 100 ? THEME.restored : THEME.traceGlow;

  ctx.fillStyle = "rgba(4, 9, 18, 0.9)";
  ctx.strokeStyle = "rgba(14, 165, 233, 0.45)";
  ctx.lineWidth = 1;
  ctx.fillRect(barX, barY, barW, barH);
  ctx.strokeRect(barX, barY, barW, barH);

  if (fillW > 0) {
    ctx.shadowColor = barColor;
    ctx.shadowBlur = 10;
    ctx.fillStyle = barColor;
    ctx.fillRect(barX + 1, barY + 1, Math.max(0, fillW - 2), barH - 2);
  }

  ctx.shadowBlur = 0;
  ctx.fillStyle = THEME.textPrimary;
  ctx.font = `bold 10px ${THEME.font}`;
  ctx.textAlign = "center";
  ctx.fillText(`RECOVERY PROGRESS: ${pct}%`, GAME_WIDTH / 2, barY + 22);
  ctx.restore();
}

function drawInteractiveObjects() {
  for (const obj of interactiveObjects) {
    const dist = Math.hypot(player.x - obj.x, player.y - obj.y);
    const isNear = dist <= 44 && !obj.repaired;
    const color = obj.repaired ? THEME.restored : THEME.warning;

    ctx.save();

    // Pulsing outer ring
    const pulse = 1 + Math.sin(elapsed * 5) * 0.15;
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.5;
    ctx.globalAlpha = obj.repaired ? 0.5 : 0.85;
    ctx.beginPath();
    ctx.arc(obj.x, obj.y, obj.radius * pulse + 4, 0, Math.PI * 2);
    ctx.stroke();

    // Core diamond/orb
    ctx.globalAlpha = 1;
    ctx.shadowColor = color;
    ctx.shadowBlur = 12;
    ctx.fillStyle = obj.repaired ? THEME.restored : "#0b192e";
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(obj.x, obj.y, obj.radius - 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Level 2 sequence target indicator
    if (gameState.level >= 2 && !obj.repaired) {
      const expected = interactiveObjects[gameState.restoredCount];
      if (expected && expected.id === obj.id) {
        ctx.shadowBlur = 0;
        ctx.fillStyle = THEME.traceGlow;
        ctx.font = `bold 9px ${THEME.font}`;
        ctx.textAlign = "center";
        ctx.fillText(`NEXT: ${obj.label}`, obj.x, obj.y + 24);
      }
    }

    // Interaction prompt when player is nearby
    if (isNear && gameState.screen === "playing") {
      ctx.shadowBlur = 0;
      ctx.fillStyle = "rgba(5, 11, 20, 0.9)";
      ctx.strokeStyle = THEME.traceGlow;
      ctx.lineWidth = 1;
      ctx.fillRect(obj.x - 42, obj.y - 34, 84, 16);
      ctx.strokeRect(obj.x - 42, obj.y - 34, 84, 16);

      ctx.fillStyle = THEME.traceGlow;
      ctx.font = `bold 9px ${THEME.font}`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("[SPACE] PATCH", obj.x, obj.y - 26);
    }

    ctx.restore();
  }
}

function drawPlayerDrone() {
  const targetProgress = (gameState.restoredCount / interactiveObjects.length) * 100;
  gameState.displayProgress += (targetProgress - gameState.displayProgress) * Math.min(1, dt * 6);

  if (gameState.screen !== "playing") return;

  if (gameState.restoredCount < interactiveObjects.length) {
    gameState.timeRemaining = Math.max(0, gameState.timeRemaining - dt);
    if (gameState.timeRemaining <= 0) {
      gameState.screen = "lost";
      playTone(160, 0.35, "sawtooth", 0.12);
      gameOverScoreEl.textContent = String(gameState.score).padStart(4, "0");
      gameOverModalEl.classList.remove("hidden");
    }
    updateHUD();
  }

  if (damageCooldown > 0) {
    damageCooldown = Math.max(0, damageCooldown - dt);
  }

  // Level 2 moving obstacles & hazard collisions
  if (gameState.level >= 2) {
    for (const obs of movingObstacles) {
      obs.x += obs.vx * dt;
      if (obs.x <= obs.minX || obs.x >= obs.maxX) {
        obs.vx *= -1;
        obs.x = Math.max(obs.minX, Math.min(obs.maxX, obs.x));
      }
      if (damageCooldown <= 0 && Math.hypot(player.x - obs.x, player.y - obs.y) <= player.radius + obs.radius) {
        damageCooldown = 1.0;
        deductPoints(50);
      }
    }

    for (const hz of hazardZones) {
      const cycle = Math.sin(elapsed * 2.2 + hz.phase);
      if (cycle > 0.72 && damageCooldown <= 0 && Math.hypot(player.x - hz.x, player.y - hz.y) <= hz.radius) {
        damageCooldown = 1.0;
        deductPoints(35);
      }
    }
  }

  ctx.save();
  ctx.translate(player.x, player.y);

  // Restore pulse wave effect
  if (player.pulseTimer > 0) {
    const progress = 1 - player.pulseTimer / 0.35;
    ctx.strokeStyle = THEME.traceGlow;
    ctx.globalAlpha = 1 - progress;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, player.radius + progress * 34, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  // Drone outer ring (flashes red when damaged by hazard)
  const isDamaged = damageCooldown > 0;
  const droneColor = isDamaged && Math.sin(elapsed * 30) > 0 ? THEME.danger : THEME.traceGlow;
  ctx.shadowColor = droneColor;
  ctx.shadowBlur = 14;
  ctx.fillStyle = "#0a192f";
  ctx.strokeStyle = droneColor;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, player.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Drone inner core
  ctx.fillStyle = droneColor;
  ctx.beginPath();
  ctx.arc(0, 0, 5, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawDamagedMonitor() {
  const cx = GAME_WIDTH / 2;
  const cy = GAME_HEIGHT / 2;
  const monW = 200;
  const monH = 140;
  const x = cx - monW / 2;
  const y = cy - monH / 2 - 8;
  const isRestored = gameState.restoredCount >= interactiveObjects.length;

  ctx.save();

  // Monitor stand & base
  ctx.fillStyle = "#0b192e";
  ctx.strokeStyle = isRestored ? THEME.restored : "rgba(0, 229, 255, 0.45)";
  ctx.lineWidth = 1.5;
  ctx.fillRect(cx - 16, y + monH, 32, 22);
  ctx.strokeRect(cx - 16, y + monH, 32, 22);
  ctx.fillRect(cx - 48, y + monH + 22, 96, 10);
  ctx.strokeRect(cx - 48, y + monH + 22, 96, 10);

  // Outer monitor casing
  ctx.shadowColor = isRestored ? "rgba(34, 197, 94, 0.35)" : "rgba(0, 229, 255, 0.25)";
  ctx.shadowBlur = 18;
  ctx.fillStyle = "#091528";
  ctx.strokeStyle = isRestored ? THEME.restored : THEME.traceGlow;
  ctx.lineWidth = 2;
  ctx.fillRect(x, y, monW, monH);
  ctx.strokeRect(x, y, monW, monH);

  // Inner screen
  const pad = 12;
  const sx = x + pad;
  const sy = y + pad;
  const sw = monW - pad * 2;
  const sh = monH - pad * 2 - 10;

  ctx.shadowBlur = 0;
  ctx.fillStyle = "#040913";
  ctx.fillRect(sx, sy, sw, sh);
  ctx.strokeStyle = isRestored ? "rgba(34, 197, 94, 0.5)" : "rgba(14, 165, 233, 0.4)";
  ctx.lineWidth = 1;
  ctx.strokeRect(sx, sy, sw, sh);

  if (!isRestored) {
    const flicker = Math.sin(elapsed * 14) > 0.75;
    if (flicker) {
      ctx.fillStyle = "rgba(255, 59, 92, 0.16)";
      ctx.fillRect(sx + 6, sy + 24, sw - 12, 8);
      ctx.fillStyle = "rgba(0, 229, 255, 0.14)";
      ctx.fillRect(sx + 18, sy + 64, sw - 36, 5);
    }

    // Cracked glass fracture lines
    ctx.strokeStyle = THEME.danger;
    ctx.lineWidth = 1.5;
    ctx.shadowColor = THEME.danger;
    ctx.shadowBlur = 6;
    ctx.beginPath();
    ctx.moveTo(sx + sw * 0.65, sy + 6);
    ctx.lineTo(sx + sw * 0.52, sy + 38);
    ctx.lineTo(sx + sw * 0.6, sy + 62);
    ctx.lineTo(sx + sw * 0.42, sy + sh - 8);
    ctx.moveTo(sx + sw * 0.52, sy + 38);
    ctx.lineTo(sx + sw * 0.3, sy + 52);
    ctx.stroke();

    ctx.shadowBlur = 0;
    ctx.fillStyle = flicker ? THEME.danger : THEME.warning;
    ctx.font = `bold 12px ${THEME.font}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("CORE DAMAGED", cx, sy + sh / 2 - 8);

    ctx.fillStyle = THEME.textAccent;
    ctx.font = `10px ${THEME.font}`;
    ctx.fillText("RESTORE REQUIRED", cx, sy + sh / 2 + 12);
  } else {
    ctx.fillStyle = THEME.restored;
    ctx.font = `bold 13px ${THEME.font}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("SYSTEM RESTORED", cx, sy + sh / 2 - 8);

    ctx.fillStyle = THEME.textPrimary;
    ctx.font = `10px ${THEME.font}`;
    ctx.fillText("ALL NODES ONLINE", cx, sy + sh / 2 + 12);
  }

  // Power LED on monitor bezel
  ctx.fillStyle = isRestored ? THEME.restored : THEME.danger;
  ctx.beginPath();
  ctx.arc(x + monW - 16, y + monH - 8, 3, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawTutorialHint() {
  if (gameState.screen !== "playing" || gameState.level !== 1) return;

  const hints = [
    "TUTORIAL (LVL 1): Move with WASD/Arrows or Click a node, then press SPACE to patch [CPU PATCH].",
    "GREAT! Next, move to [GPU SYNC] on the right and press SPACE (or Click it).",
    "ALMOST THERE! Patch [PWR CELL] at the bottom-left to complete Level 1.",
  ];
  const text = hints[Math.min(gameState.restoredCount, hints.length - 1)];

  ctx.save();
  ctx.fillStyle = "rgba(4, 9, 18, 0.9)";
  ctx.strokeStyle = "rgba(0, 229, 255, 0.45)";
  ctx.lineWidth = 1;
  ctx.fillRect(ARENA.x + 24, ARENA.y + ARENA.height - 34, ARENA.width - 48, 24);
  ctx.strokeRect(ARENA.x + 24, ARENA.y + ARENA.height - 34, ARENA.width - 48, 24);

  ctx.fillStyle = THEME.traceGlow;
  ctx.font = `bold 11px ${THEME.font}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, GAME_WIDTH / 2, ARENA.y + ARENA.height - 22);
  ctx.restore();
}

function drawLevel2Hazards() {
  if (gameState.level < 2) return;

  ctx.save();

  // Pulsing hazard zones (SAFE -> WARNING -> ACTIVE)
  for (const hz of hazardZones) {
    const cycle = Math.sin(elapsed * 2.2 + hz.phase);
    const isActive = cycle > 0.72;
    const isWarning = cycle > 0.2 && !isActive;

    if (isActive || isWarning) {
      const color = isActive ? THEME.danger : THEME.warning;
      ctx.strokeStyle = color;
      ctx.fillStyle = isActive ? "rgba(255, 59, 92, 0.18)" : "rgba(245, 158, 11, 0.1)";
      ctx.lineWidth = isActive ? 2 : 1.5;
      ctx.beginPath();
      ctx.arc(hz.x, hz.y, hz.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  // Moving corrupted data drones
  for (const obs of movingObstacles) {
    ctx.shadowColor = THEME.danger;
    ctx.shadowBlur = 12;
    ctx.fillStyle = "#1a0912";
    ctx.strokeStyle = THEME.danger;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(obs.x, obs.y - obs.radius);
    ctx.lineTo(obs.x + obs.radius, obs.y);
    ctx.lineTo(obs.x, obs.y + obs.radius);
    ctx.lineTo(obs.x - obs.radius, obs.y);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Changing system error warning banner
  const errFlash = Math.sin(elapsed * 5) > 0;
  ctx.shadowBlur = 0;
  ctx.fillStyle = errFlash ? THEME.danger : THEME.warning;
  ctx.font = `bold 11px ${THEME.font}`;
  ctx.textAlign = "center";
  ctx.fillText(
    errFlash ? "SYS.ERR // CORRUPTED DRONES ACTIVE" : "WARNING // AVOID SURGE ZONES",
    GAME_WIDTH / 2,
    ARENA.y + ARENA.height - 22
  );

  ctx.restore();
}

function drawEndOverlay() {
  if (gameState.screen !== "lost" && gameState.screen !== "restored") return;

  const isLost = gameState.screen === "lost";
  const accent = isLost ? THEME.danger : THEME.restored;
  const title = isLost ? "SYSTEM FAILURE" : "SYSTEM RESTORED";
  const subtitle = isLost ? "TIME EXPIRED // CORE LOST" : `FINAL SCORE: ${gameState.score}`;

  ctx.save();
  ctx.fillStyle = "rgba(4, 7, 13, 0.78)";
  ctx.fillRect(ARENA.x, ARENA.y, ARENA.width, ARENA.height);

  ctx.shadowColor = accent;
  ctx.shadowBlur = 18;
  ctx.fillStyle = accent;
  ctx.font = `bold 32px ${THEME.font}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(title, GAME_WIDTH / 2, GAME_HEIGHT / 2 - 14);

  ctx.shadowBlur = 0;
  ctx.fillStyle = THEME.textPrimary;
  ctx.font = `14px ${THEME.font}`;
  ctx.fillText(subtitle, GAME_WIDTH / 2, GAME_HEIGHT / 2 + 20);
  ctx.restore();
}

function render() {
  ctx.fillStyle = THEME.bg;
  ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

  drawArenaBoundary();
  drawCircuitTraces();
  drawSystemComponents();
  drawRestoreStepIndicator();
  drawDamagedMonitor();
  drawInteractiveObjects();
  drawLevel2Hazards();
  drawPlayerDrone();
  drawTutorialHint();
  drawEndOverlay();
}

function gameLoop(timestamp) {
  const dt = Math.min((timestamp - lastTimestamp) / 1000, 0.1);
  lastTimestamp = timestamp;

  update(dt);
  render();

  requestAnimationFrame(gameLoop);
}

requestAnimationFrame((timestamp) => {
  lastTimestamp = timestamp;
  requestAnimationFrame(gameLoop);
});
