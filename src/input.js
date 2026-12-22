export default class InputHanlder {
  constructor(paddle, game) {
    document.addEventListener("keydown", event => {
      if (event.altKey || event.ctrlKey || event.metaKey ||
          event.target?.closest?.('button, input, textarea, select, summary, [contenteditable=true]')) return;
      if ([37, 39, 27, 32].includes(event.keyCode)) event.preventDefault?.();
      if (event.repeat && [27, 32].includes(event.keyCode)) return;
      switch (event.keyCode) {
        case 37:
          paddle.moveLeft();
          break;

        case 39:
          paddle.moveRight();
          break;

        case 27:
          game.togglePause();
          break;

        case 32:
          game.start();
          break;
      }
    });

    document.addEventListener("keyup", event => {
      switch (event.keyCode) {
        //   move left
        case 37:
          if (paddle.speed < 0) paddle.stop();
          break;

        //  move right
        case 39:
          if (paddle.speed > 0) paddle.stop();
          break;
      }
    });
  }
}
