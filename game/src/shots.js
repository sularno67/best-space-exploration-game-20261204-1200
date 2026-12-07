// Starlight Drift — screenshot staging. One job: read ?shot= from the URL
// and preset a real game state for each screenshot, so every shot is a
// genuine render of the game running: title, mid-mission, and victory.
import { addLog } from './log.js';
import { chartedCount } from './world.js';

// Presets run before the first frame. They move the ship, chart worlds and
// write log entries through the game's own functions — no fake pixels.
export function applyShot(state, shot) {
  const { world, ship, log } = state;
  if (shot === 'start') {
    state.phase = 'title';
    ship.x = world.station.x + 90;
    ship.y = world.station.y + 40;
    ship.angle = -Math.PI / 2;
    addLog(log, 'Survey ship Kestrel-9 cleared for launch.', 'info');
    addLog(log, 'Seven worlds await charting. The Veil waits beyond them.', 'info');
    return;
  }
  if (shot === 'play') {
    state.phase = 'playing';
    // Mid-mission: four worlds charted, ship burning toward Thorn, fuel
    // half spent, asteroid haul already banked.
    const order = ['Ember', 'Tidepool', 'Vermilion', 'Pale'];
    for (const name of order) {
      const p = world.planets.find((pl) => pl.name === name);
      p.scanned = true;
      if (name !== 'Pale') p.harvested = true;
    }
    state.charted = chartedCount(world);
    state.credits = 1840;
    ship.fuel = 61;
    ship.x = 1980;
    ship.y = 1080;
    ship.vx = 150;
    ship.vy = -60;
    ship.angle = Math.atan2(-60, 150);
    // Autopilot burn toward Thorn keeps the engine flame lit in the shot.
    const thorn = world.planets.find((pl) => pl.name === 'Thorn');
    ship.waypoint = { x: thorn.x, y: thorn.y };
    for (const a of world.asteroids.slice(0, 5)) a.taken = true;
    state.sol = 2;
    state.solTime = 140;
    addLog(log, 'Thorn scanned: Spore Amber forests glow beneath the canopy.', 'find');
    addLog(log, 'Pale charted: Glacier Ice, +350 cr. The wind here sings.', 'find');
    addLog(log, 'Vermilion harvested: Copper Sands, +260 cr.', 'info');
    addLog(log, 'Asteroid haul banked: +210 cr of raw ore.', 'info');
    addLog(log, 'Fuel 61% — Kestrel Station is a long burn back.', 'warn');
    return;
  }
  if (shot === 'end') {
    state.phase = 'won';
    for (const p of world.planets) { p.scanned = true; p.harvested = true; }
    world.anomaly.found = true;
    state.charted = chartedCount(world);
    state.credits = 5240;
    state.sol = 3;
    state.solTime = 60;
    ship.fuel = 34;
    ship.x = world.anomaly.x - 130;
    ship.y = world.anomaly.y + 90;
    ship.vx = 40;
    ship.vy = -20;
    ship.angle = Math.atan2(-20, 40);
    addLog(log, 'THE VEIL ANOMALY charted — the survey is complete.', 'gold');
    addLog(log, 'Hollow harvested: Relic Alloy, +600 cr. Doors, indeed.', 'find');
    addLog(log, 'Thorn harvested: Spore Amber, +480 cr.', 'find');
    addLog(log, 'All seven worlds charted. Kestrel Station sends its thanks.', 'gold');
    return;
  }
}

export function readShotParam() {
  const params = new URLSearchParams(window.location.search);
  return {
    shot: params.get('shot') || null,
    seed: Number.parseInt(params.get('seed') || '7', 10) || 7,
  };
}
