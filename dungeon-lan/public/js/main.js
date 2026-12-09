/**
 * Underlord's Sanctum - Complete 3D Game Engine & LAN Client
 * Designed for ./public/js/main.js
 *
 * Includes:
 * - Three.js 3D Grid Renderer, Procedural Textures & Orbit/WASD Controls
 * - Continuous 3-Resource Economy (Gold +5g/s, Diamonds/Mana +3d/s, Knowledge +2exp/s) with Room Caps
 * - Lockable Doors & Arming/Cooldown Floor Traps (Spike, Frost, Blast)
 * - Role-Based Defenders & Raiders (Tank, Healer, Ranged/AoE, Thief/Stealer, Sapper)
 * - Knowledge-Unlocked & Diamond-Cast Spellbook
 * - Interactive Regional World Map & Socket.IO LAN + Offline Snapshot Raiding
 */

const GRID_SIZE = 20;
const TILE_SIZE = 2.0;
const HALF_WORLD = (GRID_SIZE * TILE_SIZE) / 2;

// Tile Enums
const TILE = {
  SOLID_ROCK: 0,
  DIRT: 1,
  FLOOR: 2,
  TREASURY: 3,
  LAIR: 4,
  HEART: 5,
  PORTAL: 6,
  MANA_VAULT: 7,
  LIBRARY: 8,
  ARMORY: 9,
};

// Architect Build & Unit Catalog
const TOOLS = {
  terrain: [
    {
      id: "dig",
      name: "Dig Dirt",
      cost: 10,
      icon: "⛏️",
      desc: "Carve dirt wall into floor",
    },
    {
      id: "wall",
      name: "Dirt Wall",
      cost: 25,
      icon: "🧱",
      desc: "Build earth wall",
    },
    {
      id: "floor",
      name: "Stone Floor",
      cost: 15,
      icon: "⬛",
      desc: "Standard dungeon floor",
    },
    {
      id: "treasury",
      name: "Treasury",
      cost: 60,
      icon: "🟨",
      desc: "+5g/sec & +250g cap",
    },
    {
      id: "mana_vault",
      name: "Mana Vault",
      cost: 80,
      icon: "🔷",
      desc: "+3d/sec & +150d cap",
    },
    {
      id: "library",
      name: "Library",
      cost: 80,
      icon: "📚",
      desc: "+2exp/sec & +120exp cap",
    },
    {
      id: "lair",
      name: "Lair",
      cost: 40,
      icon: "🟥",
      desc: "Defender resting chamber",
    },
    {
      id: "door",
      name: "Lockable Door",
      cost: 75,
      icon: "🚪",
      desc: "Click placed door to Lock/Unlock",
    },
    {
      id: "heart",
      name: "Dungeon Heart",
      cost: 0,
      icon: "💜",
      desc: "Relocate Dungeon Heart",
    },
    {
      id: "portal",
      name: "Hero Portal",
      cost: 0,
      icon: "🌀",
      desc: "Relocate Hero Entrance",
    },
  ],
  creatures: [
    {
      id: "bile_demon",
      name: "Bile Demon",
      role: "Tank",
      cost: 450,
      icon: "👹",
      hp: 360,
      atk: 38,
      speed: 1.6,
      range: 1.6,
      color: 0x16a34a,
    },
    {
      id: "dark_cleric",
      name: "Dark Cleric",
      role: "Healer",
      cost: 300,
      icon: "🩺",
      hp: 140,
      atk: 24,
      speed: 2.2,
      range: 4.5,
      color: 0xec4899,
    },
    {
      id: "warlock",
      name: "Warlock",
      role: "Ranged/AoE",
      cost: 280,
      icon: "🧙‍♂️",
      hp: 135,
      atk: 32,
      speed: 2.3,
      range: 4.8,
      color: 0x7c3aed,
    },
    {
      id: "shadow_thief",
      name: "Shadow Imp",
      role: "Thief/Stealer",
      cost: 180,
      icon: "🗡️",
      hp: 110,
      atk: 22,
      speed: 3.6,
      range: 1.4,
      color: 0xd97706,
    },
    {
      id: "goblin_sapper",
      name: "Goblin Sapper",
      role: "Sapper",
      cost: 240,
      icon: "💣",
      hp: 150,
      atk: 45,
      speed: 2.6,
      range: 1.5,
      color: 0xea580c,
    },
    { id: "erase_entity", name: "Dismiss", role: "", cost: 0, icon: "❌" },
  ],
  loot_traps: [
    {
      id: "gold_chest",
      name: "Gold Chest",
      cost: 400,
      goldVal: 500,
      icon: "🧰",
      desc: "+500g storage cap & raid loot",
    },
    {
      id: "diamond_node",
      name: "Diamond Cluster",
      cost: 350,
      diamondVal: 150,
      icon: "💎",
      desc: "+150d cap & raid loot",
    },
    {
      id: "knowledge_tome",
      name: "Arcane Tome",
      cost: 350,
      expVal: 120,
      icon: "📖",
      desc: "+120exp cap & raid loot",
    },
    {
      id: "spike_trap",
      name: "Spike Trap",
      cost: 140,
      damage: 55,
      cooldown: 5,
      icon: "🗡️",
      desc: "55 dmg, 5s cooldown",
    },
    {
      id: "frost_trap",
      name: "Frost Trap",
      cost: 180,
      damage: 30,
      cooldown: 6,
      icon: "❄️",
      desc: "30 dmg + 3s freeze",
    },
    {
      id: "blast_trap",
      name: "Blast Rune",
      cost: 260,
      damage: 115,
      cooldown: 9,
      icon: "💥",
      desc: "115 AoE dmg, 9s cooldown",
    },
    { id: "erase_entity", name: "Remove", role: "", cost: 0, icon: "❌" },
  ],
};

// Hireable Raid Warband Roster
const RAIDER_CATALOG = [
  {
    id: "paladin",
    name: "Royal Paladin",
    role: "Tank",
    cost: 240,
    icon: "🛡️",
    hp: 280,
    atk: 26,
    speed: 2.1,
    range: 1.5,
    color: 0x3b82f6,
  },
  {
    id: "priestess",
    name: "High Priestess",
    role: "Healer",
    cost: 220,
    icon: "✨",
    hp: 130,
    atk: 22,
    speed: 2.4,
    range: 4.5,
    color: 0xf472b6,
  },
  {
    id: "wizard",
    name: "Battle Wizard",
    role: "Ranged/AoE",
    cost: 280,
    icon: "🔮",
    hp: 120,
    atk: 36,
    speed: 2.3,
    range: 4.8,
    color: 0x6366f1,
  },
  {
    id: "rogue",
    name: "Shadow Rogue",
    role: "Thief/Stealer",
    cost: 190,
    icon: "🥷",
    hp: 125,
    atk: 24,
    speed: 3.5,
    range: 1.4,
    color: 0x10b981,
  },
  {
    id: "dwarf_sapper",
    name: "Dwarf Sapper",
    role: "Sapper",
    cost: 230,
    icon: "🪓",
    hp: 195,
    atk: 34,
    speed: 2.5,
    range: 1.5,
    color: 0xf59e0b,
  },
];

// Researchable & Castable Spells
const SPELL_CATALOG = [
  {
    id: "lightning",
    name: "Lightning Bolt",
    expCost: 60,
    manaCost: 35,
    icon: "⚡",
    desc: "95 dmg to enemy unit",
  },
  {
    id: "heal",
    name: "Divine Mend",
    expCost: 50,
    manaCost: 30,
    icon: "💚",
    desc: "Heal allies +90 HP",
  },
  {
    id: "haste",
    name: "Arcane Haste",
    expCost: 70,
    manaCost: 40,
    icon: "💨",
    desc: "Boost ally speed 6s",
  },
  {
    id: "freeze",
    name: "Frost Nova",
    expCost: 80,
    manaCost: 45,
    icon: "🧊",
    desc: "Freeze enemies 4s",
  },
  {
    id: "recall",
    name: "Blink / Recall",
    expCost: 90,
    manaCost: 50,
    icon: "🌀",
    desc: "Teleport ally to target tile",
  },
  {
    id: "meteor",
    name: "Meteor Strike",
    expCost: 130,
    manaCost: 85,
    icon: "☄️",
    desc: "140 AoE damage",
  },
];

