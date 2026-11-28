import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
import { RoomManager } from './rooms/RoomManager';
import { setIO } from './network/socketHandler';

const PORT = process.env.PORT || 3001;

const app = express();
app.use(cors());
app.use(express.static('public'));

const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: { origin: '*' },
});

setIO(io);
const roomManager = new RoomManager();

io.on('connection', (socket) => {
  let currentRoom: string | null = null;
  let playerId: string | null = null;

  socket.on('join', (payload: { roomId: string; nickname: string }) => {
    console.log('join', payload);
    const { roomId, nickname } = payload;
    if (!nickname || nickname.length > 12) {
      socket.emit('error', 'Некорректный никнейм');
      return;
    }
    currentRoom = roomId;
    playerId = socket.id;

    const room = roomManager.getOrCreate(roomId);
    const p = room.addPlayer(playerId, nickname);
    socket.join(roomId);

    socket.emit('joined', playerId, room.getTanks());
    io.to(roomId).emit('state', room.getState());
  });

  socket.on('input', (payload: { input: { up: boolean; down: boolean; left: boolean; right: boolean; shoot: boolean } }) => {
    if (!currentRoom || !playerId) return;
    const room = roomManager.get(currentRoom);
    if (!room) return;
    if (payload.input.up || payload.input.down || payload.input.left || payload.input.right || payload.input.shoot) {
      console.log('input', playerId, payload.input);
    }
    room.setInput(playerId, payload.input);
  });

  socket.on('ready', () => {
    if (!currentRoom || !playerId) return;
    const room = roomManager.get(currentRoom);
    if (room) room.setReady(playerId);
  });

  socket.on('leave', () => {
    if (!currentRoom || !playerId) return;
    const room = roomManager.get(currentRoom);
    if (room) room.removePlayer(playerId);
    socket.leave(currentRoom);
    currentRoom = null;
    playerId = null;
  });

  socket.on('disconnect', () => {
    if (!currentRoom || !playerId) return;
    const room = roomManager.get(currentRoom);
    if (room) {
      room.removePlayer(playerId);
      io.to(currentRoom).emit('state', room.getState());
    }
    currentRoom = null;
    playerId = null;
  });
});

httpServer.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
