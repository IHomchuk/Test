import { GameState, TankState, BulletState, Cell } from '../protocol';
export declare class RoomManager {
    private rooms;
    getOrCreate(roomId: string): Room;
    get(roomId: string): Room | undefined;
}
export declare class Room {
    roomId: string;
    players: Map<string, {
        nickname: string;
        ready: boolean;
    }>;
    tanks: Map<string, TankState>;
    bullets: Map<string, BulletState>;
    cells: Cell[][];
    winner: string | null;
    timer: number;
    started: boolean;
    tickInterval: NodeJS.Timeout | null;
    private nextBulletId;
    constructor(roomId: string);
    get playerCount(): number;
    resetMap(): void;
    addPlayer(playerId: string, nickname: string): TankState | null;
    removePlayer(playerId: string): void;
    setInput(playerId: string, input: {
        up: boolean;
        down: boolean;
        left: boolean;
        right: boolean;
        shoot: boolean;
    }): void;
    setReady(playerId: string): void;
    private shoot;
    start(): void;
    stopTick(): void;
    private tick;
    private collidesTank;
    private broadcastEvent;
    getState(): GameState;
    getTanks(): TankState[];
}