// Regional World Map Terrain Biomes
const BIOMES = [
  { name: "Volcanic Basalt", color: "#451a1a" },
  { name: "Mossy Cavern", color: "#143824" },
  { name: "Crystal Wastes", color: "#172e4d" },
  { name: "Frost Peaks", color: "#273647" },
];

// Global Game State
let state = {
  keeperId:
    sessionStorage.getItem("dk_keeper_id") ||
    "keeper_" + Math.random().toString(36).slice(2, 8),

  keeperName:
    sessionStorage.getItem("dk_keeper_name") ||
    "Underlord_" + Math.floor(100 + Math.random() * 900),
  biome: "Volcanic Basalt",
  wx: 2,
  wz: 2,
  gold: 2500,
  diamonds: 120,
  exp: 150,
  activeCategory: "terrain",
  selectedTool: "dig",
  unlockedSpells: ["lightning", "heal"],
  activeSpell: null,
  grid: [],
  entities: [],
  hiredWarband: ["paladin", "priestess", "rogue", "dwarf_sapper"],
  worldPeers: [],
  activeTargetKeeperId: null,
  isRaiding: false,
  raidUnits: [],
  projectiles: [],
  particles: [],
  hoveredTile: null,
  isMouseDown: false,
  totalExpEarned: Number(localStorage.getItem("dk_total_exp") || 150),
  unlockedCreatures: [
    "bile_demon",
    "dark_cleric",
    "warlock",
    "shadow_thief",
    "goblin_sapper",
  ],
  armoryInventory: ["serrated_hellblade", "wardens_keyring"], // Crafted unequipped items
  selectedDefenderId: null, // Currently clicked defender on the 3D map for equipping gear
};

sessionStorage.setItem("dk_keeper_id", state.keeperId);
sessionStorage.setItem("dk_keeper_name", state.keeperName);

// Three.js & Socket.IO References
let socket = null;
let scene,
  camera,
  renderer,
  controls,
  raycaster,
  mouse,
  cursorMesh,
  groundPlane;
let tileMeshes = [];
let entityMeshes = new Map();
let raidUnitMeshes = new Map();
let textures = {};
let clock = new THREE.Clock();
let keysPressed = {};
let resourceAccum = 0;

// ============================================================================
// 1. SOCKET.IO LAN & OFFLINE SNAPSHOT CLIENT
// ============================================================================
function initSocketLAN() {
  if (typeof io === "undefined") {
    updateLanBadge(false, "Standalone Mode");
    return;
  }

  socket = io();

  socket.on("connect", () => {
    updateLanBadge(true, "LAN Connected");
    publishMyDungeon(true);
  });

  socket.on("disconnect", () => {
    updateLanBadge(false, "Offline Mode");
  });

  socket.on("world_lobby_update", (peers) => {
    state.worldPeers = Array.isArray(peers) ? peers : [];
    renderWorldMaps();
    renderLanPeerList();
  });

  socket.on("dungeon_snapshot_loaded", (doc) => {
    if (state.isRaiding) stopRaidSimulation();
    state.activeTargetKeeperId = doc.keeperId;
    state.grid = doc.grid;
    state.entities = doc.entities || [];
    rebuildEntire3DScene();
    updateResourceHUD();
    closeModal("lan-modal");
    const modeLabel = doc.online ? "ONLINE LAN" : "OFFLINE SNAPSHOT";
    showToast(`Loaded ${doc.name}'s Dungeon (${modeLabel})!`);
    addLog(
      `🗺️ Loaded ${doc.name}'s ${doc.biome} dungeon. Click LAUNCH RAID!`,
      "text-amber-300 font-bold",
    );
  });

  socket.on("under_attack_alert", (data) => {
    showToast(`⚠️ ${data.message}`);
    addLog(`🚨 ALERT: ${data.message}`, "text-red-400 font-bold");
  });

  socket.on(
    "raid_defense_report",
    ({ stolenGold, stolenDiamonds, stolenExp }) => {
      addLog(
        `🛡️ Defense Report: Raiders stole ${stolenGold}g, ${stolenDiamonds}d, ${stolenExp}exp.`,
        "text-orange-300",
      );
    },
  );

  socket.on("raid_error", ({ message }) => {
    showToast(message || "LAN Raid Error");
  });
}

function updateLanBadge(connected, label) {
  const dot = document.getElementById("lan-status-dot");
  const txt = document.getElementById("lan-status-text");
  if (dot)
    dot.className = `inline-block w-2 h-2 rounded-full ${connected ? "bg-emerald-400" : "bg-amber-500"}`;
  if (txt) txt.textContent = label;
}

function publishMyDungeon(silent = false) {
  if (!socket || !socket.connected) {
    if (!silent) showToast("Start server.js via Node to publish onto LAN!");
    return;
  }
  socket.emit("publish_dungeon", {
    keeperId: state.keeperId,
    name: state.keeperName,
    biome: state.biome,
    wx: state.wx,
    wz: state.wz,
    grid: state.grid,
    entities: state.entities,
  });
  if (!silent) {
    showToast("Dungeon snapshot published to LAN & Offline World Map!");
    addLog("📡 Published dungeon snapshot to World Map.", "text-emerald-300");
  }
}

function requestRaidTarget(targetKeeperId) {
  if (!socket || !socket.connected) {
    showToast("Not connected to LAN server.");
    return;
  }
  socket.emit("request_dungeon_snapshot", { targetKeeperId });
}

// ============================================================================
// 2. CONTINUOUS THREE-RESOURCE ECONOMY & ROOM CAPS
// ============================================================================
function getResourceStats() {
  let treasuryCount = 0;
  let vaultCount = 0;
  let libraryCount = 0;

  for (let z = 0; z < GRID_SIZE; z++) {
    for (let x = 0; x < GRID_SIZE; x++) {
      const t = state.grid[z][x];
      if (t === TILE.TREASURY) treasuryCount++;
      else if (t === TILE.MANA_VAULT) vaultCount++;
      else if (t === TILE.LIBRARY) libraryCount++;
    }
  }

  const nodeGold = state.entities.reduce((s, e) => s + (e.goldVal || 0), 0);
  const nodeDiamonds = state.entities.reduce(
    (s, e) => s + (e.diamondVal || 0),
    0,
  );
  const nodeExp = state.entities.reduce((s, e) => s + (e.expVal || 0), 0);

  return {
    goldRate: treasuryCount * 5,
    goldCap: 2500 + treasuryCount * 250 + nodeGold,
    diamondRate: vaultCount * 3,
    diamondCap: 150 + vaultCount * 150 + nodeDiamonds,
    expRate: libraryCount * 2,
    expCap: 150 + libraryCount * 120 + nodeExp,
  };
}

function tickResources(dt) {
  resourceAccum += dt;
  if (resourceAccum >= 1.0) {
    const ticks = Math.floor(resourceAccum);
    resourceAccum -= ticks;
    const r = getResourceStats();
    state.gold = Math.min(r.goldCap, state.gold + r.goldRate * ticks);
    state.diamonds = Math.min(
      r.diamondCap,
      state.diamonds + r.diamondRate * ticks,
    );

    const gainedExp = r.expRate * ticks;
    state.exp = Math.min(r.expCap, state.exp + gainedExp);
    state.totalExpEarned += gainedExp;
    localStorage.setItem(
      "dk_total_exp",
      String(Math.floor(state.totalExpEarned)),
    );

    updateResourceHUD();
  }
}

function updateResourceHUD() {
  const r = getResourceStats();
  const setTxt = (id, val) => {
    const el = document.getElementById(id);
    if (el) el.textContent = val;
  };
  setTxt("gold-rate", `+${r.goldRate}/s`);
  setTxt(
    "gold-display",
    `${Math.floor(state.gold).toLocaleString()} / ${r.goldCap.toLocaleString()}`,
  );
  setTxt("diamond-rate", `+${r.diamondRate}/s`);
  setTxt("diamond-display", `${Math.floor(state.diamonds)} / ${r.diamondCap}`);
  setTxt("exp-rate", `+${r.expRate}/s`);
  setTxt("exp-display", `${Math.floor(state.exp)} / ${r.expCap}`);
}

