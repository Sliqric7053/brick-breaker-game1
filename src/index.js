import Game, { GAMESTATE } from './game.js';

const canvas = document.getElementById('gameScreen');
const ctx = canvas.getContext('2d');
const game = new Game(canvas.width, canvas.height);
const start = document.getElementById('start-game');
const pause = document.getElementById('pause-game');
const level = document.getElementById('level');
const lives = document.getElementById('lives');
const status = document.getElementById('game-status');
let lastTime = 0, displayKey = '', lastRun;
const labels = {
  [GAMESTATE.MENU]:'Ready to play.', [GAMESTATE.RUNNING]:'Run in progress.',
  [GAMESTATE.PAUSED]:'Paused.', [GAMESTATE.GAMEOVER]:'Game over. You can play again.',
  [GAMESTATE.WON]:'All levels cleared.', [GAMESTATE.NEWLEVEL]:'Next level.'
};

function paintStatus() {
  const phase = game.gamestate;
  const key = [phase, game.currentLevel, game.lives].join(':');
  if (key === displayKey) return;
  displayKey = key;
  level.textContent = String(game.currentLevel + 1).padStart(2, '0');
  lives.textContent = game.lives + (game.lives === 1 ? ' life' : ' lives');
  status.textContent = labels[phase];
  start.disabled = phase === GAMESTATE.RUNNING || phase === GAMESTATE.PAUSED;
  start.textContent = phase === GAMESTATE.MENU ? 'Start game' : start.disabled ? 'Run active' : 'Play again';
  pause.disabled = phase !== GAMESTATE.RUNNING && phase !== GAMESTATE.PAUSED;
  pause.textContent = phase === GAMESTATE.PAUSED ? 'Resume' : 'Pause';
  if (phase === GAMESTATE.GAMEOVER || phase === GAMESTATE.WON) {
    lastRun = { result: phase === GAMESTATE.WON ? 'win' : 'loss', level: game.currentLevel + 1,
      lives: game.lives, bricksLeft: game.bricks.length };
  }
}
function gameLoop(timestamp) {
  const dt = timestamp - lastTime;
  lastTime = timestamp;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  game.update(dt);
  game.draw(ctx);
  paintStatus();
  requestAnimationFrame(gameLoop);
}
start.addEventListener('click', () => { game.start(); canvas.focus({preventScroll:true}); });
pause.addEventListener('click', () => {
  const resuming = game.gamestate === GAMESTATE.PAUSED;
  game.togglePause();
  if (resuming && game.gamestate === GAMESTATE.RUNNING) canvas.focus({preventScroll:true});
});
window.addEventListener('blur', () => game.paddle.stop());

let pointer;
function moveAt(event) {
  if (pointer !== event.pointerId || game.gamestate !== GAMESTATE.RUNNING) return;
  const bounds = canvas.getBoundingClientRect();
  const x = (event.clientX - bounds.left) * canvas.width / bounds.width;
  game.paddle.stop();
  game.paddle.position.x = Math.max(0, Math.min(canvas.width - game.paddle.width, x - game.paddle.width / 2));
}
canvas.addEventListener('pointerdown', event => {
  if (event.button !== 0 || !event.isPrimary) return;
  pointer = event.pointerId;
  canvas.setPointerCapture(pointer);
  moveAt(event);
});
canvas.addEventListener('pointermove', moveAt);
['pointerup','pointercancel','lostpointercapture'].forEach(type => canvas.addEventListener(type, event => {
  if (event.pointerId === pointer) pointer = undefined;
}));
for (const [id, direction] of [['left-pad',-1],['right-pad',1]]) {
  const pad = document.getElementById(id);
  const move = () => {
    if (game.gamestate === GAMESTATE.RUNNING) {
      if (direction < 0) game.paddle.moveLeft();
      else game.paddle.moveRight();
    }
  };
  pad.addEventListener('pointerdown', event => { if (!event.isPrimary) return;pad.setPointerCapture(event.pointerId);move(); });
  ['pointerup','pointercancel','lostpointercapture','blur'].forEach(type => pad.addEventListener(type, () => game.paddle.stop()));
  pad.addEventListener('keydown', event => {if ([' ', 'Enter'].includes(event.key)) {event.preventDefault();move();}});
  pad.addEventListener('keyup', event => {if ([' ', 'Enter'].includes(event.key)) {event.preventDefault();game.paddle.stop();}});
  pad.addEventListener('click', event => {
    // Assistive-technology activation has no pointer-down/hold.
    if (event.detail === 0 && game.gamestate === GAMESTATE.RUNNING) {
      game.paddle.position.x = Math.max(0, Math.min(canvas.width - game.paddle.width, game.paddle.position.x + direction * 24));
    }
  });
}
paintStatus();
requestAnimationFrame(gameLoop);
window.bindCoach({
  idleLabel: 'Get a run tip',
  input: () => {
    if (!lastRun) throw new Error('Finish a run first. The coach uses your actual result.');
    return 'Last completed run: ' + JSON.stringify(lastRun) + '. Suggest one simple drill for the next run.';
  },
  systemPrompt:'You coach a classic brick-breaker game. Based on those run stats, give one concrete drill in no more than 35 words. Keep the player in control. Do not invent ball speed, contact angles or anything not shown in the stats.'
});
