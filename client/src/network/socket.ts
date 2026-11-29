import { GameEngine } from '../game/GameEngine';
import { showGameOver, updateHUD } from '../ui';
import { io, Socket } from 'socket.io-client';
import { ServerToClientEvents, ClientToServerEvents } from '../protocol';

export function initNetwork(engine: GameEngine): Socket<ServerToClientEvents, ClientToServerEvents> {
  const socket = io('http://localhost:3001', {
    transports: ['websocket'],
  }) as Socket<ServerToClientEvents, ClientToServerEvents>;

  socket.on('joined', (playerId, tanks) => {
    console.log('joined', playerId);
    engine.setPlayerId(playerId);
    engine.gameOver = false;
    engine.setTanks(tanks);
    document.getElementById('menu')!.classList.add('hidden');
    document.getElementById('lobby')!.classList.remove('hidden');
    document.getElementById('lobbyRoom')!.textContent = engine.roomId;
    document.getElementById('lobbyNick')!.textContent = engine.nickname;
  });

  socket.on('state', (state) => {
    engine.applyState(state);
    const myTank = state.tanks.find((t) => t.id === engine.playerId);
    console.log('client hp', myTank?.hp, 'playerId', engine.playerId);
    updateHUD(myTank ? myTank.hp : 0, state.scores[engine.playerId ?? ''] ?? 0);
    document.getElementById('menu')!.classList.add('hidden');
    if (state.started) {
      engine.gameOver = false;
      (document.activeElement as any)?.blur?.();
      document.getElementById('lobby')!.classList.add('hidden');
      document.getElementById('game')!.classList.remove('hidden');
      document.getElementById('gameover')!.classList.add('hidden');
      document.getElementById('game')!.style.display = '';
      document.getElementById('gameover')!.style.display = 'none';
    } else if (engine.gameOver) {
      showGameOver();
    } else {
      document.getElementById('lobby')!.classList.remove('hidden');
      document.getElementById('game')!.classList.add('hidden');
      document.getElementById('gameover')!.classList.add('hidden');
      document.getElementById('lobbyRoom')!.textContent = engine.roomId;
      document.getElementById('lobbyNick')!.textContent = engine.nickname;
    }
  });

  socket.on('event', (payload) => {
    console.log('event', payload);
    engine.onEvent(payload);
    if (payload.type === 'rematch_request') {
      const msg = document.getElementById('goMsg');
      if (msg) msg.textContent = 'Соперник просит реванш. Нажмите «Реванш».';
      showGameOver();
    }
    if (payload.type === 'round_end') {
      engine.gameOver = true;
      const game = document.getElementById('game')!;
      const gameover = document.getElementById('gameover')!;
      game.classList.add('hidden');
      gameover.classList.remove('hidden');
      game.style.display = 'none';
      gameover.style.display = 'block';
      const title = document.getElementById('goTitle')!;
      const msg = document.getElementById('goMsg')!;
      if (payload.data.winner === engine.playerId) {
        title.textContent = 'You win';
        msg.textContent = 'You destroyed the enemy tank.';
      } else {
        title.textContent = 'You Lose';
        msg.textContent = 'The enemy destroyed your tank.';
      }
    }
  });

  socket.on('error', (message) => {
    document.getElementById('status')!.textContent = message;
  });

  return socket;
}
