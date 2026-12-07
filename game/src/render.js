// Starlight Drift — rendering. One job: draw everything the player sees
// on the canvas: sky, star, orbits, worlds, station, anomaly, asteroids,
// the ship, and the scan/dock prompts. The HUD and log live in the DOM.
import { SHIP } from './config.js';

export function createCamera(viewW, viewH) {
  return { x: 0, y: 0, viewW, viewH };
}

export function followCamera(camera, ship, worldW, worldH) {
  camera.x = Math.max(0, Math.min(worldW - camera.viewW, ship.x - camera.viewW / 2));
  camera.y = Math.max(0, Math.min(worldH - camera.viewH, ship.y - camera.viewH / 2));
}

function drawNebulae(ctx, world, cam) {
  for (const n of world.nebulae) {
    const g = ctx.createRadialGradient(n.x - cam.x, n.y - cam.y, 0, n.x - cam.x, n.y - cam.y, n.r);
    g.addColorStop(0, n.color);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = 0.5;
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(n.x - cam.x, n.y - cam.y, n.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawSkyStars(ctx, world, cam, time) {
  for (const s of world.skyStars) {
    const a = 0.45 + 0.4 * Math.sin(time * 1.4 + s.twinkle);
    ctx.globalAlpha = a;
    ctx.fillStyle = s.warm ? '#ffd9a0' : '#cfe4ff';
    ctx.beginPath();
    ctx.arc(s.x - cam.x, s.y - cam.y, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawStar(ctx, star, cam, time) {
  const sx = star.x - cam.x;
  const sy = star.y - cam.y;
  const pulse = 1 + 0.03 * Math.sin(time * 2);
  const glow = ctx.createRadialGradient(sx, sy, 0, sx, sy, star.radius * 3.2);
  glow.addColorStop(0, 'rgba(255, 214, 120, 0.85)');
  glow.addColorStop(0.35, 'rgba(255, 150, 60, 0.28)');
  glow.addColorStop(1, 'rgba(255, 150, 60, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(sx, sy, star.radius * 3.2, 0, Math.PI * 2);
  ctx.fill();
  const core = ctx.createRadialGradient(sx, sy, 0, sx, sy, star.radius * pulse);
  core.addColorStop(0, '#fff6d8');
  core.addColorStop(0.6, '#ffc85e');
  core.addColorStop(1, '#e07b2a');
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.arc(sx, sy, star.radius * pulse, 0, Math.PI * 2);
  ctx.fill();
}

function drawPlanet(ctx, p, cam, time) {
  const x = p.x - cam.x;
  const y = p.y - cam.y;
  // Orbit ring is drawn by render(); here only the body is drawn.
  // Body: lit side toward the star, dark side away.
  const g = ctx.createRadialGradient(x - p.radius * 0.4, y - p.radius * 0.4, p.radius * 0.2, x, y, p.radius);
  g.addColorStop(0, lighten(p.color));
  g.addColorStop(0.55, p.color);
  g.addColorStop(1, '#0a0d18');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, p.radius, 0, Math.PI * 2);
  ctx.fill();
  // Surface bands.
  ctx.globalAlpha = 0.25;
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  for (let i = -1; i <= 1; i++) {
    ctx.beginPath();
    ctx.arc(x, y + i * p.radius * 0.35, p.radius * 0.82, Math.PI * 0.15, Math.PI * 0.85);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  // Gossamer wears a ring.
  if (p.name === 'Gossamer') {
    ctx.strokeStyle = 'rgba(200, 170, 240, 0.55)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(x, y, p.radius * 1.7, p.radius * 0.45, -0.4, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Status ring: amber when unscanned, green when charted.
  ctx.strokeStyle = p.scanned ? 'rgba(110, 231, 140, 0.9)' : 'rgba(255, 196, 66, 0.85)';
  ctx.lineWidth = 2;
  ctx.setLineDash([6, 5]);
  ctx.beginPath();
  ctx.arc(x, y, p.radius + 9, time * 0.4, time * 0.4 + Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  // Label.
  ctx.fillStyle = '#e8eefc';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(p.name.toUpperCase(), x, y - p.radius - 18);
  ctx.font = '11px system-ui, sans-serif';
  ctx.fillStyle = p.scanned ? '#8fe6a8' : '#9fb2d8';
  ctx.fillText(p.scanned ? `✓ ${p.resource}` : 'UNSCANNED', x, y + p.radius + 20);
}

function lighten(hex) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.min(255, ((n >> 16) & 255) + 70);
  const g = Math.min(255, ((n >> 8) & 255) + 70);
  const b = Math.min(255, (n & 255) + 70);
  return `rgb(${r},${g},${b})`;
}

function drawStation(ctx, station, cam, time) {
  const x = station.x - cam.x;
  const y = station.y - cam.y;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(time * 0.25);
  ctx.strokeStyle = '#9fd8ff';
  ctx.lineWidth = 3;
  ctx.strokeRect(-18, -18, 36, 36);
  ctx.rotate(Math.PI / 4);
  ctx.strokeRect(-13, -13, 26, 26);
  ctx.restore();
  ctx.fillStyle = '#cfeaff';
  ctx.beginPath();
  ctx.arc(x, y, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8eefc';
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('KESTREL STATION · REFUEL', x, y - 32);
}

function drawAnomaly(ctx, anomaly, cam, time) {
  const x = anomaly.x - cam.x;
  const y = anomaly.y - cam.y;
  const swirl = ctx.createRadialGradient(x, y, 0, x, y, anomaly.radius * 1.6);
  swirl.addColorStop(0, 'rgba(190, 120, 255, 0.5)');
  swirl.addColorStop(0.6, 'rgba(90, 40, 160, 0.25)');
  swirl.addColorStop(1, 'rgba(90, 40, 160, 0)');
  ctx.fillStyle = swirl;
  ctx.beginPath();
  ctx.arc(x, y, anomaly.radius * 1.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = anomaly.found ? '#8fe6a8' : '#c9a0ff';
  ctx.lineWidth = 2;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.arc(x, y, anomaly.radius * (0.4 + i * 0.28), time * (0.6 + i * 0.2), time * (0.6 + i * 0.2) + Math.PI * 1.5);
    ctx.stroke();
  }
  ctx.fillStyle = '#e6d4ff';
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(anomaly.found ? '✓ VEIL ANOMALY' : '? THE VEIL ANOMALY', x, y - anomaly.radius - 16);
}

function drawAsteroids(ctx, world, cam) {
  ctx.fillStyle = '#8d97a8';
  for (const a of world.asteroids) {
    if (a.taken) continue;
    const x = a.x - cam.x;
    const y = a.y - cam.y;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(a.spin);
    ctx.beginPath();
    ctx.moveTo(-a.radius, -a.radius * 0.4);
    ctx.lineTo(0, -a.radius);
    ctx.lineTo(a.radius, -a.radius * 0.3);
    ctx.lineTo(a.radius * 0.7, a.radius * 0.8);
    ctx.lineTo(-a.radius * 0.6, a.radius * 0.7);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

function drawShip(ctx, ship, cam, time) {
  const x = ship.x - cam.x;
  const y = ship.y - cam.y;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ship.angle + Math.PI / 2);
  // Engine flame while thrusting.
  if (ship.thrusting) {
    const flick = 14 + Math.sin(time * 40) * 5;
    const flame = ctx.createLinearGradient(0, 10, 0, 10 + flick + 14);
    flame.addColorStop(0, 'rgba(255, 220, 120, 0.95)');
    flame.addColorStop(1, 'rgba(255, 90, 40, 0)');
    ctx.fillStyle = flame;
    ctx.beginPath();
    ctx.moveTo(-6, 10);
    ctx.lineTo(0, 10 + flick + 14);
    ctx.lineTo(6, 10);
    ctx.closePath();
    ctx.fill();
  }
  // Hull: a dart silhouette you know at a glance.
  ctx.fillStyle = '#dfe8ff';
  ctx.strokeStyle = '#5f7fb8';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(0, -18);
  ctx.lineTo(11, 12);
  ctx.lineTo(4, 8);
  ctx.lineTo(0, 12);
  ctx.lineTo(-4, 8);
  ctx.lineTo(-11, 12);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#57c8ff';
  ctx.beginPath();
  ctx.arc(0, -4, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // Autopilot waypoint marker.
  if (ship.waypoint) {
    const wx = ship.waypoint.x - cam.x;
    const wy = ship.waypoint.y - cam.y;
    ctx.strokeStyle = 'rgba(120, 220, 255, 0.8)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(wx, wy, 10 + Math.sin(time * 5) * 2, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(wx - 14, wy);
    ctx.lineTo(wx + 14, wy);
    ctx.moveTo(wx, wy - 14);
    ctx.lineTo(wx, wy + 14);
    ctx.stroke();
  }
}

function drawScanRing(ctx, ship, cam, time) {
  const x = ship.x - cam.x;
  const y = ship.y - cam.y;
  ctx.strokeStyle = 'rgba(120, 220, 255, 0.35)';
  ctx.lineWidth = 1.5;
  ctx.setLineDash([4, 8]);
  ctx.beginPath();
  ctx.arc(x, y, SHIP.scanRange, time * 0.3, time * 0.3 + Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
}

// The one-frame draw of the whole game world.
export function render(ctx, state, time) {
  const { world, ship, camera } = state;
  ctx.fillStyle = '#05070f';
  ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  drawNebulae(ctx, world, camera);
  drawSkyStars(ctx, world, camera, time);
  // Orbit guides around the star.
  ctx.strokeStyle = 'rgba(160, 190, 230, 0.10)';
  ctx.lineWidth = 1;
  for (const p of world.planets) {
    ctx.beginPath();
    ctx.ellipse(world.star.x - camera.x, world.star.y - camera.y, p.orbit, p.orbit * 0.72, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  drawStar(ctx, world.star, camera, time);
  drawAsteroids(ctx, world, camera);
  for (const p of world.planets) drawPlanet(ctx, p, camera, time);
  drawStation(ctx, world.station, camera, time);
  drawAnomaly(ctx, world.anomaly, camera, time);
  drawScanRing(ctx, ship, camera, time);
  drawShip(ctx, ship, camera, time);
  // Low-fuel warning: the frame edges glow red while the tank is critical.
  if (state.phase === 'playing' && ship.fuel < 25) {
    const pulse = 0.10 + 0.08 * Math.sin(time * 6);
    const edge = ctx.createRadialGradient(
      ctx.canvas.width / 2, ctx.canvas.height / 2, ctx.canvas.height * 0.42,
      ctx.canvas.width / 2, ctx.canvas.height / 2, ctx.canvas.height * 0.75,
    );
    edge.addColorStop(0, 'rgba(255, 40, 20, 0)');
    edge.addColorStop(1, `rgba(255, 40, 20, ${pulse})`);
    ctx.fillStyle = edge;
    ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  }
}

// DOM HUD: fuel bar colour, time, credits, chart progress.
export function renderHud(state) {
  const fuel = document.getElementById('hud-fuel');
  const timeEl = document.getElementById('hud-time');
  const credits = document.getElementById('hud-credits');
  const chart = document.getElementById('hud-chart');
  const obj = document.getElementById('hud-objective');
  if (!fuel) return;
  const pct = Math.round((state.ship.fuel / SHIP.fuelMax) * 100);
  fuel.textContent = `FUEL ${pct}%`;
  fuel.style.color = pct < 25 ? '#ff7a6b' : pct < 50 ? '#ffc442' : '#8fe6a8';
  const sol = state.sol;
  const mins = Math.floor((state.solTime / state.solLength) * 24 * 60);
  timeEl.textContent = `SOL ${sol} · ${String(Math.floor(mins / 60)).padStart(2, '0')}:${String(mins % 60).padStart(2, '0')}`;
  credits.textContent = `CREDITS ${state.credits}`;
  chart.textContent = `CHARTED ${state.charted}/7`;
  obj.textContent = state.phase === 'won'
    ? 'Mission complete — the Veil is charted.'
    : state.charted >= 7
      ? 'All worlds charted — reach the Veil Anomaly, far north-east.'
      : 'Chart all 7 worlds, then reach the Veil Anomaly.';
}

export function showToast(text) {
  const el = document.getElementById('toast');
  if (!el) return;
  el.textContent = text;
  el.classList.add('show');
  clearTimeout(el._timer);
  el._timer = setTimeout(() => el.classList.remove('show'), 2600);
}

export function showOverlay(html) {
  const el = document.getElementById('overlay');
  if (!el) return;
  el.innerHTML = html;
  el.style.display = html ? 'flex' : 'none';
}
