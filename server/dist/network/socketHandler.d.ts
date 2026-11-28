import { Server } from 'socket.io';
import { ClientToServerEvents, ServerToClientEvents } from '../protocol';
export declare function setIO(io: Server<ClientToServerEvents, ServerToClientEvents>): void;
export declare function getIO(): Server<ClientToServerEvents, ServerToClientEvents> | null;
