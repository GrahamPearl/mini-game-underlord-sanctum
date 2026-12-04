/**
 * Underlord's Sanctum - Node.js + Express + Socket.IO LAN Server
 *
 * Features:
 * 1. Serves the static frontend from ./public on all local network interfaces (0.0.0.0)
 * 2. Broadcasts live World Map & LAN Keeper lobby updates via Socket.IO
 * 3. Persists published dungeon layouts to ./data/dungeons.json so neighbors
 *    can raid saved dungeon snapshots even when the owner is offline.
 */

const express = require('express');
const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');
const { Server } = require('socket.io');

const ProgressionRegistry = require('./public/js/progressionData.js');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
    cors: {
        origin: '*'
    }
});

const PORT = process.env.PORT || 3000;
const PUBLIC_DIR = path.join(__dirname, 'public');
const DATA_DIR = path.join(__dirname, 'data');
const SNAPSHOT_FILE = path.join(DATA_DIR, 'dungeons.json');

// Serve static client files (index.html, css/, js/)
app.use(express.static(PUBLIC_DIR));
app.use(express.json({ limit: '2mb' }));

// Ensure persistent snapshot directory exists
if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
}

// Load saved dungeon snapshots from disk on startup
const savedDungeons = new Map();
if (fs.existsSync(SNAPSHOT_FILE)) {
    try {
        const raw = JSON.parse(fs.readFileSync(SNAPSHOT_FILE, 'utf8'));
        for (const [keeperId, record] of Object.entries(raw)) {
            savedDungeons.set(keeperId, {
                ...record,
                online: false,
                socketId: null
            });
        }
        console.log(`[Snapshot Store] Loaded ${savedDungeons.size} dungeon(s) from disk.`);
    } catch (err) {
        console.warn('[Snapshot Store] Failed to parse dungeons.json:', err.message);
    }
}

/**
 * Save all published dungeons to ./data/dungeons.json for offline raiding
 */
function persistSnapshotsToDisk() {
    try {
        const serializable = {};
        for (const [keeperId, record] of savedDungeons.entries()) {
            serializable[keeperId] = {
                keeperId: record.keeperId,
                name: record.name,
                biome: record.biome,
                wx: record.wx,
                wz: record.wz,
                grid: record.grid,
                entities: record.entities,
                updatedAt: record.updatedAt
            };
        }
        fs.writeFileSync(SNAPSHOT_FILE, JSON.stringify(serializable, null, 2), 'utf8');
    } catch (err) {
        console.error('[Snapshot Store] Error writing dungeons.json:', err.message);
    }
}

/**
 * Build lightweight metadata list for the HUD World Mini-Map and LAN Lobby
 */
function getWorldLobbySummary() {
    return Array.from(savedDungeons.values()).map((d) => {
        const entities = Array.isArray(d.entities) ? d.entities : [];
        const defenders = entities.filter((e) => e.category === 'creatures').length;
        const treasure = entities.reduce(
            (sum, e) => sum + (e.goldVal || e.value || 0) + (e.diamondVal || 0) * 2 + (e.expVal || 0),
            0
        );

        return {
            keeperId: d.keeperId,
            name: d.name,
            biome: d.biome,
            wx: d.wx,
            wz: d.wz,
            online: Boolean(d.online),
            defenders,
            treasure,
            updatedAt: d.updatedAt
        };
    });
}

// REST endpoint for inspecting saved world dungeons
app.get('/api/world', (_req, res) => {
    res.json({
        count: savedDungeons.size,
        keepers: getWorldLobbySummary()
    });
});

// Socket.IO Real-Time LAN & Snapshot Sync
io.on('connection', (socket) => {
    let boundKeeperId = null;
    console.log(`[LAN +] Client connected: ${socket.id}`);

    // Immediately send current World Map peers to newly connected client
    socket.emit('world_lobby_update', getWorldLobbySummary());

    // Publish or update a player's dungeon map & world coordinates
    socket.on('publish_dungeon', (payload) => {
        if (!payload || !payload.keeperId || !Array.isArray(payload.grid)) {
            socket.emit('raid_error', { message: 'Invalid dungeon payload.' });
            return;
        }

        boundKeeperId = String(payload.keeperId);

        const record = {
            keeperId: boundKeeperId,
            socketId: socket.id,
            name: String(payload.name || `Keeper_${boundKeeperId.slice(0, 4)}`).slice(0, 32),
            biome: String(payload.biome || 'Volcanic Basalt'),
            wx: typeof payload.wx === 'number' ? payload.wx : 2,
            wz: typeof payload.wz === 'number' ? payload.wz : 2,
            grid: payload.grid,
            entities: Array.isArray(payload.entities) ? payload.entities : [],
            online: true,
            updatedAt: Date.now()
        };

        savedDungeons.set(boundKeeperId, record);
        persistSnapshotsToDisk();

        io.emit('world_lobby_update', getWorldLobbySummary());
        console.log(`[World Map] Published dungeon for ${record.name} (${record.biome} @ ${record.wx},${record.wz})`);
    });

    // Load a target Keeper's dungeon for invasion (supports both online peers & offline snapshots)
    socket.on('request_dungeon_snapshot', ({ targetKeeperId }) => {
        const target = savedDungeons.get(targetKeeperId);
        if (!target) {
            socket.emit('raid_error', { message: 'Target dungeon snapshot not found.' });
            return;
        }

        socket.emit('dungeon_snapshot_loaded', {
            keeperId: target.keeperId,
            name: target.name,
            biome: target.biome,
            wx: target.wx,
            wz: target.wz,
            online: target.online,
            grid: target.grid,
            entities: target.entities
        });

        // Alert the defender in real time if they are currently online on LAN
        if (target.online && target.socketId && target.socketId !== socket.id) {
            io.to(target.socketId).emit('under_attack_alert', {
                attackerSocket: socket.id,
                message: 'A neighboring Keeper is raiding your dungeon snapshot!'
            });
        }
    });

    // Report raid outcome back to defender if online
    socket.on('raid_completed', ({ targetKeeperId, stolenGold = 0, stolenDiamonds = 0, stolenExp = 0 }) => {
        const target = savedDungeons.get(targetKeeperId);
        if (target && target.online && target.socketId) {
            io.to(target.socketId).emit('raid_defense_report', {
                stolenGold,
                stolenDiamonds,
                stolenExp
            });
        }
    });

    // Mark Keeper offline on disconnect while preserving their saved snapshot on the World Map
    socket.on('disconnect', () => {
        if (boundKeeperId && savedDungeons.has(boundKeeperId)) {
            const record = savedDungeons.get(boundKeeperId);
            record.online = false;
            record.socketId = null;
            savedDungeons.set(boundKeeperId, record);
            persistSnapshotsToDisk();
            io.emit('world_lobby_update', getWorldLobbySummary());
        }
        console.log(`[LAN -] Client disconnected: ${socket.id}`);
    });
});

// Start LAN HTTP + WebSocket Server
server.listen(PORT, '0.0.0.0', () => {
    const nets = os.networkInterfaces();
    const lanIp = Object.values(nets)
        .flat()
        .find((iface) => iface && iface.family === 'IPv4' && !iface.internal)?.address;

    console.log('==========================================================');
    console.log(" Underlord's Sanctum - LAN Server Running");
    console.log(` Local URL:   http://localhost:${PORT}`);
    if (lanIp) {
        console.log(` Network URL: http://${lanIp}:${PORT}`);
    }
    console.log('==========================================================');
});