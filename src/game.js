import Ball from "./ball.js";
import Paddle from "./paddle.js";
import InputHandler from "./input.js";
import Brick from "./brick.js";
import { level1, level2, level3, buildLevel } from "./levels.js";

const GAMESTATE = {
  PAUSED: 0,
  RUNNING: 1,
  MENU: 2,
  GAMEOVER: 3,
  WON: 5,
  NEWLEVEL: 4
};

export default class Game {
  constructor(gameWidth, gameHeight) {
    this.gameWidth = gameWidth;
    this.gameHeight = gameHeight;

    this.gamestate = GAMESTATE.MENU;
    this.ball = new Ball(this);
    this.paddle = new Paddle(this);
    new InputHandler(this.paddle, this);
    this.gameObjects = [];
    this.lives = 3;
    this.bricks = []
    this.currentLevel = 0;
    this.levels = [level1, level2, level3]
  }

  start() {
    if (this.gamestate === GAMESTATE.GAMEOVER || this.gamestate === GAMESTATE.WON) {
      this.currentLevel = 0;
      this.lives = 3;
      this.paddle.stop();
      this.paddle.position.x = (this.gameWidth - this.paddle.width) / 2;
      this.gamestate = GAMESTATE.MENU;
    }
    // Only start game from MENU and NEWLEVEL
    if (this.gamestate !== GAMESTATE.MENU && this.gamestate !== GAMESTATE.NEWLEVEL) return;

    this.bricks = buildLevel(this, this.levels[this.currentLevel]);
    this.ball.resetPositionAndSpeed();

    this.gameObjects = [this.ball, this.paddle];

    this.gamestate = GAMESTATE.RUNNING; 
  }

  update(deltaTime) {
    if (this.lives <= 0) {
      this.gamestate = GAMESTATE.GAMEOVER;
      return;
    }

    // Tell the game to Pause
    if (
      this.gamestate === GAMESTATE.PAUSED ||
      this.gamestate === GAMESTATE.MENU ||
      this.gamestate === GAMESTATE.GAMEOVER ||
      this.gamestate === GAMESTATE.WON
    )
      return;

    [...this.gameObjects, ...this.bricks].forEach(gameObject => {
      gameObject.update(deltaTime);
    });

    this.bricks = this.bricks.filter(brick => {
      return !brick.markedForDeletions;
    });

    if (this.bricks.length === 0) {
      if (this.lives <= 0) {
        this.gamestate = GAMESTATE.GAMEOVER;
        return;
      }
      if (this.currentLevel + 1 >= this.levels.length) {
        this.gamestate = GAMESTATE.WON;
        return;
      }

      this.currentLevel++;
      this.gamestate = GAMESTATE.NEWLEVEL;
      this.start();
    }
  }

  draw(ctx) {
    [...this.gameObjects, ...this.bricks].forEach(gameObject => {
      gameObject.draw(ctx);
    });

    if (this.gamestate === GAMESTATE.MENU) {
      // draw background
      ctx.rect(0, 0, this.gameWidth, this.gameHeight);
      ctx.fillStyle = "rgba(0, 0, 0, 1)";
      ctx.fill();

      // write text
      ctx.font = "50px Helvetica Neue";
      ctx.fillStyle = "white";
      ctx.textAlign = "center";
      ctx.fillText(
        "Hit SPACEBAR to begin",
        this.gameWidth / 2,
        this.gameHeight / 2
      );
    }

    if (this.gamestate === GAMESTATE.PAUSED) {
      // draw background
      ctx.rect(0, 0, this.gameWidth, this.gameHeight);
      ctx.fillStyle = "rgba(0, 0, 0, 0.5)";
      ctx.fill();

      // write text
      ctx.font = "50px Helvetica Neue";
      ctx.fillStyle = "white";
      ctx.textAlign = "center";
      ctx.fillText("Game Paused", this.gameWidth / 2, this.gameHeight / 2);
    }

    if (this.gamestate === GAMESTATE.GAMEOVER || this.gamestate === GAMESTATE.WON) {
      ctx.fillStyle = 'black';
      ctx.fillRect(0, 0, this.gameWidth, this.gameHeight);
      ctx.font = '50px Helvetica Neue';
      ctx.textAlign = 'center';
      ctx.fillStyle = 'white';
      ctx.fillText(this.gamestate === GAMESTATE.WON ? 'You Win!' : 'Game Over',
        this.gameWidth / 2, this.gameHeight / 2);
      ctx.font = '20px Helvetica Neue';
      ctx.fillText('Hit SPACEBAR to play again', this.gameWidth / 2, this.gameHeight / 2 + 60);
    }
  }

  togglePause() {
    if (this.gamestate === GAMESTATE.PAUSED) {
      // if Paused, then unPause the game
      this.gamestate = GAMESTATE.RUNNING;
    } else if (this.gamestate === GAMESTATE.RUNNING) {
      // otherwise, Pause the game
      this.gamestate = GAMESTATE.PAUSED;
    }
  }
}
