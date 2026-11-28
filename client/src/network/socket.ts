import { GameEngine } from '../game/GameEngine';
import { io, Socket } from 'socket.io-client';
import { ServerToClientEvents, ClientToServerEvents } from '../protocol';

export function initNetwork(engine: GameEngine): Socket<ServerToClientEvents, ClientToServerEvents> {
  const socket = io('http://localhost:3001', {
    transports: ['websocket'],
  }) as Socket<ServerToClientEvents, ClientToServerEvents>;

  socket.on('joined', (playerId, tanks) => {
    engine.setPlayerId(playerId);
    engine.setTanks(tanks);
    alert(`ID кімнати: ${engine.roomId}`);
    document.getElementById('menu')!.classList.add('hidden');
    document.getElementById('lobby')!.classList.remove('hidden');
    document.getElementById('lobbyRoom')!.textContent = engine.roomId;
    document.getElementById('lobbyNick')!.textContent = engine.nickname;
  });

  socket.on('state', (state) => {
    engine.applyState(state);
    document.getElementById('menu')!.classList.add('hidden');
    if (state.started) {
      (document.activeElement as any)?.blur?.();
      document.getElementById('lobby')!.classList.add('hidden');
      document.getElementById('game')!.classList.remove('hidden');
      document.getElementById('gameover')!.classList.add('hidden');
    } else {
      document.getElementById('lobby')!.classList.remove('hidden');
      document.getElementById('game')!.classList.add('hidden');
      document.getElementById('gameover')!.classList.add('hidden');
      document.getElementById('lobbyRoom')!.textContent = engine.roomId;
      document.getElementById('lobbyNick')!.textContent = engine.nickname;
    }
  });

  socket.on('event', (payload) => {
    engine.onEvent(payload);
    if (payload.type === 'round_end') {
      document.getElementById('game')!.classList.add('hidden');
      document.getElementById('gameover')!.classList.remove('hidden');
      const title = document.getElementById('goTitle')!;
      const msg = document.getElementById('goMsg')!;
      if (payload.data.winner === engine.playerId) {
        title.textContent = 'Победа!';
        msg.textContent = 'Вы уничтожили вражеский танк.';
      } else {
        title.textContent = 'Поражение';
        msg.textContent = 'Враг уничтожил ваш танк.';
      }
    }
  });

  socket.on('error', (message) => {
    document.getElementById('status')!.textContent = message;
  });

  return socket;
}
