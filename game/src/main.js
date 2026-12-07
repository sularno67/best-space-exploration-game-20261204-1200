// Starlight Drift — the game loop and rules. One job: own the state,
// run the frame, and decide what scan, dock, harvest, rescue and victory
// mean. Rendering, physics, input and sound live in their own files.
import { WORLD, SHIP, TIME, ECONOMY } from './config.js';
import { buildWorld, tickWorld, chartedCount, allCharted } from './world.js';
import { createShip, thrust, updateShip, distanceTo } from './ship.js';
import { createInput, thrustDirection, consumePress } from './input.js';
import { createLog, addLog } from './log.js';
import { createAudio, playScan, playHarvest, playDock, playAlarm, playWin, playCourseSet, toggleMute } from './audio.js';
import { createCamera, followCamera, render, renderHud, showToast, showOverlay } from './render.js';
import { applyShot, readShotParam } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

function newGame(seed) {
  const world = buildWorld(seed);
  const ship = createShip(world.station.x + 90, world.station.y + 40);
  return {
    world,
    ship,
    log: createLog(),
    audio: createAudio(),
    camera: createCamera(canvas.width, canvas.height),
    credits: 0,
    sol: TIME.startSol,
    solTime: 0,
    solLength: TIME.secondsPerSol,
    charted: 0,
    phase: 'title',   // title | playing | won
    time: 0,
    warnedLowFuel: false,
  };
}

const { shot, seed } = readShotParam();
let state = newGame(seed);
const input = createInput(canvas);
if (shot) applyShot(state, shot);
else {
  addLog(state.log, 'Survey ship Kestrel-9 cleared for launch.', 'info');
  addLog(state.log, 'Seven worlds await charting. The Veil waits beyond them.', 'info');
}
updateOverlay();

function updateOverlay() {
  if (state.phase === 'title') {
    showOverlay(`<div class="panel">
      <h1>STARLIGHT DRIFT</h1>
      <p>A deep-space survey of the Kestrel system. Fly the survey ship
      <b>Kestrel-9</b>, chart seven unmapped worlds, harvest what they hold,
      and reach the Veil Anomaly — but every burn costs fuel, and the only
      refuel is back at Kestrel Station.</p>
      <p class="keys">WASD / arrows — thrust &nbsp;·&nbsp; Click — set course<br>
      E — scan / dock &nbsp;·&nbsp; R — restart &nbsp;·&nbsp; M — mute</p>
      <p class="big">Press any key or click to launch</p>
    </div>`);
  } else if (state.phase === 'won') {
    showOverlay(`<div class="panel">
      <h2>MISSION COMPLETE</h2>
      <p class="big">The Veil Anomaly is charted.</p>
      <p>All seven worlds surveyed in ${state.sol} sols.<br>
      Final haul: <b>${state.credits} credits</b> · Fuel remaining ${Math.round(state.ship.fuel)}%.</p>
      <p class="keys">Press R to fly the survey again</p>
    </div>`);
  } else {
    showOverlay('');
  }
}

function nearestPlanet() {
  let best = null;
  let bestD = Infinity;
  for (const p of state.world.planets) {
    const d = distanceTo(state.ship, p);
    if (d < bestD) { bestD = d; best = p; }
  }
  return { planet: best, dist: bestD };
}

function nearestAsteroid() {
  let best = null;
  let bestD = Infinity;
  for (const a of state.world.asteroids) {
    if (a.taken) continue;
    const d = distanceTo(state.ship, a);
    if (d < bestD) { bestD = d; best = a; }
  }
  return { asteroid: best, dist: bestD };
}

// E does the context action: scan a nearby world, harvest it, scoop an
// asteroid, or dock at the station to refuel.
function doInteract() {
  const { world, ship, log, audio } = state;
  const stationD = distanceTo(ship, world.station);
  if (stationD < SHIP.dockRange + 40) {
    ship.docked = true;
    playDock(audio);
    addLog(log, 'Docked at Kestrel Station — refuelling.', 'info');
    showToast('Docked — refuelling… (thrust to undock)');
    return;
  }
  const { planet, dist } = nearestPlanet();
  if (planet && dist < SHIP.scanRange) {
    if (!planet.scanned) {
      planet.scanned = true;
      state.credits += ECONOMY.scanBonus;
      state.charted = chartedCount(world);
      playScan(audio);
      addLog(log, `${planet.name} charted: ${planet.blurb} (+${ECONOMY.scanBonus} cr)`, 'find');
      showToast(`${planet.name} charted — ${planet.resource} detected`);
      if (planet.cache > 0) {
        addLog(log, `Scan found a hidden cache on ${planet.name}: +${planet.cache} cr when harvested.`, 'gold');
      }
      if (allCharted(world)) {
        addLog(log, 'All seven worlds charted. The Veil Anomaly is open — north-east, far out.', 'gold');
        showToast('All worlds charted — reach the Veil Anomaly!');
      }
    } else if (!planet.harvested && dist < SHIP.dockRange + 40) {
      planet.harvested = true;
      const haul = planet.yield + planet.cache;
      state.credits += haul;
      playHarvest(audio);
      addLog(log, `${planet.name} harvested: ${planet.resource}, +${haul} cr.`, 'info');
      showToast(`Harvested ${planet.resource} — +${haul} cr`);
    } else if (!planet.harvested) {
      showToast(`Fly closer to ${planet.name} to harvest (within ${SHIP.dockRange + 40}px)`);
    } else {
      showToast(`${planet.name} is fully harvested.`);
    }
    return;
  }
  const { asteroid, dist: aDist } = nearestAsteroid();
  if (asteroid && aDist < SHIP.dockRange) {
    asteroid.taken = true;
    state.credits += asteroid.value;
    playHarvest(audio);
    addLog(log, `Asteroid scooped: raw ore +${asteroid.value} cr.`, 'info');
    showToast(`Asteroid scooped — +${asteroid.value} cr`);
    return;
  }
  showToast('Nothing in range — fly to a world and press E to scan');
}

