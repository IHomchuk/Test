"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Room = exports.RoomManager = void 0;
const socketHandler_1 = require("../network/socketHandler");
const TANK_SIZE = 28;
const BULLET_SPEED = 6;
const BULLET_TTL = 60;
const COOLDOWN = 20;
const MAP_W = 40;
const MAP_H = 30;
const CELL = 20;
class RoomManager {
    rooms = new Map();
    getOrCreate(roomId) {
        let room = this.rooms.get(roomId);
        if (!room) {
            room = new Room(roomId);
            this.rooms.set(roomId, room);
        }
        return room;
    }
    get(roomId) {
        return this.rooms.get(roomId);
    }
}
exports.RoomManager = RoomManager;
class Room {
    roomId;
    players = new Map();
    tanks = new Map();
    bullets = new Map();
    cells = [];
    winner = null;
    timer = 0;
    started = false;
    tickInterval = null;
    nextBulletId = 0;
    constructor(roomId) {
        this.roomId = roomId;
        this.resetMap();
    }
    get playerCount() {
        return this.players.size;
    }
    resetMap() {
        this.cells = Array.from({ length: MAP_H }, () => Array.from({ length: MAP_W }, () => ({ type: 'empty', hp: 0 })));
        for (let x = 0; x < MAP_W; x++) {
            this.cells[0][x] = { type: 'steel', hp: 999 };
            this.cells[MAP_H - 1][x] = { type: 'steel', hp: 999 };
        }
        for (let y = 0; y < MAP_H; y++) {
            this.cells[y][0] = { type: 'steel', hp: 999 };
            this.cells[y][MAP_W - 1] = { type: 'steel', hp: 999 };
        }
        const place = (type, count, hp = 1) => {
            for (let i = 0; i < count; i++) {
                let placed = false;
                for (let attempt = 0; attempt < 100 && !placed; attempt++) {
                    const x = 1 + Math.floor(Math.random() * (MAP_W - 2));
                    const y = 1 + Math.floor(Math.random() * (MAP_H - 2));
                    if (this.cells[y][x].type === 'empty') {
                        this.cells[y][x] = { type, hp };
                        placed = true;
                    }
                }
            }
        };
        place('brick', 40, 1);
        place('water', 15, 0);
        place('bush', 20, 0);
    }
    addPlayer(playerId, nickname) {
        if (this.playerCount >= 2)
            return null;
        this.players.set(playerId, { nickname, ready: false });
        const isFirst = this.playerCount === 1;
        const x = isFirst ? 3 * CELL : (MAP_W - 4) * CELL;
        const y = isFirst ? 3 * CELL : (MAP_H - 4) * CELL;
        const angle = isFirst ? 0 : Math.PI;
        const tank = {
            id: playerId,
            nickname,
            x,
            y,
            angle,
            turretAngle: angle,
            hp: 100,
            alive: true,
            cooldown: 0,
        };
        this.tanks.set(playerId, tank);
        this.start();
        return tank;
    }
    removePlayer(playerId) {
        this.players.delete(playerId);
        this.tanks.delete(playerId);
        this.winner = null;
        this.started = false;
        this.stopTick();
    }
    setInput(playerId, input) {
        const tank = this.tanks.get(playerId);
        if (!tank || !tank.alive)
            return;
        tank.cooldown = Math.max(0, tank.cooldown - 1);
        tank._input = input;
        if (input.shoot && tank.cooldown <= 0) {
            this.shoot(tank);
        }
    }
    setReady(playerId) {
        const p = this.players.get(playerId);
        if (p)
            p.ready = true;
        if (this.playerCount === 2 && [...this.players.values()].every((p) => p.ready)) {
            this.start();
        }
    }
    shoot(tank) {
        tank.cooldown = COOLDOWN;
        const bullet = {
            id: `b_${this.nextBulletId++}`,
            ownerId: tank.id,
            x: tank.x,
            y: tank.y,
            angle: tank.turretAngle,
            speed: BULLET_SPEED,
            ttl: BULLET_TTL,
        };
        this.bullets.set(bullet.id, bullet);
    }
    start() {
        if (this.started)
            return;
        this.started = true;
        this.winner = null;
        this.timer = 0;
        this.resetMap();
        const ids = Array.from(this.tanks.keys());
        for (let i = 0; i < ids.length; i++) {
            const tank = this.tanks.get(ids[i]);
            const x = i === 0 ? 3 * CELL : (MAP_W - 4) * CELL;
            const y = i === 0 ? 3 * CELL : (MAP_H - 4) * CELL;
            tank.x = x;
            tank.y = y;
            tank.angle = i === 0 ? 0 : Math.PI;
            tank.turretAngle = tank.angle;
            tank.hp = 100;
            tank.alive = true;
            tank.cooldown = 0;
        }
        this.tickInterval = setInterval(() => this.tick(), 1000 / 30);
    }
    stopTick() {
        if (this.tickInterval) {
            clearInterval(this.tickInterval);
            this.tickInterval = null;
        }
    }
    tick() {
        this.timer++;
        const tanks = Array.from(this.tanks.values());
        const bullets = Array.from(this.bullets.values());
        for (const tank of tanks) {
            if (!tank.alive)
                continue;
            const input = tank._input || { up: false, down: false, left: false, right: false, shoot: false };
            let dx = 0, dy = 0;
            if (input.up)
                dy = -2;
            if (input.down)
                dy = 2;
            if (input.left)
                dx = -2;
            if (input.right)
                dx = 2;
            if (dx !== 0 || dy !== 0) {
                const nx = tank.x + dx;
                const ny = tank.y + dy;
                if (!this.collidesTank(tank.id, nx, ny)) {
                    tank.x = nx;
                    tank.y = ny;
                    tank.angle = Math.atan2(dy, dx);
                    tank.turretAngle = tank.angle;
                }
            }
        }
        for (const bullet of bullets) {
            bullet.x += Math.cos(bullet.angle) * bullet.speed;
            bullet.y += Math.sin(bullet.angle) * bullet.speed;
            bullet.ttl--;
            const cx = Math.floor(bullet.x / CELL);
            const cy = Math.floor(bullet.y / CELL);
            if (cx < 0 || cx >= MAP_W || cy < 0 || cy >= MAP_H) {
                this.bullets.delete(bullet.id);
                continue;
            }
            const cell = this.cells[cy][cx];
            if (cell.type === 'steel' || cell.type === 'water') {
                this.bullets.delete(bullet.id);
                continue;
            }
            if (cell.type === 'brick') {
                cell.hp--;
                if (cell.hp <= 0)
                    cell.type = 'empty';
                this.bullets.delete(bullet.id);
                this.broadcastEvent('destroy', { x: cx, y: cy });
                continue;
            }
            for (const tank of tanks) {
                if (!tank.alive || tank.id === bullet.ownerId)
                    continue;
                const dist = Math.hypot(bullet.x - tank.x, bullet.y - tank.y);
                if (dist < TANK_SIZE) {
                    tank.hp -= 34;
                    this.bullets.delete(bullet.id);
                    this.broadcastEvent('hit', { tankId: tank.id, damage: 34 });
                    if (tank.hp <= 0) {
                        tank.alive = false;
                        const alive = tanks.filter((t) => t.alive);
                        if (alive.length <= 1) {
                            this.winner = alive[0]?.id || null;
                            this.stopTick();
                            this.broadcastEvent('round_end', { winner: this.winner });
                        }
                    }
                    break;
                }
            }
            if (bullet.ttl <= 0)
                this.bullets.delete(bullet.id);
        }
        globalThis.__io?.to(this.roomId).emit('state', this.getState());
    }
    collidesTank(tankId, x, y) {
        const cx = Math.floor(x / CELL);
        const cy = Math.floor(y / CELL);
        if (cx < 0 || cx >= MAP_W || cy < 0 || cy >= MAP_H)
            return true;
        const cell = this.cells[cy][cx];
        if (cell.type === 'steel' || cell.type === 'brick')
            return true;
        for (const [id, tank] of this.tanks) {
            if (id === tankId)
                continue;
            if (!tank.alive)
                continue;
            if (Math.hypot(x - tank.x, y - tank.y) < TANK_SIZE)
                return true;
        }
        return false;
    }
    broadcastEvent(type, data) {
        const io = (0, socketHandler_1.getIO)();
        if (io)
            io.to(this.roomId).emit('event', { type, data });
    }
    getState() {
        return {
            roomId: this.roomId,
            width: MAP_W * CELL,
            height: MAP_H * CELL,
            cells: this.cells,
            tanks: Array.from(this.tanks.values()),
            bullets: Array.from(this.bullets.values()),
            winner: this.winner,
            timer: this.timer,
            started: this.started,
        };
    }
    getTanks() {
        return Array.from(this.tanks.values());
    }
}
exports.Room = Room;
