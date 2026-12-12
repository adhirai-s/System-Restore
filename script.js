// =========================================
// 1. Canvas & DOM Setup
// =========================================
const canvas = document.getElementById("gameCanvas");
const ctx = canvas && typeof canvas.getContext === "function" ? canvas.getContext("2d") : null;

const loadingScreen = document.getElementById("loadingScreen");
const loadingStatusHeading = document.getElementById("loadingStatusHeading");
const loadingProgressBar = document.getElementById("loadingProgressBar");
const loadingBarFill = document.getElementById("loadingBarFill");
const loadingPercent = document.getElementById("loadingPercent");
const loadingMessage = document.getElementById("loadingMessage");
const bootStepNodes = loadingScreen
  ? Array.from(loadingScreen.querySelectorAll("[data-boot-step]"))
  : [];
const skipLoadingBtn = document.getElementById("skipLoadingBtn");

const startScreen = document.getElementById("startScreen");
const mainMenuView = document.getElementById("mainMenuView");
const instructionsView = document.getElementById("instructionsView");
const startButton = document.getElementById("startButton");
const instructionsButton = document.getElementById("instructionsButton");
const instructionsBackBtn = document.getElementById("instructionsBackBtn");
const selectLevel1Btn = document.getElementById("selectLevel1Btn");
const selectLevel2Btn = document.getElementById("selectLevel2Btn");
const level2Badge = document.getElementById("level2Badge");
const level2Meta = document.getElementById("level2Meta");

const menuHighScore = document.getElementById("menuHighScore");
const menuLevelsCompleted = document.getElementById("menuLevelsCompleted");
const menuStepsCompleted = document.getElementById("menuStepsCompleted");
const menuAccuracy = document.getElementById("menuAccuracy");
const gameStatsModeTag = document.getElementById("gameStatsModeTag");
const statTotalScore = document.getElementById("statTotalScore");
const statTotalScoreMeta = document.getElementById("statTotalScoreMeta");
const statCompletedLevels = document.getElementById("statCompletedLevels");
const statCompletedLevelsMeta = document.getElementById("statCompletedLevelsMeta");
const statTasksCompleted = document.getElementById("statTasksCompleted");
const statTasksCompletedMeta = document.getElementById("statTasksCompletedMeta");
const statIncorrectSelections = document.getElementById("statIncorrectSelections");
const statIncorrectSelectionsMeta = document.getElementById("statIncorrectSelectionsMeta");
const resetStatsButton = document.getElementById("resetStatsButton");
const resetConfirmBox = document.getElementById("resetConfirmBox");
const confirmResetBtn = document.getElementById("confirmResetBtn");
const cancelResetBtn = document.getElementById("cancelResetBtn");

const restartConfirmOverlay = document.getElementById("restartConfirmOverlay");
const restartConfirmMessage = document.getElementById("restartConfirmMessage");
const confirmRestartBtn = document.getElementById("confirmRestartBtn");
const cancelRestartBtn = document.getElementById("cancelRestartBtn");

const muteButton = document.getElementById("muteButton");
const musicButton = document.getElementById("musicButton");
const sfxButton = document.getElementById("sfxButton");
const musicStateBadge = document.getElementById("musicStateBadge");
const sfxStateBadge = document.getElementById("sfxStateBadge");
const muteStateBadge = document.getElementById("muteStateBadge");
const pauseButton = document.getElementById("pauseButton");
const restartButton = document.getElementById("restartButton");
const mainMenuButton = document.getElementById("mainMenuButton");

const statusLed = document.getElementById("statusLed");
const hudLevel = document.getElementById("hudLevel");
const hudScorePanel = document.getElementById("hudScorePanel");
const hudScore = document.getElementById("hudScore");
const hudScoreDelta = document.getElementById("hudScoreDelta");
const hudTimerPanel = document.getElementById("hudTimerPanel");
const hudTimer = document.getElementById("hudTimer");
const hudTimerState = document.getElementById("hudTimerState");
const hudProgressPanel = document.getElementById("hudProgressPanel");
const hudProgress = document.getElementById("hudProgress");
const hudRemainingTasks = document.getElementById("hudRemainingTasks");
const hudProgressPercent = document.getElementById("hudProgressPercent");
const hudProgressBar = document.getElementById("hudProgressBar");
const hudProgressBarFill = document.getElementById("hudProgressBarFill");
const systemStatus = document.getElementById("systemStatus");
const footerHint = document.getElementById("footerHint");

const CANVAS_WIDTH = canvas && canvas.width ? canvas.width : 960;
const CANVAS_HEIGHT = canvas && canvas.height ? canvas.height : 540;
const VALID_GAME_STATES = new Set([
  "start",
  "playing",
  "paused",
  "restarting",
  "completed",
  "win",
  "gameover"
]);

function safeSetText(el, text) {
  if (el) el.textContent = text;
}

function safeToggleClass(el, className, force) {
  if (!el || !el.classList) return;
  if (typeof force === "boolean") {
    el.classList.toggle(className, force);
  } else {
    el.classList.toggle(className);
  }
}

function safeAddClass(el, ...classes) {
  if (el && el.classList) el.classList.add(...classes);
}

function safeRemoveClass(el, ...classes) {
  if (el && el.classList) el.classList.remove(...classes);
}

function safeSetAttr(el, name, value) {
  if (el) el.setAttribute(name, value);
}

function safeRemoveAttr(el, name) {
  if (el) el.removeAttribute(name);
}

function bindClick(el, handler) {
  if (el) el.addEventListener("click", handler);
}

function showFriendlyNotice(message, isCanvasError = false) {
  safeSetText(footerHint, message);
  if (gameState === "playing" || gameState === "paused") {
    feedbackMessage = message;
    feedbackType = isCanvasError ? "error" : "info";
  }
}

function getLevelConfig(level = currentLevel) {
  return LEVEL_CONFIGS[level] || LEVEL_CONFIGS[1];
}

let animationFrameId = null;
let loadingRafId = null;
let loadingFadeTimeoutId = null;
let hasCompletedBootSequence = false;
let isMenuExiting = false;
let lastActionTimestamp = 0;
let hasInitializedListeners = false;

const BOOT_INIT_STEPS = [
  { threshold: 0, text: "Checking system files..." },
  { threshold: 30, text: "Loading recovery tools..." },
  { threshold: 62, text: "Initializing security..." },
  { threshold: 92, text: "System ready." }
];

// Performance caches (offscreen backgrounds, gradients, HUD diff state, layout rect)
let cachedCanvasRect = null;
const bgCacheCanvases = { 1: null, 2: null };
const gradientCache = new Map();
let cachedStepButtonRects = [];
const hudRenderCache = {
  levelText: null,
  scoreText: null,
  timerText: null,
  progressText: null,
  remainingTasksText: null,
  progressPctText: null,
  progressBarPct: null,
  progressComplete: null,
  scoreDeltaHidden: null,
  scoreGainLossCleared: false,
  isPaused: null,
  isLowTime: null,
  isUrgentTime: null,
  timerStateText: null,
  pauseDisabled: null,
  pauseText: null,
  pauseAriaLabel: null,
  restartDisabled: null,
  menuDisabled: null,
  ledState: null
};

function focusElementSafely(el) {
  if (!el || typeof el.focus !== "function" || el.disabled) return;
  try {
    el.focus({ preventScroll: true });
  } catch (err) {
    el.focus();
  }
}

function getVisibleFocusableButtons(container) {
  if (!container) return [];
  return Array.from(container.querySelectorAll("button:not(:disabled)")).filter(
    (btn) => !btn.closest(".hidden") && btn.offsetParent !== null
  );
}

function handleArrowMenuNavigation(event, container) {
  const key = event.key ? event.key.toLowerCase() : "";
  if (!["arrowdown", "arrowright", "arrowup", "arrowleft", "home", "end"].includes(key)) {
    return false;
  }
  const buttons = getVisibleFocusableButtons(container);
  if (buttons.length === 0) return false;

  event.preventDefault();
  const activeIdx = buttons.indexOf(document.activeElement);
  let targetIdx = 0;

  if (key === "home") {
    targetIdx = 0;
  } else if (key === "end") {
    targetIdx = buttons.length - 1;
  } else if (key === "arrowdown" || key === "arrowright") {
    targetIdx = activeIdx >= 0 ? (activeIdx + 1) % buttons.length : 0;
  } else {
    targetIdx = activeIdx >= 0 ? (activeIdx - 1 + buttons.length) % buttons.length : buttons.length - 1;
  }

  focusElementSafely(buttons[targetIdx]);
  return true;
}

function invalidateCanvasRect() {
  cachedCanvasRect = null;
}

function getCachedLinearGradient(key, x0, y0, x1, y1, stops) {
  if (!ctx) return null;
  let grad = gradientCache.get(key);
  if (!grad) {
    grad = ctx.createLinearGradient(x0, y0, x1, y1);
    for (let i = 0; i < stops.length; i++) {
      grad.addColorStop(stops[i][0], stops[i][1]);
    }
    gradientCache.set(key, grad);
  }
  return grad;
}

function isRapidActionBlocked(cooldownMs = 160) {
  const now = performance.now();
  if (now - lastActionTimestamp < cooldownMs) {
    return true;
  }
  lastActionTimestamp = now;
  return false;
}

// =========================================
// 2. Level Configurations & Constants
// =========================================
const TOTAL_LEVELS = 2;

const LEVEL_CONFIGS = {
  1: {
    title: "LEVEL 1: SYSTEM RECOVERY",
    badge: "REPAIR TUTORIAL",
    timeLimit: 60,
    pointsCorrect: 100,
    pointsWrong: 0,
    steps: [
      "Scan System",
      "Identify Errors",
      "Select Restore Point",
      "Restart System"
    ],
    shortTags: ["SCAN", "ERRORS", "RESTORE", "REBOOT"],
    errors: [
      { code: "ERR-101", text: "Unscanned disk sectors" },
      { code: "ERR-204", text: "Corrupt boot registry" },
      { code: "ERR-309", text: "No restore point set" },
      { code: "ERR-412", text: "Core reboot required" }
    ]
  },
  2: {
    title: "LEVEL 2 – ADVANCED SYSTEM RECOVERY",
    badge: "CYBER CHALLENGE",
    timeLimit: 90,
    pointsCorrect: 150,
    pointsWrong: 50,
    hazardPenalty: 25,
    steps: [
      "Scan System",
      "Identify Errors",
      "Select Restore Point",
      "Verify System Files",
      "Restart System"
    ],
    shortTags: ["SCAN", "ERRORS", "RESTORE", "VERIFY", "REBOOT"],
    errors: [
      { code: "ERR-501", text: "Deep sector scan needed" },
      { code: "ERR-508", text: "Kernel malware detected" },
      { code: "ERR-514", text: "Backup image unmounted" },
      { code: "ERR-522", text: "File checksum mismatch" },
      { code: "ERR-530", text: "Reboot needs clearance" }
    ]
  }
};

const ENCOURAGING_MESSAGES = {
  "Scan System": "Great start! System scan complete — keep going!",
  "Identify Errors": "Nice work! Corrupted errors isolated!",
  "Select Restore Point": "Awesome job! Restore point locked in!",
  "Verify System Files": "Excellent! System files verified — almost done!",
  "Restart System": "Brilliant! Core rebooted and system restored!"
};

// Level 2 arena bounds & 5 node positions surrounding the central computer monitor
const LEVEL2_ARENA = { x: 294, y: 66, w: 642, h: 390 };
const LEVEL2_NODE_SLOTS = [
  { x: 310, y: 98, w: 204, h: 48 },
  { x: 710, y: 98, w: 204, h: 48 },
  { x: 710, y: 236, w: 204, h: 48 },
  { x: 310, y: 394, w: 204, h: 48 },
  { x: 710, y: 394, w: 204, h: 48 }
];

// Clickable modal button regions
const pauseResumeRect = { id: "pause-resume", x: 280, y: 342, w: 188, h: 46 };
const pauseRestartRect = { id: "pause-restart", x: 492, y: 342, w: 188, h: 46 };
const modalLeftRect = { id: "modal-left", x: 278, y: 386, w: 185, h: 42 };
const modalRightRect = { id: "modal-right", x: 497, y: 386, w: 185, h: 42 };
const modalTriLeftRect = { id: "modal-tri-left", x: 222, y: 386, w: 152, h: 42 };
const modalTriMidRect = { id: "modal-tri-mid", x: 388, y: 386, w: 184, h: 42 };
const modalTriRightRect = { id: "modal-tri-right", x: 586, y: 386, w: 152, h: 42 };

// =========================================
// 2B. High Score & Statistics Persistence
// =========================================
const STATS_STORAGE_KEY = "systemRestoreStats_v1";

function getDefaultStats() {
  return {
    highScore: 0,
    totalLevelsCompleted: 0,
    totalStepsCompleted: 0,
    totalCorrectSelections: 0,
    totalIncorrectSelections: 0,
    bestLevel1Time: null,
    bestLevel2Time: null
  };
}

function sanitizeNonNegativeInt(value) {
  return typeof value === "number" && Number.isFinite(value) && value >= 0
    ? Math.floor(value)
    : 0;
}

function sanitizeOptionalTime(value) {
  return typeof value === "number" && Number.isFinite(value) && value >= 0
    ? Number(value.toFixed(1))
    : null;
}

function loadStats() {
  const defaults = getDefaultStats();
  try {
    const rawText = window.localStorage.getItem(STATS_STORAGE_KEY);
    if (!rawText) return defaults;

    const parsed = JSON.parse(rawText);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return defaults;
    }

    return {
      highScore: sanitizeNonNegativeInt(parsed.highScore),
      totalLevelsCompleted: sanitizeNonNegativeInt(parsed.totalLevelsCompleted),
      totalStepsCompleted: sanitizeNonNegativeInt(parsed.totalStepsCompleted),
      totalCorrectSelections: sanitizeNonNegativeInt(parsed.totalCorrectSelections),
      totalIncorrectSelections: sanitizeNonNegativeInt(parsed.totalIncorrectSelections),
      bestLevel1Time: sanitizeOptionalTime(parsed.bestLevel1Time),
      bestLevel2Time: sanitizeOptionalTime(parsed.bestLevel2Time)
    };
  } catch {
    return defaults;
  }
}

function saveStats() {
  try {
    window.localStorage.setItem(STATS_STORAGE_KEY, JSON.stringify(stats));
  } catch {
    // Ignore storage errors (e.g. disabled storage or private browsing)
  }
}

function formatDuration(seconds) {
  if (typeof seconds !== "number" || !Number.isFinite(seconds)) {
    return "--";
  }
  return `${seconds.toFixed(1)}s`;
}

// =========================================
// 3. Game State & Visual Effect Variables
// =========================================
// Game states: "start" | "playing" | "paused" | "restarting" | "completed" | "win" | "gameover"
let gameState = "start";
let currentLevel = 1;
let level2Unlocked = false;

let animationTime = 0;
let lastFrameTime = null;

let score = 0;
let displayScore = 0;
let lastScoreDelta = 0;
let scoreDeltaTimer = 0;
let levelStartScore = 0;
let levelStartRunStats = null;
let restartReturnState = null;
let timeLeft = 60;
let currentStepIndex = 0;
let displayedSteps = [];
let stats = loadStats();
let runStats = {
  completedLevels: 0,
  stepsCompleted: 0,
  correctSelections: 0,
  incorrectSelections: 0,
  level1TimeTaken: null,
  level2TimeTaken: null,
  isNewHighScore: false
};
let feedbackMessage = "";
let feedbackType = "info"; // "info" | "success" | "error"
let wrongFlashStep = null;
let wrongFlashTimer = 0;
let correctFlashStep = null;
let correctFlashTimer = 0;
let hoveredButtonId = null;
let pressedButtonId = null;
const buttonHoverAmounts = {};

// Visual feedback effects
let monitorPulseTimer = 0;
let monitorShakeTimer = 0;
let activeMonitorAnim = ""; // "" | "scan" | "errors" | "restore" | "verify" | "restart"
let activeMonitorAnimTimer = 0;
let activeMonitorAnimDuration = 1.6;
let displayProgressRatio = 0;
let progressShimmerTimer = 0;
let levelTransitionTimer = 0;
let levelTransitionDuration = 0.9;
let levelTransitionTitle = "";
let endOverlayFade = 0;
let pauseOverlayFade = 0;
let lastCompletedStepName = "";
let clickRipples = [];
let floatingPopups = [];
let celebrationSparks = [];
let playerTrail = [];
let menuHideTimeoutId = null;

// Player indicator & Level 2 hazard state
let hazards = [];
let mousePos = { x: -100, y: -100, insideCanvas: false };
let player = { x: 478, y: 250, radius: 11, speed: 290 };
let keysPressed = {};
let hazardInvulnTimer = 0;
let hazardWarningTimer = 0;
let arenaFlashTimer = 0;

// =========================================
// 3B. Cyber-Tech Sound Engine (Web Audio API)
// =========================================
const CYBER_BASS_NOTES = [110, 110, 130.81, 146.83, 110, 110, 164.81, 146.83];
const CYBER_ARP_NOTES = [440, 523.25, 659.25, 523.25, 440, 587.33, 659.25, 783.99];

const AUDIO_STORAGE_KEY = "systemRestoreAudio_v1";

function loadAudioPreferences() {
  try {
    const raw = window.localStorage.getItem(AUDIO_STORAGE_KEY);
    if (!raw) return { isAllMuted: false, isMusicMuted: false, isSfxMuted: false };
    const parsed = JSON.parse(raw);
    return {
      isAllMuted: Boolean(parsed && parsed.isAllMuted),
      isMusicMuted: Boolean(parsed && parsed.isMusicMuted),
      isSfxMuted: Boolean(parsed && parsed.isSfxMuted)
    };
  } catch {
    return { isAllMuted: false, isMusicMuted: false, isSfxMuted: false };
  }
}

function saveAudioPreferences() {
  try {
    window.localStorage.setItem(
      AUDIO_STORAGE_KEY,
      JSON.stringify({ isAllMuted, isMusicMuted, isSfxMuted })
    );
  } catch {
    // Ignore storage errors (e.g. private browsing)
  }
}

const savedAudioPrefs = loadAudioPreferences();
let audioCtx = null;
let masterGainNode = null;
let sfxGainNode = null;
let musicGainNode = null;
let musicFilterNode = null;
let hasGameStarted = false;
let isAllMuted = savedAudioPrefs.isAllMuted;
let isMusicMuted = savedAudioPrefs.isMusicMuted;
let isSfxMuted = savedAudioPrefs.isSfxMuted;
let musicIntervalId = null;
let musicStepIndex = 0;
let activeAudioOscillators = [];
let lastSfxTimeMs = 0;

function initAudio() {
  try {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;

    if (!audioCtx) {
      audioCtx = new AudioContextClass();

      // Compressor prevents clipping or excessive loudness when sounds play
      const compressor = audioCtx.createDynamicsCompressor();
      compressor.threshold.setValueAtTime(-18, audioCtx.currentTime);
      compressor.knee.setValueAtTime(12, audioCtx.currentTime);
      compressor.ratio.setValueAtTime(6, audioCtx.currentTime);

      masterGainNode = audioCtx.createGain();
      masterGainNode.gain.setValueAtTime(isAllMuted ? 0 : 0.85, audioCtx.currentTime);

      sfxGainNode = audioCtx.createGain();
      sfxGainNode.gain.setValueAtTime(isAllMuted || isSfxMuted ? 0 : 0.24, audioCtx.currentTime);

      // Soft low-pass filter keeps background cyber-tech music gentle and warm
      musicFilterNode = audioCtx.createBiquadFilter();
      musicFilterNode.type = "lowpass";
      musicFilterNode.frequency.setValueAtTime(780, audioCtx.currentTime);

      musicGainNode = audioCtx.createGain();
      // Music stays muted until the player starts the game
      const musicLevel = hasGameStarted && !isMusicMuted && !isAllMuted ? 0.055 : 0;
      musicGainNode.gain.setValueAtTime(musicLevel, audioCtx.currentTime);

      sfxGainNode.connect(compressor);
      musicFilterNode.connect(musicGainNode);
      musicGainNode.connect(compressor);
      compressor.connect(masterGainNode);
      masterGainNode.connect(audioCtx.destination);
    }

    if (isAllMuted) {
      if (audioCtx.state === "running") {
        audioCtx.suspend().catch(() => {});
      }
    } else if (audioCtx.state === "suspended") {
      audioCtx.resume().catch(() => {});
    }
  } catch {
    audioCtx = null;
  }
}

function stopAllAudioNodes(filterFn = null) {
  if (!audioCtx) return;

  const now = audioCtx.currentTime;
  const remaining = [];

  activeAudioOscillators.forEach((entry) => {
    if (filterFn && !filterFn(entry)) {
      remaining.push(entry);
      return;
    }

    try {
      entry.gain.gain.cancelScheduledValues(0);
      entry.gain.gain.setValueAtTime(0.0001, now);
      entry.osc.stop(now + 0.01);
    } catch {
      // Oscillator already stopped
    }
  });

  activeAudioOscillators = remaining;
}

function stopActiveSfx() {
  stopAllAudioNodes((entry) => entry.isSfx);
}

function playTone(
  freq,
  duration,
  type = "sine",
  volume = 0.22,
  delay = 0,
  targetNode = sfxGainNode,
  isSfx = true
) {
  if (isAllMuted || !audioCtx || !targetNode) return;
  if (isSfx && isSfxMuted) return;
  if (!isSfx && (!hasGameStarted || isMusicMuted || gameState !== "playing")) return;

  try {
    const startTime = audioCtx.currentTime + delay;
    const osc = audioCtx.createOscillator();
    const noteGain = audioCtx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, startTime);

    noteGain.gain.setValueAtTime(0.0001, startTime);
    noteGain.gain.exponentialRampToValueAtTime(Math.max(0.001, volume), startTime + 0.015);
    noteGain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(noteGain);
    noteGain.connect(targetNode);

    osc.start(startTime);
    osc.stop(startTime + duration + 0.02);

    const entry = { osc, gain: noteGain, isSfx };
    activeAudioOscillators.push(entry);
    osc.onended = () => {
      activeAudioOscillators = activeAudioOscillators.filter((item) => item !== entry);
    };
  } catch {
    // Ignore transient audio playback errors so gameplay is never blocked
  }
}

function canTriggerSfx(cooldownMs = 70, requireGameStarted = true) {
  if (isAllMuted || isSfxMuted) return false;
  if (requireGameStarted && !hasGameStarted) return false;
  const nowMs = performance.now();
  if (nowMs - lastSfxTimeMs < cooldownMs) return false;
  lastSfxTimeMs = nowMs;
  stopActiveSfx();
  return true;
}

function playButtonClickSound() {
  if (isAllMuted || isSfxMuted) return;
  initAudio();
  if (!canTriggerSfx(35, false)) return;
  playTone(760, 0.055, "sine", 0.16, 0, sfxGainNode, true);
}

function playCorrectSound() {
  if (!canTriggerSfx(60)) return;
  playTone(523.25, 0.1, "triangle", 0.3, 0);
  playTone(783.99, 0.16, "sine", 0.34, 0.08);
}

function playStepCompleteSound() {
  if (!canTriggerSfx(120)) return;
  playTone(880, 0.09, "sine", 0.2, 0);
  playTone(1046.5, 0.14, "sine", 0.22, 0.07);
}

function playIncorrectSound() {
  if (!canTriggerSfx(90)) return;
  playTone(210, 0.12, "sawtooth", 0.24, 0);
  playTone(145, 0.2, "sawtooth", 0.28, 0.09);
}

function playHazardSound() {
  if (!canTriggerSfx(120)) return;
  playTone(290, 0.09, "square", 0.22, 0);
  playTone(125, 0.17, "sawtooth", 0.25, 0.07);
}

function playLevelCompleteSound(isFinalWin = false) {
  if (!canTriggerSfx(50)) return;
  playTone(523.25, 0.13, "triangle", 0.3, 0);
  playTone(659.25, 0.13, "triangle", 0.3, 0.1);
  playTone(783.99, 0.15, "triangle", 0.32, 0.2);
  playTone(1046.5, 0.28, "sine", 0.36, 0.3);

  if (isFinalWin) {
    playTone(1318.51, 0.38, "sine", 0.32, 0.44);
  }
}

function playGameOverSound() {
  if (!canTriggerSfx(50)) return;
  playTone(392.0, 0.15, "triangle", 0.28, 0);
  playTone(311.13, 0.15, "triangle", 0.26, 0.14);
  playTone(246.94, 0.18, "sawtooth", 0.22, 0.28);
  playTone(146.83, 0.36, "sawtooth", 0.24, 0.44);
}

function startMusicLoop() {
  if (!hasGameStarted || isAllMuted || isMusicMuted || gameState !== "playing") return;
  if (!audioCtx || !musicFilterNode || !musicGainNode) return;

  // Ensure no duplicate background timer interval can exist
  if (musicIntervalId !== null) {
    clearInterval(musicIntervalId);
    musicIntervalId = null;
  }

  musicGainNode.gain.setValueAtTime(0.055, audioCtx.currentTime);

  musicIntervalId = window.setInterval(() => {
    if (!hasGameStarted || isAllMuted || isMusicMuted || gameState !== "playing") return;

    const bassFreq = CYBER_BASS_NOTES[musicStepIndex % CYBER_BASS_NOTES.length];
    const arpFreq = CYBER_ARP_NOTES[musicStepIndex % CYBER_ARP_NOTES.length];

    playTone(bassFreq, 0.28, "triangle", 0.38, 0, musicFilterNode, false);
    if (musicStepIndex % 2 === 0) {
      playTone(arpFreq, 0.22, "sine", 0.18, 0.05, musicFilterNode, false);
    }

    musicStepIndex += 1;
  }, 340);
}

