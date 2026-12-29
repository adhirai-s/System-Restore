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
const LEVEL_2_TIME = 60;
const MAX_INTEGRITY = 100;
const INTEGRITY_HIT_STEP = 20;

const gameState = {
  screen: "menu", // "menu" | "playing" | "restored" | "lost"
  level: 1,
  level2Unlocked: false,
  levelStartScore: 0,
  soundEnabled: true,
  restoreStep: 1, // 1: SCAN, 2: PATCH, 3: REBOOT
  restoredCount: 0,
  displayProgress: 0, // Smoothly animated 0..100
  score: 0,
  integrity: MAX_INTEGRITY,
  timeRemaining: INITIAL_TIME,
  lossReason: "timeout", // "timeout" | "integrity"
  activePickerNode: null,
  activePickerOptions: [],
};

// Floating feedback toast on canvas
const statusToast = {
  text: "",
  color: THEME.traceGlow,
  timer: 0,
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

// All repairable system nodes (Level 1 uses the first 3; Level 2 adds RAM SYNC)
const ALL_NODES = [
  {
    id: "OBJ-CPU",
    compId: "CPU",
    order: 1,
    minLevel: 1,
    x: 205,
    y: 110,
    radius: 13,
    repaired: false,
    label: "CPU PATCH",
    shortLabel: "CPU",
    locationHint: "top-left",
    diagnostic: "Corrupted instruction table detected in CPU microcode.",
    steps: [
      { label: "FLUSH CACHE", correct: false },
      { label: "PATCH MICROCODE", correct: true },
      { label: "OVERCLOCK CORE", correct: false },
    ],
  },
  {
    id: "OBJ-GPU",
    compId: "GPU",
    order: 2,
    minLevel: 1,
    x: 755,
    y: 270,
    radius: 13,
    repaired: false,
    label: "GPU SYNC",
    shortLabel: "GPU",
    locationHint: "right side",
    diagnostic: "Frame timing desynced across VRAM shader lanes.",
    steps: [
      { label: "DROP SHADERS", correct: false },
      { label: "BYPASS VRAM", correct: false },
      { label: "RESYNC PIPELINE", correct: true },
    ],
  },
  {
    id: "OBJ-PWR",
    compId: "PWR",
    order: 3,
    minLevel: 1,
    x: 205,
    y: 430,
    radius: 13,
    repaired: false,
    label: "PWR CELL",
    shortLabel: "PWR",
    locationHint: "bottom-left",
    diagnostic: "Voltage spike destabilizing the primary core power bus.",
    steps: [
      { label: "STABILIZE VOLTAGE", correct: true },
      { label: "DRAIN CAPACITOR", correct: false },
      { label: "SHORT RELAY", correct: false },
    ],
  },
  {
    id: "OBJ-RAM",
    compId: "RAM",
    order: 4,
    minLevel: 2,
    x: 755,
    y: 110,
    radius: 13,
    repaired: false,
    label: "RAM SYNC",
    shortLabel: "RAM",
    locationHint: "top-right",
    diagnostic: "Fragmented heap pointers detected in RAM bank.",
    steps: [
      { label: "DISABLE PARITY", correct: false },
      { label: "WIPE VOLATILE BUS", correct: false },
      { label: "REBUILD PAGE TABLE", correct: true },
    ],
  },
];

let interactiveObjects = ALL_NODES.filter((n) => n.minLevel <= 1);

// Level 2 moving obstacles & pulsing hazard zones (lower drone cleared below monitor stand)
const movingObstacles = [
  { x: 320, y: 162, vx: 130, vy: 0, minX: 250, maxX: 710, radius: 13 },
  { x: 640, y: 396, vx: -130, vy: 0, minX: 250, maxX: 710, radius: 13 },
];

const hazardZones = [
  { x: 205, y: 110, radius: 34, phase: 0 },
  { x: 755, y: 270, radius: 34, phase: Math.PI * 0.5 },
  { x: 205, y: 430, radius: 34, phase: Math.PI },
  { x: 755, y: 110, radius: 34, phase: Math.PI * 1.5 },
];

// Central monitor collision rectangle (matches drawDamagedMonitor)
const MONITOR_RECT = {
  x: GAME_WIDTH / 2 - 100,
  y: GAME_HEIGHT / 2 - 78,
  w: 200,
  h: 140,
};

// Visual polish state: screen shake, floating score popups, particle bursts
let shakeTimer = 0;
let shakeIntensity = 0;
const floatingTexts = [];
const particles = [];

let damageCooldown = 0;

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
  { id: "CPU", label: "CPU CORE", x: 76, y: 78, w: 92, h: 62, baseStatus: "warn", status: "warn", icon: "cpu" },
  { id: "RAM", label: "RAM BANK", x: 792, y: 78, w: 92, h: 62, baseStatus: "ok", status: "ok", icon: "ram" },
  { id: "IO", label: "I/O BUS", x: 76, y: 239, w: 92, h: 62, baseStatus: "ok", status: "ok", icon: "io" },
  { id: "GPU", label: "GPU NODE", x: 792, y: 239, w: 92, h: 62, baseStatus: "warn", status: "warn", icon: "gpu" },
  { id: "PWR", label: "POWER UNIT", x: 76, y: 400, w: 92, h: 62, baseStatus: "danger", status: "danger", icon: "pwr" },
  { id: "BIOS", label: "BIOS CHIP", x: 792, y: 400, w: 92, h: 62, baseStatus: "ok", status: "ok", icon: "bios" },
];

