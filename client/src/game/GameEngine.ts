import { GameState, TankState, BulletState, Cell } from '../protocol';
import { Tank, Bullet, GameMap, InputHandler, InputState, TANK_SIZE, CELL } from './InputHandler';

export class GameEngine {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  playerId: string | null = null;
  nickname: string = '';
  roomId: string = '';
  tanks = new Map<string, Tank>();
  bullets = new Map<string, Bullet>();
  gameMap: GameMap | null = null;
  input = new InputHandler();
  width = 800;
  height = 600;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d')!;
    this.canvas.width = this.width;
    this.canvas.height = this.height;
  }

  setPlayerId(id: string) {
    this.playerId = id;
  }

  setNickname(name: string) {
    this.nickname = name;
  }

  setTanks(tanks: TankState[]) {
    this.tanks.clear();
    let i = 0;
    for (const t of tanks) {
      this.tanks.set(t.id, new Tank(t.id, t.nickname, t.x, t.y, t.angle, i === 0 ? '#e74c3c' : '#3498db'));
      i++;
    }
  }

  applyState(state: GameState) {
    this.roomId = state.roomId;
    this.width = state.width;
    this.height = state.height;
    this.canvas.width = this.width;
    this.canvas.height = this.height;
    this.gameMap = new GameMap(state.width, state.height, state.cells);

    this.tanks.clear();
    let i = 0;
    for (const t of state.tanks) {
      this.tanks.set(t.id, new Tank(t.id, t.nickname, t.x, t.y, t.angle, i === 0 ? '#e74c3c' : '#3498db'));
      this.tanks.get(t.id)!.hp = t.hp;
      this.tanks.get(t.id)!.alive = t.alive;
      i++;
    }

    this.bullets.clear();
    for (const b of state.bullets) {
      this.bullets.set(b.id, new Bullet(b.id, b.x, b.y, b.angle));
    }
  }

  onEvent(payload: { type: string; data: any }) {
    if (payload.type === 'destroy') {
      // handled by state sync; could add particle effect here
    }
  }

  update(dt: number) {
    if (!this.playerId) { console.log('no playerId'); return; }
    const myTank = this.tanks.get(this.playerId);
    if (!myTank || !myTank.alive) { console.log('no tank', this.playerId); return; }

    const sendInput = (window as any).__sendInput;
    if (sendInput) sendInput(this.playerId, this.input);
  }

  render() {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.width, this.height);

    if (this.gameMap) this.gameMap.draw(ctx);

    for (const bullet of this.bullets.values()) {
      ctx.fillStyle = '#f1c40f';
      ctx.beginPath();
      ctx.arc(bullet.x, bullet.y, 4, 0, Math.PI * 2);
      ctx.fill();
    }

    for (const tank of this.tanks.values()) {
      ctx.save();
      ctx.translate(tank.x, tank.y);
      ctx.rotate(tank.angle);
      // body
      ctx.fillStyle = tank.id === this.playerId ? '#2ecc71' : tank.color;
      ctx.fillRect(-TANK_SIZE / 2, -TANK_SIZE / 2, TANK_SIZE, TANK_SIZE);
      // turret
      ctx.rotate(tank.turretAngle - tank.angle);
      ctx.fillStyle = '#555';
      ctx.fillRect(-6, -10, 12, 20);
      ctx.restore();

      // hp bar
      ctx.fillStyle = '#333';
      ctx.fillRect(tank.x - TANK_SIZE / 2, tank.y + TANK_SIZE / 2 + 4, TANK_SIZE, 4);
      ctx.fillStyle = tank.hp > 50 ? '#2ecc71' : '#e74c3c';
      ctx.fillRect(tank.x - TANK_SIZE / 2, tank.y + TANK_SIZE / 2 + 4, (tank.hp / 100) * TANK_SIZE, 4);

      // nickname
      ctx.fillStyle = '#eee';
      ctx.textAlign = 'center';
      ctx.font = '12px sans-serif';
      ctx.fillText(tank.nickname, tank.x, tank.y - TANK_SIZE / 2 - 6);
    }
  }
}
