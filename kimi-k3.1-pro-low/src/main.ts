import {
  BOARD_WIDTH,
  HIDDEN_ROWS,
  PIECE_COLORS,
  Tetris,
  VISIBLE_ROWS,
  shapeCells,
  type PieceType,
} from './game.js';

const game = new Tetris();
const boardCanvas = document.querySelector<HTMLCanvasElement>('#board')!;
const holdCanvas = document.querySelector<HTMLCanvasElement>('#hold')!;
const nextCanvas = document.querySelector<HTMLCanvasElement>('#next')!;
const boardContext = prepareCanvas(boardCanvas);
const holdContext = prepareCanvas(holdCanvas);
const nextContext = prepareCanvas(nextCanvas);
const scoreElement = document.querySelector<HTMLElement>('#score')!;
const levelElement = document.querySelector<HTMLElement>('#level')!;
const linesElement = document.querySelector<HTMLElement>('#lines')!;
const overlay = document.querySelector<HTMLElement>('#overlay')!;
const finalScore = document.querySelector<HTMLElement>('#final-score')!;

function prepareCanvas(canvas: HTMLCanvasElement): CanvasRenderingContext2D {
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  const width = canvas.width;
  const height = canvas.height;
  canvas.width = width * ratio;
  canvas.height = height * ratio;
  const context = canvas.getContext('2d')!;
  context.scale(ratio, ratio);
  return context;
}

function roundedRect(context: CanvasRenderingContext2D, x: number, y: number, width: number, height: number, radius: number): void {
  context.beginPath();
  context.roundRect(x, y, width, height, radius);
}

function drawBlock(context: CanvasRenderingContext2D, x: number, y: number, size: number, type: PieceType, alpha = 1): void {
  const color = PIECE_COLORS[type];
  const gap = Math.max(1, size * 0.055);
  const left = x + gap;
  const top = y + gap;
  const side = size - gap * 2;
  context.save();
  context.globalAlpha = alpha;
  context.shadowColor = color;
  context.shadowBlur = size * 0.18;
  const gradient = context.createLinearGradient(left, top, left + side, top + side);
  gradient.addColorStop(0, color);
  gradient.addColorStop(1, shade(color, -24));
  roundedRect(context, left, top, side, side, size * 0.12);
  context.fillStyle = gradient;
  context.fill();
  context.shadowBlur = 0;
  roundedRect(context, left + 1, top + 1, side - 2, side * 0.36, size * 0.09);
  context.fillStyle = 'rgba(255,255,255,0.19)';
  context.fill();
  context.strokeStyle = 'rgba(255,255,255,0.2)';
  context.lineWidth = 1;
  roundedRect(context, left + 0.5, top + 0.5, side - 1, side - 1, size * 0.12);
  context.stroke();
  context.restore();
}

function shade(hex: string, amount: number): string {
  const value = Number.parseInt(hex.slice(1), 16);
  const red = Math.max(0, Math.min(255, (value >> 16) + amount));
  const green = Math.max(0, Math.min(255, ((value >> 8) & 0xff) + amount));
  const blue = Math.max(0, Math.min(255, (value & 0xff) + amount));
  return `rgb(${red}, ${green}, ${blue})`;
}