const input = {
  keys: new Set(),
  mouse: { x: 0, y: 0, hoveredTarget: null },
};

// DOM Elements
const mainMenuEl = document.getElementById("main-menu");
const instructionsModalEl = document.getElementById("instructions-modal");
const stepPickerModalEl = document.getElementById("step-picker-modal");
const stepPickerBadgeEl = document.getElementById("step-picker-badge");
const stepPickerTitleEl = document.getElementById("step-picker-title");
const stepPickerDiagnosticEl = document.getElementById("step-picker-diagnostic");
const stepPickerOptionsEl = document.getElementById("step-picker-options");
const stepPickerFeedbackEl = document.getElementById("step-picker-feedback");
const btnCancelStep = document.getElementById("btn-cancel-step");
const levelCompleteModalEl = document.getElementById("level-complete-modal");
const completeTitleEl = document.getElementById("complete-title");
const completeSubtitleEl = document.getElementById("complete-subtitle");
const completeScoreEl = document.getElementById("complete-score");
const completeRecoveryEl = document.getElementById("complete-recovery");
const btnContinue = document.getElementById("btn-continue");
const gameOverModalEl = document.getElementById("game-over-modal");
const gameOverSubtitleEl = document.getElementById("gameover-subtitle");
const gameOverScoreEl = document.getElementById("gameover-score");
const btnRestart = document.getElementById("btn-restart");
const btnHudRestart = document.getElementById("btn-hud-restart");
const btnHudMute = document.getElementById("btn-hud-mute");
const btnStart = document.getElementById("btn-start");
const btnInstructions = document.getElementById("btn-instructions");
const btnCloseInstructions = document.getElementById("btn-close-instructions");
const btnSound = document.getElementById("btn-sound");
const hudLevelEl = document.getElementById("hud-level");
const hudStatusEl = document.getElementById("hud-status");
const hudScoreEl = document.getElementById("hud-score");
const hudTimerEl = document.getElementById("hud-timer");
const hudIntegrityBarEl = document.getElementById("hud-integrity-bar");
const hudIntegrityTextEl = document.getElementById("hud-integrity-text");
const hudProgressBarEl = document.getElementById("hud-progress-bar");
const hudProgressTextEl = document.getElementById("hud-progress-text");

function showToast(text, color = THEME.traceGlow, duration = 2.0) {
  statusToast.text = text;
  statusToast.color = color;
  statusToast.timer = duration;
}

function spawnFloatingText(x, y, text, color) {
  floatingTexts.push({ x, y, text, color, life: 1.0, maxLife: 1.0, vy: -34 });
}

function spawnParticles(x, y, color, count = 14) {
  for (let i = 0; i < count; i++) {
    const angle = (Math.PI * 2 * i) / count + Math.random() * 0.4;
    const speed = 45 + Math.random() * 95;
    particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      radius: 2 + Math.random() * 2.5,
      color,
      life: 0.45 + Math.random() * 0.35,
      maxLife: 0.8,
    });
  }
}

function triggerShake(intensity = 6, duration = 0.25) {
  shakeIntensity = Math.max(shakeIntensity, intensity);
  shakeTimer = Math.max(shakeTimer, duration);
}

function resolveCircleRectCollision(circle, rect) {
  const closestX = Math.max(rect.x, Math.min(circle.x, rect.x + rect.w));
  const closestY = Math.max(rect.y, Math.min(circle.y, rect.y + rect.h));
  const dx = circle.x - closestX;
  const dy = circle.y - closestY;
  const distSq = dx * dx + dy * dy;

  if (distSq >= circle.radius * circle.radius) return;

  const dist = Math.sqrt(distSq);
  if (dist > 0.0001) {
    const push = circle.radius - dist;
    circle.x += (dx / dist) * push;
    circle.y += (dy / dist) * push;
  } else {
    // Fallback if center is strictly inside the rect: push out nearest edge
    const leftDist = Math.abs(circle.x - rect.x);
    const rightDist = Math.abs(rect.x + rect.w - circle.x);
    const topDist = Math.abs(circle.y - rect.y);
    const bottomDist = Math.abs(rect.y + rect.h - circle.y);
    const minDist = Math.min(leftDist, rightDist, topDist, bottomDist);
    if (minDist === leftDist) circle.x = rect.x - circle.radius;
    else if (minDist === rightDist) circle.x = rect.x + rect.w + circle.radius;
    else if (minDist === topDist) circle.y = rect.y - circle.radius;
    else circle.y = rect.y + rect.h + circle.radius;
  }
}

