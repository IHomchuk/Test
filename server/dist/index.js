"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const http_1 = require("http");
const socket_io_1 = require("socket.io");
const cors_1 = __importDefault(require("cors"));
const RoomManager_1 = require("./rooms/RoomManager");
const socketHandler_1 = require("./network/socketHandler");
const PORT = process.env.PORT || 3001;
const app = (0, express_1.default)();
app.use((0, cors_1.default)());
app.use(express_1.default.static('public'));
const httpServer = (0, http_1.createServer)(app);
const io = new socket_io_1.Server(httpServer, {
    cors: { origin: '*' },
});
(0, socketHandler_1.setIO)(io);
const roomManager = new RoomManager_1.RoomManager();
io.on('connection', (socket) => {
    let currentRoom = null;
    let playerId = null;
    socket.on('join', (payload) => {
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
    socket.on('input', (payload) => {
        if (!currentRoom || !playerId)
            return;
        const room = roomManager.get(currentRoom);
        if (!room)
            return;
        if (payload.input.up || payload.input.down || payload.input.left || payload.input.right || payload.input.shoot) {
            console.log('input', playerId, payload.input);
        }
        room.setInput(playerId, payload.input);
    });
    socket.on('ready', () => {
        if (!currentRoom || !playerId)
            return;
        const room = roomManager.get(currentRoom);
        if (room)
            room.setReady(playerId);
    });
    socket.on('leave', () => {
        if (!currentRoom || !playerId)
            return;
        const room = roomManager.get(currentRoom);
        if (room)
            room.removePlayer(playerId);
        socket.leave(currentRoom);
        currentRoom = null;
        playerId = null;
    });
    socket.on('disconnect', () => {
        if (!currentRoom || !playerId)
            return;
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
