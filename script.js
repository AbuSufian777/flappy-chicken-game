// Flappy Chicken — a Flappy Bird-style game with a chicken!
// Press Space, click, or tap to flap and dodge the pipes.

const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");
const scoreDisplay = document.getElementById("scoreDisplay");
const bestDisplay = document.getElementById("bestDisplay");

const WIDTH = canvas.width;   // 400
const HEIGHT = canvas.height; // 600
const GROUND_HEIGHT = 70;

let gameState = "ready"; // "ready", "playing", or "over"
let frame = 0;
let score = 0;
let bestScore = Number(localStorage.getItem("flappy_chicken_best")) || 0;
let groundOffset = 0;

const chicken = {
  x: 80,
  y: 300,
  radius: 18,
  velocity: 0,
};

const GRAVITY = 0.5;
const FLAP = -9;

let pipes = [];
const PIPE_WIDTH = 70;
const PIPE_GAP = 150;
const PIPE_SPEED = 3;

let clouds = [
  { x: 60, y: 70, size: 28 },
  { x: 220, y: 110, size: 36 },
  { x: 340, y: 50, size: 24 },
];

bestDisplay.textContent = bestScore;

function resetGame() {
  chicken.y = 300;
  chicken.velocity = 0;
  pipes = [];
  score = 0;
  frame = 0;
  scoreDisplay.textContent = score;
}

function flap() {
  if (gameState === "ready") {
    gameState = "playing";
    chicken.velocity = FLAP;
  } else if (gameState === "playing") {
    chicken.velocity = FLAP;
  } else if (gameState === "over") {
    resetGame();
    gameState = "playing";
    chicken.velocity = FLAP;
  }
}

function spawnPipe() {
  const minTop = 60;
  const maxTop = HEIGHT - GROUND_HEIGHT - PIPE_GAP - 60;
  const topHeight = Math.floor(Math.random() * (maxTop - minTop + 1)) + minTop;
  pipes.push({ x: WIDTH, topHeight: topHeight, passed: false });
}

function update() {
  frame++;

  // Clouds always drift slowly.
  clouds.forEach(function (cloud) {
    cloud.x -= 0.6;
    if (cloud.x < -60) {
      cloud.x = WIDTH + 40;
      cloud.y = 40 + Math.random() * 110;
    }
  });

  if (gameState === "ready") {
    // Gentle bobbing on the start screen.
    chicken.y = 300 + Math.sin(frame / 18) * 10;
    groundOffset = (groundOffset + 1) % 40;
    return;
  }

  if (gameState !== "playing") {
    return;
  }

  // Chicken physics.
  chicken.velocity += GRAVITY;
  chicken.y += chicken.velocity;

  // Scrolling ground.
  groundOffset = (groundOffset + PIPE_SPEED) % 40;

  // Spawn a new pipe about every 90 frames.
  if (frame % 90 === 0) {
    spawnPipe();
  }

  // Move pipes, score, and check collisions.
  pipes.forEach(function (pipe) {
    pipe.x -= PIPE_SPEED;

    if (!pipe.passed && pipe.x + PIPE_WIDTH < chicken.x) {
      pipe.passed = true;
      score++;
      scoreDisplay.textContent = score;
    }

    const hitsPipeX =
      chicken.x + chicken.radius > pipe.x &&
      chicken.x - chicken.radius < pipe.x + PIPE_WIDTH;
    const hitsTopPipe = chicken.y - chicken.radius < pipe.topHeight;
    const hitsBottomPipe =
      chicken.y + chicken.radius > pipe.topHeight + PIPE_GAP;

    if (hitsPipeX && (hitsTopPipe || hitsBottomPipe)) {
      gameOver();
    }
  });

  pipes = pipes.filter(function (pipe) {
    return pipe.x + PIPE_WIDTH > -10;
  });

  // Ground and ceiling collision.
  if (chicken.y + chicken.radius >= HEIGHT - GROUND_HEIGHT) {
    chicken.y = HEIGHT - GROUND_HEIGHT - chicken.radius;
    gameOver();
  }
  if (chicken.y - chicken.radius <= 0) {
    chicken.y = chicken.radius;
    chicken.velocity = 0;
  }
}

function gameOver() {
  if (gameState !== "playing") return;
  gameState = "over";
  if (score > bestScore) {
    bestScore = score;
    localStorage.setItem("flappy_chicken_best", bestScore);
    bestDisplay.textContent = bestScore;
  }
}

function drawCloud(cloud) {
  ctx.fillStyle = "rgba(255, 255, 255, 0.92)";
  ctx.beginPath();
  ctx.arc(cloud.x, cloud.y, cloud.size * 0.55, 0, Math.PI * 2);
  ctx.arc(cloud.x + cloud.size * 0.55, cloud.y + 4, cloud.size * 0.42, 0, Math.PI * 2);
  ctx.arc(cloud.x - cloud.size * 0.55, cloud.y + 5, cloud.size * 0.4, 0, Math.PI * 2);
  ctx.fill();
}