function getNextTargetNode() {
  return interactiveObjects.find((obj) => !obj.repaired) || null;
}

function getOrderString() {
  return interactiveObjects.map((obj) => obj.shortLabel).join(" → ");
}

function updateHUD() {
  hudLevelEl.textContent = `${gameState.level}/2`;
  hudScoreEl.textContent = String(gameState.score).padStart(4, "0");
  btnHudRestart.disabled = gameState.screen === "menu";

  const totalSecs = Math.max(0, Math.ceil(gameState.timeRemaining));
  const mins = Math.floor(totalSecs / 60);
  const secs = totalSecs % 60;
  hudTimerEl.textContent = `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  hudTimerEl.style.color = gameState.timeRemaining <= 10 ? THEME.danger : "";

  const integrityPct = Math.max(0, Math.min(100, Math.round(gameState.integrity)));
  hudIntegrityBarEl.style.width = `${integrityPct}%`;
  hudIntegrityTextEl.textContent = `${integrityPct}%`;
  hudIntegrityBarEl.classList.remove("warn", "critical");
  if (integrityPct <= 20) {
    hudIntegrityBarEl.classList.add("critical");
  } else if (integrityPct <= 40) {
    hudIntegrityBarEl.classList.add("warn");
  }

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

function closeStepPicker(grantGrace = false) {
  gameState.activePickerNode = null;
  gameState.activePickerOptions = [];
  if (gameState.screen === "playing" && gameState.restoredCount < interactiveObjects.length) {
    gameState.restoreStep = 1;
  }
  stepPickerModalEl.classList.add("hidden");
  stepPickerFeedbackEl.classList.add("hidden");
  stepPickerFeedbackEl.textContent = "";
  if (grantGrace && gameState.level >= 2) {
    damageCooldown = Math.max(damageCooldown, 0.6);
  }
}

function triggerGameOver(reason) {
  gameState.screen = "lost";
  gameState.lossReason = reason;
  closeStepPicker(false);
  stopBackgroundMusic();
  playAlertSound();

  gameOverSubtitleEl.textContent =
    reason === "integrity"
      ? "Core Integrity depleted before system restoration could be completed."
      : "Timer expired before system restoration could be completed.";
  gameOverScoreEl.textContent = String(gameState.score).padStart(4, "0");
  gameOverModalEl.classList.remove("hidden");
  updateHUD();
}

function applyIntegrityDamage(integrityLoss, scorePenalty, message, fxX = player.x, fxY = player.y) {
  gameState.score = Math.max(0, gameState.score - scorePenalty);
  gameState.integrity = Math.max(0, gameState.integrity - integrityLoss);
  playAlertSound();
  triggerShake(6, 0.25);
  spawnParticles(fxX, fxY, THEME.danger, 12);
  spawnFloatingText(fxX, fxY - 18, `-${integrityLoss}%`, THEME.danger);
  if (scorePenalty > 0) {
    spawnFloatingText(fxX + 18, fxY - 4, `-${scorePenalty}`, THEME.warning);
  }
  if (message) {
    showToast(message, THEME.danger, 2.0);
  }
  updateHUD();

  if (gameState.integrity <= 0) {
    triggerGameOver("integrity");
  }
}

function deductPoints(amount = 25, message = "", fxX = player.x, fxY = player.y) {
  gameState.score = Math.max(0, gameState.score - amount);
  playAlertSound();
  spawnFloatingText(fxX, fxY - 16, `-${amount}`, THEME.warning);
  if (message) {
    showToast(message, THEME.warning, 2.0);
  }
  updateHUD();
}

function startLevel(levelNum) {
  gameState.level = levelNum;
  gameState.levelStartScore = gameState.score;
  gameState.screen = "playing";
  gameState.restoreStep = 1;
  gameState.restoredCount = 0;
  gameState.displayProgress = 0;
  gameState.integrity = MAX_INTEGRITY;
  gameState.lossReason = "timeout";
  gameState.timeRemaining = levelNum === 1 ? INITIAL_TIME : LEVEL_2_TIME;
  damageCooldown = 0;
  shakeTimer = 0;
  shakeIntensity = 0;
  statusToast.timer = 0;
  floatingTexts.length = 0;
  particles.length = 0;

  interactiveObjects = ALL_NODES.filter((n) => n.minLevel <= levelNum);

  player.x = 240;
  player.y = 270;
  player.pulseTimer = 0;
  player.targetX = null;
  player.targetY = null;
  player.pendingNode = null;

  movingObstacles[0].x = 320;
  movingObstacles[0].vx = 130;
  movingObstacles[1].x = 640;
  movingObstacles[1].vx = -130;

  for (const obj of ALL_NODES) {
    obj.repaired = false;
  }

  for (const comp of systemComponents) {
    comp.status = levelNum >= 2 && comp.id === "RAM" ? "warn" : comp.baseStatus;
  }

  closeStepPicker(false);
  mainMenuEl.classList.add("hidden");
  instructionsModalEl.classList.add("hidden");
  levelCompleteModalEl.classList.add("hidden");
  gameOverModalEl.classList.add("hidden");

  if (levelNum === 2) {
    showToast(`LVL 2: RESTORE IN ORDER — ${getOrderString()}`, THEME.traceGlow, 2.8);
  } else {
    showToast("LVL 1 TUTORIAL: Follow the cyan beacon to CPU PATCH", THEME.traceGlow, 2.8);
  }

  startBackgroundMusic();
  updateHUD();
}

function shuffleArray(items) {
  const arr = items.slice();
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function openStepPicker(obj) {
  if (gameState.screen !== "playing" || obj.repaired) return;

  // Enforce strict order in Level 2: CPU -> GPU -> PWR -> RAM
  if (gameState.level >= 2) {
    const expectedNode = getNextTargetNode();
    if (expectedNode && obj.id !== expectedNode.id) {
      deductPoints(25, `WRONG ORDER — Restore ${expectedNode.label} first!`, obj.x, obj.y);
      return;
    }
  }

  // Clear pending movement so drone stays put
  player.targetX = null;
  player.targetY = null;
  player.pendingNode = null;
  input.keys.clear();

  gameState.activePickerNode = obj;
  gameState.restoreStep = 2; // 2. PATCH
  const options = gameState.level >= 2 ? shuffleArray(obj.steps) : obj.steps.slice();
  gameState.activePickerOptions = options;

  stepPickerBadgeEl.textContent =
    gameState.level === 1 ? `TUTORIAL DIAGNOSTIC // STEP ${obj.order}` : `SYSTEM DIAGNOSTIC // STEP ${obj.order}`;
  stepPickerTitleEl.textContent = obj.label;
  stepPickerDiagnosticEl.textContent = `DIAGNOSTIC: ${obj.diagnostic}`;
  stepPickerFeedbackEl.classList.add("hidden");
  stepPickerFeedbackEl.textContent = "";

  stepPickerOptionsEl.innerHTML = "";
  options.forEach((opt, idx) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "cyber-btn step-option-btn";
    btn.dataset.index = String(idx);

    const left = document.createElement("span");
    left.className = "step-option-left";
    const keySpan = document.createElement("span");
    keySpan.className = "step-key";
    keySpan.textContent = String(idx + 1);
    const labelSpan = document.createElement("span");
    labelSpan.textContent = opt.label;
    left.appendChild(keySpan);
    left.appendChild(labelSpan);
    btn.appendChild(left);

    if (gameState.level === 1 && opt.correct) {
      const hintTag = document.createElement("span");
      hintTag.className = "step-hint-tag";
      hintTag.textContent = "RECOMMENDED";
      btn.appendChild(hintTag);
    }

    btn.addEventListener("click", () => selectRestoreStep(idx));
    stepPickerOptionsEl.appendChild(btn);
  });

  playTone(640, 0.08, "triangle", 0.07);
  stepPickerModalEl.classList.remove("hidden");
}