// ============================================================================
// 3. PROCEDURAL TEXTURES & THREE.JS SCENE SETUP
// ============================================================================
function generateProceduralTextures() {
  function makeTex(drawFn, size = 128) {
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d");
    drawFn(ctx, size);
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    return tex;
  }

  textures.floor = makeTex((ctx, s) => {
    ctx.fillStyle = "#24202a";
    ctx.fillRect(0, 0, s, s);
    ctx.strokeStyle = "#141118";
    ctx.lineWidth = 4;
    ctx.strokeRect(2, 2, s - 4, s - 4);
  });

  textures.dirt = makeTex((ctx, s) => {
    ctx.fillStyle = "#4a3525";
    ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 90; i++) {
      ctx.fillStyle = i % 2 === 0 ? "#382619" : "#5c4330";
      ctx.fillRect(Math.random() * s, Math.random() * s, 8, 8);
    }
  });

  textures.rock = makeTex((ctx, s) => {
    ctx.fillStyle = "#18181b";
    ctx.fillRect(0, 0, s, s);
    ctx.strokeStyle = "#09090b";
    ctx.lineWidth = 5;
    ctx.strokeRect(0, 0, s, s);
  });

  textures.treasury = makeTex((ctx, s) => {
    ctx.fillStyle = "#2e2412";
    ctx.fillRect(0, 0, s, s);
    ctx.strokeStyle = "#f59e0b";
    ctx.lineWidth = 6;
    ctx.strokeRect(6, 6, s - 12, s - 12);
  });

  textures.mana_vault = makeTex((ctx, s) => {
    ctx.fillStyle = "#0f2936";
    ctx.fillRect(0, 0, s, s);
    ctx.strokeStyle = "#22d3ee";
    ctx.lineWidth = 6;
    ctx.strokeRect(6, 6, s - 12, s - 12);
  });

  textures.library = makeTex((ctx, s) => {
    ctx.fillStyle = "#261438";
    ctx.fillRect(0, 0, s, s);
    ctx.strokeStyle = "#c084fc";
    ctx.lineWidth = 6;
    ctx.strokeRect(6, 6, s - 12, s - 12);
  });

  textures.lair = makeTex((ctx, s) => {
    ctx.fillStyle = "#3b1219";
    ctx.fillRect(0, 0, s, s);
    ctx.strokeStyle = "#991b1b";
    ctx.lineWidth = 6;
    ctx.strokeRect(6, 6, s - 12, s - 12);
  });
}

function initThreeJS() {
  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x09070d);
  scene.fog = new THREE.FogExp2(0x09070d, 0.015);

  camera = new THREE.PerspectiveCamera(
    45,
    window.innerWidth / window.innerHeight,
    0.1,
    200,
  );
  camera.position.set(0, 28, 25);

  renderer = new THREE.WebGLRenderer({
    antialias: true,
    powerPreference: "high-performance",
  });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  document.getElementById("canvas-container").appendChild(renderer.domElement);

  controls = new THREE.OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.07;
  controls.maxPolarAngle = Math.PI / 2.2;
  controls.minDistance = 10;
  controls.maxDistance = 55;
  controls.mouseButtons = {
    LEFT: null,
    MIDDLE: THREE.MOUSE.PAN,
    RIGHT: THREE.MOUSE.ROTATE,
  };

  scene.add(new THREE.AmbientLight(0x52486b, 0.85));

  const dirLight = new THREE.DirectionalLight(0xffdcb0, 0.9);
  dirLight.position.set(16, 32, 18);
  dirLight.castShadow = true;
  scene.add(dirLight);

  raycaster = new THREE.Raycaster();
  mouse = new THREE.Vector2();
  groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);

  cursorMesh = new THREE.Mesh(
    new THREE.BoxGeometry(TILE_SIZE * 1.01, 0.22, TILE_SIZE * 1.01),
    new THREE.MeshBasicMaterial({
      color: 0xf5c542,
      transparent: true,
      opacity: 0.45,
    }),
  );
  cursorMesh.visible = false;
  scene.add(cursorMesh);

  generateProceduralTextures();
  resetDefaultDungeon();
  setupInputEvents();
}

function gridToWorld(gx, gz) {
  return {
    x: (gx - GRID_SIZE / 2 + 0.5) * TILE_SIZE,
    z: (gz - GRID_SIZE / 2 + 0.5) * TILE_SIZE,
  };
}

function worldToGrid(wx, wz) {
  const gx = Math.floor((wx + HALF_WORLD) / TILE_SIZE);
  const gz = Math.floor((wz + HALF_WORLD) / TILE_SIZE);
  return gx >= 0 && gx < GRID_SIZE && gz >= 0 && gz < GRID_SIZE
    ? { x: gx, z: gz }
    : null;
}

function resetDefaultDungeon() {
  if (state.isRaiding) stopRaidSimulation();
  state.activeTargetKeeperId = null;

  state.grid = Array.from({ length: GRID_SIZE }, (_, z) =>
    Array.from({ length: GRID_SIZE }, (_, x) =>
      x === 0 || x === GRID_SIZE - 1 || z === 0 || z === GRID_SIZE - 1
        ? TILE.SOLID_ROCK
        : TILE.DIRT,
    ),
  );

  const carve = (x1, z1, x2, z2, t) => {
    for (let z = z1; z <= z2; z++) {
      for (let x = x1; x <= x2; x++) {
        state.grid[z][x] = t;
      }
    }
  };

  carve(8, 2, 11, 5, TILE.FLOOR);
  state.grid[2][9] = TILE.PORTAL;

  carve(9, 5, 10, 14, TILE.FLOOR);
  carve(5, 8, 7, 11, TILE.TREASURY);
  carve(12, 8, 14, 10, TILE.MANA_VAULT);
  carve(12, 11, 14, 13, TILE.LIBRARY);
  carve(7, 14, 12, 17, TILE.FLOOR);
  state.grid[16][9] = TILE.HEART;

  state.entities = [
    {
      id: uid(),
      category: "terrain",
      type: "door",
      x: 9,
      z: 6,
      locked: true,
      hp: 160,
      maxHp: 160,
    },
    {
      id: uid(),
      category: "loot_traps",
      type: "gold_chest",
      x: 6,
      z: 9,
      goldVal: 500,
    },
    {
      id: uid(),
      category: "loot_traps",
      type: "diamond_node",
      x: 13,
      z: 9,
      diamondVal: 150,
    },
    {
      id: uid(),
      category: "loot_traps",
      type: "knowledge_tome",
      x: 13,
      z: 12,
      expVal: 120,
    },
    {
      id: uid(),
      category: "loot_traps",
      type: "spike_trap",
      x: 9,
      z: 8,
      damage: 55,
      cooldown: 5,
      armTimer: 0,
      cdTimer: 0,
    },
    { id: uid(), category: "creatures", type: "bile_demon", x: 9, z: 13 },
    { id: uid(), category: "creatures", type: "dark_cleric", x: 10, z: 14 },
    { id: uid(), category: "creatures", type: "warlock", x: 8, z: 14 },
  ];

  rebuildEntire3DScene();
  updateResourceHUD();
}

function rebuildEntire3DScene() {
  tileMeshes.flat().forEach((m) => m && scene.remove(m));
  tileMeshes = Array.from({ length: GRID_SIZE }, () =>
    Array(GRID_SIZE).fill(null),
  );
  for (let z = 0; z < GRID_SIZE; z++) {
    for (let x = 0; x < GRID_SIZE; x++) {
      updateTileMesh(x, z);
    }
  }

  entityMeshes.forEach((m) => scene.remove(m));
  entityMeshes.clear();
  state.entities.forEach(spawnEntityMesh);
}

function updateTileMesh(x, z) {
  if (tileMeshes[z][x]) scene.remove(tileMeshes[z][x]);

  const t = state.grid[z][x];
  const pos = gridToWorld(x, z);
  const isWall = t === TILE.SOLID_ROCK || t === TILE.DIRT;
  const group = new THREE.Group();
  group.position.set(pos.x, 0, pos.z);

  const texMap = {
    [TILE.SOLID_ROCK]: textures.rock,
    [TILE.DIRT]: textures.dirt,
    [TILE.FLOOR]: textures.floor,
    [TILE.TREASURY]: textures.treasury,
    [TILE.MANA_VAULT]: textures.mana_vault,
    [TILE.LIBRARY]: textures.library,
    [TILE.LAIR]: textures.lair,
  };

  const mat = new THREE.MeshStandardMaterial({
    map: texMap[t] || textures.floor,
    roughness: 0.75,
  });

  const box = new THREE.Mesh(
    new THREE.BoxGeometry(
      TILE_SIZE * 0.99,
      isWall ? 2.1 : 0.3,
      TILE_SIZE * 0.99,
    ),
    mat,
  );
  box.position.y = isWall ? 1.05 : -0.15;
  box.castShadow = isWall;
  box.receiveShadow = true;
  group.add(box);

  // Special 3D Landmarks for Heart and Portal
  if (t === TILE.HEART) {
    const crystal = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.65, 0),
      new THREE.MeshStandardMaterial({
        color: 0xa855f7,
        emissive: 0x7e22ce,
        emissiveIntensity: 0.9,
      }),
    );
    crystal.position.y = 1.25;
    group.add(crystal);
    group.userData.animated = crystal;
  } else if (t === TILE.PORTAL) {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.55, 0.09, 8, 20),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8 }),
    );
    ring.position.y = 1.05;
    group.add(ring);
    group.userData.animated = ring;
  }

  scene.add(group);
  tileMeshes[z][x] = group;
}