function drawPipe(pipe) {
  const bottomY = pipe.topHeight + PIPE_GAP;
  const bottomHeight = HEIGHT - GROUND_HEIGHT - bottomY;

  ctx.fillStyle = "#22c55e";
  ctx.strokeStyle = "#15803d";
  ctx.lineWidth = 3;

  // Top pipe.
  ctx.fillRect(pipe.x, 0, PIPE_WIDTH, pipe.topHeight);
  ctx.strokeRect(pipe.x, -3, PIPE_WIDTH, pipe.topHeight + 3);
  ctx.fillRect(pipe.x - 4, pipe.topHeight - 26, PIPE_WIDTH + 8, 26);
  ctx.strokeRect(pipe.x - 4, pipe.topHeight - 26, PIPE_WIDTH + 8, 26);

  // Bottom pipe.
  ctx.fillRect(pipe.x, bottomY, PIPE_WIDTH, bottomHeight);
  ctx.strokeRect(pipe.x, bottomY, PIPE_WIDTH, bottomHeight + 3);
  ctx.fillRect(pipe.x - 4, bottomY, PIPE_WIDTH + 8, 26);
  ctx.strokeRect(pipe.x - 4, bottomY, PIPE_WIDTH + 8, 26);
}

function drawGround() {
  const groundY = HEIGHT - GROUND_HEIGHT;
  ctx.fillStyle = "#fde68a";
  ctx.fillRect(0, groundY, WIDTH, GROUND_HEIGHT);
  ctx.fillStyle = "#4ade80";
  ctx.fillRect(0, groundY, WIDTH, 16);

  // Scrolling stripes on the grass.
  ctx.fillStyle = "#22c55e";
  for (let x = -groundOffset; x < WIDTH; x += 40) {
    ctx.fillRect(x, groundY, 20, 16);
  }
}

function drawChicken() {
  const x = chicken.x;
  const y = chicken.y;
  const r = chicken.radius;

  // Tilt slightly based on velocity.
  const tilt = Math.max(-0.35, Math.min(0.6, chicken.velocity / 18));

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);

  // Tail feathers.
  ctx.fillStyle = "#facc15";
  ctx.beginPath();
  ctx.moveTo(-r + 2, -4);
  ctx.lineTo(-r - 11, -12);
  ctx.lineTo(-r - 8, 2);
  ctx.closePath();
  ctx.fill();

  // Body.
  ctx.fillStyle = "#fff7d6";
  ctx.strokeStyle = "#eab308";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Wing (flaps up and down with the frame counter).
  const wingOffset = Math.sin(frame / 5) * 5;
  ctx.fillStyle = "#fde047";
  ctx.beginPath();
  ctx.ellipse(-5, 4 + wingOffset * 0.35, 11, 7, -0.5 + wingOffset * 0.04, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Red comb.
  ctx.fillStyle = "#ef4444";
  ctx.beginPath();
  ctx.arc(-4, -r + 1, 6, 0, Math.PI * 2);
  ctx.arc(4, -r - 2, 7, 0, Math.PI * 2);
  ctx.arc(11, -r + 2, 5, 0, Math.PI * 2);
  ctx.fill();

  // Orange beak.
  ctx.fillStyle = "#f97316";
  ctx.beginPath();
  ctx.moveTo(r - 4, -3);
  ctx.lineTo(r + 10, 2);
  ctx.lineTo(r - 4, 7);
  ctx.closePath();
  ctx.fill();

  // Eye.
  ctx.fillStyle = "#111827";
  ctx.beginPath();
  ctx.arc(8, -6, 3.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.arc(9.2, -7.2, 1.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawText(text, y, size, color) {
  ctx.fillStyle = color || "#ffffff";
  ctx.font = "bold " + size + "px 'Segoe UI', Arial, sans-serif";
  ctx.textAlign = "center";
  ctx.strokeStyle = "rgba(15, 23, 42, 0.45)";
  ctx.lineWidth = 4;
  ctx.strokeText(text, WIDTH / 2, y);
  ctx.fillText(text, WIDTH / 2, y);
}

function draw() {
  // Sky.
  const sky = ctx.createLinearGradient(0, 0, 0, HEIGHT);
  sky.addColorStop(0, "#7ec8e3");
  sky.addColorStop(1, "#e0f7ff");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  clouds.forEach(drawCloud);
  pipes.forEach(drawPipe);
  drawGround();
  drawChicken();

  if (gameState === "playing") {
    drawText(String(score), 76, 52);
  }

  if (gameState === "ready") {
    drawText("🐔 Flappy Chicken", 170, 36);
    drawText("Click or press Space to start", 215, 19);
  }

  if (gameState === "over") {
    ctx.fillStyle = "rgba(15, 23, 42, 0.35)";
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    drawText("Game Over!", 210, 42);
    drawText("Score: " + score, 262, 26);
    drawText("Best: " + bestScore, 300, 24);
    drawText("Click or press Space to restart", 352, 18);
  }
}

function gameLoop() {
  update();
  draw();
  requestAnimationFrame(gameLoop);
}

// ---------- Input ----------

document.addEventListener("keydown", function (event) {
  if (event.code === "Space") {
    event.preventDefault();
    if (!event.repeat) {
      flap();
    }
  }
});

canvas.addEventListener("click", flap);

canvas.addEventListener("touchstart", function (event) {
  event.preventDefault();
  flap();
}, { passive: false });

resetGame();
gameLoop();