function selectRestoreStep(optionIndex) {
  const obj = gameState.activePickerNode;
  const opt = gameState.activePickerOptions[optionIndex];
  if (!obj || !opt || gameState.screen !== "playing") return;

  const buttons = stepPickerOptionsEl.querySelectorAll(".step-option-btn");
  const clickedBtn = buttons[optionIndex];
  if (clickedBtn && clickedBtn.disabled) return;

  if (opt.correct) {
    if (clickedBtn) clickedBtn.classList.add("correct");
    closeStepPicker(true);
    completeNodeRepair(obj);
  } else {
    if (clickedBtn) {
      clickedBtn.classList.add("wrong");
      clickedBtn.disabled = true;
    }
    stepPickerFeedbackEl.textContent = `INVALID STEP (${opt.label}) — -${INTEGRITY_HIT_STEP}% Integrity, -25 Score.`;
    stepPickerFeedbackEl.classList.remove("hidden");
    applyIntegrityDamage(INTEGRITY_HIT_STEP, 25, `INVALID STEP! -${INTEGRITY_HIT_STEP}% INTEGRITY`);
  }
}

function completeNodeRepair(obj) {
  if (obj.repaired) return;

  obj.repaired = true;
  gameState.restoredCount += 1;
  gameState.score += 250;
  player.pulseTimer = 0.35;
  spawnParticles(obj.x, obj.y, THEME.restored, 18);
  spawnFloatingText(obj.x, obj.y - 18, "+250", THEME.restored);

  // Update matching hardware component card LED to green/restored
  const comp = systemComponents.find((c) => c.id === obj.compId);
  if (comp) {
    comp.status = "restored";
  }

  if (gameState.restoredCount >= interactiveObjects.length) {
    gameState.restoreStep = 3; // 3. REBOOT
    const timeBonus = Math.round(gameState.timeRemaining) * 10;
    gameState.score += 500 + timeBonus;
    gameState.screen = "restored";
    stopBackgroundMusic();
    if (gameState.level === 1) {
      gameState.level2Unlocked = true;
    }
    playRestoreSuccessSound();
    spawnParticles(GAME_WIDTH / 2, GAME_HEIGHT / 2, THEME.restored, 28);
    spawnFloatingText(GAME_WIDTH / 2, GAME_HEIGHT / 2 - 40, `+${500 + timeBonus}`, THEME.restored);

    completeTitleEl.textContent =
      gameState.level === 1 ? "LEVEL 1 COMPLETED" : "SYSTEM RESTORED!";
    completeSubtitleEl.textContent =
      gameState.level === 1
        ? `Core stabilized (+${timeBonus} time bonus). Level 2 is now unlocked.`
        : `Victory! All sectors restored (+${timeBonus} time bonus).`;
    completeScoreEl.textContent = String(gameState.score).padStart(4, "0");
    completeRecoveryEl.textContent = "100%";
    btnContinue.querySelector(".btn-text").textContent =
      gameState.level === 1 ? "CONTINUE TO LEVEL 2" : "RESTART GAME";
    levelCompleteModalEl.classList.remove("hidden");
  } else {
    gameState.restoreStep = 1; // Back to 1. SCAN for the next node
    playTone(920, 0.16, "sine", 0.1);
    const next = getNextTargetNode();
    showToast(
      next
        ? `+250 ${obj.label} ONLINE — Next: ${next.label}`
        : `+250 ${obj.label} ONLINE`,
      THEME.restored,
      2.2
    );
  }

  updateHUD();
}