function craftEquipment(equipId) {
  const item = ProgressionRegistry.EQUIPMENT_CATALOG[equipId];
  if (!item) return;
  if (
    state.gold < (item.craftCost.gold || 0) ||
    state.diamonds < (item.craftCost.diamonds || 0)
  ) {
    return showToast("Insufficient Gold or Diamonds to forge " + item.name);
  }
  state.gold -= item.craftCost.gold || 0;
  state.diamonds -= item.craftCost.diamonds || 0;
  state.armoryInventory.push(equipId);
  updateResourceHUD();
  showToast(`⚒️ Forged ${item.name}!`);
}

function equipItemToDefender(defenderEntityId, equipId) {
  const ent = state.entities.find(
    (e) => e.id === defenderEntityId && e.category === "creatures",
  );
  const item = ProgressionRegistry.EQUIPMENT_CATALOG[equipId];
  const invIdx = state.armoryInventory.indexOf(equipId);
  if (!ent || !item || invIdx === -1) return;

  ent.equipment = ent.equipment || { weapon: null, relic: null };
  const slot = item.slot; // 'weapon' or 'relic'

  // Return previously equipped item back to Armory inventory
  if (ent.equipment[slot]) {
    state.armoryInventory.push(ent.equipment[slot]);
  }
  ent.equipment[slot] = equipId;
  state.armoryInventory.splice(invIdx, 1);
  showToast(`Equipped ${item.name} onto defender!`);
}

function spawnEntityMesh(ent) {
  const pos = gridToWorld(ent.x, ent.z);
  const g = new THREE.Group();
  g.position.set(pos.x, 0, pos.z);

  if (ent.type === "door") {
    const door = new THREE.Mesh(
      new THREE.BoxGeometry(1.85, 1.85, 0.32),
      new THREE.MeshStandardMaterial({
        color: ent.locked ? 0xd97706 : 0x52525b,
        metalness: 0.65,
        roughness: 0.35,
      }),
    );
    door.position.y = 0.92;
    door.castShadow = true;
    g.add(door);
  } else if (ent.category === "creatures") {
    const def =
      TOOLS.creatures.find((c) => c.id === ent.type) ||
      ProgressionRegistry.CREATURE_ROSTER[ent.type];
    const body = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.4, 1.05, 8),
      new THREE.MeshStandardMaterial({ color: def ? def.color : 0xffffff }),
    );
    body.position.y = 0.55;
    body.castShadow = true;
    g.add(body);
  } else {
    const colorMap = {
      gold_chest: 0xfbbf24,
      diamond_node: 0x22d3ee,
      knowledge_tome: 0xc084fc,
      spike_trap: 0x71717a,
      frost_trap: 0x38bdf8,
      blast_trap: 0xef4444,
    };
    const isTrap = ent.type.includes("trap");
    const mesh = new THREE.Mesh(
      isTrap
        ? new THREE.CylinderGeometry(0.65, 0.65, 0.12, 14)
        : new THREE.OctahedronGeometry(0.45, 0),
      new THREE.MeshStandardMaterial({
        color: colorMap[ent.type] || 0xffffff,
        emissive: colorMap[ent.type] || 0x000000,
        emissiveIntensity: 0.35,
      }),
    );
    mesh.position.y = isTrap ? 0.06 : 0.55;
    g.add(mesh);
  }

  scene.add(g);
  entityMeshes.set(ent.id, g);
}

// ============================================================================
// 4. INPUT HANDLING, MAP EDITING & SPELL CASTING
// ============================================================================
function setupInputEvents() {
  const dom = renderer.domElement;

  dom.addEventListener("pointermove", (e) => {
    mouse.x = (e.clientX / window.innerWidth) * 2 - 1;
    mouse.y = -(e.clientY / window.innerHeight) * 2 + 1;

    raycaster.setFromCamera(mouse, camera);
    const hit = new THREE.Vector3();
    if (raycaster.ray.intersectPlane(groundPlane, hit)) {
      state.hoveredTile = worldToGrid(hit.x, hit.z);
      if (state.hoveredTile) {
        const w = gridToWorld(state.hoveredTile.x, state.hoveredTile.z);
        const isWall =
          state.grid[state.hoveredTile.z][state.hoveredTile.x] === TILE.DIRT ||
          state.grid[state.hoveredTile.z][state.hoveredTile.x] ===
            TILE.SOLID_ROCK;
        cursorMesh.position.set(w.x, isWall ? 2.15 : 0.15, w.z);
        cursorMesh.visible = true;
        cursorMesh.material.color.setHex(
          state.activeSpell ? 0x22d3ee : 0xf5c542,
        );
      } else {
        cursorMesh.visible = false;
      }
    }
  });

  dom.addEventListener("pointerdown", (e) => {
    if (e.button !== 0 || !state.hoveredTile) return;
    const { x, z } = state.hoveredTile;

    if (state.activeSpell) {
      castActiveSpell(x, z);
      return;
    }
    if (!state.isRaiding) {
      applyToolAt(x, z);
    }
  });

  window.addEventListener("keydown", (e) => {
    keysPressed[e.key.toLowerCase()] = true;
  });
  window.addEventListener("keyup", (e) => {
    keysPressed[e.key.toLowerCase()] = false;
  });

  window.addEventListener("resize", () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });
}

function applyToolAt(x, z) {
  const t = state.grid[z][x];
  if (t === TILE.SOLID_ROCK) return;

  const existing = state.entities.find((e) => e.x === x && e.z === z);

  // Toggle lock state when clicking an existing door
  if (
    existing &&
    existing.type === "door" &&
    state.selectedTool !== "erase_entity"
  ) {
    existing.locked = !existing.locked;
    scene.remove(entityMeshes.get(existing.id));
    spawnEntityMesh(existing);
    showToast(
      existing.locked ? "🔒 Door LOCKED (Slows invaders)" : "🔓 Door UNLOCKED",
    );
    return;
  }

  const allTools = [...TOOLS.terrain, ...TOOLS.creatures, ...TOOLS.loot_traps];

  const legacyTool = allTools.find((i) => i.id === state.selectedTool);

  const progressionCreature =
    ProgressionRegistry.CREATURE_ROSTER[state.selectedTool];

  const tool =
    legacyTool ||
    (progressionCreature
      ? {
          ...progressionCreature,
          cost: progressionCreature.recruitCost?.gold ?? 0,
        }
      : null);

  if (!tool) return;

  if (tool.id === "erase_entity") {
    if (existing) {
      state.entities = state.entities.filter((e) => e.id !== existing.id);
      scene.remove(entityMeshes.get(existing.id));
      entityMeshes.delete(existing.id);
      updateResourceHUD();
    }
    return;
  }

  if (tool.cost > state.gold) {
    showToast("Not enough Gold!");
    return;
  }

  if (state.activeCategory === "terrain" && tool.id !== "door") {
    const tileMap = {
      dig: TILE.FLOOR,
      wall: TILE.DIRT,
      floor: TILE.FLOOR,
      treasury: TILE.TREASURY,
      mana_vault: TILE.MANA_VAULT,
      library: TILE.LIBRARY,
      lair: TILE.LAIR,
      heart: TILE.HEART,
      portal: TILE.PORTAL,
    };

    if (tool.id === "dig" && t !== TILE.DIRT) return;
    if (tool.id !== "dig" && t === TILE.DIRT) return;

    // Enforce unique Heart and Portal tiles
    if (tool.id === "heart" || tool.id === "portal") {
      const uniqueType = tileMap[tool.id];
      for (let gz = 0; gz < GRID_SIZE; gz++) {
        for (let gx = 0; gx < GRID_SIZE; gx++) {
          if (state.grid[gz][gx] === uniqueType) {
            state.grid[gz][gx] = TILE.FLOOR;
            updateTileMesh(gx, gz);
          }
        }
      }
    }

    state.gold -= tool.cost;
    state.grid[z][x] = tileMap[tool.id];
    updateTileMesh(x, z);
  } else if (!existing && t !== TILE.DIRT) {
    state.gold -= tool.cost;
    const ent = {
      id: uid(),
      category: tool.id === "door" ? "terrain" : state.activeCategory,
      type: tool.id,
      x,
      z,
      locked: true,
      hp: 160,
      maxHp: 160,
      goldVal: tool.goldVal || 0,
      diamondVal: tool.diamondVal || 0,
      expVal: tool.expVal || 0,
      damage: tool.damage || 0,
      cooldown: tool.cooldown || 5,
      armTimer: 1.5,
      cdTimer: 0,
    };
    state.entities.push(ent);
    spawnEntityMesh(ent);
  }

  updateResourceHUD();
}

