import { GameState, TankState, BulletState, Cell, CellType } from '../protocol';
import { getIO } from '../network/socketHandler';

const TANK_SIZE = 28;
const BULLET_SPEED = 6;
const BULLET_TTL = 60;
const COOLDOWN = 20;
const MAP_W = 40;
const MAP_H = 30;
const CELL = 20;

export class RoomManager {
  private rooms = new Map<string, Room>();

  getOrCreate(roomId: string): Room {
    let room = this.rooms.get(roomId);
    if (!room) {
      room = new Room(roomId);
      this.rooms.set(roomId, room);
    }
    return room;
  }

  get(roomId: string): Room | undefined {
    return this.rooms.get(roomId);
  }
}

export class Room {
  public roomId: string;
  public players = new Map<string, { nickname: string; ready: boolean }>();
  public tanks = new Map<string, TankState>();
  public bullets = new Map<string, BulletState>();
  public cells: Cell[][] = [];
  public winner: string | null = null;
  public scores = new Map<string, number>();
  public timer = 0;
  public started = false;
  public tickInterval: NodeJS.Timeout | null = null;

  private nextBulletId = 0;

  constructor(roomId: string) {
    this.roomId = roomId;
    this.resetMap();
  }

  get playerCount(): number {
    return this.players.size;
  }

  resetMap() {
    this.cells = Array.from({ length: MAP_H }, () =>
      Array.from({ length: MAP_W }, () => ({ type: 'empty', hp: 0 }))
    );
    for (let x = 0; x < MAP_W; x++) {
      this.cells[0][x] = { type: 'steel', hp: 999 };
      this.cells[MAP_H - 1][x] = { type: 'steel', hp: 999 };
    }
    for (let y = 0; y < MAP_H; y++) {
      this.cells[y][0] = { type: 'steel', hp: 999 };
      this.cells[y][MAP_W - 1] = { type: 'steel', hp: 999 };
    }
    const place = (type: CellType, count: number, hp = 1) => {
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

  addPlayer(playerId: string, nickname: string): TankState | null {
    if (this.playerCount >= 2) return null;
    this.players.set(playerId, { nickname, ready: false });
    this.scores.set(playerId, this.scores.get(playerId) ?? 0);

    const isFirst = this.playerCount === 1;
    const x = isFirst ? 3 * CELL : (MAP_W - 4) * CELL;
    const y = isFirst ? 3 * CELL : (MAP_H - 4) * CELL;
    const angle = isFirst ? 0 : Math.PI;

    const tank: TankState = {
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

    if (this.playerCount === 2) {
      this.start();
    }
    return tank;
  }

  removePlayer(playerId: string) {
    this.players.delete(playerId);
    this.tanks.delete(playerId);
    this.winner = null;
    this.started = false;
    this.stopTick();
  }

  setInput(playerId: string, input: { up: boolean; down: boolean; left: boolean; right: boolean; shoot: boolean }) {
    const tank = this.tanks.get(playerId);
    if (!tank || !tank.alive) return;
    tank.cooldown = Math.max(0, tank.cooldown - 1);
    (tank as any)._input = input;
    if (input.shoot && tank.cooldown <= 0) {
      this.shoot(tank);
    }
  }

  setReady(playerId: string) {
    const p = this.players.get(playerId);
    if (p) p.ready = true;
    if (this.playerCount === 2 && [...this.players.values()].every((p) => p.ready)) {
      this.start();
    } else {
      const opponent = [...this.players.keys()].find((id) => id !== playerId);
      if (opponent) (globalThis as any).__io?.to(opponent).emit('event', { type: 'rematch_request', data: { playerId } });
      (globalThis as any).__io?.to(this.roomId).emit('state', this.getState());
    }
  }

  private shoot(tank: TankState) {
    tank.cooldown = COOLDOWN;
    const bullet: BulletState = {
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
    if (this.started) return;
    for (const p of this.players.values()) p.ready = false;
    this.started = true;
    this.winner = null;
    this.bullets.clear();
    this.timer = 0;
    this.resetMap();
    const ids = Array.from(this.tanks.keys());
    for (let i = 0; i < ids.length; i++) {
      const tank = this.tanks.get(ids[i])!;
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
    console.log('after start hp:', Array.from(this.tanks.values()).map((t) => t.hp));
    this.tickInterval = setInterval(() => this.tick(), 1000 / 30);
  }

  stopTick() {
    if (this.tickInterval) {
      clearInterval(this.tickInterval);
      this.tickInterval = null;
    }
  }

  private tick() {
    this.timer++;
    const tanks = Array.from(this.tanks.values());
    const bullets = Array.from(this.bullets.values());

    for (const tank of tanks) {
      if (!tank.alive) continue;
      const input = (tank as any)._input || { up: false, down: false, left: false, right: false, shoot: false };
      let dx = 0, dy = 0;
      if (input.up) dy = -2;
      if (input.down) dy = 2;
      if (input.left) dx = -2;
      if (input.right) dx = 2;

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
        if (cell.hp <= 0) cell.type = 'empty';
        this.bullets.delete(bullet.id);
        this.broadcastEvent('destroy', { x: cx, y: cy });
        continue;
      }

      for (const tank of tanks) {
        if (!tank.alive || tank.id === bullet.ownerId) continue;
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
              this.started = false;
              this.stopTick();
              if (this.winner) this.scores.set(this.winner, (this.scores.get(this.winner) ?? 0) + 1);
              this.broadcastEvent('round_end', { winner: this.winner });
            }
          }
          break;
        }
      }

      if (bullet.ttl <= 0) this.bullets.delete(bullet.id);
    }

    (globalThis as any).__io?.to(this.roomId).emit('state', this.getState());
  }

  private collidesTank(tankId: string, x: number, y: number): boolean {
    const cx = Math.floor(x / CELL);
    const cy = Math.floor(y / CELL);
    if (cx < 0 || cx >= MAP_W || cy < 0 || cy >= MAP_H) return true;
    const cell = this.cells[cy][cx];
    if (cell.type === 'steel' || cell.type === 'brick') return true;
    for (const [id, tank] of this.tanks) {
      if (id === tankId) continue;
      if (!tank.alive) continue;
      if (Math.hypot(x - tank.x, y - tank.y) < TANK_SIZE) return true;
    }
    return false;
  }

  private broadcastEvent(type: string, data: any) {
    const io = getIO();
    if (io) io.to(this.roomId).emit('event', { type: type as any, data });
  }

  getState(): GameState {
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
      scores: Object.fromEntries(this.scores),
    };
  }

  getTanks(): TankState[] {
    return Array.from(this.tanks.values());
  }
}