// Menu & HUD Interactions
btnStart.addEventListener("click", () => {
  playTone(660, 0.12, "triangle", 0.1);
  gameState.score = 0;
  startLevel(1);
});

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

btnCancelStep.addEventListener("click", () => {
  playTone(420, 0.07, "sine", 0.06);
  closeStepPicker(true);
});

btnContinue.addEventListener("click", () => {
  if (!gameState.level2Unlocked) return;
  playTone(660, 0.12, "triangle", 0.1);
  if (gameState.level === 1) {
    startLevel(2);
  } else {
    gameState.score = 0;
    startLevel(1);
  }
});

btnRestart.addEventListener("click", () => {
  playTone(660, 0.12, "triangle", 0.1);
  gameState.score = 0;
  startLevel(1);
});

btnHudRestart.addEventListener("click", () => {
  playTone(600, 0.1, "triangle", 0.09);
  if (gameState.screen === "menu") return;
  gameState.score = gameState.levelStartScore;
  startLevel(gameState.level);
});

btnSound.addEventListener("click", toggleSound);
btnHudMute.addEventListener("click", toggleSound);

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

function interactWithMonitor() {
  if (gameState.screen !== "playing") return;
  player.pulseTimer = 0.35;
  if (gameState.restoredCount >= interactiveObjects.length) {
    playRestoreSuccessSound();
  } else {
    playTone(480, 0.08, "sine", 0.06);
    showToast(
      `Restore all ${interactiveObjects.length} nodes first (${gameState.restoredCount}/${interactiveObjects.length} done)`,
      THEME.traceGlow,
      2.0
    );
  }
}

function triggerRestorePulse() {
  if (gameState.screen !== "playing" || gameState.activePickerNode) return;
  player.pulseTimer = 0.35;

  for (const obj of interactiveObjects) {
    if (!obj.repaired) {
      const dist = Math.hypot(player.x - obj.x, player.y - obj.y);
      if (dist <= 44) {
        openStepPicker(obj);
        return;
      }
    }
  }

  if (
    isPointInMonitor(player.x, player.y) ||
    Math.hypot(player.x - GAME_WIDTH / 2, player.y - GAME_HEIGHT / 2) <= 125
  ) {
    interactWithMonitor();
    return;
  }

  playTone(500, 0.06, "sine", 0.05);
  showToast("Move closer to a damaged node to diagnose", THEME.traceGlow, 1.5);
}

