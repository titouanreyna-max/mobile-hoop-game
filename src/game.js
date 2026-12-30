import {
  MAX_DRAG,
  hasScored,
  hoopSpeedForLevel,
  isBallLost,
  levelForScore,
  moveHoop,
  pointsForShot,
  shotVelocity,
  stepBall
} from "./logic.js";

const WIDTH = 540;
const HEIGHT = 960;
const GROUND_Y = 870;
const FIXED_STEP = 1 / 120;

const canvas = document.querySelector("#game");
const ctx = canvas.getContext("2d");
const scoreElement = document.querySelector("#score");
const bestElement = document.querySelector("#best");
const levelElement = document.querySelector("#level");
const livesElement = document.querySelector("#lives");
const messageElement = document.querySelector("#message");
const startOverlay = document.querySelector("#start-overlay");
const gameoverOverlay = document.querySelector("#gameover-overlay");
const finalScoreElement = document.querySelector("#final-score");
const finalBestElement = document.querySelector("#final-best");
const startButton = document.querySelector("#start-button");
const replayButton = document.querySelector("#replay-button");
const soundToggle = document.querySelector("#sound-toggle");

let state = "menu";
let score = 0;
let best = loadBest();
let lives = 3;
let combo = 0;
let level = 1;
let ball = createBall();
let hoop = createHoop();
let dragStart = null;
let dragCurrent = null;
let activePointer = null;
let touchedRim = false;
let stateTimer = 0;
let accumulator = 0;
let previousTime = performance.now();
let viewScale = 1;
let offsetX = 0;
let offsetY = 0;
let particles = [];
let audioContext = null;
let soundEnabled = true;

function createBall() {
  return { x: WIDTH / 2, y: 790, vx: 0, vy: 0, radius: 24, rotation: 0 };
}

function createHoop() {
  const direction = Math.random() < 0.5 ? -1 : 1;
  return {
    x: 140 + Math.random() * (WIDTH - 280),
    y: 350,
    width: 132,
    vx: direction * hoopSpeedForLevel(level)
  };
}

