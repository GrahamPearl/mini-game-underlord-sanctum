/**
 * Underlord's Sanctum - Offline Fallback & Local Snapshot Engine
 * Designed for ./public/js/offlineFallback.js
 *
 * Allows the game to run offline when:
 * 1. No LAN server.js is running (or socket.io is disconnected)
 * 2. External CDN scripts (Tailwind, Three.js, OrbitControls, Google Fonts) are unreachable
 * 3. Players want pre-seeded neighboring dungeon snapshots stored in localStorage
 */

(function (global) {
    'use strict';

    const STORAGE_KEY = 'underlords_offline_snapshots_v1';

    // Fallback 2D canvas renderer if WebGL / Three.js fails to load offline
    function mountCanvasFallbackIfNeeded(state) {
        if (typeof THREE !== 'undefined') return false;

        const container = document.getElementById('canvas-container');
        if (!container) return false;

        container.innerHTML = '';
        const canvas = document.createElement('canvas');
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
        container.appendChild(canvas);

        const ctx = canvas.getContext('2d');
        const draw2D = () => {
            canvas.width = window.innerWidth;
            canvas.height = window.innerHeight;
            ctx.fillStyle = '#09070d';
            ctx.fillRect(0, 0, canvas.width, canvas.height);

            const gridN = (state && state.grid && state.grid.length) || 20;
            const size = Math.min(canvas.width, canvas.height) * 0.72 / gridN;
            const ox = (canvas.width - size * gridN) / 2;
            const oy = (canvas.height - size * gridN) / 2;

            const colors = {
                0: '#18181b', 1: '#4a3525', 2: '#26222c', 3: '#854d0e',
                4: '#7f1d1d', 5: '#7e22ce', 6: '#0284c7', 7: '#0e7490', 8: '#581c87'
            };

            if (state && Array.isArray(state.grid)) {
                for (let z = 0; z < gridN; z++) {
                    for (let x = 0; x < gridN; x++) {
                        ctx.fillStyle = colors[state.grid[z][x]] || '#26222c';
                        ctx.fillRect(ox + x * size, oy + z * size, size - 1, size - 1);
                    }
                }
            }

            if (state && Array.isArray(state.entities)) {
                state.entities.forEach((ent) => {
                    ctx.fillStyle = ent.category === 'creatures' ? '#f87171' : '#fbbf24';
                    ctx.beginPath();
                    ctx.arc(ox + (ent.x + 0.5) * size, oy + (ent.z + 0.5) * size, size * 0.28, 0, Math.PI * 2);
                    ctx.fill();
                });
            }

            requestAnimationFrame(draw2D);
        };

        draw2D();
        return true;
    }

    function createDefaultOfflineSnapshots() {
        const makeGrid = (portal, heart, rooms = []) => {
            const g = Array.from({ length: 20 }, (_, z) =>
                Array.from({ length: 20 }, (_, x) =>
                    (x === 0 || x === 19 || z === 0 || z === 19) ? 0 : 1
                )
            );
            for (let z = 2; z <= 17; z++) {
                for (let x = 8; x <= 11; x++) g[z][x] = 2;
            }
            rooms.forEach(([x1, z1, x2, z2, type]) => {
                for (let z = z1; z <= z2; z++) {
                    for (let x = x1; x <= x2; x++) g[z][x] = type;
                }
            });
            g[portal.z][portal.x] = 6;
            g[heart.z][heart.x] = 5;
            return g;
        };

        return {
            npc_basalt_keep: {
                keeperId: 'npc_basalt_keep',
                name: 'Offline Sanctum: Basalt Keep',
                biome: 'Volcanic Basalt',
                wx: 1,
                wz: 1,
                online: false,
                grid: makeGrid({ x: 9, z: 2 }, { x: 9, z: 16 }, [[5, 8, 7, 10, 3], [12, 8, 14, 10, 7]]),
                entities: [
                    { id: 'off_1', category: 'loot_traps', type: 'gold_chest', x: 6, z: 9, goldVal: 500 },
                    { id: 'off_2', category: 'loot_traps', type: 'diamond_node', x: 13, z: 9, diamondVal: 150 },
                    { id: 'off_3', category: 'loot_traps', type: 'spike_trap', x: 9, z: 6, damage: 55, cooldown: 5, armTimer: 0, cdTimer: 0 },
                    { id: 'off_4', category: 'creatures', type: 'bile_demon', x: 9, z: 13 },
                    { id: 'off_5', category: 'creatures', type: 'warlock', x: 10, z: 14 }
                ]
            },
            npc_frost_crypt: {
                keeperId: 'npc_frost_crypt',
                name: 'Offline Sanctum: Frost Crypt',
                biome: 'Frost Peaks',
                wx: 4,
                wz: 2,
                online: false,
                grid: makeGrid({ x: 10, z: 2 }, { x: 10, z: 16 }, [[5, 10, 7, 13, 3], [12, 10, 14, 13, 8]]),
                entities: [
                    { id: 'off_6', category: 'loot_traps', type: 'gold_chest', x: 6, z: 11, goldVal: 500 },
                    { id: 'off_7', category: 'loot_traps', type: 'knowledge_tome', x: 13, z: 11, expVal: 120 },
                    { id: 'off_8', category: 'loot_traps', type: 'frost_trap', x: 10, z: 7, damage: 30, cooldown: 6, armTimer: 0, cdTimer: 0 },
                    { id: 'off_9', category: 'creatures', type: 'dark_cleric', x: 10, z: 14 },
                    { id: 'off_10', category: 'creatures', type: 'goblin_sapper', x: 9, z: 12 }
                ]
            }
        };
    }

    const OfflineEngine = {
        loadSnapshots() {
            try {
                const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
                if (saved && typeof saved === 'object') return saved;
            } catch (_) {}
            const seeded = createDefaultOfflineSnapshots();
            this.saveSnapshots(seeded);
            return seeded;
        },

        saveSnapshots(mapObj) {
            try {
                localStorage.setItem(STORAGE_KEY, JSON.stringify(mapObj));
            } catch (_) {}
        },

        publishLocalSnapshot(state) {
            const all = this.loadSnapshots();
            all[state.keeperId] = {
                keeperId: state.keeperId,
                name: state.keeperName + ' (Local Save)',
                biome: state.biome,
                wx: state.wx,
                wz: state.wz,
                online: false,
                grid: state.grid,
                entities: state.entities,
                updatedAt: Date.now()
            };
            this.saveSnapshots(all);
            return this.getLobbySummaries(state.keeperId);
        },

        getLobbySummaries(selfId) {
            const all = this.loadSnapshots();
            return Object.values(all)
                .filter((d) => d.keeperId !== selfId)
                .map((d) => ({
                    keeperId: d.keeperId,
                    name: d.name,
                    biome: d.biome,
                    wx: d.wx,
                    wz: d.wz,
                    online: false,
                    defenders: (d.entities || []).filter((e) => e.category === 'creatures').length,
                    treasure: (d.entities || []).reduce(
                        (s, e) => s + (e.goldVal || 0) + (e.diamondVal || 0) * 2 + (e.expVal || 0),
                        0
                    )
                }));
        },

        getSnapshot(targetKeeperId) {
            const all = this.loadSnapshots();
            return all[targetKeeperId] || null;
        },

        mountCanvasFallbackIfNeeded
    };

    global.OfflineEngine = OfflineEngine;
}(typeof window !== 'undefined' ? window : this));