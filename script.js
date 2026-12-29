const canvas = document.getElementById("game-canvas");
const ctx = canvas.getContext("2d");

const GAME_WIDTH = canvas.width;
const GAME_HEIGHT = canvas.height;

const input = {
  keys: new Set(),
};

window.addEventListener("keydown", (event) => {
  input.keys.add(event.code);
});

window.addEventListener("keyup", (event) => {
  input.keys.delete(event.code);
});

let lastTimestamp = 0;

function update(dt) {
  // Update game state here
}

function render() {
  ctx.fillStyle = "#0b1120";
  ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

  ctx.fillStyle = "#38bdf8";
  ctx.font = "bold 36px monospace";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("SYSTEM RESTORE", GAME_WIDTH / 2, GAME_HEIGHT / 2 - 16);

  ctx.fillStyle = "#94a3b8";
  ctx.font = "16px monospace";
  ctx.fillText("HTML5 Canvas Ready", GAME_WIDTH / 2, GAME_HEIGHT / 2 + 24);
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
