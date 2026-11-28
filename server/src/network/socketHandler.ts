import { Server } from 'socket.io';
import { ClientToServerEvents, ServerToClientEvents } from '../protocol';

let ioInstance: Server<ClientToServerEvents, ServerToClientEvents> | null = null;

export function setIO(io: Server<ClientToServerEvents, ServerToClientEvents>) {
  ioInstance = io;
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  (globalThis as any).__io = io;
}

export function getIO(): Server<ClientToServerEvents, ServerToClientEvents> | null {
  return ioInstance;
}