function stopMusicLoop() {
  if (musicIntervalId !== null) {
    clearInterval(musicIntervalId);
    musicIntervalId = null;
  }
  if (audioCtx && musicGainNode) {
    musicGainNode.gain.setValueAtTime(0, audioCtx.currentTime);
  }
}

function syncAudioControls() {
  const musicActive = !isMusicMuted && !isAllMuted;
  const sfxActive = !isSfxMuted && !isAllMuted;

  safeSetAttr(musicButton, "aria-pressed", String(!isMusicMuted));
  safeSetAttr(
    musicButton,
    "aria-label",
    isAllMuted
      ? "Background music: Muted by Mute All. Click to adjust"
      : isMusicMuted
        ? "Background music: Off. Click to turn on"
        : "Background music: On. Click to turn off"
  );
  safeToggleClass(musicButton, "hud-btn--muted", !musicActive);
  safeSetText(musicStateBadge, isMusicMuted ? "OFF" : isAllMuted ? "MUTED" : "ON");
  if (musicStateBadge) {
    musicStateBadge.className = `audio-badge ${
      musicActive ? "audio-badge--on" : "audio-badge--off"
    }`;
  }

  safeSetAttr(sfxButton, "aria-pressed", String(!isSfxMuted));
  safeSetAttr(
    sfxButton,
    "aria-label",
    isAllMuted
      ? "Sound effects: Muted by Mute All. Click to adjust"
      : isSfxMuted
        ? "Sound effects: Off. Click to turn on"
        : "Sound effects: On. Click to turn off"
  );
  safeToggleClass(sfxButton, "hud-btn--muted", !sfxActive);
  safeSetText(sfxStateBadge, isSfxMuted ? "OFF" : isAllMuted ? "MUTED" : "ON");
  if (sfxStateBadge) {
    sfxStateBadge.className = `audio-badge ${
      sfxActive ? "audio-badge--on" : "audio-badge--off"
    }`;
  }

  safeSetAttr(muteButton, "aria-pressed", String(isAllMuted));
  safeSetAttr(
    muteButton,
    "aria-label",
    isAllMuted
      ? "Mute all audio: On. Click to unmute music and sound effects"
      : "Mute all audio: Off. Click to mute music and sound effects"
  );
  safeToggleClass(muteButton, "hud-btn--muted", false);
  safeToggleClass(muteButton, "audio-btn--mute-active", isAllMuted);
  safeSetText(muteStateBadge, isAllMuted ? "ON" : "OFF");
  if (muteStateBadge) {
    muteStateBadge.className = `audio-badge ${
      isAllMuted ? "audio-badge--muted-alert" : "audio-badge--off"
    }`;
  }
}

function toggleMute() {
  isAllMuted = !isAllMuted;
  saveAudioPreferences();

  if (isAllMuted) {
    stopMusicLoop();
    stopAllAudioNodes();
    if (audioCtx) {
      const now = audioCtx.currentTime;
      if (masterGainNode) masterGainNode.gain.setValueAtTime(0, now);
      if (sfxGainNode) sfxGainNode.gain.setValueAtTime(0, now);
      if (musicGainNode) musicGainNode.gain.setValueAtTime(0, now);
      if (audioCtx.state === "running") {
        audioCtx.suspend().catch(() => {});
      }
    }
  } else {
    initAudio();
    if (audioCtx) {
      const now = audioCtx.currentTime;
      if (masterGainNode) masterGainNode.gain.setValueAtTime(0.85, now);
      if (sfxGainNode) sfxGainNode.gain.setValueAtTime(isSfxMuted ? 0 : 0.24, now);
      if (hasGameStarted && gameState === "playing" && !isMusicMuted) {
        startMusicLoop();
      }
      playButtonClickSound();
    } else if (typeof showFriendlyNotice === "function") {
      showFriendlyNotice("Audio playback is unavailable in this browser.");
    }
  }

  syncAudioControls();
}

function toggleMusic() {
  isMusicMuted = !isMusicMuted;
  saveAudioPreferences();

  if (!isAllMuted) {
    initAudio();
    playButtonClickSound();
  }

  if (audioCtx && musicGainNode) {
    if (isMusicMuted || isAllMuted) {
      stopMusicLoop();
      stopAllAudioNodes((entry) => !entry.isSfx);
    } else if (hasGameStarted && gameState === "playing") {
      startMusicLoop();
    }
  } else if (!isAllMuted && !audioCtx && typeof showFriendlyNotice === "function") {
    showFriendlyNotice("Audio playback is unavailable in this browser.");
  }

  syncAudioControls();
}

function toggleSfx() {
  isSfxMuted = !isSfxMuted;
  saveAudioPreferences();

  if (isSfxMuted || isAllMuted) {
    stopActiveSfx();
    if (audioCtx && sfxGainNode) {
      sfxGainNode.gain.setValueAtTime(0, audioCtx.currentTime);
    }
  } else {
    initAudio();
    if (audioCtx && sfxGainNode) {
      sfxGainNode.gain.setValueAtTime(0.24, audioCtx.currentTime);
    } else if (!isAllMuted && !audioCtx && typeof showFriendlyNotice === "function") {
      showFriendlyNotice("Audio playback is unavailable in this browser.");
    }
    playButtonClickSound();
  }

  syncAudioControls();
}

// =========================================
// 4. Computer System Background Data
// =========================================
const circuitPaths = [
  { points: [[20, 75], [140, 75], [185, 115], [305, 115]], pulseOffset: 0.0 },
  { points: [[20, 465], [150, 465], [195, 420], [320, 420]], pulseOffset: 0.35 },
  { points: [[940, 85], [810, 85], [760, 130], [645, 130]], pulseOffset: 0.2 },
  { points: [[940, 455], [810, 455], [760, 410], [645, 410]], pulseOffset: 0.65 },
  { points: [[150, 12], [150, 170], [85, 235], [85, 340]], pulseOffset: 0.5 },
  { points: [[810, 12], [810, 170], [875, 235], [875, 340]], pulseOffset: 0.8 },
  { points: [[280, 260], [340, 260]], pulseOffset: 0.12 },
  { points: [[615, 260], [685, 260]], pulseOffset: 0.72 }
].map((path) => {
  const segmentLengths = [];
  let totalLength = 0;
  for (let i = 0; i < path.points.length - 1; i++) {
    const segLen = Math.hypot(
      path.points[i + 1][0] - path.points[i][0],
      path.points[i + 1][1] - path.points[i][1]
    );
    segmentLengths.push(segLen);
    totalLength += segLen;
  }
  return { ...path, segmentLengths, totalLength };
});

const dataParticles = Array.from({ length: 28 }, (_, index) => {
  const alpha = 0.22 + (index % 5) * 0.08;
  return {
    x: (index * 97) % CANVAS_WIDTH,
    y: (index * 61) % CANVAS_HEIGHT,
    radius: (index % 3) + 1.2,
    speedY: 0.25 + (index % 4) * 0.12,
    alpha,
    glowColor: `rgba(0, 212, 255, ${(alpha * 0.25).toFixed(3)})`,
    coreColor: `rgba(125, 211, 252, ${alpha})`
  };
});

