import { detectCollision } from "./collisionDetection.js";

export default class Brick {
  constructor(game, position) {
    this.image = document.getElementById("bitcoin-brick");

    this.game = game;

    this.width = 80;
    this.height = 24;

    this.position = position;

    this.markedForDeletions = false;
  }

  update() {
    if (detectCollision(this.game.ball, this)) {
      this.game.ball.speed.y = -this.game.ball.speed.y;
      this.markedForDeletions = true;
    }
  }

  draw(ctx) {
    if (!this.image || !this.image.complete || !this.image.naturalWidth) {
      ctx.fillStyle = "#3e9681";
      ctx.fillRect(this.position.x + 1, this.position.y + 1, this.width - 2, this.height - 2);
      return;
    }
    ctx.drawImage(
      this.image,
      this.position.x,
      this.position.y,
      this.width,
      this.height
    );
  }
}