// ============================================================================
// 5. SPELLBOOK RESEARCH & CASTING
// ============================================================================
function unlockOrSelectSpell(spellId) {
  const sp = SPELL_CATALOG.find((s) => s.id === spellId);
  if (!sp) return;

  if (!state.unlockedSpells.includes(spellId)) {
    if (state.exp < sp.expCost) {
      showToast(`Need ${sp.expCost} Knowledge (exp) to research!`);
      return;
    }
    state.exp -= sp.expCost;
    state.unlockedSpells.push(spellId);
    updateResourceHUD();
    renderSpellbook();
    showToast(`Researched ${sp.name}!`);
    addLog(`📖 Researched spell: ${sp.name}`, "text-purple-300");
    return;
  }

  state.activeSpell = state.activeSpell === spellId ? null : spellId;
  renderSpellbook();
  if (state.activeSpell) {
    showToast(`Click on 3D map to cast ${sp.name} (-${sp.manaCost}d)`);
  }
}

function castActiveSpell(gx, gz) {
  const sp = SPELL_CATALOG.find((s) => s.id === state.activeSpell);
  if (!sp || state.diamonds < sp.manaCost) {
    showToast("Insufficient Diamonds (Mana)!");
    state.activeSpell = null;
    renderSpellbook();
    return;
  }

  state.diamonds -= sp.manaCost;
  updateResourceHUD();

  const w = gridToWorld(gx, gz);
  spawnParticles(gx, gz, 0x22d3ee, 14);
  addLog(`✨ Cast ${sp.name} at (${gx}, ${gz})!`, "text-cyan-300");

  if (state.isRaiding) {
    state.raidUnits.forEach((u) => {
      if (u.hp <= 0) return;
      const d = Math.hypot(u.x - w.x, u.z - w.z);
      if (sp.id === "lightning" && u.team === "attacker" && d < 2.2) {
        damageRaidUnit(u, 95, "#38bdf8");
      } else if (sp.id === "meteor" && u.team === "attacker" && d < 3.6) {
        damageRaidUnit(u, 140, "#f97316");
      } else if (sp.id === "freeze" && u.team === "attacker" && d < 3.2) {
        u.freezeTimer = 4.0;
      } else if (sp.id === "heal" && u.team === "defender" && d < 3.2) {
        u.hp = Math.min(u.maxHp, u.hp + 90);
      } else if (sp.id === "haste" && u.team === "defender" && d < 3.2) {
        u.hasteTimer = 6.0;
      } else if (sp.id === "recall" && u.team === "defender") {
        u.x = w.x;
        u.z = w.z;
      }
    });
  }

  state.activeSpell = null;
  renderSpellbook();
}

// ============================================================================
// 6. A* PATHFINDING & RAID COMBAT SIMULATION
// ============================================================================
function isWalkableTile(x, z) {
  if (x < 0 || x >= GRID_SIZE || z < 0 || z >= GRID_SIZE) return false;
  const t = state.grid[z][x];
  return t !== TILE.SOLID_ROCK && t !== TILE.DIRT;
}

function findPathAStar(startX, startZ, goalX, goalZ) {
  if (!isWalkableTile(goalX, goalZ)) return [];

  const openSet = [
    {
      x: startX,
      z: startZ,
      g: 0,
      f: Math.hypot(goalX - startX, goalZ - startZ),
      parent: null,
    },
  ];
  const closed = new Set();

  while (openSet.length > 0) {
    openSet.sort((a, b) => a.f - b.f);
    const current = openSet.shift();
    const key = `${current.x},${current.z}`;

    if (current.x === goalX && current.z === goalZ) {
      const path = [];
      let curr = current;
      while (curr.parent) {
        path.unshift({ x: curr.x, z: curr.z });
        curr = curr.parent;
      }
      return path;
    }

    closed.add(key);

    for (const [dx, dz] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      const nx = current.x + dx;
      const nz = current.z + dz;
      const nKey = `${nx},${nz}`;
      if (closed.has(nKey) || !isWalkableTile(nx, nz)) continue;

      const gScore = current.g + 1;
      const existing = openSet.find((n) => n.x === nx && n.z === nz);
      if (!existing) {
        openSet.push({
          x: nx,
          z: nz,
          g: gScore,
          f: gScore + Math.hypot(goalX - nx, goalZ - nz),
          parent: current,
        });
      } else if (gScore < existing.g) {
        existing.g = gScore;
        existing.f = gScore + Math.hypot(goalX - nx, goalZ - nz);
        existing.parent = current;
      }
    }
  }
  return [];
}

function toggleRaidSimulation() {
  if (state.isRaiding) stopRaidSimulation();
  else startRaidSimulation();
}

function startRaidSimulation() {
  let portal = null;
  let heart = null;
  for (let z = 0; z < GRID_SIZE; z++) {
    for (let x = 0; x < GRID_SIZE; x++) {
      if (state.grid[z][x] === TILE.PORTAL) portal = { x, z };
      if (state.grid[z][x] === TILE.HEART) heart = { x, z };
    }
  }

  if (!portal || !heart || state.hiredWarband.length === 0) {
    showToast("Map needs a Portal, Dungeon Heart, and >= 1 hired Raider!");
    return;
  }

  state.isRaiding = true;
  state.raidUnits = [];

  const btnTxt = document.getElementById("raid-btn-text");
  const pill = document.getElementById("sim-status-pill");
  if (btnTxt) btnTxt.textContent = "🏳️ END RAID";
  if (pill) pill.textContent = "RAIDING";

  // Spawn Defenders
  state.entities.forEach((ent) => {
    if (ent.category === "creatures") {
      const mesh = entityMeshes.get(ent.id);
      if (mesh) mesh.visible = false;
      const d = TOOLS.creatures.find((c) => c.id === ent.type);
      const p = gridToWorld(ent.x, ent.z);
      const computed = ProgressionRegistry.computeEffectiveStats(ent);
      const unit = {
        id: "def_" + ent.id,
        sourceEntityId: ent.id,
        team: "defender",
        role: computed.role,
        name: `${computed.name} (${computed.veteranTitle})`,
        x: p.x,
        z: p.z,
        hp: computed.maxHp,
        maxHp: computed.maxHp,
        atk: computed.atk,
        speed: computed.speed,
        range: computed.range,
        armor: computed.armor,
        passives: computed.passives,
        effects: computed.effects,
        color: computed.color,
        cd: 0,
      };
      state.raidUnits.push(unit);
      spawnRaidUnitMesh(unit);
    } else if (ent.type.includes("trap")) {
      ent.armTimer = 1.0;
      ent.cdTimer = 0;
    }
  });

  // Spawn Invading Warband at Portal
  const pw = gridToWorld(portal.x, portal.z);
  state.hiredWarband.forEach((hid, i) => {
    const h = RAIDER_CATALOG.find((x) => x.id === hid);
    const unit = {
      id: `atk_${i}_${uid()}`,
      team: "attacker",
      role: h.role,
      name: h.name,
      x: pw.x,
      z: pw.z,
      portal,
      heart,
      hp: h.hp,
      maxHp: h.hp,
      atk: h.atk,
      speed: h.speed,
      range: h.range,
      color: h.color,
      cd: 0,
      loot: { g: 0, d: 0, exp: 0 },
      extracted: false,
    };
    state.raidUnits.push(unit);
    spawnRaidUnitMesh(unit);
  });

  addLog(
    `⚔️ Raid started with ${state.hiredWarband.length} raiders!`,
    "text-red-400 font-bold",
  );
}