// =========================================
// 5. HUD Sync & Level Setup Logic
// =========================================
function formatDigitalClock(totalSeconds) {
  const safe = Math.max(0, Math.ceil(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

function syncHud() {
  const config = getLevelConfig();
  const isStart = gameState === "start";
  const isActiveRun = gameState === "playing" || gameState === "paused";
  const displaySeconds = Math.max(0, Math.ceil(Number.isFinite(timeLeft) ? timeLeft : 0));

  const nextLevelText = isStart ? "LEVEL: --" : `LEVEL: ${currentLevel} / ${TOTAL_LEVELS}`;
  if (hudRenderCache.levelText !== nextLevelText) {
    hudRenderCache.levelText = nextLevelText;
    safeSetText(hudLevel, nextLevelText);
  }

  const nextScoreText = `SCORE: ${score}`;
  if (hudRenderCache.scoreText !== nextScoreText) {
    hudRenderCache.scoreText = nextScoreText;
    safeSetText(hudScore, nextScoreText);
  }

  const nextTimerText = isStart ? "--:--" : formatDigitalClock(displaySeconds);
  if (hudRenderCache.timerText !== nextTimerText) {
    hudRenderCache.timerText = nextTimerText;
    safeSetText(hudTimer, nextTimerText);
  }

  const totalTasks = config.steps.length;
  const completedTasks = isStart ? 0 : Math.min(totalTasks, currentStepIndex);
  const remainingTasks = isStart ? 0 : Math.max(0, totalTasks - completedTasks);
  const progressPct =
    isStart || totalTasks <= 0 ? 0 : Math.round((completedTasks / totalTasks) * 100);
  const isLevelTasksComplete = !isStart && remainingTasks === 0;

  const nextProgressText = isStart
    ? "TASKS: 0/0"
    : `TASKS: ${completedTasks}/${totalTasks}`;
  if (hudRenderCache.progressText !== nextProgressText) {
    hudRenderCache.progressText = nextProgressText;
    safeSetText(hudProgress, nextProgressText);
  }

  const nextRemainingText = isStart
    ? "LEFT: 0"
    : isLevelTasksComplete
      ? "COMPLETE!"
      : `LEFT: ${remainingTasks}`;
  if (hudRenderCache.remainingTasksText !== nextRemainingText) {
    hudRenderCache.remainingTasksText = nextRemainingText;
    safeSetText(hudRemainingTasks, nextRemainingText);
  }

  const nextPctText = `${progressPct}%`;
  if (hudRenderCache.progressPctText !== nextPctText) {
    hudRenderCache.progressPctText = nextPctText;
    safeSetText(hudProgressPercent, nextPctText);
  }

  if (hudRenderCache.progressBarPct !== progressPct) {
    hudRenderCache.progressBarPct = progressPct;
    if (hudProgressBarFill) {
      hudProgressBarFill.style.width = `${progressPct}%`;
    }
    safeSetAttr(hudProgressBar, "aria-valuenow", String(progressPct));
  }

  if (hudRenderCache.progressComplete !== isLevelTasksComplete) {
    hudRenderCache.progressComplete = isLevelTasksComplete;
    safeToggleClass(hudProgressPanel, "hud-progress-panel--complete", isLevelTasksComplete);
  }

  const shouldHideDelta = scoreDeltaTimer <= 0 || isStart;
  if (shouldHideDelta) {
    if (!hudRenderCache.scoreDeltaHidden) {
      hudRenderCache.scoreDeltaHidden = true;
      safeAddClass(hudScoreDelta, "hidden");
      safeRemoveClass(hudScorePanel, "hud-score-panel--gain", "hud-score-panel--loss");
    }
  } else {
    hudRenderCache.scoreDeltaHidden = false;
  }

  const isPaused = gameState === "paused";
  const isLowTime = isActiveRun && !isPaused && displaySeconds <= 15;
  const isUrgentTime = isActiveRun && !isPaused && displaySeconds <= 10;

  if (hudRenderCache.isPaused !== isPaused) {
    hudRenderCache.isPaused = isPaused;
    safeToggleClass(hudTimerPanel, "hud-timer-panel--paused", isPaused);
  }
  if (hudRenderCache.isLowTime !== isLowTime) {
    hudRenderCache.isLowTime = isLowTime;
    safeToggleClass(hudTimerPanel, "hud-timer-panel--warning", isLowTime);
  }
  if (hudRenderCache.isUrgentTime !== isUrgentTime) {
    hudRenderCache.isUrgentTime = isUrgentTime;
    safeToggleClass(hudTimerPanel, "hud-timer-panel--urgent", isUrgentTime);
  }

  const nextTimerStateText = isPaused
    ? "PAUSED"
    : isUrgentTime
      ? "URGENT"
      : isLowTime
        ? "LOW"
        : "";
  if (hudRenderCache.timerStateText !== nextTimerStateText) {
    hudRenderCache.timerStateText = nextTimerStateText;
    safeSetText(hudTimerState, nextTimerStateText);
    safeToggleClass(hudTimerState, "hidden", !nextTimerStateText);
  }

  const isConfirmOpen =
    restartConfirmOverlay && !restartConfirmOverlay.classList.contains("hidden");
  const nextPauseDisabled = !isActiveRun || Boolean(isConfirmOpen);
  const nextPauseText = gameState === "paused" ? "Resume" : "Pause";
  const nextPauseAriaLabel =
    gameState === "paused" ? "Resume paused game" : "Pause active game";
  if (pauseButton) {
    if (hudRenderCache.pauseDisabled !== nextPauseDisabled) {
      hudRenderCache.pauseDisabled = nextPauseDisabled;
      pauseButton.disabled = nextPauseDisabled;
    }
    if (hudRenderCache.pauseText !== nextPauseText) {
      hudRenderCache.pauseText = nextPauseText;
      pauseButton.textContent = nextPauseText;
    }
    if (hudRenderCache.pauseAriaLabel !== nextPauseAriaLabel) {
      hudRenderCache.pauseAriaLabel = nextPauseAriaLabel;
      safeSetAttr(pauseButton, "aria-label", nextPauseAriaLabel);
    }
  }

  const nextRestartDisabled = isStart || Boolean(isConfirmOpen) || gameState === "restarting";
  if (restartButton && hudRenderCache.restartDisabled !== nextRestartDisabled) {
    hudRenderCache.restartDisabled = nextRestartDisabled;
    restartButton.disabled = nextRestartDisabled;
  }

  if (mainMenuButton && hudRenderCache.menuDisabled !== isStart) {
    hudRenderCache.menuDisabled = isStart;
    mainMenuButton.disabled = isStart;
  }

  const nextLedState =
    gameState === "paused"
      ? "paused"
      : gameState === "gameover"
        ? "danger"
        : gameState === "completed" || gameState === "win"
          ? "success"
          : "default";

  if (hudRenderCache.ledState !== nextLedState) {
    hudRenderCache.ledState = nextLedState;
    safeRemoveClass(statusLed, "paused", "danger", "success");
    if (nextLedState !== "default") {
      safeAddClass(statusLed, nextLedState);
    }
  }
}

function createShuffledSteps(correctSequence) {
  const steps = [...correctSequence];

  for (let i = steps.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [steps[i], steps[j]] = [steps[j], steps[i]];
  }

  const isAlreadyOrdered = steps.every((step, i) => step === correctSequence[i]);
  if (isAlreadyOrdered) {
    [steps[0], steps[1]] = [steps[1], steps[0]];
  }

  return steps;
}

function createLevel2Hazards() {
  return [
    {
      x: 360,
      y: 157,
      vx: 185,
      vy: 0,
      minX: 318,
      maxX: 912,
      minY: 157,
      maxY: 157,
      radius: 12
    },
    {
      x: 890,
      y: 374,
      vx: -195,
      vy: 0,
      minX: 318,
      maxX: 912,
      minY: 374,
      maxY: 374,
      radius: 12
    },
    {
      x: 654,
      y: 112,
      vx: 0,
      vy: 150,
      minX: 654,
      maxX: 654,
      minY: 102,
      maxY: 438,
      radius: 12
    },
    {
      x: 326,
      y: 365,
      vx: 0,
      vy: -130,
      minX: 326,
      maxX: 326,
      minY: 164,
      maxY: 374,
      radius: 11
    },
    {
      x: 790,
      y: 200,
      vx: 130,
      vy: 115,
      minX: 620,
      maxX: 914,
      minY: 158,
      maxY: 376,
      radius: 11
    }
  ];
}

function spawnClickRipple(x, y, color = "#00d4ff") {
  clickRipples.push({ x, y, radius: 6, alpha: 0.9, color });
}

function spawnPopup(x, y, text, color) {
  floatingPopups.push({ x, y, text, color, alpha: 1.0, vy: -34 });
}

function spawnSuccessBurst(x, y, count = 12, mode = "step") {
  const palette =
    mode === "victory"
      ? ["#00d4ff", "#4ade80", "#67e8f9", "#fde047"]
      : ["#00d4ff", "#4ade80", "#7dd3fc"];

  for (let i = 0; i < count; i++) {
    const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.35;
    const speed = (mode === "victory" ? 75 : 52) + Math.random() * 68;
    celebrationSparks.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 12,
      radius: 1.6 + Math.random() * 1.8,
      alpha: 0.95,
      decay: 1.15 + Math.random() * 0.6,
      color: palette[i % palette.length]
    });
  }
}

function triggerScoreChange(delta) {
  if (!delta) return;
  lastScoreDelta = delta;
  scoreDeltaTimer = 1.35;

  const isGain = delta > 0;
  safeSetText(hudScoreDelta, isGain ? `+${delta}` : `${delta}`);
  safeRemoveClass(hudScoreDelta, "hidden", "hud-score__delta--gain", "hud-score__delta--loss");
  safeAddClass(hudScoreDelta, isGain ? "hud-score__delta--gain" : "hud-score__delta--loss");

  safeRemoveClass(hudScorePanel, "hud-score-panel--gain", "hud-score-panel--loss");
  if (hudScorePanel) {
    void hudScorePanel.offsetWidth;
  }
  safeAddClass(hudScorePanel, isGain ? "hud-score-panel--gain" : "hud-score-panel--loss");
}

function startLevel(levelNumber, keepScore = false) {
  if (!LEVEL_CONFIGS[levelNumber]) {
    showFriendlyNotice("Requested level was not found. Starting Level 1 instead.", true);
    levelNumber = 1;
    keepScore = false;
  }
  if (levelNumber === 2 && !level2Unlocked) {
    showFriendlyNotice("Level 2 is locked! Complete Level 1 first to unlock it.");
    return;
  }
  if (!canvas || !ctx) {
    showFriendlyNotice("Unable to start gameplay because the game canvas is missing.", true);
    return;
  }

  hideRestartConfirmation();
  const config = getLevelConfig(levelNumber);
  currentLevel = levelNumber;
  gameState = "playing";

  if (!keepScore) {
    score = 0;
  }
  levelStartScore = score;
  levelStartRunStats = { ...runStats };
  displayScore = score;
  lastScoreDelta = 0;
  scoreDeltaTimer = 0;

  timeLeft = config.timeLimit;
  currentStepIndex = 0;
  displayedSteps = createShuffledSteps(config.steps);
  rebuildStepButtonRects();
  invalidateCanvasRect();
  wrongFlashStep = null;
  wrongFlashTimer = 0;
  correctFlashStep = null;
  correctFlashTimer = 0;
  hoveredButtonId = null;
  monitorPulseTimer = 0;
  monitorShakeTimer = 0;
  activeMonitorAnim = "";
  activeMonitorAnimTimer = 0;
  displayProgressRatio = 0;
  progressShimmerTimer = 0;
  lastCompletedStepName = "";
  clickRipples = [];
  floatingPopups = [];
  celebrationSparks = [];
  playerTrail = [];
  keysPressed = {};
  hazardInvulnTimer = levelNumber === 2 ? 1.35 : 1.0;
  hazardWarningTimer = 0;
  arenaFlashTimer = 0;
  lastFrameTime = null;

  levelTransitionDuration = levelNumber === 2 ? 0.95 : 0.55;
  levelTransitionTimer = levelTransitionDuration;
  endOverlayFade = 0;
  pauseOverlayFade = 0;
  levelTransitionTitle =
    levelNumber === 2
      ? "LEVEL 2 // ADVANCED SYSTEM RECOVERY"
      : "LEVEL 1 // SYSTEM RECOVERY";

  if (levelNumber === 2) {
    player.x = 332;
    player.y = 260;
    hazards = createLevel2Hazards();
    feedbackMessage = "Move with WASD/Arrows or Mouse! Dodge hazards & activate checkpoints.";
    safeSetText(systemStatus, "STATUS: LEVEL 2 // CYBER CHALLENGE");
    safeSetText(footerHint, "MOVE: WASD/ARROWS/MOUSE | INTERACT: SPACE OR CLICK | PAUSE: P");
  } else {
    player.x = 636;
    player.y = 250;
    hazards = [];
    feedbackMessage = `Repair Tutorial: Select "${config.steps[0]}" first, then follow Steps 2 to 4 in order.`;
    safeSetText(systemStatus, "STATUS: LEVEL 1 // REPAIR TUTORIAL");
    safeSetText(footerHint, "MOVE: WASD/ARROWS/MOUSE | INTERACT: SPACE OR CLICK | PAUSE: P");
  }

  feedbackType = "info";
  syncHud();
  syncStatsMenuDisplay();
  refreshCursorHover();
  startMusicLoop();
  ensureRenderLoopActive();
  focusElementSafely(canvas);
}

function resetRunStats() {
  runStats = {
    completedLevels: 0,
    stepsCompleted: 0,
    correctSelections: 0,
    incorrectSelections: 0,
    level1TimeTaken: null,
    level2TimeTaken: null,
    isNewHighScore: false
  };
}

function syncStatsMenuDisplay() {
  safeSetText(menuHighScore, String(stats.highScore));
  safeSetText(menuLevelsCompleted, String(stats.totalLevelsCompleted));
  safeSetText(menuStepsCompleted, String(stats.totalStepsCompleted));
  safeSetText(
    menuAccuracy,
    `${stats.totalCorrectSelections} / ${stats.totalIncorrectSelections}`
  );

  const isMenuIdle = gameState === "start";
  safeSetText(
    gameStatsModeTag,
    isMenuIdle
      ? "ALL-TIME RECORD"
      : gameState === "win"
        ? "FINAL VICTORY"
        : gameState === "completed"
          ? "LEVEL 1 CLEAR"
          : gameState === "gameover"
            ? "RUN ENDED"
            : `LIVE // LEVEL ${currentLevel}`
  );

  if (isMenuIdle) {
    safeSetText(statTotalScore, `${stats.highScore} pts`);
    safeSetText(statTotalScoreMeta, "High Score");
    safeSetText(statCompletedLevels, String(stats.totalLevelsCompleted));
    safeSetText(statCompletedLevelsMeta, "All-Time Clears");
    safeSetText(statTasksCompleted, String(stats.totalStepsCompleted));
    safeSetText(statTasksCompletedMeta, "All-Time Tasks");
    safeSetText(statIncorrectSelections, String(stats.totalIncorrectSelections));
    safeSetText(statIncorrectSelectionsMeta, "All-Time Wrong");
  } else {
    safeSetText(statTotalScore, `${score} pts`);
    safeSetText(statTotalScoreMeta, `Best: ${stats.highScore}`);
    safeSetText(statCompletedLevels, `${runStats.completedLevels} / ${TOTAL_LEVELS}`);
    safeSetText(statCompletedLevelsMeta, `Total: ${stats.totalLevelsCompleted}`);
    safeSetText(statTasksCompleted, String(runStats.stepsCompleted));
    safeSetText(statTasksCompletedMeta, `Total: ${stats.totalStepsCompleted}`);
    safeSetText(statIncorrectSelections, String(runStats.incorrectSelections));
    safeSetText(statIncorrectSelectionsMeta, `Total: ${stats.totalIncorrectSelections}`);
  }
}

function showResetConfirmation() {
  safeRemoveClass(resetConfirmBox, "hidden");
  focusElementSafely(cancelResetBtn);
}

function hideResetConfirmation(restoreFocus = false) {
  safeAddClass(resetConfirmBox, "hidden");
  if (restoreFocus) {
    focusElementSafely(resetStatsButton);
  }
}

function confirmResetStatistics() {
  stats = getDefaultStats();
  resetRunStats();
  saveStats();
  syncStatsMenuDisplay();
  hideResetConfirmation(true);
  safeSetText(footerHint, "STATISTICS RESET TO ZERO");
}

function syncLevelSelectCards() {
  if (selectLevel2Btn) {
    selectLevel2Btn.disabled = !level2Unlocked;
    safeToggleClass(selectLevel2Btn, "level-card--locked", !level2Unlocked);
    safeSetAttr(
      selectLevel2Btn,
      "aria-label",
      level2Unlocked
        ? "Level 2: Advanced System Recovery. Unlocked. 5 steps in 90 seconds with moving hazards."
        : "Level 2: Advanced System Recovery. Locked. Complete Level 1 to unlock."
    );
  }

  if (level2Unlocked) {
    safeSetText(level2Badge, "UNLOCKED");
    safeRemoveClass(level2Badge, "level-badge--locked");
    safeAddClass(level2Badge, "level-badge--unlocked");
    safeSetText(level2Meta, "5 Steps • 90s • Moving Hazards");
  } else {
    safeSetText(level2Badge, "LOCKED");
    safeRemoveClass(level2Badge, "level-badge--unlocked");
    safeAddClass(level2Badge, "level-badge--locked");
    safeSetText(level2Meta, "Complete Level 1 to unlock");
  }
}

function showMainMenuView(restoreFocusTo = null) {
  safeRemoveClass(mainMenuView, "hidden");
  safeRemoveAttr(mainMenuView, "aria-hidden");
  safeAddClass(instructionsView, "hidden");
  safeSetAttr(instructionsView, "aria-hidden", "true");
  hideResetConfirmation(false);
  syncStatsMenuDisplay();
  syncLevelSelectCards();
  if (restoreFocusTo) {
    focusElementSafely(restoreFocusTo);
  }
}

function showInstructionsView() {
  safeAddClass(mainMenuView, "hidden");
  safeSetAttr(mainMenuView, "aria-hidden", "true");
  safeRemoveClass(instructionsView, "hidden");
  safeSetAttr(instructionsView, "aria-hidden", "false");
  focusElementSafely(instructionsBackBtn);
}

function launchFromMenu(levelNumber) {
  if (isMenuExiting || gameState !== "start") return;
  if (levelNumber === 2 && !level2Unlocked) {
    showFriendlyNotice("Level 2 is locked! Complete Level 1 first to unlock it.");
    return;
  }
  if (!canvas || !ctx) {
    showFriendlyNotice("Cannot start game: canvas display is unavailable.", true);
    return;
  }

  isMenuExiting = true;
  hasGameStarted = true;
  hideResetConfirmation();

  if (menuHideTimeoutId !== null) {
    window.clearTimeout(menuHideTimeoutId);
    menuHideTimeoutId = null;
  }

  safeAddClass(startScreen, "start-overlay--exiting");
  safeSetAttr(startScreen, "aria-hidden", "true");
  menuHideTimeoutId = window.setTimeout(() => {
    safeAddClass(startScreen, "hidden");
    if (startScreen) startScreen.style.display = "none";
    menuHideTimeoutId = null;
    isMenuExiting = false;
    invalidateCanvasRect();
  }, 240);

  initAudio();
  resetRunStats();
  startLevel(levelNumber, false);
  ensureRenderLoopActive();
}

function restartFullGame() {
  if (isRapidActionBlocked(180)) return;
  level2Unlocked = false;
  syncLevelSelectCards();
  resetRunStats();
  startLevel(1, false);
}

function restartCurrentLevel() {
  if (isRapidActionBlocked(180)) return;
  const targetLevel = LEVEL_CONFIGS[currentLevel] ? currentLevel : 1;
  score = targetLevel === 1 ? 0 : levelStartScore;
  if (levelStartRunStats) {
    runStats = { ...levelStartRunStats };
  } else {
    resetRunStats();
  }
  startLevel(targetLevel, true);
}

function hideRestartConfirmation() {
  if (!restartConfirmOverlay) return;
  safeAddClass(restartConfirmOverlay, "hidden");
  safeSetAttr(restartConfirmOverlay, "aria-hidden", "true");
  restartReturnState = null;
}

function openRestartConfirmation() {
  if (gameState === "start") {
    showFriendlyNotice("Start a level first before restarting.");
    return;
  }
  if (gameState === "restarting") {
    showFriendlyNotice("System reboot is completing — please wait a moment.");
    return;
  }
  if (!restartConfirmOverlay || !restartConfirmOverlay.classList.contains("hidden")) {
    return;
  }

  restartReturnState = gameState;
  if (gameState === "playing") {
    gameState = "paused";
    keysPressed = {};
    hoveredButtonId = null;
    stopMusicLoop();
    safeSetText(systemStatus, `STATUS: LEVEL ${currentLevel} // CONFIRM RESTART`);
    safeSetText(footerHint, "CONFIRM RESTART OR CLICK CANCEL TO CONTINUE");
  }

  safeSetText(
    restartConfirmMessage,
    currentLevel === 2
      ? "Restart Level 2 from the beginning? Timer (90s), player position, recovery progress, and Level 2 score will reset."
      : "Restart Level 1 from the beginning? Timer (60s), player position, recovery progress, and score will reset."
  );

  safeRemoveClass(restartConfirmOverlay, "hidden");
  safeSetAttr(restartConfirmOverlay, "aria-hidden", "false");
  refreshCursorHover();
  syncHud();
  focusElementSafely(cancelRestartBtn);
}

function cancelRestartConfirmation() {
  if (!restartConfirmOverlay || restartConfirmOverlay.classList.contains("hidden")) return;

  const priorState = restartReturnState;
  hideRestartConfirmation();

  if (priorState === "playing") {
    gameState = "playing";
    keysPressed = {};
    lastFrameTime = null;
    safeSetText(
      systemStatus,
      currentLevel === 2
        ? "STATUS: LEVEL 2 // CYBER CHALLENGE"
        : "STATUS: LEVEL 1 // REPAIR TUTORIAL"
    );
    safeSetText(
      footerHint,
      "MOVE: WASD/ARROWS/MOUSE | INTERACT: SPACE OR CLICK | PAUSE: P"
    );
    startMusicLoop();
  } else if (priorState && VALID_GAME_STATES.has(priorState)) {
    gameState = priorState;
  }

  syncHud();
  refreshCursorHover();
  if (gameState === "playing") {
    focusElementSafely(canvas);
  } else {
    focusElementSafely(restartButton);
  }
}

function confirmRestartLevel() {
  if (!restartConfirmOverlay || restartConfirmOverlay.classList.contains("hidden")) return;
  hideRestartConfirmation();
  restartCurrentLevel();
}

function startGame() {
  launchFromMenu(1);
}

function returnToMainMenu() {
  hideRestartConfirmation();
  stopMusicLoop();
  stopActiveSfx();

  if (menuHideTimeoutId !== null) {
    window.clearTimeout(menuHideTimeoutId);
    menuHideTimeoutId = null;
  }
  isMenuExiting = false;

  gameState = "start";
  currentLevel = 1;
  currentStepIndex = 0;
  keysPressed = {};
  hoveredButtonId = null;
  pressedButtonId = null;
  activeMonitorAnim = "";
  activeMonitorAnimTimer = 0;
  levelTransitionTimer = 0;
  pauseOverlayFade = 0;
  celebrationSparks = [];
  playerTrail = [];
  hazards = [];

  safeRemoveClass(startScreen, "hidden", "start-overlay--exiting");
  if (startScreen) startScreen.style.display = "flex";
  safeSetAttr(startScreen, "aria-hidden", "false");
  showMainMenuView();
  invalidateCanvasRect();

  safeSetText(systemStatus, "STATUS: STANDBY");
  safeSetText(footerHint, "CLICK START GAME OR SELECT A LEVEL");
  syncHud();
  syncStatsMenuDisplay();
  refreshCursorHover();
  render(0);
  focusElementSafely(startButton);
}

function togglePause() {
  if (restartConfirmOverlay && !restartConfirmOverlay.classList.contains("hidden")) {
    return;
  }
  if (gameState !== "playing" && gameState !== "paused") {
    showFriendlyNotice("Pause is only available while a level is active.");
    return;
  }
  if (isRapidActionBlocked(150)) return;

  if (gameState === "playing") {
    gameState = "paused";
    keysPressed = {};
    hoveredButtonId = null;
    stopMusicLoop();
    safeSetText(systemStatus, `STATUS: LEVEL ${currentLevel} PAUSED`);
    safeSetText(footerHint, "PAUSED - CLICK RESUME, RESTART, OR PRESS P / ESC");
    syncHud();
    refreshCursorHover();
  } else if (gameState === "paused") {
    gameState = "playing";
    keysPressed = {};
    lastFrameTime = null;
    hoveredButtonId = null;
    safeSetText(
      systemStatus,
      currentLevel === 2
        ? "STATUS: LEVEL 2 // CYBER CHALLENGE"
        : "STATUS: LEVEL 1 // REPAIR TUTORIAL"
    );
    safeSetText(
      footerHint,
      "MOVE: WASD/ARROWS/MOUSE | INTERACT: SPACE OR CLICK | PAUSE: P"
    );
    syncHud();
    refreshCursorHover();
    startMusicLoop();
  }
}

function rebuildStepButtonRects() {
  if (currentLevel === 1) {
    cachedStepButtonRects = displayedSteps.map((label, index) => ({
      id: `step-${index}`,
      label,
      x: 682,
      y: 122 + index * 76,
      w: 240,
      h: 62
    }));
  } else {
    cachedStepButtonRects = displayedSteps.map((label, index) => ({
      id: `step-${index}`,
      label,
      ...LEVEL2_NODE_SLOTS[index]
    }));
  }
}

function getStepButtonRects() {
  if (cachedStepButtonRects.length !== displayedSteps.length) {
    rebuildStepButtonRects();
  }
  return cachedStepButtonRects;
}

function triggerStepAnimation(stepName) {
  const animMap = {
    "Scan System": { type: "scan", duration: 1.6 },
    "Identify Errors": { type: "errors", duration: 1.8 },
    "Select Restore Point": { type: "restore", duration: 1.8 },
    "Verify System Files": { type: "verify", duration: 1.6 },
    "Restart System": { type: "restart", duration: 1.65 }
  };

  const entry = animMap[stepName];
  if (!entry) return;

  activeMonitorAnim = entry.type;
  activeMonitorAnimDuration = entry.duration;
  activeMonitorAnimTimer = entry.duration;
}

function finishLevelAfterRestart() {
  stopMusicLoop();
  hoveredButtonId = null;
  endOverlayFade = 0;

  const activeConfig = getLevelConfig();
  const elapsed = Number(
    Math.max(0, activeConfig.timeLimit - timeLeft).toFixed(1)
  );

  if (score > stats.highScore) {
    stats.highScore = score;
    runStats.isNewHighScore = true;
  }

  if (currentLevel === 1) {
    runStats.completedLevels = Math.min(TOTAL_LEVELS, runStats.completedLevels + 1);
    stats.totalLevelsCompleted += 1;
    runStats.level1TimeTaken = elapsed;
    if (stats.bestLevel1Time === null || elapsed < stats.bestLevel1Time) {
      stats.bestLevel1Time = elapsed;
    }

    gameState = "completed";
    level2Unlocked = true;
    saveStats();
    syncLevelSelectCards();
    syncStatsMenuDisplay();
    playLevelCompleteSound(false);
    feedbackMessage = "SYSTEM RESTORED! Level 1 complete — Level 2 is now unlocked!";
    safeSetText(systemStatus, "STATUS: LEVEL 1 COMPLETED");
    safeSetText(footerHint, "CLICK START LEVEL 2 TO CONTINUE");
  } else {
    runStats.completedLevels = Math.min(TOTAL_LEVELS, runStats.completedLevels + 1);
    stats.totalLevelsCompleted += 1;
    runStats.level2TimeTaken = elapsed;
    if (stats.bestLevel2Time === null || elapsed < stats.bestLevel2Time) {
      stats.bestLevel2Time = elapsed;
    }

    gameState = "win";
    saveStats();
    syncStatsMenuDisplay();
    playLevelCompleteSound(true);
    feedbackMessage = `SYSTEM RESTORED! Both recovery levels completed! Final Score: ${score}`;
    safeSetText(systemStatus, "STATUS: ALL SYSTEMS RESTORED (WIN)");
    safeSetText(footerHint, "YOU WIN! CLICK PLAY AGAIN OR MAIN MENU");
  }

  feedbackType = "success";
  syncHud();
  refreshCursorHover();
}

function handleStepSelection(selectedLabel, clickedBtn) {
  if (gameState !== "playing" || !clickedBtn || typeof selectedLabel !== "string") return;

  const config = getLevelConfig();
  const completedSteps = config.steps.slice(0, currentStepIndex);
  const expectedLabel = config.steps[currentStepIndex];

  if (completedSteps.includes(selectedLabel)) {
    if (expectedLabel) {
      feedbackMessage = `"${selectedLabel}" is already completed! Select "${expectedLabel}" next.`;
      feedbackType = "info";
    }
    return;
  }

  const btnCenterX = clickedBtn.x + clickedBtn.w / 2;
  const btnCenterY = clickedBtn.y + clickedBtn.h / 2;

  if (selectedLabel === expectedLabel) {
    score += config.pointsCorrect;
    triggerScoreChange(config.pointsCorrect);
    currentStepIndex += 1;
    runStats.stepsCompleted += 1;
    runStats.correctSelections += 1;
    stats.totalStepsCompleted += 1;
    stats.totalCorrectSelections += 1;

    if (score > stats.highScore) {
      stats.highScore = score;
      runStats.isNewHighScore = true;
    }
    saveStats();
    syncStatsMenuDisplay();

    wrongFlashStep = null;
    wrongFlashTimer = 0;
    correctFlashStep = selectedLabel;
    correctFlashTimer = 0.65;
    monitorPulseTimer = 0.7;
    progressShimmerTimer = 0.8;
    lastCompletedStepName = selectedLabel;
    triggerStepAnimation(selectedLabel);

    spawnClickRipple(btnCenterX, btnCenterY, "#22c55e");
    spawnPopup(btnCenterX, clickedBtn.y + 8, `+${config.pointsCorrect} PTS`, "#4ade80");
    spawnSuccessBurst(btnCenterX, btnCenterY, 12, "step");
    // Also spawn a confirmation pulse right on the central monitor
    spawnClickRipple(478, 250, "#00d4ff");
    spawnSuccessBurst(478, 240, 8, "step");

    const encouragement = ENCOURAGING_MESSAGES[selectedLabel] || "Great job!";
    const nextStepLabel = config.steps[currentStepIndex];
    feedbackMessage =
      currentLevel === 1 && nextStepLabel
        ? `${encouragement} (+${config.pointsCorrect} pts) Next: "${nextStepLabel}"`
        : `${encouragement} (+${config.pointsCorrect} pts)`;
    displayScore = score;
    lastScoreDelta = 0;
    scoreDeltaTimer = 0;
    feedbackType = "success";

    if (currentStepIndex === config.steps.length) {
      // Run the visible System Restart animation before opening the completion modal
      spawnSuccessBurst(478, 240, 22, "victory");
      gameState = "restarting";
      hoveredButtonId = null;
      stopMusicLoop();
      playCorrectSound();
      feedbackMessage = "Restarting system core... Restoring system!";
      safeSetText(systemStatus, "STATUS: RESTARTING SYSTEM...");
      safeSetText(footerHint, "SYSTEM REBOOT IN PROGRESS...");
    } else {
      playCorrectSound();
    }
  } else {
    playIncorrectSound();
    runStats.incorrectSelections += 1;
    stats.totalIncorrectSelections += 1;
    saveStats();
    syncStatsMenuDisplay();

    monitorShakeTimer = 0.35;
    spawnClickRipple(btnCenterX, btnCenterY, "#ff4d6d");

    if (config.pointsWrong > 0) {
      const prevScore = score;
      score = Math.max(0, score - config.pointsWrong);
      triggerScoreChange(score - prevScore || -config.pointsWrong);
      spawnPopup(btnCenterX, clickedBtn.y + 8, `-${config.pointsWrong} PTS`, "#ff4d6d");
      feedbackMessage = `Incorrect! "${selectedLabel}" is out of order — activate "${expectedLabel}" next (-${config.pointsWrong} pts).`;
    } else {
      spawnPopup(btnCenterX, clickedBtn.y + 8, "WRONG ORDER", "#ff4d6d");
      feedbackMessage = `Out of order! Select "${expectedLabel}" (Step ${currentStepIndex + 1} of ${config.steps.length}) before "${selectedLabel}".`;
    }

    wrongFlashStep = selectedLabel;
    wrongFlashTimer = 0.45;
    feedbackType = "error";
  }

  syncHud();
  refreshCursorHover();
}

function handleHazardHit() {
  const penalty = LEVEL_CONFIGS[2].hazardPenalty;
  const prevScore = score;
  score = Math.max(0, score - penalty);
  triggerScoreChange(score - prevScore || -penalty);
  hazardInvulnTimer = 1.0;
  hazardWarningTimer = 1.3;
  arenaFlashTimer = 0.45;
  monitorShakeTimer = 0.35;
  playHazardSound();
  spawnClickRipple(player.x, player.y, "#ff4d6d");
  spawnPopup(player.x, player.y - 16, `-${penalty} PTS`, "#ff4d6d");
  feedbackMessage = `WARNING: Cyber hazard collision! Avoid the red drones! (-${penalty} pts)`;
  feedbackType = "error";
  syncHud();
  syncStatsMenuDisplay();
}

function updateHazards(deltaTime) {
  hazards.forEach((hazard) => {
    hazard.x += hazard.vx * deltaTime;
    hazard.y += hazard.vy * deltaTime;

    if (hazard.x <= hazard.minX) {
      hazard.x = hazard.minX;
      hazard.vx = Math.abs(hazard.vx);
    } else if (hazard.x >= hazard.maxX) {
      hazard.x = hazard.maxX;
      hazard.vx = -Math.abs(hazard.vx);
    }

    if (hazard.y <= hazard.minY) {
      hazard.y = hazard.minY;
      hazard.vy = Math.abs(hazard.vy);
    } else if (hazard.y >= hazard.maxY) {
      hazard.y = hazard.maxY;
      hazard.vy = -Math.abs(hazard.vy);
    }
  });
}

function compactEffectsInPlace(arr) {
  let write = 0;
  for (let i = 0; i < arr.length; i++) {
    if (arr[i].alpha > 0) {
      arr[write++] = arr[i];
    }
  }
  arr.length = write;
}

function updateEffects(deltaTime) {
  if (clickRipples.length > 0) {
    for (let i = 0; i < clickRipples.length; i++) {
      const ripple = clickRipples[i];
      ripple.radius += 75 * deltaTime;
      ripple.alpha -= 1.8 * deltaTime;
    }
    compactEffectsInPlace(clickRipples);
  }

  if (floatingPopups.length > 0) {
    for (let i = 0; i < floatingPopups.length; i++) {
      const popup = floatingPopups[i];
      popup.y += popup.vy * deltaTime;
      popup.alpha -= 1.0 * deltaTime;
    }
    compactEffectsInPlace(floatingPopups);
  }

  if (celebrationSparks.length > 0) {
    const drag = Math.pow(0.08, deltaTime);
    for (let i = 0; i < celebrationSparks.length; i++) {
      const spark = celebrationSparks[i];
      spark.x += spark.vx * deltaTime;
      spark.y += spark.vy * deltaTime;
      spark.vx *= drag;
      spark.vy *= drag;
      spark.alpha -= spark.decay * deltaTime;
    }
    compactEffectsInPlace(celebrationSparks);
  }
}

function getPlayerBounds() {
  if (currentLevel === 2) {
    return {
      minX: LEVEL2_ARENA.x + 14,
      maxX: LEVEL2_ARENA.x + LEVEL2_ARENA.w - 14,
      minY: LEVEL2_ARENA.y + 34,
      maxY: LEVEL2_ARENA.y + LEVEL2_ARENA.h - 14
    };
  }

  return {
    minX: 38,
    maxX: CANVAS_WIDTH - 38,
    minY: 74,
    maxY: 448
  };
}

function clampPlayerToBounds() {
  const bounds = getPlayerBounds();
  player.x = Math.max(bounds.minX, Math.min(bounds.maxX, player.x));
  player.y = Math.max(bounds.minY, Math.min(bounds.maxY, player.y));
}

function updatePlayerMovement(deltaTime) {
  let moveX = 0;
  let moveY = 0;

  if (keysPressed["arrowleft"] || keysPressed["a"]) moveX -= 1;
  if (keysPressed["arrowright"] || keysPressed["d"]) moveX += 1;
  if (keysPressed["arrowup"] || keysPressed["w"]) moveY -= 1;
  if (keysPressed["arrowdown"] || keysPressed["s"]) moveY += 1;

  if (moveX === 0 && moveY === 0) return;

  // Normalize diagonal movement speed
  const length = Math.hypot(moveX, moveY);
  player.x += (moveX / length) * player.speed * deltaTime;
  player.y += (moveY / length) * player.speed * deltaTime;
  clampPlayerToBounds();
  refreshCursorHover();
}

function isPlayerInLevel2Arena() {
  return (
    player.x >= LEVEL2_ARENA.x + 8 &&
    player.x <= LEVEL2_ARENA.x + LEVEL2_ARENA.w - 8 &&
    player.y >= LEVEL2_ARENA.y + 28 &&
    player.y <= LEVEL2_ARENA.y + LEVEL2_ARENA.h - 8
  );
}

function checkHazardCollisions() {
  if (currentLevel !== 2 || gameState !== "playing") return;
  if (hazardInvulnTimer > 0 || !isPlayerInLevel2Arena()) return;

  for (const hazard of hazards) {
    const distance = Math.hypot(player.x - hazard.x, player.y - hazard.y);
    if (distance < hazard.radius + player.radius - 2) {
      handleHazardHit();
      break;
    }
  }
}

// =========================================
// 6. Background & Circuit Drawing Functions
// =========================================
function getBackgroundCache(levelKey) {
  if (bgCacheCanvases[levelKey]) return bgCacheCanvases[levelKey];
  if (typeof document === "undefined") return null;

  const offscreen = document.createElement("canvas");
  offscreen.width = CANVAS_WIDTH;
  offscreen.height = CANVAS_HEIGHT;
  const offCtx = offscreen.getContext("2d");
  if (!offCtx) return null;

  const bgGradient = offCtx.createRadialGradient(
    CANVAS_WIDTH / 2,
    CANVAS_HEIGHT / 2,
    40,
    CANVAS_WIDTH / 2,
    CANVAS_HEIGHT / 2,
    CANVAS_WIDTH * 0.65
  );
  bgGradient.addColorStop(0, levelKey === 2 ? "#0d1b3e" : "#0a1e42");
  bgGradient.addColorStop(0.55, "#050d20");
  bgGradient.addColorStop(1, "#02050d");

  offCtx.fillStyle = bgGradient;
  offCtx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  const gridSize = 40;
  offCtx.strokeStyle = "rgba(0, 212, 255, 0.08)";
  offCtx.lineWidth = 1;
  offCtx.beginPath();
  for (let x = 0; x <= CANVAS_WIDTH; x += gridSize) {
    offCtx.moveTo(x, 0);
    offCtx.lineTo(x, CANVAS_HEIGHT);
  }
  for (let y = 0; y <= CANVAS_HEIGHT; y += gridSize) {
    offCtx.moveTo(0, y);
    offCtx.lineTo(CANVAS_WIDTH, y);
  }
  offCtx.stroke();

  bgCacheCanvases[levelKey] = offscreen;
  return offscreen;
}

function drawCyberBackground() {
  const levelKey = currentLevel === 2 && gameState !== "start" ? 2 : 1;
  const cachedBg = getBackgroundCache(levelKey);
  if (cachedBg) {
    ctx.drawImage(cachedBg, 0, 0);
    return;
  }

  const bgGradient = ctx.createRadialGradient(
    CANVAS_WIDTH / 2,
    CANVAS_HEIGHT / 2,
    40,
    CANVAS_WIDTH / 2,
    CANVAS_HEIGHT / 2,
    CANVAS_WIDTH * 0.65
  );
  bgGradient.addColorStop(0, levelKey === 2 ? "#0d1b3e" : "#0a1e42");
  bgGradient.addColorStop(0.55, "#050d20");
  bgGradient.addColorStop(1, "#02050d");

  ctx.fillStyle = bgGradient;
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  const gridSize = 40;
  ctx.strokeStyle = "rgba(0, 212, 255, 0.08)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = 0; x <= CANVAS_WIDTH; x += gridSize) {
    ctx.moveTo(x, 0);
    ctx.lineTo(x, CANVAS_HEIGHT);
  }
  for (let y = 0; y <= CANVAS_HEIGHT; y += gridSize) {
    ctx.moveTo(0, y);
    ctx.lineTo(CANVAS_WIDTH, y);
  }
  ctx.stroke();
}

