// Keyboard controls with delayed auto shift for the horizontal movement.

import { ARR_MS, DAS_MS } from './constants.js';
import type { TetrisGame } from './game.js';

const GAME_CODES = new Set([
  'ArrowLeft',
  'ArrowRight',
  'ArrowUp',
  'ArrowDown',
  'Space',
  'KeyX',
  'KeyZ',
  'KeyC',
  'KeyR',
  'ControlLeft',
  'ControlRight',
]);

export class Input {
  private left = false;
  private right = false;
  private dir: -1 | 1 | 0 = 0;
  private dasTimer = 0;
  private arrTimer = 0;

  constructor(private game: TetrisGame, target: Window) {
    target.addEventListener('keydown', this.onKeyDown);
    target.addEventListener('keyup', this.onKeyUp);
    target.addEventListener('blur', this.onBlur);
  }

  update(dt: number): void {
    if (this.dir === 0) return;
    this.dasTimer -= dt;
    if (this.dasTimer > 0) return;
    this.arrTimer -= dt;
    if (this.arrTimer <= 0) {
      this.arrTimer = ARR_MS;
      this.game.move(this.dir);
    }
  }

  private onKeyDown = (event: KeyboardEvent): void => {
    if (!GAME_CODES.has(event.code)) return;
    event.preventDefault();
    if (event.repeat) return;

    switch (event.code) {
      case 'ArrowLeft':
        this.left = true;
        this.startMove(-1);
        break;
      case 'ArrowRight':
        this.right = true;
        this.startMove(1);
        break;
      case 'ArrowDown':
        this.game.setSoftDrop(true);
        break;
      case 'ArrowUp':
      case 'KeyX':
        this.game.rotate(1);
        break;
      case 'KeyZ':
      case 'ControlLeft':
      case 'ControlRight':
        this.game.rotate(-1);
        break;
      case 'Space':
        this.game.hardDrop();
        break;
      case 'KeyC':
        this.game.holdPiece();
        break;
      case 'KeyR':
        if (this.game.gameOver) this.game.restart();
        break;
    }
  };

  private onKeyUp = (event: KeyboardEvent): void => {
    if (!GAME_CODES.has(event.code)) return;
    switch (event.code) {
      case 'ArrowLeft':
        this.left = false;
        if (this.dir === -1) this.startMove(this.right ? 1 : 0);
        break;
      case 'ArrowRight':
        this.right = false;
        if (this.dir === 1) this.startMove(this.left ? -1 : 0);
        break;
      case 'ArrowDown':
        this.game.setSoftDrop(false);
        break;
    }
  };

  private onBlur = (): void => {
    this.left = false;
    this.right = false;
    this.dir = 0;
    this.game.setSoftDrop(false);
  };

  private startMove(dir: -1 | 1 | 0): void {
    this.dir = dir;
    this.dasTimer = DAS_MS;
    this.arrTimer = ARR_MS;
    if (dir !== 0) this.game.move(dir);
  }
}
