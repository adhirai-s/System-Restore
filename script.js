const canvas = document.getElementById("game-canvas");
const ctx = canvas.getContext("2d");

const GAME_WIDTH = canvas.width;
const GAME_HEIGHT = canvas.height;

const THEME = {
  bg: "#050b14",
  grid: "rgba(14, 165, 233, 0.08)",
  trace: "rgba(14, 165, 233, 0.28)",
  traceGlow: "#00e5ff",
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

// Procedural blue neon circuit traces for the background
const circuitTraces = [
  { points: [[0, 90], [160, 90], [210, 140], [340, 140]], pulseOffset: 0.1 },
  { points: [[960, 110], [780, 110], [730, 160], [600, 160]], pulseOffset: 0.55 },
  { points: [[0, 420], [190, 420], [240, 370], [380, 370]], pulseOffset: 0.3 },
  { points: [[960, 440], [760, 440], [710, 390], [580, 390]], pulseOffset: 0.8 },
  { points: [[140, 0], [140, 180], [190, 230], [190, 320]], pulseOffset: 0.2 },
  { points: [[820, 540], [820, 350], [770, 300], [770, 200]], pulseOffset: 0.65 },
];

let elapsed = 0;
let lastTimestamp = 0;

function update(dt) {
  elapsed += dt;
}

function drawGrid() {
  const step = 40;
  ctx.strokeStyle = THEME.grid;
  ctx.lineWidth = 1;
  ctx.beginPath();

  for (let x = step; x < GAME_WIDTH; x += step) {
    ctx.moveTo(x, 0);
    ctx.lineTo(x, GAME_HEIGHT);
  }
  for (let y = step; y < GAME_HEIGHT; y += step) {
    ctx.moveTo(0, y);
    ctx.lineTo(GAME_WIDTH, y);
  }
  ctx.stroke();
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

    const pulsePos = getPointOnPolyline(pts, elapsed * 0.25 + trace.pulseOffset);
    ctx.shadowColor = THEME.traceGlow;
    ctx.shadowBlur = 12;
    ctx.fillStyle = THEME.traceGlow;
    ctx.beginPath();
    ctx.arc(pulsePos[0], pulsePos[1], 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawCentralCore() {
  const cx = GAME_WIDTH / 2;
  const cy = GAME_HEIGHT / 2;

  ctx.save();
  ctx.translate(cx, cy);

  ctx.save();
  ctx.rotate(elapsed * 0.35);
  ctx.strokeStyle = "rgba(0, 229, 255, 0.35)";
  ctx.lineWidth = 2;
  ctx.setLineDash([18, 12]);
  ctx.beginPath();
  ctx.arc(0, 0, 128, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  ctx.save();
  ctx.rotate(-elapsed * 0.55);
  ctx.strokeStyle = "rgba(14, 165, 233, 0.5)";
  ctx.lineWidth = 1.5;
  ctx.setLineDash([8, 10]);
  ctx.beginPath();
  ctx.arc(0, 0, 104, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  if (gameState.screen === "playing") {
    ctx.shadowColor = THEME.traceGlow;
    ctx.shadowBlur = 18;
    ctx.fillStyle = THEME.textPrimary;
    ctx.font = `bold 28px ${THEME.font}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("SYSTEM ACTIVE", 0, -8);

    ctx.shadowBlur = 8;
    ctx.fillStyle = THEME.textAccent;
    ctx.font = `13px ${THEME.font}`;
    ctx.fillText("AWAITING NODE RECOVERY...", 0, 22);
  }

  ctx.restore();
}

function render() {
  ctx.fillStyle = THEME.bg;
  ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

  drawGrid();
  drawCircuitTraces();
  drawCentralCore();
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
