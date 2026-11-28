import { GameEngine } from './game/GameEngine';
import { initNetwork } from './network/socket';
import { showMenu, showLobby, showGame, showGameOver, hideAll, updateHUD } from './ui';

const canvas = document.getElementById('gameCanvas') as HTMLCanvasElement;
const engine = new GameEngine(canvas);

const socket = initNetwork(engine);

(window as any).__sendInput = (tankId: string, inputState: { up: boolean; down: boolean; left: boolean; right: boolean; shoot: boolean }) => {
  socket.emit('input', { tankId, input: inputState });
};

window.addEventListener('beforeunload', () => {
  socket.emit('leave');
});

function startGameLoop() {
  let last = performance.now();
  function loop(now: number) {
    const dt = (now - last) / 1000;
    last = now;
    engine.update(dt);
    engine.render();
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
}

document.getElementById('btnCreate')!.addEventListener('click', () => {
  const nick = (document.getElementById('nick') as HTMLInputElement).value.trim() || 'Игрок';
  const roomId = (document.getElementById('roomId') as HTMLInputElement).value.trim() || `room_${Math.random().toString(36).slice(2, 6)}`;
  engine.setNickname(nick);
  engine.roomId = roomId;
  socket.emit('join', { roomId, nickname: nick });
});

document.getElementById('btnJoin')!.addEventListener('click', () => {
  const nick = (document.getElementById('nick') as HTMLInputElement).value.trim() || 'Игрок';
  const roomId = (document.getElementById('roomId') as HTMLInputElement).value.trim();
  if (!roomId) {
    document.getElementById('status')!.textContent = 'Введите ID комнаты';
    return;
  }
  engine.setNickname(nick);
  engine.roomId = roomId;
  socket.emit('join', { roomId, nickname: nick });
});

document.getElementById('btnReady')!.addEventListener('click', () => socket.emit('ready'));
document.getElementById('btnLeave')!.addEventListener('click', () => {
  socket.emit('leave');
  hideAll();
  document.getElementById('menu')!.classList.remove('hidden');
});
document.getElementById('btnRematch')!.addEventListener('click', () => {
  socket.emit('ready');
  document.getElementById('gameover')!.classList.add('hidden');
});
document.getElementById('btnMenu')!.addEventListener('click', () => {
  socket.emit('leave');
  hideAll();
  document.getElementById('menu')!.classList.remove('hidden');
});

startGameLoop();

export {};
