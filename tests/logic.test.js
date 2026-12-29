import test from "node:test";
import assert from "node:assert/strict";
import {
  hasScored,
  hoopSpeedForLevel,
  isBallLost,
  levelForScore,
  moveHoop,
  pointsForShot,
  shotVelocity,
  stepBall
} from "../src/logic.js";

test("shotVelocity conserve la direction et limite la puissance", () => {
  const velocity = shotVelocity(300, 0, 10, 100);
  assert.ok(Math.abs(velocity.x - 1000) < 1e-10);
  assert.equal(velocity.y, 0);
  assert.deepEqual(shotVelocity(0, 0), { x: 0, y: 0 });
});

test("stepBall applique le déplacement, la gravité et la rotation", () => {
  const ball = { x: 10, y: 20, vx: 100, vy: -50, rotation: 0 };
  const next = stepBall(ball, 0.1, 1000);
  assert.equal(next.x, 20);
  assert.equal(next.y, 15);
  assert.equal(next.vy, 50);
  assert.ok(Math.abs(next.rotation - 0.02) < 1e-10);
});

test("hasScored détecte un passage descendant dans le panier", () => {
  const previous = { x: 90, y: 90 };
  const current = { x: 110, y: 110, vy: 100 };
  const hoop = { x: 100, y: 100, width: 120 };
  assert.equal(hasScored(previous, current, hoop, 20), true);
});

test("hasScored interpole la position au niveau du cercle", () => {
  const previous = { x: 0, y: 0 };
  const current = { x: 100, y: 100, vy: 100 };
  const hoop = { x: 50, y: 50, width: 20 };
  assert.equal(hasScored(previous, current, hoop, 10), true);
});

test("hasScored refuse les tirs montants et les tirs à côté", () => {
  const hoop = { x: 100, y: 100, width: 100 };
  assert.equal(hasScored({ x: 100, y: 110 }, { x: 100, y: 90, vy: -100 }, hoop, 20), false);
  assert.equal(hasScored({ x: 200, y: 90 }, { x: 200, y: 110, vy: 100 }, hoop, 20), false);
});

test("moveHoop rebondit sur les limites", () => {
  const hoop = { x: 95, y: 300, vx: 100 };
  const next = moveHoop(hoop, 0.1, 50, 100);
  assert.equal(next.x, 95);
  assert.equal(next.vx, -100);
});

test("levelForScore progression et plafonne les niveaux", () => {
  assert.equal(levelForScore(0), 1);
  assert.equal(levelForScore(9), 1);
  assert.equal(levelForScore(10), 2);
  assert.equal(levelForScore(1000), 8);
});

test("hoopSpeedForLevel garde le premier panier fixe", () => {
  assert.equal(hoopSpeedForLevel(1), 0);
  assert.equal(hoopSpeedForLevel(2), 110);
  assert.equal(hoopSpeedForLevel(8), 300);
});

test("pointsForShot récompense les swishs, les combos et les niveaux", () => {
  assert.equal(pointsForShot(1, 0, false), 2);
  assert.equal(pointsForShot(1, 0, true), 3);
  assert.equal(pointsForShot(1, 2, true), 5);
  assert.equal(pointsForShot(4, 0, false), 3);
});

test("isBallLost détecte le sol et les sorties d’écran", () => {
  const ball = { x: 100, y: 100, radius: 20 };
  assert.equal(isBallLost(ball, 540, 960, 870), false);
  assert.equal(isBallLost({ ...ball, y: 860 }, 540, 960, 870), true);
  assert.equal(isBallLost({ ...ball, x: -30 }, 540, 960, 870), true);
});
