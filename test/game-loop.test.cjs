// Run from the repository root: node --experimental-vm-modules --test test/game-loop.test.cjs
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const test = require('node:test');

test('browser entry reaches the final win and restarts after win and loss', async () => {
  const handlers = {}, frames = [], labels = [], fills = [];
  const sprite = { complete: true, naturalWidth: 0 };
  const ctx = {
    clearRect() {}, rect() {}, fill() {}, beginPath() {}, arc() { fills.push('ball'); },
    drawImage() { fills.push('sprite'); }, fillRect() { if (this.fillStyle === '#3e9681') fills.push('brick'); },
    fillText(label) { labels.push(label); }
  };
  const requestAnimationFrame = fn => frames.push(fn);
  const context = vm.createContext({
    document: {
      getElementById(id) { return id === 'gameScreen' ? { getContext: () => ctx } : sprite; },
      addEventListener(type, fn) { handlers[type] = fn; }
    },
    requestAnimationFrame,
    window: { requestAnimationFrame },
    console: { log() {} },
    setTimeout() {}
  });
  const dir = path.join(__dirname, '..', 'src');
  const modules = new Map();
  for (const file of fs.readdirSync(dir).filter(name => name.endsWith('.js'))) {
    const source = fs.readFileSync(path.join(dir, file), 'utf8');
    // Expose the test object's state only in this isolated fixture.
    const hook = file === 'index.js' ? '\nglobalThis.testGame = game;' : '';
    modules.set(file, new vm.SourceTextModule(source + hook, { context, identifier: file }));
  }
  const entry = modules.get('index.js');
  await entry.link(specifier => modules.get(specifier.replace(/^\.\//, '')));
  await entry.evaluate();
  const game = context.testGame;
  const press = keyCode => handlers.keydown({ keyCode });
  let time = 0;
  const step = () => frames.shift()(time += 17);
  step();
  assert.ok(labels.includes('Hit SPACEBAR to begin'));
  press(32);
  assert.ok(game.bricks.length);
  step();
  assert.ok(fills.includes('ball'));
  assert.ok(fills.includes('brick'));
  assert.ok(!fills.includes('sprite'));
  sprite.naturalWidth = 100;
  step();
  assert.ok(fills.includes('sprite'));
  for (let level = 0; level < 3; level++) {
    assert.equal(game.currentLevel, level);
    game.bricks.forEach(brick => { brick.markedForDeletions = true; });
    step();
  }
  assert.ok(labels.includes('You Win!'));
  press(32);
  assert.equal(game.currentLevel, 0);
  assert.equal(game.lives, 3);
  assert.ok(game.bricks.length);
  game.lives = 0;
  step();
  assert.ok(labels.includes('Game Over'));
  press(32);
  assert.equal(game.lives, 3);
  assert.ok(game.bricks.length);
});
