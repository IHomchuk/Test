import { Cell, CellType } from '../protocol';

export const CELL = 20;
export const TANK_SIZE = 28;

export interface InputState {
  up: boolean;
  down: boolean;
  left: boolean;
  right: boolean;
  shoot: boolean;
}

export class InputHandler {
  public input: InputState = { up: false, down: false, left: false, right: false, shoot: false };

  constructor() {
    const onKey = (code: string, value: boolean) => {
      console.log('key', code, value);
      switch (code) {
        case 'ArrowUp': this.input.up = value; break;
        case 'ArrowDown': this.input.down = value; break;
        case 'ArrowLeft': this.input.left = value; break;
        case 'ArrowRight': this.input.right = value; break;
        case 'Space': this.input.shoot = value; break;
      }
    };
    window.addEventListener('keydown', (e) => onKey(e.code, true));
    window.addEventListener('keyup', (e) => onKey(e.code, false));
    // prevent space scroll
    window.addEventListener('keydown', (e) => { if (e.code === 'Space') e.preventDefault(); });
  }
}

export class Tank {
  id: string;
  nickname: string;
  x: number;
  y: number;
  angle: number;
  turretAngle: number;
  hp: number;
  alive: boolean;
  color: string;

  constructor(id: string, nickname: string, x: number, y: number, angle: number, color: string) {
    this.id = id;
    this.nickname = nickname;
    this.x = x;
    this.y = y;
    this.angle = angle;
    this.turretAngle = angle;
    this.hp = 100;
    this.alive = true;
    this.color = color;
  }
}

export class Bullet {
  id: string;
  x: number;
  y: number;
  angle: number;
  ttl: number;

  constructor(id: string, x: number, y: number, angle: number) {
    this.id = id;
    this.x = x;
    this.y = y;
    this.angle = angle;
    this.ttl = 60;
  }
}

export class GameMap {
  width: number;
  height: number;
  cells: Cell[][];

  constructor(width: number, height: number, cells: Cell[][]) {
    this.width = width;
    this.height = height;
    this.cells = cells;
  }

  draw(ctx: CanvasRenderingContext2D) {
    for (let y = 0; y < this.cells.length; y++) {
      for (let x = 0; x < this.cells[y].length; x++) {
        const cell = this.cells[y][x];
        const px = x * CELL;
        const py = y * CELL;
        ctx.lineWidth = 1;
        ctx.strokeStyle = '#333';
        ctx.strokeRect(px, py, CELL, CELL);
        if (cell.type === 'empty') continue;
        if (cell.type === 'brick') {
          ctx.fillStyle = cell.hp > 0 ? '#8b5a2b' : '#444';
          ctx.fillRect(px + 1, py + 1, CELL - 2, CELL - 2);
        } else if (cell.type === 'water') {
          ctx.fillStyle = '#4a90e2';
          ctx.fillRect(px, py, CELL, CELL);
        } else if (cell.type === 'bush') {
          ctx.fillStyle = '#2d5a27';
          ctx.beginPath();
          ctx.arc(px + CELL / 2, py + CELL / 2, CELL / 2 - 2, 0, Math.PI * 2);
          ctx.fill();
        } else if (cell.type === 'steel') {
          ctx.fillStyle = '#666';
          ctx.fillRect(px + 2, py + 2, CELL - 4, CELL - 4);
        }
      }
    }
  }
}