function drawBoard(): void {
  const cellSize = 30;
  boardContext.clearRect(0, 0, 300, 600);
  const background = boardContext.createLinearGradient(0, 0, 0, 600);
  background.addColorStop(0, '#0c1224');
  background.addColorStop(1, '#080d1a');
  boardContext.fillStyle = background;
  boardContext.fillRect(0, 0, 300, 600);

  boardContext.strokeStyle = 'rgba(104, 124, 165, 0.09)';
  boardContext.lineWidth = 1;
  boardContext.beginPath();
  for (let x = 1; x < BOARD_WIDTH; x += 1) {
    boardContext.moveTo(x * cellSize + 0.5, 0);
    boardContext.lineTo(x * cellSize + 0.5, 600);
  }
  for (let y = 1; y < VISIBLE_ROWS; y += 1) {
    boardContext.moveTo(0, y * cellSize + 0.5);
    boardContext.lineTo(300, y * cellSize + 0.5);
  }
  boardContext.stroke();

  for (let y = HIDDEN_ROWS; y < game.board.length; y += 1) {
    for (let x = 0; x < BOARD_WIDTH; x += 1) {
      const type = game.board[y]![x];
      if (type) drawBlock(boardContext, x * cellSize, (y - HIDDEN_ROWS) * cellSize, cellSize, type);
    }
  }

  if (!game.gameOver) {
    const ghost = { ...game.active, y: game.ghostY };
    for (const point of game.cells(ghost)) {
      if (point.y < HIDDEN_ROWS) continue;
      const x = point.x * cellSize + 4;
      const y = (point.y - HIDDEN_ROWS) * cellSize + 4;
      roundedRect(boardContext, x, y, cellSize - 8, cellSize - 8, 3);
      boardContext.fillStyle = `${PIECE_COLORS[game.active.type]}12`;
      boardContext.fill();
      boardContext.strokeStyle = `${PIECE_COLORS[game.active.type]}70`;
      boardContext.lineWidth = 1.5;
      boardContext.stroke();
    }
    for (const point of game.cells()) {
      if (point.y >= HIDDEN_ROWS) {
        drawBlock(boardContext, point.x * cellSize, (point.y - HIDDEN_ROWS) * cellSize, cellSize, game.active.type);
      }
    }
  }
}

function drawPreview(context: CanvasRenderingContext2D, type: PieceType, centerY: number, cellSize: number, alpha = 1): void {
  const cells = shapeCells(type);
  const minX = Math.min(...cells.map((point) => point.x));
  const maxX = Math.max(...cells.map((point) => point.x));
  const minY = Math.min(...cells.map((point) => point.y));
  const maxY = Math.max(...cells.map((point) => point.y));
  const offsetX = (144 - (maxX - minX + 1) * cellSize) / 2 - minX * cellSize;
  const offsetY = centerY - ((maxY - minY + 1) * cellSize) / 2 - minY * cellSize;
  for (const point of cells) drawBlock(context, offsetX + point.x * cellSize, offsetY + point.y * cellSize, cellSize, type, alpha);
}

function drawSidePanels(): void {
  holdContext.clearRect(0, 0, 144, 112);
  if (game.held) drawPreview(holdContext, game.held, 60, 23, game.canHold ? 1 : 0.35);
  nextContext.clearRect(0, 0, 144, 400);
  game.queue.slice(0, 5).forEach((type, index) => drawPreview(nextContext, type, 42 + index * 76, index === 0 ? 22 : 19));
}

function updateInterface(): void {
  scoreElement.textContent = game.score.toLocaleString('en-US');
  levelElement.textContent = String(game.level);
  linesElement.textContent = String(game.lines);
  overlay.classList.toggle('hidden', !game.gameOver);
  if (game.gameOver) finalScore.textContent = game.score.toLocaleString('en-US');
}

function restart(): void {
  game.restart();
  updateInterface();
}

const controlledKeys = new Set(['ArrowLeft', 'ArrowRight', 'ArrowDown', 'ArrowUp', 'Space', 'KeyX', 'KeyZ', 'KeyC', 'KeyR', 'ControlLeft']);
window.addEventListener('keydown', (event) => {
  if (controlledKeys.has(event.code)) event.preventDefault();
  if (event.code === 'KeyR' && game.gameOver) {
    restart();
    return;
  }
  if (game.gameOver) return;
  switch (event.code) {
    case 'ArrowLeft': game.move(-1); break;
    case 'ArrowRight': game.move(1); break;
    case 'ArrowDown': game.softDropping = true; break;
    case 'ArrowUp':
    case 'KeyX': if (!event.repeat) game.rotate(1); break;
    case 'KeyZ':
    case 'ControlLeft': if (!event.repeat) game.rotate(-1); break;
    case 'Space': if (!event.repeat) game.hardDrop(); break;
    case 'KeyC': if (!event.repeat) game.hold(); break;
  }
});

window.addEventListener('keyup', (event) => {
  if (event.code === 'ArrowDown') game.softDropping = false;
});
window.addEventListener('blur', () => { game.softDropping = false; });
document.querySelector('#restart')!.addEventListener('click', restart);

let previousTime = performance.now();
function frame(time: number): void {
  game.update(time - previousTime);
  previousTime = time;
  drawBoard();
  drawSidePanels();
  updateInterface();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