function drawCircuitBoard(time) {
  ctx.save();
  const isSurging = monitorPulseTimer > 0;
  const traceHaloStyle = isSurging ? "rgba(0, 212, 255, 0.22)" : "rgba(0, 212, 255, 0.1)";
  const traceCoreStyle = isSurging ? "rgba(0, 212, 255, 0.62)" : "rgba(0, 212, 255, 0.3)";
  const traceLineWidth = isSurging ? 2.4 : 1.8;
  const speed = isSurging ? 0.65 : 0.3;

  for (let p = 0; p < circuitPaths.length; p++) {
    const path = circuitPaths[p];
    const pts = path.points;

    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) {
      ctx.lineTo(pts[i][0], pts[i][1]);
    }

    // Crisp outer neon halo + inner core without costly per-frame shadowBlur
    ctx.strokeStyle = traceHaloStyle;
    ctx.lineWidth = traceLineWidth + 3.2;
    ctx.stroke();

    ctx.strokeStyle = traceCoreStyle;
    ctx.lineWidth = traceLineWidth;
    ctx.stroke();

    // Circuit junction nodes
    const start = pts[0];
    const end = pts[pts.length - 1];
    ctx.fillStyle = "#00d4ff";
    ctx.beginPath();
    ctx.arc(start[0], start[1], 3.2, 0, Math.PI * 2);
    ctx.arc(end[0], end[1], 3.2, 0, Math.PI * 2);
    ctx.fill();

    // Animated blue energy packet flowing along the circuit trace
    const progress = (time * speed + path.pulseOffset + p * 0.07) % 1;
    const pulsePos = getPointOnPath(path, progress);

    ctx.fillStyle = "rgba(0, 212, 255, 0.28)";
    ctx.beginPath();
    ctx.arc(pulsePos.x, pulsePos.y, 6.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#e0f7ff";
    ctx.beginPath();
    ctx.arc(pulsePos.x, pulsePos.y, 3.2, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawParticles(deltaTime) {
  ctx.save();
  const stepScale = deltaTime * 60;

  for (let i = 0; i < dataParticles.length; i++) {
    const particle = dataParticles[i];
    if (stepScale > 0) {
      particle.y -= particle.speedY * stepScale;
      if (particle.y < -10) {
        particle.y = CANVAS_HEIGHT + 10;
      }
    }

    ctx.fillStyle = particle.glowColor;
    ctx.beginPath();
    ctx.arc(particle.x, particle.y, particle.radius * 2.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = particle.coreColor;
    ctx.beginPath();
    ctx.arc(particle.x, particle.y, particle.radius, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

// =========================================
// 7. Shared Canvas HUD, Status Panel & Central Monitor
// =========================================
function addRoundedRectPath(x, y, w, h, radius) {
  const r = Math.max(0, Math.min(radius, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.arcTo(x + w, y, x + w, y + r, r);
  ctx.lineTo(x + w, y + h - r);
  ctx.arcTo(x + w, y + h, x + w - r, y + h, r);
  ctx.lineTo(x + r, y + h);
  ctx.arcTo(x, y + h, x, y + h - r, r);
  ctx.lineTo(x, y + r);
  ctx.arcTo(x, y, x + r, y, r);
  ctx.closePath();
}

function drawRoundedPanel(x, y, w, h, radius, fillColor, borderColor, glowColor) {
  ctx.save();
  addRoundedRectPath(x, y, w, h, radius);
  ctx.fillStyle = fillColor;
  ctx.fill();

  if (glowColor) {
    const prevAlpha = ctx.globalAlpha;
    ctx.globalAlpha = prevAlpha * 0.28;
    ctx.strokeStyle = glowColor;
    ctx.lineWidth = 4.6;
    ctx.stroke();
    ctx.globalAlpha = prevAlpha;
  }
  ctx.strokeStyle = borderColor;
  ctx.lineWidth = 1.8;
  ctx.stroke();
  ctx.restore();
}

function drawCanvasProgressHeader() {
  const config = getLevelConfig();
  const totalSteps = config.steps.length;
  const scorePulse =
    scoreDeltaTimer > 0
      ? Math.sin(Math.min(1, scoreDeltaTimer / 1.35) * Math.PI)
      : 0;
  const isScoreGain = lastScoreDelta > 0;
  const isScoreLoss = lastScoreDelta < 0;

  drawRoundedPanel(
    24,
    12,
    912,
    42,
    8,
    "rgba(8, 18, 38, 0.92)",
    "rgba(0, 212, 255, 0.5)",
    "rgba(0, 212, 255, 0.24)"
  );

  ctx.save();
  ctx.textBaseline = "middle";

  // Level Title
  ctx.textAlign = "left";
  ctx.fillStyle = "#00d4ff";
  ctx.font = "bold 11.5px Consolas, monospace";
  ctx.fillText(config.title, 36, 33.5);

  // Mode Badge (Tutorial vs Cyber Challenge)
  const badgeColor = currentLevel === 1 ? "#38bdf8" : "#ff5c77";
  drawRoundedPanel(280, 21, 122, 24, 12, "rgba(0, 212, 255, 0.1)", badgeColor, null);
  ctx.textAlign = "center";
  ctx.fillStyle = badgeColor;
  ctx.font = "bold 10px Consolas, monospace";
  ctx.fillText(config.badge, 341, 33.5);

  // Modern Cyber-Tech Score Panel (with animated earn/loss highlight & delta chip)
  const scoreBoxBorder =
    scoreDeltaTimer > 0.15
      ? isScoreGain
        ? "#4ade80"
        : isScoreLoss
          ? "#ff4d6d"
          : "#00d4ff"
      : "rgba(0, 212, 255, 0.62)";
  const scoreBoxGlow =
    scoreDeltaTimer > 0.15
      ? isScoreGain
        ? "rgba(74, 222, 128, 0.55)"
        : isScoreLoss
          ? "rgba(255, 77, 109, 0.55)"
          : "rgba(0, 212, 255, 0.4)"
      : "rgba(0, 212, 255, 0.22)";

  drawRoundedPanel(410, 17, 176, 32, 7, "#030a1a", scoreBoxBorder, scoreBoxGlow);

  // Score indicator dot
  ctx.fillStyle =
    scoreDeltaTimer > 0.15 && isScoreGain
      ? "#4ade80"
      : scoreDeltaTimer > 0.15 && isScoreLoss
        ? "#ff4d6d"
        : "#00d4ff";
  ctx.beginPath();
  ctx.arc(421, 33, 3, 0, Math.PI * 2);
  ctx.fill();

  ctx.textAlign = "left";
  ctx.fillStyle = "#7dd3fc";
  ctx.font = "bold 10px Consolas, monospace";
  ctx.fillText("SCORE", 429, 33.5);

  // Animated rolling score readout
  ctx.save();
  const valueScale = scoreDeltaTimer > 0.65 && isScoreGain ? 1 + scorePulse * 0.08 : 1;
  ctx.translate(468, 33.5);
  ctx.scale(valueScale, valueScale);
  ctx.fillStyle =
    scoreDeltaTimer > 0.2 && isScoreGain
      ? "#86efac"
      : scoreDeltaTimer > 0.2 && isScoreLoss
        ? "#fda4af"
        : "#ffffff";
  ctx.font = "bold 14.5px Consolas, monospace";
  ctx.fillText(`${Math.round(displayScore)}`, 0, 0);
  ctx.restore();

  // Score change indicator pill (+100 / +150 / -50 / -25)
  if (scoreDeltaTimer > 0 && lastScoreDelta !== 0) {
    const deltaAlpha = Math.min(1, scoreDeltaTimer * 2);
    const deltaText = isScoreGain ? `+${lastScoreDelta}` : `${lastScoreDelta}`;
    const slideY = (1 - Math.min(1, (1.35 - scoreDeltaTimer) * 4)) * 4;
    ctx.save();
    ctx.globalAlpha = deltaAlpha;
    ctx.fillStyle = isScoreGain ? "rgba(34, 197, 94, 0.24)" : "rgba(255, 77, 109, 0.24)";
    ctx.strokeStyle = isScoreGain ? "#4ade80" : "#ff4d6d";
    ctx.lineWidth = 1.1;
    addRoundedRectPath(534, 23 - slideY, 44, 20, 5);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = "center";
    ctx.fillStyle = isScoreGain ? "#86efac" : "#fda4af";
    ctx.font = "bold 10px Consolas, monospace";
    ctx.fillText(deltaText, 556, 33.5 - slideY);
    ctx.restore();
  }

  // Modern Digital Clock Countdown Timer Panel (594..702)
  const displaySecs = Math.ceil(timeLeft);
  const isClockPaused = gameState === "paused";
  const isClockLow =
    (gameState === "playing" || gameState === "restarting") && displaySecs <= 15;
  const lowPulse = isClockLow ? 0.55 + 0.45 * Math.sin(animationTime * 7.5) : 0;
  const clockBorder = isClockPaused
    ? "#f59e0b"
    : isClockLow
      ? "#ff4d6d"
      : "rgba(0, 212, 255, 0.65)";
  const clockGlow = isClockPaused
    ? "rgba(245, 158, 11, 0.35)"
    : isClockLow
      ? `rgba(255, 77, 109, ${(0.38 + 0.42 * lowPulse).toFixed(2)})`
      : "rgba(0, 212, 255, 0.28)";

  drawRoundedPanel(594, 17, 108, 32, 7, "#020816", clockBorder, clockGlow);

  // Subtle clock status LED dot on left of digital readout
  const colonPulse =
    gameState === "playing" ? 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(animationTime * 6.2)) : 1;
  ctx.fillStyle = isClockPaused ? "#f59e0b" : isClockLow ? "#ff4d6d" : "#00d4ff";
  ctx.globalAlpha = colonPulse;
  ctx.beginPath();
  ctx.arc(605, 33, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;

  ctx.textAlign = "left";
  ctx.fillStyle = isClockPaused ? "#fbbf24" : isClockLow ? "#fda4af" : "#bae6fd";
  ctx.font = "bold 9.5px Consolas, monospace";
  ctx.fillText(isClockPaused ? "PAUSE" : isClockLow ? "LOW!" : "TIME", 613, 33.5);

  ctx.textAlign = "right";
  ctx.fillStyle = isClockPaused ? "#fde68a" : isClockLow ? "#fff1f2" : "#e6f9ff";
  ctx.font = "bold 14.5px Consolas, monospace";
  ctx.fillText(formatDigitalClock(timeLeft), 693, 33.5);

  // Smooth Animated Level Recovery Progress Bar + Done / Remaining Counter (712..924)
  const remainingSteps = Math.max(0, totalSteps - currentStepIndex);
  const headerIsDone = remainingSteps === 0;
  const animatedPct = Math.round(displayProgressRatio * 100);

  ctx.textAlign = "left";
  ctx.fillStyle = headerIsDone ? "#86efac" : "#e6f9ff";
  ctx.font = "bold 10px Consolas, monospace";
  ctx.fillText(`DONE: ${currentStepIndex}/${totalSteps}`, 712, 23.5);

  ctx.textAlign = "right";
  ctx.fillStyle = headerIsDone ? "#4ade80" : "#93c5fd";
  ctx.font = "bold 10px Consolas, monospace";
  ctx.fillText(headerIsDone ? "LEVEL COMPLETE!" : `LEFT: ${remainingSteps}`, 924, 23.5);

  const barStartX = 712;
  const barY = 33;
  const barWidth = 172;
  const barHeight = 11;

  drawRoundedPanel(
    barStartX,
    barY,
    barWidth,
    barHeight,
    5,
    "#020816",
    headerIsDone ? "#4ade80" : "rgba(0, 212, 255, 0.48)",
    null
  );

  if (displayProgressRatio > 0.005) {
    const fillW = Math.max(8, (barWidth - 4) * displayProgressRatio);
    const headerBarGrad = getCachedLinearGradient(
      headerIsDone ? "headerBarDone" : "headerBarActive",
      barStartX + 2,
      0,
      barStartX + barWidth - 2,
      0,
      headerIsDone
        ? [
            [0, "#16a34a"],
            [1, "#4ade80"]
          ]
        : [
            [0, "#1d8cf8"],
            [1, "#00e5ff"]
          ]
    );
    ctx.fillStyle = headerBarGrad;
    addRoundedRectPath(barStartX + 2, barY + 2, fillW, barHeight - 4, 3.5);
    ctx.fill();

    if (progressShimmerTimer > 0) {
      const shimmerT = 1 - progressShimmerTimer / 0.8;
      const sx = barStartX + 4 + Math.max(0, fillW - 6) * shimmerT;
      ctx.fillStyle = "rgba(255, 255, 255, 0.72)";
      ctx.beginPath();
      ctx.arc(sx, barY + barHeight / 2, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.strokeStyle = "rgba(3, 9, 22, 0.78)";
  ctx.lineWidth = 1.2;
  for (let s = 1; s < totalSteps; s++) {
    const notchX = barStartX + 2 + ((barWidth - 4) * s) / totalSteps;
    ctx.beginPath();
    ctx.moveTo(notchX, barY + 2);
    ctx.lineTo(notchX, barY + barHeight - 2);
    ctx.stroke();
  }

  ctx.textAlign = "right";
  ctx.fillStyle = headerIsDone ? "#86efac" : "#67e8f9";
  ctx.font = "bold 10.5px Consolas, monospace";
  ctx.fillText(`${animatedPct}%`, 924, 39);

  ctx.restore();
}

function drawSystemStatusPanel() {
  const config = getLevelConfig();
  const totalSteps = config.steps.length;
  const remainingErrors = totalSteps - currentStepIndex;
  const isRestored = remainingErrors === 0;
  const changePulse =
    progressShimmerTimer > 0
      ? Math.sin((progressShimmerTimer / 0.8) * Math.PI)
      : 0;
  const isSecurityAlert = monitorShakeTimer > 0;

  // Outer dark-navy cyber panel with cyan/green neon border & transition pulse
  const panelGrad = getCachedLinearGradient("statusPanel", 24, 66, 24, 456, [
    [0, "rgba(8, 22, 50, 0.95)"],
    [1, "rgba(4, 10, 26, 0.96)"]
  ]);
  const panelBorder = isRestored
    ? "#22c55e"
    : changePulse > 0.1
      ? "#67e8f9"
      : "rgba(0, 212, 255, 0.48)";
  const panelGlow = isRestored
    ? "rgba(34, 197, 94, 0.35)"
    : changePulse > 0.1
      ? "rgba(0, 212, 255, 0.65)"
      : "rgba(0, 212, 255, 0.22)";
  drawRoundedPanel(24, 66, 256, 390, 10, panelGrad, panelBorder, panelGlow);

  ctx.save();
  // Subtle cyber corner accents on status panel
  ctx.strokeStyle = isRestored ? "#4ade80" : "#22d3ee";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(26, 80);
  ctx.lineTo(26, 68);
  ctx.lineTo(38, 68);
  ctx.moveTo(266, 454);
  ctx.lineTo(278, 454);
  ctx.lineTo(278, 442);
  ctx.stroke();

  // Modern cyber-tech heading strip
  ctx.fillStyle = isRestored
    ? "rgba(34, 197, 94, 0.12)"
    : "rgba(0, 212, 255, 0.1)";
  addRoundedRectPath(25, 67, 254, 28, 8);
  ctx.fill();
  ctx.strokeStyle = isRestored
    ? "rgba(34, 197, 94, 0.32)"
    : "rgba(0, 212, 255, 0.28)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(26, 95);
  ctx.lineTo(278, 95);
  ctx.stroke();

  const headerPulse = 0.6 + 0.4 * Math.sin(animationTime * 4);
  ctx.fillStyle = isRestored ? "#22c55e" : "#00d4ff";
  ctx.globalAlpha = isRestored ? 1 : headerPulse;
  ctx.beginPath();
  ctx.arc(38, 81, 3.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;

  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillStyle = isRestored ? "#86efac" : "#00d4ff";
  ctx.font = "bold 13.5px Consolas, monospace";
  ctx.fillText("SYSTEM STATUS", 48, 81.5);

  ctx.textAlign = "right";
  ctx.fillStyle = "#7dd3fc";
  ctx.font = "bold 9px Consolas, monospace";
  ctx.fillText(`LVL-0${currentLevel}`, 266, 81.5);

  // Status Indicator Rows:
  // 1) SYSTEM: DAMAGED / REPAIRING / RESTORED
  // 2) RECOVERY: IN PROGRESS / COMPLETE
  // 3) SECURITY: ACTIVE / VERIFIED / ALERT
  const indicators = [
    {
      label: "SYSTEM:",
      value: isRestored ? "RESTORED" : currentStepIndex > 0 ? "REPAIRING" : "DAMAGED",
      color: isRestored ? "#22c55e" : currentStepIndex > 0 ? "#00d4ff" : "#ff5c77",
      border: isRestored
        ? "rgba(34, 197, 94, 0.68)"
        : currentStepIndex > 0
          ? "rgba(0, 212, 255, 0.65)"
          : "rgba(255, 77, 109, 0.58)",
      pulseSpeed: isRestored ? 0 : 4.4
    },
    {
      label: "RECOVERY:",
      value: isRestored ? "COMPLETE" : "IN PROGRESS",
      color: isRestored ? "#22c55e" : "#38bdf8",
      border: isRestored ? "rgba(34, 197, 94, 0.65)" : "rgba(29, 140, 248, 0.55)",
      pulseSpeed: isRestored ? 0 : 3.6
    },
    {
      label: "SECURITY:",
      value: isSecurityAlert ? "ALERT" : isRestored ? "VERIFIED" : "ACTIVE",
      color: isSecurityAlert ? "#ff4d6d" : isRestored ? "#22c55e" : "#00d4ff",
      border: isSecurityAlert
        ? "rgba(255, 77, 109, 0.78)"
        : isRestored
          ? "rgba(34, 197, 94, 0.65)"
          : "rgba(0, 212, 255, 0.5)",
      pulseSpeed: isSecurityAlert ? 12 : 2.8
    }
  ];

  indicators.forEach((item, idx) => {
    const rowY = 102 + idx * 30;
    const rowH = 25;
    const rowGlow = changePulse > 0.15 ? item.color : null;

    drawRoundedPanel(
      36,
      rowY,
      232,
      rowH,
      6,
      "rgba(3, 10, 24, 0.92)",
      item.border,
      rowGlow
    );

    // Subtle animated flash sweep across indicator cards when status changes
    if (changePulse > 0.05) {
      ctx.save();
      addRoundedRectPath(37, rowY + 1, 230, rowH - 2, 5);
      ctx.clip();
      const sweepProg = 1 - progressShimmerTimer / 0.8;
      const sweepX = 36 + sweepProg * 260 - 30;
      const sweepGrad = ctx.createLinearGradient(sweepX, rowY, sweepX + 46, rowY);
      sweepGrad.addColorStop(0, "rgba(0, 212, 255, 0)");
      sweepGrad.addColorStop(0.5, `rgba(125, 211, 252, ${0.22 * changePulse})`);
      sweepGrad.addColorStop(1, "rgba(0, 212, 255, 0)");
      ctx.fillStyle = sweepGrad;
      ctx.fillRect(36, rowY, 232, rowH);
      ctx.restore();
    }

    const dotAlpha =
      item.pulseSpeed > 0
        ? 0.5 + 0.5 * (0.5 + 0.5 * Math.sin(animationTime * item.pulseSpeed))
        : 1;
    const iconCenterX = 48;
    const iconCenterY = rowY + rowH / 2;
    const isRowDone =
      item.value === "RESTORED" || item.value === "COMPLETE" || item.value === "VERIFIED";
    const isRowAlert = item.value === "DAMAGED" || item.value === "ALERT";

    ctx.save();
    ctx.globalAlpha = dotAlpha;
    ctx.strokeStyle = item.color;
    ctx.fillStyle = item.color;
    ctx.lineWidth = 1.8;

    if (isRowDone) {
      // Checkmark icon (non-color indicator for healthy/complete)
      ctx.beginPath();
      ctx.moveTo(iconCenterX - 4.2, iconCenterY + 0.5);
      ctx.lineTo(iconCenterX - 1.2, iconCenterY + 3.5);
      ctx.lineTo(iconCenterX + 4.5, iconCenterY - 3.5);
      ctx.stroke();
    } else if (isRowAlert) {
      // Warning triangle icon (non-color indicator for damaged/alert)
      ctx.beginPath();
      ctx.moveTo(iconCenterX, iconCenterY - 4.5);
      ctx.lineTo(iconCenterX + 4.5, iconCenterY + 3.8);
      ctx.lineTo(iconCenterX - 4.5, iconCenterY + 3.8);
      ctx.closePath();
      ctx.stroke();
    } else {
      // Active ring/core icon
      ctx.beginPath();
      ctx.arc(iconCenterX, iconCenterY, 3.8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#b8d4ee";
    ctx.font = "bold 10.5px Consolas, monospace";
    ctx.fillText(item.label, 58, rowY + rowH / 2 + 0.5);

    ctx.textAlign = "right";
    ctx.fillStyle = item.color;
    ctx.font = "bold 11px Consolas, monospace";
    ctx.fillText(item.value, 258, rowY + rowH / 2 + 0.5);
  });

  // Recovery Progress Bar Section
  const animatedPercent = Math.round(displayProgressRatio * 100);
  ctx.textBaseline = "alphabetic";
  ctx.textAlign = "left";
  ctx.fillStyle = "#e6f4ff";
  ctx.font = "bold 11.5px Consolas, monospace";
  ctx.fillText("RECOVERY PROGRESS", 38, 204);

  ctx.textAlign = "right";
  ctx.fillStyle = isRestored ? "#22c55e" : "#00d4ff";
  ctx.fillText(`${animatedPercent}%`, 266, 204);
  ctx.textAlign = "left";

  drawRoundedPanel(36, 212, 232, 16, 8, "#030916", "rgba(0, 212, 255, 0.45)", null);
  if (displayProgressRatio > 0.005) {
    const barW = Math.max(12, 228 * displayProgressRatio);
    const barGrad = getCachedLinearGradient(
      isRestored ? "statusBarRestored" : "statusBarActive",
      38,
      0,
      266,
      0,
      isRestored
        ? [
            [0, "#16a34a"],
            [1, "#4ade80"]
          ]
        : [
            [0, "#1d8cf8"],
            [1, "#00e5ff"]
          ]
    );
    ctx.fillStyle = barGrad;
    addRoundedRectPath(38, 214, barW, 12, 6);
    ctx.fill();

    // Subtle shimmer highlight sweeping across the bar on status change
    if (progressShimmerTimer > 0) {
      const shimmerProg = 1 - progressShimmerTimer / 0.8;
      const sx = 38 + barW * shimmerProg;
      ctx.fillStyle = "rgba(255, 255, 255, 0.65)";
      ctx.beginPath();
      ctx.arc(Math.min(38 + barW - 4, sx), 220, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Segmented step ticks along the progress bar
  ctx.strokeStyle = "rgba(4, 11, 26, 0.72)";
  ctx.lineWidth = 1.4;
  for (let s = 1; s < totalSteps; s++) {
    const tickX = 38 + (228 * s) / totalSteps;
    ctx.beginPath();
    ctx.moveTo(tickX, 214);
    ctx.lineTo(tickX, 226);
    ctx.stroke();
  }

  // Completed vs Remaining task summary directly below smooth progress bar
  ctx.textAlign = "left";
  ctx.fillStyle = isRestored ? "#86efac" : "#bae6fd";
  ctx.font = "bold 10px Consolas, monospace";
  ctx.fillText(
    isRestored
      ? `COMPLETED: ${currentStepIndex}/${totalSteps} (ALL DONE!)`
      : `DONE: ${currentStepIndex}/${totalSteps}   |   REMAINING: ${remainingErrors}`,
    38,
    241
  );

  // Active Error / Diagnostic Log
  ctx.fillStyle = "#00d4ff";
  ctx.font = "bold 11.5px Consolas, monospace";
  ctx.fillText("DIAGNOSTIC LOG", 38, 258);

  ctx.textAlign = "right";
  ctx.fillStyle = isRestored ? "#22c55e" : "#ff5c77";
  ctx.font = "bold 10.5px Consolas, monospace";
  ctx.fillText(isRestored ? "ALL CLEAR" : `ERRORS: ${remainingErrors}`, 266, 258);
  ctx.textAlign = "left";

  config.errors.forEach((err, index) => {
    const rowY = 276 + index * 20;
    const isResolved = index < currentStepIndex;

    ctx.fillStyle = isResolved ? "#22c55e" : "#ff5c77";
    ctx.font = "bold 10.5px Consolas, monospace";
    ctx.fillText(isResolved ? "[FIXED]" : `[${err.code}]`, 38, rowY);

    ctx.fillStyle = isResolved ? "#7dd3fc" : "#cbd5e1";
    ctx.font = "10.5px Consolas, monospace";
    ctx.fillText(err.text, 96, rowY);
  });

  // Player Position & Controls Card at bottom of Status Panel
  const posX = Math.round(player.x);
  const posY = Math.round(player.y);
  drawRoundedPanel(
    36,
    386,
    232,
    58,
    6,
    currentLevel === 2 ? "rgba(29, 140, 248, 0.1)" : "rgba(0, 212, 255, 0.08)",
    currentLevel === 2 ? "rgba(0, 212, 255, 0.42)" : "rgba(0, 212, 255, 0.34)",
    null
  );
  ctx.fillStyle = "#00d4ff";
  ctx.font = "bold 11px Consolas, monospace";
  ctx.fillText(`PLAYER POS: (${posX}, ${posY})`, 46, 404);

  ctx.fillStyle = "#cbd5e1";
  ctx.font = "10px Consolas, monospace";
  ctx.fillText("Move: WASD / Arrows / Mouse", 46, 421);
  ctx.fillStyle = currentLevel === 2 ? "#7dd3fc" : "#4ade80";
  ctx.fillText(
    currentLevel === 2
      ? "Space/Click node | Avoid hazards"
      : "Space/Click step (+100 pts)",
    46,
    436
  );

  ctx.restore();
}

function drawCentralMonitor(monX, monY, monW, monH) {
  const config = getLevelConfig();
  const totalSteps = config.steps.length;
  const isHealthy = currentStepIndex === totalSteps;
  const progressRatio = totalSteps > 0 ? currentStepIndex / totalSteps : 0;
  const shakeX = monitorShakeTimer > 0 ? Math.sin(animationTime * 60) * 4 : 0;
  const shakeY = monitorShakeTimer > 0 ? Math.cos(animationTime * 48) * 2 : 0;

  const x = monX + shakeX;
  const y = monY + shakeY;

  const isErrorFlash = monitorShakeTimer > 0;
  const frameGlow = isErrorFlash
    ? "#ff4d6d"
    : isHealthy
      ? "#22c55e"
      : "#00d4ff";
  const accentCyan = isErrorFlash ? "#ff4d6d" : "#00d4ff";

  // Soft outer aura behind monitor frame
  ctx.save();
  const auraGrad = ctx.createRadialGradient(
    x + monW / 2,
    y + monH / 2,
    monW * 0.15,
    x + monW / 2,
    y + monH / 2,
    monW * 0.7
  );
  auraGrad.addColorStop(
    0,
    isErrorFlash
      ? "rgba(255, 77, 109, 0.22)"
      : isHealthy
        ? "rgba(34, 197, 94, 0.2)"
        : "rgba(0, 212, 255, 0.18)"
  );
  auraGrad.addColorStop(1, "rgba(0, 212, 255, 0)");
  ctx.fillStyle = auraGrad;
  ctx.fillRect(x - 24, y - 16, monW + 48, monH + 40);

  // Subtle side mounting lugs (modern cyber-tech hardware chassis)
  ctx.fillStyle = "#081938";
  ctx.strokeStyle = "rgba(0, 212, 255, 0.5)";
  ctx.lineWidth = 1.2;
  addRoundedRectPath(x - 5, y + 30, 6, 34, 2);
  ctx.fill();
  ctx.stroke();
  addRoundedRectPath(x + monW - 1, y + 30, 6, 34, 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Monitor outer dark-navy metallic bezel with subtle cyan neon glow
  const bezelGrad = getCachedLinearGradient(
    `monitorBezel_${Math.round(monX)}_${Math.round(monY)}_${Math.round(monH)}`,
    monX,
    monY,
    monX,
    monY + monH,
    [
      [0, "#0b1e42"],
      [1, "#040b1d"]
    ]
  );
  drawRoundedPanel(x, y, monW, monH, 12, bezelGrad, frameGlow, frameGlow);

  // Cyber corner tech brackets on outer frame
  ctx.save();
  ctx.strokeStyle = isHealthy ? "#4ade80" : isErrorFlash ? "#ff758f" : "#67e8f9";
  ctx.lineWidth = 2.2;
  ctx.shadowColor = frameGlow;
  ctx.shadowBlur = 8;
  const bLen = 14;
  // Top-left
  ctx.beginPath();
  ctx.moveTo(x + 2, y + bLen);
  ctx.lineTo(x + 2, y + 2);
  ctx.lineTo(x + bLen, y + 2);
  // Top-right
  ctx.moveTo(x + monW - bLen, y + 2);
  ctx.lineTo(x + monW - 2, y + 2);
  ctx.lineTo(x + monW - 2, y + bLen);
  // Bottom-left
  ctx.moveTo(x + 2, y + monH - bLen);
  ctx.lineTo(x + 2, y + monH - 2);
  ctx.lineTo(x + bLen, y + monH - 2);
  // Bottom-right
  ctx.moveTo(x + monW - bLen, y + monH - 2);
  ctx.lineTo(x + monW - 2, y + monH - 2);
  ctx.lineTo(x + monW - 2, y + monH - bLen);
  ctx.stroke();
  ctx.restore();

  // Inner glass screen
  const pad = 11;
  const scrX = x + pad;
  const scrY = y + pad;
  const scrW = monW - pad * 2;
  const scrH = monH - pad * 2 - 12;

  drawRoundedPanel(
    scrX,
    scrY,
    scrW,
    scrH,
    6,
    "#020816",
    isHealthy ? "rgba(34, 197, 94, 0.5)" : "rgba(0, 212, 255, 0.45)",
    null
  );

  ctx.save();
  // Clip animations inside the monitor screen
  addRoundedRectPath(scrX + 1, scrY + 1, scrW - 2, scrH - 2, 5);
  ctx.clip();

  // Subtle diagnostic grid inside monitor
  ctx.strokeStyle = "rgba(0, 212, 255, 0.08)";
  ctx.lineWidth = 1;
  for (let gx = scrX + 28; gx < scrX + scrW; gx += 28) {
    ctx.beginPath();
    ctx.moveTo(gx, scrY + 20);
    ctx.lineTo(gx, scrY + scrH);
    ctx.stroke();
  }
  for (let gy = scrY + 38; gy < scrY + scrH; gy += 22) {
    ctx.beginPath();
    ctx.moveTo(scrX, gy);
    ctx.lineTo(scrX + scrW, gy);
    ctx.stroke();
  }

  // Subtle CRT scanlines
  ctx.fillStyle = "rgba(0, 212, 255, 0.04)";
  for (let sy = scrY; sy < scrY + scrH; sy += 6) {
    ctx.fillRect(scrX, sy, scrW, 2);
  }

  // Moving cyber scan beam inside monitor
  const scanY = scrY + 20 + ((animationTime * 75) % (scrH - 10));
  const scanGrad = ctx.createLinearGradient(0, scanY - 12, 0, scanY + 12);
  scanGrad.addColorStop(0, "rgba(0, 212, 255, 0)");
  scanGrad.addColorStop(0.5, isHealthy ? "rgba(34, 197, 94, 0.2)" : "rgba(0, 212, 255, 0.18)");
  scanGrad.addColorStop(1, "rgba(0, 212, 255, 0)");
  ctx.fillStyle = scanGrad;
  ctx.fillRect(scrX, scanY - 12, scrW, 24);

  // Diagonal glass reflection sheen
  ctx.fillStyle = "rgba(125, 211, 252, 0.04)";
  ctx.beginPath();
  ctx.moveTo(scrX, scrY);
  ctx.lineTo(scrX + scrW * 0.45, scrY);
  ctx.lineTo(scrX + scrW * 0.15, scrY + scrH);
  ctx.lineTo(scrX, scrY + scrH);
  ctx.closePath();
  ctx.fill();

  // Top OS Diagnostic Header Bar inside monitor
  const topBarH = 20;
  ctx.fillStyle = "#081c3e";
  ctx.fillRect(scrX, scrY, scrW, topBarH);
  ctx.strokeStyle = "rgba(0, 212, 255, 0.3)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(scrX, scrY + topBarH);
  ctx.lineTo(scrX + scrW, scrY + topBarH);
  ctx.stroke();

  // Window control dots
  const dotColors = ["#ff4d6d", "#f59e0b", "#00d4ff"];
  dotColors.forEach((c, idx) => {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.arc(scrX + 11 + idx * 9, scrY + 10, 2.4, 0, Math.PI * 2);
    ctx.fill();
  });

  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#7dd3fc";
  ctx.font = "bold 9.5px Consolas, monospace";
  ctx.fillText("SYS_CORE // RECOVERY", scrX + 38, scrY + 10.5);

  // Status badge on right of top bar
  const badgeText = isHealthy
    ? "RESTORED"
    : currentStepIndex > 0
      ? "REPAIRING"
      : "DAMAGED";
  const badgeColor = isHealthy ? "#22c55e" : currentStepIndex > 0 ? "#00d4ff" : "#ff4d6d";
  const badgeFill = isHealthy
    ? "rgba(34, 197, 94, 0.2)"
    : currentStepIndex > 0
      ? "rgba(0, 212, 255, 0.18)"
      : "rgba(255, 77, 109, 0.2)";
  ctx.fillStyle = badgeFill;
  ctx.strokeStyle = badgeColor;
  ctx.lineWidth = 1;
  addRoundedRectPath(scrX + scrW - 72, scrY + 3, 66, 14, 7);
  ctx.fill();
  ctx.stroke();
  ctx.textAlign = "center";
  ctx.fillStyle = badgeColor;
  ctx.font = "bold 8.5px Consolas, monospace";
  ctx.fillText(badgeText, scrX + scrW - 39, scrY + 10.5);

  // Flickering glitch bar while damaged
  if (!isHealthy) {
    const glitchY = scrY + 30 + Math.sin(animationTime * 15) * 10;
    ctx.fillStyle = "rgba(255, 77, 109, 0.11)";
    ctx.fillRect(scrX + 8, glitchY, scrW - 16, 6);
  }

  // Active pulse ring on step completion
  if (monitorPulseTimer > 0) {
    const expand = (1 - monitorPulseTimer / 0.7) * 85;
    ctx.strokeStyle = `rgba(0, 212, 255, ${monitorPulseTimer})`;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(scrX + scrW / 2, scrY + scrH / 2, 20 + expand, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Screen Main Content Area (strictly between topBar and subsystem chips)
  const midTop = scrY + topBarH + 4;
  const midBot = scrY + scrH - 32;
  const midH = midBot - midTop;

  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  const animProgress =
    activeMonitorAnimTimer > 0 && activeMonitorAnimDuration > 0
      ? 1 - activeMonitorAnimTimer / activeMonitorAnimDuration
      : 1;

  if (activeMonitorAnim === "restart" && activeMonitorAnimTimer > 0) {
    drawMonitorRestartAnim(scrX, scrY, scrW, scrH, animProgress);
  } else if (activeMonitorAnim === "scan" && activeMonitorAnimTimer > 0) {
    drawMonitorScanAnim(scrX, scrY, scrW, scrH, animProgress);
  } else if (activeMonitorAnim === "errors" && activeMonitorAnimTimer > 0) {
    drawMonitorErrorsAnim(scrX, scrY, scrW, scrH, config);
  } else if (activeMonitorAnim === "restore" && activeMonitorAnimTimer > 0) {
    drawMonitorRestoreAnim(scrX, scrY, scrW, scrH, animProgress);
  } else if (activeMonitorAnim === "verify" && activeMonitorAnimTimer > 0) {
    drawMonitorVerifyAnim(scrX, scrY, scrW, scrH, animProgress);
  } else {
    ctx.fillStyle = isHealthy ? "#22c55e" : currentStepIndex > 0 ? "#00d4ff" : "#ff5c77";
    ctx.font = `bold ${monW > 315 ? 16 : 14.5}px Consolas, monospace`;
    const mainHeadline = isHealthy
      ? "SYSTEM RESTORED"
      : currentStepIndex === 0
        ? "! SYSTEM DAMAGED !"
        : `REPAIRING (${currentStepIndex}/${totalSteps})`;
    ctx.fillText(mainHeadline, scrX + scrW / 2, midTop + midH * 0.21);

    // Live animated diagnostic waveform
    ctx.strokeStyle = isHealthy ? "#4ade80" : currentStepIndex > 0 ? "#00d4ff" : "#ff4d6d";
    ctx.lineWidth = 2;
    ctx.beginPath();
    const waveY = midTop + midH * 0.42;
    for (let wx = 16; wx <= scrW - 16; wx += 6) {
      const amp = isHealthy ? 4 : currentStepIndex === 0 ? 7.5 : 6;
      const freq = isHealthy ? 0.08 : 0.18;
      const wy = waveY + Math.sin(wx * freq + animationTime * 8) * amp;
      if (wx === 16) ctx.moveTo(scrX + wx, wy);
      else ctx.lineTo(scrX + wx, wy);
    }
    ctx.stroke();

    // Clear in-screen recovery progress bar
    const barW = scrW - 44;
    const barX = scrX + 22;
    const barY = midTop + midH * 0.59;
    const barH = 10;
    addRoundedRectPath(barX, barY, barW, barH, 5);
    ctx.fillStyle = "#06152e";
    ctx.fill();
    ctx.strokeStyle = "rgba(0, 212, 255, 0.42)";
    ctx.lineWidth = 1;
    ctx.stroke();

    const fillW = Math.max(progressRatio > 0 ? 10 : 0, barW * progressRatio);
    if (fillW > 0) {
      addRoundedRectPath(barX + 1, barY + 1, fillW - 2, barH - 2, 4);
      ctx.fillStyle = isHealthy ? "#22c55e" : "#00d4ff";
      ctx.fill();
    }

    // Active error / progress readout directly inside the monitor
    const activeError = config.errors[currentStepIndex];
    const pct = Math.round(progressRatio * 100);
    ctx.font = `bold ${monW > 315 ? 11 : 10}px Consolas, monospace`;
    if (isHealthy) {
      ctx.fillStyle = "#86efac";
      ctx.fillText("RECOVERY: 100% - ALL ERRORS CLEARED", scrX + scrW / 2, midTop + midH * 0.87);
    } else if (activeError) {
      ctx.fillStyle = "#fda4af";
      ctx.fillText(
        `[${activeError.code}] ${activeError.text} (${pct}%)`,
        scrX + scrW / 2,
        midTop + midH * 0.87
      );
    }
  }

  // Subsystem status chips inside the monitor (react to every step!)
  const chipGap = 6;
  const chipCount = config.shortTags.length;
  const chipAreaW = scrW - 20;
  const chipW = (chipAreaW - chipGap * (chipCount - 1)) / chipCount;
  const chipY = scrY + scrH - 28;

  config.shortTags.forEach((tag, i) => {
    const cx = scrX + 10 + i * (chipW + chipGap);
    const done = i < currentStepIndex;
    ctx.fillStyle = done ? "rgba(34, 197, 94, 0.24)" : "rgba(0, 212, 255, 0.1)";
    ctx.strokeStyle = done ? "#22c55e" : "rgba(0, 212, 255, 0.48)";
    ctx.lineWidth = 1.2;
    addRoundedRectPath(cx, chipY, chipW, 22, 4);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = done ? "#bbf7d0" : "#bae6fd";
    ctx.font = `bold ${monW > 315 ? 10 : 8.5}px Consolas, monospace`;
    ctx.textBaseline = "middle";
    ctx.fillText(tag, cx + chipW / 2, chipY + 11.5);
  });

  ctx.restore();

  // Monitor bottom bezel accent line & power LED
  ctx.save();
  ctx.fillStyle = "#7dd3fc";
  ctx.font = "bold 8px Consolas, monospace";
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText("CYBER-SYS // M-24", x + 16, y + monH - 8);

  ctx.fillStyle = accentCyan;
  ctx.shadowColor = accentCyan;
  ctx.shadowBlur = 8;
  ctx.beginPath();
  ctx.arc(x + monW - 18, y + monH - 8, 3.2, 0, Math.PI * 2);
  ctx.fill();

  // Modern cyber monitor neck & glowing base dock
  ctx.shadowBlur = 0;
  const neckW = 46;
  const neckH = 14;
  ctx.fillStyle = "#081c3e";
  ctx.strokeStyle = "rgba(0, 212, 255, 0.65)";
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(x + monW / 2 - neckW / 2 + 4, y + monH);
  ctx.lineTo(x + monW / 2 + neckW / 2 - 4, y + monH);
  ctx.lineTo(x + monW / 2 + neckW / 2 + 4, y + monH + neckH);
  ctx.lineTo(x + monW / 2 - neckW / 2 - 4, y + monH + neckH);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  const baseW = 132;
  ctx.fillStyle = "#0b244e";
  ctx.strokeStyle = frameGlow;
  ctx.shadowColor = frameGlow;
  ctx.shadowBlur = 10;
  addRoundedRectPath(x + monW / 2 - baseW / 2, y + monH + neckH, baseW, 8, 4);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawMonitorScanAnim(scrX, scrY, scrW, scrH, progress) {
  const beamX = scrX + 12 + (scrW - 24) * progress;
  const grad = ctx.createLinearGradient(beamX - 24, 0, beamX + 24, 0);
  grad.addColorStop(0, "rgba(0, 212, 255, 0)");
  grad.addColorStop(0.5, "rgba(0, 212, 255, 0.45)");
  grad.addColorStop(1, "rgba(0, 212, 255, 0)");
  ctx.fillStyle = grad;
  ctx.fillRect(scrX + 4, scrY + 22, scrW - 8, scrH - 54);

  ctx.strokeStyle = "#7dd3fc";
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(beamX, scrY + 26);
  ctx.lineTo(beamX, scrY + scrH - 34);
  ctx.stroke();

  ctx.fillStyle = "#00d4ff";
  ctx.font = `bold ${scrW > 280 ? 15 : 13}px Consolas, monospace`;
  ctx.fillText("SCANNING SYSTEM...", scrX + scrW / 2, scrY + 44);

  ctx.fillStyle = "#bae6fd";
  ctx.font = "bold 12px Consolas, monospace";
  ctx.fillText(
    `DISK & MEMORY CHECK: ${Math.min(100, Math.round(progress * 100))}%`,
    scrX + scrW / 2,
    scrY + scrH * 0.56
  );
}

function drawMonitorErrorsAnim(scrX, scrY, scrW, scrH, config) {
  ctx.fillStyle = "#ff5c77";
  ctx.font = `bold ${scrW > 280 ? 14.5 : 12.5}px Consolas, monospace`;
  ctx.fillText("DETECTED SYSTEM ERRORS:", scrX + scrW / 2, scrY + 40);

  const visibleErrors = config.errors.slice(1, 4);
  visibleErrors.forEach((err, idx) => {
    const ey = scrY + 60 + idx * 17;
    ctx.fillStyle = "#fda4af";
    ctx.font = `${scrW > 280 ? 11 : 9.8}px Consolas, monospace`;
    ctx.fillText(`[${err.code}] ${err.text}`, scrX + scrW / 2, ey);
  });
}

function drawMonitorRestoreAnim(scrX, scrY, scrW, scrH, progress) {
  const cx = scrX + scrW / 2;
  const cy = scrY + scrH * 0.5;
  const ringR = 16 + Math.sin(progress * Math.PI) * 8;

  ctx.strokeStyle = "#22c55e";
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(cx, cy, ringR, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = "#4ade80";
  ctx.font = `bold ${scrW > 280 ? 14 : 12}px Consolas, monospace`;
  ctx.fillText("RESTORE POINT SELECTED", cx, scrY + 40);

  ctx.fillStyle = "#bbf7d0";
  ctx.font = "bold 11px Consolas, monospace";
  ctx.fillText("SNAPSHOT #RP-CLEAN LOCKED", cx, scrY + scrH - 40);
}

function drawMonitorVerifyAnim(scrX, scrY, scrW, scrH, progress) {
  ctx.fillStyle = "#00d4ff";
  ctx.font = "bold 13px Consolas, monospace";
  ctx.fillText("VERIFYING SYSTEM FILES...", scrX + scrW / 2, scrY + 40);

  const blocks = 6;
  const blockW = 24;
  const gap = 6;
  const startX = scrX + (scrW - (blocks * blockW + (blocks - 1) * gap)) / 2;
  const litCount = Math.ceil(progress * blocks);

  for (let i = 0; i < blocks; i++) {
    ctx.fillStyle = i < litCount ? "#22c55e" : "rgba(0, 212, 255, 0.2)";
    addRoundedRectPath(startX + i * (blockW + gap), scrY + scrH * 0.44, blockW, 18, 4);
    ctx.fill();
  }

  ctx.fillStyle = "#a7f3d0";
  ctx.font = "10.5px Consolas, monospace";
  ctx.fillText("CHECKSUM INTEGRITY: PASS", scrX + scrW / 2, scrY + scrH - 40);
}

function drawMonitorRestartAnim(scrX, scrY, scrW, scrH, progress) {
  const cx = scrX + scrW / 2;
  const isRebootDone = progress >= 0.65;

  if (!isRebootDone) {
    const angle = animationTime * 10;
    ctx.strokeStyle = "#00d4ff";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, scrY + scrH * 0.5, 18, angle, angle + Math.PI * 1.4);
    ctx.stroke();

    ctx.fillStyle = "#00d4ff";
    ctx.font = `bold ${scrW > 280 ? 15 : 13}px Consolas, monospace`;
    ctx.fillText("RESTARTING SYSTEM...", cx, scrY + 40);

    const pct = Math.min(100, Math.round((progress / 0.65) * 100));
    ctx.fillStyle = "#bae6fd";
    ctx.font = "bold 11.5px Consolas, monospace";
    ctx.fillText(`REBOOTING CORE: ${pct}%`, cx, scrY + scrH - 40);
  } else {
    ctx.fillStyle = "#22c55e";
    ctx.font = `bold ${scrW > 280 ? 18 : 15.5}px Consolas, monospace`;
    ctx.fillText("SYSTEM RESTORED", cx, scrY + scrH * 0.44);

    ctx.fillStyle = "#a7f3d0";
    ctx.font = `bold ${scrW > 280 ? 12 : 11}px Consolas, monospace`;
    ctx.fillText("ALL ERRORS CLEARED - REBOOT OK", cx, scrY + scrH * 0.62);
  }
}

function drawActionButton(rect, label, isHovered, accentColor = "#00d4ff") {
  const prevHover = buttonHoverAmounts[rect.id] || 0;
  const hoverTarget = isHovered ? 1 : 0;
  const hoverT = prevHover + (hoverTarget - prevHover) * 0.24;
  buttonHoverAmounts[rect.id] = hoverT;

  const isPressed = pressedButtonId === rect.id && isHovered;
  const scale = isPressed ? 0.965 : 1 + 0.025 * hoverT;
  const offsetY = isPressed ? 1.5 : -1.5 * hoverT;
  const cx = rect.x + rect.w / 2;
  const cy = rect.y + rect.h / 2 + offsetY;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);

  const localX = -rect.w / 2;
  const localY = -rect.h / 2;

  const idleFill =
    hoverT > 0.55
      ? accentColor
      : `rgba(0, 212, 255, ${(0.1 + 0.26 * hoverT).toFixed(3)})`;
  const textColor = hoverT > 0.55 ? "#030917" : "#e6f9ff";
  const glowColor =
    isPressed || hoverT > 0.2 ? accentColor : "rgba(0, 212, 255, 0.34)";

  drawRoundedPanel(
    localX,
    localY,
    rect.w,
    rect.h,
    7,
    idleFill,
    hoverT > 0.3 ? "#a5f3fc" : accentColor,
    glowColor
  );

  // Subtle top highlight sheen for crisp cyber-tech button depth
  if (!isPressed) {
    ctx.fillStyle =
      hoverT > 0.55 ? "rgba(255, 255, 255, 0.28)" : "rgba(125, 211, 252, 0.14)";
    addRoundedRectPath(localX + 2, localY + 2, rect.w - 4, 4, 2);
    ctx.fill();
  }

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = textColor;
  const fontSize = rect.w < 190 ? 12.5 : 14;
  ctx.font = `bold ${fontSize}px Consolas, monospace`;
  ctx.fillText(label.toUpperCase(), 0, 0.5);
  ctx.restore();
}

function drawFeedbackBanner() {
  let borderColor = "rgba(0, 212, 255, 0.45)";
  let textColor = "#bfefff";
  let badgeSymbol = "i";
  let badgeColor = "#00d4ff";

  if (feedbackType === "success") {
    borderColor = "#22c55e";
    textColor = "#86efac";
    badgeSymbol = "OK";
    badgeColor = "#22c55e";
  } else if (feedbackType === "error") {
    borderColor = "#ff4d6d";
    textColor = "#fda4af";
    badgeSymbol = "!";
    badgeColor = "#ff4d6d";
  }

  drawRoundedPanel(
    24,
    470,
    912,
    52,
    8,
    "rgba(8, 18, 38, 0.94)",
    borderColor,
    borderColor
  );

  ctx.save();
  // Status icon pill on left of feedback bar
  drawRoundedPanel(
    36,
    483,
    30,
    26,
    6,
    "rgba(3, 10, 24, 0.9)",
    badgeColor,
    null
  );
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = badgeColor;
  ctx.font = "bold 11.5px Consolas, monospace";
  ctx.fillText(badgeSymbol, 51, 496.5);

  ctx.fillStyle = textColor;
  let bannerFontSize = 13.5;
  ctx.font = `bold ${bannerFontSize}px Consolas, monospace`;
  while (bannerFontSize > 11 && ctx.measureText(feedbackMessage).width > 820) {
    bannerFontSize -= 0.5;
    ctx.font = `bold ${bannerFontSize}px Consolas, monospace`;
  }
  ctx.fillText(feedbackMessage, CANVAS_WIDTH / 2 + 12, 496.5, 836);
  ctx.restore();
}

function drawPauseOverlay() {
  const fade = Math.min(1, Math.max(0.02, pauseOverlayFade));
  const slideY = (1 - fade) * 14;
  const config = getLevelConfig();

  ctx.save();
  ctx.globalAlpha = fade;
  ctx.fillStyle = "rgba(2, 7, 20, 0.84)";
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  ctx.translate(0, slideY);

  // Dark-navy & cyan cyber-tech pause modal
  const cardGrad = getCachedLinearGradient("pauseCard", 240, 124, 240, 424, [
    [0, "rgba(8, 22, 50, 0.97)"],
    [1, "rgba(4, 10, 26, 0.98)"]
  ]);
  drawRoundedPanel(240, 124, 480, 300, 12, cardGrad, "#00d4ff", "rgba(0, 212, 255, 0.45)");

  // Cyber corner tech brackets
  ctx.strokeStyle = "#67e8f9";
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(242, 144);
  ctx.lineTo(242, 126);
  ctx.lineTo(260, 126);
  ctx.moveTo(700, 126);
  ctx.lineTo(718, 126);
  ctx.lineTo(718, 144);
  ctx.moveTo(242, 404);
  ctx.lineTo(242, 422);
  ctx.lineTo(260, 422);
  ctx.moveTo(700, 422);
  ctx.lineTo(718, 422);
  ctx.lineTo(718, 404);
  ctx.stroke();

  // Top status pill badge
  drawRoundedPanel(340, 140, 280, 24, 12, "rgba(3, 10, 24, 0.9)", "rgba(0, 212, 255, 0.55)", null);

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#7dd3fc";
  ctx.font = "bold 10.5px Consolas, monospace";
  ctx.fillText("SYSTEM SUSPENDED // STANDBY", CANVAS_WIDTH / 2, 152.5);

  // Prominent PAUSED heading with cyan glow
  ctx.fillStyle = "#ffffff";
  ctx.shadowColor = "#00d4ff";
  ctx.shadowBlur = 16;
  ctx.font = "bold 34px Consolas, monospace";
  ctx.fillText("PAUSED", CANVAS_WIDTH / 2, 194);

  ctx.shadowBlur = 0;
  ctx.fillStyle = "#94b8db";
  ctx.font = "13px Consolas, monospace";
  ctx.fillText("Timer and recovery session frozen in place.", CANVAS_WIDTH / 2, 226);

  // Compact dark navy session telemetry strip
  drawRoundedPanel(272, 248, 416, 70, 8, "rgba(3, 9, 22, 0.92)", "rgba(0, 212, 255, 0.34)", null);

  ctx.fillStyle = "#00d4ff";
  ctx.font = "bold 13.5px Consolas, monospace";
  ctx.fillText(
    `LEVEL ${currentLevel}   |   SCORE: ${score}   |   TIME: ${formatDigitalClock(timeLeft)}`,
    CANVAS_WIDTH / 2,
    272
  );

  ctx.fillStyle = "#cbd5e1";
  ctx.font = "12px Consolas, monospace";
  ctx.fillText(
    `RECOVERY PROGRESS: ${currentStepIndex} / ${config.steps.length} STEPS COMPLETED`,
    CANVAS_WIDTH / 2,
    298
  );

  // Interactive Resume & Restart buttons
  drawActionButton(
    pauseResumeRect,
    "Resume",
    hoveredButtonId === pauseResumeRect.id,
    "#00d4ff"
  );
  drawActionButton(
    pauseRestartRect,
    "Restart",
    hoveredButtonId === pauseRestartRect.id,
    "#7dd3fc"
  );

  ctx.fillStyle = "#64748b";
  ctx.font = "10.5px Consolas, monospace";
  ctx.fillText("Press P or ESC to resume", CANVAS_WIDTH / 2, 406);
  ctx.restore();
}

function drawEndOverlay() {
  const rawFade = Math.min(1, Math.max(0.05, endOverlayFade));
  const fade = 1 - Math.pow(1 - rawFade, 2);
  const slideOffset = (1 - fade) * 14;
  const isFinalVictory = gameState === "win";
  const isGameOver = gameState === "gameover";

  let accentColor = "#00d4ff";
  let badgeText = "LEVEL 1 COMPLETED // LEVEL 2 UNLOCKED";
  let titleText = "LEVEL 1 COMPLETED!";
  let congratsText = "All 4 recovery tasks completed! System repaired — Level 2 is now unlocked!";

  if (isFinalVictory) {
    accentColor = "#00d4ff";
    badgeText = "LEVEL 2 COMPLETED // ALL RECOVERY LEVELS FINISHED";
    titleText = "SYSTEM RESTORED!";
    congratsText = "Congratulations! Both levels completed — all recovery tasks are done!";
  } else if (isGameOver) {
    accentColor = "#ff4d6d";
    badgeText = `ALERT // LEVEL ${currentLevel} TIMER EXPIRED`;
    titleText = "SYSTEM RECOVERY FAILED";
    congratsText = `Time expired on Level ${currentLevel}. Stay sharp — you've got this, try again!`;
  }

  ctx.save();
  ctx.globalAlpha = fade;
  ctx.fillStyle = isGameOver ? "rgba(4, 7, 20, 0.88)" : "rgba(2, 6, 16, 0.86)";
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  // Smooth celebration or alert ambient particles behind the modal
  if (isFinalVictory) {
    for (let r = 0; r < 2; r++) {
      const ringPhase = (animationTime * 0.42 + r * 0.5) % 1;
      const ringRadius = 110 + ringPhase * 320;
      const ringAlpha = (1 - ringPhase) * 0.24;
      ctx.strokeStyle = r === 0 ? `rgba(0, 212, 255, ${ringAlpha})` : `rgba(74, 222, 128, ${ringAlpha})`;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2, ringRadius, 0, Math.PI * 2);
      ctx.stroke();
    }

    for (let p = 0; p < 34; p++) {
      const speedX = 16 + (p % 5) * 6;
      const speedY = 22 + (p % 4) * 8;
      const px = ((p * 89 + animationTime * speedX + Math.sin(animationTime * 1.6 + p) * 18) % (CANVAS_WIDTH - 28)) + 14;
      const py =
        CANVAS_HEIGHT -
        (((p * 53 + animationTime * speedY) % (CANVAS_HEIGHT - 24)) + 12);
      const twinkle = 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(animationTime * 4.8 + p * 0.9));
      const coreRadius = 1.6 + (p % 3) * 0.8;

      let haloColor = `rgba(0, 212, 255, ${(0.22 * twinkle).toFixed(3)})`;
      let coreColor = `rgba(103, 232, 249, ${(0.9 * twinkle).toFixed(3)})`;
      if (p % 4 === 0) {
        haloColor = `rgba(74, 222, 128, ${(0.22 * twinkle).toFixed(3)})`;
        coreColor = `rgba(134, 239, 172, ${(0.9 * twinkle).toFixed(3)})`;
      } else if (p % 7 === 0) {
        haloColor = `rgba(250, 204, 21, ${(0.2 * twinkle).toFixed(3)})`;
        coreColor = `rgba(253, 224, 71, ${(0.88 * twinkle).toFixed(3)})`;
      }

      ctx.fillStyle = haloColor;
      ctx.beginPath();
      ctx.arc(px, py, coreRadius * 3.1, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = coreColor;
      ctx.beginPath();
      ctx.arc(px, py, coreRadius, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (isGameOver) {
    // Subtle dark-navy red/cyan alert pulse ring & drifting sparks
    const alertPhase = (animationTime * 0.5) % 1;
    const alertAlpha = (1 - alertPhase) * 0.22;
    ctx.strokeStyle = `rgba(255, 77, 109, ${alertAlpha})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2, 120 + alertPhase * 280, 0, Math.PI * 2);
    ctx.stroke();

    for (let e = 0; e < 20; e++) {
      const ex = ((e * 97 + Math.sin(animationTime * 1.4 + e) * 16) % (CANVAS_WIDTH - 28)) + 14;
      const ey = ((e * 67 + animationTime * (14 + (e % 4) * 5)) % (CANVAS_HEIGHT - 24)) + 12;
      const pulse = 0.4 + 0.6 * (0.5 + 0.5 * Math.sin(animationTime * 4 + e));
      const isCyanSpark = e % 3 === 0;
      ctx.fillStyle = isCyanSpark
        ? `rgba(0, 212, 255, ${(0.18 * pulse).toFixed(3)})`
        : `rgba(255, 77, 109, ${(0.2 * pulse).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(ex, ey, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = isCyanSpark
        ? `rgba(125, 211, 252, ${(0.82 * pulse).toFixed(3)})`
        : `rgba(253, 164, 175, ${(0.85 * pulse).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(ex, ey, 1.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.translate(0, slideOffset);

  // Main cyber-tech victory / game-over card
  const modalThemeKey = isFinalVictory ? "modalVictory" : isGameOver ? "modalGameOver" : "modalLevel";
  const modalTopColor = isFinalVictory ? "#081f42" : isGameOver ? "#11122e" : "#08142a";
  const modalGrad = getCachedLinearGradient(modalThemeKey, 200, 70, 200, 468, [
    [0, modalTopColor],
    [1, "#040a18"]
  ]);
  drawRoundedPanel(200, 70, 560, 398, 12, modalGrad, accentColor, accentColor);

  // Decorative cyber corner brackets (cyan on both Final Victory and Game Over for navy/red/cyan contrast)
  if (isFinalVictory || isGameOver) {
    ctx.strokeStyle = isGameOver ? "#00d4ff" : "#67e8f9";
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(202, 92);
    ctx.lineTo(202, 72);
    ctx.lineTo(222, 72);
    ctx.moveTo(738, 72);
    ctx.lineTo(758, 72);
    ctx.lineTo(758, 92);
    ctx.moveTo(202, 446);
    ctx.lineTo(202, 466);
    ctx.lineTo(222, 466);
    ctx.moveTo(738, 466);
    ctx.lineTo(758, 466);
    ctx.lineTo(758, 446);
    ctx.stroke();
  }

  // Top decorative cyber pill badge
  drawRoundedPanel(
    280,
    84,
    400,
    24,
    12,
    "rgba(3, 9, 22, 0.92)",
    isFinalVictory ? "#4ade80" : accentColor,
    null
  );

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = isFinalVictory ? "#4ade80" : accentColor;
  ctx.font = "bold 10.5px Consolas, monospace";
  ctx.fillText(badgeText, CANVAS_WIDTH / 2, 96.5);

  // Main Title
  ctx.fillStyle = isFinalVictory ? "#ffffff" : isGameOver ? "#fff1f2" : accentColor;
  ctx.shadowColor = isFinalVictory ? "#00d4ff" : accentColor;
  ctx.shadowBlur = isFinalVictory ? 20 : 18;
  ctx.font = `bold ${isFinalVictory ? 31 : isGameOver ? 27 : 28}px Consolas, monospace`;
  ctx.fillText(titleText, CANVAS_WIDTH / 2, 130);

  // Congratulatory / Status Message
  ctx.shadowBlur = 0;
  ctx.fillStyle = isGameOver ? "#e2f5ff" : "#e2f5ff";
  ctx.font = "12px Consolas, monospace";
  ctx.fillText(congratsText, CANVAS_WIDTH / 2, 158);

  // Highlighted Score & High Score Banner Box
  drawRoundedPanel(
    244,
    173,
    472,
    30,
    7,
    "rgba(3, 10, 24, 0.92)",
    isGameOver
      ? "rgba(0, 212, 255, 0.52)"
      : isFinalVictory
        ? "rgba(0, 212, 255, 0.58)"
        : "rgba(0, 212, 255, 0.34)",
    isFinalVictory || isGameOver ? "rgba(0, 212, 255, 0.22)" : null
  );
  ctx.fillStyle = isFinalVictory ? "#67e8f9" : "#00d4ff";
  ctx.font = "bold 14.5px Consolas, monospace";
  const highBadge = runStats.isNewHighScore ? "  [NEW HIGH!]" : "";
  ctx.fillText(
    `FINAL SCORE: ${score}   |   HIGH SCORE: ${stats.highScore}${highBadge}`,
    CANVAS_WIDTH / 2,
    188.5
  );

  // Game Statistics Panel (Dark Navy & Cyan Cyber-Tech Cards Grid)
  const timeSummaryText =
    gameState === "completed"
      ? `L1 TIME: ${formatDuration(runStats.level1TimeTaken)}`
      : isFinalVictory
        ? `TIME: L1 ${formatDuration(runStats.level1TimeTaken)} / L2 ${formatDuration(runStats.level2TimeTaken)}`
        : `L${currentLevel} ELAPSED: ${getLevelConfig().timeLimit.toFixed(1)}s`;

  ctx.textAlign = "left";
  ctx.fillStyle = "#00d4ff";
  ctx.font = "bold 10.5px Consolas, monospace";
  ctx.fillText("GAME STATISTICS", 228, 217);

  ctx.textAlign = "right";
  ctx.fillStyle = "#bae6fd";
  ctx.font = "bold 10px Consolas, monospace";
  ctx.fillText(timeSummaryText, 732, 217);

  const statCards = [
    {
      label: "TOTAL SCORE",
      value: `${score} pts`,
      meta: `HIGH SCORE: ${stats.highScore} pts`,
      accent: "#00d4ff",
      border: "rgba(0, 212, 255, 0.56)",
      valueColor: "#67e8f9"
    },
    {
      label: "COMPLETED LEVELS",
      value: `${runStats.completedLevels} / ${TOTAL_LEVELS}`,
      meta: `ALL-TIME CLEARS: ${stats.totalLevelsCompleted}`,
      accent: "#22d3ee",
      border: "rgba(34, 211, 238, 0.52)",
      valueColor: "#e6f9ff"
    },
    {
      label: "RECOVERY TASKS COMPLETED",
      value: `${runStats.stepsCompleted}`,
      meta: `TOTAL SAVED: ${stats.totalStepsCompleted}`,
      accent: "#4ade80",
      border: "rgba(34, 197, 94, 0.52)",
      valueColor: "#86efac"
    },
    {
      label: "INCORRECT SELECTIONS",
      value: `${runStats.incorrectSelections}`,
      meta: `TOTAL WRONG: ${stats.totalIncorrectSelections}`,
      accent: runStats.incorrectSelections > 0 ? "#ff6b85" : "#38bdf8",
      border:
        runStats.incorrectSelections > 0
          ? "rgba(255, 107, 133, 0.55)"
          : "rgba(0, 212, 255, 0.48)",
      valueColor: runStats.incorrectSelections > 0 ? "#fecdd3" : "#e6f9ff"
    }
  ];

  const cardW = 246;
  const cardH = 66;
  const colGap = 12;
  const rowGap = 10;
  const startCardX = 228;
  const startCardY = 228;

  for (let idx = 0; idx < statCards.length; idx++) {
    const card = statCards[idx];
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const cx = startCardX + col * (cardW + colGap);
    const cy = startCardY + row * (cardH + rowGap);

    const cardGrad = getCachedLinearGradient(`endStatCard_${idx}`, cx, cy, cx, cy + cardH, [
      [0, "rgba(10, 28, 62, 0.94)"],
      [1, "rgba(3, 10, 24, 0.98)"]
    ]);

    drawRoundedPanel(cx, cy, cardW, cardH, 8, cardGrad, card.border, null);

    // Top cyber neon accent bar
    ctx.fillStyle = card.accent;
    addRoundedRectPath(cx + 1, cy + 1, cardW - 2, 3, 2);
    ctx.fill();

    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#b8d4ee";
    ctx.font = "bold 9.8px Consolas, monospace";
    ctx.fillText(card.label, cx + 12, cy + 17);

    ctx.fillStyle = card.valueColor;
    ctx.font = "bold 19px Consolas, monospace";
    ctx.fillText(card.value, cx + 12, cy + 38);

    ctx.fillStyle = "#93c5fd";
    ctx.font = "bold 9.2px Consolas, monospace";
    ctx.fillText(card.meta, cx + 12, cy + 56);
  }

  if (gameState === "completed" && currentLevel === 1) {
    drawActionButton(
      modalTriLeftRect,
      "Play Again",
      hoveredButtonId === modalTriLeftRect.id,
      "#88a9c9"
    );
    drawActionButton(
      modalTriMidRect,
      "Continue to Level 2",
      hoveredButtonId === modalTriMidRect.id,
      "#00d4ff"
    );
    drawActionButton(
      modalTriRightRect,
      "Main Menu",
      hoveredButtonId === modalTriRightRect.id,
      "#88a9c9"
    );
  } else {
    drawActionButton(
      modalLeftRect,
      "Play Again",
      hoveredButtonId === modalLeftRect.id,
      accentColor
    );
    drawActionButton(
      modalRightRect,
      "Main Menu",
      hoveredButtonId === modalRightRect.id,
      isFinalVictory || isGameOver ? "#7dd3fc" : "#88a9c9"
    );
  }

  ctx.restore();
}

// =========================================
// 8. Level 1 Visuals (Computer Repair Tutorial)
// =========================================
function drawLevel1CenterTutorial() {
  const config = LEVEL_CONFIGS[1];
  const totalSteps = config.steps.length;
  const isAllDone = currentStepIndex >= totalSteps;

  drawRoundedPanel(
    294,
    66,
    360,
    390,
    10,
    "rgba(7, 16, 34, 0.92)",
    "rgba(0, 212, 255, 0.4)",
    "rgba(0, 212, 255, 0.18)"
  );

  ctx.save();
  ctx.textAlign = "center";
  ctx.fillStyle = "#00d4ff";
  ctx.font = "bold 13px Consolas, monospace";
  ctx.fillText("CENTRAL WORKSTATION // REPAIR TUTORIAL", 474, 86);
  ctx.restore();

  // Larger central computer monitor
  drawCentralMonitor(306, 94, 336, 232);

  // Clear Tutorial Instruction & Visual Step Stepper below the monitor
  drawRoundedPanel(
    306,
    356,
    336,
    88,
    8,
    "rgba(4, 13, 30, 0.9)",
    isAllDone ? "rgba(34, 197, 94, 0.55)" : "rgba(0, 212, 255, 0.42)",
    null
  );

  ctx.save();
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = isAllDone ? "#4ade80" : "#00d4ff";
  ctx.font = "bold 11.5px Consolas, monospace";
  ctx.fillText(
    isAllDone
      ? "TUTORIAL COMPLETE // ALL 4 STEPS VERIFIED"
      : `TUTORIAL GUIDE // STEP ${currentStepIndex + 1} OF ${totalSteps}`,
    318,
    373
  );

  ctx.fillStyle = "#cbd5e1";
  ctx.font = "10.5px Consolas, monospace";
  ctx.fillText(
    isAllDone
      ? "System core is restarting cleanly..."
      : "Follow the highlighted order on the right panel:",
    318,
    389
  );

  // 4-step interactive visual progression pills
  const stepperLabels = ["1.Scan", "2.Errors", "3.Restore", "4.Restart"];
  const pillW = 69;
  const pillGap = 12;
  const pillY = 397;
  const pillH = 22;

  stepperLabels.forEach((shortLabel, idx) => {
    const px = 318 + idx * (pillW + pillGap);
    const done = idx < currentStepIndex;
    const isNext = idx === currentStepIndex && !isAllDone;
    const pulse = isNext ? 0.6 + 0.4 * Math.sin(animationTime * 5.2) : 1;

    ctx.fillStyle = done
      ? "rgba(34, 197, 94, 0.24)"
      : isNext
        ? `rgba(0, 212, 255, ${0.14 + 0.12 * pulse})`
        : "rgba(15, 23, 42, 0.85)";
    ctx.strokeStyle = done
      ? "#22c55e"
      : isNext
        ? "#00e5ff"
        : "rgba(136, 169, 201, 0.34)";
    ctx.lineWidth = isNext ? 1.7 : 1.1;
    addRoundedRectPath(px, pillY, pillW, pillH, 5);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = done ? "#86efac" : isNext ? "#ffffff" : "#88a9c9";
    ctx.font = `bold ${isNext ? 10 : 9.5}px Consolas, monospace`;
    ctx.fillText(done ? `${shortLabel}` : shortLabel, px + pillW / 2, pillY + pillH / 2 + 0.5);

    if (idx < stepperLabels.length - 1) {
      ctx.fillStyle = done ? "#22c55e" : "#475569";
      ctx.font = "bold 10px Consolas, monospace";
      ctx.fillText(">", px + pillW + pillGap / 2, pillY + pillH / 2 + 0.5);
    }
  });

  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  const nextFullStep = config.steps[currentStepIndex];
  ctx.fillStyle = isAllDone ? "#4ade80" : "#7dd3fc";
  ctx.font = "bold 10.5px Consolas, monospace";
  ctx.fillText(
    isAllDone
      ? "STATUS: System Restored!"
      : `NEXT ACTION: Click "${nextFullStep}"`,
    318,
    435
  );
  ctx.restore();
}

function drawLevel1RecoveryButtons() {
  const config = LEVEL_CONFIGS[1];
  const totalSteps = config.steps.length;
  const expectedLabel = config.steps[currentStepIndex];

  drawRoundedPanel(
    668,
    66,
    268,
    390,
    10,
    "rgba(7, 16, 34, 0.93)",
    "rgba(0, 212, 255, 0.42)",
    "rgba(0, 212, 255, 0.18)"
  );

  ctx.save();
  ctx.textAlign = "left";
  ctx.fillStyle = "#00d4ff";
  ctx.font = "bold 13.5px Consolas, monospace";
  ctx.fillText("RECOVERY STEPS", 682, 87);

  ctx.textAlign = "right";
  ctx.fillStyle = currentStepIndex === totalSteps ? "#22c55e" : "#7dd3fc";
  ctx.font = "bold 11px Consolas, monospace";
  ctx.fillText(`${currentStepIndex}/${totalSteps} DONE`, 922, 87);

  ctx.textAlign = "left";
  ctx.fillStyle = "#b8d4ee";
  ctx.font = "10.5px Consolas, monospace";
  ctx.fillText("Click steps in order (next is highlighted):", 682, 103);

  // Panel-top mini recovery progress strip
  addRoundedRectPath(682, 110, 240, 4, 2);
  ctx.fillStyle = "#030916";
  ctx.fill();
  if (displayProgressRatio > 0.01) {
    addRoundedRectPath(682, 110, Math.max(8, 240 * displayProgressRatio), 4, 2);
    ctx.fillStyle = currentStepIndex === totalSteps ? "#22c55e" : "#00d4ff";
    ctx.fill();
  }
  ctx.restore();

  const completedSteps = config.steps.slice(0, currentStepIndex);
  const buttons = getStepButtonRects();

  buttons.forEach((btn) => {
    const isCompleted = completedSteps.includes(btn.label);
    const isNextTarget =
      !isCompleted && btn.label === expectedLabel && gameState === "playing";
    const isWrong = wrongFlashStep === btn.label && wrongFlashTimer > 0;
    const isJustCorrect = correctFlashStep === btn.label && correctFlashTimer > 0;
    const isHovered = hoveredButtonId === btn.id && !isCompleted && gameState === "playing";
    const targetPulse = isNextTarget
      ? 0.5 + 0.5 * Math.sin(animationTime * 4.5)
      : 0;
    const shakeX = isWrong ? Math.sin(animationTime * 55) * 3 : 0;
    const bx = btn.x + shakeX;
    const by = btn.y;

    let fillColor = "rgba(0, 212, 255, 0.06)";
    let borderColor = "rgba(0, 212, 255, 0.34)";
    let glowColor = null;
    let textColor = "#e2e8f0";

    if (isCompleted) {
      fillColor = isJustCorrect ? "rgba(34, 197, 94, 0.28)" : "rgba(34, 197, 94, 0.17)";
      borderColor = isJustCorrect ? "#4ade80" : "#22c55e";
      glowColor = isJustCorrect ? "rgba(74, 222, 128, 0.72)" : "rgba(34, 197, 94, 0.35)";
      textColor = "#bbf7d0";
    } else if (isWrong) {
      fillColor = "rgba(255, 77, 109, 0.24)";
      borderColor = "#ff4d6d";
      glowColor = "rgba(255, 77, 109, 0.62)";
      textColor = "#fecdd3";
    } else if (isHovered) {
      fillColor = "rgba(0, 212, 255, 0.26)";
      borderColor = "#67e8f9";
      glowColor = "rgba(0, 212, 255, 0.78)";
      textColor = "#ffffff";
    } else if (isNextTarget) {
      fillColor = `rgba(0, 212, 255, ${0.12 + 0.08 * targetPulse})`;
      borderColor = "#00e5ff";
      glowColor = `rgba(0, 212, 255, ${0.35 + 0.3 * targetPulse})`;
      textColor = "#ffffff";
    }

    // Circuit trace connecting each button to the central monitor panel
    ctx.save();
    ctx.strokeStyle = isCompleted
      ? "rgba(34, 197, 94, 0.68)"
      : isHovered || isNextTarget
        ? "#00d4ff"
        : "rgba(0, 212, 255, 0.22)";
    ctx.lineWidth = isHovered || isNextTarget ? 2.4 : 1.4;
    ctx.beginPath();
    ctx.moveTo(654, by + btn.h / 2);
    ctx.lineTo(bx, by + btn.h / 2);
    ctx.stroke();

    if (isNextTarget) {
      const pulseT = (animationTime * 1.1) % 1;
      const dotX = 654 + (bx - 654) * pulseT;
      ctx.fillStyle = "#7dd3fc";
      ctx.beginPath();
      ctx.arc(dotX, by + btn.h / 2, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    drawRoundedPanel(bx, by, btn.w, btn.h, 8, fillColor, borderColor, glowColor);

    if (isHovered) {
      drawHoverBrackets({ x: bx, y: by, w: btn.w, h: btn.h });
    }

    ctx.save();
    // Left vertical accent stripe
    ctx.fillStyle = isCompleted
      ? "#22c55e"
      : isWrong
        ? "#ff4d6d"
        : isNextTarget || isHovered
          ? "#00e5ff"
          : "rgba(0, 212, 255, 0.35)";
    addRoundedRectPath(bx + 2, by + 6, 3.5, btn.h - 12, 2);
    ctx.fill();

    // Circular step status badge on left
    const iconX = bx + 22;
    const iconY = by + btn.h / 2;
    ctx.fillStyle = isCompleted
      ? "rgba(34, 197, 94, 0.25)"
      : isWrong
        ? "rgba(255, 77, 109, 0.25)"
        : isNextTarget
          ? "rgba(0, 212, 255, 0.22)"
          : "rgba(15, 23, 42, 0.7)";
    ctx.strokeStyle = isCompleted
      ? "#22c55e"
      : isWrong
        ? "#ff4d6d"
        : isNextTarget || isHovered
          ? "#00e5ff"
          : "rgba(136, 169, 201, 0.45)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(iconX, iconY, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (isCompleted) {
      ctx.strokeStyle = "#4ade80";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(iconX - 4.5, iconY + 0.5);
      ctx.lineTo(iconX - 1, iconY + 4);
      ctx.lineTo(iconX + 5, iconY - 4);
      ctx.stroke();
    } else if (isWrong) {
      ctx.strokeStyle = "#ff5c77";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(iconX - 3.5, iconY - 3.5);
      ctx.lineTo(iconX + 3.5, iconY + 3.5);
      ctx.moveTo(iconX + 3.5, iconY - 3.5);
      ctx.lineTo(iconX - 3.5, iconY + 3.5);
      ctx.stroke();
    } else {
      ctx.fillStyle = isNextTarget || isHovered ? "#00e5ff" : "#64748b";
      ctx.beginPath();
      ctx.arc(iconX, iconY, isNextTarget ? 3.5 + targetPulse * 1.2 : 3, 0, Math.PI * 2);
      ctx.fill();
    }

    // Highlight tag on bottom-right for next expected choice (never overlaps title)
    if (isNextTarget && !isWrong) {
      ctx.fillStyle = "rgba(0, 212, 255, 0.2)";
      ctx.strokeStyle = "#00e5ff";
      ctx.lineWidth = 1;
      addRoundedRectPath(bx + btn.w - 46, by + 35, 38, 15, 4);
      ctx.fill();
      ctx.stroke();
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "#67e8f9";
      ctx.font = "bold 8.5px Consolas, monospace";
      ctx.fillText("NEXT", bx + btn.w - 27, by + 43);
    }

    // Step title & clear status subtitle
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
    ctx.fillStyle = textColor;
    ctx.font = "bold 13px Consolas, monospace";
    ctx.fillText(btn.label, bx + 38, by + 24);

    ctx.font = "bold 10px Consolas, monospace";
    if (isJustCorrect) {
      ctx.fillStyle = "#4ade80";
      ctx.fillText(`VERIFIED! +${config.pointsCorrect} PTS`, bx + 38, by + 45);
    } else if (isCompleted) {
      const stepNum = config.steps.indexOf(btn.label) + 1;
      ctx.fillStyle = "#22c55e";
      ctx.fillText(`STEP ${stepNum} COMPLETE (+${config.pointsCorrect} PTS)`, bx + 38, by + 45);
    } else if (isWrong) {
      ctx.fillStyle = "#fda4af";
      ctx.fillText(`OUT OF ORDER - DO STEP ${currentStepIndex + 1}`, bx + 38, by + 45);
    } else if (isHovered) {
      ctx.fillStyle = "#67e8f9";
      ctx.fillText("CLICK / PRESS SPACE >", bx + 38, by + 45);
    } else if (isNextTarget) {
      ctx.fillStyle = "#00d4ff";
      ctx.fillText("RECOMMENDED NEXT", bx + 38, by + 45);
    } else {
      ctx.fillStyle = "#7c98b6";
      ctx.fillText("STANDBY - CLICK IN ORDER", bx + 38, by + 45);
    }
    ctx.restore();
  });
}

// =========================================
// 9. Level 2 Visuals (Advanced Cyber Challenge)
// =========================================
function drawLevel2EnergyPatterns() {
  const cx = 478;
  const cy = 250;

  ctx.save();
  // Clip blue cyber energy waves inside the Level 2 arena
  addRoundedRectPath(
    LEVEL2_ARENA.x + 2,
    LEVEL2_ARENA.y + 2,
    LEVEL2_ARENA.w - 4,
    LEVEL2_ARENA.h - 4,
    8
  );
  ctx.clip();

  // Expanding concentric blue cyber energy rings from the central computer
  for (let i = 0; i < 3; i++) {
    const phase = (animationTime * 0.45 + i * 0.33) % 1;
    const radius = 55 + phase * 260;
    const alpha = (1 - phase) * 0.24;

    ctx.strokeStyle = `rgba(0, 212, 255, ${alpha})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Sweeping blue cyber scan wave across the arena grid
  const sweepX = LEVEL2_ARENA.x + ((animationTime * 110) % (LEVEL2_ARENA.w + 80)) - 40;
  const sweepGrad = ctx.createLinearGradient(sweepX - 35, 0, sweepX + 35, 0);
  sweepGrad.addColorStop(0, "rgba(0, 212, 255, 0)");
  sweepGrad.addColorStop(0.5, "rgba(0, 212, 255, 0.1)");
  sweepGrad.addColorStop(1, "rgba(0, 212, 255, 0)");
  ctx.fillStyle = sweepGrad;
  ctx.fillRect(LEVEL2_ARENA.x, LEVEL2_ARENA.y, LEVEL2_ARENA.w, LEVEL2_ARENA.h);

  // Orbiting blue energy nodes around the central monitor
  for (let n = 0; n < 4; n++) {
    const angle = animationTime * 1.4 + (n * Math.PI) / 2;
    const ox = cx + Math.cos(angle) * 145;
    const oy = cy + Math.sin(angle) * 105;

    ctx.fillStyle = "rgba(0, 212, 255, 0.24)";
    ctx.beginPath();
    ctx.arc(ox, oy, 6.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "rgba(56, 189, 248, 0.85)";
    ctx.beginPath();
    ctx.arc(ox, oy, 3.2, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawLevel2CyberArena() {
  const config = LEVEL_CONFIGS[2];
  const totalSteps = config.steps.length;
  const expectedLabel = config.steps[currentStepIndex];
  const isFlashing = arenaFlashTimer > 0;
  const arenaBorder = isFlashing ? "#ff4d6d" : "rgba(0, 212, 255, 0.52)";
  const arenaGlow = isFlashing ? "#ff4d6d" : "rgba(0, 212, 255, 0.28)";

  drawRoundedPanel(
    LEVEL2_ARENA.x,
    LEVEL2_ARENA.y,
    LEVEL2_ARENA.w,
    LEVEL2_ARENA.h,
    10,
    "rgba(4, 10, 26, 0.95)",
    arenaBorder,
    arenaGlow
  );

  // Tactical matrix grid & threat-zone framing to distinguish Level 2 visually
  ctx.save();
  addRoundedRectPath(
    LEVEL2_ARENA.x + 2,
    LEVEL2_ARENA.y + 2,
    LEVEL2_ARENA.w - 4,
    LEVEL2_ARENA.h - 4,
    8
  );
  ctx.clip();
  ctx.fillStyle = "rgba(0, 212, 255, 0.08)";
  for (let gx = LEVEL2_ARENA.x + 24; gx < LEVEL2_ARENA.x + LEVEL2_ARENA.w; gx += 26) {
    for (let gy = LEVEL2_ARENA.y + 34; gy < LEVEL2_ARENA.y + LEVEL2_ARENA.h; gy += 26) {
      ctx.fillRect(gx, gy, 1.5, 1.5);
    }
  }
  ctx.restore();

  // Moving blue cyber energy patterns inside the Level 2 arena
  drawLevel2EnergyPatterns();

  ctx.save();
  // Corner alert chevrons around Level 2 arena border
  ctx.strokeStyle = isFlashing ? "#ff4d6d" : "#22d3ee";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(LEVEL2_ARENA.x + 2, LEVEL2_ARENA.y + 18);
  ctx.lineTo(LEVEL2_ARENA.x + 2, LEVEL2_ARENA.y + 2);
  ctx.lineTo(LEVEL2_ARENA.x + 18, LEVEL2_ARENA.y + 2);
  ctx.moveTo(LEVEL2_ARENA.x + LEVEL2_ARENA.w - 18, LEVEL2_ARENA.y + LEVEL2_ARENA.h - 2);
  ctx.lineTo(LEVEL2_ARENA.x + LEVEL2_ARENA.w - 2, LEVEL2_ARENA.y + LEVEL2_ARENA.h - 2);
  ctx.lineTo(LEVEL2_ARENA.x + LEVEL2_ARENA.w - 2, LEVEL2_ARENA.y + LEVEL2_ARENA.h - 18);
  ctx.stroke();

  ctx.fillStyle = "#00d4ff";
  ctx.font = "bold 11.5px Consolas, monospace";
  ctx.fillText(
    "LEVEL 2 ARENA // REACH CHECKPOINTS IN ORDER (SPACE/CLICK) & DODGE HAZARDS",
    LEVEL2_ARENA.x + 14,
    LEVEL2_ARENA.y + 20
  );

  // Circuit traces & moving blue pulses linking each checkpoint to the central monitor
  const buttons = getStepButtonRects();
  const completedSteps = config.steps.slice(0, currentStepIndex);

  buttons.forEach((btn, idx) => {
    const isCompleted = completedSteps.includes(btn.label);
    const isHovered = hoveredButtonId === btn.id && !isCompleted && gameState === "playing";
    const bx = btn.x + btn.w / 2;
    const by = btn.y + btn.h / 2;

    ctx.strokeStyle = isCompleted
      ? "rgba(34, 197, 94, 0.65)"
      : isHovered
        ? "#00d4ff"
        : "rgba(0, 212, 255, 0.28)";
    ctx.lineWidth = isHovered ? 2.5 : 1.6;
    ctx.beginPath();
    ctx.moveTo(478, 250);
    ctx.lineTo(bx, by);
    ctx.stroke();

    // Moving blue cyber packet along conduit
    const t = (animationTime * 0.6 + idx * 0.2) % 1;
    const px = 478 + (bx - 478) * t;
    const py = 250 + (by - 250) * t;
    ctx.fillStyle = isCompleted ? "#4ade80" : "#7dd3fc";
    ctx.beginPath();
    ctx.arc(px, py, 2.8, 0, Math.PI * 2);
    ctx.fill();
  });

  // Animated firewall patrol lane tracks
  ctx.setLineDash([8, 6]);
  ctx.lineDashOffset = -(animationTime * 28);
  ctx.strokeStyle = "rgba(255, 77, 109, 0.34)";
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(318, 157);
  ctx.lineTo(912, 157);
  ctx.moveTo(318, 374);
  ctx.lineTo(912, 374);
  ctx.moveTo(654, 102);
  ctx.lineTo(654, 438);
  ctx.moveTo(326, 164);
  ctx.lineTo(326, 374);
  ctx.stroke();
  ctx.lineDashOffset = 0;
  ctx.setLineDash([]);
  ctx.restore();

  // Larger central computer monitor right in the heart of the cyber arena
  drawCentralMonitor(328, 159, 300, 188);

  // Draw the 5 interactive recovery checkpoints around the central monitor
  buttons.forEach((btn) => {
    const isCompleted = completedSteps.includes(btn.label);
    const isWrong = wrongFlashStep === btn.label && wrongFlashTimer > 0;
    const isJustCorrect = correctFlashStep === btn.label && correctFlashTimer > 0;
    const isHovered = hoveredButtonId === btn.id && !isCompleted && gameState === "playing";
    const shakeX = isWrong ? Math.sin(animationTime * 55) * 3 : 0;
    const bx = btn.x + shakeX;
    const by = btn.y;

    let fillColor = "rgba(0, 212, 255, 0.1)";
    let borderColor = "rgba(0, 212, 255, 0.56)";
    let glowColor = "rgba(0, 212, 255, 0.24)";
    let textColor = "#e6f4ff";

    if (isCompleted) {
      fillColor = isJustCorrect ? "rgba(34, 197, 94, 0.3)" : "rgba(34, 197, 94, 0.2)";
      borderColor = isJustCorrect ? "#4ade80" : "#22c55e";
      glowColor = isJustCorrect ? "rgba(74, 222, 128, 0.72)" : "rgba(34, 197, 94, 0.42)";
      textColor = "#bbf7d0";
    } else if (isWrong) {
      fillColor = "rgba(255, 77, 109, 0.26)";
      borderColor = "#ff4d6d";
      glowColor = "rgba(255, 77, 109, 0.64)";
      textColor = "#fecdd3";
    } else if (isHovered) {
      fillColor = "rgba(0, 212, 255, 0.28)";
      borderColor = "#67e8f9";
      glowColor = "#00d4ff";
      textColor = "#ffffff";
    }

    drawRoundedPanel(bx, by, btn.w, btn.h, 8, fillColor, borderColor, glowColor);

    // Checkpoint beacon badge on left corner of pad (shape + color for accessibility)
    ctx.save();
    const dotX = bx + 15;
    const dotY = by + 18;
    const beaconColor = isCompleted
      ? "#4ade80"
      : isWrong
        ? "#ff6b85"
        : isHovered
          ? "#67e8f9"
          : "#38bdf8";

    if (isCompleted) {
      ctx.strokeStyle = beaconColor;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(dotX - 4, dotY + 0.5);
      ctx.lineTo(dotX - 1, dotY + 3.5);
      ctx.lineTo(dotX + 4.5, dotY - 3.5);
      ctx.stroke();
    } else if (isWrong) {
      ctx.strokeStyle = beaconColor;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(dotX - 3.5, dotY - 3.5);
      ctx.lineTo(dotX + 3.5, dotY + 3.5);
      ctx.moveTo(dotX + 3.5, dotY - 3.5);
      ctx.lineTo(dotX - 3.5, dotY + 3.5);
      ctx.stroke();
    } else {
      ctx.fillStyle = beaconColor;
      ctx.beginPath();
      ctx.arc(dotX, dotY, 4.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    if (isHovered) {
      drawHoverBrackets({ x: bx, y: by, w: btn.w, h: btn.h });
    }

    ctx.save();
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = textColor;
    ctx.font = "bold 13px Consolas, monospace";
    ctx.fillText(btn.label, bx + btn.w / 2 + 5, by + 17);

    ctx.font = "bold 10px Consolas, monospace";
    if (isJustCorrect) {
      ctx.fillStyle = "#4ade80";
      ctx.fillText(`VERIFIED! +${config.pointsCorrect} PTS`, bx + btn.w / 2, by + 35);
    } else if (isCompleted) {
      const stepNum = config.steps.indexOf(btn.label) + 1;
      ctx.fillStyle = "#4ade80";
      ctx.fillText(`CHECKPOINT ${stepNum} DONE`, bx + btn.w / 2, by + 35);
    } else if (isWrong) {
      ctx.fillStyle = "#fda4af";
      ctx.fillText(`WRONG ORDER (-${config.pointsWrong} PTS)`, bx + btn.w / 2, by + 35);
    } else {
      ctx.fillStyle = isHovered ? "#67e8f9" : "#b8d4ee";
      ctx.fillText(
        isHovered ? "PRESS SPACE OR CLICK >" : "CHECKPOINT READY",
        bx + btn.w / 2,
        by + 35
      );
    }
    ctx.restore();
  });

  // Clear Level 2 Task Instructions Card in bottom-center open gap (520..704, y: 386..444)
  const taskHints = {
    "Scan System": "Run deep core diagnostics",
    "Identify Errors": "Locate corrupted sectors",
    "Select Restore Point": "Lock clean snapshot #RP",
    "Verify System Files": "Check integrity hashes",
    "Restart System": "Reboot & finalize core"
  };
  const isL2Done = currentStepIndex >= totalSteps;
  drawRoundedPanel(
    520,
    386,
    184,
    58,
    7,
    "rgba(3, 11, 28, 0.92)",
    isL2Done ? "#22c55e" : "rgba(0, 212, 255, 0.45)",
    null
  );
  ctx.save();
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = isL2Done ? "#4ade80" : "#00d4ff";
  ctx.font = "bold 9.5px Consolas, monospace";
  ctx.fillText(
    isL2Done ? "ALL TASKS COMPLETE" : `CURRENT TASK (${currentStepIndex + 1}/${totalSteps})`,
    612,
    399
  );
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 11.5px Consolas, monospace";
  ctx.fillText(isL2Done ? "System Restored!" : expectedLabel, 612, 416);
  ctx.fillStyle = isL2Done ? "#86efac" : "#88a9c9";
  ctx.font = "9.5px Consolas, monospace";
  ctx.fillText(
    isL2Done ? "Core online & secured" : taskHints[expectedLabel] || "Activate checkpoint",
    612,
    433
  );
  ctx.restore();

  drawHazards();

  // Soft pulsing red danger border vignette when colliding with a hazard
  if (arenaFlashTimer > 0) {
    ctx.save();
    ctx.strokeStyle = `rgba(255, 46, 99, ${Math.min(0.85, arenaFlashTimer * 1.8)})`;
    ctx.lineWidth = 6;
    addRoundedRectPath(
      LEVEL2_ARENA.x + 3,
      LEVEL2_ARENA.y + 3,
      LEVEL2_ARENA.w - 6,
      LEVEL2_ARENA.h - 6,
      8
    );
    ctx.stroke();
    ctx.restore();
  }

  // Top-center gap (520, 98, 184, 46): shows Hazard Alert on hit, else Level 2 Recovery Progress
  if (hazardWarningTimer > 0) {
    drawRoundedPanel(
      520,
      98,
      184,
      46,
      6,
      "rgba(127, 29, 29, 0.95)",
      "#ff4d6d",
      "#ff4d6d"
    );
    ctx.save();
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#ffe4e6";
    ctx.font = "bold 12px Consolas, monospace";
    ctx.fillText("! HAZARD HIT !", 612, 114);
    ctx.fillStyle = "#fda4af";
    ctx.font = "bold 10.5px Consolas, monospace";
    ctx.fillText("-25 PTS // EVADE", 612, 130);
    ctx.restore();
  } else {
    drawRoundedPanel(
      520,
      98,
      184,
      46,
      6,
      "rgba(3, 11, 28, 0.92)",
      isL2Done ? "#22c55e" : "rgba(0, 212, 255, 0.45)",
      null
    );
    ctx.save();
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = isL2Done ? "#4ade80" : "#7dd3fc";
    ctx.font = "bold 9.5px Consolas, monospace";
    ctx.fillText(
      `PROGRESS: ${currentStepIndex}/${totalSteps} (${Math.round(displayProgressRatio * 100)}%)`,
      612,
      111
    );

    const pipW = 28;
    const pipGap = 5;
    const pipStartX = 532;
    for (let s = 0; s < totalSteps; s++) {
      const done = s < currentStepIndex;
      const active = s === currentStepIndex && !isL2Done;
      const px = pipStartX + s * (pipW + pipGap);
      ctx.fillStyle = done
        ? "#22c55e"
        : active
          ? "rgba(0, 212, 255, 0.25)"
          : "rgba(15, 23, 42, 0.85)";
      ctx.strokeStyle = done
        ? "#4ade80"
        : active
          ? "#00e5ff"
          : "rgba(136, 169, 201, 0.35)";
      ctx.lineWidth = active ? 1.5 : 1;
      addRoundedRectPath(px, 122, pipW, 14, 3);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = done ? "#031208" : active ? "#ffffff" : "#88a9c9";
      ctx.font = "bold 8.5px Consolas, monospace";
      ctx.fillText(`S${s + 1}`, px + pipW / 2, 129.5);
    }
    ctx.restore();
  }
}

function drawHazards() {
  ctx.save();
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = "bold 11.5px Consolas, monospace";

  for (let index = 0; index < hazards.length; index++) {
    const hazard = hazards[index];
    const r = hazard.radius;
    const pulse = 1 + Math.sin(animationTime * 6 + index * 1.1) * 0.1;
    const spinCW = animationTime * 3.8 + index;
    const spinCCW = -animationTime * 5.2 - index;
    const ripplePhase = (animationTime * 0.95 + index * 0.22) % 1;

    // Lightweight 3-step fiery motion trail (red -> orange -> yellow, zero gradient allocs)
    const speedMag = Math.hypot(hazard.vx, hazard.vy);
    if (speedMag > 0) {
      const nx = hazard.vx / speedMag;
      const ny = hazard.vy / speedMag;
      const trailColors = [
        "rgba(239, 68, 68, 0.28)",
        "rgba(249, 115, 22, 0.17)",
        "rgba(250, 204, 21, 0.09)"
      ];
      for (let t = 0; t < 3; t++) {
        const dist = (t + 1) * 6.5;
        ctx.fillStyle = trailColors[t];
        ctx.beginPath();
        ctx.arc(hazard.x - nx * dist, hazard.y - ny * dist, r * (0.85 - t * 0.2), 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Subtle multi-layer warm glow (performant alternative to shadowBlur)
    ctx.fillStyle = "rgba(239, 68, 68, 0.15)";
    ctx.beginPath();
    ctx.arc(hazard.x, hazard.y, r * 1.88 * pulse, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "rgba(249, 115, 22, 0.22)";
    ctx.beginPath();
    ctx.arc(hazard.x, hazard.y, r * 1.42 * pulse, 0, Math.PI * 2);
    ctx.fill();

    // Expanding yellow warning ripple ring
    ctx.strokeStyle = `rgba(250, 204, 21, ${((1 - ripplePhase) * 0.48).toFixed(3)})`;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(hazard.x, hazard.y, r * (1.08 + ripplePhase * 0.92), 0, Math.PI * 2);
    ctx.stroke();

    // Rotating yellow dashed warning reticle (clockwise)
    ctx.save();
    ctx.translate(hazard.x, hazard.y);
    ctx.rotate(spinCW);
    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = "#facc15";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.32, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    // 6 counter-rotating sharp orange/red hazard spikes (visually distinct from rounded recovery UI)
    ctx.save();
    ctx.translate(hazard.x, hazard.y);
    ctx.rotate(spinCCW);
    for (let s = 0; s < 6; s++) {
      ctx.rotate(Math.PI / 3);
      ctx.fillStyle = s % 2 === 0 ? "#fb923c" : "#ef4444";
      ctx.beginPath();
      ctx.moveTo(r * 0.65, -2.8);
      ctx.lineTo(r + 6.5, 0);
      ctx.lineTo(r * 0.65, 2.8);
      ctx.closePath();
      ctx.fill();
    }

    // Inner rotating orange warning diamond
    ctx.fillStyle = "#450a0a";
    ctx.strokeStyle = "#ef4444";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.88, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = "#f97316";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.68);
    ctx.lineTo(r * 0.68, 0);
    ctx.lineTo(0, r * 0.68);
    ctx.lineTo(-r * 0.68, 0);
    ctx.closePath();
    ctx.stroke();
    ctx.restore();

    // Crisp bright yellow warning exclamation mark at center
    ctx.fillStyle = "#fde047";
    ctx.fillText("!", hazard.x, hazard.y + 0.5);
  }

  ctx.restore();
}

// =========================================
// 10. Player Interaction Indicator & Visual Effects
// =========================================
function drawHoverBrackets(rect) {
  const pad = 4;
  const len = 10;
  const x1 = rect.x - pad;
  const y1 = rect.y - pad;
  const x2 = rect.x + rect.w + pad;
  const y2 = rect.y + rect.h + pad;

  ctx.save();
  ctx.strokeStyle = "#7dd3fc";
  ctx.lineWidth = 2;
  ctx.shadowColor = "#00d4ff";
  ctx.shadowBlur = 10;

  const corners = [
    [[x1, y1 + len], [x1, y1], [x1 + len, y1]],
    [[x2 - len, y1], [x2, y1], [x2, y1 + len]],
    [[x1, y2 - len], [x1, y2], [x1 + len, y2]],
    [[x2 - len, y2], [x2, y2], [x2, y2 - len]]
  ];

  corners.forEach((c) => {
    ctx.beginPath();
    ctx.moveTo(c[0][0], c[0][1]);
    ctx.lineTo(c[1][0], c[1][1]);
    ctx.lineTo(c[2][0], c[2][1]);
    ctx.stroke();
  });
  ctx.restore();
}

function drawPlayerInteractionIndicator() {
  // Draw click ripples, celebration recovery sparks & floating score popups
  ctx.save();
  clickRipples.forEach((ripple) => {
    ctx.strokeStyle = ripple.color;
    ctx.globalAlpha = Math.max(0, ripple.alpha);
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(ripple.x, ripple.y, ripple.radius, 0, Math.PI * 2);
    ctx.stroke();
  });

  celebrationSparks.forEach((spark) => {
    ctx.globalAlpha = Math.max(0, spark.alpha * 0.3);
    ctx.fillStyle = spark.color;
    ctx.beginPath();
    ctx.arc(spark.x, spark.y, spark.radius * 2.4, 0, Math.PI * 2);
    ctx.fill();

    ctx.globalAlpha = Math.max(0, spark.alpha);
    ctx.beginPath();
    ctx.arc(spark.x, spark.y, spark.radius, 0, Math.PI * 2);
    ctx.fill();
  });

  floatingPopups.forEach((popup) => {
    ctx.globalAlpha = Math.max(0, popup.alpha);
    ctx.fillStyle = popup.color;
    ctx.font = "bold 14px Consolas, monospace";
    ctx.textAlign = "center";
    ctx.shadowColor = popup.color;
    ctx.shadowBlur = 8;
    ctx.fillText(popup.text, popup.x, popup.y);
  });
  ctx.restore();

  if (gameState !== "playing") return;

  // Update lightweight player motion trail (max 5 points)
  const lastTrail = playerTrail[playerTrail.length - 1];
  if (!lastTrail || Math.hypot(player.x - lastTrail.x, player.y - lastTrail.y) > 4) {
    playerTrail.push({ x: player.x, y: player.y });
    if (playerTrail.length > 5) {
      playerTrail.shift();
    }
  }

  // Blink during brief post-hit shield in Level 2
  if (
    currentLevel === 2 &&
    hazardInvulnTimer > 0 &&
    Math.floor(animationTime * 16) % 2 === 0
  ) {
    return;
  }

  // Soft movement trail behind player probe
  const reticleColor = hoveredButtonId ? "#22c55e" : "#00d4ff";
  ctx.save();
  for (let t = 0; t < playerTrail.length - 1; t++) {
    const pt = playerTrail[t];
    const ratio = (t + 1) / playerTrail.length;
    ctx.fillStyle = hoveredButtonId
      ? `rgba(34, 197, 94, ${(ratio * 0.22).toFixed(3)})`
      : `rgba(0, 212, 255, ${(ratio * 0.22).toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, 2 + ratio * 3.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Visible Cyber Probe character indicator at (player.x, player.y)
  const breath = Math.sin(animationTime * 5) * 1.2;
  const reticleRadius = (hoveredButtonId ? 14 : player.radius) + breath * 0.5;

  // Soft glow halo
  ctx.fillStyle = hoveredButtonId
    ? "rgba(34, 197, 94, 0.22)"
    : "rgba(0, 212, 255, 0.2)";
  ctx.beginPath();
  ctx.arc(player.x, player.y, reticleRadius + 5, 0, Math.PI * 2);
  ctx.fill();

  // Smooth rotating outer dashed targeting arc
  ctx.save();
  ctx.translate(player.x, player.y);
  ctx.rotate(animationTime * 2.4);
  ctx.setLineDash([5, 5]);
  ctx.strokeStyle = hoveredButtonId ? "rgba(74, 222, 128, 0.72)" : "rgba(125, 211, 252, 0.65)";
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(0, 0, reticleRadius + 3.5, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();

  ctx.strokeStyle = reticleColor;
  ctx.lineWidth = 2.2;

  ctx.beginPath();
  ctx.arc(player.x, player.y, reticleRadius, 0, Math.PI * 2);
  ctx.stroke();

  // Crosshair ticks
  ctx.beginPath();
  ctx.moveTo(player.x - reticleRadius - 5, player.y);
  ctx.lineTo(player.x - reticleRadius + 2, player.y);
  ctx.moveTo(player.x + reticleRadius - 2, player.y);
  ctx.lineTo(player.x + reticleRadius + 5, player.y);
  ctx.moveTo(player.x, player.y - reticleRadius - 5);
  ctx.lineTo(player.x, player.y - reticleRadius + 2);
  ctx.moveTo(player.x, player.y + reticleRadius - 2);
  ctx.lineTo(player.x, player.y + reticleRadius + 5);
  ctx.stroke();

  // Bright player core
  ctx.fillStyle = "#e0f7ff";
  ctx.beginPath();
  ctx.arc(player.x, player.y, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// =========================================
// 11. Utility & Input Hit-Testing
// =========================================
function getPointOnPath(pathOrPoints, t) {
  const isPathObj = pathOrPoints && Array.isArray(pathOrPoints.points);
  const points = isPathObj ? pathOrPoints.points : pathOrPoints;
  let segmentLengths = isPathObj ? pathOrPoints.segmentLengths : null;
  let totalLength = isPathObj ? pathOrPoints.totalLength : 0;

  if (!segmentLengths) {
    segmentLengths = [];
    for (let i = 0; i < points.length - 1; i++) {
      const dx = points[i + 1][0] - points[i][0];
      const dy = points[i + 1][1] - points[i][1];
      const length = Math.hypot(dx, dy);
      segmentLengths.push(length);
      totalLength += length;
    }
  }

  let targetDistance = t * totalLength;

  for (let i = 0; i < segmentLengths.length; i++) {
    const segLen = segmentLengths[i];
    if (targetDistance <= segLen && segLen > 0) {
      const ratio = targetDistance / segLen;
      return {
        x: points[i][0] + (points[i + 1][0] - points[i][0]) * ratio,
        y: points[i][1] + (points[i + 1][1] - points[i][1]) * ratio
      };
    }
    targetDistance -= segLen;
  }

  const last = points[points.length - 1];
  return { x: last[0], y: last[1] };
}

function getCachedCanvasRect() {
  if (!canvas) return null;
  if (!cachedCanvasRect || cachedCanvasRect.width <= 0 || cachedCanvasRect.height <= 0) {
    cachedCanvasRect = canvas.getBoundingClientRect();
  }
  return cachedCanvasRect;
}

function getCanvasCoordinates(event) {
  if (!canvas || !event) return { x: 0, y: 0 };
  const rect = getCachedCanvasRect();
  if (!rect || rect.width <= 0 || rect.height <= 0) {
    return { x: 0, y: 0 };
  }
  const scaleX = CANVAS_WIDTH / rect.width;
  const scaleY = CANVAS_HEIGHT / rect.height;

  return {
    x: (event.clientX - rect.left) * scaleX,
    y: (event.clientY - rect.top) * scaleY
  };
}

function isInsideRect(x, y, rect) {
  if (!rect) return false;
  return (
    x >= rect.x &&
    x <= rect.x + rect.w &&
    y >= rect.y &&
    y <= rect.y + rect.h
  );
}

function refreshCursorHover() {
  if (!canvas) return;
  if (gameState === "playing") {
    const hitByPlayer = getButtonAtPosition(player.x, player.y);
    const hitByMouse = mousePos.insideCanvas
      ? getButtonAtPosition(mousePos.x, mousePos.y)
      : null;

    const activeHit = hitByPlayer || hitByMouse;
    hoveredButtonId = activeHit ? activeHit.id : null;
    safeToggleClass(canvas, "pointer", Boolean(hitByMouse));
    return;
  }

  if (!mousePos.insideCanvas) {
    hoveredButtonId = null;
    safeRemoveClass(canvas, "pointer");
    return;
  }

  const hitButton = getButtonAtPosition(mousePos.x, mousePos.y);
  hoveredButtonId = hitButton ? hitButton.id : null;
  safeToggleClass(canvas, "pointer", Boolean(hitButton));
}

function getButtonAtPosition(x, y) {
  if (!Number.isFinite(x) || !Number.isFinite(y)) return null;

  if (gameState === "playing") {
    const config = getLevelConfig();
    const stepRects = getStepButtonRects();

    for (let i = 0; i < stepRects.length; i++) {
      const btn = stepRects[i];
      const stepOrderIdx = config.steps.indexOf(btn.label);
      if (stepOrderIdx >= currentStepIndex && isInsideRect(x, y, btn)) {
        return btn;
      }
    }
  } else if (gameState === "paused") {
    if (isInsideRect(x, y, pauseResumeRect)) return pauseResumeRect;
    if (isInsideRect(x, y, pauseRestartRect)) return pauseRestartRect;
  } else if (gameState === "completed" && currentLevel === 1) {
    if (isInsideRect(x, y, modalTriLeftRect)) return modalTriLeftRect;
    if (isInsideRect(x, y, modalTriMidRect)) return modalTriMidRect;
    if (isInsideRect(x, y, modalTriRightRect)) return modalTriRightRect;
  } else if (gameState === "win" || gameState === "gameover") {
    if (isInsideRect(x, y, modalLeftRect)) return modalLeftRect;
    if (isInsideRect(x, y, modalRightRect)) return modalRightRect;
  }

  return null;
}

function ensureValidGameState() {
  if (!VALID_GAME_STATES.has(gameState) || !LEVEL_CONFIGS[currentLevel]) {
    returnToMainMenu();
    showFriendlyNotice("Recovered from an unexpected game state. Returned to Main Menu.", true);
    return false;
  }
  return true;
}

// =========================================
// 12. Main Animation & Update Loop
// =========================================
function update(deltaTime) {
  if (!ensureValidGameState()) return;
  animationTime += deltaTime;

  if (gameState === "paused") {
    pauseOverlayFade = Math.min(1, pauseOverlayFade + deltaTime * 5.2);
  } else if (pauseOverlayFade > 0) {
    pauseOverlayFade = Math.max(0, pauseOverlayFade - deltaTime * 5.8);
  }

  if (
    (gameState === "completed" || gameState === "win" || gameState === "gameover") &&
    endOverlayFade < 1
  ) {
    endOverlayFade = Math.min(1, endOverlayFade + deltaTime * 2.8);
  }

  if (gameState !== "paused" && gameState !== "start") {
    updateEffects(deltaTime);
  }

  if (gameState !== "playing" && gameState !== "restarting") {
    return;
  }

  // Smoothly animate recovery progress bar toward target completion ratio
  const targetRatio = currentStepIndex / getLevelConfig().steps.length;
  displayProgressRatio += (targetRatio - displayProgressRatio) * Math.min(1, deltaTime * 8);
  if (Math.abs(targetRatio - displayProgressRatio) < 0.002) {
    displayProgressRatio = targetRatio;
  }

  // Smoothly roll displayed canvas score toward true score & decay delta badge
  if (displayScore !== score) {
    displayScore += (score - displayScore) * Math.min(1, deltaTime * 12);
    if (Math.abs(score - displayScore) < 0.5) {
      displayScore = score;
    }
  }

  if (scoreDeltaTimer > 0) {
    scoreDeltaTimer = Math.max(0, scoreDeltaTimer - deltaTime);
    if (scoreDeltaTimer === 0) {
      lastScoreDelta = 0;
      hudRenderCache.scoreDeltaHidden = true;
      safeAddClass(hudScoreDelta, "hidden");
      safeRemoveClass(hudScorePanel, "hud-score-panel--gain", "hud-score-panel--loss");
    }
  }

  if (progressShimmerTimer > 0) {
    progressShimmerTimer = Math.max(0, progressShimmerTimer - deltaTime);
  }

  if (levelTransitionTimer > 0) {
    levelTransitionTimer = Math.max(0, levelTransitionTimer - deltaTime);
  }

  if (activeMonitorAnimTimer > 0) {
    activeMonitorAnimTimer = Math.max(0, activeMonitorAnimTimer - deltaTime);
    if (activeMonitorAnimTimer === 0) {
      const finishedAnim = activeMonitorAnim;
      activeMonitorAnim = "";
      if (gameState === "restarting") {
        finishLevelAfterRestart();
        return;
      } else if (finishedAnim) {
        playStepCompleteSound();
      }
    }
  }

  if (gameState !== "playing") {
    return;
  }

  if (wrongFlashTimer > 0) {
    wrongFlashTimer = Math.max(0, wrongFlashTimer - deltaTime);
    if (wrongFlashTimer === 0) {
      wrongFlashStep = null;
    }
  }

  if (correctFlashTimer > 0) {
    correctFlashTimer = Math.max(0, correctFlashTimer - deltaTime);
    if (correctFlashTimer === 0) {
      correctFlashStep = null;
    }
  }

  if (monitorPulseTimer > 0) {
    monitorPulseTimer = Math.max(0, monitorPulseTimer - deltaTime);
  }

  if (monitorShakeTimer > 0) {
    monitorShakeTimer = Math.max(0, monitorShakeTimer - deltaTime);
  }

  if (hazardInvulnTimer > 0) {
    hazardInvulnTimer = Math.max(0, hazardInvulnTimer - deltaTime);
  }

  if (hazardWarningTimer > 0) {
    hazardWarningTimer = Math.max(0, hazardWarningTimer - deltaTime);
  }

  if (arenaFlashTimer > 0) {
    arenaFlashTimer = Math.max(0, arenaFlashTimer - deltaTime);
  }

  updatePlayerMovement(deltaTime);

  const prevDisplaySeconds = Math.ceil(Number.isFinite(timeLeft) ? timeLeft : 0);
  if (!Number.isFinite(timeLeft)) {
    timeLeft = 0;
  }
  if (gameState === "playing") {
    timeLeft = Math.max(0, timeLeft - deltaTime);
  }

  if (currentLevel === 2 && gameState === "playing") {
    updateHazards(deltaTime);
    checkHazardCollisions();
  }

  if (timeLeft <= 0 && gameState === "playing") {
    timeLeft = 0;
    gameState = "gameover";
    endOverlayFade = 0;
    hoveredButtonId = null;
    stopMusicLoop();
    if (score > stats.highScore) {
      stats.highScore = score;
      runStats.isNewHighScore = true;
    }
    saveStats();
    syncStatsMenuDisplay();
    playGameOverSound();
    safeSetText(systemStatus, "STATUS: GAME OVER");
    safeSetText(footerHint, "TIME EXPIRED - CLICK PLAY AGAIN OR MAIN MENU");
    syncHud();
    refreshCursorHover();
    return;
  }

  if (Math.ceil(timeLeft) !== prevDisplaySeconds) {
    syncHud();
  }
}

function render(deltaTime) {
  if (!canvas || !ctx) return;
  drawCyberBackground();
  drawCircuitBoard(animationTime);
  drawParticles(deltaTime);

  if (gameState === "start") {
    drawSystemStatusPanel();
    drawLevel1CenterTutorial();
  } else {
    drawCanvasProgressHeader();
    drawSystemStatusPanel();

    if (currentLevel === 1) {
      drawLevel1CenterTutorial();
      drawLevel1RecoveryButtons();
    } else {
      drawLevel2CyberArena();
    }

    drawFeedbackBanner();
    drawPlayerInteractionIndicator();
  }

  if (gameState === "paused" || (gameState === "playing" && pauseOverlayFade > 0.01)) {
    drawPauseOverlay();
  } else if (
    gameState === "completed" ||
    gameState === "win" ||
    gameState === "gameover"
  ) {
    drawEndOverlay();
  }

  // Smooth cyber-tech transition overlay when starting Level 1 or advancing to Level 2
  if (levelTransitionTimer > 0 && gameState === "playing") {
    const alpha = Math.min(1, levelTransitionTimer / levelTransitionDuration);
    ctx.save();
    ctx.fillStyle = `rgba(3, 8, 22, ${alpha * 0.88})`;
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.globalAlpha = Math.min(1, alpha * 1.4);
    ctx.fillStyle = "#00d4ff";
    ctx.shadowColor = "#00d4ff";
    ctx.shadowBlur = 16;
    ctx.font = "bold 24px Consolas, monospace";
    ctx.fillText(levelTransitionTitle, CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 - 12);

    ctx.shadowBlur = 0;
    ctx.fillStyle = "#bae6fd";
    ctx.font = "14px Consolas, monospace";
    ctx.fillText("INITIALIZING RECOVERY INTERFACE...", CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 + 22);
    ctx.restore();
  }
}

function shouldAnimateCanvas() {
  if (!canvas || !ctx) return false;
  if (typeof document !== "undefined" && document.hidden) return false;
  if (
    gameState === "start" &&
    !isMenuExiting &&
    startScreen &&
    !startScreen.classList.contains("hidden")
  ) {
    return false;
  }
  return true;
}

function stopRenderLoop() {
  if (animationFrameId !== null) {
    cancelAnimationFrame(animationFrameId);
    animationFrameId = null;
  }
  lastFrameTime = null;
}

function cleanupGameLoopsAndTimers() {
  stopRenderLoop();
  stopMusicLoop();
  stopActiveSfx();
  if (menuHideTimeoutId !== null) {
    window.clearTimeout(menuHideTimeoutId);
    menuHideTimeoutId = null;
  }
  if (loadingRafId !== null) {
    cancelAnimationFrame(loadingRafId);
    loadingRafId = null;
  }
  if (loadingFadeTimeoutId !== null) {
    window.clearTimeout(loadingFadeTimeoutId);
    loadingFadeTimeoutId = null;
  }
  isMenuExiting = false;
  keysPressed = {};
  pressedButtonId = null;
}

function getBootStepIndexForPercent(percent) {
  let activeIdx = 0;
  for (let i = 0; i < BOOT_INIT_STEPS.length; i++) {
    if (percent >= BOOT_INIT_STEPS[i].threshold) {
      activeIdx = i;
    }
  }
  return activeIdx;
}

function updateLoadingProgress(percent) {
  const clamped = Math.max(0, Math.min(100, Math.round(percent)));
  const activeIdx = getBootStepIndexForPercent(clamped);
  const activeStep = BOOT_INIT_STEPS[activeIdx];

  if (loadingBarFill) {
    loadingBarFill.style.width = `${clamped}%`;
  }
  safeSetText(loadingPercent, `${clamped}%`);
  safeSetText(loadingMessage, activeStep ? activeStep.text : "System ready.");
  safeSetText(
    loadingStatusHeading,
    clamped >= 100 ? "SYSTEM READY" : "SYSTEM INITIALIZING"
  );
  safeSetAttr(loadingProgressBar, "aria-valuenow", String(clamped));

  for (let i = 0; i < bootStepNodes.length; i++) {
    const node = bootStepNodes[i];
    const isDone = i < activeIdx || clamped >= 100;
    const isActive = !isDone && i === activeIdx;
    node.classList.toggle("boot-step--done", isDone);
    node.classList.toggle("boot-step--active", isActive);
    const badge = node.querySelector(".boot-step__badge");
    if (badge) {
      badge.textContent = isDone ? "[OK]" : isActive ? "[>>]" : "[..]";
    }
  }
}

function completeBootSequence() {
  if (hasCompletedBootSequence) return;
  hasCompletedBootSequence = true;

  if (loadingRafId !== null) {
    cancelAnimationFrame(loadingRafId);
    loadingRafId = null;
  }
  if (loadingFadeTimeoutId !== null) {
    window.clearTimeout(loadingFadeTimeoutId);
    loadingFadeTimeoutId = null;
  }

  if (!loadingScreen) return;
  updateLoadingProgress(100);
  safeAddClass(loadingScreen, "loading-overlay--exiting");
  safeSetAttr(loadingScreen, "aria-hidden", "true");

  loadingFadeTimeoutId = window.setTimeout(() => {
    safeAddClass(loadingScreen, "hidden");
    if (loadingScreen) loadingScreen.style.display = "none";
    loadingFadeTimeoutId = null;
    invalidateCanvasRect();
    focusElementSafely(startButton);
  }, 340);
}

function startBootSequence() {
  if (!loadingScreen || hasCompletedBootSequence) {
    hasCompletedBootSequence = true;
    return;
  }

  const prefersReducedMotion =
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const bootDurationMs = prefersReducedMotion ? 260 : 1850;
  const bootStart = performance.now();
  let lastShownPercent = -1;

  updateLoadingProgress(0);

  function stepBoot(now) {
    if (hasCompletedBootSequence) return;
    const elapsed = now - bootStart;
    const rawProgress = Math.min(1, elapsed / bootDurationMs);
    const easedProgress = 1 - Math.pow(1 - rawProgress, 2);
    const percent = Math.round(easedProgress * 100);

    if (percent !== lastShownPercent) {
      lastShownPercent = percent;
      updateLoadingProgress(percent);
    }

    if (rawProgress >= 1) {
      loadingRafId = null;
      completeBootSequence();
      return;
    }

    loadingRafId = requestAnimationFrame(stepBoot);
  }

  loadingRafId = requestAnimationFrame(stepBoot);
}

function animate(timestamp) {
  animationFrameId = null;
  if (!shouldAnimateCanvas()) {
    lastFrameTime = null;
    return;
  }

  if (lastFrameTime === null) {
    lastFrameTime = timestamp;
  }

  const deltaTime = Math.max(0, Math.min(0.1, (timestamp - lastFrameTime) / 1000));
  lastFrameTime = timestamp;

  try {
    update(deltaTime);
    render(deltaTime);
  } catch (err) {
    console.error("System Restore frame error:", err);
    if (gameState !== "start") {
      returnToMainMenu();
      showFriendlyNotice("Recovered from a runtime error. Returned safely to Main Menu.", true);
    }
  }

  if (shouldAnimateCanvas()) {
    animationFrameId = requestAnimationFrame(animate);
  }
}

function ensureRenderLoopActive() {
  if (!canvas || !ctx) {
    safeSetText(systemStatus, "STATUS: GRAPHICS ERROR");
    safeSetText(footerHint, "Unable to initialize the game screen. Please reload the page.");
    return;
  }
  if (!shouldAnimateCanvas()) {
    render(0);
    stopRenderLoop();
    return;
  }
  if (animationFrameId !== null) return;
  lastFrameTime = null;
  animationFrameId = requestAnimationFrame(animate);
}

function startRenderLoop() {
  ensureRenderLoopActive();
}

// =========================================
// 13. Event Listeners (Attached Once)
// =========================================
function interactAtPlayerPosition() {
  if (gameState !== "playing") return;

  const hitButton = getButtonAtPosition(player.x, player.y);
  if (hitButton && hitButton.label) {
    handleStepSelection(hitButton.label, hitButton);
  } else {
    spawnClickRipple(player.x, player.y, "rgba(0, 212, 255, 0.7)");
  }
}

function initEventListeners() {
  if (hasInitializedListeners) return;
  hasInitializedListeners = true;

  bindClick(skipLoadingBtn, (event) => {
    if (event && event.detail > 0) skipLoadingBtn.blur();
    playButtonClickSound();
    completeBootSequence();
  });
  bindClick(startButton, (event) => {
    if (event && event.detail > 0) startButton.blur();
    playButtonClickSound();
    startGame();
  });
  bindClick(instructionsButton, (event) => {
    if (event && event.detail > 0) instructionsButton.blur();
    playButtonClickSound();
    showInstructionsView();
  });
  bindClick(instructionsBackBtn, (event) => {
    if (event && event.detail > 0) instructionsBackBtn.blur();
    playButtonClickSound();
    showMainMenuView(instructionsButton);
  });
  bindClick(selectLevel1Btn, (event) => {
    if (event && event.detail > 0) selectLevel1Btn.blur();
    playButtonClickSound();
    launchFromMenu(1);
  });
  bindClick(selectLevel2Btn, (event) => {
    if (event && event.detail > 0) selectLevel2Btn.blur();
    playButtonClickSound();
    launchFromMenu(2);
  });
  bindClick(muteButton, (event) => {
    if (event && event.detail > 0) muteButton.blur();
    toggleMute();
  });
  bindClick(musicButton, (event) => {
    if (event && event.detail > 0) musicButton.blur();
    toggleMusic();
  });
  bindClick(sfxButton, (event) => {
    if (event && event.detail > 0) sfxButton.blur();
    toggleSfx();
  });
  bindClick(pauseButton, (event) => {
    if (event && event.detail > 0) pauseButton.blur();
    playButtonClickSound();
    togglePause();
  });
  bindClick(restartButton, (event) => {
    if (event && event.detail > 0) restartButton.blur();
    playButtonClickSound();
    openRestartConfirmation();
  });
  bindClick(confirmRestartBtn, (event) => {
    if (event && event.detail > 0) confirmRestartBtn.blur();
    playButtonClickSound();
    confirmRestartLevel();
  });
  bindClick(cancelRestartBtn, (event) => {
    if (event && event.detail > 0) cancelRestartBtn.blur();
    playButtonClickSound();
    cancelRestartConfirmation();
  });
  bindClick(mainMenuButton, (event) => {
    if (event && event.detail > 0) mainMenuButton.blur();
    returnToMainMenu();
    playButtonClickSound();
  });
  bindClick(resetStatsButton, (event) => {
    if (event && event.detail > 0) resetStatsButton.blur();
    playButtonClickSound();
    showResetConfirmation();
  });
  bindClick(confirmResetBtn, (event) => {
    if (event && event.detail > 0) confirmResetBtn.blur();
    playButtonClickSound();
    confirmResetStatistics();
  });
  bindClick(cancelResetBtn, (event) => {
    if (event && event.detail > 0) cancelResetBtn.blur();
    playButtonClickSound();
    hideResetConfirmation(true);
  });

  if (canvas) {
    canvas.addEventListener(
      "mousemove",
      (event) => {
        const pos = getCanvasCoordinates(event);
        mousePos = { x: pos.x, y: pos.y, insideCanvas: true };

        if (gameState === "playing") {
          player.x = pos.x;
          player.y = pos.y;
          clampPlayerToBounds();
        }

        refreshCursorHover();
      },
      { passive: true }
    );

    canvas.addEventListener("mousedown", (event) => {
      const pos = getCanvasCoordinates(event);
      const hitButton = getButtonAtPosition(pos.x, pos.y);
      pressedButtonId = hitButton ? hitButton.id : null;
    });

    canvas.addEventListener("mouseleave", () => {
      mousePos.insideCanvas = false;
      pressedButtonId = null;
      refreshCursorHover();
    });

    canvas.addEventListener("click", (event) => {
      const pos = getCanvasCoordinates(event);
      if (gameState === "playing") {
        player.x = pos.x;
        player.y = pos.y;
        clampPlayerToBounds();
      }

      const hitButton = getButtonAtPosition(pos.x, pos.y);

      if (!hitButton) {
        if (gameState === "playing") {
          spawnClickRipple(pos.x, pos.y, "rgba(0, 212, 255, 0.7)");
        }
        return;
      }

      if (gameState === "paused") {
        if (hitButton.id === pauseResumeRect.id) {
          playButtonClickSound();
          togglePause();
        } else if (hitButton.id === pauseRestartRect.id) {
          playButtonClickSound();
          openRestartConfirmation();
        }
      } else if (gameState === "completed" && currentLevel === 1) {
        if (hitButton.id === modalTriLeftRect.id) {
          playButtonClickSound();
          restartFullGame();
        } else if (hitButton.id === modalTriMidRect.id) {
          if (!level2Unlocked) {
            showFriendlyNotice("Level 2 is locked! Complete Level 1 first to unlock it.");
            return;
          }
          if (isRapidActionBlocked(180)) return;
          playButtonClickSound();
          startLevel(2, true);
        } else if (hitButton.id === modalTriRightRect.id) {
          returnToMainMenu();
          playButtonClickSound();
        }
      } else if (gameState === "win" || gameState === "gameover") {
        if (hitButton.id === modalLeftRect.id) {
          playButtonClickSound();
          if (gameState === "gameover") {
            restartCurrentLevel();
          } else {
            restartFullGame();
          }
        } else if (hitButton.id === modalRightRect.id) {
          returnToMainMenu();
          playButtonClickSound();
        }
      } else if (hitButton.label) {
        handleStepSelection(hitButton.label, hitButton);
      }
    });
  }

  window.addEventListener("mouseup", () => {
    pressedButtonId = null;
  });

  window.addEventListener("keydown", (event) => {
    const key = event.key ? event.key.toLowerCase() : "";

    if (
      !hasCompletedBootSequence &&
      loadingScreen &&
      !loadingScreen.classList.contains("hidden")
    ) {
      if (key === "enter" || key === " " || key === "escape") {
        event.preventDefault();
        playButtonClickSound();
        completeBootSequence();
      }
      return;
    }

    if (restartConfirmOverlay && !restartConfirmOverlay.classList.contains("hidden")) {
      if (key === "escape") {
        event.preventDefault();
        playButtonClickSound();
        cancelRestartConfirmation();
        return;
      }
      handleArrowMenuNavigation(event, restartConfirmOverlay);
      return;
    }

    // Accessible keyboard navigation across visible menu/instructions/dialog buttons
    if (gameState === "start" && startScreen && !startScreen.classList.contains("hidden")) {
      if (resetConfirmBox && !resetConfirmBox.classList.contains("hidden")) {
        if (key === "escape") {
          event.preventDefault();
          playButtonClickSound();
          hideResetConfirmation(true);
          return;
        }
        if (handleArrowMenuNavigation(event, resetConfirmBox)) return;
      } else if (instructionsView && !instructionsView.classList.contains("hidden")) {
        if (key === "escape") {
          event.preventDefault();
          playButtonClickSound();
          showMainMenuView(instructionsButton);
          return;
        }
        if (handleArrowMenuNavigation(event, instructionsView)) return;
      } else if (mainMenuView && !mainMenuView.classList.contains("hidden")) {
        if (handleArrowMenuNavigation(event, mainMenuView)) return;
      }
    }

    const isHtmlButtonFocused =
      typeof HTMLButtonElement !== "undefined" &&
      event.target instanceof HTMLButtonElement;

    keysPressed[key] = true;

    if (
      gameState === "playing" &&
      !isHtmlButtonFocused &&
      ["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(key)
    ) {
      event.preventDefault();
    }

    if (event.repeat) return;

    if (
      gameState === "playing" &&
      !isHtmlButtonFocused &&
      (key === " " || key === "enter" || key === "e")
    ) {
      interactAtPlayerPosition();
    } else if (
      (key === "p" || key === "escape") &&
      (gameState === "playing" || gameState === "paused")
    ) {
      togglePause();
    }
  });

  window.addEventListener("keyup", (event) => {
    if (event.key) keysPressed[event.key.toLowerCase()] = false;
  });

  window.addEventListener("blur", () => {
    keysPressed = {};
    pressedButtonId = null;
  });

  window.addEventListener("resize", invalidateCanvasRect, { passive: true });
  window.addEventListener("scroll", invalidateCanvasRect, { passive: true });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      stopRenderLoop();
    } else {
      invalidateCanvasRect();
      ensureRenderLoopActive();
    }
  });
  window.addEventListener("pagehide", cleanupGameLoopsAndTimers);
}

// Initialize HUD, audio controls, saved statistics, level cards, event listeners, render state, and boot sequence
initEventListeners();
syncAudioControls();
syncStatsMenuDisplay();
syncLevelSelectCards();
syncHud();
startRenderLoop();
startBootSequence();
