// Starlight Drift — the Kestrel system. One job: build the map the ship
// explores: the star, the seven worlds on their orbits, the station, the
// anomaly, and the drifting asteroid fields that reward going further out.
import { WORLD, PLANETS, ANOMALY, STATION } from './config.js';
import { mulberry32, range, chance } from './random.js';

export function buildWorld(seed) {
  const rng = mulberry32(seed);
  const star = { x: WORLD.width / 2, y: WORLD.height / 2, radius: 90 };

  const planets = PLANETS.map((def) => ({
    ...def,
    // Planets sit on their orbit ring and drift slowly around the star.
    x: star.x + Math.cos(def.angle) * def.orbit,
    y: star.y + Math.sin(def.angle) * def.orbit * 0.72,
    orbitAngle: def.angle,
    orbitSpeed: 0.02 + rng() * 0.02,
    scanned: false,
    harvested: false,
    // A hidden bonus cache on some worlds: scanning finds it, docking takes it.
    cache: chance(rng, 0.45) ? Math.floor(range(rng, 80, 240)) : 0,
  }));

  // Asteroid fields: small harvestable rocks far from the lanes. Going
  // further out pays, but every burn costs fuel.
  const asteroids = [];
  for (let i = 0; i < 26; i++) {
    const edge = rng() < 0.5;
    asteroids.push({
      x: edge ? range(rng, 90, WORLD.width - 90) : range(rng, 120, 420),
      y: edge ? range(rng, 90, 260) : range(rng, 90, WORLD.height - 90),
      radius: range(rng, 7, 15),
      value: Math.floor(range(rng, 25, 90)),
      taken: false,
      spin: range(rng, 0, Math.PI * 2),
    });
  }

  // A few rich rocks cluster near the anomaly: the far trip pays extra.
  for (let i = 0; i < 4; i++) {
    asteroids.push({
      x: ANOMALY.x + range(rng, -260, 260),
      y: ANOMALY.y + range(rng, -180, 260),
      radius: range(rng, 9, 16),
      value: Math.floor(range(rng, 90, 160)),
      taken: false,
      spin: range(rng, 0, Math.PI * 2),
    });
  }
  const skyStars = [];
  for (let i = 0; i < 420; i++) {
    skyStars.push({
      x: rng() * WORLD.width,
      y: rng() * WORLD.height,
      r: range(rng, 0.6, 2.2),
      twinkle: range(rng, 0, Math.PI * 2),
      warm: rng() < 0.25,
    });
  }
  const nebulae = [];
  const nebulaColors = ['#2a1b4d', '#123a4d', '#4d1b2e', '#1b3d2a'];
  for (let i = 0; i < 7; i++) {
    nebulae.push({
      x: rng() * WORLD.width,
      y: rng() * WORLD.height,
      r: range(rng, 260, 520),
      color: nebulaColors[i % nebulaColors.length],
    });
  }

  return {
    seed,
    star,
    planets,
    asteroids,
    skyStars,
    nebulae,
    station: { ...STATION },
    anomaly: { ...ANOMALY, found: false },
  };
}

// Planets creep along their orbits; asteroids tumble in place.
export function tickWorld(world, dt) {
  for (const p of world.planets) {
    p.orbitAngle += p.orbitSpeed * dt * 0.05;
    p.x = world.star.x + Math.cos(p.orbitAngle) * p.orbit;
    p.y = world.star.y + Math.sin(p.orbitAngle) * p.orbit * 0.72;
  }
  for (const a of world.asteroids) a.spin += dt * 0.4;
}

export function chartedCount(world) {
  return world.planets.filter((p) => p.scanned).length;
}

export function allCharted(world) {
  return world.planets.every((p) => p.scanned);
}