function stopRaidSimulation() {
  state.isRaiding = false;
  raidUnitMeshes.forEach((m) => scene.remove(m));
  raidUnitMeshes.clear();

  const floatingLayer = document.getElementById("floating-ui-layer");
  if (floatingLayer) floatingLayer.innerHTML = "";

  state.entities.forEach((e) => {
    e.looted = false;
    const m = entityMeshes.get(e.id);
    if (m) m.visible = true;
  });

  state.raidUnits
    .filter((u) => u.team === "defender" && u.hp > 0)
    .forEach((survivor) => {
      const ent = state.entities.find((e) => e.id === survivor.sourceEntityId);
      if (ent) ent.raidsSurvived = (ent.raidsSurvived || 0) + 1;
    });

  const btnTxt = document.getElementById("raid-btn-text");
  const pill = document.getElementById("sim-status-pill");
  if (btnTxt) btnTxt.textContent = "⚔️ LAUNCH RAID";
  if (pill) pill.textContent = "BUILD";
}

function spawnRaidUnitMesh(u) {
  const g = new THREE.Group();
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.42, 0.54, 18),
    new THREE.MeshBasicMaterial({
      color: u.team === "attacker" ? 0x38bdf8 : 0xef4444,
      side: THREE.DoubleSide,
    }),
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.03;

  const body = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.38, 1.05, 8),
    new THREE.MeshStandardMaterial({ color: u.color }),
  );
  body.position.y = 0.55;
  body.castShadow = true;

  g.add(ring, body);
  g.position.set(u.x, 0, u.z);
  scene.add(g);
  raidUnitMeshes.set(u.id, g);

  const floatingLayer = document.getElementById("floating-ui-layer");
  if (floatingLayer) {
    const hpBar = document.createElement("div");
    hpBar.id = "hp_" + u.id;
    hpBar.className = "floating-hp-bar";
    hpBar.innerHTML = `<div class="floating-hp-fill ${u.team === "attacker" ? "bg-sky-400" : "bg-red-500"}" style="width:100%"></div>`;
    floatingLayer.appendChild(hpBar);
  }
}

function stepRaidSimulation(dt) {
  // Tick floor trap arming & cooldown timers
  state.entities.forEach((ent) => {
    if (ent.type && ent.type.includes("trap")) {
      if (ent.armTimer > 0) ent.armTimer = Math.max(0, ent.armTimer - dt);
      if (ent.cdTimer > 0) ent.cdTimer = Math.max(0, ent.cdTimer - dt);
    }
  });

  const attackers = state.raidUnits.filter(
    (u) => u.team === "attacker" && u.hp > 0 && !u.extracted,
  );
  const defenders = state.raidUnits.filter(
    (u) => u.team === "defender" && u.hp > 0,
  );

  if (attackers.length === 0) {
    const extracted = state.raidUnits.filter((u) => u.extracted);
    const g = extracted.reduce((s, u) => s + u.loot.g, 0);
    const d = extracted.reduce((s, u) => s + u.loot.d, 0);
    const exp = extracted.reduce((s, u) => s + u.loot.exp, 0);

    state.gold += g;
    state.diamonds += d;
    state.exp += exp;
    updateResourceHUD();

    if (socket && socket.connected && state.activeTargetKeeperId) {
      socket.emit("raid_completed", {
        targetKeeperId: state.activeTargetKeeperId,
        stolenGold: g,
        stolenDiamonds: d,
        stolenExp: exp,
      });
    }

    addLog(
      `🏆 Raid complete! Extracted ${g}g, ${d}d, ${exp}exp.`,
      "text-amber-300 font-bold",
    );
    showToast(`Raid Complete! +${g}g, +${d}d, +${exp}exp`);
    stopRaidSimulation();
    return;
  }

  for (const u of state.raidUnits) {
    if (u.hp <= 0 || u.extracted) continue;
    if (u.freezeTimer > 0) {
      u.freezeTimer -= dt;
      continue;
    }

    u.cd = Math.max(0, u.cd - dt);
    const spd = u.speed * (u.hasteTimer > 0 ? 1.5 : 1.0);
    if (u.hasteTimer > 0) u.hasteTimer -= dt;

    const uGrid = worldToGrid(u.x, u.z) || { x: 9, z: 2 };

    // Floor Trap Trigger Check for Attackers
    if (u.team === "attacker") {
      const trap = state.entities.find(
        (e) =>
          e.type &&
          e.type.includes("trap") &&
          e.armTimer <= 0 &&
          e.cdTimer <= 0 &&
          e.x === uGrid.x &&
          e.z === uGrid.z,
      );
      if (trap) {
        trap.cdTimer = trap.cooldown || 5;
        damageRaidUnit(u, trap.damage, "#f97316");
        if (trap.type === "frost_trap") u.freezeTimer = 3.0;
        spawnParticles(trap.x, trap.z, 0xef4444, 14);
        addLog(
          `💥 ${u.name} triggered ${trap.type} (-${trap.damage} HP)!`,
          "text-orange-400",
        );
        if (u.hp <= 0) continue;
      }
    }

    // Healer Role AI
    if (u.role === "Healer") {
      const allies = (u.team === "attacker" ? attackers : defenders).filter(
        (a) => a.hp < a.maxHp * 0.85,
      );
      if (allies.length > 0 && u.cd <= 0) {
        allies[0].hp = Math.min(allies[0].maxHp, allies[0].hp + 28);
        u.cd = 1.4;
        continue;
      }
    }

    // Combat Target Acquisition
    const enemies = u.team === "attacker" ? defenders : attackers;
    const targetEnemy = enemies
      .slice()
      .sort(
        (a, b) =>
          Math.hypot(a.x - u.x, a.z - u.z) - Math.hypot(b.x - u.x, b.z - u.z),
      )[0];

    if (
      targetEnemy &&
      Math.hypot(targetEnemy.x - u.x, targetEnemy.z - u.z) <= 6.2
    ) {
      const dist = Math.hypot(targetEnemy.x - u.x, targetEnemy.z - u.z);
      if (dist <= u.range) {
        if (u.cd <= 0) {
          damageRaidUnit(
            targetEnemy,
            u.atk,
            u.team === "attacker" ? "#38bdf8" : "#ef4444",
          );
          u.cd = 1.0;
        }
      } else {
        const eg = worldToGrid(targetEnemy.x, targetEnemy.z);
        if (eg) moveAlongAStar(u, uGrid, eg, spd, dt);
      }
      continue;
    }

    // Objective Movement for Attackers
    if (u.team === "attacker") {
      const carrying = u.loot.g > 0 || u.loot.d > 0 || u.loot.exp > 0;
      if (carrying) {
        const pw = gridToWorld(u.portal.x, u.portal.z);
        if (Math.hypot(pw.x - u.x, pw.z - u.z) < 0.9) {
          u.extracted = true;
          const m = raidUnitMeshes.get(u.id);
          if (m) m.visible = false;
          const hb = document.getElementById("hp_" + u.id);
          if (hb) hb.remove();
          addLog(
            `💰 ${u.name} escaped through the Portal with loot!`,
            "text-emerald-300",
          );
        } else {
          moveAlongAStar(u, uGrid, u.portal, spd, dt);
        }
      } else {
        const lootNode = state.entities.find(
          (e) => !e.looted && (e.goldVal || e.diamondVal || e.expVal),
        );
        if (lootNode) {
          const lw = gridToWorld(lootNode.x, lootNode.z);
          if (Math.hypot(lw.x - u.x, lw.z - u.z) < 0.9) {
            lootNode.looted = true;
            const m = entityMeshes.get(lootNode.id);
            if (m) m.visible = false;
            u.loot.g += lootNode.goldVal || 0;
            u.loot.d += lootNode.diamondVal || 0;
            u.loot.exp += lootNode.expVal || 0;
            spawnParticles(lootNode.x, lootNode.z, 0xfbbf24, 12);
            addLog(
              `🪙 ${u.name} stole treasure and is retreating!`,
              "text-amber-300",
            );
          } else {
            moveAlongAStar(u, uGrid, { x: lootNode.x, z: lootNode.z }, spd, dt);
          }
        } else {
          moveAlongAStar(u, uGrid, u.heart, spd, dt);
        }
      }
    }
  }
}