function loadBest() {
  try {
    return Number.parseInt(localStorage.getItem("hoop-rush-best") ?? "0", 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest() {
  try {
    localStorage.setItem("hoop-rush-best", String(best));
  } catch {
    return;
  }
}

function updateHud() {
  scoreElement.textContent = String(score);
  bestElement.textContent = String(best);
  levelElement.textContent = String(level);
  livesElement.textContent = String(lives);
}

function showMessage(text, kind = "") {
  messageElement.textContent = text;
  messageElement.className = `message${text ? " visible" : ""}${kind ? ` ${kind}` : ""}`;
}

function ensureAudio() {
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass) {
    return;
  }
  if (!audioContext) {
    audioContext = new AudioContextClass();
  }
  if (audioContext.state === "suspended") {
    void audioContext.resume();
  }
}

function playTone(frequency, duration, delay = 0, volume = 0.04) {
  if (!soundEnabled || !audioContext) {
    return;
  }
  const start = audioContext.currentTime + delay;
  const oscillator = audioContext.createOscillator();
  const gain = audioContext.createGain();
  oscillator.type = "sine";
  oscillator.frequency.setValueAtTime(frequency, start);
  gain.gain.setValueAtTime(volume, start);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  oscillator.connect(gain);
  gain.connect(audioContext.destination);
  oscillator.start(start);
  oscillator.stop(start + duration);
}

function playScoreSound(swish) {
  playTone(520, 0.12);
  playTone(swish ? 880 : 680, 0.18, 0.09);
}

function vibrate(duration) {
  if ("vibrate" in navigator) {
    navigator.vibrate(duration);
  }
}

function resetBall() {
  ball = createBall();
  hoop = createHoop();
  touchedRim = false;
  dragStart = null;
  dragCurrent = null;
  activePointer = null;
  state = "ready";
  showMessage("");
}

function startGame() {
  score = 0;
  lives = 3;
  combo = 0;
  level = 1;
  particles = [];
  startOverlay.classList.add("hidden");
  gameoverOverlay.classList.add("hidden");
  resetBall();
  updateHud();
}

function endGame() {
  state = "gameover";
  finalScoreElement.textContent = String(score);
  finalBestElement.textContent = String(best);
  gameoverOverlay.classList.remove("hidden");
  showMessage("");
  updateHud();
}

function createConfetti() {
  const colors = ["#ffd166", "#ff5a36", "#ffffff", "#65d6ad", "#7aa2ff"];
  for (let index = 0; index < 36; index += 1) {
    particles.push({
      x: hoop.x,
      y: hoop.y + 20,
      vx: -160 + Math.random() * 320,
      vy: -320 + Math.random() * 220,
      life: 0.8 + Math.random() * 0.5,
      color: colors[index % colors.length],
      size: 5 + Math.random() * 7
    });
  }
}

function updateParticles(dt) {
  for (const particle of particles) {
    particle.life -= dt;
    particle.vy += 500 * dt;
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
  }
  particles = particles.filter((particle) => particle.life > 0);
}

function registerScore() {
  const swish = !touchedRim;
  const earned = pointsForShot(level, combo, swish);
  score += earned;
  combo += 1;
  best = Math.max(best, score);
  saveBest();
  const nextLevel = levelForScore(score);
  const levelUp = nextLevel > level;
  level = nextLevel;
  state = "scored";
  stateTimer = 0.8;
  const suffix = swish ? " · Swish !" : "";
  showMessage(levelUp ? `+${earned} · Niveau ${level} !` : `+${earned}${suffix}`, "score");
  createConfetti();
  playScoreSound(swish);
  vibrate(35);
  updateHud();
}

function registerMiss() {
  if (state !== "flying") {
    return;
  }
  lives = Math.max(0, lives - 1);
  combo = 0;
  state = "missed";
  stateTimer = 0.8;
  if (lives === 0) {
    showMessage("Plus de ballons !", "miss");
  } else {
    showMessage(`Raté ! ${lives} restant${lives > 1 ? "s" : ""}`, "miss");
  }
  playTone(180, 0.25, 0, 0.05);
  vibrate(70);
  updateHud();
}

function collideWithRim() {
  const rimRadius = 8;
  for (const rimX of [hoop.x - hoop.width / 2, hoop.x + hoop.width / 2]) {
    const dx = ball.x - rimX;
    const dy = ball.y - hoop.y;
    const distance = Math.hypot(dx, dy);
    const minDistance = ball.radius + rimRadius;
    if (distance >= minDistance) {
      continue;
    }
    const nx = distance === 0 ? 0 : dx / distance;
    const ny = distance === 0 ? -1 : dy / distance;
    ball.x = rimX + nx * minDistance;
    ball.y = hoop.y + ny * minDistance;
    const velocityDot = ball.vx * nx + ball.vy * ny;
    if (velocityDot < 0) {
      ball.vx = (ball.vx - 1.7 * velocityDot * nx) * 0.72;
      ball.vy = (ball.vy - 1.7 * velocityDot * ny) * 0.72;
    }
    touchedRim = true;
  }
}

function update(dt) {
  updateParticles(dt);
  if (state === "menu" || state === "gameover") {
    return;
  }
  hoop = moveHoop(hoop, dt, 110, 430);
  if (state === "flying") {
    const previous = ball;
    ball = stepBall(ball, dt);
    if (hasScored(previous, ball, hoop, ball.radius)) {
      registerScore();
      return;
    }
    collideWithRim();
    if (isBallLost(ball, WIDTH, HEIGHT, GROUND_Y)) {
      registerMiss();
    }
    return;
  }
  if (state === "scored" || state === "missed") {
    stateTimer -= dt;
    if (stateTimer <= 0) {
      if (state === "missed" && lives === 0) {
        endGame();
      } else {
        resetBall();
      }
    }
  }
}

function pointerPosition(event) {
  const rect = canvas.getBoundingClientRect();
  const canvasX = (event.clientX - rect.left) * (canvas.width / rect.width);
  const canvasY = (event.clientY - rect.top) * (canvas.height / rect.height);
  return {
    x: (canvasX - offsetX) / viewScale,
    y: (canvasY - offsetY) / viewScale
  };
}

canvas.addEventListener("pointerdown", (event) => {
  if (state !== "ready") {
    return;
  }
  const position = pointerPosition(event);
  if (Math.hypot(position.x - ball.x, position.y - ball.y) > 90) {
    return;
  }
  event.preventDefault();
  ensureAudio();
  state = "aiming";
  activePointer = event.pointerId;
  dragStart = position;
  dragCurrent = position;
  canvas.setPointerCapture(event.pointerId);
});

canvas.addEventListener("pointermove", (event) => {
  if (state !== "aiming" || event.pointerId !== activePointer) {
    return;
  }
  event.preventDefault();
  dragCurrent = pointerPosition(event);
});

function releaseShot(event) {
  if (state !== "aiming" || event.pointerId !== activePointer) {
    return;
  }
  event.preventDefault();
  const position = pointerPosition(event);
  const dx = position.x - dragStart.x;
  const dy = position.y - dragStart.y;
  const distance = Math.hypot(dx, dy);
  if (canvas.hasPointerCapture(event.pointerId)) {
    canvas.releasePointerCapture(event.pointerId);
  }
  activePointer = null;
  dragStart = null;
  dragCurrent = null;
  if (distance < 25) {
    state = "ready";
    return;
  }
  const velocity = shotVelocity(dx, dy);
  ball = { ...ball, vx: velocity.x, vy: velocity.y };
  touchedRim = false;
  state = "flying";
  showMessage("");
}

canvas.addEventListener("pointerup", releaseShot);
canvas.addEventListener("pointercancel", (event) => {
  if (event.pointerId !== activePointer) {
    return;
  }
  activePointer = null;
  dragStart = null;
  dragCurrent = null;
  if (state === "aiming") {
    state = "ready";
  }
});
canvas.addEventListener("lostpointercapture", (event) => {
  if (event.pointerId === activePointer && state === "aiming") {
    activePointer = null;
    dragStart = null;
    dragCurrent = null;
    state = "ready";
  }
});
canvas.addEventListener("contextmenu", (event) => event.preventDefault());

startButton.addEventListener("click", () => {
  ensureAudio();
  startGame();
});
replayButton.addEventListener("click", () => {
  ensureAudio();
  startGame();
});
soundToggle.addEventListener("click", () => {
  soundEnabled = !soundEnabled;
  soundToggle.textContent = soundEnabled ? "🔊" : "🔇";
  soundToggle.setAttribute("aria-pressed", String(soundEnabled));
  soundToggle.setAttribute("aria-label", soundEnabled ? "Couper le son" : "Activer le son");
  if (soundEnabled) {
    ensureAudio();
  }
});

document.addEventListener("visibilitychange", () => {
  previousTime = performance.now();
  accumulator = 0;
});

function resize() {
  const rect = canvas.getBoundingClientRect();
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.max(1, Math.round(rect.width * dpr));
  canvas.height = Math.max(1, Math.round(rect.height * dpr));
  viewScale = Math.min(canvas.width / WIDTH, canvas.height / HEIGHT);
  offsetX = (canvas.width - WIDTH * viewScale) / 2;
  offsetY = (canvas.height - HEIGHT * viewScale) / 2;
}

window.addEventListener("resize", resize);
window.addEventListener("orientationchange", resize);

function drawBackground() {
  const sky = ctx.createLinearGradient(0, 0, 0, HEIGHT);
  sky.addColorStop(0, "#111a33");
  sky.addColorStop(0.65, "#31404f");
  sky.addColorStop(1, "#b86b3c");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  ctx.fillStyle = "rgb(255 255 255 / 55%)";
  for (let index = 0; index < 20; index += 1) {
    const x = (index * 97) % WIDTH;
    const y = 45 + (index % 5) * 55;
    ctx.beginPath();
    ctx.arc(x, y, 2 + (index % 2), 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = "#1d2c44";
  ctx.fillRect(0, 590, WIDTH, 120);
  for (let index = 0; index < 18; index += 1) {
    const x = 15 + index * 31;
    const y = 615 + (index % 3) * 22;
    ctx.fillStyle = index % 2 === 0 ? "#27405a" : "#392f50";
    ctx.beginPath();
    ctx.arc(x, y, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(x - 13, y + 10, 26, 35);
  }

  const court = ctx.createLinearGradient(0, 700, 0, HEIGHT);
  court.addColorStop(0, "#c77b45");
  court.addColorStop(1, "#7d412b");
  ctx.fillStyle = court;
  ctx.fillRect(0, 700, WIDTH, HEIGHT - 700);
  ctx.strokeStyle = "rgb(255 255 255 / 28%)";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(0, 760);
  ctx.lineTo(WIDTH, 760);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(WIDTH / 2, 760, 115, 0, Math.PI);
  ctx.stroke();
}

function drawHoop() {
  ctx.save();
  ctx.translate(hoop.x, hoop.y);
  ctx.fillStyle = "rgb(235 245 255 / 16%)";
  ctx.strokeStyle = "rgb(255 255 255 / 85%)";
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.rect(-90, -160, 180, 110);
  ctx.fill();
  ctx.stroke();
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.rect(-35, -105, 70, 55);
  ctx.stroke();

  ctx.strokeStyle = "rgb(255 255 255 / 72%)";
  ctx.lineWidth = 2;
  for (let index = 0; index <= 6; index += 1) {
    const x = -hoop.width / 2 + index * (hoop.width / 6);
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x * 0.35, 72);
    ctx.stroke();
  }
  for (let index = 1; index <= 4; index += 1) {
    const y = index * 14;
    const half = (hoop.width / 2) * (1 - index / 5);
    ctx.beginPath();
    ctx.moveTo(-half, y);
    ctx.lineTo(half, y);
    ctx.stroke();
  }

  ctx.strokeStyle = "#ff5a36";
  ctx.lineWidth = 9;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(-hoop.width / 2 - 8, 0);
  ctx.lineTo(hoop.width / 2 + 8, 0);
  ctx.stroke();
  ctx.restore();
}

function drawBall() {
  ctx.save();
  ctx.translate(ball.x, ball.y);
  ctx.rotate(ball.rotation);
  const gradient = ctx.createRadialGradient(-8, -10, 4, 0, 0, ball.radius);
  gradient.addColorStop(0, "#ffc06b");
  gradient.addColorStop(0.55, "#f58a3c");
  gradient.addColorStop(1, "#c95628");
  ctx.fillStyle = gradient;
  ctx.strokeStyle = "#7a3518";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, ball.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(-ball.radius, 0);
  ctx.lineTo(ball.radius, 0);
  ctx.moveTo(0, -ball.radius);
  ctx.lineTo(0, ball.radius);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(0, 0, ball.radius * 0.55, ball.radius, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function drawAim() {
  const dx = dragCurrent.x - dragStart.x;
  const dy = dragCurrent.y - dragStart.y;
  const velocity = shotVelocity(dx, dy);
  let point = { ...ball, vx: velocity.x, vy: velocity.y };
  ctx.fillStyle = "#ffffff";
  for (let index = 0; index < 36; index += 1) {
    point = stepBall(point, 0.045);
    if (index % 2 === 0) {
      ctx.globalAlpha = Math.max(0.15, 1 - index / 36);
      ctx.beginPath();
      ctx.arc(point.x, point.y, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    if (point.y > GROUND_Y || point.x < 0 || point.x > WIDTH) {
      break;
    }
  }
  ctx.globalAlpha = 1;
  const power = Math.min(Math.hypot(dx, dy) / MAX_DRAG, 1);
  ctx.fillStyle = "rgb(8 13 24 / 65%)";
  ctx.fillRect(120, 915, 300, 12);
  ctx.fillStyle = power > 0.85 ? "#ff5a36" : "#ffd166";
  ctx.fillRect(120, 915, 300 * power, 12);
}

function drawParticles() {
  for (const particle of particles) {
    ctx.globalAlpha = Math.min(1, particle.life * 2);
    ctx.fillStyle = particle.color;
    ctx.fillRect(particle.x, particle.y, particle.size, particle.size);
  }
  ctx.globalAlpha = 1;
}

function draw() {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(viewScale, 0, 0, viewScale, offsetX, offsetY);
  drawBackground();
  drawHoop();
  if (state === "aiming" && dragStart && dragCurrent) {
    drawAim();
  }
  drawBall();
  drawParticles();
}

function frame(time) {
  const elapsed = Math.min((time - previousTime) / 1000, 0.05);
  previousTime = time;
  accumulator += elapsed;
  while (accumulator >= FIXED_STEP) {
    update(FIXED_STEP);
    accumulator -= FIXED_STEP;
  }
  draw();
  requestAnimationFrame(frame);
}

updateHud();
resize();
requestAnimationFrame(frame);
