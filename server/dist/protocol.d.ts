export type CellType = 'empty' | 'brick' | 'water' | 'bush' | 'steel';
export interface Vec2 {
    x: number;
    y: number;
}
export interface TankState {
    id: string;
    nickname: string;
    x: number;
    y: number;
    angle: number;
    turretAngle: number;
    hp: number;
    alive: boolean;
    cooldown: number;
}
export interface BulletState {
    id: string;
    ownerId: string;
    x: number;
    y: number;
    angle: number;
    speed: number;
    ttl: number;
}
export interface Cell {
    type: CellType;
    hp: number;
}
export interface GameState {
    roomId: string;
    width: number;
    height: number;
    cells: Cell[][];
    tanks: TankState[];
    bullets: BulletState[];
    winner: string | null;
    timer: number;
    started: boolean;
}
export interface InputState {
    up: boolean;
    down: boolean;
    left: boolean;
    right: boolean;
    shoot: boolean;
}
export interface PlayerJoin {
    roomId: string;
    nickname: string;
}
export interface ServerToClientEvents {
    'state': (state: GameState) => void;
    'event': (payload: {
        type: 'hit' | 'destroy' | 'spawn' | 'round_end';
        data: any;
    }) => void;
    'error': (message: string) => void;
    'joined': (playerId: string, tanks: TankState[]) => void;
}
export interface ClientToServerEvents {
    'join': (payload: PlayerJoin) => void;
    'input': (payload: {
        tankId: string;
        input: InputState;
    }) => void;
    'ready': () => void;
    'leave': () => void;
}