canvas.addEventListener("mousemove", (event) => {
  const pos = getCanvasCoords(event);
  input.mouse.x = pos.x;
  input.mouse.y = pos.y;

  let hovered = null;
  for (const obj of interactiveObjects) {
    if (!obj.repaired && Math.hypot(pos.x - obj.x, pos.y - obj.y) <= obj.radius + 10) {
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
  if (gameState.screen !== "playing" || gameState.activePickerNode) return;
  const pos = getCanvasCoords(event);

  for (const obj of interactiveObjects) {
    if (Math.hypot(pos.x - obj.x, pos.y - obj.y) <= obj.radius + 12) {
      if (obj.repaired) {
        showToast(`${obj.label} is already restored`, THEME.restored, 1.5);
        return;
      }
      if (Math.hypot(player.x - obj.x, player.y - obj.y) <= 44) {
        openStepPicker(obj);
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
  if (gameState.activePickerNode) {
    if (event.code === "Escape") {
      event.preventDefault();
      closeStepPicker(true);
    } else if (event.code === "Digit1" || event.code === "Numpad1") {
      event.preventDefault();
      selectRestoreStep(0);
    } else if (event.code === "Digit2" || event.code === "Numpad2") {
      event.preventDefault();
      selectRestoreStep(1);
    } else if (event.code === "Digit3" || event.code === "Numpad3") {
      event.preventDefault();
      selectRestoreStep(2);
    }
    return;
  }

  if (
    ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(event.code) ||
    (event.code === "Space" && gameState.screen === "playing")
  ) {
    event.preventDefault();
  }

  input.keys.add(event.code);
  if ((event.code === "Space" || event.code === "Enter") && !event.repeat) {
    triggerRestorePulse();
  }
});

window.addEventListener("keyup", (event) => {
  input.keys.delete(event.code);
});

let elapsed = 0;
let lastTimestamp = 0;

function update(dt) {
  elapsed += dt;

  if (player.pulseTimer > 0) {
    player.pulseTimer = Math.max(0, player.pulseTimer - dt);
  }

  if (statusToast.timer > 0) {
    statusToast.timer = Math.max(0, statusToast.timer - dt);
  }

  if (shakeTimer > 0) {
    shakeTimer = Math.max(0, shakeTimer - dt);
    if (shakeTimer <= 0) shakeIntensity = 0;
  }

  // Update floating popups & particle bursts even during win/loss transition
  for (let i = floatingTexts.length - 1; i >= 0; i--) {
    const ft = floatingTexts[i];
    ft.y += ft.vy * dt;
    ft.life -= dt;
    if (ft.life <= 0) floatingTexts.splice(i, 1);
  }
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= Math.pow(0.25, dt);
    p.vy *= Math.pow(0.25, dt);
    p.life -= dt;
    if (p.life <= 0) particles.splice(i, 1);
  }

  const targetProgress = (gameState.restoredCount / interactiveObjects.length) * 100;
  gameState.displayProgress += (targetProgress - gameState.displayProgress) * Math.min(1, dt * 6);

  if (gameState.screen !== "playing") return;

  // Countdown timer keeps running in Level 2 during diagnostics, pauses in Level 1 tutorial
  const timerPaused = gameState.activePickerNode && gameState.level === 1;
  if (!timerPaused && gameState.restoredCount < interactiveObjects.length) {
    gameState.timeRemaining = Math.max(0, gameState.timeRemaining - dt);
    if (gameState.timeRemaining <= 0) {
      triggerGameOver("timeout");
      return;
    }
    updateHUD();
  }

  // Pause movement & hazard hits while player is reading the Restore Step Picker
  if (gameState.activePickerNode) return;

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
      if (
        damageCooldown <= 0 &&
        Math.hypot(player.x - obs.x, player.y - obs.y) <= player.radius + obs.radius
      ) {
        damageCooldown = 1.0;
        applyIntegrityDamage(INTEGRITY_HIT_STEP, 50, `CORRUPTED DRONE HIT! -${INTEGRITY_HIT_STEP}% INTEGRITY`);
        if (gameState.screen !== "playing") return;
      }
    }

    for (const hz of hazardZones) {
      const cycle = Math.sin(elapsed * 2.2 + hz.phase);
      if (
        cycle > 0.72 &&
        damageCooldown <= 0 &&
        Math.hypot(player.x - hz.x, player.y - hz.y) <= hz.radius
      ) {
        damageCooldown = 1.0;
        applyIntegrityDamage(INTEGRITY_HIT_STEP, 35, `POWER SURGE HIT! -${INTEGRITY_HIT_STEP}% INTEGRITY`);
        if (gameState.screen !== "playing") return;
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
        const nodeToOpen = player.pendingNode;
        player.pendingNode = null;
        openStepPicker(nodeToOpen);
      }
    } else {
      player.x += (tdx / dist) * step;
      player.y += (tdy / dist) * step;
    }
  }

  // Keep drone inside arena and slide cleanly around the central monitor casing
  resolveCircleRectCollision(player, MONITOR_RECT);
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
      comp.status === "restored"
        ? THEME.restored
        : comp.status === "danger"
        ? THEME.danger
        : comp.status === "warn"
        ? THEME.warning
        : THEME.traceGlow;

    ctx.save();

    ctx.fillStyle =
      comp.status === "restored" ? "rgba(34, 197, 94, 0.5)" : "rgba(14, 165, 233, 0.45)";
    for (let i = 0; i < 4; i++) {
      const py = comp.y + 12 + i * 12;
      ctx.fillRect(comp.x - 5, py, 5, 4);
      ctx.fillRect(comp.x + comp.w, py, 5, 4);
    }

    ctx.fillStyle = "#081426";
    ctx.strokeStyle =
      comp.status === "restored" ? "rgba(34, 197, 94, 0.65)" : "rgba(14, 165, 233, 0.5)";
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

function drawTargetBeacon() {
  if (gameState.screen !== "playing" || gameState.activePickerNode) return;
  const target = getNextTargetNode();
  if (!target) return;

  const dist = Math.hypot(target.x - player.x, target.y - player.y);
  if (dist <= 52) return;

  const angle = Math.atan2(target.y - player.y, target.x - player.x);
  ctx.save();
  ctx.strokeStyle = "rgba(0, 229, 255, 0.35)";
  ctx.lineWidth = 1.5;
  ctx.setLineDash([5, 6]);
  ctx.beginPath();
  ctx.moveTo(
    player.x + Math.cos(angle) * (player.radius + 6),
    player.y + Math.sin(angle) * (player.radius + 6)
  );
  ctx.lineTo(
    target.x - Math.cos(angle) * (target.radius + 10),
    target.y - Math.sin(angle) * (target.radius + 10)
  );
  ctx.stroke();
  ctx.setLineDash([]);

  // Small directional arrowhead near the player drone
  const ax = player.x + Math.cos(angle) * (player.radius + 16);
  const ay = player.y + Math.sin(angle) * (player.radius + 16);
  ctx.translate(ax, ay);
  ctx.rotate(angle);
  ctx.fillStyle = THEME.traceGlow;
  ctx.beginPath();
  ctx.moveTo(5, 0);
  ctx.lineTo(-4, -3.5);
  ctx.lineTo(-4, 3.5);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawInteractiveObjects() {
  const nextTarget = getNextTargetNode();

  for (const obj of interactiveObjects) {
    const dist = Math.hypot(player.x - obj.x, player.y - obj.y);
    const isNear = dist <= 44 && !obj.repaired;
    const isTarget = nextTarget && nextTarget.id === obj.id;
    const color = obj.repaired
      ? THEME.restored
      : isTarget
      ? THEME.traceGlow
      : THEME.warning;

    ctx.save();

    // Pulsing outer ring
    const pulse = 1 + Math.sin(elapsed * 5) * 0.15;
    ctx.strokeStyle = color;
    ctx.lineWidth = isTarget && !obj.repaired ? 2 : 1.5;
    ctx.globalAlpha = obj.repaired ? 0.5 : 0.85;
    ctx.beginPath();
    ctx.arc(obj.x, obj.y, obj.radius * pulse + 4, 0, Math.PI * 2);
    ctx.stroke();

    // Core orb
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

    // Step order number inside unrepaired orb
    if (!obj.repaired) {
      ctx.shadowBlur = 0;
      ctx.fillStyle = color;
      ctx.font = `bold 10px ${THEME.font}`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(String(obj.order), obj.x, obj.y + 0.5);
    }

    // Target indicator label below next node
    if (isTarget && !obj.repaired) {
      ctx.shadowBlur = 0;
      ctx.fillStyle = THEME.traceGlow;
      ctx.font = `bold 9px ${THEME.font}`;
      ctx.textAlign = "center";
      ctx.fillText(`NEXT: ${obj.label}`, obj.x, obj.y + 24);
    }

    // Interaction prompt when player is nearby
    if (isNear && gameState.screen === "playing" && !gameState.activePickerNode) {
      ctx.shadowBlur = 0;
      ctx.fillStyle = "rgba(5, 11, 20, 0.92)";
      ctx.strokeStyle = THEME.traceGlow;
      ctx.lineWidth = 1;
      ctx.fillRect(obj.x - 50, obj.y - 36, 100, 17);
      ctx.strokeRect(obj.x - 50, obj.y - 36, 100, 17);

      ctx.fillStyle = THEME.traceGlow;
      ctx.font = `bold 9px ${THEME.font}`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("[SPACE] DIAGNOSE", obj.x, obj.y - 27.5);
    }

    ctx.restore();
  }
}

function drawPlayerDrone() {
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
    ctx.fillText(`${gameState.restoredCount}/${interactiveObjects.length} NODES ONLINE`, cx, sy + sh / 2 + 12);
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

  let text = "";
  if (gameState.activePickerNode) {
    text = "TUTORIAL: Read the diagnostic and press 1, 2, or 3 (or click) to select the correct restore step.";
  } else {
    const next = getNextTargetNode();
    if (!next) return;
    if (gameState.restoredCount === 0) {
      text = `TUTORIAL (LVL 1): Move to [${next.label}] (${next.locationHint}) and press SPACE or Click to diagnose.`;
    } else if (gameState.restoredCount === 1) {
      text = `GREAT! Next, follow the beacon to [${next.label}] (${next.locationHint}) and diagnose it.`;
    } else {
      text = `ALMOST THERE! Diagnose [${next.label}] (${next.locationHint}) to complete Level 1.`;
    }
  }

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

  // Pulsing hazard zones with warning countdown arc (SAFE -> WARNING -> ACTIVE)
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

      // Countdown ring during warning phase (fills clockwise as surge approaches)
      if (isWarning) {
        const ratio = Math.max(0, Math.min(1, (cycle - 0.2) / 0.52));
        ctx.strokeStyle = THEME.danger;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(hz.x, hz.y, hz.radius + 4, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * ratio);
        ctx.stroke();
      } else {
        ctx.fillStyle = THEME.danger;
        ctx.font = `bold 8px ${THEME.font}`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("SURGE!", hz.x, hz.y - hz.radius - 8);
      }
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
  const next = getNextTargetNode();
  const errFlash = Math.sin(elapsed * 5) > 0;
  ctx.shadowBlur = 0;
  ctx.fillStyle = errFlash ? THEME.danger : THEME.warning;
  ctx.font = `bold 11px ${THEME.font}`;
  ctx.textAlign = "center";
  ctx.fillText(
    errFlash
      ? `SYS.ERR // ORDER: ${getOrderString()}${next ? ` (NEXT: ${next.label})` : ""}`
      : "WARNING // AVOID DRONES & RED SURGE ZONES",
    GAME_WIDTH / 2,
    ARENA.y + ARENA.height - 22
  );

  ctx.restore();
}

function drawStatusToast() {
  if (statusToast.timer <= 0 || !statusToast.text) return;

  const alpha = Math.min(1, statusToast.timer / 0.4);
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.font = `bold 11px ${THEME.font}`;
  const textW = ctx.measureText(statusToast.text).width;
  const boxW = Math.min(ARENA.width - 40, textW + 28);
  const boxX = GAME_WIDTH / 2 - boxW / 2;
  const boxY = 108;

  ctx.fillStyle = "rgba(4, 9, 18, 0.92)";
  ctx.strokeStyle = statusToast.color;
  ctx.lineWidth = 1.5;
  ctx.fillRect(boxX, boxY, boxW, 24);
  ctx.strokeRect(boxX, boxY, boxW, 24);

  ctx.fillStyle = statusToast.color;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(statusToast.text, GAME_WIDTH / 2, boxY + 12);
  ctx.restore();
}

function drawParticlesAndPopups() {
  ctx.save();
  for (const p of particles) {
    const alpha = Math.max(0, Math.min(1, p.life / p.maxLife));
    ctx.globalAlpha = alpha;
    ctx.fillStyle = p.color;
    ctx.shadowColor = p.color;
    ctx.shadowBlur = 8;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.shadowBlur = 0;
  ctx.font = `bold 12px ${THEME.font}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  for (const ft of floatingTexts) {
    const alpha = Math.max(0, Math.min(1, ft.life / ft.maxLife));
    ctx.globalAlpha = alpha;
    ctx.fillStyle = ft.color;
    ctx.fillText(ft.text, ft.x, ft.y);
  }
  ctx.restore();
}

function render() {
  ctx.fillStyle = THEME.bg;
  ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

  ctx.save();
  if (shakeTimer > 0 && shakeIntensity > 0) {
    const mag = shakeIntensity * (shakeTimer / 0.25);
    const ox = (Math.random() * 2 - 1) * mag;
    const oy = (Math.random() * 2 - 1) * mag;
    ctx.translate(ox, oy);
  }

  drawArenaBoundary();
  drawCircuitTraces();
  drawSystemComponents();
  drawRestoreStepIndicator();
  drawDamagedMonitor();
  drawTargetBeacon();
  drawInteractiveObjects();
  drawLevel2Hazards();
  drawPlayerDrone();
  drawParticlesAndPopups();
  drawTutorialHint();
  drawStatusToast();
  ctx.restore();
}

function gameLoop(timestamp) {
  const dt = Math.max(0, Math.min((timestamp - lastTimestamp) / 1000, 0.1));
  lastTimestamp = timestamp;

  update(dt);
  render();

  requestAnimationFrame(gameLoop);
}

// Initialize HUD and sound controls on load
syncSoundUI();
updateHUD();

requestAnimationFrame((timestamp) => {
  lastTimestamp = timestamp;
  requestAnimationFrame(gameLoop);
});
