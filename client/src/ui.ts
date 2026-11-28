export function showMenu() {
  document.getElementById('menu')!.classList.remove('hidden');
  document.getElementById('lobby')!.classList.add('hidden');
  document.getElementById('game')!.classList.add('hidden');
  document.getElementById('gameover')!.classList.add('hidden');
}

export function showLobby() {
  document.getElementById('menu')!.classList.add('hidden');
  document.getElementById('lobby')!.classList.remove('hidden');
  document.getElementById('game')!.classList.add('hidden');
  document.getElementById('gameover')!.classList.add('hidden');
}

export function showGame() {
  document.getElementById('menu')!.classList.add('hidden');
  document.getElementById('lobby')!.classList.add('hidden');
  document.getElementById('game')!.classList.remove('hidden');
  document.getElementById('gameover')!.classList.add('hidden');
}

export function showGameOver() {
  document.getElementById('menu')!.classList.add('hidden');
  document.getElementById('lobby')!.classList.add('hidden');
  document.getElementById('game')!.classList.add('hidden');
  document.getElementById('gameover')!.classList.remove('hidden');
}

export function hideAll() {
  ['menu', 'lobby', 'game', 'gameover'].forEach((id) => {
    document.getElementById(id)!.classList.add('hidden');
  });
}

export function updateHUD(hp: number, score: number) {
  const el = document.getElementById('hud');
  if (el) el.textContent = `HP: ${hp} | Счет: ${score}`;
}
