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
  danger: "#ff3b5c",
  warning: "#f59e0b",
  nodeFill: "#081426",
  textPrimary: "#e0f2fe",
  textAccent: "#00e5ff",
  textMuted: "#64748b",
  font: "JetBrains Mono, Consolas, monospace",
};

const gameState = {
  screen: "menu", // "menu" | "playing"
  soundEnabled: true,
};

// DOM Elements
const mainMenuEl = document.getElementById("main-menu");
const instructionsModalEl = document.getElementById("instructions-modal");
const btnStart = document.getElementById("btn-start");
const btnInstructions = document.getElementById("btn-instructions");
const btnCloseInstructions = document.getElementById("btn-close-instructions");
const btnSound = document.getElementById("btn-sound");
const hudStatusEl = document.getElementById("hud-status");

// Lightweight Web Audio synth for cyber UI feedback
let audioCtx = null;
function playTone(freq, duration = 0.08, type = "sine", volume = 0.08) {
  if (!gameState.soundEnabled) return;
  if (!audioCtx) {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;
    audioCtx = new AudioContextClass();
  }
  if (audioCtx.state === "suspended") {
    audioCtx.resume();
  }

  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
  gain.gain.setValueAtTime(volume, audioCtx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);

  osc.connect(gain);
  gain.connect(audioCtx.destination);
  osc.start();
  osc.stop(audioCtx.currentTime + duration);
}

