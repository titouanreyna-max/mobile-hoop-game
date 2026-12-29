export const GRAVITY = 1350;
export const SHOT_POWER = 7.5;
export const MAX_DRAG = 190;
export const MAX_LEVEL = 8;

export function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

export function shotVelocity(dx, dy, power = SHOT_POWER, maxDrag = MAX_DRAG) {
  const distance = Math.hypot(dx, dy);
  if (distance === 0) {
    return { x: 0, y: 0 };
  }
  const scale = Math.min(1, maxDrag / distance) * power;
  return { x: dx * scale, y: dy * scale };
}

export function stepBall(ball, dt, gravity = GRAVITY) {
  return {
    ...ball,
    x: ball.x + ball.vx * dt,
    y: ball.y + ball.vy * dt,
    vy: ball.vy + gravity * dt,
    rotation: ball.rotation + ball.vx * dt * 0.002
  };
}

export function hasScored(previous, current, hoop, ballRadius) {
  if (
    current.vy <= 0 ||
    previous.y >= hoop.y ||
    current.y < hoop.y ||
    current.y === previous.y
  ) {
    return false;
  }
  const ratio = (hoop.y - previous.y) / (current.y - previous.y);
  const crossingX = previous.x + (current.x - previous.x) * ratio;
  const tolerance = Math.max(0, hoop.width / 2 - ballRadius * 0.35);
  return Math.abs(crossingX - hoop.x) <= tolerance;
}

export function moveHoop(hoop, dt, minX, maxX) {
  let x = hoop.x + hoop.vx * dt;
  let vx = hoop.vx;
  if (x < minX) {
    x = minX + (minX - x);
    vx = Math.abs(vx);
  }
  if (x > maxX) {
    x = maxX - (x - maxX);
    vx = -Math.abs(vx);
  }
  return { ...hoop, x: clamp(x, minX, maxX), vx };
}

export function levelForScore(score) {
  return Math.min(MAX_LEVEL, 1 + Math.floor(Math.max(0, score) / 10));
}

export function hoopSpeedForLevel(level) {
  if (level <= 1) {
    return 0;
  }
  return Math.min(300, 110 + (level - 2) * 35);
}

export function pointsForShot(level, combo, swish) {
  const safeLevel = Math.max(1, level);
  const safeCombo = Math.max(0, combo);
  return 2 + (swish ? 1 : 0) + Math.min(safeCombo, 3) + Math.floor((safeLevel - 1) / 3);
}

export function isBallLost(ball, width, height, groundY) {
  return (
    ball.y + ball.radius >= groundY ||
    ball.y - ball.radius > height ||
    ball.x + ball.radius < 0 ||
    ball.x - ball.radius > width
  );
}