function checkAnomaly() {
  const { world, ship } = state;
  if (world.anomaly.found || state.phase !== 'playing') return;
  if (!allCharted(world)) return;
  if (distanceTo(ship, world.anomaly) < SHIP.scanRange) {
    world.anomaly.found = true;
    state.credits += ECONOMY.anomalyBonus;
    state.phase = 'won';
    playWin(state.audio);
    addLog(state.log, `THE VEIL ANOMALY charted — the survey is complete. (+${ECONOMY.anomalyBonus} cr)`, 'gold');
    updateOverlay();
  }
}

function checkFuel() {
  const { ship, log, audio } = state;
  if (ship.fuel < 25 && !state.warnedLowFuel) {
    state.warnedLowFuel = true;
    playAlarm(audio);
    addLog(log, 'WARNING: fuel below 25%. Kestrel Station refuels — if you can get there.', 'warn');
    showToast('Low fuel! Return to Kestrel Station');
  }
  if (ship.fuel >= 25) state.warnedLowFuel = false;
  // Stranded: the tug tows you back to the station for a fee.
  if (ship.stranded && state.phase === 'playing') {
    state.credits = Math.max(0, state.credits - ECONOMY.rescueCost);
    ship.x = state.world.station.x + 90;
    ship.y = state.world.station.y + 40;
    ship.vx = 0;
    ship.vy = 0;
    ship.fuel = ECONOMY.rescueFuel;
    ship.waypoint = null;
    addLog(log, `Out of fuel — the station tug towed you home. (−${ECONOMY.rescueCost} cr)`, 'warn');
    showToast(`Rescued by the tug — −${ECONOMY.rescueCost} cr`);
  }
}

function restart() {
  state = newGame(seed);
  if (shot) applyShot(state, shot);
  else {
    addLog(state.log, 'Survey ship Kestrel-9 cleared for launch.', 'info');
    addLog(state.log, 'Seven worlds await charting. The Veil waits beyond them.', 'info');
  }
  updateOverlay();
}

function frame(now) {
  const dt = Math.min(0.05, (now - (frame.last || now)) / 1000);
  frame.last = now;
  state.time += dt;

  // Title screen: any key or click launches.
  if (state.phase === 'title') {
    if (input.pressed.size > 0 || input.mouse.clicked) {
      state.phase = 'playing';
      input.pressed.clear();
      input.mouse.clicked = false;
      updateOverlay();
      addLog(state.log, 'Launch confirmed. Survey begins — Sol 1.', 'info');
    }
  } else {
    // Clock: sols pass as you fly.
    state.solTime += dt;
    if (state.solTime >= state.solLength) {
      state.solTime -= state.solLength;
      state.sol += 1;
      addLog(state.log, `Sol ${state.sol} begins. The survey continues.`, 'info');
    }
    tickWorld(state.world, dt);
    // Chart count is derived from the world every frame, so scripted
    // states (screenshots) and live play can never disagree with the HUD.
    state.charted = chartedCount(state.world);

    // Mouse click sets an autopilot waypoint (world coordinates).
    if (input.mouse.clicked) {
      input.mouse.clicked = false;
      if (state.phase === 'playing') {
        state.ship.waypoint = {
          x: input.mouse.x + state.camera.x,
          y: input.mouse.y + state.camera.y,
        };
        state.ship.docked = false;
        playCourseSet(state.audio);
      }
    }
    // Escape cancels the autopilot course.
    if (consumePress(input, 'Escape')) {
      state.ship.waypoint = null;
      showToast('Course cancelled');
    }
    // Keyboard thrust cancels the autopilot and undocks.
    const dir = thrustDirection(input);
    if (dir !== null) {
      state.ship.waypoint = null;
      state.ship.docked = false;
      thrust(state.ship, dir, dt);
    }
    updateShip(state.ship, dt);

    if (consumePress(input, 'KeyE') || consumePress(input, 'Space')) doInteract();
    if (consumePress(input, 'KeyR')) restart();
    if (consumePress(input, 'KeyM')) {
      const muted = toggleMute(state.audio);
      showToast(muted ? 'Sound muted' : 'Sound on');
    }
    checkAnomaly();
    checkFuel();
  }

  followCamera(state.camera, state.ship, WORLD.width, WORLD.height);
  render(ctx, state, state.time);
  renderHud(state);
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