function moveAlongAStar(u, startGrid, goalGrid, spd, dt) {
  if (startGrid.x === goalGrid.x && startGrid.z === goalGrid.z) {
    const w = gridToWorld(goalGrid.x, goalGrid.z);
    stepUnitTowards(u, w.x, w.z, spd, dt);
    return;
  }
  const path = findPathAStar(startGrid.x, startGrid.z, goalGrid.x, goalGrid.z);
  if (path.length > 0) {
    const nextW = gridToWorld(path[0].x, path[0].z);
    stepUnitTowards(u, nextW.x, nextW.z, spd, dt);
  }
}

function stepUnitTowards(u, tx, tz, spd, dt) {
  const dx = tx - u.x;
  const dz = tz - u.z;
  const d = Math.hypot(dx, dz);
  if (d <= 0.04) return;

  const nextX = u.x + (dx / d) * Math.min(d, spd * dt);
  const nextZ = u.z + (dz / d) * Math.min(d, spd * dt);
  const g = worldToGrid(nextX, nextZ);

  if (g && isWalkableTile(g.x, g.z)) {
    // Locked door slows units until broken down (Sappers deal heavy door damage)
    const door = state.entities.find(
      (e) => e.type === "door" && e.locked && e.x === g.x && e.z === g.z,
    );
    if (door) {
      door.hp -= (u.role === "Sapper" ? 65 : 14) * dt;
      if (door.hp <= 0) {
        door.locked = false;
        const dm = entityMeshes.get(door.id);
        if (dm) {
          scene.remove(dm);
          spawnEntityMesh(door);
        }
        addLog("💥 A locked door was shattered!", "text-orange-400");
      }
      return;
    }
    u.x = nextX;
    u.z = nextZ;
  }
}

function damageRaidUnit(unit, amount, colorHex) {
  unit.hp = Math.max(0, unit.hp - amount);
  showDamagePopup(unit.x, 1.5, unit.z, `-${amount}`, colorHex);

  const fill = document.querySelector(`#hp_${unit.id} .floating-hp-fill`);
  if (fill) fill.style.width = `${(unit.hp / unit.maxHp) * 100}%`;

  if (unit.hp <= 0) {
    const m = raidUnitMeshes.get(unit.id);
    if (m) scene.remove(m);
    raidUnitMeshes.delete(unit.id);
    const hb = document.getElementById("hp_" + unit.id);
    if (hb) hb.remove();
    addLog(`☠️ ${unit.name} was slain!`, "text-stone-300");
  }
}

// ============================================================================
// 7. WORLD MAP RENDERER, HUD & ANIMATION LOOP
// ============================================================================
function renderWorldMaps() {
  ["hud-world-canvas", "lobby-world-canvas"].forEach((cid) => {
    const c = document.getElementById(cid);
    if (!c) return;
    const ctx = c.getContext("2d");
    const cols = 6;
    const rows = 4;
    const cw = c.width / cols;
    const ch = c.height / rows;

    for (let r = 0; r < rows; r++) {
      for (let col = 0; col < cols; col++) {
        const biome = BIOMES[(r + col) % BIOMES.length];
        ctx.fillStyle = biome.color;
        ctx.fillRect(col * cw, r * ch, cw - 1, ch - 1);
      }
    }

    // Draw Player Marker
    ctx.fillStyle = "#fbbf24";
    ctx.beginPath();
    ctx.arc((state.wx + 0.5) * cw, (state.wz + 0.5) * ch, 7, 0, Math.PI * 2);
    ctx.fill();

    // Draw Neighboring Keepers (Online & Offline Snapshots)
    state.worldPeers.forEach((p) => {
      if (p.keeperId === state.keeperId) return;
      ctx.fillStyle = p.online ? "#34d399" : "#94a3b8";
      ctx.beginPath();
      ctx.arc(
        ((p.wx || 1) + 0.5) * cw,
        ((p.wz || 1) + 0.5) * ch,
        6,
        0,
        Math.PI * 2,
      );
      ctx.fill();
    });
  });
}

function renderLanPeerList() {
  const list = document.getElementById("lan-peer-list");
  if (!list) return;

  const peers = state.worldPeers.filter((p) => p.keeperId !== state.keeperId);
  if (peers.length === 0) {
    list.innerHTML =
      '<div class="text-xs text-stone-400 p-3 bg-black/40 rounded">No neighboring Keepers published yet. Open another browser tab on your LAN and click "Publish Map"!</div>';
    return;
  }

  list.innerHTML = peers
    .map(
      (p) => `
        <div class="bg-black/50 border border-stone-700 rounded p-2.5 flex items-center justify-between gap-2">
            <div>
                <div class="text-xs font-bold text-amber-300">
                    ${p.name}
                    <span class="text-[10px] ${p.online ? "text-emerald-400" : "text-stone-400"}">
                        [${p.online ? "ONLINE" : "OFFLINE SNAPSHOT"}]
                    </span>
                </div>
                <div class="text-[10px] text-stone-400">${p.biome} • Defenders: ${p.defenders} • Loot: ${p.treasure}</div>
            </div>
            <button onclick="requestRaidTarget('${p.keeperId}')" class="dk-btn-crimson px-3 py-1 rounded text-xs font-bold">
                ⚔️ Invade
            </button>
        </div>
    `,
    )
    .join("");
}

function unlockCreature(id) {
  const c = ProgressionRegistry.CREATURE_ROSTER[id];
  if (!c || state.unlockedCreatures.includes(id)) return;
  if (state.exp < c.unlockExpCost)
    return showToast(`Need ${c.unlockExpCost} exp`);
  state.exp -= c.unlockExpCost;
  state.unlockedCreatures.push(id);
  updateResourceHUD();
  renderToolbar();
}

function renderCreaturePalette() {
  const levelInfo = ProgressionRegistry.getUnderlordLevel(state.totalExpEarned);
  const roster = Object.values(ProgressionRegistry.CREATURE_ROSTER);

  return roster
    .map((c) => {
      const isUnlocked = state.unlockedCreatures.includes(c.id);
      const meetsLevel = levelInfo.level >= c.requiredLevel;

      if (!isUnlocked) {
        return `
                <button onclick="unlockCreature('${c.id}')" ${!meetsLevel ? "disabled" : ""}
                    class="dk-btn px-2.5 py-1.5 rounded flex flex-col items-center min-w-[88px] ${!meetsLevel ? "opacity-50" : ""}">
                    <span class="text-base">🔒 ${c.icon}</span>
                    <span class="text-[10px] font-bold">${c.name}</span>
                    <span class="text-[9px] text-purple-300">
                        ${meetsLevel ? `Unlock ${c.unlockExpCost}exp` : `Req Lv.${c.requiredLevel}`}
                    </span>
                </button>`;
      }

      return `
            <button onclick="state.selectedTool='${c.id}';renderToolbar()"
                class="dk-btn px-2.5 py-1.5 rounded flex flex-col items-center min-w-[88px] ${state.selectedTool === c.id ? "active" : ""}">
                <span class="text-base">${c.icon}</span>
                <span class="text-[10px] font-bold">${c.name}</span>
                <span class="text-[9px] text-amber-400">
                    ${c.recruitCost.gold}g${c.recruitCost.diamonds ? ` + ${c.recruitCost.diamonds}d` : ""}
                </span>
            </button>`;
    })
    .join("");
}

function renderToolbar() {
  ["terrain", "creatures", "loot_traps"].forEach((c) => {
    const el = document.getElementById("tab-" + c);
    if (el) el.classList.toggle("active", c === state.activeCategory);
  });

  const row = document.getElementById("tool-buttons-row");
  if (!row) return;

  row.innerHTML =
    state.activeCategory === "creatures"
      ? renderCreaturePalette()
      : TOOLS[state.activeCategory]
          .map(
            (t) => `
        <button onclick="state.selectedTool='${t.id}';renderToolbar()" class="dk-btn px-2.5 py-1.5 rounded flex flex-col items-center min-w-[78px] ${state.selectedTool === t.id ? "active" : ""}">
            <span class="text-base">${t.icon}</span>
            <span class="text-[10px] font-bold">${t.name}</span>
            <span class="text-[9px] text-amber-400">${t.cost ? t.cost + "g" : "Free"}</span>
        </button>
    `,
          )
          .join("");
}

function setToolCategory(c) {
  state.activeCategory = c;
  state.selectedTool = TOOLS[c][0].id;
  renderToolbar();
}

