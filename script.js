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

    // Base trace
    ctx.save();
    ctx.strokeStyle = THEME.trace;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) {
      ctx.lineTo(pts[i][0], pts[i][1]);
    }
    ctx.stroke();

    // Terminal via node
    const end = pts[pts.length - 1];
    ctx.fillStyle = THEME.nodeFill;
    ctx.strokeStyle = THEME.traceGlow;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(end[0], end[1], 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Traveling neon data pulse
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

  // Outer rotating segmented ring
  ctx.save();
  ctx.rotate(elapsed * 0.35);
  ctx.strokeStyle = "rgba(0, 229, 255, 0.35)";
  ctx.lineWidth = 2;
  ctx.setLineDash([18, 12]);
  ctx.beginPath();
  ctx.arc(0, 0, 128, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // Inner counter-rotating ring
  ctx.save();
  ctx.rotate(-elapsed * 0.55);
  ctx.strokeStyle = "rgba(14, 165, 233, 0.5)";
  ctx.lineWidth = 1.5;
  ctx.setLineDash([8, 10]);
  ctx.beginPath();
  ctx.arc(0, 0, 104, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // Title & status readout
  ctx.shadowColor = THEME.traceGlow;
  ctx.shadowBlur = 18;
  ctx.fillStyle = THEME.textPrimary;
  ctx.font = `bold 34px ${THEME.font}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("SYSTEM RESTORE", 0, -10);

  ctx.shadowBlur = 8;
  ctx.fillStyle = THEME.textAccent;
  ctx.font = `13px ${THEME.font}`;
  ctx.fillText("CORE RECOVERY INTERFACE // READY", 0, 24);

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
