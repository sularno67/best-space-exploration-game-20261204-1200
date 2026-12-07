// Starlight Drift — tuning and fiction. One job: every number and name the
// rest of the game reads, so balancing never means hunting through logic.
export const WORLD = { width: 2800, height: 1900 };

export const SHIP = {
  thrust: 260,          // px/s^2 while a thruster is held
  drag: 0.35,           // 1/s velocity damping, the drift you can feel
  maxSpeed: 340,
  fuelMax: 100,
  fuelBurn: 2.6,        // fuel per second of thrust
  fuelIdle: 0.15,       // life-support trickle
  scanRange: 190,       // px: how close you must be to scan a world
  dockRange: 110,       // px: how close you must be to dock and harvest
  refuelRate: 22,       // fuel per second while docked at the station
};

export const TIME = {
  secondsPerSol: 240,   // one in-game day lasts 4 real minutes
  startSol: 1,
};

// The seven chartable worlds of the Kestrel system. Names, colours and
// yields are original to this game.
export const PLANETS = [
  { name: 'Ember',   color: '#e2574c', radius: 46, orbit: 330,  angle: 0.6,  resource: 'Ferric Basalt',   yield: 220, blurb: 'Iron-rich lava plains, still warm.' },
  { name: 'Tidepool',color: '#3fa7c9', radius: 38, orbit: 470,  angle: 2.4,  resource: 'Brine Pearls',     yield: 310, blurb: 'A shallow ocean world, tides a kilometre high.' },
  { name: 'Vermilion',color: '#d97b2f', radius: 52, orbit: 610,  angle: 4.1,  resource: 'Copper Sands',    yield: 260, blurb: 'Dune seas under a copper sky.' },
  { name: 'Gossamer',color: '#b48ce0', radius: 30, orbit: 760,  angle: 5.3,  resource: 'Cloud Silk',      yield: 420, blurb: 'Gas giant moon veiled in violet haze.' },
  { name: 'Pale',     color: '#cfd6dd', radius: 34, orbit: 900,  angle: 1.2,  resource: 'Glacier Ice',     yield: 350, blurb: 'A frozen world that sings when the wind rises.' },
  { name: 'Thorn',    color: '#7fae4c', radius: 44, orbit: 1050, angle: 3.0,  resource: 'Spore Amber',     yield: 480, blurb: 'Bioluminescent forests under a green sun.' },
  { name: 'Hollow',   color: '#8a7a5c', radius: 40, orbit: 1200, angle: 5.9,  resource: 'Relic Alloy',     yield: 600, blurb: 'A dead world with a hollow heart — and doors.' },
];

export const ANOMALY = {
  name: 'The Veil Anomaly',
  x: 2560, y: 240, radius: 70,
  reward: 1500,
};

export const STATION = { name: 'Kestrel Station', x: 420, y: 950, radius: 26 };

// Mission economics: scanning is free, harvesting pays, running dry strands you.
export const ECONOMY = {
  scanBonus: 50,        // credits for charting a world for the first time
  rescueCost: 150,      // credits lost when the tug tows you back dry
  rescueFuel: 30,       // fuel the tug leaves you with after a rescue
  anomalyBonus: 1500,
};