// Menu Interactions
btnStart.addEventListener("click", () => {
  playTone(660, 0.12, "triangle", 0.1);
  gameState.screen = "playing";
  mainMenuEl.classList.add("hidden");
  instructionsModalEl.classList.add("hidden");
  hudStatusEl.textContent = "ONLINE";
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

btnSound.addEventListener("click", () => {
  gameState.soundEnabled = !gameState.soundEnabled;
  btnSound.setAttribute("aria-pressed", String(gameState.soundEnabled));
  btnSound.querySelector(".btn-text").textContent = gameState.soundEnabled
    ? "SOUND: ON"
    : "SOUND: OFF";
  if (gameState.soundEnabled) {
    playTone(580, 0.09, "sine", 0.08);
  }
});

const input = {
  keys: new Set(),
};

window.addEventListener("keydown", (event) => {
  input.keys.add(event.code);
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
  { id: "CPU", label: "CPU CORE", x: 76, y: 78, w: 92, h: 62, status: "warn" },
  { id: "RAM", label: "RAM BANK", x: 792, y: 78, w: 92, h: 62, status: "ok" },
  { id: "IO", label: "I/O BUS", x: 76, y: 239, w: 92, h: 62, status: "ok" },
  { id: "GPU", label: "GPU NODE", x: 792, y: 239, w: 92, h: 62, status: "warn" },
  { id: "PWR", label: "POWER UNIT", x: 76, y: 400, w: 92, h: 62, status: "danger" },
  { id: "BIOS", label: "BIOS CHIP", x: 792, y: 400, w: 92, h: 62, status: "ok" },
];

let elapsed = 0;
let lastTimestamp = 0;

function update(dt) {
  elapsed += dt;
}

function drawArenaBoundary() {
  // Arena fill
  ctx.fillStyle = THEME.arenaBg;
  ctx.fillRect(ARENA.x, ARENA.y, ARENA.width, ARENA.height);

  // Subtle grid clipped to arena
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

  // Glowing arena border
  ctx.save();
  ctx.strokeStyle = "rgba(0, 229, 255, 0.35)";
  ctx.lineWidth = 2;
  ctx.strokeRect(ARENA.x, ARENA.y, ARENA.width, ARENA.height);

  // Corner brackets
  const b = 16;
  ctx.strokeStyle = THEME.traceGlow;
  ctx.lineWidth = 2.5;
  ctx.shadowColor = THEME.traceGlow;
  ctx.shadowBlur = 10;
  ctx.beginPath();
  // Top-left
  ctx.moveTo(ARENA.x, ARENA.y + b);
  ctx.lineTo(ARENA.x, ARENA.y);
  ctx.lineTo(ARENA.x + b, ARENA.y);
  // Top-right
  ctx.moveTo(ARENA.x + ARENA.width - b, ARENA.y);
  ctx.lineTo(ARENA.x + ARENA.width, ARENA.y);
  ctx.lineTo(ARENA.x + ARENA.width, ARENA.y + b);
  // Bottom-left
  ctx.moveTo(ARENA.x, ARENA.y + ARENA.height - b);
  ctx.lineTo(ARENA.x, ARENA.y + ARENA.height);
  ctx.lineTo(ARENA.x + b, ARENA.y + ARENA.height);
  // Bottom-right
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

function drawSystemComponents() {
  for (const comp of systemComponents) {
    const statusColor =
      comp.status === "danger"
        ? THEME.danger
        : comp.status === "warn"
        ? THEME.warning
        : THEME.traceGlow;

    ctx.save();

    // IC pins
    ctx.fillStyle = "rgba(14, 165, 233, 0.45)";
    for (let i = 0; i < 4; i++) {
      const py = comp.y + 12 + i * 12;
      ctx.fillRect(comp.x - 5, py, 5, 4);
      ctx.fillRect(comp.x + comp.w, py, 5, 4);
    }

    // Component body
    ctx.fillStyle = "#081426";
    ctx.strokeStyle = "rgba(14, 165, 233, 0.5)";
    ctx.lineWidth = 1.5;
    ctx.fillRect(comp.x, comp.y, comp.w, comp.h);
    ctx.strokeRect(comp.x, comp.y, comp.w, comp.h);

    // Status LED
    const blink = comp.status === "danger" ? Math.sin(elapsed * 8) > 0 : true;
    ctx.fillStyle = blink ? statusColor : "rgba(255, 59, 92, 0.25)";
    ctx.shadowColor = statusColor;
    ctx.shadowBlur = blink ? 8 : 0;
    ctx.beginPath();
    ctx.arc(comp.x + comp.w - 11, comp.y + 11, 3.5, 0, Math.PI * 2);
    ctx.fill();

    // Label
    ctx.shadowBlur = 0;
    ctx.fillStyle = THEME.textPrimary;
    ctx.font = `bold 11px ${THEME.font}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(comp.label, comp.x + comp.w / 2, comp.y + comp.h / 2 + 4);

    ctx.restore();
  }
}

function drawDamagedMonitor() {
  const cx = GAME_WIDTH / 2;
  const cy = GAME_HEIGHT / 2;
  const monW = 200;
  const monH = 140;
  const x = cx - monW / 2;
  const y = cy - monH / 2 - 8;

  ctx.save();

  // Monitor stand & base
  ctx.fillStyle = "#0b192e";
  ctx.strokeStyle = "rgba(0, 229, 255, 0.45)";
  ctx.lineWidth = 1.5;
  ctx.fillRect(cx - 16, y + monH, 32, 22);
  ctx.strokeRect(cx - 16, y + monH, 32, 22);
  ctx.fillRect(cx - 48, y + monH + 22, 96, 10);
  ctx.strokeRect(cx - 48, y + monH + 22, 96, 10);

  // Outer monitor casing
  ctx.shadowColor = "rgba(0, 229, 255, 0.25)";
  ctx.shadowBlur = 18;
  ctx.fillStyle = "#091528";
  ctx.strokeStyle = THEME.traceGlow;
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
  ctx.strokeStyle = "rgba(14, 165, 233, 0.4)";
  ctx.lineWidth = 1;
  ctx.strokeRect(sx, sy, sw, sh);

  // Flickering glitch bars on damaged screen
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

  // Monitor status text
  ctx.shadowBlur = 0;
  ctx.fillStyle = flicker ? THEME.danger : THEME.warning;
  ctx.font = `bold 12px ${THEME.font}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("CORE DAMAGED", cx, sy + sh / 2 - 8);

  ctx.fillStyle = THEME.textAccent;
  ctx.font = `10px ${THEME.font}`;
  ctx.fillText("RESTORE REQUIRED", cx, sy + sh / 2 + 12);

  // Power LED on monitor bezel
  ctx.fillStyle = THEME.danger;
  ctx.beginPath();
  ctx.arc(x + monW - 16, y + monH - 8, 3, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function render() {
  ctx.fillStyle = THEME.bg;
  ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

  drawArenaBoundary();
  drawCircuitTraces();
  drawSystemComponents();
  drawDamagedMonitor();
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