function setLeftTab(tab) {
  document
    .getElementById("left-view-warband")
    ?.classList.toggle("hidden", tab !== "warband");
  document
    .getElementById("left-view-spells")
    ?.classList.toggle("hidden", tab !== "spells");
}

function renderHireRoster() {
  const list = document.getElementById("hire-roster-list");
  if (!list) return;

  list.innerHTML = RAIDER_CATALOG.map(
    (h) => `
        <div class="bg-black/45 border border-stone-700 rounded p-1.5 flex items-center justify-between">
            <div>
                <div class="text-xs font-bold">${h.icon} ${h.name}</div>
                <div class="text-[10px] text-stone-400">${h.role} • HP ${h.hp} • ATK ${h.atk}</div>
            </div>
            <button onclick="hireRaider('${h.id}')" class="dk-btn px-2 py-1 rounded text-[10px] font-bold text-amber-300">+${h.cost}g</button>
        </div>
    `,
  ).join("");
  updateWarbandChips();
}

function hireRaider(id) {
  const h = RAIDER_CATALOG.find((x) => x.id === id);
  if (!h || state.hiredWarband.length >= 8 || state.gold < h.cost) {
    showToast("Cannot hire unit!");
    return;
  }
  state.gold -= h.cost;
  state.hiredWarband.push(id);
  updateResourceHUD();
  updateWarbandChips();
}

function clearWarband() {
  state.hiredWarband = [];
  updateWarbandChips();
}

function updateWarbandChips() {
  const badge = document.getElementById("warband-count-badge");
  const chips = document.getElementById("active-warband-chips");
  if (badge) badge.textContent = `${state.hiredWarband.length}/8`;
  if (chips) {
    chips.innerHTML = state.hiredWarband
      .map((id) => {
        const h = RAIDER_CATALOG.find((x) => x.id === id);
        return `<span class="bg-sky-950 border border-sky-700 text-sky-200 text-[10px] px-1.5 py-0.5 rounded">${h.icon} ${h.role}</span>`;
      })
      .join("");
  }
}

function renderSpellbook() {
  const list = document.getElementById("spellbook-list");
  if (!list) return;

  list.innerHTML = SPELL_CATALOG.map((s) => {
    const unlocked = state.unlockedSpells.includes(s.id);
    const active = state.activeSpell === s.id;
    return `
            <div class="bg-black/45 border ${active ? "border-cyan-400" : "border-stone-700"} rounded p-2 flex items-center justify-between">
                <div>
                    <div class="text-xs font-bold text-cyan-200">${s.icon} ${s.name}</div>
                    <div class="text-[10px] text-stone-400">${s.desc}</div>
                </div>
                <button onclick="unlockOrSelectSpell('${s.id}')" class="dk-btn px-2 py-1 rounded text-[10px] font-bold ${unlocked ? "text-cyan-300" : "text-purple-300"}">
                    ${unlocked ? (active ? "Targeting..." : s.manaCost + "d") : "Unlock " + s.expCost + "exp"}
                </button>
            </div>
        `;
  }).join("");
}

function openLanModal() {
  const m = document.getElementById("lan-modal");
  if (m) m.classList.replace("hidden", "flex");
  renderWorldMaps();
  renderLanPeerList();
}

function closeModal(id) {
  const m = document.getElementById(id);
  if (m) m.classList.replace("flex", "hidden");
}

function spawnParticles(gx, gz, colorHex, count = 10) {
  const pos = gridToWorld(gx, gz);
  const geo = new THREE.BoxGeometry(0.14, 0.14, 0.14);
  const mat = new THREE.MeshBasicMaterial({ color: colorHex });
  for (let i = 0; i < count; i++) {
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(pos.x, 0.6, pos.z);
    scene.add(mesh);
    state.particles.push({
      mesh,
      vx: (Math.random() - 0.5) * 4,
      vy: 2 + Math.random() * 3,
      vz: (Math.random() - 0.5) * 4,
      life: 0.6,
    });
  }
}

function showDamagePopup(wx, wy, wz, text, color) {
  const vec = new THREE.Vector3(wx, wy, wz).project(camera);
  if (vec.z > 1) return;
  const layer = document.getElementById("floating-ui-layer");
  if (!layer) return;

  const el = document.createElement("div");
  el.className = "damage-popup";
  el.style.left = `${(vec.x * 0.5 + 0.5) * window.innerWidth}px`;
  el.style.top = `${(-(vec.y * 0.5) + 0.5) * window.innerHeight}px`;
  el.style.color = color;
  el.textContent = text;
  layer.appendChild(el);
  setTimeout(() => el.remove(), 950);
}

function addLog(msg, cls = "text-stone-300") {
  const box = document.getElementById("event-log");
  if (!box) return;
  const d = document.createElement("div");
  d.className = cls;
  d.textContent = msg;
  box.appendChild(d);
  box.scrollTop = box.scrollHeight;
}

function showToast(msg) {
  const b = document.getElementById("toast-box");
  const t = document.getElementById("toast-msg");
  if (!b || !t) return;
  t.textContent = msg;
  b.style.opacity = "1";
  clearTimeout(window._toastTimer);
  window._toastTimer = setTimeout(() => {
    b.style.opacity = "0";
  }, 2500);
}

function uid() {
  return Math.random().toString(36).slice(2, 9);
}

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  const elapsed = clock.getElapsedTime();

  // WASD / Arrow Camera Panning
  const panSpeed = 18 * dt;
  const forward = new THREE.Vector3();
  camera.getWorldDirection(forward);
  forward.y = 0;
  forward.normalize();
  const right = new THREE.Vector3()
    .crossVectors(forward, new THREE.Vector3(0, 1, 0))
    .normalize();

  if (keysPressed["w"] || keysPressed["arrowup"]) {
    camera.position.addScaledVector(forward, panSpeed);
    controls.target.addScaledVector(forward, panSpeed);
  }
  if (keysPressed["s"] || keysPressed["arrowdown"]) {
    camera.position.addScaledVector(forward, -panSpeed);
    controls.target.addScaledVector(forward, -panSpeed);
  }
  if (keysPressed["a"] || keysPressed["arrowleft"]) {
    camera.position.addScaledVector(right, -panSpeed);
    controls.target.addScaledVector(right, -panSpeed);
  }
  if (keysPressed["d"] || keysPressed["arrowright"]) {
    camera.position.addScaledVector(right, panSpeed);
    controls.target.addScaledVector(right, panSpeed);
  }

  controls.update();
  tickResources(dt);

  // Animate Dungeon Heart & Hero Portal
  for (let z = 0; z < GRID_SIZE; z++) {
    for (let x = 0; x < GRID_SIZE; x++) {
      const anim = tileMeshes[z]?.[x]?.userData?.animated;
      if (anim) anim.rotation.y += dt * 1.8;
    }
  }

  // Update Raid Simulation & Unit Meshes
  if (state.isRaiding) {
    stepRaidSimulation(dt);
    for (const u of state.raidUnits) {
      if (u.hp <= 0 || u.extracted) continue;
      const m = raidUnitMeshes.get(u.id);
      if (m)
        m.position.set(u.x, Math.abs(Math.sin(elapsed * 9 + u.x)) * 0.1, u.z);
      const hb = document.getElementById("hp_" + u.id);
      if (hb) {
        const vec = new THREE.Vector3(u.x, 1.75, u.z).project(camera);
        if (vec.z <= 1) {
          hb.style.left = `${(vec.x * 0.5 + 0.5) * window.innerWidth}px`;
          hb.style.top = `${(-(vec.y * 0.5) + 0.5) * window.innerHeight}px`;
        }
      }
    }
  }

  // Update Particles
  for (let i = state.particles.length - 1; i >= 0; i--) {
    const pt = state.particles[i];
    pt.life -= dt;
    pt.vy -= 9.8 * dt;
    pt.mesh.position.x += pt.vx * dt;
    pt.mesh.position.y += pt.vy * dt;
    pt.mesh.position.z += pt.vz * dt;
    if (pt.life <= 0) {
      scene.remove(pt.mesh);
      state.particles.splice(i, 1);
    }
  }

  renderer.render(scene, camera);
}

// Bootstrap on Page Load
window.onload = function () {
  renderToolbar();
  renderHireRoster();
  renderSpellbook();
  initThreeJS();
  renderWorldMaps();
  initSocketLAN();
  animate();
};
