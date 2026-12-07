// Starlight Drift — the survey ship. One job: thrust, drift, fuel and
// docking. No rendering here, only motion and resources.
import { SHIP } from './config.js';

export function createShip(x, y) {
  return {
    x, y,
    vx: 0, vy: 0,
    angle: -Math.PI / 2,   // nose points up at launch
    fuel: SHIP.fuelMax,
    thrusting: false,
    docked: false,
    stranded: false,
    // Click-to-fly autopilot: a waypoint the ship burns toward on its own.
    waypoint: null,
  };
}

// Apply thrust in `angle` direction for dt seconds; returns fuel burned.
export function thrust(ship, angle, dt) {
  if (ship.fuel <= 0 || ship.docked) return 0;
  const burn = SHIP.fuelBurn * dt;
  ship.fuel = Math.max(0, ship.fuel - burn);
  ship.vx += Math.cos(angle) * SHIP.thrust * dt;
  ship.vy += Math.sin(angle) * SHIP.thrust * dt;
  ship.angle = angle;
  ship.thrusting = true;
  return burn;
}

export function updateShip(ship, dt) {
  ship.thrusting = false;
  if (ship.docked) {
    ship.vx = 0;
    ship.vy = 0;
    ship.fuel = Math.min(SHIP.fuelMax, ship.fuel + SHIP.refuelRate * dt);
    return;
  }
  // Autopilot: burn toward the waypoint, cut thrust inside the dead zone.
  // An empty tank cancels the course: a stranded ship drifts, it does not burn.
  if (ship.fuel <= 0) ship.waypoint = null;
  if (ship.waypoint) {
    const dx = ship.waypoint.x - ship.x;
    const dy = ship.waypoint.y - ship.y;
    const dist = Math.hypot(dx, dy);
    const speed = Math.hypot(ship.vx, ship.vy);
    if (dist < 26 || (dist < 120 && speed < 40)) {
      ship.waypoint = null;
    } else {
      thrust(ship, Math.atan2(dy, dx), dt);
    }
  }
  // Life support always sips fuel; drag bleeds speed into drift.
  ship.fuel = Math.max(0, ship.fuel - SHIP.fuelIdle * dt);
  const damp = Math.exp(-SHIP.drag * dt);
  ship.vx *= damp;
  ship.vy *= damp;
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > SHIP.maxSpeed) {
    ship.vx = (ship.vx / speed) * SHIP.maxSpeed;
    ship.vy = (ship.vy / speed) * SHIP.maxSpeed;
  }
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  // The system edge pushes you back: space is big, the map is not.
  if (ship.x < 30) { ship.x = 30; ship.vx = Math.abs(ship.vx) * 0.4; }
  if (ship.x > 2770) { ship.x = 2770; ship.vx = -Math.abs(ship.vx) * 0.4; }
  if (ship.y < 30) { ship.y = 30; ship.vy = Math.abs(ship.vy) * 0.4; }
  if (ship.y > 1870) { ship.y = 1870; ship.vy = -Math.abs(ship.vy) * 0.4; }
  ship.stranded = ship.fuel <= 0 && speed < 12;
}

export function distanceTo(ship, target) {
  return Math.hypot(target.x - ship.x, target.y - ship.y);
}
