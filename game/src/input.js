// Keyboard and mouse: WASD or arrows to walk, E or click to gather,
// Space or click a wolf to strike, 1-4 to craft, Q/X/C to eat,
// P pause, M mute, R restart, Enter to begin.
export function makeInput(canvas, game) {
  const input = { keys: game.keys, mouse: game.mouse };
  window.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) event.preventDefault();
    if (event.repeat) return;
    game.keys[key] = true;
    handleKeyPress(game, key);
  });
  window.addEventListener('keyup', (event) => {
    game.keys[event.key.toLowerCase()] = false;
  });
  canvas.addEventListener('mousemove', (event) => {
    const rect = canvas.getBoundingClientRect();
    game.mouse.x = (event.clientX - rect.left) * (canvas.width / rect.width);
    game.mouse.y = (event.clientY - rect.top) * (canvas.height / rect.height);
  });
  canvas.addEventListener('mousedown', (event) => {
    if (event.button !== 0) return;
    const rect = canvas.getBoundingClientRect();
    game.mouse.x = (event.clientX - rect.left) * (canvas.width / rect.width);
    game.mouse.y = (event.clientY - rect.top) * (canvas.height / rect.height);
    handleClick(game);
  });
  return input;
}

function handleKeyPress(game, key) {
  if (game.state === 'title' && (key === 'enter' || key === ' ')) {
    game.start();
    return;
  }
  if (game.state === 'over' && (key === 'r' || key === 'enter')) {
    game.restart();
    return;
  }
  if (key === 'p' && (game.state === 'playing' || game.state === 'paused')) {
    game.state = game.state === 'playing' ? 'paused' : 'playing';
    return;
  }
  if (key === 'm') {
    game.muted = !game.muted;
    game.sounds.setMuted(game.muted);
    return;
  }
  if (game.state !== 'playing') return;
  if (key === 'e') game.tryGatherKey();
  if (key === ' ') game.trySwingKey();
  if (key === '1') game.craftItem('torch');
  if (key === '2') game.craftItem('spear');
  if (key === '3') game.craftItem('campfire');
  if (key === '4') game.craftItem('stew');
  if (key === 'q') game.eatItem('berry');
  if (key === 'x') game.eatItem('meat');
  if (key === 'c') game.eatItem('stew');
}

function handleClick(game) {
  if (game.state === 'title') {
    if (game.mouse.y > 470 && game.mouse.y < 530 && game.mouse.x > 490 && game.mouse.x < 790) game.start();
    return;
  }
  if (game.state === 'over') {
    if (game.mouse.y > 470 && game.mouse.y < 530 && game.mouse.x > 490 && game.mouse.x < 790) game.restart();
    return;
  }
  if (game.state !== 'playing') return;
  game.clickAction();
}
